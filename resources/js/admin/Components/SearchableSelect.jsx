import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown as IconChevronDown } from "lucide-react";

export default function SearchableSelect({
    label,
    value,
    onChange,
    options = [],
    placeholder = "-- เลือกข้อมูล --",
    searchPlaceholder = "ค้นหา...",
    error,
    disabled = false,
    getOptionLabel = (item) => item.label,
    getOptionValue = (item) => item.id,
}) {
    const [open, setOpen] = useState(false);
    const [keyword, setKeyword] = useState("");
    const wrapperRef = useRef(null);

    const selectedOption = options.find(
        (item) => String(getOptionValue(item)) === String(value)
    );

    const filteredOptions = useMemo(() => {
        const text = keyword.trim().toLowerCase();

        if (!text) return options;

        return options.filter((item) =>
            String(getOptionLabel(item)).toLowerCase().includes(text)
        );
    }, [keyword, options]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
                setKeyword("");
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleSelect = (item) => {
        onChange(getOptionValue(item));
        setOpen(false);
        setKeyword("");
    };

    return (
        <div ref={wrapperRef} className="relative">
            {label && (
                <label className="mb-1 block text-sm font-medium text-slate-700">
                    {label}
                </label>
            )}

            <button
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm ${
                    error
                        ? "border-red-400"
                        : "border-slate-300"
                } ${
                    disabled
                        ? "cursor-not-allowed bg-slate-100 text-slate-400"
                        : "bg-white text-slate-700 hover:border-blue-400"
                }`}
            >
                <span className={selectedOption ? "" : "text-slate-400"}>
                    {selectedOption
                        ? getOptionLabel(selectedOption)
                        : placeholder}
                </span>

                <IconChevronDown
                    size={18}
                    className={`text-slate-400 transition ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl">
                    <div className="border-b border-slate-200 p-2">
                        <input
                            autoFocus
                            type="text"
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                    </div>

                    <div className="max-h-60 overflow-y-auto">
                        {filteredOptions.length === 0 && (
                            <div className="px-3 py-3 text-sm text-slate-500">
                                ไม่พบข้อมูล
                            </div>
                        )}

                        {filteredOptions.map((item) => {
                            const optionValue = getOptionValue(item);
                            const isSelected =
                                String(optionValue) === String(value);

                            return (
                                <button
                                    key={optionValue}
                                    type="button"
                                    onClick={() => handleSelect(item)}
                                    className={`block w-full px-3 py-2 text-left text-sm ${
                                        isSelected
                                            ? "bg-blue-600 text-white"
                                            : "text-slate-700 hover:bg-blue-50"
                                    }`}
                                >
                                    {getOptionLabel(item)}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {error && (
                <p className="mt-1 text-xs text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}