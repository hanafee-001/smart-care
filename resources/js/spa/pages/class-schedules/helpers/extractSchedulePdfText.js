// PDF.js ทำงานใน browser จึงไม่ต้องมี pdftotext หรือ OCR ใน Plesk shared hosting
// ต้องติดตั้ง `npm install pdfjs-dist@4`
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * ประกอบ text ตามตำแหน่งจริง x/y แทนการต่อ textContent.items แบบตรง ๆ
 * PDF ตัวอย่างมีตารางหลายคอลัมน์ จึงต้องเก็บ line break และช่องว่างระหว่างคอลัมน์
 */
export async function extractSchedulePdfText(file) {
    if (!file || file.type !== 'application/pdf') {
        throw new Error('กรุณาเลือกไฟล์ PDF');
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error('PDF ต้องมีขนาดไม่เกิน 5 MB');
    }
    const document = await getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    try {
        if (document.numPages > 10) {
            throw new Error('รองรับ PDF ไม่เกิน 10 หน้าในระยะแรก');
        }
        const output = [];
        for (let pageNo = 1; pageNo <= document.numPages; pageNo += 1) {
            const page = await document.getPage(pageNo);
            const content = await page.getTextContent();
            const tokens = content.items
                .filter((item) => typeof item.str === 'string' && item.str.trim())
                .map((item) => ({
                    x: item.transform[4],
                    y: item.transform[5],
                    right: item.transform[4] + Math.max(0, item.width || 0),
                    text: item.str.trim(),
                }))
                .sort((a, b) => b.y - a.y || a.x - b.x);

            // สมมติค่าคลาดเคลื่อน baseline ภายใน ~3 PDF points
            const lines = [];
            for (const token of tokens) {
                let line = lines.find((entry) => Math.abs(entry.y - token.y) <= 2.8);
                if (!line) {
                    line = { y: token.y, tokens: [] };
                    lines.push(line);
                }
                line.tokens.push(token);
            }
            lines.sort((a, b) => b.y - a.y);
            for (const line of lines) {
                line.tokens.sort((a, b) => a.x - b.x);
                let text = '';
                let previousRight = null;
                for (const token of line.tokens) {
                    const distance = previousRight === null ? 0 : token.x - previousRight;
                    const separator = previousRight === null ? '' : distance > 9 ? '   ' : ' ';
                    text += separator + token.text;
                    previousRight = token.right;
                }
                output.push(text.trim());
            }
        }
        const combined = output.join('\n');
        if (combined.trim().length < 150) {
            throw new Error('ไม่พบข้อความใน PDF (อาจเป็นไฟล์สแกนภาพ)');
        }
        return combined;
    } finally {
        await document.destroy();
    }
}
