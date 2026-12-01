import AdminFormModal from "@/admin/Components/AdminFormModal";

export default function ExecutiveFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    divisions = [],
    positions = [],
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = "executive-form";

    const selectedPosition = positions.find(
        (item) => item.id == data.executive_position_id
    );

    const isDirector = selectedPosition?.level === "director";
    const hasUser = Boolean(editing?.user_id);
    const suggestedUsername = makeSuggestedUsername(data.citizen_id, data.email);

    const setPosition = (positionId) => {
        const position = positions.find((item) => item.id == positionId);

        setData({
            ...data,
            executive_position_id: positionId,
            executive_division_id:
                position?.level === "director"
                    ? ""
                    : data.executive_division_id,
        });
    };

    const toggleCreateUser = (checked) => {
        setData({
            ...data,
            create_user: checked,
            update_user: false,
            delete_user: false,
            user_username: checked
                ? data.user_username || suggestedUsername
                : "",
            user_email: checked ? data.user_email || data.email || "" : "",
            user_password: checked
                ? data.user_password || data.phone || ""
                : "",
        });
    };

    const toggleUpdateUser = (checked) => {
        setData({
            ...data,
            update_user: checked,
            create_user: false,
            delete_user: false,
            user_username: checked
                ? data.user_username ||
                  editing?.user?.username ||
                  suggestedUsername
                : data.user_username || editing?.user?.username || "",
            user_email: checked
                ? data.user_email || editing?.user?.email || data.email || ""
                : editing?.user?.email || data.email || "",
            user_password: "",
        });
    };

    const toggleDeleteUser = (checked) => {
        setData({
            ...data,
            delete_user: checked,
            create_user: false,
            update_user: false,
            user_password: "",
        });
    };

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขผู้บริหาร" : "เพิ่มผู้บริหาร"}
            subtitle="จัดการข้อมูลผู้บริหาร"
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
                            hover:bg-blue-700 disabled:opacity-60 md:py-2
                        "
                    >
                        {processing
                            ? "กำลังบันทึก..."
                            : editing
                              ? "บันทึกการแก้ไข"
                              : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                    <div className={isDirector ? "md:col-span-2" : ""}>
                        <SelectField
                            label="ตำแหน่ง"
                            value={data.executive_position_id}
                            onChange={(e) => setPosition(e.target.value)}
                            error={errors.executive_position_id}
                            required
                        >
                            <option value="">-- เลือกตำแหน่ง --</option>

                            {positions.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name_th}
                                </option>
                            ))}
                        </SelectField>
                    </div>

                    {!isDirector && (
                        <SelectField
                            label="ฝ่าย"
                            value={data.executive_division_id}
                            onChange={(e) =>
                                setData(
                                    "executive_division_id",
                                    e.target.value
                                )
                            }
                            error={errors.executive_division_id}
                            required
                        >
                            <option value="">-- เลือกฝ่าย --</option>

                            {divisions.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name_th}
                                </option>
                            ))}
                        </SelectField>
                    )}

                    {isDirector && (
                        <div className="md:col-span-2">
                            <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                                ตำแหน่งผู้อำนวยการไม่ต้องเลือกฝ่าย
                                ระบบจะถือว่าดูแลทุกฝ่ายโดยอัตโนมัติ
                            </div>
                        </div>
                    )}

                    <Input
                        label="เลขบัตรประชาชน"
                        value={data.citizen_id}
                        onChange={(e) => setData("citizen_id", e.target.value)}
                        error={errors.citizen_id}
                        placeholder="13 หลัก"
                    />

                    <Input
                        label="คำนำหน้า"
                        value={data.prefix}
                        onChange={(e) => setData("prefix", e.target.value)}
                        error={errors.prefix}
                        placeholder="นาย / นาง / นางสาว / ดร."
                    />

                    <Input
                        label="ชื่อ"
                        value={data.first_name}
                        onChange={(e) => setData("first_name", e.target.value)}
                        error={errors.first_name}
                        required
                    />

                    <Input
                        label="นามสกุล"
                        value={data.last_name}
                        onChange={(e) => setData("last_name", e.target.value)}
                        error={errors.last_name}
                        required
                    />

                    <Input
                        label="เบอร์โทร"
                        value={data.phone}
                        onChange={(e) => setData("phone", e.target.value)}
                        error={errors.phone}
                    />

                    <Input
                        label="อีเมล"
                        type="email"
                        value={data.email}
                        onChange={(e) => setData("email", e.target.value)}
                        error={errors.email}
                    />
                </div>

                <AccountSection
                    data={data}
                    setData={setData}
                    errors={errors}
                    editing={editing}
                    hasUser={hasUser}
                    toggleCreateUser={toggleCreateUser}
                    toggleUpdateUser={toggleUpdateUser}
                    toggleDeleteUser={toggleDeleteUser}
                />

                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                        type="checkbox"
                        checked={Boolean(data.is_active)}
                        onChange={(e) =>
                            setData("is_active", e.target.checked)
                        }
                        className="
                            h-4 w-4 rounded border-slate-300
                            text-blue-600 focus:ring-blue-500
                        "
                    />
                    เปิดใช้งาน
                </label>
            </form>
        </AdminFormModal>
    );
}

