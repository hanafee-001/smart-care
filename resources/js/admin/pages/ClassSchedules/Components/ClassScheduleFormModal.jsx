import AdminFormModal from "@/admin/Components/AdminFormModal";
import SearchableSelect from "@/admin/Components/SearchableSelect";
import StudentGroupMultiPicker from "./StudentGroupMultiPicker";
import TeacherGroupedSearchableSelect from "@/admin/Components/TeacherGroupedSearchableSelect";
import { WEEK_DAY_OPTIONS } from "@/utils/schoolDays";

export default function ClassScheduleFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    academicTerms = [],
    studentGroups = [],
    subjects = [],
    teachers = [],
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = "class-schedule-form";

    const selectedTeacher = teachers.find(
        (teacher) => Number(teacher.id) === Number(data.teacher_id)
    );

    const teacherDepartmentId = selectedTeacher?.department_id;

    // แสดงรายวิชาที่เปิดใช้งานทั้งหมด โดยเรียงวิชาของแผนกครูขึ้นก่อน
    // ไม่ตัดรายวิชาต่างแผนกออก เพื่อให้ค้นหาและเลือกได้ครบทุกวิชา
    const sortedSubjects = [...subjects].sort((a, b) => {
        const aOwn =
            Number(a.department_id) === Number(teacherDepartmentId);
        const bOwn =
            Number(b.department_id) === Number(teacherDepartmentId);

        if (aOwn !== bOwn) {
            return Number(bOwn) - Number(aOwn);
        }

        return String(a.subject_code || "").localeCompare(
            String(b.subject_code || ""),
            "th"
        );
    });

    const handleSubjectChange = (subjectId) => {
        setData("subject_id", subjectId);
    };

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขตารางสอน" : "เพิ่มตารางสอน"}
            subtitle="กำหนดภาคเรียน กลุ่มเรียน รายวิชา ครูผู้สอน วันเรียน และช่วงคาบเรียน"
            onClose={onClose}
            maxWidth="max-w-5xl"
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
                    <SearchableSelect
                        label="ภาคเรียน"
                        value={data.academic_term_id}
                        onChange={(value) =>
                            setData("academic_term_id", value)
                        }
                        options={academicTerms}
                        error={errors.academic_term_id}
                        placeholder="-- เลือกภาคเรียน --"
                        searchPlaceholder="ค้นหาภาคเรียน"
                        getOptionValue={(term) => term.id}
                        getOptionLabel={(term) =>
                            `${term.academic_year?.name_th || "-"} / ${term.term}`
                        }
                    />

                    <TeacherGroupedSearchableSelect
                        label="ครูผู้สอน"
                        value={data.teacher_id}
                        onChange={(value) => setData("teacher_id", value)}
                        teachers={teachers}
                        error={errors.teacher_id}
                        placeholder="-- เลือกครูผู้สอน --"
                        searchPlaceholder="ค้นหาชื่อครู / รหัส / แผนก"
                    />

                    <SearchableSelect
                        label="รายวิชา"
                        value={data.subject_id}
                        onChange={handleSubjectChange}
                        options={sortedSubjects}
                        error={errors.subject_id}
                        placeholder="-- เลือกรายวิชา --"
                        searchPlaceholder="พิมพ์ค้นหารหัสวิชา / ชื่อวิชา"
                        getOptionValue={(subject) => subject.id}
                        getOptionLabel={(subject) =>
                            `${subject.subject_code || "-"} - ${subject.name_th || "-"}`
                        }
                    />

                    <SelectField
                        label="วันเรียน"
                        value={data.day_of_week}
                        onChange={(e) =>
                            setData("day_of_week", e.target.value)
                        }
                        error={errors.day_of_week}
                    >
                        <option value="">-- เลือกวัน --</option>
                        {WEEK_DAY_OPTIONS.map((day) => (
                            <option key={day.value} value={day.value}>
                                {day.label}
                            </option>
                        ))}
                    </SelectField>

                    <InputField
                        label="คาบเริ่ม"
                        type="number"
                        value={data.period_start}
                        onChange={(e) =>
                            setData("period_start", e.target.value)
                        }
                        error={errors.period_start}
                        min="1"
                        placeholder="เช่น 1"
                    />

                    <InputField
                        label="คาบสิ้นสุด"
                        type="number"
                        value={data.period_end}
                        onChange={(e) =>
                            setData("period_end", e.target.value)
                        }
                        error={errors.period_end}
                        min="1"
                        placeholder="เช่น 4"
                    />

                    <InputField
                        label="ห้องเรียน"
                        value={data.room}
                        onChange={(e) => setData("room", e.target.value)}
                        error={errors.room}
                        placeholder="เช่น 321, Lab 1"
                    />

                    <SelectField
                        label="สถานะ"
                        value={data.status}
                        onChange={(e) => setData("status", e.target.value)}
                        error={errors.status}
                    >
                        <option value="active">ใช้งาน</option>
                        <option value="inactive">ปิดใช้งาน</option>
                    </SelectField>

                    <div className="flex items-center gap-2 pt-1 md:pt-7">
                        <input
                            id="class_schedule_is_active"
                            type="checkbox"
                            checked={Boolean(data.is_active)}
                            onChange={(e) =>
                                setData("is_active", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />

                        <label
                            htmlFor="class_schedule_is_active"
                            className="text-sm font-medium text-slate-700"
                        >
                            เปิดใช้งาน
                        </label>
                    </div>
                </div>

                <StudentGroupMultiPicker
                    value={data.student_group_ids || []}
                    onChange={(ids) => setData("student_group_ids", ids)}
                    studentGroups={studentGroups}
                    teacherDepartmentId={teacherDepartmentId}
                    error={errors.student_group_ids}
                />

                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        หมายเหตุ
                    </label>

                    <textarea
                        value={data.description || ""}
                        onChange={(e) =>
                            setData("description", e.target.value)
                        }
                        className="
                            min-h-[90px] w-full rounded-xl border
                            border-slate-300 px-3 py-3 text-sm outline-none
                            focus:border-blue-500 md:py-2
                        "
                        placeholder="รายละเอียดเพิ่มเติม"
                    />

                    {errors.description && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.description}
                        </p>
                    )}
                </div>
            </form>
        </AdminFormModal>
    );
}

function InputField({
    label,
    value,
    onChange,
    error,
    type = "text",
    placeholder = "",
    min,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </label>

            <input
                type={type}
                value={value || ""}
                onChange={onChange}
                placeholder={placeholder}
                min={min}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            />

            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

function SelectField({ label, value, onChange, error, children }) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </label>

            <select
                value={value || ""}
                onChange={onChange}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            >
                {children}
            </select>

            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}
