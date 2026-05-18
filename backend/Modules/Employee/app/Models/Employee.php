<?php

namespace Modules\Employee\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\HasMany;

use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'first_name',
        'last_name',
        'email',
        'status',
        'external_payroll_id',
    ];

    /**
     * Get the wallets for the employee.
     */
    public function wallets(): HasMany
    {
        return $this->hasMany(Wallet::class);
    }
}

