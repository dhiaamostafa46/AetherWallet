<?php

namespace Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use Modules\Transaction\Services\TransactionService;
use Modules\Transaction\Resources\TransactionResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class TransactionController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    /**
     * Display a listing of transaction ledger entries.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->query('per_page', 15);
        $walletId = $request->query('wallet_id');
        $type = $request->query('type');
        $category = $request->query('category');

        $transactions = $this->transactionService->getLedger($perPage, $walletId, $type, $category);

        return response()->json([
            'success' => true,
            'data' => TransactionResource::collection($transactions),
            'meta' => [
                'current_page' => $transactions->currentPage(),
                'last_page' => $transactions->lastPage(),
                'per_page' => $transactions->perPage(),
                'total' => $transactions->total(),
            ]
        ]);
    }
}

