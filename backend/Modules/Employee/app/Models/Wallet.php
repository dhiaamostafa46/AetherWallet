<?php

namespace Modules\Employee\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Transaction\Models\Transaction;

use Illuminate\Database\Eloquent\SoftDeletes;

class Wallet extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'employee_id',
        'name',
        'currency',
        'balance',
        'frozen_balance',
    ];

    protected $casts = [
        'balance' => 'decimal:4',
        'frozen_balance' => 'decimal:4',
    ];

    /**
     * Get the employee that owns the wallet.
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    /**
     * Get the transactions for the wallet.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /**
     * Get the available balance (balance - frozen_balance).
     */
    public function getAvailableBalanceAttribute(): float
    {
        return (float) ($this->balance - $this->frozen_balance);
    }
}

