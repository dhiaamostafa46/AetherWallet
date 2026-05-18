<?php

namespace Modules\Transaction\Repositories;

use Modules\Transaction\Models\Transaction;
use Modules\Transaction\DTOs\CreateTransactionDTO;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Repositories\BaseRepository;

class TransactionRepository extends BaseRepository implements TransactionRepositoryInterface
{
    /**
     * Get searchable fields array.
     */
    public function getFieldsSearchable(): array
    {
        return ['type', 'category', 'wallet_id'];
    }

    /**
     * Configure the Model.
     */
    public function model(): string
    {
        return Transaction::class;
    }

    /**
     * Find a transaction by primary key.
     */
    public function findById(string $id): ?Transaction
    {
        return $this->model->with('wallet.employee')->find($id);
    }

    /**
     * Find a transaction by idempotency key.
     */
    public function findByIdempotencyKey(string $key): ?Transaction
    {
        return $this->model->where('idempotency_key', $key)->first();
    }

    /**
     * Create a new transaction ledger record using DTO.
     */
    public function createTransaction(CreateTransactionDTO $dto): Transaction
    {
        $data = $dto->toArray();
        
        // Automatically populate currency from wallet if not provided
        if (empty($data['currency']) && !empty($data['wallet_id'])) {
            $wallet = \Modules\Employee\Models\Wallet::find($data['wallet_id']);
            if ($wallet) {
                $data['currency'] = $wallet->currency;
            }
        }
        
        // Automatically set audit tracking performed_by
        if (empty($data['performed_by'])) {
            $data['performed_by'] = \Illuminate\Support\Facades\Auth::check() ? 'user:' . \Illuminate\Support\Facades\Auth::id() : 'system';
        }

        return $this->model->create($data);
    }

    /**
     * Paginated list of transactions with custom filters.
     */
    public function paginateTransactions(int $perPage = 15, ?string $walletId = null, ?string $type = null, ?string $category = null): LengthAwarePaginator
    {
        $query = $this->model->query()->with('wallet.employee');

        if ($walletId) {
            $query->where('wallet_id', $walletId);
        }

        if ($type) {
            if ($type === 'credit') {
                $query->where('credit_amount', '>', 0);
            } elseif ($type === 'debit') {
                $query->where('debit_amount', '>', 0);
            }
        }

        if ($category) {
            $query->where('category', $category);
        }

        return $query->latest()->paginate($perPage);
    }
}
