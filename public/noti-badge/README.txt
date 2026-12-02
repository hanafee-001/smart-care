Smart Care Notification Badge Final

สร้างจากภาพต้นแบบที่ผู้ใช้อัปโหลดโดยตรง
- คงรูปแบบโลโก้และตัวอักษรตามต้นแบบ
- ตัดพื้นหลังลายตาราง/ขาว-เทาอ่อนด้านหลังออกเป็นโปร่งแสง
- สร้างไฟล์ notification-badge หลายขนาดสำหรับใช้งาน PWA notification
- ไฟล์หลักที่ใช้ใน service worker คือ notification-badge.png

ตัวอย่าง:
self.registration.showNotification(title, {
    body: "...",
    icon: "/icons/notification-icon.png",
    badge: "/icons/notification-badge.png",
});