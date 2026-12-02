import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function UserFormModal({
    isOpen,
    editing,
    form,
    roles,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const { data, setData, errors, processing } = form;
    const formId = "user-form";

    function toggleRole(roleName) {
        if (data.roles.includes(roleName)) {
            setData(
                "roles",
                data.roles.filter((name) => name !== roleName)
            );
        } else {
            setData("roles", [...data.roles, roleName]);
        }
    }

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขผู้ใช้งาน" : "เพิ่มผู้ใช้งาน"}
            subtitle="จัดการบัญชีผู้ใช้และกำหนดบทบาทการใช้งานระบบ"
            onClose={onClose}
            maxWidth="max-w-4xl"
            footer={
                <div className="grid grid-cols-1 gap-2 md:flex md:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="
                            rounded-xl bg-slate-100 px-4 py-3
                            text-sm font-semibold text-slate-700
                            hover:bg-slate-200 md:py-2
                        "
                    >
                        ยกเลิก
                    </button>

                    <button
                        type="submit"
                        form={formId}
                        disabled={processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-50 md:py-2
                        "
                    >
                        {processing ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                    <InputField
                        label="ชื่อผู้ใช้งาน"
                        value={data.name}
                        error={errors.name}
                        onChange={(e) => setData("name", e.target.value)}
                        required
                    />

                    <InputField
                        label="Username"
                        value={data.username}
                        error={errors.username}
                        onChange={(e) => setData("username", e.target.value)}
                        required
                    />

                    <InputField
                        label="Email"
                        type="email"
                        value={data.email || ""}
                        error={errors.email}
                        onChange={(e) => setData("email", e.target.value)}
                    />

                    <InputField
                        label="Password"
                        type="password"
                        value={data.password}
                        error={errors.password}
                        onChange={(e) => setData("password", e.target.value)}
                        helper={
                            editing
                                ? "เว้นว่างถ้าไม่ต้องการเปลี่ยนรหัสผ่าน"
                                : null
                        }
                        required={!editing}
                    />
                </div>

                <div>
                    <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <label className="text-sm font-semibold text-slate-700">
                                บทบาทผู้ใช้งาน
                            </label>

                            <p className="mt-1 text-xs text-slate-500">
                                เลือกได้มากกว่า 1 บทบาท เช่น ผู้บริหารที่ช่วยดูแลระบบ
                            </p>
                        </div>

                        {data.roles.length > 0 && (
                            <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                เลือกแล้ว {data.roles.length} role
                            </span>
                        )}
                    </div>

                    <div className="mt-3 grid gap-2 md:grid-cols-2">
                        {roles.map((role) => {
                            const checked = data.roles.includes(role.name);

                            return (
                                <label
                                    key={role.id}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition ${
                                        checked
                                            ? "border-blue-300 bg-blue-50"
                                            : "border-slate-200 hover:bg-slate-50"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleRole(role.name)}
                                        className="
                                            h-4 w-4 rounded border-slate-300
                                            text-blue-600 focus:ring-blue-500
                                        "
                                    />

                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-semibold text-slate-700">
                                            {role.display_name_th || role.name}
                                        </div>

                                        <div className="truncate text-xs text-slate-400">
                                            {role.name}
                                        </div>
                                    </div>
                                </label>
                            );
                        })}
                    </div>

                    {errors.roles && (
                        <p className="mt-2 text-xs text-red-500">
                            {errors.roles}
                        </p>
                    )}
                </div>
            </form>
        </AdminFormModal>
    );
}

function InputField({
    label,
    value,
    onChange,
    error,
    type = "text",
    helper = null,
    required = false,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            {helper && (
                <p className="mb-1 text-xs text-slate-400">
                    {helper}
                </p>
            )}

            <input
                type={type}
                value={value || ""}
                onChange={onChange}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            />

            {error && (
                <p className="mt-1 text-xs text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}