import { Inbox as EmptyIcon } from "lucide-react";

export default function EmptyState({
    title = "ไม่พบข้อมูล",
    description = "ยังไม่มีข้อมูลสำหรับแสดงผล",
    icon: Icon = EmptyIcon,
    actions,
}) {
    return (
        <div className="rounded-[1.75rem] border border-dashed border-violet-200 bg-violet-50/70 px-4 py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-violet-500 shadow-sm">
                <Icon size={28} />
            </div>

            <h3 className="mt-4 text-base font-black text-slate-800">
                {title}
            </h3>

            {description && (
                <p className="mx-auto mt-1 max-w-md text-sm font-medium text-slate-500">
                    {description}
                </p>
            )}

            {actions && (
                <div className="mt-4 flex justify-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}