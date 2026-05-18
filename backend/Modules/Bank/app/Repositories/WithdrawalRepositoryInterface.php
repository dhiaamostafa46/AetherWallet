<?php

namespace Modules\Bank\Repositories;

use Modules\Bank\Models\Withdrawal;
use Modules\Bank\DTOs\CreateWithdrawalDTO;
use Illuminate\Pagination\LengthAwarePaginator;

interface WithdrawalRepositoryInterface
{
    public function findById(string $id): ?Withdrawal;

    public function findByBankTransactionId(string $bankTransactionId): ?Withdrawal;

    public function createWithdrawal(CreateWithdrawalDTO $dto): Withdrawal;

    public function updateStatus(string $id, string $status, ?string $failureReason = null): bool;

    public function paginateWithdrawals(int $perPage = 15, ?string $walletId = null, ?string $status = null): LengthAwarePaginator;
}
