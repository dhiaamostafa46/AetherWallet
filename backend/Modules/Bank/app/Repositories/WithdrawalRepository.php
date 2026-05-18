<?php

namespace Modules\Bank\Repositories;

use Modules\Bank\Models\Withdrawal;
use Modules\Bank\DTOs\CreateWithdrawalDTO;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Repositories\BaseRepository;

class WithdrawalRepository extends BaseRepository implements WithdrawalRepositoryInterface
{
    /**
     * Get searchable fields array.
     */
    public function getFieldsSearchable(): array
    {
        return ['status', 'wallet_id', 'bank_transaction_id'];
    }

    /**
     * Configure the Model.
     */
    public function model(): string
    {
        return Withdrawal::class;
    }

    /**
     * Find a withdrawal by primary key.
     */
    public function findById(string $id): ?Withdrawal
    {
        return $this->model->with('wallet.employee')->find($id);
    }

    /**
     * Find a withdrawal by bank transaction ID.
     */
    public function findByBankTransactionId(string $bankTransactionId): ?Withdrawal
    {
        return $this->model->with('wallet.employee')->where('bank_transaction_id', $bankTransactionId)->first();
    }

    /**
     * Create a new withdrawal using DTO.
     */
    public function createWithdrawal(CreateWithdrawalDTO $dto): Withdrawal
    {
        $data = $dto->toArray();

        // Automatically populate currency from wallet if not provided
        if (empty($data['currency']) && !empty($data['wallet_id'])) {
            $wallet = \Modules\Employee\Models\Wallet::find($data['wallet_id']);
            if ($wallet) {
                $data['currency'] = $wallet->currency;
            }
        }

        // Automatically set idempotency_key if not provided
        if (empty($data['idempotency_key'])) {
            $data['idempotency_key'] = 'withdrawal_' . uniqid() . '_' . bin2hex(random_bytes(4));
        }

        return $this->model->create($data);
    }

    /**
     * Update withdrawal status and failure reason.
     */
    public function updateStatus(string $id, string $status, ?string $failureReason = null): bool
    {
        $withdrawal = $this->findById($id);
        if (!$withdrawal) {
            return false;
        }

        return $withdrawal->update([
            'status' => $status,
            'failure_reason' => $failureReason,
        ]);
    }

    /**
     * Paginated list of withdrawals with custom filters.
     */
    public function paginateWithdrawals(int $perPage = 15, ?string $walletId = null, ?string $status = null): LengthAwarePaginator
    {
        $query = $this->model->query()->with('wallet.employee');

        if ($walletId) {
            $query->where('wallet_id', $walletId);
        }

        if ($status) {
            $query->where('status', $status);
        }

        return $query->latest()->paginate($perPage);
    }
}
