import { Link } from "@inertiajs/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export default function AdminPagination({ links, className = "" }) {
    const containerRef = useRef(null);
    const [containerWidth, setContainerWidth] = useState(0);

    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver(([entry]) => {
            setContainerWidth(entry.contentRect.width);
        });

        observer.observe(containerRef.current);

        return () => observer.disconnect();
    }, []);

    const paginationItems = useMemo(() => {
        return buildAdaptivePaginationItems(links, containerWidth);
    }, [links, containerWidth]);

    if (!links || links.length <= 3) {
        return null;
    }

    return (
        <div ref={containerRef} className={`mt-4 w-full ${className}`}>
            <div className="flex w-full items-center justify-center gap-1 overflow-hidden">
                {paginationItems.map((item, index) => {
                    if (item.type === "ellipsis") {
                        return (
                            <span
                                key={`ellipsis-${index}`}
                                className="
                                    inline-flex h-9 min-w-7 shrink-0
                                    items-center justify-center rounded-lg
                                    px-1 text-sm font-semibold text-slate-400
                                "
                            >
                                ...
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${item.key}-${index}`}
                            href={item.url || "#"}
                            preserveScroll
                            preserveState
                            aria-label={item.ariaLabel || item.label}
                            className={`
                                inline-flex h-9 min-w-9 shrink-0
                                items-center justify-center rounded-lg
                                px-2 text-sm font-semibold transition
                                ${
                                    item.active
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }
                                ${
                                    !item.url
                                        ? "pointer-events-none cursor-not-allowed opacity-40"
                                        : ""
                                }
                            `}
                        >
                            {item.icon || item.label}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}

function buildAdaptivePaginationItems(links, containerWidth) {
    if (!links || links.length <= 3) {
        return [];
    }

    const previous = links[0];
    const next = links[links.length - 1];

    const pageLinks = links
        .slice(1, -1)
        .map((link) => {
            const label = stripHtml(link.label);

            return {
                type: "page",
                label,
                page: Number(label),
                url: link.url,
                active: link.active,
            };
        })
        .filter((link) => Number.isFinite(link.page));

    const currentPage =
        pageLinks.find((link) => link.active)?.page || pageLinks[0]?.page || 1;

    const lastPage = pageLinks[pageLinks.length - 1]?.page || 1;

    const maxPageSlots = calculateMaxPageSlots(containerWidth);

    const items = [
        {
            type: "control",
            key: "previous",
            label: "Previous",
            ariaLabel: "หน้าก่อนหน้า",
            icon: <ChevronLeft size={18} />,
            url: previous?.url,
            active: false,
        },
    ];

    const pages = getVisiblePages(currentPage, lastPage, maxPageSlots);

    pages.forEach((page) => {
        if (page === "...") {
            items.push({
                type: "ellipsis",
            });

            return;
        }

        const matchedLink = pageLinks.find((link) => link.page === page);

        if (!matchedLink) return;

        items.push({
            type: "page",
            key: `page-${page}`,
            label: String(page),
            url: matchedLink.url,
            active: matchedLink.active,
        });
    });

    items.push({
        type: "control",
        key: "next",
        label: "Next",
        ariaLabel: "หน้าถัดไป",
        icon: <ChevronRight size={18} />,
        url: next?.url,
        active: false,
    });

    return items;
}

function calculateMaxPageSlots(containerWidth) {
    if (!containerWidth) {
        return 5;
    }

    const controlButtonsWidth = 78; // ปุ่มซ้าย + ขวา + gap โดยประมาณ
    const pageButtonWidth = 40; // เลขหน้า 1 ปุ่ม + gap โดยประมาณ
    const safePadding = 16;

    const availableWidth = Math.max(
        0,
        containerWidth - controlButtonsWidth - safePadding
    );

    const slots = Math.floor(availableWidth / pageButtonWidth);

    return clamp(slots, 3, 11);
}

function getVisiblePages(currentPage, lastPage, maxSlots) {
    if (lastPage <= maxSlots) {
        return range(1, lastPage);
    }

    if (maxSlots <= 3) {
        if (currentPage <= 2) {
            return [1, "...", lastPage];
        }

        if (currentPage >= lastPage - 1) {
            return [1, "...", lastPage];
        }

        return [1, "...", currentPage, "...", lastPage];
    }

    if (maxSlots === 4) {
        if (currentPage <= 2) {
            return [1, 2, "...", lastPage];
        }

        if (currentPage >= lastPage - 1) {
            return [1, "...", lastPage - 1, lastPage];
        }

        return [1, "...", currentPage, "...", lastPage];
    }

    const middleSlots = maxSlots - 2; // กันที่ให้หน้าแรกและหน้าสุดท้าย
    const sideCount = Math.floor((middleSlots - 1) / 2);

    let start = currentPage - sideCount;
    let end = currentPage + sideCount;

    if (middleSlots % 2 === 0) {
        end += 1;
    }

    if (start < 2) {
        start = 2;
        end = start + middleSlots - 1;
    }

    if (end > lastPage - 1) {
        end = lastPage - 1;
        start = end - middleSlots + 1;
    }

    start = Math.max(2, start);
    end = Math.min(lastPage - 1, end);

    const pages = [1];

    if (start > 2) {
        pages.push("...");
    }

    pages.push(...range(start, end));

    if (end < lastPage - 1) {
        pages.push("...");
    }

    pages.push(lastPage);

    return pages;
}

function range(start, end) {
    if (end < start) return [];

    return Array.from(
        { length: end - start + 1 },
        (_, index) => start + index
    );
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function stripHtml(value) {
    return String(value || "")
        .replace(/&laquo;/g, "«")
        .replace(/&raquo;/g, "»")
        .replace(/<[^>]*>/g, "")
        .trim();
}