<?php

namespace Modules\Transaction\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Modules\Employee\Models\Wallet;

class Transaction extends Model
{
    use HasUuids;

    protected $fillable = [
        'wallet_id',
        'category',
        'currency',
        'debit_amount',
        'credit_amount',
        'balance_after',
        'reference_type',
        'reference_id',
        'idempotency_key',
        'performed_by',
        'description',
    ];

    protected $casts = [
        'debit_amount' => 'decimal:4',
        'credit_amount' => 'decimal:4',
        'balance_after' => 'decimal:4',
    ];

    /**
     * Get the wallet associated with the transaction.
     */
    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }
}

