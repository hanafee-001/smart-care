<?php
namespace App\Http\Middleware;
use App\Services\Robot\RobotPhoneSession;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
final class RequireRobotPhoneSession
{
    public function __construct(private RobotPhoneSession $session)
    {
    }

    public function handle(Request $request, Closure $next)
    {
        $session = $this->session;
        if (!$session->active($request)) {
            $session->audit($request, 'read_denied', 403);
            return response()->json(['message'=>'กรุณาเปิดบริการบนโทรศัพท์อีกครั้ง'],403)->header('Cache-Control','private, no-store');
        }
        try {
            $response = $next($request);
        } catch (HttpExceptionInterface $e) {
            $session->audit($request, 'read_denied', $e->getStatusCode());
            return response()->json(['message'=>'ไม่สามารถเข้าถึงข้อมูลนี้ได้'], $e->getStatusCode())->header('Cache-Control','private, no-store');
        }
        $session->audit($request, 'read', $response->getStatusCode());
        return $response->header('Cache-Control','private, no-store')->header('Referrer-Policy','no-referrer');
    }
}
