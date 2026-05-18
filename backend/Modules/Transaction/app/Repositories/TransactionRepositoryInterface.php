<?php

namespace Modules\Transaction\Repositories;

use Modules\Transaction\Models\Transaction;
use Modules\Transaction\DTOs\CreateTransactionDTO;
use Illuminate\Pagination\LengthAwarePaginator;

interface TransactionRepositoryInterface
{
    public function findById(string $id): ?Transaction;

    public function findByIdempotencyKey(string $key): ?Transaction;

    public function createTransaction(CreateTransactionDTO $dto): Transaction;

    public function paginateTransactions(int $perPage = 15, ?string $walletId = null, ?string $type = null, ?string $category = null): LengthAwarePaginator;
}
