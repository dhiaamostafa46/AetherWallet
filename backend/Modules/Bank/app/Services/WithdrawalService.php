<?php

namespace Modules\Bank\Services;

use Modules\Bank\Repositories\WithdrawalRepositoryInterface;
use Modules\Bank\Models\Withdrawal;
use Modules\Bank\DTOs\CreateWithdrawalDTO;
use Modules\Employee\Repositories\WalletRepositoryInterface;
use Modules\Transaction\Services\TransactionService;
use Modules\Transaction\DTOs\CreateTransactionDTO;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use Exception;

class WithdrawalService
{
    public function __construct(
        protected WithdrawalRepositoryInterface $withdrawalRepository,
        protected WalletRepositoryInterface $walletRepository,
        protected BankIntegrationService $bankIntegrationService,
        protected TransactionService $transactionService
    ) {}

    /**
     * Request a withdrawal (Funds are locked/frozen).
     */
    public function requestWithdrawal(string $walletId, float $amount): Withdrawal
    {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Amount must be positive.');
        }

        return DB::transaction(function () use ($walletId, $amount) {
            // Lock the wallet row to prevent concurrent race conditions
            $wallet = $this->walletRepository->findByIdWithLock($walletId);
            if (!$wallet) {
                throw new Exception('Wallet not found.');
            }

            if ($wallet->employee && $wallet->employee->status === 'terminated') {
                throw new Exception('Cannot request withdrawal for a terminated employee.');
            }

            // Verify spendable balance
            $spendable = (float) ($wallet->balance - $wallet->frozen_balance);
            if ($spendable < $amount) {
                throw new Exception('Insufficient funds. Some funds may be locked in other pending withdrawals.');
            }

            // Create a temporary bank txn ID before we call the external service
            $tempBankTxId = 'TXN_TEMP_' . uniqid();

            // Create Withdrawal entry
            $withdrawal = $this->withdrawalRepository->createWithdrawal(new CreateWithdrawalDTO(
                wallet_id: $wallet->id,
                amount: $amount,
                status: 'pending',
                bank_transaction_id: $tempBankTxId
            ));

            // Lock funds: Increase frozen balance
            $newFrozen = (float) $wallet->frozen_balance + $amount;
            $this->walletRepository->updateBalances($wallet->id, (float) $wallet->balance, $newFrozen);

            // Dispatch the bank API integration to the background queue asynchronously
            \Modules\Bank\Jobs\ProcessWithdrawalJob::dispatch($withdrawal->id);

            return $withdrawal->refresh();
        });
    }

    /**
     * Process Bank settlement confirmation (async callback/webhook).
     */
    public function confirmSettlement(string $bankTransactionId, bool $isSuccess, ?string $failureReason = null): Withdrawal
    {
        return DB::transaction(function () use ($bankTransactionId, $isSuccess, $failureReason) {
            // Find withdrawal record
            $withdrawal = $this->withdrawalRepository->findByBankTransactionId($bankTransactionId);
            if (!$withdrawal) {
                throw new Exception("Withdrawal with Bank Transaction ID {$bankTransactionId} not found.");
            }

            // If it is already processed, do not repeat (idempotent callback)
            if ($withdrawal->status !== 'pending') {
                return $withdrawal;
            }

            // Lock the wallet row
            $wallet = $this->walletRepository->findByIdWithLock($withdrawal->wallet_id);
            if (!$wallet) {
                throw new Exception('Wallet not found.');
            }

            if ($isSuccess) {
                // Finalize Debit: subtract from balance and subtract from frozen_balance (release the hold)
                $newBalance = (float) $wallet->balance - (float) $withdrawal->amount;
                $newFrozen = (float) $wallet->frozen_balance - (float) $withdrawal->amount;

                // Ensure balances are safe
                if ($newBalance < 0 || $newFrozen < 0) {
                    throw new Exception('Fatal error: completing this withdrawal would result in negative balances.');
                }

                $this->walletRepository->updateBalances($wallet->id, $newBalance, $newFrozen);

                // Update withdrawal status
                $withdrawal->update(['status' => 'succeeded']);

                // Create ledger entry explaining the debit
                $idempotencyKey = "withdrawal_success_{$withdrawal->id}";
                $this->transactionService->logTransaction(new CreateTransactionDTO(
                    wallet_id: $wallet->id,
                    category: 'withdrawal',
                    debit_amount: (float) $withdrawal->amount,
                    credit_amount: 0.0,
                    balance_after: $newBalance,
                    idempotency_key: $idempotencyKey,
                    reference_id: $withdrawal->id,
                    description: "Withdrawal of " . number_format($withdrawal->amount, 2) . " {$wallet->currency} successfully settled to bank."
                ));
            } else {
                // Release Hold: subtract from frozen_balance only (balance remains unchanged)
                $newFrozen = (float) $wallet->frozen_balance - (float) $withdrawal->amount;
                if ($newFrozen < 0) {
                    $newFrozen = 0.0;
                }

                $this->walletRepository->updateBalances($wallet->id, (float) $wallet->balance, $newFrozen);

                // Update withdrawal status
                $withdrawal->update([
                    'status' => 'failed',
                    'failure_reason' => $failureReason ?? 'Async clearing settlement failed.'
                ]);

                // No ledger entry created since balance didn't change. Funds are back to spendable.
            }

            return $withdrawal->refresh();
        });
    }

    /**
     * Find a withdrawal by ID.
     */
    public function getWithdrawal(string $id): ?Withdrawal
    {
        return $this->withdrawalRepository->findById($id);
    }

    /**
     * List paginated withdrawals.
     */
    public function listWithdrawals(int $perPage = 15, ?string $walletId = null, ?string $status = null)
    {
        return $this->withdrawalRepository->paginateWithdrawals($perPage, $walletId, $status);
    }
}

