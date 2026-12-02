import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
    Bell,
    BellOff,
    Check,
    Link as LinkIcon,
    Plus,
    Save,
    Search,
    Star,
    Trash2,
    Users,
    X as CloseIcon,
} from "lucide-react";

const ROUTES = {
    index: "teacher.students.guardians.index",
    search: "teacher.students.guardians.search",
    store: "teacher.students.guardians.store",
    attach: "teacher.students.guardians.attach",
    updateRelation: "teacher.students.guardians.relation.update",
    detach: "teacher.students.guardians.detach",
    accountStore: "teacher.students.guardians.account.store",
};

const RELATIONSHIPS = [
    "บิดา",
    "มารดา",
    "ปู่",
    "ย่า",
    "ตา",
    "ยาย",
    "ลุง",
    "ป้า",
    "น้า",
    "อา",
    "ญาติ",
    "ผู้ดูแล",
    "อื่น ๆ",
];

function emptyRelationForm() {
    return {
        relationship: "",
        is_primary: false,
        can_receive_notification: true,
    };
}

function emptyAccountForm() {
    return {
        create_user: false,
        user_username: "",
        user_email: "",
        user_password: "",
        user_password_confirmation: "",
    };
}

function emptyGuardianForm() {
    return {
        name_prefix_id: "",
        custom_prefix: "",
        citizen_id: "",
        first_name: "",
        last_name: "",
        phone: "",
        email: "",
        line_id: "",
        occupation: "",
        address: "",
        ...emptyRelationForm(),
        ...emptyAccountForm(),
    };
}

