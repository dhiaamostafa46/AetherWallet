<?php

namespace Modules\Bank\Services;

use Illuminate\Support\Facades\Log;

class BankIntegrationService
{
    /**
     * Initiate an outbound bank transfer / payout.
     * In a real system, this makes an HTTP request to Stripe/Adyen/a banking API.
     */
    public function initiateOutboundTransfer(string $walletCurrency, float $amount): array
    {
        Log::info("Initiating bank payout of $amount $walletCurrency");

        // Simulate network delay / bank response time
        // in a mock, we don't want to block the thread for long, so just return
        $bankTxId = 'BTXN_' . strtolower(bin2hex(random_bytes(6)));

        return [
            'success' => true,
            'bank_transaction_id' => $bankTxId,
            'message' => 'Transfer accepted and queued by clearing partner.',
            'status' => 'pending' // async clearing
        ];
    }
}

