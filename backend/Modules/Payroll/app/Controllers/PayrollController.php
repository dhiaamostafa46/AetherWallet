<?php

namespace Modules\Payroll\Controllers;

use App\Http\Controllers\Controller;
use Modules\Payroll\Services\PayrollIntegrationService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Exception;

class PayrollController extends Controller
{
    public function __construct(
        protected PayrollIntegrationService $payrollService
    ) {}

    /**
     * Webhook endpoint to sync/onboard employee from external HR system.
     */
    public function syncEmployee(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'external_payroll_id' => 'required|string|max:255',
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'status' => 'sometimes|string|in:active,suspended,terminated',
            'currency' => 'sometimes|string|size:3',
        ]);

        try {
            $result = $this->payrollService->syncEmployee($validated);

            return response()->json([
                'success' => true,
                'message' => 'Employee synced from payroll partner successfully.',
                'data' => $result
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Webhook endpoint to offboard/terminate employee from external HR system.
     */
    public function offboard(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'external_payroll_id' => 'required|string|max:255',
            'offboarding_reason' => 'sometimes|nullable|string|max:255',
            'termination_date' => 'sometimes|nullable|date_format:Y-m-d',
        ]);

        try {
            $result = $this->payrollService->offboardEmployee($validated);

            return response()->json([
                'success' => true,
                'message' => 'Employee offboarded successfully.',
                'data' => $result
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Webhook endpoint to trigger a salary payment run.
     */
    public function salaryRun(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'payroll_run_id' => 'required|string|max:255',
            'period' => 'required|string|regex:/^\d{4}-\d{2}$/', // YYYY-MM
            'payments' => 'required|array|min:1',
            'payments.*.external_payroll_id' => 'required|string|max:255',
            'payments.*.amount' => 'required|numeric|gt:0',
            'payments.*.currency' => 'required|string|size:3',
        ]);

        try {
            $result = $this->payrollService->processSalaryRun($validated);

            return response()->json([
                'success' => true,
                'message' => 'Salary run processed.',
                'data' => $result
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Get the real-time status and error report of a specific salary run batch.
     */
    public function getSalaryRunStatus(string $id): JsonResponse
    {
        $status = $this->payrollService->getSalaryRunStatus($id);

        if (!$status) {
            return response()->json([
                'success' => false,
                'message' => 'Salary run batch not found.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $status
        ]);
    }
}

