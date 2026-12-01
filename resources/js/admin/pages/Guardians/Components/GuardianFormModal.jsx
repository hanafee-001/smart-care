import AdminFormModal from "@/admin/Components/AdminFormModal";
import InputField from "./InputField";
import SelectField from "./SelectField";
import StudentSelector from "./StudentSelector";
import {
    UserRound,
    PhoneCall,
    KeyRound,
} from "lucide-react";

export default function GuardianFormModal({
    isOpen,
    editing,
    data,
    setData,
    errors,
    processing,
    students = [],
    namePrefixes = [],
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    const hasUser = !!editing?.user;

    const selectedPrefix = namePrefixes.find(
        (item) => String(item.id) === String(data.name_prefix_id)
    );

    const showCustomPrefix = selectedPrefix?.name_th === "อื่น ๆ";

    function toggleCreateUser(checked) {
        setData({
            ...data,
            create_user: checked,
            update_user: false,
            delete_user: false,
            user_username: checked
                ? data.user_username || data.phone || data.citizen_id || ""
                : data.user_username,
            user_email: checked
                ? data.user_email || data.email || ""
                : data.user_email,
            user_password: checked
                ? data.user_password || data.phone || ""
                : data.user_password,
        });
    }

    function toggleUpdateUser(checked) {
        setData({
            ...data,
            update_user: checked,
            create_user: false,
            delete_user: false,
        });
    }

    function toggleDeleteUser(checked) {
        setData({
            ...data,
            delete_user: checked,
            create_user: false,
            update_user: checked ? false : data.update_user,
            user_password: checked ? "" : data.user_password,
        });
    }

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขผู้ปกครอง" : "เพิ่มผู้ปกครอง"}
            subtitle="จัดการข้อมูลผู้ปกครอง เชื่อมโยงนักเรียน และบัญชีเข้าใช้งาน"
            onClose={onClose}
            maxWidth="max-w-6xl"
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
                        form="guardian-form"
                        disabled={processing}
                        className="
                            rounded-xl bg-blue-600 px-4 py-3
                            text-sm font-semibold text-white
                            hover:bg-blue-700 disabled:opacity-60 md:py-2
                        "
                    >
                        {processing ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                    </button>
                </div>
            }
        >
            <form id="guardian-form" className="space-y-6" onSubmit={onSubmit}>
                <section className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-violet-50 to-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white">
                            <UserRound size={20} />
                        </div>

                        <div>
                            <h3 className="text-base font-bold text-slate-800">
                                ข้อมูลส่วนตัว
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                ข้อมูลพื้นฐานของผู้ปกครอง
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <InputField
                            label="เลขบัตรประชาชน"
                            value={data.citizen_id}
                            onChange={(e) =>
                                setData("citizen_id", e.target.value)
                            }
                            error={errors.citizen_id}
                            placeholder="กรอกเลขบัตรประชาชน 13 หลัก"
                        />

                        <div className="grid gap-4 md:grid-cols-2">
                            <SelectField
                                label="คำนำหน้า"
                                value={data.name_prefix_id}
                                onChange={(e) =>
                                    setData("name_prefix_id", e.target.value)
                                }
                                error={errors.name_prefix_id}
                            >
                                <option value="">-- เลือกคำนำหน้า --</option>

                                {namePrefixes.map((prefix) => (
                                    <option key={prefix.id} value={prefix.id}>
                                        {prefix.short_name_th || prefix.name_th}
                                    </option>
                                ))}
                            </SelectField>

                            {showCustomPrefix && (
                                <InputField
                                    label="ระบุคำนำหน้า"
                                    value={data.custom_prefix}
                                    onChange={(e) =>
                                        setData(
                                            "custom_prefix",
                                            e.target.value
                                        )
                                    }
                                    error={errors.custom_prefix}
                                    placeholder="เช่น ว่าที่ ร.ต., ดร."
                                />
                            )}
                        </div>

                        <InputField
                            label="ชื่อ"
                            value={data.first_name}
                            onChange={(e) =>
                                setData("first_name", e.target.value)
                            }
                            error={errors.first_name}
                            required
                        />

                        <InputField
                            label="นามสกุล"
                            value={data.last_name}
                            onChange={(e) =>
                                setData("last_name", e.target.value)
                            }
                            error={errors.last_name}
                            required
                        />

                        <InputField
                            label="อาชีพ"
                            value={data.occupation}
                            onChange={(e) =>
                                setData("occupation", e.target.value)
                            }
                            error={errors.occupation}
                        />

                        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <input
                                id="is_active"
                                type="checkbox"
                                checked={!!data.is_active}
                                onChange={(e) =>
                                    setData("is_active", e.target.checked)
                                }
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />

                            <label
                                htmlFor="is_active"
                                className="text-sm font-medium text-slate-700"
                            >
                                เปิดใช้งานข้อมูลผู้ปกครอง
                            </label>
                        </div>
                    </div>
                </section>

                <section className="rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 via-sky-50 to-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white">
                            <PhoneCall size={20} />
                        </div>

                        <div>
                            <h3 className="text-base font-bold text-slate-800">
                                ข้อมูลติดต่อ
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                ช่องทางติดต่อและที่อยู่ของผู้ปกครอง
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <InputField
                            label="เบอร์โทร"
                            value={data.phone}
                            onChange={(e) => setData("phone", e.target.value)}
                            error={errors.phone}
                        />

                        <InputField
                            label="อีเมล"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData("email", e.target.value)}
                            error={errors.email}
                        />

                        <InputField
                            label="Line ID"
                            value={data.line_id}
                            onChange={(e) => setData("line_id", e.target.value)}
                            error={errors.line_id}
                        />

                        <div className="md:col-span-2">
                            <InputField
                                label="ที่อยู่"
                                value={data.address}
                                onChange={(e) =>
                                    setData("address", e.target.value)
                                }
                                error={errors.address}
                                textarea
                            />
                        </div>
                    </div>
                </section>

                <StudentSelector
                    students={students}
                    value={data.students || []}
                    onChange={(items) => setData("students", items)}
                    errors={errors}
                />

                <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-yellow-100 to-orange-100 text-amber-600 shadow-sm ring-1 ring-amber-200">
                                <KeyRound size={20} />
                            </div>

                            <div>
                                <h3 className="text-base font-bold text-slate-800">
                                    บัญชีเข้าใช้งานระบบ
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    สำหรับเข้าใช้งานระบบในบทบาทผู้ปกครอง
                                </p>
                            </div>
                        </div>

                        {hasUser ? (
                            <span className="w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                มีบัญชีแล้ว
                            </span>
                        ) : (
                            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                                ยังไม่มีบัญชี
                            </span>
                        )}
                    </div>

                    <div className="mt-4 space-y-4">
                        {!hasUser && (
                            <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-3 ring-1 ring-slate-200">
                                <input
                                    type="checkbox"
                                    checked={!!data.create_user}
                                    onChange={(e) =>
                                        toggleCreateUser(e.target.checked)
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />

                                <span className="text-sm font-medium text-slate-700">
                                    สร้างบัญชีเข้าใช้งานให้ผู้ปกครอง
                                </span>
                            </label>
                        )}

                        {hasUser && (
                            <div className="grid gap-3 md:grid-cols-2">
                                <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-3 ring-1 ring-slate-200">
                                    <input
                                        type="checkbox"
                                        checked={!!data.update_user}
                                        disabled={!!data.delete_user}
                                        onChange={(e) =>
                                            toggleUpdateUser(e.target.checked)
                                        }
                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-40"
                                    />

                                    <span className="text-sm font-medium text-slate-700">
                                        แก้ไขบัญชีผู้ใช้งาน
                                    </span>
                                </label>

                                <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-3 ring-1 ring-red-100">
                                    <input
                                        type="checkbox"
                                        checked={!!data.delete_user}
                                        onChange={(e) =>
                                            toggleDeleteUser(e.target.checked)
                                        }
                                        className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                                    />

                                    <span className="text-sm font-medium text-red-600">
                                        ลบบัญชีผู้ใช้งาน
                                    </span>
                                </label>
                            </div>
                        )}

                        {(data.create_user || data.update_user) &&
                            !data.delete_user && (
                                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                    <div className="mb-4">
                                        <h4 className="text-sm font-bold text-slate-700">
                                            ข้อมูลบัญชีผู้ใช้งาน
                                        </h4>
                                        <p className="mt-1 text-xs text-slate-500">
                                            ต้องกรอก Username หรือ Email อย่างน้อย 1 อย่าง
                                        </p>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <InputField
                                            label="Username"
                                            value={data.user_username}
                                            onChange={(e) =>
                                                setData(
                                                    "user_username",
                                                    e.target.value
                                                )
                                            }
                                            error={errors.user_username}
                                            placeholder="เช่น เบอร์โทร หรือเลขบัตรประชาชน"
                                        />

                                        <InputField
                                            type="email"
                                            label="Email สำหรับเข้าสู่ระบบ"
                                            value={data.user_email}
                                            onChange={(e) =>
                                                setData(
                                                    "user_email",
                                                    e.target.value
                                                )
                                            }
                                            error={errors.user_email}
                                            placeholder="example@email.com"
                                        />

                                        <div className="md:col-span-2">
                                            <InputField
                                                type="password"
                                                label={
                                                    hasUser
                                                        ? "Password ใหม่ (เว้นว่างถ้าไม่เปลี่ยน)"
                                                        : "Password"
                                                }
                                                value={data.user_password}
                                                onChange={(e) =>
                                                    setData("user_password", e.target.value)
                                                }
                                                error={errors.user_password}
                                                placeholder={
                                                    hasUser
                                                        ? "เว้นว่างถ้าไม่ต้องการเปลี่ยนรหัสผ่าน"
                                                        : "ค่าเริ่มต้นใช้เบอร์โทรศัพท์"
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                        {data.delete_user && (
                            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                เมื่อบันทึก ระบบจะลบบัญชีเข้าใช้งานของผู้ปกครองคนนี้
                                แต่ข้อมูลผู้ปกครองและความสัมพันธ์กับนักเรียนยังคงอยู่
                            </div>
                        )}
                    </div>
                </section>
            </form>
        </AdminFormModal>
    );
}