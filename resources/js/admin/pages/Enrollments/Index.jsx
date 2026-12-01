import { useEffect, useMemo, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import axios from "axios";

import AdminLayout from "@/admin/layouts/AdminLayout";

import EnrollmentFilterPanel from "./Components/EnrollmentFilterPanel";
import ScheduleSelector from "./Components/ScheduleSelector";
import EnrollmentStudentPanel from "./Components/EnrollmentStudentPanel";

export default function Index({
    currentAcademicTerm,
    academicTerms = [],
    departments = [],
    enrollmentTypes = [],
    enrollmentStatuses = [],
    filters = {},
}) {
    const { flash, errors } = usePage().props;

    const [selectedTermId, setSelectedTermId] = useState(
        filters.academic_term_id || currentAcademicTerm?.id || ""
    );

    const [selectedTeacherId, setSelectedTeacherId] = useState("");
    const [offerings, setOfferings] = useState([]);
    const [selectedOfferingKey, setSelectedOfferingKey] = useState("");
    const [activeGroupId, setActiveGroupId] = useState("");
    const [selectedStudentIds, setSelectedStudentIds] = useState([]);
    const [loadingOfferings, setLoadingOfferings] = useState(false);
    const [processing, setProcessing] = useState(false);

    const defaultTypeId = enrollmentTypes?.[0]?.id || "";
    const defaultStatusId = enrollmentStatuses?.[0]?.id || "";

    const selectedOffering = useMemo(() => {
        return offerings.find(
            (item) => String(item.key) === String(selectedOfferingKey)
        );
    }, [offerings, selectedOfferingKey]);

    const groups = selectedOffering?.student_groups || [];

    const activeGroup = useMemo(() => {
        if (!groups.length) return null;

        return (
            groups.find((group) => String(group.id) === String(activeGroupId)) ||
            groups[0]
        );
    }, [groups, activeGroupId]);

    const students = activeGroup?.students || [];

    const getStudentEnrollment = (studentId) => {
        return selectedOffering?.enrollments?.find(
            (item) => String(item.student_id) === String(studentId)
        );
    };

    const reloadOfferings = () => {
        if (!selectedTermId || !selectedTeacherId) {
            return;
        }

        setLoadingOfferings(true);

        axios
            .get(route("admin.enrollments.schedules-by-teacher"), {
                params: {
                    academic_term_id: selectedTermId,
                    teacher_id: selectedTeacherId,
                },
            })
            .then((response) => {
                setOfferings(response.data || []);
            })
            .finally(() => {
                setLoadingOfferings(false);
            });
    };

    useEffect(() => {
        if (!selectedTermId || !selectedTeacherId) {
            setOfferings([]);
            setSelectedOfferingKey("");
            setActiveGroupId("");
            setSelectedStudentIds([]);
            return;
        }

        reloadOfferings();

        setSelectedOfferingKey("");
        setActiveGroupId("");
        setSelectedStudentIds([]);
    }, [selectedTermId, selectedTeacherId]);

    useEffect(() => {
        if (!selectedOffering?.student_groups?.length) {
            setActiveGroupId("");
            setSelectedStudentIds([]);
            return;
        }

        setActiveGroupId(selectedOffering.student_groups[0].id);
        setSelectedStudentIds([]);
    }, [selectedOfferingKey]);

    const isSelected = (studentId) => {
        return selectedStudentIds.some(
            (id) => String(id) === String(studentId)
        );
    };

    const toggleStudent = (studentId) => {
        setSelectedStudentIds((prev) => {
            if (prev.some((id) => String(id) === String(studentId))) {
                return prev.filter((id) => String(id) !== String(studentId));
            }

            return [...prev, studentId];
        });
    };

    const selectAllCurrentGroup = () => {
        setSelectedStudentIds(students.map((student) => student.id));
    };

    const clearSelected = () => {
        setSelectedStudentIds([]);
    };

    const submitEnrollment = (studentIds) => {
        if (!selectedOffering || !activeGroup || studentIds.length === 0) {
            alert("กรุณาเลือกชุดเปิดสอน กลุ่มเรียน และนักเรียนก่อน");
            return;
        }

        setProcessing(true);

        router.post(
            route("admin.enrollments.bulk-store-selected"),
            {
                class_schedule_ids: selectedOffering.class_schedule_ids,
                student_group_id: activeGroup.id,
                student_ids: studentIds,
                enrollment_type_id: defaultTypeId,
                enrollment_status_id: defaultStatusId,
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessing(false),
                onSuccess: () => {
                    setSelectedStudentIds([]);
                    reloadOfferings();
                },
            }
        );
    };

    return (
        <>
            <Head title="Enrollments" />

            <div className="space-y-6">
                <div className="rounded-2xl bg-white p-4 shadow-xl">
                    <h1 className="text-2xl font-bold text-slate-800">
                        ลงทะเบียนรายวิชา
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        เลือกภาคเรียน ครูผู้สอน และชุดเปิดสอนจากตารางสอน
                    </p>

                    {flash?.success && (
                        <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
                            {flash.success}
                        </div>
                    )}

                    {Object.keys(errors || {}).length > 0 && (
                        <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                            กรุณาตรวจสอบข้อมูลให้ถูกต้อง
                        </div>
                    )}
                </div>

                <EnrollmentFilterPanel
                    academicTerms={academicTerms}
                    departments={departments}
                    selectedTermId={selectedTermId}
                    selectedTeacherId={selectedTeacherId}
                    onTermChange={(value) => {
                        setSelectedTermId(value);
                        setSelectedTeacherId("");
                    }}
                    onTeacherChange={setSelectedTeacherId}
                />

                {selectedTermId && selectedTeacherId && (
                    <ScheduleSelector
                        schedules={offerings}
                        selectedScheduleId={selectedOfferingKey}
                        loading={loadingOfferings}
                        onSelectSchedule={setSelectedOfferingKey}
                    />
                )}

                {selectedOffering && (
                    <EnrollmentStudentPanel
                        selectedSchedule={selectedOffering}
                        groups={groups}
                        activeGroup={activeGroup}
                        students={students}
                        selectedStudentIds={selectedStudentIds}
                        processing={processing}
                        isSelected={isSelected}
                        getStudentEnrollment={getStudentEnrollment}
                        onActiveGroupChange={(groupId) => {
                            setActiveGroupId(groupId);
                            setSelectedStudentIds([]);
                        }}
                        onToggleStudent={toggleStudent}
                        onSelectAll={selectAllCurrentGroup}
                        onClearSelected={clearSelected}
                        onSubmitSelected={() =>
                            submitEnrollment(selectedStudentIds)
                        }
                        onSubmitWholeGroup={() =>
                            submitEnrollment(
                                students.map((student) => student.id)
                            )
                        }
                        onReloadSchedules={reloadOfferings}
                    />
                )}
            </div>
        </>
    );
}

Index.layout = (page) => (
    <AdminLayout title="Enrollments">{page}</AdminLayout>
);