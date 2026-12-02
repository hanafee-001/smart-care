export default function LoadingState({ rows = 4 }) {
    return (
        <div className="space-y-3">
            {Array.from({ length: rows }).map((_, index) => (
                <div
                    key={index}
                    className="h-16 animate-pulse rounded-2xl bg-violet-100/70"
                />
            ))}
        </div>
    );
}