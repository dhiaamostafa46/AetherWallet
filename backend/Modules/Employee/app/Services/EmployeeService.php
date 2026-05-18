<?php

namespace Modules\Employee\Services;

use Modules\Employee\Repositories\EmployeeRepositoryInterface;
use Modules\Employee\DTOs\CreateEmployeeDTO;
use Modules\Employee\Models\Employee;
use Illuminate\Pagination\LengthAwarePaginator;

class EmployeeService
{
    public function __construct(
        protected EmployeeRepositoryInterface $employeeRepository
    ) {}

    public function getEmployeeById(string $id): ?Employee
    {
        return $this->employeeRepository->findById($id);
    }

    public function createEmployee(CreateEmployeeDTO $dto): Employee
    {
        // Check if employee with email already exists
        $existing = $this->employeeRepository->findByEmail($dto->email);
        if ($existing) {
            throw new \Exception("Employee with email {$dto->email} already exists.");
        }

        return $this->employeeRepository->createEmployee($dto);
    }

    public function updateStatus(string $id, string $status): bool
    {
        if (!in_array($status, ['active', 'suspended', 'terminated'])) {
            throw new \InvalidArgumentException("Invalid status: {$status}");
        }

        return $this->employeeRepository->updateStatus($id, $status);
    }

    public function listEmployees(int $perPage = 15, ?string $search = null, ?string $status = null): LengthAwarePaginator
    {
        return $this->employeeRepository->paginateEmployees($perPage, $search, $status);
    }
}

