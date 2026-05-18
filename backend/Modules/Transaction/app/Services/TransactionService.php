<?php

namespace Modules\Transaction\Services;

use Modules\Transaction\Repositories\TransactionRepositoryInterface;
use Modules\Transaction\Models\Transaction;
use Modules\Transaction\DTOs\CreateTransactionDTO;
use Illuminate\Pagination\LengthAwarePaginator;

class TransactionService
{
    public function __construct(
        protected TransactionRepositoryInterface $transactionRepository
    ) {}

    /**
     * Log a transaction with idempotency checks.
     */
    public function logTransaction(CreateTransactionDTO $dto): Transaction
    {
        // First check if idempotency key already exists to prevent duplicate execution
        $existing = $this->transactionRepository->findByIdempotencyKey($dto->idempotency_key);
        if ($existing) {
            return $existing;
        }

        return $this->transactionRepository->createTransaction($dto);
    }

    /**
     * Check if a transaction has already been processed with this idempotency key.
     */
    public function isDuplicate(string $key): bool
    {
        return $this->transactionRepository->findByIdempotencyKey($key) !== null;
    }

    /**
     * Get paginated transaction ledger history.
     */
    public function getLedger(int $perPage = 15, ?string $walletId = null, ?string $type = null, ?string $category = null): LengthAwarePaginator
    {
        return $this->transactionRepository->paginateTransactions($perPage, $walletId, $type, $category);
    }
}

