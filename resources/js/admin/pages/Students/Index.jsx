import { useState } from "react";
import { router, useForm, usePage } from "@inertiajs/react";
import AdminLayout from "../../layouts/AdminLayout";
import ConfirmDeleteModal from "../../Components/ConfirmDeleteModal";

import StudentSearch from "./Components/StudentSearch";
import StudentTable from "./Components/StudentTable";
import StudentFormModal from "./Components/StudentFormModal";
import StudentImportModal from "./Components/StudentImportModal";
import StudentTemplateModal from "./Components/StudentTemplateModal";

export default function Index({ students, groups = [], guardians = [], namePrefixes = [],filters = {} }) {
    const { flash } = usePage().props;

    const [search, setSearch] = useState(filters?.search || "");
    const [departmentId, setDepartmentId] = useState(filters?.department_id || "");
    const [studentGroupId, setStudentGroupId] = useState(filters?.student_group_id || "");
    const [status, setStatus] = useState(filters?.status || "");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [submitMode, setSubmitMode] = useState("save");

    const emptyForm = {
        _method: "",
        user_id: "",
        student_group_id: "",
        student_code: "",
        citizen_id: "",
        prefix: "",
        first_name: "",
        last_name: "",
        gender: "",
        birth_date: "",
        phone: "",
        email: "",
        address: "",
        photo: null,
        status: "studying",
        is_active: true,
        description: "",
        guardians: [],
        new_guardians: [],
    };

    const { data, setData, post, put, reset, errors, processing } = useForm(emptyForm);

    const openCreateModal = () => {
        setEditing(null);
        setSubmitMode("save");

        setData({
            ...emptyForm,
            _method: "",
            student_group_id: studentGroupId || "",
        });

        setIsModalOpen(true);
    };

    const openEditModal = (student) => {
        setEditing(student);
        setSubmitMode("save");

        setData({
            _method: "put",
            user_id: student.user_id || "",
            student_group_id: student.student_group_id || "",
            student_code: student.student_code || "",
            citizen_id: student.citizen_id || "",
            prefix: student.prefix || "",
            first_name: student.first_name || "",
            last_name: student.last_name || "",
            gender: student.gender || "",
            birth_date: student.birth_date || "",
            phone: student.phone || "",
            email: student.email || "",
            address: student.address || "",
            photo: null,
            status: student.status || "studying",
            is_active: Boolean(student.is_active),
            description: student.description || "",

            guardians:
                student.guardians?.map((guardian) => ({
                    guardian_id: guardian.id,
                    relationship: guardian.pivot?.relationship || "",
                    is_primary: guardian.pivot?.is_primary ?? false,
                    can_receive_notification:
                        guardian.pivot?.can_receive_notification ?? true,
                })) || [],
            new_guardians: [],
        });

        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditing(null);
        setSubmitMode("save");
        reset();
    };

    const resetForNextStudent = () => {
        setData({
            ...emptyForm,
            student_group_id: data.student_group_id,
            status: "studying",
            is_active: true,
        });
    };

    const submit = (e) => {
        e.preventDefault();

        if (editing) {
            post(route("admin.students.update", editing.id), {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: closeModal,
            });
            return;
        }

        post(route("admin.students.store"), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                if (submitMode === "continue") {
                    resetForNextStudent();
                } else {
                    closeModal();
                }
            },
        });
    };

    const handleSearch = (e) => {
        e.preventDefault();

        router.get(
            route("admin.students.index"),
            {
                department_id: departmentId,
                student_group_id: studentGroupId,
                status,
                search,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const clearSearch = () => {
        setSearch("");
        setDepartmentId("");
        setStudentGroupId("");
        setStatus("");

        router.get(
            route("admin.students.index"), {},
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;

        router.delete(route("admin.students.destroy", deleteTarget.id), {
            preserveScroll: true,
            data: {
                department_id: departmentId,
                student_group_id: studentGroupId,
                status,
                search,
            },
            onSuccess: () => setDeleteTarget(null),
        });
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Students
                        </h1>
                        <p className="mt-1 text-slate-600">
                            จัดการรายชื่อนักเรียน / นักศึกษา
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <button
                            type="button"
                            onClick={() => setIsTemplateModalOpen(true)}
                            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                            ดาวน์โหลด Template
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsImportModalOpen(true)}
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                            นำเข้า Excel
                        </button>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                        >
                            + เพิ่มนักเรียน
                        </button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                        {flash.success}
                    </div>
                )}
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl">
                <StudentSearch
                    search={search}
                    setSearch={setSearch}
                    departmentId={departmentId}
                    setDepartmentId={setDepartmentId}
                    studentGroupId={studentGroupId}
                    setStudentGroupId={setStudentGroupId}
                    status={status}
                    setStatus={setStatus}
                    groups={groups}
                    onSubmit={handleSearch}
                    onClear={clearSearch}
                />

                <StudentTable
                    students={students}
                    onEdit={openEditModal}
                    onDelete={setDeleteTarget}
                />
            </div>

            <StudentTemplateModal
                show={isTemplateModalOpen}
                onClose={() => setIsTemplateModalOpen(false)}
                groups={groups}
            />

            <StudentImportModal
                show={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImported={() => {
                    router.reload({ preserveScroll: true });
                }}
            />

            <StudentFormModal
                show={isModalOpen}
                editing={editing}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                onClose={closeModal}
                onSubmit={submit}
                groups={groups}
                guardians={guardians}
                namePrefixes={namePrefixes}
                setSubmitMode={setSubmitMode}
            />

            <ConfirmDeleteModal
                isOpen={!!deleteTarget}
                title="ยืนยันการลบนักเรียน"
                message={`ต้องการลบ "${deleteTarget?.full_name || ""}" หรือไม่?`}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

Index.layout = (page) => <AdminLayout title="Students">{page}</AdminLayout>;