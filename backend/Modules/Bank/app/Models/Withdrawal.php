<?php

namespace Modules\Bank\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Modules\Employee\Models\Wallet;

class Withdrawal extends Model
{
    use HasUuids;

    protected $fillable = [
        'wallet_id',
        'amount',
        'currency',
        'status', // pending, succeeded, failed, submitted, cancelled
        'bank_transaction_id',
        'idempotency_key',
        'failure_reason',
        'failure_code',
        'submitted_at',
        'confirmed_at',
        'failed_at',
        'attempts',
    ];

    protected $casts = [
        'amount' => 'decimal:4',
        'submitted_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'failed_at' => 'datetime',
        'attempts' => 'integer',
    ];

    /**
     * Get the wallet associated with the withdrawal.
     */
    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }
}

