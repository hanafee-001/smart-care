export default function PageHeader({
    eyebrow = "",
    title,
    description,
    badge,
    actions,
}) {
    return (
        <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-white/60 px-5 py-3 text-white shadow-xl shadow-violet-950/10 backdrop-blur-xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                    {/* {eyebrow && (
                        <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">
                            {eyebrow}
                        </p>
                    )} */}

                    <h1 className="text-xl font-black text-slate-800 sm:text-2xl">
                        {title}
                        {eyebrow && (
                            <span className="text-sm sm:text-md font-bold uppercase tracking-[0.25em] ml-3">
                                {eyebrow}
                            </span>
                        )}
                    </h1>

                    {description && (
                        <p className="max-w-3xl text-sm font-medium leading-6 text-black/70">
                            {description}
                        </p>
                    )}
                </div>

                {(badge || actions) && (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        {badge && (
                            <div className="rounded-2xl bg-white/30 px-4 py-3 text-sm font-bold text-black/60 backdrop-blur">
                                {badge}
                            </div>
                        )}

                        {actions && (
                            <div className="flex flex-wrap gap-2">
                                {actions}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}