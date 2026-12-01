import AdminFormModal from "@/admin/Components/AdminFormModal";
import {
    analyzeSubjectCode,
    normalizeSubjectCode,
} from "@/utils/subjectCode";

import InputField from "./InputField";

export default function SubjectFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    departments = [],
    onClose,
    onSubmit,
    onSubmitAndContinue,
}) {
    if (!isOpen) return null;

    const formId = "subject-form";
    const analysis = analyzeSubjectCode(data.subject_code);

    const suggestedDepartment = departments.find(
        (department) =>
            String(department.code) ===
            String(analysis.suggestedDepartmentCode || "")
    );

    const selectedDepartment = departments.find(
        (department) =>
            Number(department.id) === Number(data.department_id)
    );

    const handleSubjectCodeBlur = () => {
        const normalized = normalizeSubjectCode(data.subject_code);

        if (normalized !== data.subject_code) {
            setData("subject_code", normalized);
        }
    };

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขรายวิชา" : "เพิ่มรายวิชา"}
            subtitle="ระบบวิเคราะห์ระดับ ประเภทวิชา และหมวดวิชาจากรหัสหลักสูตร พ.ศ. 2567"
            onClose={onClose}
            maxWidth="max-w-4xl"
            footer={
                <div className="grid grid-cols-1 gap-2 md:flex md:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            rounded-xl bg-slate-100 px-4 py-3
                            text-sm font-semibold text-slate-700
                            hover:bg-slate-200 md:py-2
                        "
                    >
                        ยกเลิก
                    </button>

                    {!editing && (
                        <button
                            type="button"
                            disabled={processing}
                            onClick={onSubmitAndContinue}
                            className="
                                rounded-xl bg-emerald-600 px-4 py-3
                                text-sm font-semibold text-white
                                hover:bg-emerald-700 disabled:opacity-60 md:py-2
                            "
                        >
                            {processing
                                ? "กำลังบันทึก..."
                                : "บันทึกและเพิ่มต่อ"}
                        </button>
                    )}

                    <button
                        type="submit"
                        form={formId}
                        disabled={processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-60 md:py-2
                        "
                    >
                        {processing
                            ? "กำลังบันทึก..."
                            : editing
                              ? "บันทึกการแก้ไข"
                              : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                    <InputField
                        label="รหัสวิชา"
                        value={data.subject_code}
                        onChange={(event) =>
                            setData("subject_code", event.target.value)
                        }
                        onBlur={handleSubjectCodeBlur}
                        placeholder="เช่น 31910-2027"
                        error={errors.subject_code}
                        required
                    />

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            แผนกผู้ดูแลข้อมูล
                        </label>

                        <select
                            value={data.department_id || ""}
                            onChange={(event) =>
                                setData(
                                    "department_id",
                                    event.target.value
                                )
                            }
                            className="
                                w-full rounded-xl border border-slate-300
                                px-3 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                        >
                            <option value="">
                                ให้ระบบกำหนดจากรหัสวิชา
                            </option>

                            {departments.map((department) => (
                                <option
                                    key={department.id}
                                    value={department.id}
                                >
                                    {department.short_name_th
                                        ? `${department.short_name_th} - ${department.name_th}`
                                        : department.name_th}
                                </option>
                            ))}
                        </select>

                        <p className="mt-1 text-xs text-slate-500">
                            {selectedDepartment
                                ? `เลือกไว้: ${selectedDepartment.name_th}`
                                : suggestedDepartment
                                  ? `ระบบแนะนำ: ${suggestedDepartment.name_th}`
                                  : "ระบบจะใช้แผนกส่วนกลางเป็นค่าเริ่มต้น"}
                        </p>

                        {errors.department_id && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.department_id}
                            </p>
                        )}
                    </div>

                    <SubjectCodeAnalysis analysis={analysis} />

                    <InputField
                        label="ชื่อวิชาภาษาไทย"
                        value={data.name_th}
                        onChange={(event) =>
                            setData("name_th", event.target.value)
                        }
                        error={errors.name_th}
                        required
                    />

                    <InputField
                        label="ชื่อย่อภาษาไทย"
                        value={data.short_name_th}
                        onChange={(event) =>
                            setData(
                                "short_name_th",
                                event.target.value
                            )
                        }
                        error={errors.short_name_th}
                    />

                    <InputField
                        label="ชื่อวิชาภาษาอังกฤษ"
                        value={data.name_en}
                        onChange={(event) =>
                            setData("name_en", event.target.value)
                        }
                        error={errors.name_en}
                    />

                    <InputField
                        label="ชื่อย่อภาษาอังกฤษ"
                        value={data.short_name_en}
                        onChange={(event) =>
                            setData(
                                "short_name_en",
                                event.target.value
                            )
                        }
                        error={errors.short_name_en}
                    />

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            ชั่วโมงเรียน ทฤษฎี / ปฏิบัติ
                        </label>

                        <div className="grid grid-cols-2 gap-3">
                            <InputField
                                type="number"
                                min="0"
                                placeholder="ทฤษฎี"
                                value={data.theory_hours}
                                onChange={(event) =>
                                    setData(
                                        "theory_hours",
                                        event.target.value
                                    )
                                }
                                error={errors.theory_hours}
                            />

                            <InputField
                                type="number"
                                min="0"
                                placeholder="ปฏิบัติ"
                                value={data.practice_hours}
                                onChange={(event) =>
                                    setData(
                                        "practice_hours",
                                        event.target.value
                                    )
                                }
                                error={errors.practice_hours}
                            />
                        </div>
                    </div>

                    <InputField
                        label="หน่วยกิต"
                        type="number"
                        min="0"
                        step="1"
                        value={data.credit}
                        onChange={(event) =>
                            setData("credit", event.target.value)
                        }
                        error={errors.credit}
                    />

                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                            สถานะรายวิชา
                        </label>

                        <select
                            value={data.status || "active"}
                            onChange={(event) =>
                                setData("status", event.target.value)
                            }
                            className="
                                w-full rounded-xl border border-slate-300
                                px-3 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                        >
                            <option value="active">เปิดใช้</option>
                            <option value="inactive">ปิดใช้</option>
                            <option value="archived">เก็บถาวร</option>
                        </select>

                        {errors.status && (
                            <p className="mt-1 text-xs text-red-500">
                                {errors.status}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        รายละเอียดเพิ่มเติม
                    </label>

                    <textarea
                        value={data.description || ""}
                        onChange={(event) =>
                            setData(
                                "description",
                                event.target.value
                            )
                        }
                        rows="3"
                        className="
                            w-full rounded-xl border border-slate-300
                            px-3 py-3 text-sm outline-none
                            focus:border-blue-500 md:py-2
                        "
                    />

                    {errors.description && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.description}
                        </p>
                    )}
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                    รายวิชาที่เปิดใช้จะค้นหาและเลือกได้จากทุกแผนกใน
                    หน้าจัดตารางสอน โดยระบบจัดรายวิชาของแผนกเดียวกับ
                    ครูขึ้นก่อนเท่านั้น
                </div>
            </form>
        </AdminFormModal>
    );
}

