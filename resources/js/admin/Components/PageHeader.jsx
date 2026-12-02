export default function PageHeader({
    title,
    description,
    buttonText,
    onButtonClick,
    flash,
}) {
    return (
        <div className="rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        {title}
                    </h1>

                    {description && (
                        <p className="mt-1 text-slate-600">
                            {description}
                        </p>
                    )}
                </div>

                {buttonText && (
                    <button
                        type="button"
                        onClick={onButtonClick}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        + {buttonText}
                    </button>
                )}
            </div>

            {flash?.success && (
                <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                    {flash.success}
                </div>
            )}
        </div>
    );
}