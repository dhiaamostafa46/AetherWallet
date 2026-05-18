<?php

namespace Modules\Employee\Repositories;

use Modules\Employee\Models\Employee;
use Modules\Employee\DTOs\CreateEmployeeDTO;
use Illuminate\Pagination\LengthAwarePaginator;

interface EmployeeRepositoryInterface
{
    public function findById(string $id): ?Employee;

    public function findByEmail(string $email): ?Employee;

    public function findByExternalPayrollId(string $externalPayrollId): ?Employee;

    public function createEmployee(CreateEmployeeDTO $dto): Employee;

    public function updateStatus(string $id, string $status): bool;

    public function paginateEmployees(int $perPage = 15, ?string $search = null, ?string $status = null): LengthAwarePaginator;
}
