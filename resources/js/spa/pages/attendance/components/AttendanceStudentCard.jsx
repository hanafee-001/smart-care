import { UserRound as UserIcon } from "lucide-react";
import AttendanceStatusButtons from "./AttendanceStatusButtons";



export default function AttendanceStudentCard({
    student,
    record,
    disabled,
    onChangeStatus,
    onPreviewPhoto,
}) {

    const photoUrl =
    student.photo_url ||
    student.profile_photo_url ||
    student.image_url ||
    student.photo ||
    null;
    
    return (
        <div className="rounded-2xl bg-white px-3 py-3 shadow">
            <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                    {/* <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-500">
                        {student.photo_url ? (
                            <img
                                src={student.photo_url}
                                alt={student.full_name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <UserIcon size={22} />
                        )}
                    </div> */}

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
                    </div>
                </div>

                <div className="lg:min-w-[360px]">
                    <AttendanceStatusButtons
                        value={record?.attendance_status}
                        disabled={disabled}
                        onChange={(status) =>
                            onChangeStatus(student.student_id, status)
                        }
                    />
                </div>
            </div>
        </div>
    );
}