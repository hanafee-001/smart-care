<?php

use App\Http\Controllers\Admin\Robot\DashboardController;
use App\Http\Controllers\Admin\Robot\DataSourceController;
use App\Http\Controllers\Admin\Robot\PublicDataController;
use Illuminate\Support\Facades\Route;

Route::prefix('robot')->name('robot.')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->middleware('permission:robot.dashboard.view')->name('dashboard');
    Route::middleware(['role:programmer|admin', 'permission:robot.data-sources.view'])->group(function () {
        Route::get('/data-sources', [DataSourceController::class, 'index'])->name('data-sources.index');
        Route::put('/data-sources/{source}', [DataSourceController::class, 'save'])->middleware('permission:robot.data-sources.manage')->name('data-sources.save');
        Route::put('/data-sources/{source}/restricted-approval', [DataSourceController::class, 'restrictedApproval'])->middleware('permission:robot.data-sources.approve-restricted')->name('data-sources.restricted-approval');
        Route::put('/data-sources/{source}/approval', [DataSourceController::class, 'approval'])->middleware('permission:robot.data-sources.approve')->name('data-sources.approval');
    });
    Route::middleware(['role:programmer|admin', 'permission:robot.public-data.view'])->group(function () {
        Route::get('/public-data', [PublicDataController::class, 'index'])->name('public-data.index');
        Route::put('/public-data/{type}/{sourceId}', [PublicDataController::class, 'save'])->whereNumber('sourceId')->whereIn('type', ['department','program','subject'])->name('public-data.save');
    });
});
