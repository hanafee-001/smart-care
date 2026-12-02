export function readVideoDurationSeconds(file, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
        if (!(file instanceof File)) {
            reject(new Error("ไม่พบไฟล์วิดีโอที่ต้องการตรวจสอบ"));
            return;
        }

        const video = document.createElement("video");
        const objectUrl = URL.createObjectURL(file);
        let settled = false;

        const cleanup = () => {
            window.clearTimeout(timeoutId);
            video.removeAttribute("src");
            video.load();
            URL.revokeObjectURL(objectUrl);
        };

        const finish = (callback) => {
            if (settled) return;
            settled = true;
            cleanup();
            callback();
        };

        const timeoutId = window.setTimeout(() => {
            finish(() =>
                reject(
                    new Error(
                        "ใช้เวลาตรวจสอบวิดีโอนานเกินไป กรุณาเลือกไฟล์ใหม่"
                    )
                )
            );
        }, timeoutMs);

        video.preload = "metadata";
        video.muted = true;
        video.playsInline = true;

        video.onloadedmetadata = () => {
            const duration = Number(video.duration);

            if (!Number.isFinite(duration) || duration <= 0) {
                finish(() =>
                    reject(new Error("ไม่สามารถอ่านระยะเวลาวิดีโอได้"))
                );
                return;
            }

            finish(() => resolve(Math.ceil(duration)));
        };

        video.onerror = () => {
            finish(() =>
                reject(
                    new Error(
                        "Browser ไม่สามารถอ่านข้อมูลวิดีโอนี้ได้ กรุณาใช้ไฟล์ MP4 หรือ MOV"
                    )
                )
            );
        };

        video.src = objectUrl;
    });
}

export function formatDuration(seconds) {
    const totalSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = Math.floor(totalSeconds % 60);

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}
