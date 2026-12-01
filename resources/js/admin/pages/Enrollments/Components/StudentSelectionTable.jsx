import { useState } from "react";
import { router } from "@inertiajs/react";
import ConfirmActionModal from "@/admin/Components/ConfirmActionModal";

import {
    CheckSquare as IconChecked,
    Square as IconCheckbox,
    UserRound as IconStudent,
    Hash as IconCode,
    Users as IconGroup,
    BadgeCheck as IconStatus,
    Tags as IconType,
    RotateCcw as IconRestore,
    UserMinus as IconDrop,
} from "lucide-react";

export default function StudentSelectionTable({
    students,
    activeGroup,
    isSelected,
    getStudentEnrollment,
    onToggleStudent,
    onReloadSchedules,
}) {
    const [droppingEnrollment, setDroppingEnrollment] = useState(null);
    const [dropping, setDropping] = useState(false);

    const [restoringEnrollment, setRestoringEnrollment] = useState(null);
    const [restoring, setRestoring] = useState(false);

    if (!students.length) {
        return (
            <div className="rounded-xl bg-yellow-50 px-4 py-8 text-center text-sm text-yellow-700">
                ไม่พบนักเรียนในกลุ่มนี้
            </div>
        );
    }

    return (
        <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="border-b bg-slate-50 text-left text-sm text-slate-600">
                            <th className="px-4 py-3">เลือก</th>
                            <th className="px-4 py-3">รหัสนักเรียน</th>
                            <th className="px-4 py-3">ชื่อ-สกุล</th>
                            <th className="px-4 py-3">กลุ่มเรียน</th>
                            <th className="px-4 py-3">สถานะ</th>
                            <th className="px-4 py-3">ประเภท</th>
                            <th className="px-4 py-3 text-right">จัดการ</th>
                        </tr>
                    </thead>

                    <tbody>
                        {students.map((student) => {
                            const enrollment = getStudentEnrollment?.(
                                student.id
                            );
                            const alreadyEnrolled = !!enrollment;

                            return (
                                <tr
                                    key={student.id}
                                    onClick={() => {
                                        if (!alreadyEnrolled) {
                                            onToggleStudent(student.id);
                                        }
                                    }}
                                    className={`border-b text-sm ${
                                        alreadyEnrolled
                                            ? "bg-slate-50 text-slate-400"
                                            : "cursor-pointer hover:bg-slate-50"
                                    }`}
                                >
                                    <td className="px-4 py-3">
                                        <SelectionIcon
                                            studentId={student.id}
                                            enrollment={enrollment}
                                            alreadyEnrolled={alreadyEnrolled}
                                            isSelected={isSelected}
                                        />
                                    </td>

                                    <td className="px-4 py-3 font-medium text-slate-700">
                                        {student.student_code || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        {student.full_name || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        {activeGroup?.name_th || "-"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <EnrollmentStatusBadge
                                            enrollment={enrollment}
                                        />
                                    </td>

                                    <td className="px-4 py-3">
                                        <EnrollmentTypeBadge
                                            enrollment={enrollment}
                                        />
                                    </td>

                                    <td className="px-4 py-3 text-right">
                                        <EnrollmentRowAction
                                            enrollment={enrollment}
                                            onDrop={setDroppingEnrollment}
                                            onRestore={setRestoringEnrollment}
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
                {students.map((student) => {
                    const enrollment = getStudentEnrollment?.(student.id);
                    const alreadyEnrolled = !!enrollment;
                    const selected = isSelected(student.id);

                    return (
                        <article
                            key={student.id}
                            onClick={() => {
                                if (!alreadyEnrolled) {
                                    onToggleStudent(student.id);
                                }
                            }}
                            className={`
                                rounded-2xl border p-4 shadow-sm transition
                                ${
                                    alreadyEnrolled
                                        ? "border-slate-200 bg-slate-50 text-slate-500"
                                        : selected
                                          ? "border-blue-300 bg-blue-50"
                                          : "border-slate-200 bg-white active:bg-slate-50"
                                }
                            `}
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className={`
                                        flex h-14 w-14 shrink-0 items-center
                                        justify-center rounded-2xl
                                        ${
                                            alreadyEnrolled
                                                ? "bg-white text-green-600"
                                                : selected
                                                  ? "bg-white text-blue-600"
                                                  : "bg-slate-50 text-slate-500"
                                        }
                                    `}
                                >
                                    {alreadyEnrolled || selected ? (
                                        <SelectionIcon
                                            studentId={student.id}
                                            enrollment={enrollment}
                                            alreadyEnrolled={alreadyEnrolled}
                                            isSelected={isSelected}
                                            size={26}
                                        />
                                    ) : (
                                        <IconStudent size={26} />
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-base font-bold text-slate-800">
                                                {student.full_name || "-"}
                                            </h3>

                                            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                                                <IconCode size={13} />
                                                <span>
                                                    {student.student_code ||
                                                        "-"}
                                                </span>
                                            </p>
                                        </div>

                                        <EnrollmentStatusBadge
                                            enrollment={enrollment}
                                        />
                                    </div>

                                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                                        <IconGroup
                                            size={14}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span className="line-clamp-2">
                                            {activeGroup?.name_th || "-"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-3 grid gap-2 rounded-xl bg-white/70 p-3 text-xs text-slate-600">
                                <InfoLine
                                    icon={<IconStatus size={14} />}
                                    label="สถานะ"
                                    valueElement={
                                        <EnrollmentStatusBadge
                                            enrollment={enrollment}
                                        />
                                    }
                                />

                                <InfoLine
                                    icon={<IconType size={14} />}
                                    label="ประเภท"
                                    valueElement={
                                        <EnrollmentTypeBadge
                                            enrollment={enrollment}
                                        />
                                    }
                                />
                            </div>

                            <div className="mt-3">
                                <EnrollmentRowAction
                                    enrollment={enrollment}
                                    onDrop={setDroppingEnrollment}
                                    onRestore={setRestoringEnrollment}
                                    fullWidth
                                />
                            </div>
                        </article>
                    );
                })}
            </div>

            <ConfirmActionModal
                isOpen={!!droppingEnrollment}
                title="ถอนการลงทะเบียน"
                message="ต้องการถอนการลงทะเบียนของนักเรียนคนนี้หรือไม่?"
                confirmText="ถอนการลงทะเบียน"
                confirmColor="red"
                processing={dropping}
                onClose={() => setDroppingEnrollment(null)}
                onConfirm={() => {
                    setDropping(true);

                    router.patch(
                        route("admin.enrollments.drop", droppingEnrollment.id),
                        {},
                        {
                            preserveScroll: true,
                            onSuccess: () => {
                                setDroppingEnrollment(null);
                                onReloadSchedules?.();
                            },
                            onFinish: () => setDropping(false),
                        }
                    );
                }}
            />

            <ConfirmActionModal
                isOpen={!!restoringEnrollment}
                title="กลับมาลงทะเบียน"
                message="ต้องการให้นักเรียนคนนี้กลับมาลงทะเบียนในรายวิชานี้หรือไม่?"
                confirmText="กลับมาลงทะเบียน"
                confirmColor="emerald"
                processing={restoring}
                onClose={() => setRestoringEnrollment(null)}
                onConfirm={() => {
                    setRestoring(true);

                    router.patch(
                        route(
                            "admin.enrollments.restore",
                            restoringEnrollment.id
                        ),
                        {},
                        {
                            preserveScroll: true,
                            onSuccess: () => {
                                setRestoringEnrollment(null);
                                onReloadSchedules?.();
                            },
                            onFinish: () => setRestoring(false),
                        }
                    );
                }}
            />
        </>
    );
}

function SelectionIcon({
    studentId,
    enrollment,
    alreadyEnrolled,
    isSelected,
    size = 20,
}) {
    if (alreadyEnrolled) {
        return (
            <IconChecked
                size={size}
                className={
                    enrollment?.enrollment_status?.code === "dropped"
                        ? "text-yellow-500"
                        : "text-green-600"
                }
            />
        );
    }

    if (isSelected(studentId)) {
        return <IconChecked size={size} className="text-blue-600" />;
    }

    return <IconCheckbox size={size} className="text-slate-400" />;
}

function EnrollmentStatusBadge({ enrollment }) {
    if (!enrollment) {
        return (
            <span className="inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                ยังไม่ลงทะเบียน
            </span>
        );
    }

    return (
        <span
            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${badgeColorClass(
                enrollment?.enrollment_status?.color
            )}`}
        >
            {enrollment?.enrollment_status?.name_th || "-"}
        </span>
    );
}

function EnrollmentTypeBadge({ enrollment }) {
    if (!enrollment) {
        return <span className="text-xs text-slate-400">-</span>;
    }

    return (
        <span
            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${badgeColorClass(
                enrollment?.enrollment_type?.color
            )}`}
        >
            {enrollment?.enrollment_type?.name_th || "-"}
        </span>
    );
}

function EnrollmentRowAction({
    enrollment,
    onDrop,
    onRestore,
    fullWidth = false,
}) {
    if (!enrollment) {
        return (
            <span
                className={`text-xs text-slate-400 ${
                    fullWidth ? "block text-center" : ""
                }`}
            >
                ยังไม่มีรายการให้จัดการ
            </span>
        );
    }

    if (enrollment?.enrollment_status?.code === "dropped") {
        return (
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onRestore(enrollment);
                }}
                className={`
                    inline-flex items-center justify-center gap-1
                    rounded-lg bg-emerald-600 px-3 py-2
                    text-xs font-semibold text-white hover:bg-emerald-700
                    ${fullWidth ? "w-full" : ""}
                `}
            >
                <IconRestore size={14} />
                กลับมาลงทะเบียน
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                onDrop(enrollment);
            }}
            className={`
                inline-flex items-center justify-center gap-1
                rounded-lg bg-red-500 px-3 py-2
                text-xs font-semibold text-white hover:bg-red-600
                ${fullWidth ? "w-full" : ""}
            `}
        >
            <IconDrop size={14} />
            ถอน
        </button>
    );
}

function InfoLine({ icon = null, label, valueElement }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 items-center gap-1.5 font-semibold text-slate-500">
                {icon}
                <span>{label}</span>
            </div>

            <div className="min-w-0 text-right">{valueElement}</div>
        </div>
    );
}

function badgeColorClass(color) {
    const classes = {
        green: "bg-green-100 text-green-700",
        blue: "bg-blue-100 text-blue-700",
        yellow: "bg-yellow-100 text-yellow-700",
        red: "bg-red-100 text-red-700",
        purple: "bg-purple-100 text-purple-700",
    };

    return classes[color] || "bg-slate-100 text-slate-700";
}