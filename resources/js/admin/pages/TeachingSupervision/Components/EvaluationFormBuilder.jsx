import {
    ArrowDown,
    ArrowUp,
    Edit3,
    FilePlus2,
    ListChecks,
    Plus,
    Trash2,
} from "lucide-react";

export default function EvaluationFormBuilder({
    cycle,
    onCreateSection,
    onEditSection,
    onDeleteSection,
    onMoveSection,
    onCreateItem,
    onEditItem,
    onDeleteItem,
    onMoveItem,
}) {
    const sections = cycle?.sections || [];
    const locked = Boolean(cycle?.is_form_locked);

    if (!sections.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                <FilePlus2 className="mx-auto text-slate-300" size={42} />
                <h3 className="mt-3 text-base font-bold text-slate-700">
                    รอบนี้ยังไม่มีแบบประเมิน
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                    ใช้แบบประเมินเริ่มต้น คัดลอกจากรอบเดิม หรือสร้างหัวข้อใหม่ได้
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {sections.map((section, sectionIndex) => (
                <section
                    key={section.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-4 md:px-5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-black text-blue-700">
                                    {sectionIndex + 1}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-bold text-slate-800">
                                            {section.title}
                                        </h3>
                                        <StatusBadge isActive={section.is_active} />
                                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                                            {section.items?.length || 0} ข้อ
                                        </span>
                                    </div>
                                    {section.description && (
                                        <p className="mt-1 text-sm text-slate-500">
                                            {section.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {!locked && (
                                <div className="flex flex-wrap gap-2 lg:justify-end">
                                    <OrderButtons
                                        index={sectionIndex}
                                        total={sections.length}
                                        onMove={(direction) =>
                                            onMoveSection(section, direction)
                                        }
                                    />
                                    <button
                                        type="button"
                                        onClick={() => onEditSection(section)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200"
                                    >
                                        <Edit3 size={14} /> แก้ไข
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDeleteSection(section)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200"
                                    >
                                        <Trash2 size={14} /> ลบ
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {section.items?.length ? (
                            section.items.map((item, itemIndex) => (
                                <article
                                    key={item.id}
                                    className="px-4 py-4 hover:bg-slate-50 md:px-5"
                                >
                                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 px-2 text-sm font-black text-slate-700">
                                                {item.item_no}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium leading-6 text-slate-700">
                                                    {item.description}
                                                </p>
                                                <div className="mt-2 flex flex-wrap gap-2">
                                                    <StatusBadge isActive={item.is_active} />
                                                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                                                        น้ำหนัก {Number(item.weight).toFixed(2)}
                                                    </span>
                                                    {item.requires_note && (
                                                        <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                                                            {item.note_label || "มีช่องระบุเพิ่มเติม"}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {!locked && (
                                            <div className="flex flex-wrap gap-2 lg:justify-end">
                                                <OrderButtons
                                                    index={itemIndex}
                                                    total={section.items.length}
                                                    onMove={(direction) =>
                                                        onMoveItem(item, direction)
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onEditItem(item, section)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-200"
                                                >
                                                    <Edit3 size={14} /> แก้ไข
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onDeleteItem(item, section)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-200"
                                                >
                                                    <Trash2 size={14} /> ลบ
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </article>
                            ))
                        ) : (
                            <div className="px-4 py-8 text-center text-sm text-slate-500">
                                <ListChecks className="mx-auto mb-2 text-slate-300" size={30} />
                                ยังไม่มีรายการประเมินในหัวข้อนี้
                            </div>
                        )}
                    </div>

                    {!locked && (
                        <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 md:px-5">
                            <button
                                type="button"
                                onClick={() => onCreateItem(section)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 sm:w-auto"
                            >
                                <Plus size={16} /> เพิ่มรายการประเมินในหัวข้อนี้
                            </button>
                        </div>
                    )}
                </section>
            ))}

            {!locked && (
                <button
                    type="button"
                    onClick={onCreateSection}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-300 bg-blue-50 px-4 py-4 text-sm font-bold text-blue-700 hover:bg-blue-100"
                >
                    <Plus size={18} /> เพิ่มหัวข้อแบบประเมิน
                </button>
            )}
        </div>
    );
}

function StatusBadge({ isActive }) {
    return (
        <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
            }`}
        >
            {isActive ? "ใช้งาน" : "ปิดใช้งาน"}
        </span>
    );
}

function OrderButtons({ index, total, onMove }) {
    return (
        <div className="inline-flex overflow-hidden rounded-lg ring-1 ring-slate-200">
            <button
                type="button"
                disabled={index === 0}
                onClick={() => onMove("up")}
                className="inline-flex h-8 w-8 items-center justify-center bg-white text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="เลื่อนขึ้น"
            >
                <ArrowUp size={14} />
            </button>
            <button
                type="button"
                disabled={index === total - 1}
                onClick={() => onMove("down")}
                className="inline-flex h-8 w-8 items-center justify-center border-l border-slate-200 bg-white text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="เลื่อนลง"
            >
                <ArrowDown size={14} />
            </button>
        </div>
    );
}
