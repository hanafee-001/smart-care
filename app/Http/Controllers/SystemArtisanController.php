<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Throwable;

class SystemArtisanController extends Controller
{
    public function run(Request $request, string $command, string $token)
    {
        abort_unless($token === 'smartcare2026', 403);

        try {
            $allowedCommands = [
                'list' => 'list',
                'migrate' => 'migrate',
                'migrate-install' => 'migrate:install',
                'migrate-status' => 'migrate:status',
                'migrate-rollback' => 'migrate:rollback',
                'db-seed' => 'db:seed',
                'storage-link' => 'storage:link',
                'optimize-clear' => 'optimize:clear',
                'ziggy-generate' => 'ziggy:generate',
            ];

            abort_unless(isset($allowedCommands[$command]), 404);

            $artisanCommand = $allowedCommands[$command];

            $params = [];

            if (in_array($artisanCommand, ['migrate', 'migrate:rollback'])) {
                $params['--force'] = true;
            }

            if ($artisanCommand === 'migrate' && $request->filled('path')) {
                $params['--path'] = $request->query('path');
            }

            if ($artisanCommand === 'db:seed') {
                $params['--force'] = true;

                if ($request->filled('class')) {
                    $params['--class'] = $request->query('class');
                }
            }
            if ($artisanCommand === 'ziggy:generate') {

                $params['path'] = 'resources/js/admin/ziggy.js';

                if ($request->filled('path')) {
                    $params['path'] = $request->query('path');
                }
            }

            Artisan::call($artisanCommand, $params);

            $output = Artisan::output();

            return response(
                '<pre>' . e($output ?: 'Command executed successfully.') . '</pre>',
                200
            )->header('Content-Type', 'text/html; charset=UTF-8');
        } catch (Throwable $e) {
            return response(
                '<pre style="color:red;">' .
                    e($e->getMessage()) .
                    "\n\nFile: " . e($e->getFile()) .
                    "\nLine: " . e($e->getLine()) .
                    "\n\n" . e($e->getTraceAsString()) .
                    '</pre>',
                500
            )->header('Content-Type', 'text/html; charset=UTF-8');
        }
    }
}
