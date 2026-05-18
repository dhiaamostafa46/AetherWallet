<?php

namespace Modules\Employee\Repositories;

use Modules\Employee\Models\Employee;
use Modules\Employee\DTOs\CreateEmployeeDTO;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Repositories\BaseRepository;

class EmployeeRepository extends BaseRepository implements EmployeeRepositoryInterface
{
    /**
     * Get searchable fields array.
     */
    public function getFieldsSearchable(): array
    {
        return ['first_name', 'last_name', 'email', 'status'];
    }

    /**
     * Configure the Model.
     */
    public function model(): string
    {
        return Employee::class;
    }

    /**
     * Find an employee by primary key.
     */
    public function findById(string $id): ?Employee
    {
        return $this->model->with('wallets')->find($id);
    }

    /**
     * Find an employee by email.
     */
    public function findByEmail(string $email): ?Employee
    {
        return $this->model->where('email', $email)->first();
    }

    /**
     * Find an employee by external payroll reference.
     */
    public function findByExternalPayrollId(string $externalPayrollId): ?Employee
    {
        return $this->model->where('external_payroll_id', $externalPayrollId)->first();
    }

    public function createEmployee(CreateEmployeeDTO $dto): Employee
    {
        $data = $dto->toArray();
        if (empty($data['external_payroll_id'])) {
            // Auto-generate Job Number: e.g. EMP-10001
            $latestEmployee = Employee::where('external_payroll_id', 'like', 'EMP-%')
                ->orderBy('created_at', 'desc')
                ->first();
            $nextNumber = 10001;
            if ($latestEmployee && $latestEmployee->external_payroll_id) {
                if (preg_match('/EMP-(\d+)/', $latestEmployee->external_payroll_id, $matches)) {
                    $nextNumber = intval($matches[1]) + 1;
                }
            }
            $data['external_payroll_id'] = 'EMP-' . $nextNumber;
        }

        return $this->model->create($data);
    }

    /**
     * Update employee employment status.
     */
    public function updateStatus(string $id, string $status): bool
    {
        $employee = $this->findById($id);
        if (!$employee) {
            return false;
        }
        return $employee->update(['status' => $status]);
    }

    /**
     * Paginated list of employees with custom filters.
     */
    public function paginateEmployees(int $perPage = 15, ?string $search = null, ?string $status = null): LengthAwarePaginator
    {
        $query = $this->model->with('wallets');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status) {
            $query->where('status', $status);
        }

        return $query->latest()->paginate($perPage);
    }
}
