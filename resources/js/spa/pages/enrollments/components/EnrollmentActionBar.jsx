export default function EnrollmentActionBar({
    saving = false,
    onEnrollAllSubjects,
    onEnrollSelected,
    onDropSelected,
    onRestoreSelected,
}) {
    return (
        <div
            id="spa-enrollment-action-bar"
            className="
                scroll-mt-24 sticky bottom-0 z-30 mt-4
                rounded-2xl border border-slate-100
                bg-white/95 p-3 shadow-2xl backdrop-blur
            "
        >
            <div className="grid gap-2 md:grid-cols-4">
                <button
                    type="button"
                    disabled={saving}
                    onClick={onEnrollAllSubjects}
                    className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    {saving ? "กำลังบันทึก..." : "ลงทะเบียนทุกวิชา"}
                </button>

                <button
                    type="button"
                    disabled={saving}
                    onClick={onEnrollSelected}
                    className="rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    ลงทะเบียนวิชาที่เลือก
                </button>

                <button
                    type="button"
                    disabled={saving}
                    onClick={onDropSelected}
                    className="rounded-xl bg-yellow-500 px-4 py-3 text-sm font-bold text-white hover:bg-yellow-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    ถอนวิชาที่เลือก
                </button>

                <button
                    type="button"
                    disabled={saving}
                    onClick={onRestoreSelected}
                    className="rounded-xl bg-slate-700 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    คืนสถานะ
                </button>
            </div>
        </div>
    );
}