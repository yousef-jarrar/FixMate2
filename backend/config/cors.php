<?php

return [

    'paths' => [
        'api/*',
        'sanctum/csrf-cookie',
        'login',
        'admin/login',
        'admin/logout',
        'register',
        'logout',
    ],

    'allowed_methods' => ['*'],

    'allowed_origins' => [rtrim(env('FRONTEND_URL', 'http://127.0.0.1:5173'), '/')],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Content-Disposition'],

    'max_age' => 0,

    'supports_credentials' => true,

];
