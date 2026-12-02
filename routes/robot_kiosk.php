<?php

use App\Http\Controllers\Api\Robot\RobotKioskController;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Support\Facades\Route;

// Include at the root of web.php, before the SPA catch-all.
// Keep web session/CSRF; never share admin Inertia identity on this public screen.
Route::prefix('robot/kiosk')->name('robot.kiosk.')
    ->withoutMiddleware([HandleInertiaRequests::class])->group(function () {
        Route::get('/', [RobotKioskController::class, 'index'])->name('index');
        Route::post('/ask', [RobotKioskController::class, 'ask'])->middleware('throttle:12,1')->name('ask');
    });
