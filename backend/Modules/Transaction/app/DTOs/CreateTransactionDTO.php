<?php

namespace Modules\Transaction\DTOs;

class CreateTransactionDTO
{
    public function __construct(
        public readonly string $wallet_id,
        public readonly string $category,
        public readonly float $debit_amount,
        public readonly float $credit_amount,
        public readonly float $balance_after,
        public readonly string $idempotency_key,
        public readonly ?string $reference_id = null,
        public readonly ?string $description = null
    ) {}

    public function toArray(): array
    {
        return [
            'wallet_id' => $this->wallet_id,
            'category' => $this->category,
            'debit_amount' => $this->debit_amount,
            'credit_amount' => $this->credit_amount,
            'balance_after' => $this->balance_after,
            'reference_id' => $this->reference_id,
            'idempotency_key' => $this->idempotency_key,
            'description' => $this->description,
        ];
    }
}

