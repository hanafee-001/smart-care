import { useEffect, useState } from "react";
import { router } from "@inertiajs/react";
import { FileSpreadsheet } from "lucide-react";

import AdminLayout from "@/admin/layouts/AdminLayout";
import PageCard from "@/admin/Components/PageCard";
import PageHeader from "@/admin/Components/PageHeader";

import TeachingSupervisionTabs from "./Components/TeachingSupervisionTabs";
import ReportFilters from "./Components/ReportFilters";
import ReportSummary from "./Components/ReportSummary";
import ReportTable from "./Components/ReportTable";

const emptyFilters = {
    search: "",
    department_id: "",
    team_id: "",
    status: "",
};

export default function Reports({
    cycles = [],
    selectedCycle,
    report,
    filters = {},
    statusOptions = [],
    departmentOptions = [],
    teamOptions = [],
}) {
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

    const visitReports = (params, options = {}) => {
        router.get(
            "/admin/teaching-supervision/reports",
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

    const handleCycleChange = (event) => {
        const cycleId = event.target.value;

        router.get(
            "/admin/teaching-supervision/reports",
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
        visitReports(filterData);
    };

    const clearFilters = () => {
        setFilterData(emptyFilters);
        visitReports(emptyFilters);
    };

    const exportExcel = () => {
        if (!selectedCycle?.id) {
            return;
        }

        const form = document.createElement("form");
        form.method = "POST";
        form.action = "/admin/teaching-supervision/reports/export/excel";
        form.style.display = "none";

        const appendInput = (name, value) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = value ?? "";
            form.appendChild(input);
        };

        const csrfToken = document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute("content");

        appendInput("_token", csrfToken || "");
        appendInput("cycle_id", selectedCycle.id);
        appendInput("search", filters?.search || "");
        appendInput("department_id", filters?.department_id || "");
        appendInput("team_id", filters?.team_id || "");
        appendInput("status", filters?.status || "");

        document.body.appendChild(form);
        form.submit();
        form.remove();
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="นิเทศการสอน"
                description="สรุปคะแนนผลการนิเทศ แยกตามครูและกรรมการ พร้อมส่งออก Excel"
            />

            <PageCard className="space-y-5">
                <TeachingSupervisionTabs activeTab="reports" />

                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="w-full lg:max-w-xl">
                        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                            รอบนิเทศ
                        </label>
                        <select
                            value={selectedCycle?.id ? String(selectedCycle.id) : ""}
                            onChange={handleCycleChange}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="">เลือกรอบนิเทศ</option>
                            {cycles.map((cycle) => (
                                <option key={cycle.id} value={cycle.id}>
                                    {cycle.name}
                                    {cycle.term_label ? ` · ${cycle.term_label}` : ""}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={exportExcel}
                        disabled={!selectedCycle}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                        <FileSpreadsheet size={18} />
                        ดาวน์โหลด Excel
                    </button>
                </div>

                {!selectedCycle || !report ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                        กรุณาสร้างหรือเลือกรอบนิเทศก่อนดูรายงาน
                    </div>
                ) : (
                    <>
                        <ReportSummary summary={report.summary} />

                        <ReportFilters
                            data={filterData}
                            setData={setFilterData}
                            departmentOptions={departmentOptions}
                            teamOptions={teamOptions}
                            statusOptions={statusOptions}
                            filteredCount={report.filtered_count}
                            onSubmit={submitFilters}
                            onClear={clearFilters}
                        />

                        <ReportTable rows={report.rows} />
                    </>
                )}
            </PageCard>
        </div>
    );
}

Reports.layout = (page) => (
    <AdminLayout title="รายงานผลการนิเทศ">{page}</AdminLayout>
);
