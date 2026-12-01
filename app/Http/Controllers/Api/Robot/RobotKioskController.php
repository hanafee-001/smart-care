<?php

namespace App\Http\Controllers\Api\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\RobotAiService;
use Illuminate\Http\Request;

final class RobotKioskController extends Controller
{
    public function index()
    {
        return response()->view('robot.kiosk', [
            'qrAvailable' => is_file(public_path('robot/phone-qr.png')),
        ])->header('Cache-Control', 'no-store, private')
          ->header('Referrer-Policy', 'no-referrer')
          ->header('X-Frame-Options', 'DENY');
    }

    public function ask(Request $request, RobotAiService $ai)
    {
        $data = $request->validate(['question' => 'required|string|max:500', 'context' => 'nullable|in:department,program,subject,knowledge']);
        // Server policy only: never trust a client flag, identity or requested tool.
        $result = $ai->answer($data['question'], (bool) config('robot_kiosk.external', false), $data['context'] ?? null);
        return response()->json([
            'answer' => $result['answer'],
            'mode' => $result['mode'],
            'context' => $result['context'] ?? null,
            'engine' => $result['engine'] ?? null,
            'truncated' => (bool) ($result['truncated'] ?? false),
            'sources' => array_map(static fn ($s) => ['title' => $s['title'], 'source' => $s['source']], $result['sources'] ?? []),
        ])->header('Cache-Control', 'no-store, private');
    }
}
