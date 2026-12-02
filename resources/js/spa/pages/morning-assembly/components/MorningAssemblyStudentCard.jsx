import {
    ShieldCheck as ExemptIcon,
    UserRound as UserIcon,
    Settings as SettingsIcon,
    Lock as LockIcon,
} from "lucide-react";

import MorningAssemblyStatusButtons from "./MorningAssemblyStatusButtons";

export default function MorningAssemblyStudentCard({
    student,
    record,
    disabled,
    exemptionDisabled = false,
    exemptionDisabledMessage = "",
    onChangeStatus,
    onPreviewPhoto,
    onOpenExemption,
}) {
    const photoUrl =
        student.photo_url ||
        student.profile_photo_url ||
        student.image_url ||
        student.photo ||
        null;

    const isExempted = Boolean(student.is_exempted);
    const shouldDisableExemptionButton = disabled || exemptionDisabled;

    return (
        <div
            className={[
                "rounded-2xl bg-white px-3 py-3 shadow",
                isExempted ? "border border-violet-100 bg-violet-50/50" : "",
                exemptionDisabled && !isExempted
                    ? "border border-sky-100 bg-sky-50/20"
                    : "",
            ].join(" ")}
        >
            <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                    <button
                        type="button"
                        onClick={() => photoUrl && onPreviewPhoto?.(photoUrl)}
                        disabled={!photoUrl}
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-500 disabled:cursor-default"
                    >
                        {photoUrl ? (
                            <img
                                src={photoUrl}
                                alt={student.full_name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <UserIcon size={22} />
                        )}
                    </button>

                    <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-slate-500">
                            {student.student_code}
                        </div>

                        <div className="truncate text-base font-bold text-slate-900 sm:text-lg">
                            {student.full_name}
                        </div>

                        {isExempted && (
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-700">
                                    <ExemptIcon size={14} />
                                    ยกเว้น:{" "}
                                    {student.exemption?.exempt_type_label ||
                                        "ได้รับการยกเว้น"}
                                </span>

                                {student.exemption?.reason && (
                                    <span className="text-xs font-medium text-slate-500">
                                        {student.exemption.reason}
                                    </span>
                                )}
                            </div>
                        )}

                        {record?.remark && !isExempted && (
                            <div className="mt-1 text-xs font-medium text-slate-500">
                                หมายเหตุ: {record.remark}
                            </div>
                        )}

                    </div>
                </div>

                <div className="space-y-2 lg:min-w-[390px]">
                    {exemptionDisabled ? (
                        <div className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-center text-sm font-black text-sky-700">
                            ไม่ต้องเช็คชื่อ
                        </div>
                    ) : isExempted ? (
                        <div className="rounded-xl bg-violet-100 px-3 py-2 text-center text-sm font-black text-violet-700">
                            ไม่ต้องเช็คชื่อ
                        </div>
                    ) : (
                        <MorningAssemblyStatusButtons
                            value={record?.status}
                            disabled={disabled}
                            onChange={(status) =>
                                onChangeStatus(student.id, status)
                            }
                        />
                    )}

                    <button
                        type="button"
                        onClick={onOpenExemption}
                        disabled={shouldDisableExemptionButton}
                        title={
                            exemptionDisabled
                                ? exemptionDisabledMessage ||
                                  "กลุ่มนี้ไม่ต้องเข้าแถว จึงไม่ต้องตั้งค่ายกเว้นรายบุคคล"
                                : undefined
                        }
                        className={[
                            "inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition",
                            shouldDisableExemptionButton
                                ? "cursor-not-allowed bg-slate-100 text-slate-400"
                                : isExempted
                                ? "bg-violet-100 text-violet-700 hover:bg-violet-200"
                                : "bg-sky-50 text-sky-700 hover:bg-sky-100",
                        ].join(" ")}
                    >
                        {shouldDisableExemptionButton ? (
                            <LockIcon size={14} />
                        ) : (
                            <SettingsIcon size={14} />
                        )}
                        {isExempted ? "แก้ไขข้อมูลยกเว้น" : "ตั้งค่ายกเว้น"}
                    </button>
                </div>
            </div>
        </div>
    );
}
