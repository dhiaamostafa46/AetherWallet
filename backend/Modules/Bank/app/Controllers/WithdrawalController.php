<?php

namespace Modules\Bank\Controllers;

use App\Http\Controllers\Controller;
use Modules\Bank\Services\WithdrawalService;
use Modules\Bank\Resources\WithdrawalResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Exception;

class WithdrawalController extends Controller
{
    public function __construct(
        protected WithdrawalService $withdrawalService
    ) {}

    /**
     * Display a listing of withdrawals.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', 15);
        $walletId = $request->query('wallet_id');
        $status = $request->query('status');

        $withdrawals = $this->withdrawalService->listWithdrawals($perPage, $walletId, $status);

        return response()->json([
            'success' => true,
            'data' => WithdrawalResource::collection($withdrawals),
            'meta' => [
                'current_page' => $withdrawals->currentPage(),
                'last_page' => $withdrawals->lastPage(),
                'per_page' => $withdrawals->perPage(),
                'total' => $withdrawals->total(),
            ]
        ]);
    }

    /**
     * Store a newly created withdrawal request.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'wallet_id' => 'required|uuid|exists:wallets,id',
            'amount' => 'required|numeric|gt:0',
        ]);

        try {
            $withdrawal = $this->withdrawalService->requestWithdrawal(
                walletId: $validated['wallet_id'],
                amount: (float) $validated['amount']
            );

            return response()->json([
                'success' => true,
                'message' => 'Withdrawal requested successfully. Funds are pending clearing and have been locked.',
                'data' => new WithdrawalResource($withdrawal)
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Callback / Webhook endpoint to simulate async settlement confirmations from clearing bank.
     */
    public function bankCallback(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'bank_transaction_id' => 'required|string',
            'status' => 'required|string|in:success,failed',
            'failure_reason' => 'sometimes|nullable|string|max:255',
        ]);

        try {
            $isSuccess = $validated['status'] === 'success';
            $withdrawal = $this->withdrawalService->confirmSettlement(
                bankTransactionId: $validated['bank_transaction_id'],
                isSuccess: $isSuccess,
                failureReason: $validated['failure_reason'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Bank settlement confirmation processed successfully.',
                'data' => new WithdrawalResource($withdrawal)
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Display the specified withdrawal.
     */
    public function show(string $id): JsonResponse
    {
        $withdrawal = $this->withdrawalService->getWithdrawal($id);

        if (!$withdrawal) {
            return response()->json([
                'success' => false,
                'message' => 'Withdrawal request not found.'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => new WithdrawalResource($withdrawal)
        ]);
    }
}

