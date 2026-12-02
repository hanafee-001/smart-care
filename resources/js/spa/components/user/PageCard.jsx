export default function PageCard({
    title,
    description,
    actions,
    children,
    className = "",
}) {
    return (
        <section
            className={[
                "rounded-[2rem] border border-white/70 bg-white/90 p-4 shadow-xl shadow-violet-950/5 backdrop-blur-xl sm:p-5",
                className,
            ].join(" ")}
        >
            {(title || description || actions) && (
                <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        {title && (
                            <h2 className="text-lg font-black text-slate-800">
                                {title}
                            </h2>
                        )}

                        {description && (
                            <p className="mt-1 text-sm font-medium text-slate-500">
                                {description}
                            </p>
                        )}
                    </div>

                    {actions && (
                        <div className="flex flex-wrap gap-2">
                            {actions}
                        </div>
                    )}
                </div>
            )}

            {children}
        </section>
    );
}