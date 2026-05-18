<?php

namespace Modules\Employee\Repositories;

use Modules\Employee\Models\Wallet;
use Modules\Employee\DTOs\CreateWalletDTO;
use Illuminate\Database\Eloquent\Collection;
use App\Repositories\BaseRepository;

class WalletRepository extends BaseRepository implements WalletRepositoryInterface
{
    /**
     * Get searchable fields array.
     */
    public function getFieldsSearchable(): array
    {
        return ['currency', 'employee_id'];
    }

    /**
     * Configure the Model.
     */
    public function model(): string
    {
        return Wallet::class;
    }

    /**
     * Find a wallet by primary key.
     */
    public function findById(string $id): ?Wallet
    {
        return $this->model->with('employee')->find($id);
    }

    /**
     * Find a wallet by primary key with exclusive row lock.
     */
    public function findByIdWithLock(string $id): ?Wallet
    {
        return $this->model->lockForUpdate()->find($id);
    }

    /**
     * Find a wallet by employee and currency.
     */
    public function findByEmployeeAndCurrency(string $employeeId, string $currency): ?Wallet
    {
        return $this->model->where('employee_id', $employeeId)
            ->where('currency', strtoupper($currency))
            ->first();
    }

    /**
     * Find a wallet by employee and currency with exclusive row lock.
     */
    public function findByEmployeeAndCurrencyWithLock(string $employeeId, string $currency): ?Wallet
    {
        return $this->model->lockForUpdate()
            ->where('employee_id', $employeeId)
            ->where('currency', strtoupper($currency))
            ->first();
    }

    /**
     * Create a new wallet using DTO.
     */
    public function createWallet(CreateWalletDTO $dto): Wallet
    {
        return $this->model->create($dto->toArray());
    }

    /**
     * Get all wallets associated with a specific employee.
     */
    public function getByEmployeeId(string $employeeId): Collection
    {
        return $this->model->where('employee_id', $employeeId)->get();
    }

    /**
     * Update wallet balance and frozen balance.
     */
    public function updateBalances(string $id, float $balance, float $frozenBalance): bool
    {
        $wallet = $this->findById($id);
        if (!$wallet) {
            return false;
        }
        return $wallet->update([
            'balance' => $balance,
            'frozen_balance' => $frozenBalance,
        ]);
    }
}