function SubjectCodeAnalysis({ analysis }) {
    if (!analysis.subjectCode) {
        return (
            <div className="md:col-span-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                กรอกรหัสวิชาเพื่อดูระดับ ประเภทวิชา และหมวดวิชา
            </div>
        );
    }

    if (!analysis.isValid) {
        return (
            <div className="md:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
                รหัสวิชาต้องอยู่ในรูปแบบ 00000-0000
            </div>
        );
    }

    return (
        <div className="md:col-span-2 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="mb-3 text-sm font-bold text-blue-900">
                ข้อมูลตามรหัสหลักสูตร พ.ศ. 2567
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
                <AnalysisItem
                    label="ระดับการศึกษา"
                    value={analysis.educationLevelLabel}
                />
                <AnalysisItem
                    label="ประเภทวิชา"
                    value={analysis.vocationalCategoryLabel}
                />
                <AnalysisItem
                    label="รหัสสาขาวิชา"
                    value={analysis.fieldCode}
                />
                <AnalysisItem
                    label="หมวดวิชา"
                    value={analysis.curriculumSectionLabel}
                />
                <AnalysisItem
                    label="รหัสกลุ่มรายวิชา"
                    value={analysis.curriculumGroupCode}
                />
                <AnalysisItem
                    label="ลำดับรายวิชา"
                    value={analysis.sequenceCode}
                />
            </div>

            {analysis.isSharedSubject && (
                <div className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-semibold text-blue-700">
                    รายวิชาเรียนร่วม ไม่จำกัดการค้นหาตามแผนก
                </div>
            )}
        </div>
    );
}

function AnalysisItem({ label, value }) {
    return (
        <div className="rounded-xl bg-white/70 px-3 py-2">
            <div className="text-xs font-semibold text-slate-500">
                {label}
            </div>
            <div className="mt-0.5 font-bold text-slate-800">
                {value || "-"}
            </div>
        </div>
    );
}
