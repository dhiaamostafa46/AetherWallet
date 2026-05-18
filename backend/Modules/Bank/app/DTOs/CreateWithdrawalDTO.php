<?php

namespace Modules\Bank\DTOs;

class CreateWithdrawalDTO
{
    public function __construct(
        public readonly string $wallet_id,
        public readonly float $amount,
        public readonly string $status = 'pending',
        public readonly ?string $bank_transaction_id = null,
        public readonly ?string $failure_reason = null
    ) {}

    public function toArray(): array
    {
        return [
            'wallet_id' => $this->wallet_id,
            'amount' => $this->amount,
            'status' => $this->status,
            'bank_transaction_id' => $this->bank_transaction_id ?? 'TXN_' . uniqid(),
            'failure_reason' => $this->failure_reason,
        ];
    }
}

