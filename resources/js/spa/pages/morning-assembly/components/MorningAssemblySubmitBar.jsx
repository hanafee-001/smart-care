import {
    Save as SaveIcon,
    SendHorizontal as SendIcon,
    Lock as LockIcon,
} from "lucide-react";

export default function MorningAssemblySubmitBar({
    saving,
    isSubmitted,
    isLocked,
    disabled,
    onSave,
    onSubmit,
}) {
    const isDisabled = saving || isLocked || disabled;

    return (
        <div
            className="
                fixed bottom-0 right-0 z-40
                w-full lg:w-[calc(100%-22rem)]
                border-t border-slate-200/60
                bg-white/0
                p-3
            "
        >
            <div className="mx-auto flex max-w-5xl gap-3">
                <button
                    type="button"
                    onClick={onSave}
                    disabled={isDisabled}
                    className="
                        flex flex-1 items-center justify-center gap-2
                        rounded-2xl
                        bg-slate-700/90
                        px-3 py-3
                        text-sm font-bold text-white
                        transition
                        hover:bg-slate-800
                        disabled:cursor-not-allowed
                        disabled:bg-slate-300
                    "
                >
                    <SaveIcon size={18} />
                    บันทึกร่าง
                </button>

                <button
                    type="button"
                    onClick={onSubmit}
                    disabled={isDisabled}
                    className="
                        flex flex-1 items-center justify-center gap-2
                        rounded-2xl
                        bg-blue-600/90
                        px-3 py-3
                        text-sm font-bold text-white
                        transition
                        hover:bg-blue-700
                        disabled:cursor-not-allowed
                        disabled:bg-slate-300
                    "
                >
                    {isLocked ? (
                        <>
                            <LockIcon size={18} />
                            ล็อกแล้ว
                        </>
                    ) : (
                        <>
                            <SendIcon size={18} />
                            {isSubmitted
                                ? "ส่งผลแล้ว (แก้ไขได้)"
                                : "ส่งผลเช็คชื่อ"}
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
