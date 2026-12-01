export default function EnrollmentActionBar({
    selectedCount,
    studentsCount,
    processing,
    onSelectAll,
    onClearSelected,
    onSubmitSelected,
    onSubmitWholeGroup,
}) {
    return (
        <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:justify-end">
            <button
                type="button"
                onClick={onSelectAll}
                disabled={!studentsCount}
                className="
                    rounded-xl border border-slate-300 px-4 py-3
                    text-sm font-semibold text-slate-700
                    hover:bg-slate-50 disabled:opacity-50 md:py-2
                "
            >
                เลือกทั้งหมด
            </button>

            <button
                type="button"
                onClick={onClearSelected}
                disabled={!selectedCount}
                className="
                    rounded-xl border border-slate-300 px-4 py-3
                    text-sm font-semibold text-slate-700
                    hover:bg-slate-50 disabled:opacity-50 md:py-2
                "
            >
                ยกเลิกเลือก
            </button>

            <button
                type="button"
                onClick={onSubmitSelected}
                disabled={processing || selectedCount === 0}
                className="
                    rounded-xl bg-blue-600 px-4 py-3
                    text-sm font-semibold text-white
                    hover:bg-blue-700 disabled:opacity-50 md:py-2
                "
            >
                ลงทะเบียนที่เลือก ({selectedCount})
            </button>

            <button
                type="button"
                onClick={onSubmitWholeGroup}
                disabled={processing || !studentsCount}
                className="
                    rounded-xl bg-emerald-600 px-4 py-3
                    text-sm font-semibold text-white
                    hover:bg-emerald-700 disabled:opacity-50 md:py-2
                "
            >
                ลงทะเบียนทั้งกลุ่ม
            </button>
        </div>
    );
}