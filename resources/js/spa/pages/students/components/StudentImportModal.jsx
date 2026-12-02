import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { Upload as UploadIcon, X as CloseIcon } from "lucide-react";

export default function StudentImportModal({
    isOpen,
    studentGroupId,
    selectedGroup,
    onClose,
    onImported,
}) {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState([]);

    useEffect(() => {
        if (!isOpen) return;

        setFile(null);
        setErrors([]);
        setLoading(false);
    }, [isOpen]);

    async function handleImport() {
        if (!file || !studentGroupId) return;

        setLoading(true);
        setErrors([]);

        const payload = new FormData();

        payload.append("file", file);
        payload.append("student_group_id", studentGroupId);

        try {
            await axios.post(route("teacher.students.import"), payload, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            onImported?.();
        } catch (error) {
            if (error.response?.data?.errors) {
                setErrors(Object.values(error.response.data.errors).flat());
            } else {
                setErrors(["Import ไม่สำเร็จ"]);
            }
        } finally {
            setLoading(false);
        }
    }

    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-4 py-4"
            onClick={onClose}
        >
            <div
                className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="shrink-0 border-b border-violet-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-black text-slate-800">
                                Import นักเรียน
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {selectedGroup?.name_th ||
                                    selectedGroup?.short_name_th ||
                                    selectedGroup?.group_code ||
                                    "-"}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-2xl p-2 text-slate-500 hover:bg-slate-100"
                        >
                            <CloseIcon size={22} />
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <div className="mb-4 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm font-semibold leading-6 text-blue-700">
                        ระบบจะตรวจสอบข้อมูลทั้งไฟล์ก่อนบันทึก หากพบข้อผิดพลาดแม้เพียง
                        1 แถว จะไม่ Import ทั้งไฟล์ และสามารถแก้ไฟล์เดิมแล้ว Import
                        ซ้ำได้ โดยระบบจะอัปเดตข้อมูลจากรหัสนักศึกษา
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border-2 border-dashed border-violet-200 bg-violet-50/70 px-6 py-10 text-center transition hover:border-violet-400 hover:bg-violet-100/60">
                        <UploadIcon size={40} className="text-violet-500" />

                        <div className="mt-3 text-sm font-black text-slate-700">
                            เลือกไฟล์ Excel
                        </div>

                        <div className="mt-1 text-xs font-medium text-slate-500">
                            รองรับ .xlsx, .xls
                        </div>

                        <input
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            onChange={(event) =>
                                setFile(event.target.files?.[0] || null)
                            }
                        />
                    </label>

                    {file && (
                        <div className="mt-4 rounded-2xl bg-violet-50 px-4 py-3 text-sm font-bold text-slate-700">
                            {file.name}
                        </div>
                    )}

                    {!studentGroupId && (
                        <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                            กรุณาเลือกกลุ่มเรียนก่อน Import
                        </div>
                    )}

                    {errors.length > 0 && (
                        <div className="mt-4 max-h-56 overflow-y-auto rounded-2xl bg-red-50 px-4 py-3">
                            <ul className="space-y-1 text-sm font-bold text-red-700">
                                {errors.map((error, index) => (
                                    <li key={index}>• {error}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="shrink-0 border-t border-violet-100 bg-white px-5 py-4">
                    <div className="flex flex-col justify-end gap-2 md:flex-row">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-60"
                        >
                            ยกเลิก
                        </button>

                        <button
                            type="button"
                            disabled={!file || !studentGroupId || loading}
                            onClick={handleImport}
                            className="rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
                        >
                            {loading ? "กำลัง Import..." : "Import ข้อมูล"}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}