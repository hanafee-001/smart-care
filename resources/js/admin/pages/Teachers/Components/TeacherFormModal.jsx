import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";
import {
    applyTeacherPositionSelection,
    findTeacherPosition,
    teacherRankLabel,
} from "../utils/teacherPositionForm.mjs";

export default function TeacherFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    departments = [],
    teacherPositions = [],
    teacherRanks = [],
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const formId = "teacher-form";
    const hasUser = Boolean(editing?.user_id);
    const suggestedUsername = makeSuggestedUsername(data.citizen_id, data.email);
    const selectedPosition = findTeacherPosition(
        teacherPositions,
        data.teacher_position_id
    );

    const setField = (field, value) => {
        setData(field, value);
    };

    const handlePositionChange = (positionId) => {
        setData(
            applyTeacherPositionSelection(data, teacherPositions, positionId)
        );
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
            title={editing ? "แก้ไขข้อมูลครู" : "เพิ่มข้อมูลครู"}
            subtitle="จัดการข้อมูลครู สังกัดแผนก และบัญชีผู้ใช้งาน"
            onClose={onClose}
            maxWidth="max-w-5xl"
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
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-slate-700">
                            แผนกวิชา
                        </label>

                        <select
                            value={data.department_id || ""}
                            onChange={(e) =>
                                setField("department_id", e.target.value)
                            }
                            className="
                                mt-1 w-full rounded-xl border border-slate-200
                                px-4 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                        >
                            <option value="">-- ไม่ระบุแผนกวิชา --</option>

                            {departments.map((department) => (
                                <option
                                    key={department.id}
                                    value={department.id}
                                >
                                    {department.name_th}
                                    {department.short_name_th
                                        ? ` (${department.short_name_th})`
                                        : ""}
                                </option>
                            ))}
                        </select>

                        {errors.department_id && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.department_id}
                            </p>
                        )}
                    </div>

                    <InputField
                        label="เลขบัตรประจำตัวประชาชน"
                        value={data.citizen_id || ""}
                        error={errors.citizen_id}
                        onChange={(e) =>
                            setField("citizen_id", e.target.value)
                        }
                        placeholder="เลขบัตร 13 หลัก"
                    />

                    <InputField
                        label="คำนำหน้า"
                        value={data.prefix || ""}
                        error={errors.prefix}
                        onChange={(e) => setField("prefix", e.target.value)}
                        placeholder="เช่น นาย / นาง / นางสาว"
                    />

                    <InputField
                        label="ชื่อ"
                        value={data.first_name || ""}
                        error={errors.first_name}
                        onChange={(e) =>
                            setField("first_name", e.target.value)
                        }
                        placeholder="ชื่อ"
                        required
                    />

                    <InputField
                        label="นามสกุล"
                        value={data.last_name || ""}
                        error={errors.last_name}
                        onChange={(e) =>
                            setField("last_name", e.target.value)
                        }
                        placeholder="นามสกุล"
                        required
                    />

                    <div>
                        <label className="text-sm font-medium text-slate-700">
                            ตำแหน่ง <span className="text-red-500">*</span>
                        </label>

                        <select
                            value={data.teacher_position_id || ""}
                            onChange={(e) =>
                                handlePositionChange(e.target.value)
                            }
                            className="
                                mt-1 w-full rounded-xl border border-slate-200
                                px-4 py-3 text-sm outline-none
                                focus:border-blue-500 md:py-2
                            "
                            required
                        >
                            <option value="">-- เลือกตำแหน่ง --</option>

                            {teacherPositions.map((position) => (
                                <option key={position.id} value={position.id}>
                                    {position.name_th}
                                </option>
                            ))}
                        </select>

                        {errors.teacher_position_id && (
                            <p className="mt-1 text-xs text-red-600">
                                {errors.teacher_position_id}
                            </p>
                        )}
                    </div>

                    {selectedPosition?.uses_rank && (
                        <div>
                            <label className="text-sm font-medium text-slate-700">
                                อันดับ <span className="text-red-500">*</span>
                            </label>

                            <select
                                value={data.teacher_rank_id || ""}
                                onChange={(e) =>
                                    setField("teacher_rank_id", e.target.value)
                                }
                                className="
                                    mt-1 w-full rounded-xl border border-slate-200
                                    px-4 py-3 text-sm outline-none
                                    focus:border-blue-500 md:py-2
                                "
                                required
                            >
                                <option value="">-- เลือกอันดับ --</option>

                                {teacherRanks.map((rank) => (
                                    <option key={rank.id} value={rank.id}>
                                        {teacherRankLabel(rank)}
                                    </option>
                                ))}
                            </select>

                            {errors.teacher_rank_id && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.teacher_rank_id}
                                </p>
                            )}
                        </div>
                    )}

                    <InputField
                        label="เบอร์โทร"
                        value={data.phone || ""}
                        error={errors.phone}
                        onChange={(e) => setField("phone", e.target.value)}
                        placeholder="เบอร์โทร"
                    />

                    <InputField
                        label="อีเมล"
                        value={data.email || ""}
                        error={errors.email}
                        onChange={(e) => setField("email", e.target.value)}
                        placeholder="email@example.com"
                    />

                    <label className="flex items-center gap-2 pt-2 md:pt-6">
                        <input
                            type="checkbox"
                            checked={Boolean(data.is_active)}
                            onChange={(e) =>
                                setField("is_active", e.target.checked)
                            }
                            className="
                                h-4 w-4 rounded border-slate-300
                                text-blue-600 focus:ring-blue-500
                            "
                        />
                        <span className="text-sm font-medium text-slate-700">
                            เปิดใช้งาน
                        </span>
                    </label>
                </div>

                <UserAccountBox
                    hasUser={hasUser}
                    editing={editing}
                    data={data}
                    setData={setData}
                    errors={errors}
                    toggleCreateUser={toggleCreateUser}
                    toggleUpdateUser={toggleUpdateUser}
                    toggleDeleteUser={toggleDeleteUser}
                />
            </form>
        </AdminFormModal>
    );
}

