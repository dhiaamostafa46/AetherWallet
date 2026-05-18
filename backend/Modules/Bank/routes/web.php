<?php

use Illuminate\Support\Facades\Route;
use Modules\Bank\Http\Controllers\BankController;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('banks', BankController::class)->names('bank');
});
