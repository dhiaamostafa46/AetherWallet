<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;
use Exception;

class HealthController extends Controller
{
    /**
     * Check application health status.
     */
    public function health(): JsonResponse
    {
        $dbStatus = 'healthy';
        $dbError = null;

        try {
            DB::connection()->getPdo();
        } catch (Exception $e) {
            $dbStatus = 'unhealthy';
            $dbError = $e->getMessage();
        }

        $isHealthy = $dbStatus === 'healthy';

        return response()->json([
            'status' => $isHealthy ? 'UP' : 'DOWN',
            'timestamp' => now()->toIso8601String(),
            'services' => [
                'database' => [
                    'status' => $dbStatus,
                    'driver' => DB::connection()->getDriverName(),
                    'error' => $dbError
                ]
            ],
            'environment' => app()->environment(),
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
        ], $isHealthy ? 200 : 503);
    }
}