export default function StudentGuardianModal({
    isOpen,
    student,
    canManageAccounts = false,
    onClose,
}) {
    const [guardians, setGuardians] = useState([]);
    const [namePrefixes, setNamePrefixes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [selectedGuardian, setSelectedGuardian] = useState(null);
    const [attachForm, setAttachForm] = useState(emptyRelationForm());

    const [showAddForm, setShowAddForm] = useState(false);
    const [newGuardian, setNewGuardian] = useState(emptyGuardianForm());
    const [confirmDetachGuardian, setConfirmDetachGuardian] = useState(null);

    const selectedPrefix = useMemo(() => {
        return namePrefixes.find(
            (prefix) => String(prefix.id) === String(newGuardian.name_prefix_id)
        );
    }, [namePrefixes, newGuardian.name_prefix_id]);

    useEffect(() => {
        if (!isOpen || !student?.id) return;

        resetModalState();
        fetchGuardians();
    }, [isOpen, student?.id]);

    if (!isOpen || !student) {
        return null;
    }

    async function fetchGuardians() {
        setLoading(true);
        setError("");

        try {
            const response = await axios.get(route(ROUTES.index, student.id));

            setGuardians(response.data.guardians || []);
            setNamePrefixes(response.data.name_prefixes || []);
        } catch (error) {
            console.error("fetchGuardians error:", error);
            setError(getErrorMessage(error, "ไม่สามารถโหลดข้อมูลผู้ปกครองได้"));
        } finally {
            setLoading(false);
        }
    }

    function resetModalState() {
        setGuardians([]);
        setNamePrefixes([]);
        setLoading(false);
        setSaving(false);
        setError("");
        setSuccess("");
        setSearch("");
        setSearching(false);
        setSearchResults([]);
        setSelectedGuardian(null);
        setAttachForm(emptyRelationForm());
        setShowAddForm(false);
        setNewGuardian(emptyGuardianForm());
        setConfirmDetachGuardian(null);
    }

    async function handleSearch(event) {
        event.preventDefault();

        const keyword = search.trim();

        if (keyword.length < 2) {
            setError("กรุณากรอกคำค้นหาอย่างน้อย 2 ตัวอักษร");
            return;
        }

        setSearching(true);
        setError("");
        setSuccess("");
        setSelectedGuardian(null);

        try {
            const response = await axios.get(route(ROUTES.search), {
                params: { q: keyword },
            });

            setSearchResults(response.data.guardians || []);
        } catch (error) {
            console.error("search guardians error:", error);
            setError(getErrorMessage(error, "ค้นหาผู้ปกครองไม่สำเร็จ"));
        } finally {
            setSearching(false);
        }
    }

    async function attachGuardian() {
        if (!selectedGuardian?.id) {
            setError("กรุณาเลือกผู้ปกครองก่อนบันทึก");
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            await axios.post(route(ROUTES.attach, student.id), {
                guardian_id: selectedGuardian.id,
                ...attachForm,
            });

            setSuccess("ผูกข้อมูลผู้ปกครองเรียบร้อยแล้ว");
            setSelectedGuardian(null);
            setAttachForm(emptyRelationForm());
            setSearchResults([]);
            setSearch("");
            await fetchGuardians();
        } catch (error) {
            console.error("attach guardian error:", error);
            setError(getErrorMessage(error, "ผูกข้อมูลผู้ปกครองไม่สำเร็จ"));
        } finally {
            setSaving(false);
        }
    }

    async function createGuardian(event) {
        event.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const payload = {
                ...newGuardian,
                create_user: canManageAccounts && newGuardian.create_user,
            };

            if (!payload.create_user) {
                payload.user_username = "";
                payload.user_email = "";
                payload.user_password = "";
                payload.user_password_confirmation = "";
            }

            await axios.post(route(ROUTES.store, student.id), payload);

            setSuccess("เพิ่มข้อมูลผู้ปกครองเรียบร้อยแล้ว");
            setNewGuardian(emptyGuardianForm());
            setShowAddForm(false);
            await fetchGuardians();
        } catch (error) {
            console.error("create guardian error:", error);
            setError(getErrorMessage(error, "เพิ่มข้อมูลผู้ปกครองไม่สำเร็จ"));
        } finally {
            setSaving(false);
        }
    }

    async function createGuardianAccount(guardian, payload) {
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            await axios.post(
                route(ROUTES.accountStore, [student.id, guardian.id]),
                payload
            );

            setSuccess("สร้างบัญชีเข้าใช้งานให้ผู้ปกครองเรียบร้อยแล้ว");
            await fetchGuardians();
        } catch (error) {
            console.error("create guardian account error:", error);
            setError(getErrorMessage(error, "สร้างบัญชีผู้ปกครองไม่สำเร็จ"));
        } finally {
            setSaving(false);
        }
    }

    async function updateRelation(guardian, payload) {
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            await axios.patch(
                route(ROUTES.updateRelation, [student.id, guardian.id]),
                payload
            );

            setSuccess("อัปเดตข้อมูลผู้ปกครองเรียบร้อยแล้ว");
            await fetchGuardians();
        } catch (error) {
            console.error("update guardian relation error:", error);
            setError(getErrorMessage(error, "อัปเดตข้อมูลไม่สำเร็จ"));
        } finally {
            setSaving(false);
        }
    }

    async function detachGuardian(guardian) {
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            await axios.delete(route(ROUTES.detach, [student.id, guardian.id]));

            setSuccess("นำผู้ปกครองออกจากผู้เรียนคนนี้เรียบร้อยแล้ว");
            setConfirmDetachGuardian(null);
            await fetchGuardians();
        } catch (error) {
            console.error("detach guardian error:", error);
            setError(getErrorMessage(error, "นำผู้ปกครองออกไม่สำเร็จ"));
        } finally {
            setSaving(false);
        }
    }

    function updateNewGuardian(field, value) {
        setNewGuardian((current) => ({
            ...current,
            [field]: value,
        }));
    }

    return createPortal(
        <div
            className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/40 px-4 py-4"
            onClick={onClose}
        >
            <div
                className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="shrink-0 border-b border-violet-100 px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-violet-500">
                                <Users size={16} /> Guardians
                            </div>

                            <h2 className="mt-1 truncate text-xl font-black text-slate-800">
                                ผู้ปกครองของ {student.full_name || "ผู้เรียน"}
                            </h2>

                            <p className="mt-1 text-sm font-medium text-slate-500">
                                รหัสนักศึกษา {student.student_code || "-"}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-2xl p-2 text-slate-500 hover:bg-slate-100"
                            title="ปิด"
                        >
                            <CloseIcon size={22} />
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/80 p-5">
                    {error && (
                        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-4 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                            {success}
                        </div>
                    )}

                    <section className="rounded-[1.5rem] border border-violet-100 bg-white p-4 shadow-sm">
                        <div className="mb-3 flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-base font-black text-slate-800">
                                    ผู้ปกครองที่ผูกกับผู้เรียนแล้ว
                                </h3>
                                <p className="mt-1 text-xs font-medium text-slate-500">
                                    แก้ความสัมพันธ์ ผู้ปกครองหลัก สิทธิ์รับแจ้งเตือน และบัญชีผู้ปกครอง
                                </p>
                            </div>

                            {loading && (
                                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-600">
                                    กำลังโหลด...
                                </span>
                            )}
                        </div>

                        {guardians.length === 0 && !loading ? (
                            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm font-bold text-slate-400">
                                ยังไม่มีข้อมูลผู้ปกครองที่ผูกกับผู้เรียนคนนี้
                            </div>
                        ) : (
                            <div className="grid gap-3">
                                {guardians.map((guardian) => (
                                    <LinkedGuardianCard
                                        key={guardian.id}
                                        guardian={guardian}
                                        saving={saving}
                                        canManageAccounts={canManageAccounts}
                                        onUpdate={updateRelation}
                                        onCreateAccount={createGuardianAccount}
                                        onDetach={setConfirmDetachGuardian}
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    {confirmDetachGuardian && (
                        <ConfirmDetachBox
                            guardian={confirmDetachGuardian}
                            saving={saving}
                            onCancel={() => setConfirmDetachGuardian(null)}
                            onConfirm={() => detachGuardian(confirmDetachGuardian)}
                        />
                    )}

                    <section className="mt-4 grid gap-4 lg:grid-cols-2">
                        <div className="rounded-[1.5rem] border border-violet-100 bg-white p-4 shadow-sm">
                            <div className="mb-3">
                                <h3 className="text-base font-black text-slate-800">
                                    ค้นหาผู้ปกครองเดิมในระบบ
                                </h3>
                                <p className="mt-1 text-xs font-medium text-slate-500">
                                    ค้นหาด้วยเลขบัตร ชื่อ นามสกุล เบอร์โทร หรืออีเมล
                                </p>
                            </div>

                            <form onSubmit={handleSearch} className="flex gap-2">
                                <div className="relative min-w-0 flex-1">
                                    <Search
                                        size={17}
                                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                        className={fieldClassName + " pl-9"}
                                        placeholder="ค้นหาผู้ปกครอง..."
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={searching}
                                    className="rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-900/10 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {searching ? "ค้นหา..." : "ค้นหา"}
                                </button>
                            </form>

                            <div className="mt-3 space-y-2">
                                {searchResults.length === 0 ? (
                                    <div className="rounded-2xl bg-slate-50 px-4 py-4 text-center text-xs font-bold text-slate-400">
                                        {search.trim()
                                            ? "ยังไม่มีผลการค้นหา หรือยังไม่ได้กดค้นหา"
                                            : "กรอกคำค้นหาแล้วกดค้นหา"}
                                    </div>
                                ) : (
                                    searchResults.map((guardian) => (
                                        <button
                                            key={guardian.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedGuardian(guardian);
                                                setAttachForm(emptyRelationForm());
                                            }}
                                            className={[
                                                "w-full rounded-2xl border px-4 py-3 text-left transition",
                                                selectedGuardian?.id === guardian.id
                                                    ? "border-indigo-300 bg-indigo-50 ring-2 ring-indigo-100"
                                                    : "border-slate-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/60",
                                            ].join(" ")}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="truncate font-black text-slate-800">
                                                        {guardian.full_name}
                                                    </div>
                                                    <div className="mt-0.5 text-xs font-semibold text-slate-400">
                                                        บัตร: {guardian.citizen_id_masked || "-"} · โทร: {guardian.phone || "-"}
                                                    </div>
                                                    <AccountBadge guardian={guardian} />
                                                </div>

                                                {selectedGuardian?.id === guardian.id && (
                                                    <Check className="shrink-0 text-indigo-600" size={20} />
                                                )}
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>

                            {selectedGuardian && (
                                <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3">
                                    <div className="mb-3 flex items-center gap-2 text-sm font-black text-indigo-700">
                                        <LinkIcon size={17} /> ผูก {selectedGuardian.full_name} กับผู้เรียนคนนี้
                                    </div>

                                    <RelationFields
                                        value={attachForm}
                                        onChange={(field, value) =>
                                            setAttachForm((current) => ({
                                                ...current,
                                                [field]: value,
                                            }))
                                        }
                                    />

                                    <button
                                        type="button"
                                        onClick={attachGuardian}
                                        disabled={saving}
                                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                    >
                                        <LinkIcon size={16} />
                                        ผูกผู้ปกครองนี้
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="rounded-[1.5rem] border border-emerald-100 bg-white p-4 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h3 className="text-base font-black text-slate-800">
                                        เพิ่มผู้ปกครองใหม่
                                    </h3>
                                    <p className="mt-1 text-xs font-medium text-slate-500">
                                        ใช้เมื่อค้นหาแล้วไม่พบข้อมูลเดิมในระบบ
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowAddForm((current) => !current)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-2xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                                >
                                    <Plus size={15} />
                                    {showAddForm ? "ซ่อน" : "เพิ่มใหม่"}
                                </button>
                            </div>

                            {showAddForm && (
                                <form onSubmit={createGuardian} className="mt-4 space-y-3">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Field label="คำนำหน้า">
                                            <select
                                                value={newGuardian.name_prefix_id}
                                                onChange={(event) =>
                                                    updateNewGuardian("name_prefix_id", event.target.value)
                                                }
                                                className={fieldClassName}
                                            >
                                                <option value="">-- เลือกคำนำหน้า --</option>
                                                {namePrefixes.map((prefix) => (
                                                    <option key={prefix.id} value={prefix.id}>
                                                        {prefix.short_name_th || prefix.name_th}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>

                                        {(selectedPrefix?.name_th === "อื่น ๆ" ||
                                            selectedPrefix?.name_th === "อื่นๆ") && (
                                            <Field label="ระบุคำนำหน้า">
                                                <input
                                                    value={newGuardian.custom_prefix}
                                                    onChange={(event) =>
                                                        updateNewGuardian("custom_prefix", event.target.value)
                                                    }
                                                    className={fieldClassName}
                                                />
                                            </Field>
                                        )}

                                        <InputField
                                            label="เลขบัตรประชาชน"
                                            value={newGuardian.citizen_id}
                                            maxLength={13}
                                            inputMode="numeric"
                                            onChange={(value) => updateNewGuardian("citizen_id", value)}
                                        />

                                        <InputField
                                            label="ชื่อ"
                                            required
                                            value={newGuardian.first_name}
                                            onChange={(value) => updateNewGuardian("first_name", value)}
                                        />

                                        <InputField
                                            label="นามสกุล"
                                            required
                                            value={newGuardian.last_name}
                                            onChange={(value) => updateNewGuardian("last_name", value)}
                                        />

                                        <InputField
                                            label="เบอร์โทร"
                                            value={newGuardian.phone}
                                            onChange={(value) => updateNewGuardian("phone", value)}
                                        />

                                        <InputField
                                            label="อีเมล"
                                            type="email"
                                            value={newGuardian.email}
                                            onChange={(value) => updateNewGuardian("email", value)}
                                        />

                                        <InputField
                                            label="LINE ID"
                                            value={newGuardian.line_id}
                                            onChange={(value) => updateNewGuardian("line_id", value)}
                                        />

                                        <InputField
                                            label="อาชีพ"
                                            value={newGuardian.occupation}
                                            onChange={(value) => updateNewGuardian("occupation", value)}
                                            className="sm:col-span-2"
                                        />
                                    </div>

                                    <Field label="ที่อยู่">
                                        <textarea
                                            value={newGuardian.address}
                                            onChange={(event) =>
                                                updateNewGuardian("address", event.target.value)
                                            }
                                            className={`${fieldClassName} min-h-20`}
                                        />
                                    </Field>

                                    <RelationFields
                                        value={newGuardian}
                                        onChange={updateNewGuardian}
                                    />

                                    {canManageAccounts && (
                                        <NewGuardianAccountFields
                                            value={newGuardian}
                                            onChange={updateNewGuardian}
                                        />
                                    )}

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <Plus size={16} />
                                        เพิ่มผู้ปกครองและผูกกับผู้เรียน
                                    </button>
                                </form>
                            )}
                        </div>
                    </section>
                </div>

                <div className="shrink-0 border-t border-violet-100 bg-white px-5 py-4">
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-2xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
                        >
                            ปิด
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}

function ConfirmDetachBox({ guardian, saving, onCancel, onConfirm }) {
    return (
        <div className="mt-4 rounded-[1.5rem] border border-red-100 bg-red-50 p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-sm font-black text-red-700">
                        ยืนยันการนำผู้ปกครองออก
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-red-600/80">
                        ต้องการนำ “{guardian.full_name}” ออกจากผู้เรียนคนนี้หรือไม่?
                        ระบบจะไม่ลบข้อมูลผู้ปกครองออกจากฐานข้อมูล
                    </p>
                </div>

                <div className="flex shrink-0 justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={saving}
                        className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
                    >
                        ยกเลิก
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={saving}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
                    >
                        นำออก
                    </button>
                </div>
            </div>
        </div>
    );
}

function LinkedGuardianCard({
    guardian,
    saving,
    canManageAccounts,
    onUpdate,
    onCreateAccount,
    onDetach,
}) {
    const [form, setForm] = useState({
        relationship: guardian.pivot?.relationship || "",
        is_primary: !!guardian.pivot?.is_primary,
        can_receive_notification: !!guardian.pivot?.can_receive_notification,
    });
    const [showAccountForm, setShowAccountForm] = useState(false);

    useEffect(() => {
        setForm({
            relationship: guardian.pivot?.relationship || "",
            is_primary: !!guardian.pivot?.is_primary,
            can_receive_notification: !!guardian.pivot?.can_receive_notification,
        });
        setShowAccountForm(false);
    }, [guardian]);

    return (
        <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-black text-slate-800">
                            {guardian.full_name}
                        </h4>

                        {guardian.pivot?.is_primary && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-[11px] font-black text-yellow-700">
                                <Star size={12} /> ผู้ปกครองหลัก
                            </span>
                        )}

                        {guardian.pivot?.can_receive_notification ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-700">
                                <Bell size={12} /> รับแจ้งเตือน
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-black text-slate-500">
                                <BellOff size={12} /> ไม่รับแจ้งเตือน
                            </span>
                        )}
                    </div>

                    <div className="mt-2 grid gap-1 text-xs font-semibold text-slate-500 sm:grid-cols-2">
                        <div>ความสัมพันธ์: {guardian.pivot?.relationship || "-"}</div>
                        <div>โทร: {guardian.phone || "-"}</div>
                        <div>เลขบัตร: {guardian.citizen_id_masked || "-"}</div>
                        <div>LINE: {guardian.line_id || "-"}</div>
                    </div>

                    <AccountBadge guardian={guardian} />

                    {canManageAccounts && !guardian.has_user && (
                        <button
                            type="button"
                            onClick={() => setShowAccountForm((current) => !current)}
                            className="mt-3 rounded-xl bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100"
                        >
                            {showAccountForm ? "ซ่อนฟอร์มสร้างบัญชี" : "สร้างบัญชีเข้าใช้งาน"}
                        </button>
                    )}
                </div>

                <div className="w-full space-y-2 rounded-2xl bg-violet-50/60 p-3 lg:w-[360px]">
                    <RelationFields
                        value={form}
                        onChange={(field, value) =>
                            setForm((current) => ({
                                ...current,
                                [field]: value,
                            }))
                        }
                        compact
                    />

                    <div className="flex flex-wrap justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => onUpdate(guardian, form)}
                            disabled={saving}
                            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Save size={14} /> บันทึก
                        </button>

                        <button
                            type="button"
                            onClick={() => onDetach(guardian)}
                            disabled={saving}
                            className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Trash2 size={14} /> นำออก
                        </button>
                    </div>
                </div>
            </div>

            {showAccountForm && canManageAccounts && !guardian.has_user && (
                <div className="mt-3 rounded-2xl border border-violet-100 bg-violet-50/70 p-3">
                    <AccountCreateForm
                        guardian={guardian}
                        saving={saving}
                        onSubmit={(payload) => onCreateAccount(guardian, payload)}
                    />
                </div>
            )}
        </div>
    );
}

function RelationFields({ value, onChange, compact = false }) {
    return (
        <div className={compact ? "space-y-2" : "grid gap-3 sm:grid-cols-2"}>
            <Field label="ความสัมพันธ์">
                <select
                    value={value.relationship || ""}
                    onChange={(event) => onChange("relationship", event.target.value)}
                    className={fieldClassName}
                >
                    <option value="">-- เลือกความสัมพันธ์ --</option>
                    {RELATIONSHIPS.map((relationship) => (
                        <option key={relationship} value={relationship}>
                            {relationship}
                        </option>
                    ))}
                </select>
            </Field>

            <div className="flex flex-col justify-end gap-2 rounded-2xl bg-slate-50 px-3 py-2">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-600">
                    <input
                        type="checkbox"
                        checked={!!value.is_primary}
                        onChange={(event) => onChange("is_primary", event.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    ผู้ปกครองหลัก
                </label>

                <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-600">
                    <input
                        type="checkbox"
                        checked={!!value.can_receive_notification}
                        onChange={(event) =>
                            onChange("can_receive_notification", event.target.checked)
                        }
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    รับการแจ้งเตือน
                </label>
            </div>
        </div>
    );
}

function NewGuardianAccountFields({ value, onChange }) {
    return (
        <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-3">
            <label className="inline-flex items-center gap-2 text-sm font-black text-slate-700">
                <input
                    type="checkbox"
                    checked={!!value.create_user}
                    onChange={(event) => {
                        const checked = event.target.checked;
                        onChange("create_user", checked);

                        if (checked && !value.user_email && value.email) {
                            onChange("user_email", value.email);
                        }
                    }}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                สร้างบัญชีเข้าใช้งานให้ผู้ปกครอง
            </label>

            {value.create_user && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <InputField
                        label="ชื่อผู้ใช้งาน"
                        value={value.user_username}
                        placeholder="เช่น parent6931900001"
                        onChange={(nextValue) => onChange("user_username", nextValue)}
                    />

                    <InputField
                        label="อีเมลเข้าสู่ระบบ"
                        type="email"
                        value={value.user_email}
                        onChange={(nextValue) => onChange("user_email", nextValue)}
                    />

                    <InputField
                        label="รหัสผ่านเริ่มต้น"
                        type="password"
                        required
                        value={value.user_password}
                        onChange={(nextValue) => onChange("user_password", nextValue)}
                    />

                    <InputField
                        label="ยืนยันรหัสผ่าน"
                        type="password"
                        value={value.user_password_confirmation}
                        onChange={(nextValue) =>
                            onChange("user_password_confirmation", nextValue)
                        }
                    />

                    <p className="text-xs font-semibold text-slate-500 sm:col-span-2">
                        ต้องกรอกชื่อผู้ใช้งานหรืออีเมลอย่างน้อย 1 อย่าง รหัสผ่านอย่างน้อย 6 ตัวอักษร
                    </p>
                </div>
            )}
        </div>
    );
}

function AccountCreateForm({ guardian, saving, onSubmit }) {
    const [form, setForm] = useState({
        user_username: "",
        user_email: guardian.email || "",
        user_password: "",
        user_password_confirmation: "",
    });

    useEffect(() => {
        setForm({
            user_username: "",
            user_email: guardian.email || "",
            user_password: "",
            user_password_confirmation: "",
        });
    }, [guardian.id, guardian.email]);

    function setField(field, value) {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    }

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit(form);
            }}
            className="space-y-3"
        >
            <div>
                <h5 className="text-sm font-black text-violet-700">
                    สร้างบัญชีเข้าใช้งานสำหรับ {guardian.full_name}
                </h5>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                    กรอกชื่อผู้ใช้งานหรืออีเมลอย่างน้อย 1 อย่าง และกำหนดรหัสผ่านเริ่มต้น
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <InputField
                    label="ชื่อผู้ใช้งาน"
                    value={form.user_username}
                    onChange={(value) => setField("user_username", value)}
                />

                <InputField
                    label="อีเมลเข้าสู่ระบบ"
                    type="email"
                    value={form.user_email}
                    onChange={(value) => setField("user_email", value)}
                />

                <InputField
                    label="รหัสผ่านเริ่มต้น"
                    type="password"
                    required
                    value={form.user_password}
                    onChange={(value) => setField("user_password", value)}
                />

                <InputField
                    label="ยืนยันรหัสผ่าน"
                    type="password"
                    value={form.user_password_confirmation}
                    onChange={(value) => setField("user_password_confirmation", value)}
                />
            </div>

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                    สร้างบัญชี
                </button>
            </div>
        </form>
    );
}

function AccountBadge({ guardian }) {
    if (guardian.has_user) {
        return (
            <div className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                มีบัญชีเข้าใช้งานแล้ว
                {(guardian.user?.username || guardian.user?.email) && (
                    <span className="ml-1 text-emerald-600/80">
                        ({guardian.user?.username || guardian.user?.email})
                    </span>
                )}
            </div>
        );
    }

    return (
        <div className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
            ยังไม่มีบัญชีเข้าใช้งาน
        </div>
    );
}

function InputField({
    label,
    value,
    onChange,
    type = "text",
    required = false,
    placeholder = "",
    maxLength,
    inputMode,
    className = "",
}) {
    return (
        <Field label={label} required={required} className={className}>
            <input
                type={type}
                value={value || ""}
                maxLength={maxLength}
                inputMode={inputMode}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                required={required}
                className={fieldClassName}
            />
        </Field>
    );
}

function Field({ label, required = false, className = "", children }) {
    return (
        <label className={["block", className].join(" ")}>
            <span className="mb-1 block text-xs font-black text-slate-500">
                {label} {required && <span className="text-red-500">*</span>}
            </span>
            {children}
        </label>
    );
}

function getErrorMessage(error, fallback) {
    const errors = error.response?.data?.errors;

    if (errors) {
        const firstError = Object.values(errors).flat()[0];

        if (firstError) {
            return firstError;
        }
    }

    return error.response?.data?.message || fallback;
}

const fieldClassName =
    "w-full rounded-2xl border border-violet-100 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100";
