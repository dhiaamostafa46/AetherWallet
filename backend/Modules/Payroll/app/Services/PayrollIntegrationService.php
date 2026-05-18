<?php

namespace Modules\Payroll\Services;

use Modules\Employee\Services\EmployeeService;
use Modules\Employee\Services\WalletService;
use Modules\Employee\DTOs\CreateEmployeeDTO;
use Modules\Employee\DTOs\CreateWalletDTO;
use Modules\Employee\Repositories\EmployeeRepositoryInterface;
use Modules\Employee\Repositories\WalletRepositoryInterface;
use Illuminate\Support\Facades\Log;
use Exception;

class PayrollIntegrationService
{
    public function __construct(
        protected EmployeeService $employeeService,
        protected WalletService $walletService,
        protected EmployeeRepositoryInterface $employeeRepository,
        protected WalletRepositoryInterface $walletRepository
    ) {}

    /**
     * React to employee onboarding and status changes from simulated HR system.
     */
    public function syncEmployee(array $data): array
    {
        $externalPayrollId = $data['external_payroll_id'];
        $email = $data['email'];

        // Check if employee already exists by external payroll ID or email
        $employee = $this->employeeRepository->findByExternalPayrollId($externalPayrollId);
        if (!$employee) {
            $employee = $this->employeeRepository->findByEmail($email);
        }

        if ($employee) {
            // Update status or other fields
            $this->employeeService->updateStatus($employee->id, $data['status'] ?? $employee->status);
            $employee->update([
                'first_name' => $data['first_name'] ?? $employee->first_name,
                'last_name' => $data['last_name'] ?? $employee->last_name,
                'external_payroll_id' => $externalPayrollId
            ]);
            Log::info("Synced existing employee: {$employee->id} from external payroll.");
            $action = 'updated';
        } else {
            // Create new employee
            $employee = $this->employeeService->createEmployee(new CreateEmployeeDTO(
                first_name: $data['first_name'],
                last_name: $data['last_name'],
                email: $email,
                status: $data['status'] ?? 'active',
                external_payroll_id: $externalPayrollId
            ));

            // Automatically provision a default Salary Wallet in EGP or USD
            $currency = $data['currency'] ?? 'USD';
            $this->walletService->createWallet(new CreateWalletDTO(
                employee_id: $employee->id,
                name: "Salary Wallet ({$currency})",
                currency: $currency
            ));

            Log::info("Onboarded new employee: {$employee->id} with default {$currency} wallet.");
            $action = 'created';
        }

        return [
            'success' => true,
            'action' => $action,
            'employee_id' => $employee->id,
        ];
    }

    /**
     * React to employee offboarding/termination from simulated HR system.
     */
    public function offboardEmployee(array $data): array
    {
        $externalPayrollId = $data['external_payroll_id'];

        $employee = $this->employeeRepository->findByExternalPayrollId($externalPayrollId);
        if (!$employee) {
            throw new Exception("Employee with External Payroll ID {$externalPayrollId} not found.");
        }

        if ($employee->status === 'terminated') {
            Log::info("Employee {$employee->id} is already offboarded/terminated.");
            return [
                'success' => true,
                'action' => 'already_offboarded',
                'employee_id' => $employee->id,
                'status' => $employee->status,
            ];
        }

        // Update employee status to terminated
        $this->employeeService->updateStatus($employee->id, 'terminated');
        
        Log::info("Offboarded employee: {$employee->id} from external payroll. Reason: " . ($data['offboarding_reason'] ?? 'None'));

        return [
            'success' => true,
            'action' => 'offboarded',
            'employee_id' => $employee->id,
            'status' => 'terminated',
            'offboarding_reason' => $data['offboarding_reason'] ?? null,
            'termination_date' => $data['termination_date'] ?? now()->toDateString(),
        ];
    }

    /**
     * Processes salary runs.
     * $payrollData contains:
     * - 'payroll_run_id': uniquely identifies this run (idempotency key)
     * - 'period': e.g. '2026-05'
     * - 'payments': array of ['external_payroll_id' => '...', 'amount' => 1500, 'currency' => 'USD']
     */
    public function processSalaryRun(array $payrollData): array
    {
        $payrollRunId = $payrollData['payroll_run_id'];
        $period = $payrollData['period'];
        $payments = $payrollData['payments'];
        $totalJobs = count($payments);

        // Initialize cache tracking state
        \Illuminate\Support\Facades\Cache::put("payroll_run_{$payrollRunId}", [
            'payroll_run_id' => $payrollRunId,
            'period' => $period,
            'total_jobs' => $totalJobs,
            'pending_jobs' => $totalJobs,
            'successful_jobs' => 0,
            'failed_jobs' => 0,
            'status' => 'processing',
            'errors' => [],
            'created_at' => now()->toIso8601String()
        ], now()->addDays(7)); // Keep batch report for 7 days

        foreach ($payments as $payment) {
            \Modules\Payroll\Jobs\ProcessSalaryPaymentJob::dispatch($payment, $payrollRunId, $period);
        }

        return [
            'payroll_run_id' => $payrollRunId,
            'period' => $period,
            'status' => 'processing',
            'total_jobs' => $totalJobs,
            'message' => 'Salary run batch offloaded to background queue workers successfully.'
        ];
    }

    /**
     * Get the real-time processing status of a payroll batch run.
     */
    public function getSalaryRunStatus(string $payrollRunId): ?array
    {
        return \Illuminate\Support\Facades\Cache::get("payroll_run_{$payrollRunId}");
    }
}

