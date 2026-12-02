<?php

use App\Http\Controllers\Admin\AccessAuditController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\UserAccessController;
use Illuminate\Support\Facades\Route;

// Included within the existing auth/admin prefix/name group.
// Existing User routes remain in web.php until User Access Management.
Route::middleware(['role:programmer|admin'])->group(function () {
    Route::get('/permissions', [PermissionController::class, 'index'])
        ->middleware('permission:permissions.view')
        ->name('permissions.index');

    Route::get('/roles', [RoleController::class, 'index'])
        ->middleware('permission:roles.view')
        ->name('roles.index');
});

// Restricted initial delegation policy; no new route file.
Route::middleware(['role:programmer', 'permission:users.view'])->group(function () {
    Route::get('/access-audit', [AccessAuditController::class, 'index'])->name('access-audit.index');
    Route::get('/users/{user}/access', [UserAccessController::class, 'show'])->name('users.access.show');
    Route::put('/users/{user}/access/robot-dashboard', [UserAccessController::class, 'update'])
        ->middleware('permission:users.assign-role')->name('users.access.robot-dashboard');
});
