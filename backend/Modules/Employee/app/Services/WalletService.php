<?php

namespace Modules\Employee\Services;

use Modules\Employee\Repositories\WalletRepositoryInterface;
use Modules\Employee\Models\Wallet;
use Modules\Transaction\Services\TransactionService;
use Modules\Transaction\DTOs\CreateTransactionDTO;
use Modules\Transaction\Models\Transaction;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use Exception;

class WalletService
{
    public function __construct(
        protected WalletRepositoryInterface $walletRepository,
        protected TransactionService $transactionService
    ) {}

    /**
     * Credit a wallet (e.g. payroll deposit, bonus, refund)
     */
    public function creditWallet(
        string $walletId,
        float $amount,
        string $category,
        string $idempotencyKey,
        ?string $referenceId = null,
        ?string $description = null
    ): Transaction {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Amount must be positive.');
        }

        // Return early if this transaction has already run (idempotency check)
        if ($this->transactionService->isDuplicate($idempotencyKey)) {
            return DB::transaction(function () use ($idempotencyKey) {
                return $this->transactionService->logTransaction(
                    new CreateTransactionDTO('', '', 0, 0, 0, $idempotencyKey)
                );
            });
        }

        return DB::transaction(function () use ($walletId, $amount, $category, $idempotencyKey, $referenceId, $description) {
            // Re-fetch with row locking to ensure consistency under high concurrency
            $wallet = $this->walletRepository->findByIdWithLock($walletId);
            if (!$wallet) {
                throw new Exception('Wallet not found.');
            }

            if ($wallet->employee && $wallet->employee->status === 'terminated') {
                throw new Exception('Cannot transact on a terminated employee\'s wallet.');
            }

            // Perform credit math
            $newBalance = (float) $wallet->balance + $amount;
            $this->walletRepository->updateBalances($wallet->id, $newBalance, (float) $wallet->frozen_balance);

            // Log ledger entry
            return $this->transactionService->logTransaction(new CreateTransactionDTO(
                wallet_id: $wallet->id,
                category: $category,
                debit_amount: 0,
                credit_amount: $amount,
                balance_after: $newBalance,
                idempotency_key: $idempotencyKey,
                reference_id: $referenceId,
                description: $description ?? "Credited $amount {$wallet->currency} to wallet"
            ));
        });
    }

    /**
     * Debit a wallet (e.g. fee, allocation, withdrawal payout)
     */
    public function debitWallet(
        string $walletId,
        float $amount,
        string $category,
        string $idempotencyKey,
        ?string $referenceId = null,
        ?string $description = null
    ): Transaction {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Amount must be positive.');
        }

        // Check idempotency
        if ($this->transactionService->isDuplicate($idempotencyKey)) {
            return DB::transaction(function () use ($idempotencyKey) {
                return $this->transactionService->logTransaction(
                    new CreateTransactionDTO('', '', 0, 0, 0, $idempotencyKey)
                );
            });
        }

        return DB::transaction(function () use ($walletId, $amount, $category, $idempotencyKey, $referenceId, $description) {
            $wallet = $this->walletRepository->findByIdWithLock($walletId);
            if (!$wallet) {
                throw new Exception('Wallet not found.');
            }

            if ($wallet->employee && $wallet->employee->status === 'terminated') {
                throw new Exception('Cannot transact on a terminated employee\'s wallet.');
            }

            // Calculate active spendable balance
            $spendable = (float) ($wallet->balance - $wallet->frozen_balance);
            if ($spendable < $amount) {
                throw new Exception('Insufficient spendable balance. Keep in mind some funds may be frozen due to pending withdrawals.');
            }

            // Perform debit math
            $newBalance = (float) $wallet->balance - $amount;
            $this->walletRepository->updateBalances($wallet->id, $newBalance, (float) $wallet->frozen_balance);

            // Log ledger entry
            return $this->transactionService->logTransaction(new CreateTransactionDTO(
                wallet_id: $wallet->id,
                category: $category,
                debit_amount: $amount,
                credit_amount: 0,
                balance_after: $newBalance,
                idempotency_key: $idempotencyKey,
                reference_id: $referenceId,
                description: $description ?? "Debited $amount {$wallet->currency} from wallet"
            ));
        });
    }

    /**
     * Transfer funds between two wallets of the SAME currency.
     * Can be wallets of the same employee or from employer to employee.
     */
    public function transferFunds(
        string $sourceWalletId,
        string $destinationWalletId,
        float $amount,
        string $idempotencyKey,
        ?string $referenceId = null,
        ?string $description = null
    ): array {
        if ($sourceWalletId === $destinationWalletId) {
            throw new InvalidArgumentException('Source and destination wallets must be different.');
        }

        if ($amount <= 0) {
            throw new InvalidArgumentException('Amount must be positive.');
        }

        // Idempotency keys for both entries in the double-entry book keeping
        $sourceKey = "{$idempotencyKey}:out";
        $destKey = "{$idempotencyKey}:in";

        // Check if already processed
        if ($this->transactionService->isDuplicate($sourceKey)) {
            $sourceTx = $this->transactionService->logTransaction(new CreateTransactionDTO('', '', 0, 0, 0, $sourceKey));
            $destTx = $this->transactionService->logTransaction(new CreateTransactionDTO('', '', 0, 0, 0, $destKey));
            return [$sourceTx, $destTx];
        }

        return DB::transaction(function () use (
            $sourceWalletId,
            $destinationWalletId,
            $amount,
            $idempotencyKey,
            $sourceKey,
            $destKey,
            $referenceId,
            $description
        ) {
            // To prevent deadlocks, lock wallets in alphabetical/lexicographical order of their UUIDs
            $firstId = $sourceWalletId < $destinationWalletId ? $sourceWalletId : $destinationWalletId;
            $secondId = $sourceWalletId < $destinationWalletId ? $destinationWalletId : $sourceWalletId;

            $firstWallet = $this->walletRepository->findByIdWithLock($firstId);
            $secondWallet = $this->walletRepository->findByIdWithLock($secondId);

            $sourceWallet = $firstWallet->id === $sourceWalletId ? $firstWallet : $secondWallet;
            $destWallet = $firstWallet->id === $destinationWalletId ? $firstWallet : $secondWallet;

            if (!$sourceWallet || !$destWallet) {
                throw new Exception('One or both wallets not found.');
            }

            if ($sourceWallet->employee && $sourceWallet->employee->status === 'terminated') {
                throw new Exception('Cannot transfer funds from a terminated employee\'s wallet.');
            }

            if ($destWallet->employee && $destWallet->employee->status === 'terminated') {
                throw new Exception('Cannot transfer funds to a terminated employee\'s wallet.');
            }

            if (strtoupper($sourceWallet->currency) !== strtoupper($destWallet->currency)) {
                throw new InvalidArgumentException('Cross-currency transfers are not supported. Currency must match.');
            }

            // Check source balance
            $spendable = (float) ($sourceWallet->balance - $sourceWallet->frozen_balance);
            if ($spendable < $amount) {
                throw new Exception('Insufficient funds in the source wallet.');
            }

            // Math
            $newSourceBalance = (float) $sourceWallet->balance - $amount;
            $newDestBalance = (float) $destWallet->balance + $amount;

            $this->walletRepository->updateBalances($sourceWallet->id, $newSourceBalance, (float) $sourceWallet->frozen_balance);
            $this->walletRepository->updateBalances($destWallet->id, $newDestBalance, (float) $destWallet->frozen_balance);

            // Log debited entry
            $sourceTx = $this->transactionService->logTransaction(new CreateTransactionDTO(
                wallet_id: $sourceWallet->id,
                category: 'transfer_out',
                debit_amount: $amount,
                credit_amount: 0,
                balance_after: $newSourceBalance,
                idempotency_key: $sourceKey,
                reference_id: $referenceId,
                description: $description ?? "Transferred $amount {$sourceWallet->currency} to Wallet {$destWallet->name}"
            ));

            // Log credited entry
            $destTx = $this->transactionService->logTransaction(new CreateTransactionDTO(
                wallet_id: $destWallet->id,
                category: 'transfer_in',
                debit_amount: 0,
                credit_amount: $amount,
                balance_after: $newDestBalance,
                idempotency_key: $destKey,
                reference_id: $referenceId,
                description: $description ?? "Transferred $amount {$destWallet->currency} from Wallet {$sourceWallet->name}"
            ));

            return [$sourceTx, $destTx];
        });
    }

    /**
     * Create a wallet for an employee.
     */
    public function createWallet(\Modules\Employee\DTOs\CreateWalletDTO $dto): Wallet
    {
        // Check if employee already has a wallet of this name
        $existing = Wallet::where('employee_id', $dto->employee_id)->where('name', $dto->name)->first();
        if ($existing) {
            throw new Exception("Employee already has a wallet named '{$dto->name}'.");
        }

        return DB::transaction(function () use ($dto) {
            $wallet = $this->walletRepository->createWallet($dto);

            // If initial balance is provided, credit it
            if ($dto->balance > 0) {
                $idempotencyKey = "initial_credit_{$wallet->id}";
                $this->creditWallet(
                    walletId: $wallet->id,
                    amount: $dto->balance,
                    category: 'payroll_deposit',
                    idempotencyKey: $idempotencyKey,
                    description: "Initial balance deposit"
                );
                // Refresh balance
                $wallet->refresh();
            }

            return $wallet;
        });
    }
}
