export default function EmptyState({ title, description }) {
    return (
        <div className="p-4">
            <div className="rounded-2xl bg-white p-8 text-center shadow-xl">
                <div className="text-xl font-black text-slate-800">
                    {title}
                </div>
                <div className="mt-2 text-sm text-slate-500">
                    {description}
                </div>
            </div>
        </div>
    );
}