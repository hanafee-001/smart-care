export default function PageCard({ children, className = "" }) {
    return (
        <div className={`rounded-2xl bg-white p-6 shadow-xl ${className}`}>
            {children}
        </div>
    );
}