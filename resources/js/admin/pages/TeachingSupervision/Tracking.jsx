import { useEffect, useState } from "react";
import { router } from "@inertiajs/react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import TrackingCycleSelector from "./Components/TrackingCycleSelector";
import TrackingSummary from "./Components/TrackingSummary";
import TrackingTeamProgress from "./Components/TrackingTeamProgress";
import TrackingFilters from "./Components/TrackingFilters";
import TrackingTable from "./Components/TrackingTable";
import ReturnSubmissionModal from "./Components/ReturnSubmissionModal";

const emptyFilters = {
    search: "",
    department_id: "",
    team_id: "",
    status: "",
};

export default function Tracking({
    cycles = [],
    selectedCycle,
    tracking,
    filters = {},
    statusOptions = [],
    departmentOptions = [],
    teamOptions = [],
    abilities = {},
}) {
    const [returnTarget, setReturnTarget] = useState(null);
    const [filterData, setFilterData] = useState({
        search: filters?.search || "",
        department_id: filters?.department_id
            ? String(filters.department_id)
            : "",
        team_id: filters?.team_id ? String(filters.team_id) : "",
        status: filters?.status || "",
    });

    useEffect(() => {
        setFilterData({
            search: filters?.search || "",
            department_id: filters?.department_id
                ? String(filters.department_id)
                : "",
            team_id: filters?.team_id ? String(filters.team_id) : "",
            status: filters?.status || "",
        });
    }, [filters]);

    const visitTracking = (params, options = {}) => {
        router.get(
            "/admin/teaching-supervision/tracking",
            {
                cycle_id: selectedCycle?.id || undefined,
                ...params,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                ...options,
            }
        );
    };

    const handleCycleChange = (cycleId) => {
        router.get(
            "/admin/teaching-supervision/tracking",
            { cycle_id: cycleId || undefined },
            {
                preserveState: false,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    const submitFilters = (event) => {
        event.preventDefault();
        visitTracking(filterData);
    };

    const clearFilters = () => {
        setFilterData(emptyFilters);
        visitTracking(emptyFilters);
    };

    const selectStatus = (status) => {
        const nextFilters = {
            ...filterData,
            status: filterData.status === status ? "" : status,
        };

        setFilterData(nextFilters);
        visitTracking(nextFilters);
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="ติดตามความคืบหน้าการส่งข้อมูล การประเมิน การรับรอง และการเผยแพร่ผล"
            />

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="tracking" />

                <TrackingCycleSelector
                    cycles={cycles}
                    selectedCycle={selectedCycle}
                    onCycleChange={handleCycleChange}
                />

                {!selectedCycle || !tracking ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                        กรุณาสร้างหรือเลือกรอบนิเทศก่อนติดตามสถานะ
                    </div>
                ) : (
                    <>
                        <TrackingSummary
                            summary={tracking.summary}
                            activeStatus={filterData.status}
                            onSelectStatus={selectStatus}
                        />

                        <TrackingTeamProgress teams={tracking.team_progress} />

                        <TrackingFilters
                            data={filterData}
                            setData={setFilterData}
                            departmentOptions={departmentOptions}
                            teamOptions={teamOptions}
                            statusOptions={statusOptions}
                            filteredCount={tracking.filtered_count}
                            onSubmit={submitFilters}
                            onClear={clearFilters}
                        />

                        <TrackingTable
                            rows={tracking.rows}
                            canReturnSubmission={Boolean(
                                abilities?.can_return_submission
                            )}
                            onReturnSubmission={setReturnTarget}
                        />
                    </>
                )}
            </PageCard>

            <ReturnSubmissionModal
                isOpen={Boolean(returnTarget)}
                target={returnTarget}
                onClose={() => setReturnTarget(null)}
            />
        </div>
    );
}

Tracking.layout = (page) => (
    <AdminLayout title="ติดตามสถานะการนิเทศ">{page}</AdminLayout>
);
