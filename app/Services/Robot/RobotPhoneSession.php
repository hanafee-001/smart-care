<?php
namespace App\Services\Robot;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
final class RobotPhoneSession
{
    private const KEY = 'robot_phone_session';
    public function active(Request $request): bool
    {
        $user = $request->user('web');
        $state = $request->session()->get(self::KEY);
        return $user && is_array($state) && (int)($state['user_id'] ?? 0) === (int)$user->id
            && (int)($state['expires_at'] ?? 0) > now()->timestamp
            && hash_equals((string)($state['binding'] ?? ''), $this->binding($request));
    }
    private function binding(Request $request): string
    {
        return hash_hmac('sha256', $request->session()->getId().'|'.$request->user('web')->getAuthPassword(), (string)config('app.key'));
    }
    public function activate(Request $request): void
    {
        abort_unless($request->user('web'), 401);
        $this->audit($request, 'activate', 200);
        $request->session()->put(self::KEY, ['user_id'=>(int)$request->user('web')->id,
            'expires_at'=>now()->addMinutes(10)->timestamp, 'binding'=>$this->binding($request)]);
    }
    public function revoke(Request $request): void
    {
        $request->session()->forget(self::KEY);
        $this->audit($request, 'revoke', 200);
    }
    public function audit(Request $request, string $event, int $status): void
    {
        DB::table('robot_identity_audit_logs')->insert(['user_id'=>$request->user('web')?->id,
            'event'=>$event,'http_status'=>$status,'created_at'=>now()]);
    }
}
