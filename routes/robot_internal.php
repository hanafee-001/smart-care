<?php

use App\Http\Controllers\Api\Robot\ProtectedScheduleController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Robot\ProtectedAttendanceController;

// Include from routes/web.php at root level (web middleware already applied).
// Do not include from routes/api.php or within the admin prefix.
Route::middleware(['auth:web', 'throttle:30,1'])
    ->prefix('robot/internal')->name('robot.internal.')->group(function () {
        Route::get('/schedules/{kind}/{id}', [ProtectedScheduleController::class, 'show'])
            ->whereIn('kind', ['teacher', 'group'])->whereNumber('id')->name('schedules.show');
        Route::get('/{source}/student/{id}', [ProtectedAttendanceController::class, 'personal'])->whereIn('source',['assembly','attendance'])->whereNumber('id')->name('attendance.personal');
        Route::get('/analytics/attendance-risk', [ProtectedAttendanceController::class, 'risk'])->name('analytics.attendance-risk');
    });

// Phone-only handoff. The QR is a public URL, never an authentication token.
Route::prefix('robot/phone')->name('robot.phone.')->middleware('throttle:30,1')->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\Robot\RobotPhoneController::class,'index'])->name('index');
    Route::middleware('auth:web')->group(function () {
        Route::post('/activate',[\App\Http\Controllers\Api\Robot\RobotPhoneController::class,'activate'])->name('activate');
        Route::post('/revoke',[\App\Http\Controllers\Api\Robot\RobotPhoneController::class,'revoke'])->name('revoke');
        Route::middleware(\App\Http\Middleware\RequireRobotPhoneSession::class)->group(function () {
            Route::get('/schedules/{kind}/{id}',[ProtectedScheduleController::class,'show'])->whereIn('kind',['teacher','group'])->whereNumber('id')->name('schedule');
            Route::get('/{source}/student/{id}',[ProtectedAttendanceController::class,'personal'])->whereIn('source',['assembly','attendance'])->whereNumber('id')->name('personal');
            Route::get('/analytics/attendance-risk',[ProtectedAttendanceController::class,'risk'])->name('risk');
        });
    });
});
