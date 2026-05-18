<?php

namespace Modules\Employee\DTOs;

class CreateEmployeeDTO
{
    public function __construct(
        public readonly string $first_name,
        public readonly string $last_name,
        public readonly string $email,
        public readonly string $status = 'active',
        public readonly ?string $external_payroll_id = null
    ) {}

    public static function fromRequest(array $data): self
    {
        return new self(
            first_name: $data['first_name'],
            last_name: $data['last_name'],
            email: $data['email'],
            status: $data['status'] ?? 'active',
            external_payroll_id: $data['external_payroll_id'] ?? null
        );
    }

    public function toArray(): array
    {
        return [
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'status' => $this->status,
            'external_payroll_id' => $this->external_payroll_id,
        ];
    }
}

