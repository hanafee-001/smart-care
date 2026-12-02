<?php

use App\Http\Controllers\Admin\Robot\KnowledgeController;
use Illuminate\Support\Facades\Route;
// Include inside the existing admin group, not at web root.
Route::prefix('robot/knowledge')->name('robot.knowledge.')->middleware(['role:programmer|admin', 'permission:robot.knowledge.view'])->group(function () {
    Route::get('/', [KnowledgeController::class, 'index'])->name('index');
    Route::get('/export', [KnowledgeController::class, 'export'])->middleware('permission:robot.knowledge.manage')->name('export');
    Route::get('/template', [KnowledgeController::class, 'template'])->middleware('permission:robot.knowledge.manage')->name('template');
    Route::post('/', [KnowledgeController::class, 'store'])->middleware('permission:robot.knowledge.manage')->name('store');
    Route::post('/bulk', [KnowledgeController::class, 'storeBulk'])->middleware('permission:robot.knowledge.manage')->name('store-bulk');
    Route::post('/bulk-action', [KnowledgeController::class, 'bulkAction'])->name('bulk-action');
    Route::post('/import', [KnowledgeController::class, 'import'])->middleware('permission:robot.knowledge.manage')->name('import');
    Route::put('/{id}', [KnowledgeController::class, 'update'])->whereNumber('id')->middleware('permission:robot.knowledge.manage')->name('update');
    Route::post('/{id}/media', [KnowledgeController::class, 'media'])->whereNumber('id')->middleware('permission:robot.knowledge.manage')->name('media');
    Route::get('/{id}/media', [KnowledgeController::class, 'download'])->whereNumber('id')->name('download');
    Route::delete('/{id}', [KnowledgeController::class, 'destroy'])->whereNumber('id')->middleware('permission:robot.knowledge.manage')->name('destroy');
    Route::post('/{id}/review', [KnowledgeController::class, 'review'])->whereNumber('id')->middleware('permission:robot.knowledge.review')->name('review');
    Route::post('/{id}/publish', [KnowledgeController::class, 'publish'])->whereNumber('id')->middleware('permission:robot.knowledge.publish')->name('publish');
    Route::post('/{id}/withdraw', [KnowledgeController::class, 'withdraw'])->whereNumber('id')->middleware('permission:robot.knowledge.publish')->name('withdraw');
});