function AccountSection({
    data,
    setData,
    errors,
    editing,
    hasUser,
    toggleCreateUser,
    toggleUpdateUser,
    toggleDeleteUser,
}) {
    if (hasUser) {
        return (
            <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
                <div className="space-y-1">
                    <div className="text-sm font-bold text-green-700">
                        ผู้บริหารรายนี้มีบัญชีผู้ใช้งานแล้ว
                    </div>

                    <div className="text-sm text-green-700">
                        ชื่อผู้ใช้งาน: {editing?.user?.username || "-"}
                    </div>

                    <div className="text-sm text-green-700">
                        อีเมลเข้าสู่ระบบ: {editing?.user?.email || "-"}
                    </div>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <label className="flex items-start gap-2 text-sm font-semibold text-slate-700">
                        <input
                            type="checkbox"
                            checked={Boolean(data.update_user)}
                            onChange={(e) =>
                                toggleUpdateUser(e.target.checked)
                            }
                            className="
                                mt-0.5 h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />
                        <span>แก้ไขบัญชีผู้ใช้งาน / รีเซ็ตรหัสผ่าน</span>
                    </label>

                    <label className="flex items-start gap-2 text-sm font-semibold text-red-700">
                        <input
                            type="checkbox"
                            checked={Boolean(data.delete_user)}
                            onChange={(e) =>
                                toggleDeleteUser(e.target.checked)
                            }
                            className="
                                mt-0.5 h-4 w-4 rounded border-slate-300
                                text-red-600 focus:ring-red-500
                            "
                        />
                        <span>ลบบัญชีผู้ใช้งาน</span>
                    </label>
                </div>

                {data.update_user && !data.delete_user && (
                    <>
                        <p className="mt-4 text-xs font-medium text-slate-600">
                            กรอกชื่อผู้ใช้งานหรืออีเมลสำหรับเข้าสู่ระบบอย่างน้อย
                            1 อย่าง
                        </p>

                        <div className="mt-3 grid gap-4 md:grid-cols-2">
                            <Input
                                label="ชื่อผู้ใช้งาน"
                                value={data.user_username}
                                onChange={(e) =>
                                    setData("user_username", e.target.value)
                                }
                                error={errors.user_username}
                                placeholder="ค่าเริ่มต้นใช้เลขบัตรประชาชน"
                            />

                            <Input
                                label="อีเมลสำหรับเข้าสู่ระบบ"
                                type="email"
                                value={data.user_email}
                                onChange={(e) =>
                                    setData("user_email", e.target.value)
                                }
                                error={errors.user_email}
                                placeholder="ไม่บังคับ ถ้ามีชื่อผู้ใช้งานแล้ว"
                            />

                            <Input
                                label="รหัสผ่านใหม่"
                                type="password"
                                value={data.user_password}
                                onChange={(e) =>
                                    setData("user_password", e.target.value)
                                }
                                error={errors.user_password}
                                placeholder="เว้นว่างไว้ ถ้าไม่ต้องการเปลี่ยน"
                            />
                        </div>
                    </>
                )}

                {data.delete_user && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        เมื่อบันทึก ระบบจะลบบัญชีผู้ใช้งานของผู้บริหารรายนี้
                        และยังคงข้อมูลผู้บริหารไว้
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <label className="flex items-start gap-2 text-sm font-semibold text-slate-700">
                <input
                    type="checkbox"
                    checked={Boolean(data.create_user)}
                    onChange={(e) => toggleCreateUser(e.target.checked)}
                    className="
                        mt-0.5 h-4 w-4 rounded border-slate-300
                        text-blue-600 focus:ring-blue-500
                    "
                />
                <span>สร้างบัญชีผู้ใช้งานให้ผู้บริหาร</span>
            </label>

            {data.create_user && (
                <>
                    <p className="mt-4 text-xs font-medium text-slate-600">
                        ค่าเริ่มต้น: ชื่อผู้ใช้งานใช้เลขบัตรประชาชน
                        และรหัสผ่านใช้เบอร์โทร
                        สามารถกรอกชื่อผู้ใช้งานหรืออีเมลอย่างใดอย่างหนึ่งได้
                    </p>

                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                        <Input
                            label="ชื่อผู้ใช้งาน"
                            value={data.user_username}
                            onChange={(e) =>
                                setData("user_username", e.target.value)
                            }
                            error={errors.user_username}
                            placeholder="ค่าเริ่มต้นใช้เลขบัตรประชาชน"
                        />

                        <Input
                            label="อีเมลสำหรับเข้าสู่ระบบ"
                            type="email"
                            value={data.user_email}
                            onChange={(e) =>
                                setData("user_email", e.target.value)
                            }
                            error={errors.user_email}
                            placeholder="ไม่บังคับ ถ้ามีชื่อผู้ใช้งานแล้ว"
                        />

                        <Input
                            label="รหัสผ่านเริ่มต้น"
                            type="password"
                            value={data.user_password}
                            onChange={(e) =>
                                setData("user_password", e.target.value)
                            }
                            error={errors.user_password}
                            placeholder="ค่าเริ่มต้นใช้เบอร์โทร"
                            required
                        />
                    </div>
                </>
            )}
        </div>
    );
}

function makeSuggestedUsername(citizenId, email) {
    const citizen = String(citizenId || "").replace(/\D/g, "");

    if (citizen) {
        return citizen;
    }

    if (!email || !String(email).includes("@")) {
        return "";
    }

    return String(email)
        .split("@")[0]
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, "");
}

function Input({
    label,
    value,
    onChange,
    error,
    type = "text",
    placeholder = "",
    required = false,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            <input
                type={type}
                value={value || ""}
                onChange={onChange}
                placeholder={placeholder}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            />

            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}

function SelectField({
    label,
    value,
    onChange,
    error,
    required = false,
    children,
}) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </label>

            <select
                value={value || ""}
                onChange={onChange}
                className="
                    w-full rounded-xl border border-slate-300
                    px-3 py-3 text-sm outline-none
                    focus:border-blue-500 md:py-2
                "
            >
                {children}
            </select>

            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
    );
}