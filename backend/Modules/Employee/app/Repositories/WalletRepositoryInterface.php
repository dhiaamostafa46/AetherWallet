<?php

namespace Modules\Employee\Repositories;

use Modules\Employee\Models\Wallet;
use Modules\Employee\DTOs\CreateWalletDTO;
use Illuminate\Database\Eloquent\Collection;

interface WalletRepositoryInterface
{
    public function findById(string $id): ?Wallet;

    public function findByIdWithLock(string $id): ?Wallet;

    public function findByEmployeeAndCurrency(string $employeeId, string $currency): ?Wallet;

    public function findByEmployeeAndCurrencyWithLock(string $employeeId, string $currency): ?Wallet;

    public function createWallet(CreateWalletDTO $dto): Wallet;

    public function getByEmployeeId(string $employeeId): Collection;

    public function updateBalances(string $id, float $balance, float $frozenBalance): bool;
}
