<?php

namespace App\Http\Controllers\Api\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\RobotAiService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class RobotKioskController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $kioskRole = 'guest';
        $identityLabel = null;
        $departmentLabel = null;
        $askUrl = route('robot.kiosk.ask', [], false);
        $portalUrl = url('/login');
        $portalLabel = 'เข้าสู่ระบบสำหรับอาจารย์ / บุคลากร';
        $greeting = 'สวัสดีครับ ยินดีต้อนรับสู่ Smart Care Robot สอบถามข้อมูลวิทยาลัยได้เลยครับ';
        $subtitle = 'สอบถามข้อมูลสาธารณะของวิทยาลัย';
        $placeholder = 'เช่น วิทยาลัยเปิดสอนสาขาอะไรบ้าง';
        $suggestions = [
            ['label' => 'ทักทาย / แนะนำตัว', 'question' => 'สวัสดีครับ ช่วยอะไรได้บ้าง'],
            ['label' => 'แผนกวิชา', 'question' => 'วิทยาลัยมีแผนกอะไรบ้าง'],
            ['label' => 'จำนวนสาขาวิชา', 'question' => 'มีกี่สาขา'],
            ['label' => 'รายชื่อสาขาวิชา', 'question' => 'มีสาขาอะไรบ้าง'],
            ['label' => 'สมัครเรียน', 'question' => 'สมัครเรียนอย่างไร'],
        ];

        if ($user) {
            $teacherRow = Schema::hasTable('teachers')
                ? DB::table('teachers as t')
                    ->leftJoin('departments as d', 'd.id', '=', 't.department_id')
                    ->where('t.user_id', $user->id)
                    ->where('t.is_active', 1)
                    ->first(['t.id', 't.prefix', 't.first_name', 't.last_name', 'd.name_th as department_name'])
                : null;

            if ($teacherRow) {
                $kioskRole = 'teacher';
                $identityLabel = trim(($teacherRow->prefix ?? '') . ($teacherRow->first_name ?? '') . ' ' . ($teacherRow->last_name ?? ''));
                $departmentLabel = $teacherRow->department_name;
                $askUrl = route('robot.kiosk.assistant.ask', [], false);
                $portalUrl = url('/dashboard');
                $portalLabel = 'กลับหน้าแดชบอร์ดอาจารย์';
                $greeting = "สวัสดีครับ {$identityLabel} ยินดีต้อนรับสู่ผู้ช่วยอัจฉริยะ Smart Care โหมดอาจารย์ สามารถสอบถามนักเรียนกลุ่มเสี่ยง ตารางสอน เข้าแถว นิเทศ และข้อมูลวิทยาลัยได้เลยครับ";
                $subtitle = 'โหมดอาจารย์ · ข้อมูลส่วนตัวและทำเนียบวิทยาลัย';
                $placeholder = 'เช่น นักเรียนของผมมีใครเสี่ยงบ้าง หรือ อาจารย์แผนกคอมมีใครบ้าง';
                $suggestions = [
                    ['label' => 'นักเรียนกลุ่มเสี่ยงของผม', 'question' => 'นักเรียนของผมมีใครมีความเสี่ยงบ้าง'],
                    ['label' => 'ตารางสอนสัปดาห์นี้', 'question' => 'ตารางสอนสัปดาห์นี้มีวิชาอะไรบ้าง'],
                    ['label' => 'สรุปการเข้าแถวตอนเช้า', 'question' => 'สรุปการเข้าแถวตอนเช้าของกลุ่มที่ปรึกษา'],
                    ['label' => 'ผลนิเทศการสอนของผม', 'question' => 'สรุปผลการนิเทศการสอนและงานที่ต้องประเมิน'],
                    ['label' => 'อาจารย์แผนกคอม', 'question' => 'อาจารย์แผนกคอมมีใครบ้าง'],
                ];
            } elseif ($user->hasAnyRole(['programmer', 'admin', 'executive'])) {
                $kioskRole = 'admin';
                $identityLabel = $user->name;
                $askUrl = route('robot.kiosk.assistant.ask', [], false);
                $portalUrl = url('/admin/dashboard');
                $portalLabel = 'กลับหน้าผู้ดูแลระบบ';
                $greeting = "สวัสดีครับ {$user->name} ยินดีต้อนรับสู่โหมดผู้ดูแลระบบ Smart Care สามารถสอบถามภาพรวมวิทยาลัย นักเรียนกลุ่มเสี่ยง รายชื่ออาจารย์ ผู้บริหาร และนิเทศการสอนได้ครบทุกส่วนครับ";
                $subtitle = 'โหมดผู้ดูแลระบบ · ภาพรวมข้อมูลทั้งวิทยาลัย';
                $placeholder = 'เช่น ภาพรวมนักเรียนกลุ่มเสี่ยงทั้งวิทยาลัย หรือ อาจารย์แผนกคอมมีใครบ้าง';
                $suggestions = [
                    ['label' => 'ภาพรวมนักเรียนเสี่ยง', 'question' => 'ภาพรวมนักเรียนกลุ่มเสี่ยงทั้งวิทยาลัย'],
                    ['label' => 'อาจารย์แผนกคอม', 'question' => 'อาจารย์แผนกคอมมีใครบ้าง'],
                    ['label' => 'ผู้บริหารวิทยาลัย', 'question' => 'ผู้บริหารวิทยาลัยมีใครบ้าง'],
                    ['label' => 'สถิตินักเรียนแต่ละแผนก', 'question' => 'สรุปจำนวนนักเรียนและกลุ่มเรียนแต่ละแผนก'],
                    ['label' => 'ภาพรวมนิเทศการสอน', 'question' => 'สรุปผลการนิเทศการสอนภาคเรียนนี้'],
                ];
            }
        }

        return response()->view('robot.kiosk', [
            'qrAvailable' => is_file(public_path('robot/phone-qr.png')),
            'kioskRole' => $kioskRole,
            'identityLabel' => $identityLabel,
            'departmentLabel' => $departmentLabel,
            'askUrl' => $askUrl,
            'portalUrl' => $portalUrl,
            'portalLabel' => $portalLabel,
            'greeting' => $greeting,
            'subtitle' => $subtitle,
            'placeholder' => $placeholder,
            'suggestions' => $suggestions,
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
