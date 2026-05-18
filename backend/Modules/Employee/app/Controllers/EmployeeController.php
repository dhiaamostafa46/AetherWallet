<?php

namespace Modules\Employee\Controllers;

use App\Http\Controllers\Controller;
use Modules\Employee\Services\EmployeeService;
use Modules\Employee\DTOs\CreateEmployeeDTO;
use Modules\Employee\Resources\EmployeeResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Exception;

class EmployeeController extends Controller
{
    public function __construct(
        protected EmployeeService $employeeService
    ) {}

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', 15);
        $search = $request->query('search');
        $status = $request->query('status');

        $employees = $this->employeeService->listEmployees($perPage, $search, $status);

        return response()->json([
            'success' => true,
            'data' => EmployeeResource::collection($employees),
            'meta' => [
                'current_page' => $employees->currentPage(),
                'last_page' => $employees->lastPage(),
                'per_page' => $employees->perPage(),
                'total' => $employees->total(),
            ]
        ]);
    }

    /**
     * Store a newly created employee in storage.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'status' => 'sometimes|string|in:active,suspended,terminated',
            'external_payroll_id' => 'sometimes|nullable|string|max:255',
        ]);

        try {
            $dto = CreateEmployeeDTO::fromRequest($validated);
            $employee = $this->employeeService->createEmployee($dto);

            return response()->json([
                'success' => true,
                'message' => 'Employee created successfully.',
                'data' => new EmployeeResource($employee)
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Display the specified employee.
     */
    public function show(string $id): JsonResponse
    {
        $employee = $this->employeeService->getEmployeeById($id);
        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => new EmployeeResource($employee)
        ]);
    }

    /**
     * Update the status of the employee.
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|string|in:active,suspended,terminated',
        ]);

        try {
            $this->employeeService->updateStatus($id, $validated['status']);

            return response()->json([
                'success' => true,
                'message' => "Employee status successfully changed to {$validated['status']}."
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }
}

