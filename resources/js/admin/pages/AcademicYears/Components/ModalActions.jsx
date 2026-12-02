export default function ModalActions({ onCancel, processing, editing }) {
    return (
        <div className="flex justify-end gap-2 pt-4">
            <button
                type="button"
                onClick={onCancel}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
                ยกเลิก
            </button>

            <button
                type="submit"
                disabled={processing}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
                {editing ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
            </button>
        </div>
    );
}