<?php

use App\Http\Controllers\Admin\Robot\AiLabController;
use Illuminate\Support\Facades\Route;
// Include within admin group only.
Route::prefix('robot/ai-lab')->name('robot.ai-lab.')->middleware(['role:programmer|admin', 'permission:robot.ai-lab.use', 'throttle:20,1'])->group(function () {
    Route::get('/', [AiLabController::class, 'index'])->name('index');
    Route::post('/ask', [AiLabController::class, 'ask'])->name('ask');
});

Route::prefix('robot/ai-providers')->name('robot.ai-providers.')->middleware(['role:programmer', 'permission:robot.ai-providers.manage', 'throttle:10,1'])->group(function () {
    Route::get('/', [\App\Http\Controllers\Admin\Robot\AiProviderController::class, 'index']);
    Route::post('/', [\App\Http\Controllers\Admin\Robot\AiProviderController::class, 'save']);
    Route::put('/{id}', [\App\Http\Controllers\Admin\Robot\AiProviderController::class, 'save'])->whereNumber('id');
    Route::post('/{id}/models', [\App\Http\Controllers\Admin\Robot\AiProviderController::class, 'models'])->whereNumber('id');
    Route::post('/{id}/probe', [\App\Http\Controllers\Admin\Robot\AiProviderController::class, 'probe'])->whereNumber('id');
});
