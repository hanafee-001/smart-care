import { useState } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { FileUp, X as CloseIcon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { extractSchedulePdfText } from '../helpers/extractSchedulePdfText';
import { getWeekDayLabel } from '@/utils/schoolDays';

const TYPES = [
    ['vocational', 'วิชาชีพ'], ['general', 'วิชาสามัญ'],
    ['core', 'วิชาชีพแกน'], ['elective', 'วิชาเลือก'],
];
const STATUS = {
    ready: 'พร้อมนำเข้า',
    create_subject: 'สร้างรายวิชาใหม่',
    skip: 'มีอยู่แล้ว (ข้าม)',
    blocked: 'ต้องตรวจสอบ',
};

/**
 * โมดูลตัวอย่างสำหรับใช้ภายในหน้า class-schedules ของ SPA
 * academicTermId ต้องเป็น ID ภาคเรียนที่ครูเลือกในหน้าตารางสอน
 */
export default function TeacherSchedulePdfImportModal({
    isOpen, onClose, academicTermId, onImported,
}) {
    const [pdf, setPdf] = useState(null);
    const [preview, setPreview] = useState(null);
    const [selectedKeys, setSelectedKeys] = useState([]);
    const [subjectTypes, setSubjectTypes] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState('');

    if (!isOpen) return null;
    const schedules = preview?.plan?.schedules || [];
    const selectable = schedules.filter((row) => ['ready', 'create_subject'].includes(row.status));
    const newSubjects = (preview?.plan?.new_subjects || []).filter((s) =>
        schedules.some((row) => row.subject_code === s.code && selectedKeys.includes(row.key))
    );

    const reset = () => {
        setPdf(null);
        setPreview(null);
        setSelectedKeys([]);
        setSubjectTypes({});
        setError('');
        setDone('');
    };
    const close = () => {
        if (loading) return;
        reset();
        onClose();
    };
    const getError = (err) => {
        const errors = err?.response?.data?.errors;
        if (errors) return Object.values(errors).flat().join(' / ');
        return err?.response?.data?.message || err.message || 'เกิดข้อผิดพลาด';
    };

    async function analyze() {
        if (!pdf || !academicTermId) {
            setError('กรุณาเลือกไฟล์ PDF และภาคเรียนก่อน');
            return;
        }
        setLoading(true);
        setError('');
        setDone('');
        try {
            const extracted = await extractSchedulePdfText(pdf);
            const form = new FormData();
            form.append('academic_term_id', String(academicTermId));
            form.append('pdf', pdf);
            form.append('extracted_text', extracted);
            const { data } = await axios.post('/api/teacher/class-schedules/pdf-import/preview', form);
            setPreview(data);
            const allowed = data.plan.schedules.filter((row) => ['ready', 'create_subject'].includes(row.status));
            setSelectedKeys(allowed.map((row) => row.key));
            setSubjectTypes(Object.fromEntries(data.plan.new_subjects.map((subject) => [subject.code, ''])));
        } catch (err) {
            setError(getError(err));
            setPreview(null);
        } finally {
            setLoading(false);
        }
    }

    async function confirmImport() {
        if (!preview?.token || selectedKeys.length === 0) return;
        setLoading(true);
        setError('');
        try {
            const { data } = await axios.post('/api/teacher/class-schedules/pdf-import/commit', {
                token: preview.token,
                selected_keys: selectedKeys,
                new_subject_types: subjectTypes,
            });
            setDone(`บันทึกตารางสอนใหม่ ${data.result.created_schedules} รายการ และสร้างรายวิชาใหม่ ${data.result.created_subject_codes.length} วิชา`);
            setPreview(null);
            setSelectedKeys([]);
            await onImported?.(); // ให้หน้าเดิม reload ตารางสอนและรายวิชา
        } catch (err) {
            setError(getError(err));
        } finally {
            setLoading(false);
        }
    }

    return createPortal(
        <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-3 py-4">
            <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <header className="flex items-start justify-between border-b px-5 py-4">
                    <div>
                        <h2 className="text-xl font-black text-slate-800">นำเข้าตารางสอนจาก PDF</h2>
                        <p className="text-sm text-slate-500">ตรวจข้อมูลก่อนบันทึก ไม่แก้ตารางสอนเดิมอัตโนมัติ</p>
                    </div>
                    <button type="button" onClick={close} disabled={loading} aria-label="ปิด" className="rounded-xl p-2 hover:bg-slate-100"><CloseIcon size={22} /></button>
                </header>
                <section className="flex-1 space-y-4 overflow-y-auto p-5">
                    <div className="flex flex-wrap items-center gap-3">
                        <input type="file" accept="application/pdf,.pdf" disabled={loading} onChange={(e) => {
                            setPdf(e.target.files?.[0] || null);
                            setPreview(null); setDone(''); setError('');
                        }} className="max-w-full text-sm" />
                        <button type="button" disabled={loading || !pdf || !academicTermId} onClick={analyze}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                            <FileUp size={18} /> {loading ? 'กำลังประมวลผล...' : 'วิเคราะห์ PDF'}
                        </button>
                    </div>
                    {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700"><AlertTriangle className="mr-2 inline" size={17} />{error}</div>}
                    {done && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 className="mr-2 inline" size={18} />{done}</div>}
                    {preview && <>
                        <div className="rounded-xl bg-slate-50 p-3 text-sm">
                            <strong>ภาคเรียน {preview.pdf_header.term}/{preview.pdf_header.academic_year_be}</strong>
                            <span className="ml-3">อ่านได้ {preview.plan.stats.rows} แถว → {preview.plan.stats.merged_slots} ช่วงสอน</span>
                            <span className="ml-3">สอนร่วม {preview.plan.stats.shared_slots} ช่วง</span>
                            <span className="ml-3">พร้อมนำเข้า {preview.plan.stats.ready} | ข้าม {preview.plan.stats.skipped} | ตรวจสอบ {preview.plan.stats.blocked}</span>
                        </div>
                        {!!preview.warnings?.length && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">รายการอ่านไม่สมบูรณ์: {preview.warnings.join(' / ')}</div>}
                        {!!newSubjects.length && <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                            <h3 className="font-bold text-slate-800">รายวิชาที่ยังไม่มี — ตรวจข้อมูลก่อนสร้าง</h3>
                            {newSubjects.map((subject) => <div className="grid items-center gap-2 rounded-lg bg-white p-2 text-sm md:grid-cols-[1fr_auto]" key={subject.code}>
                                <div><strong>{subject.code}</strong> {subject.name} <span className="text-slate-500">({subject.theory_hours ?? '?' }-{subject.practice_hours ?? '?'}-{subject.credit ?? '?'})</span></div>
                                <select className="rounded-lg border p-2" value={subjectTypes[subject.code] || ''} onChange={e => setSubjectTypes(v => ({ ...v, [subject.code]: e.target.value }))}>
                                    <option value="">-- เลือกประเภทรายวิชา --</option>
                                    {TYPES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                                </select>
                            </div>)}
                            <p className="text-xs text-slate-600">รายวิชาใหม่จะผูกกับแผนกครู และต้องมีสิทธิ์สร้างรายวิชาจากการนำเข้า</p>
                        </div>}
                        <div className="overflow-x-auto rounded-xl border">
                            <table className="w-full min-w-[850px] text-left text-sm">
                                <thead className="bg-slate-100 text-slate-700"><tr>
                                    <th className="p-2"><input type="checkbox" aria-label="เลือกรายการที่พร้อมทั้งหมด" checked={selectedKeys.length === selectable.length && selectable.length > 0} onChange={(e) => setSelectedKeys(e.target.checked ? selectable.map(r => r.key) : [])} /></th>
                                    <th className="p-2">วัน / คาบ</th><th className="p-2">รายวิชา</th><th className="p-2">รหัสกลุ่มเรียน</th><th className="p-2">ห้อง</th><th className="p-2">สถานะ</th>
                                </tr></thead>
                                <tbody>{schedules.map((row) => <tr key={row.key} className="border-t align-top">
                                    <td className="p-2"><input type="checkbox" aria-label={`เลือก ${row.subject_code}`} disabled={!['ready', 'create_subject'].includes(row.status)} checked={selectedKeys.includes(row.key)} onChange={(e) => setSelectedKeys((prev) => e.target.checked ? [...prev, row.key] : prev.filter(x => x !== row.key))} /></td>
                                    <td className="p-2">{getWeekDayLabel(row.day_of_week)} {row.period_start}–{row.period_end}</td>
                                    <td className="p-2"><strong>{row.subject_code}</strong><div className="text-xs text-slate-500">{row.subject_name}</div></td>
                                    <td className="p-2">{row.group_codes.join(', ')}{row.group_codes.length > 1 && <div className="text-xs text-emerald-700">สอนร่วม {row.group_codes.length} กลุ่ม</div>}</td>
                                    <td className="p-2">{row.room || '-'}</td>
                                    <td className="p-2"><span className={row.status === 'blocked' ? 'font-semibold text-red-700' : row.status === 'skip' ? 'text-slate-500' : 'text-emerald-700'}>{STATUS[row.status]}</span>
                                        {row.issues?.map((issue, i) => <div key={i} className="text-xs text-red-600">{issue}</div>)}
                                    </td>
                                </tr>)}</tbody>
                            </table>
                        </div>
                        {!!preview.activities?.length && <div className="text-sm text-slate-600">กิจกรรม Home Room / PLC ตรวจพบ {preview.activities.length} รายการ (ระยะนี้แสดงผลอย่างเดียว ยังไม่นำเข้าฐานข้อมูล)</div>}
                    </>}
                </section>
                <footer className="flex flex-wrap justify-end gap-2 border-t bg-white p-4">
                    <button type="button" onClick={close} disabled={loading} className="rounded-xl bg-slate-100 px-4 py-2 font-bold text-slate-700">ปิด</button>
                    {preview && <button type="button" onClick={confirmImport} disabled={loading || selectedKeys.length === 0 || preview.warnings.length > 0 || newSubjects.some(s => !subjectTypes[s.code])}
                        className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white disabled:opacity-50">
                        ยืนยันนำเข้า {selectedKeys.length} ช่วงสอน
                    </button>}
                </footer>
            </div>
        </div>,
        document.body
    );
}
