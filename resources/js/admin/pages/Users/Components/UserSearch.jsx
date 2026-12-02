export default function UserSearch({
    search,
    setSearch,
    roles,
    selectedRoles,
    setSelectedRoles,
    onSubmit,
}) {
    function toggleRole(roleName) {
        if (selectedRoles.includes(roleName)) {
            setSelectedRoles(selectedRoles.filter((name) => name !== roleName));
        } else {
            setSelectedRoles([...selectedRoles, roleName]);
        }
    }

    function clearFilters() {
        setSearch("");
        setSelectedRoles([]);
    }

    return (
        <form
            onSubmit={onSubmit}
            className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
        >
            <div className="flex flex-col gap-3 lg:flex-row">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ค้นหาชื่อ, username หรือ email"
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />

                <div className="flex gap-2">
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-xl bg-slate-800 px-6 text-sm font-semibold text-white shadow-sm hover:bg-slate-900"
                    >
                        ค้นหา
                    </button>

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="min-h-[44px] rounded-xl bg-white px-5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                        ล้าง
                    </button>
                </div>
            </div>

            <div className="mt-4 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                        <div className="text-sm font-bold text-slate-700">
                            กรองตามบทบาท
                        </div>
                        <div className="text-xs text-slate-400">
                            เลือกได้มากกว่า 1 บทบาท
                        </div>
                    </div>

                    {selectedRoles.length > 0 && (
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            เลือกแล้ว {selectedRoles.length}
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    {roles.map((role) => {
                        const active = selectedRoles.includes(role.name);

                        return (
                            <button
                                key={role.id}
                                type="button"
                                onClick={() => toggleRole(role.name)}
                                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                    active
                                        ? "bg-blue-600 text-white shadow-sm"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {role.display_name_th || role.name}
                            </button>
                        );
                    })}
                </div>
            </div>
        </form>
    );
}