function UserAccountBox({
    hasUser,
    editing,
    data,
    setData,
    errors,
    toggleCreateUser,
    toggleUpdateUser,
    toggleDeleteUser,
}) {
    if (hasUser) {
        return (
            <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
                <div className="space-y-1">
                    <div className="text-sm font-bold text-green-700">
                        ครูรายนี้มีบัญชีผู้ใช้งานแล้ว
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
                            กรอกชื่อผู้ใช้งานหรืออีเมลสำหรับเข้าสู่ระบบอย่างน้อย 1 อย่าง
                        </p>

                        <div className="mt-3 grid gap-4 md:grid-cols-2">
                            <InputField
                                label="ชื่อผู้ใช้งาน"
                                value={data.user_username || ""}
                                onChange={(e) =>
                                    setData("user_username", e.target.value)
                                }
                                error={errors.user_username}
                                placeholder="ค่าเริ่มต้นใช้เลขบัตรประชาชน"
                            />

                            <InputField
                                label="อีเมลสำหรับเข้าสู่ระบบ"
                                type="email"
                                value={data.user_email || ""}
                                onChange={(e) =>
                                    setData("user_email", e.target.value)
                                }
                                error={errors.user_email}
                                placeholder="ไม่บังคับ ถ้ามีชื่อผู้ใช้งานแล้ว"
                            />

                            <InputField
                                label="รหัสผ่านใหม่"
                                type="password"
                                value={data.user_password || ""}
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
                        เมื่อบันทึก ระบบจะลบบัญชีผู้ใช้งานของครูรายนี้
                        และยังคงข้อมูลครูไว้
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
                <span>สร้างบัญชีผู้ใช้งานให้ครู</span>
            </label>

            {data.create_user && (
                <>
                    <p className="mt-4 text-xs font-medium text-slate-600">
                        ค่าเริ่มต้น: ชื่อผู้ใช้งานใช้เลขบัตรประชาชน
                        และรหัสผ่านใช้เบอร์โทร
                        สามารถกรอกชื่อผู้ใช้งานหรืออีเมลอย่างใดอย่างหนึ่งได้
                    </p>

                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                        <InputField
                            label="ชื่อผู้ใช้งาน"
                            value={data.user_username || ""}
                            onChange={(e) =>
                                setData("user_username", e.target.value)
                            }
                            error={errors.user_username}
                            placeholder="ค่าเริ่มต้นใช้เลขบัตรประชาชน"
                        />

                        <InputField
                            label="อีเมลสำหรับเข้าสู่ระบบ"
                            type="email"
                            value={data.user_email || ""}
                            onChange={(e) =>
                                setData("user_email", e.target.value)
                            }
                            error={errors.user_email}
                            placeholder="ไม่บังคับ ถ้ามีชื่อผู้ใช้งานแล้ว"
                        />

                        <InputField
                            label="รหัสผ่านเริ่มต้น"
                            type="password"
                            value={data.user_password || ""}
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
