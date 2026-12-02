import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import PageHeader from "../../components/user/PageHeader";
import PageCard from "../../components/user/PageCard";
import SearchBar from "../../components/user/SearchBar";

import StudentGroupTabs from "./components/StudentGroupTabs";
import StudentTable from "./components/StudentTable";
import StudentFormModal from "./components/StudentFormModal";
import StudentDetailModal from "./components/StudentDetailModal";
import StudentGuardianModal from "./components/StudentGuardianModal";

import StudentImportModal from "./components/StudentImportModal";
import { useAuth } from "../../context/AuthContext";

const ROUTES = {
    groups: "teacher.students.groups",
    index: "teacher.students.index",
    importTemplate: "teacher.students.import.template",
};

export default function StudentsIndex() {
    const { hasPermission } = useAuth();
    const canViewGuardians = hasPermission("advisor-students.guardians.view");
    const canManageGuardianAccounts = hasPermission("advisor-students.guardians.account.manage");

    const [groups, setGroups] = useState([]);
    const [selectedGroupId, setSelectedGroupId] = useState("");
    const [students, setStudents] = useState([]);
    const [search, setSearch] = useState("");

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [detailStudent, setDetailStudent] = useState(null);
    const [guardianStudent, setGuardianStudent] = useState(null);

    const [isImportOpen, setImportOpen] = useState(false);

    const [loadingGroups, setLoadingGroups] = useState(true);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [error, setError] = useState("");

    const selectedGroup = useMemo(() => {
        return groups.find(
            (group) => String(group.id) === String(selectedGroupId)
        );
    }, [groups, selectedGroupId]);

    useEffect(() => {
        fetchGroups();
    }, []);

    useEffect(() => {
        if (selectedGroupId) {
            fetchStudents(selectedGroupId);
        }
    }, [selectedGroupId]);

    async function fetchGroups() {
        setLoadingGroups(true);
        setError("");

        try {
            const response = await axios.get(route(ROUTES.groups));

            const groupList = response.data.groups || [];

            setGroups(groupList);

            if (groupList.length > 0) {
                setSelectedGroupId(groupList[0].id);
            }
        } catch (error) {
            console.error("fetchGroups error:", error);
            setError("ไม่สามารถโหลดกลุ่มเรียนที่ปรึกษาได้");
        } finally {
            setLoadingGroups(false);
        }
    }

    async function fetchStudents(groupId = selectedGroupId, keyword = search) {
        if (!groupId) {
            setStudents([]);
            return;
        }

        setLoadingStudents(true);
        setError("");

        try {
            const response = await axios.get(route(ROUTES.index), {
                params: {
                    student_group_id: groupId,
                    search: keyword || "",
                },
            });

            setStudents(response.data.students || []);
        } catch (error) {
            console.error("fetchStudents error:", error);
            setError("ไม่สามารถโหลดรายชื่อนักเรียนได้");
        } finally {
            setLoadingStudents(false);
        }
    }

    function handleSearchSubmit(event) {
        event.preventDefault();

        if (!selectedGroupId) return;

        fetchStudents(selectedGroupId, search);
    }

    async function downloadTemplate() {
        if (!selectedGroupId) {
            setError("กรุณาเลือกกลุ่มเรียนก่อนดาวน์โหลด Template");
            return;
        }

        try {
            const response = await axios.get(route(ROUTES.importTemplate), {
                params: {
                    student_group_id: selectedGroupId,
                },
                responseType: "blob",
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");

            const groupCode =
                selectedGroup?.group_code ||
                selectedGroup?.short_name_th ||
                selectedGroup?.name_th ||
                "student";

            link.href = url;
            link.setAttribute("download", `student-import-${groupCode}.xlsx`);

            document.body.appendChild(link);
            link.click();

            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error("downloadTemplate error:", error);
            setError("ไม่สามารถดาวน์โหลดไฟล์ Template ได้");
        }
    }

    return (
        <div className="space-y-5">
            <PageHeader
                title="ข้อมูลผู้เรียน"
                eyebrow="Student Data"
                description="จัดการข้อมูลนักเรียนในกลุ่มที่ปรึกษา"
                badge={`กลุ่มที่ดูแล ${groups.length} กลุ่ม`}
            />

            {error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-sm">
                    {error}
                </div>
            )}

            <PageCard
                title="กลุ่มเรียนที่ปรึกษา"
                description="เลือกกลุ่มเรียนเพื่อดูรายชื่อนักเรียน"
            >
                <StudentGroupTabs
                    groups={groups}
                    selectedGroupId={selectedGroupId}
                    onSelectGroup={setSelectedGroupId}
                    loading={loadingGroups}
                />
            </PageCard>

            <PageCard
                title="รายชื่อนักเรียน"
                description={
                    selectedGroup
                        ? selectedGroup.name_th ||
                          selectedGroup.short_name_th ||
                          selectedGroup.group_code
                        : "เลือกกลุ่มเรียนเพื่อแสดงรายชื่อ"
                }
                actions={
                    <>
                        <SearchBar
                            value={search}
                            onChange={setSearch}
                            onSubmit={handleSearchSubmit}
                            placeholder="ค้นหารหัส / ชื่อ / เบอร์โทร"
                        />

                        <button
                            type="button"
                            onClick={() => {
                                setEditingStudent(null);
                                setIsFormOpen(true);
                            }}
                            className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-900/10 transition hover:bg-blue-700"
                        >
                            + เพิ่มนักเรียน
                        </button>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={downloadTemplate}
                                className="rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                            >
                                ดาวน์โหลด Template
                            </button>

                            <button
                                type="button"
                                onClick={() => setImportOpen(true)}
                                className="rounded-2xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"
                            >
                                Import Excel
                            </button>
                        </div>
                    </>
                }
            >
                <StudentTable
                    students={students}
                    loading={loadingStudents}
                    onView={setDetailStudent}
                    onGuardians={canViewGuardians ? setGuardianStudent : null}
                    onEdit={(student) => {
                        setEditingStudent(student);
                        setIsFormOpen(true);
                    }}
                />
            </PageCard>

            <StudentFormModal
                isOpen={isFormOpen}
                student={editingStudent}
                studentGroupId={selectedGroupId}
                selectedGroup={selectedGroup}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingStudent(null);
                }}
                onSaved={(keepOpen = false) => {
                    fetchStudents(selectedGroupId);

                    if (!keepOpen) {
                        setIsFormOpen(false);
                        setEditingStudent(null);
                    }
                }}
            />

            <StudentDetailModal
                student={detailStudent}
                onClose={() => setDetailStudent(null)}
            />

            <StudentGuardianModal
                isOpen={!!guardianStudent}
                student={guardianStudent}
                canManageAccounts={canManageGuardianAccounts}
                onClose={() => setGuardianStudent(null)}
            />

            <StudentImportModal
                isOpen={isImportOpen}
                studentGroupId={selectedGroupId}
                selectedGroup={selectedGroup}
                onClose={() => setImportOpen(false)}
                onImported={() => {
                    fetchStudents(selectedGroupId);
                    setImportOpen(false);
                }}
            />
        </div>
    );
}