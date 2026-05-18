<?php

namespace Modules\Employee\DTOs;

class CreateWalletDTO
{
    public function __construct(
        public readonly string $employee_id,
        public readonly string $name,
        public readonly string $currency,
        public readonly float $balance = 0.0
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            employee_id: $data['employee_id'],
            name: $data['name'],
            currency: strtoupper($data['currency']),
            balance: (float) ($data['balance'] ?? 0.0)
        );
    }

    public function toArray(): array
    {
        return [
            'employee_id' => $this->employee_id,
            'name' => $this->name,
            'currency' => $this->currency,
            'balance' => 0.0,
            'frozen_balance' => 0.0,
        ];
    }
}

