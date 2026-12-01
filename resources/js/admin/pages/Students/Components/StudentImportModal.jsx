import { useState } from "react";
import axios from "axios";
import { CheckCircle2, FileUp, UploadCloud, XCircle } from "lucide-react";
import AdminFormModal from "../../../Components/AdminFormModal";

function getErrorMessages(error) {
    const response = error?.response;

    if (!response) {
        return ["ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง"];
    }

    if (response.data?.errors) {
        return Object.values(response.data.errors).flat();
    }

    if (response.data?.message) {
        return [response.data.message];
    }

    return ["เกิดข้อผิดพลาดในการทำรายการ"];
}

export default function StudentImportModal({ show, onClose, onImported }) {
    const [file, setFile] = useState(null);
    const [importing, setImporting] = useState(false);
    const [errors, setErrors] = useState([]);
    const [result, setResult] = useState(null);

    const importExcel = async (event) => {
        event.preventDefault();

        if (!file) {
            setErrors(["กรุณาเลือกไฟล์ Excel ก่อนนำเข้า"]);
            return;
        }

        setImporting(true);
        setErrors([]);
        setResult(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await axios.post(route("admin.students.import"), formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            setResult(response.data);
            setFile(null);
            event.target.reset();

            if (typeof onImported === "function") {
                onImported(response.data);
            }
        } catch (error) {
            setErrors(getErrorMessages(error));
        } finally {
            setImporting(false);
        }
    };

    const closeModal = () => {
        if (importing) return;

        setFile(null);
        setErrors([]);
        setResult(null);
        onClose();
    };

    const footer = (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
                type="button"
                onClick={closeModal}
                disabled={importing}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
                ปิด
            </button>
        </div>
    );

    return (
        <AdminFormModal
            isOpen={show}
            title="นำเข้านักเรียนจาก Excel"
            subtitle="อัปโหลดไฟล์ Excel ที่ใช้ชื่อ Sheet เป็น group_code และบันทึกผลแยกเป็นราย Sheet"
            onClose={closeModal}
            footer={footer}
            maxWidth="max-w-4xl"
        >
            <div className="space-y-5">
                <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 text-sm text-sky-800">
                    <div className="font-semibold">กติกาการนำเข้า</div>
                    <div className="mt-1 leading-6">
                        ระบบจะอ่านทุก Sheet โดยใช้ชื่อ Sheet เป็น <span className="font-semibold">group_code</span> ของกลุ่มผู้เรียน
                        และประมวลผลแบบราย Sheet ถ้า Sheet ใดข้อมูลถูกต้องทั้งหมดจะบันทึก Sheet นั้นทันที
                        หาก Sheet ใดมีปัญหา ระบบจะไม่บันทึกเฉพาะ Sheet นั้น
                    </div>
                    <div className="mt-2 text-xs text-sky-700">
                        แนะนำไม่เกิน 20 Sheet ต่อไฟล์ และระบบจำกัดสูงสุด 30 Sheet ต่อไฟล์
                    </div>
                </div>

                {errors.length > 0 && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                        <div className="font-semibold">พบข้อผิดพลาด</div>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                            {errors.map((message, index) => (
                                <li key={`${message}-${index}`}>{message}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                            <UploadCloud size={22} />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800">นำเข้าไฟล์ Excel</h3>
                            <p className="mt-1 text-sm text-slate-500">
                                อัปโหลดไฟล์ที่มีชื่อ Sheet ตรงกับ group_code ระบบจะรายงานผลสำเร็จ/ผิดพลาดแยกตาม Sheet
                            </p>
                        </div>
                    </div>

                    <form onSubmit={importExcel} className="mt-4 space-y-4">
                        <input
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={(e) => {
                                setFile(e.target.files?.[0] || null);
                                setErrors([]);
                                setResult(null);
                            }}
                            className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white text-sm text-slate-600 file:mr-4 file:border-0 file:bg-slate-100 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                        />

                        <button
                            type="submit"
                            disabled={importing || !file}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <FileUp size={18} />
                            {importing ? "กำลังนำเข้า..." : "นำเข้า Excel"}
                        </button>
                    </form>
                </section>

                {result && (
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                            <div className="font-semibold text-slate-800">{result.message}</div>
                            <div className="mt-2 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                                <div className="rounded-xl bg-white p-3">
                                    <div className="text-xs text-slate-500">สำเร็จ</div>
                                    <div className="font-bold text-emerald-700">{result.success_sheets} Sheet</div>
                                </div>
                                <div className="rounded-xl bg-white p-3">
                                    <div className="text-xs text-slate-500">ไม่สำเร็จ</div>
                                    <div className="font-bold text-red-700">{result.failed_sheets} Sheet</div>
                                </div>
                                <div className="rounded-xl bg-white p-3">
                                    <div className="text-xs text-slate-500">เพิ่มใหม่</div>
                                    <div className="font-bold text-slate-800">{result.created_count} คน</div>
                                </div>
                                <div className="rounded-xl bg-white p-3">
                                    <div className="text-xs text-slate-500">อัปเดต</div>
                                    <div className="font-bold text-slate-800">{result.updated_count} คน</div>
                                </div>
                            </div>
                        </div>

                        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                            {(result.results || []).map((item) => (
                                <div
                                    key={item.sheet}
                                    className={`rounded-2xl border p-4 ${
                                        item.status === "success"
                                            ? "border-emerald-100 bg-emerald-50"
                                            : "border-red-100 bg-red-50"
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        {item.status === "success" ? (
                                            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20} />
                                        ) : (
                                            <XCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <div className="font-bold text-slate-800">
                                                {item.sheet}
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {item.group_name || "ไม่พบชื่อกลุ่ม"}
                                            </div>

                                            {item.status === "success" ? (
                                                <div className="mt-2 text-sm text-emerald-800">
                                                    สำเร็จ {item.total_count} คน · เพิ่มใหม่ {item.created_count} · อัปเดต {item.updated_count}
                                                </div>
                                            ) : (
                                                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-700">
                                                    {(item.errors || []).map((message, index) => (
                                                        <li key={`${item.sheet}-${index}`}>{message}</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AdminFormModal>
    );
}
