<?php

namespace Modules\Employee\Controllers;

use App\Http\Controllers\Controller;
use Modules\Employee\Services\WalletService;
use Modules\Employee\DTOs\CreateWalletDTO;
use Modules\Employee\Resources\WalletResource;
use Modules\Transaction\Resources\TransactionResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Exception;

class WalletController extends Controller
{
    public function __construct(
        protected WalletService $walletService
    ) {}

    /**
     * Create a wallet for an employee.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|uuid|exists:employees,id',
            'name' => 'required|string|max:255',
            'currency' => 'required|string|size:3',
            'balance' => 'sometimes|numeric|min:0',
        ]);

        try {
            $dto = CreateWalletDTO::fromRequest($validated);
            $wallet = $this->walletService->createWallet($dto);

            return response()->json([
                'success' => true,
                'message' => 'Wallet created successfully.',
                'data' => new WalletResource($wallet)
            ], 201);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Credit a wallet.
     */
    public function credit(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|gt:0',
            'category' => 'required|string|in:payroll_deposit,bonus,refund,transfer_in',
            'idempotency_key' => 'required|string|max:255',
            'reference_id' => 'sometimes|nullable|string|max:255',
            'description' => 'sometimes|nullable|string|max:1000',
        ]);

        try {
            $transaction = $this->walletService->creditWallet(
                walletId: $id,
                amount: (float) $validated['amount'],
                category: $validated['category'],
                idempotencyKey: $validated['idempotency_key'],
                referenceId: $validated['reference_id'] ?? null,
                description: $validated['description'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Wallet credited successfully.',
                'data' => new TransactionResource($transaction)
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Debit a wallet.
     */
    public function debit(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|gt:0',
            'category' => 'required|string|in:withdrawal,fee,savings_allocation,transfer_out',
            'idempotency_key' => 'required|string|max:255',
            'reference_id' => 'sometimes|nullable|string|max:255',
            'description' => 'sometimes|nullable|string|max:1000',
        ]);

        try {
            $transaction = $this->walletService->debitWallet(
                walletId: $id,
                amount: (float) $validated['amount'],
                category: $validated['category'],
                idempotencyKey: $validated['idempotency_key'],
                referenceId: $validated['reference_id'] ?? null,
                description: $validated['description'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Wallet debited successfully.',
                'data' => new TransactionResource($transaction)
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Transfer funds between wallets.
     */
    public function transfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'source_wallet_id' => 'required|uuid|exists:wallets,id',
            'destination_wallet_id' => 'required|uuid|exists:wallets,id',
            'amount' => 'required|numeric|gt:0',
            'idempotency_key' => 'required|string|max:255',
            'reference_id' => 'sometimes|nullable|string|max:255',
            'description' => 'sometimes|nullable|string|max:1000',
        ]);

        try {
            [$sourceTx, $destTx] = $this->walletService->transferFunds(
                sourceWalletId: $validated['source_wallet_id'],
                destinationWalletId: $validated['destination_wallet_id'],
                amount: (float) $validated['amount'],
                idempotencyKey: $validated['idempotency_key'],
                referenceId: $validated['reference_id'] ?? null,
                description: $validated['description'] ?? null
            );

            return response()->json([
                'success' => true,
                'message' => 'Funds transferred successfully.',
                'data' => [
                    'source_transaction' => new TransactionResource($sourceTx),
                    'destination_transaction' => new TransactionResource($destTx),
                ]
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }
}

