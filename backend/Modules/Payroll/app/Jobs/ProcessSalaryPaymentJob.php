<?php

namespace Modules\Payroll\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Modules\Employee\Services\WalletService;
use Modules\Employee\Repositories\EmployeeRepositoryInterface;
use Modules\Employee\DTOs\CreateWalletDTO;
use Illuminate\Support\Facades\Log;
use Exception;

class ProcessSalaryPaymentJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Create a new job instance.
     */
    public function __construct(protected array $paymentData, protected string $payrollRunId, protected string $period)
    {
    }

    /**
     * Execute the job.
     */
    public function handle(
        EmployeeRepositoryInterface $employeeRepository,
        WalletService $walletService
    ): void {
        $payrollRunId = $this->payrollRunId;
        $extId = $this->paymentData['external_payroll_id'];
        $amount = (float) $this->paymentData['amount'];
        $currency = strtoupper($this->paymentData['currency']);

        try {
            // Find employee
            $employee = $employeeRepository->findByExternalPayrollId($extId);
            if (!$employee) {
                throw new Exception("Employee with External Payroll ID {$extId} not found.");
            }

            if ($employee->status === 'terminated') {
                throw new Exception("Cannot pay terminated employee.");
            }

            // Find or create their salary wallet of the target currency
            $walletName = "Salary Wallet ({$currency})";
            $wallet = \Modules\Employee\Models\Wallet::where('employee_id', $employee->id)->where('name', $walletName)->first();
            if (!$wallet) {
                $wallet = $walletService->createWallet(new \Modules\Employee\DTOs\CreateWalletDTO(
                    employee_id: $employee->id,
                    name: $walletName,
                    currency: $currency
                ));
            }

            // Create a unique, highly deterministic idempotency key for this employee's payment in this run
            $idempotencyKey = "payroll_{$this->payrollRunId}_{$employee->id}_{$currency}";

            // Deposit funds
            $walletService->creditWallet(
                walletId: $wallet->id,
                amount: $amount,
                category: 'payroll_deposit',
                idempotencyKey: $idempotencyKey,
                referenceId: $this->payrollRunId,
                description: "Salary deposit for period {$this->period}."
            );

            Log::info("Async Salary deposit succeeded for Employee {$extId} in Payroll Run: {$this->payrollRunId}");

            // Atomic cache success update
            \Illuminate\Support\Facades\Cache::lock("lock_{$payrollRunId}", 10)->block(5, function () use ($payrollRunId) {
                $state = \Illuminate\Support\Facades\Cache::get("payroll_run_{$payrollRunId}");
                if ($state) {
                    $state['successful_jobs']++;
                    $state['pending_jobs']--;
                    if ($state['pending_jobs'] <= 0) {
                        $state['status'] = $state['failed_jobs'] > 0 ? 'completed_with_errors' : 'completed';
                    }
                    \Illuminate\Support\Facades\Cache::put("payroll_run_{$payrollRunId}", $state, now()->addDays(7));
                }
            });

        } catch (Exception $e) {
            Log::error("Async Salary deposit failed for Employee {$extId} in Payroll Run {$this->payrollRunId}: " . $e->getMessage());

            // Atomic cache failure update
            \Illuminate\Support\Facades\Cache::lock("lock_{$payrollRunId}", 10)->block(5, function () use ($payrollRunId, $extId, $amount, $currency, $e) {
                $state = \Illuminate\Support\Facades\Cache::get("payroll_run_{$payrollRunId}");
                if ($state) {
                    $state['failed_jobs']++;
                    $state['pending_jobs']--;
                    $state['errors'][] = [
                        'external_payroll_id' => $extId,
                        'amount' => $amount,
                        'currency' => $currency,
                        'error' => $e->getMessage(),
                        'failed_at' => now()->toIso8601String()
                    ];
                    if ($state['pending_jobs'] <= 0) {
                        $state['status'] = 'completed_with_errors';
                    }
                    \Illuminate\Support\Facades\Cache::put("payroll_run_{$payrollRunId}", $state, now()->addDays(7));
                }
            });
        }
    }
}
