<?php

namespace Modules\Transaction\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Modules\Employee\Resources\WalletResource;

class TransactionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        $isCredit = (float) $this->credit_amount > 0;
        
        return [
            'id' => $this->id,
            'wallet_id' => $this->wallet_id,
            'category' => $this->category,
            'type' => $isCredit ? 'credit' : 'debit',
            'amount' => $isCredit ? (float) $this->credit_amount : (float) $this->debit_amount,
            'debit_amount' => (float) $this->debit_amount,
            'credit_amount' => (float) $this->credit_amount,
            'balance_after' => (float) $this->balance_after,
            'reference_id' => $this->reference_id,
            'idempotency_key' => $this->idempotency_key,
            'description' => $this->description,
            'wallet' => new WalletResource($this->whenLoaded('wallet')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

