<!doctype html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Smart Care | ข้อมูลส่วนตัว</title><style>body{font:16px system-ui,sans-serif;background:#f8fafc;color:#1e293b;margin:0}main{max-width:520px;margin:32px auto;padding:24px;background:white;border:1px solid #e2e8f0;border-radius:16px}a,button{display:block;padding:12px;margin:12px 0;border-radius:9px;border:1px solid #cbd5e1;color:#1e40af;background:white;font:inherit;text-decoration:none}button{cursor:pointer}p{line-height:1.6}h1{font-size:23px}small{color:#475569}</style></head><body><main>
<h1>Smart Care — ข้อมูลส่วนตัว</h1><p>ใช้บริการบนโทรศัพท์ของคุณเท่านั้น ไม่แสดงข้อมูลบนหน้าจอหุ่นยนต์</p>
@if(!$signedIn)
<a href="/login">เข้าสู่ระบบ Smart Care</a><p>หลังเข้าสู่ระบบแล้ว ให้สแกน QR อีกครั้งเพื่อกลับมาที่หน้านี้</p>
@elseif(!$active)
<form method="post" action="{{ route('robot.phone.activate') }}">@csrf<button type="submit">เปิดบริการข้อมูลส่วนตัว 10 นาที</button></form>
@else
<p>เปิดบริการแล้ว (หมดอายุภายใน 10 นาที)</p>
@forelse($links as $label=>$url)<a href="{{ $url }}">{{ $label }}</a>@empty<p>ไม่พบรายการสำหรับสิทธิ์บัญชีนี้</p>@endforelse
<small>รายการจะแสดงข้อมูล JSON ตามสิทธิ์และการอนุมัติของระบบ</small>
<form method="post" action="{{ route('robot.phone.revoke') }}">@csrf<button type="submit">ปิดบริการข้อมูลส่วนตัว</button></form>
@endif
@if($signedIn)<form method="post" action="/logout">@csrf<button type="submit">ออกจาก Smart Care</button></form>@endif
</main></body></html>
