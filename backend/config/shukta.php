<?php

return [
    'frontend_url'          => env('FRONTEND_URL', 'http://localhost:5173'),
    'case_code_prefix'      => env('SHUKTA_CASE_PREFIX', 'SHK'),
    'capacity_stale_hours'  => 48,
    'referral_expiry_hours' => 72,
    'retention_days'        => 90,
    'hotline'               => '7711',
    'channels'              => ['pwa', 'ussd', 'telegram'],
];
