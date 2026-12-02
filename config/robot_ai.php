<?php
return [
    // Default: local retrieval, no external requests. Enable explicitly after review.
    // Native planning sends the current public question to the provider; opt in separately.
    'native_tools' => env('ROBOT_AI_NATIVE_TOOLS', false),
    'enabled' => env('ROBOT_AI_ENABLED', false),
    'provider' => env('ROBOT_AI_PROVIDER', 'openai'),
    'api_key' => env('ROBOT_AI_API_KEY'),
    'model' => env('ROBOT_AI_MODEL'),
];
