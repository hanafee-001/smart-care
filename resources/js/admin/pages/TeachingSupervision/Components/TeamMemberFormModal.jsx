import { useEffect, useMemo, useState } from "react";
import {
    Check,
    Crown,
    Search,
    School,
    SlidersHorizontal,
    Trash2,
    UserRound,
    UsersRound,
} from "lucide-react";

import AdminFormModal from "@/admin/Components/AdminFormModal";

const MEMBER_ROLE_ORDER = {
    chair: 10,
    member: 20,
    secretary: 30,
};

export default function TeamMemberFormModal({
    isOpen,
    form,
    team,
    editing,
    users = [],
    roleOptions = [],
    onClose,
    onSubmit,
}) {
    const formId = "teaching-supervision-team-member-form";
    const [keyword, setKeyword] = useState("");
    const [groupFilter, setGroupFilter] = useState("");
    const [positionFilter, setPositionFilter] = useState("");

    useEffect(() => {
        if (!isOpen) return;

        setKeyword("");
        setGroupFilter("");
        setPositionFilter("");
    }, [isOpen, editing?.id]);

    const userMap = useMemo(
        () => new Map(users.map((user) => [String(user.id), user])),
        [users]
    );

    const selectedMembers = useMemo(() => {
        if (editing) {
            if (!form.data.user_id) return [];

            return [
                {
                    user_id: String(form.data.user_id),
                    member_role: form.data.member_role || "member",
                },
            ];
        }

        return Array.isArray(form.data.members) ? form.data.members : [];
    }, [editing, form.data.user_id, form.data.member_role, form.data.members]);

    const selectedUserIds = useMemo(
        () => new Set(selectedMembers.map((member) => String(member.user_id))),
        [selectedMembers]
    );

    const existingMembers = useMemo(() => {
        if (editing) return [];

        return (team?.members || [])
            .filter((member) => member.is_active)
            .map((member) => ({
                user_id: String(member.user_id),
                member_role: member.member_role,
                member_role_label: member.member_role_label,
                source: "existing",
                fallback_user: member.user || null,
            }));
    }, [team, editing]);

    const existingUserIds = useMemo(
        () => new Set(existingMembers.map((member) => String(member.user_id))),
        [existingMembers]
    );

    const existingMemberMap = useMemo(
        () =>
            new Map(
                existingMembers.map((member) => [
                    String(member.user_id),
                    member,
                ])
            ),
        [existingMembers]
    );

    const sortedResultMembers = useMemo(() => {
        const incomingMembers = selectedMembers.map((member) => ({
            ...member,
            source: editing ? "editing" : "new",
        }));

        return [...existingMembers, ...incomingMembers].sort((left, right) => {
            const leftUser =
                userMap.get(String(left.user_id)) || left.fallback_user;
            const rightUser =
                userMap.get(String(right.user_id)) || right.fallback_user;

            return (
                (MEMBER_ROLE_ORDER[left.member_role] ?? 999) -
                    (MEMBER_ROLE_ORDER[right.member_role] ?? 999) ||
                Number(leftUser?.position_sort ?? 9999) -
                    Number(rightUser?.position_sort ?? 9999) ||
                String(leftUser?.name || "").localeCompare(
                    String(rightUser?.name || ""),
                    "th"
                )
            );
        });
    }, [selectedMembers, existingMembers, editing, userMap]);

    const groupOptions = useMemo(() => {
        const items = new Map();

        users.forEach((user) => {
            if (!user.group_key || items.has(user.group_key)) return;

            items.set(user.group_key, {
                value: user.group_key,
                label: user.group_label || "ไม่ระบุหน่วยงาน",
                sort:
                    user.person_type === "executive"
                        ? 0
                        : Number(user.group_sort ?? 9999),
            });
        });

        return Array.from(items.values()).sort(
            (left, right) =>
                left.sort - right.sort ||
                left.label.localeCompare(right.label, "th")
        );
    }, [users]);

    const positionOptions = useMemo(() => {
        const items = new Map();

        users.forEach((user) => {
            if (!user.position_key || items.has(user.position_key)) return;

            items.set(user.position_key, {
                value: user.position_key,
                label: user.position_label || "ไม่ระบุตำแหน่ง",
                sort: Number(user.position_sort ?? 9999),
            });
        });

        return Array.from(items.values()).sort(
            (left, right) =>
                left.sort - right.sort ||
                left.label.localeCompare(right.label, "th")
        );
    }, [users]);

    const filteredUsers = useMemo(() => {
        const searchText = keyword.trim().toLocaleLowerCase("th-TH");

        return users.filter((user) => {
            const matchesKeyword =
                !searchText ||
                String(user.search_text || user.name || "")
                    .toLocaleLowerCase("th-TH")
                    .includes(searchText);

            const matchesGroup =
                !groupFilter || user.group_key === groupFilter;

            const matchesPosition =
                !positionFilter || user.position_key === positionFilter;

            return matchesKeyword && matchesGroup && matchesPosition;
        });
    }, [users, keyword, groupFilter, positionFilter]);

    const groupedUsers = useMemo(() => {
        const groups = new Map();

        filteredUsers.forEach((user) => {
            const key = user.group_key || "unassigned";

            if (!groups.has(key)) {
                groups.set(key, {
                    key,
                    label: user.group_label || "ไม่ระบุหน่วยงาน",
                    personType: user.person_type || "teacher",
                    sort:
                        user.person_type === "executive"
                            ? 0
                            : Number(user.group_sort ?? 9999),
                    users: [],
                });
            }

            groups.get(key).users.push(user);
        });

        return Array.from(groups.values())
            .map((group) => ({
                ...group,
                users: [...group.users].sort(
                    (left, right) =>
                        Number(left.position_sort ?? 9999) -
                            Number(right.position_sort ?? 9999) ||
                        String(left.name || "").localeCompare(
                            String(right.name || ""),
                            "th"
                        )
                ),
            }))
            .sort(
                (left, right) =>
                    left.sort - right.sort ||
                    left.label.localeCompare(right.label, "th")
            );
    }, [filteredUsers]);

    const validationMessages = useMemo(() => {
        return Object.entries(form.errors || {})
            .filter(
                ([key]) =>
                    key === "members" ||
                    key.startsWith("members.") ||
                    key === "user_id" ||
                    key === "member_role"
            )
            .map(([, message]) => message)
            .filter(Boolean);
    }, [form.errors]);

    const hasFilters = Boolean(keyword || groupFilter || positionFilter);
    const canSubmit = editing
        ? Boolean(form.data.user_id && form.data.member_role)
        : selectedMembers.length > 0 &&
          selectedMembers.every((member) => member.member_role);

    const clearFilters = () => {
        setKeyword("");
        setGroupFilter("");
        setPositionFilter("");
    };

    const setSelectedMembers = (members) => {
        form.setData("members", members);
        form.clearErrors();
    };

    const toggleUser = (userId) => {
        const normalizedUserId = String(userId);

        if (!editing && existingUserIds.has(normalizedUserId)) {
            return;
        }

        if (editing) {
            form.setData({
                ...form.data,
                user_id: normalizedUserId,
                member_role: form.data.member_role || "member",
            });
            form.clearErrors();
            return;
        }

        if (selectedUserIds.has(normalizedUserId)) {
            setSelectedMembers(
                selectedMembers.filter(
                    (member) => String(member.user_id) !== normalizedUserId
                )
            );
            return;
        }

        setSelectedMembers([
            ...selectedMembers,
            {
                user_id: normalizedUserId,
                member_role: "member",
            },
        ]);
    };

    const removeSelectedMember = (userId) => {
        if (editing) return;

        const normalizedUserId = String(userId);
        setSelectedMembers(
            selectedMembers.filter(
                (member) => String(member.user_id) !== normalizedUserId
            )
        );
    };

    const exclusiveRoleUnavailable = (roleValue, userId) => {
        if (!['chair', 'secretary'].includes(roleValue)) return false;

        const isEditingSameRole =
            editing && editing.member_role === roleValue;
        const teamAlreadyHasRole =
            roleValue === "chair"
                ? Boolean(team?.has_chair)
                : Boolean(team?.has_secretary);

        if (teamAlreadyHasRole && !isEditingSameRole) {
            return true;
        }

        return selectedMembers.some(
            (member) =>
                String(member.user_id) !== String(userId) &&
                member.member_role === roleValue
        );
    };

    const changeMemberRole = (userId, roleValue) => {
        if (exclusiveRoleUnavailable(roleValue, userId)) return;

        if (editing) {
            form.setData("member_role", roleValue);
            form.clearErrors();
            return;
        }

        const normalizedUserId = String(userId);
        setSelectedMembers(
            selectedMembers.map((member) =>
                String(member.user_id) === normalizedUserId
                    ? { ...member, member_role: roleValue }
                    : member
            )
        );
    };

    return (
        <AdminFormModal
            isOpen={isOpen}
            title={editing ? "แก้ไขสมาชิกคณะกรรมการ" : "เพิ่มสมาชิกคณะกรรมการ"}
            subtitle={team ? `ชุด: ${team.name}` : "จัดสมาชิกเข้าชุดคณะกรรมการ"}
            onClose={onClose}
            maxWidth="max-w-7xl"
            footer={
                <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-500">
                        {editing
                            ? "แก้ไขสมาชิก 1 คน"
                            : `เลือกแล้ว ${selectedMembers.length} คน`}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={form.processing}
                            className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 sm:py-2"
                        >
                            ยกเลิก
                        </button>

                        <button
                            type="submit"
                            form={formId}
                            disabled={form.processing || !canSubmit}
                            className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:py-2"
                        >
                            {form.processing
                                ? "กำลังบันทึก..."
                                : editing
                                  ? "บันทึกการแก้ไข"
                                  : `เพิ่มสมาชิก ${selectedMembers.length} คน`}
                        </button>
                    </div>
                </div>
            }
        >
            <form id={formId} onSubmit={onSubmit} className="space-y-5">
                <SearchPanel
                    keyword={keyword}
                    groupFilter={groupFilter}
                    positionFilter={positionFilter}
                    groupOptions={groupOptions}
                    positionOptions={positionOptions}
                    resultCount={filteredUsers.length}
                    hasFilters={hasFilters}
                    onKeywordChange={setKeyword}
                    onGroupChange={setGroupFilter}
                    onPositionChange={setPositionFilter}
                    onClearFilters={clearFilters}
                />

                <SelectedMembersPanel
                    members={sortedResultMembers}
                    newMembersCount={selectedMembers.length}
                    existingMembersCount={existingMembers.length}
                    userMap={userMap}
                    roleOptions={roleOptions}
                    editing={editing}
                    isRoleUnavailable={exclusiveRoleUnavailable}
                    onChangeRole={changeMemberRole}
                    onRemove={removeSelectedMember}
                />

                {validationMessages.length > 0 && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {validationMessages.map((message, index) => (
                            <div key={`${message}-${index}`}>{message}</div>
                        ))}
                    </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
                    <div className="max-h-[48vh] space-y-4 overflow-y-auto p-3 md:p-4">
                        {groupedUsers.length > 0 ? (
                            groupedUsers.map((group) => (
                                <PersonnelGroup
                                    key={group.key}
                                    group={group}
                                    selectedMembers={selectedMembers}
                                    existingMemberMap={existingMemberMap}
                                    roleOptions={roleOptions}
                                    editing={editing}
                                    isRoleUnavailable={exclusiveRoleUnavailable}
                                    onToggleUser={toggleUser}
                                    onChangeRole={changeMemberRole}
                                />
                            ))
                        ) : (
                            <div className="rounded-2xl bg-white px-4 py-12 text-center">
                                <UserRound
                                    size={38}
                                    className="mx-auto text-slate-300"
                                />
                                <div className="mt-3 font-bold text-slate-700">
                                    ไม่พบบุคลากร
                                </div>
                                <div className="mt-1 text-sm text-slate-500">
                                    ลองเปลี่ยนคำค้นหา แผนก หรือตำแหน่ง
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                    ระบบเรียงสมาชิกตามตำแหน่งในชุด: ประธาน → กรรมการ → กรรมการและเลขานุการ และถ้าอยู่ตำแหน่งเดียวกันจะเรียงตามตำแหน่งจริงของบุคลากร
                </div>
            </form>
        </AdminFormModal>
    );
}

function SearchPanel({
    keyword,
    groupFilter,
    positionFilter,
    groupOptions,
    positionOptions,
    resultCount,
    hasFilters,
    onKeywordChange,
    onGroupChange,
    onPositionChange,
    onClearFilters,
}) {
    return (
        <section className="rounded-2xl border border-blue-100 bg-slate-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <UsersRound size={20} />
                    </div>

                    <div>
                        <h3 className="font-bold text-slate-800">
                            ค้นหาและเลือกบุคลากร
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            แสดงสมาชิกเดิมของชุด และเลือกบุคลากรเพิ่มได้หลายคนในครั้งเดียว
                        </p>
                    </div>
                </div>

                <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                    พบ {resultCount} คน
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">
                        ค้นหาชื่อหรือนามสกุล
                    </label>
                    <div className="relative">
                        <Search
                            size={17}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={keyword}
                            onChange={(event) =>
                                onKeywordChange(event.target.value)
                            }
                            placeholder="พิมพ์ชื่อหรือนามสกุล..."
                            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                </div>

                <FilterSelect
                    label="หน่วยงาน / แผนก"
                    value={groupFilter}
                    options={groupOptions}
                    onChange={onGroupChange}
                />

                <FilterSelect
                    label="ตำแหน่ง"
                    value={positionFilter}
                    options={positionOptions}
                    onChange={onPositionChange}
                />
            </div>

            {hasFilters && (
                <div className="mt-3 flex justify-end">
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                        <SlidersHorizontal size={14} />
                        ล้างตัวกรอง
                    </button>
                </div>
            )}
        </section>
    );
}

function FilterSelect({ label, value, options, onChange }) {
    return (
        <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </label>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
                <option value="">ทั้งหมด</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

function SelectedMembersPanel({
    members,
    newMembersCount,
    existingMembersCount,
    userMap,
    roleOptions,
    editing,
    isRoleUnavailable,
    onChangeRole,
    onRemove,
}) {
    const roleLabel = (member) =>
        member.member_role_label ||
        roleOptions.find((role) => role.value === member.member_role)?.label ||
        member.member_role;

    return (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-bold text-slate-800">ผลที่เลือก</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        แสดงสมาชิกเดิมและรายชื่อที่เลือกใหม่ เรียงตามตำแหน่งในชุดและตำแหน่งจริง
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {!editing && existingMembersCount > 0 && (
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                            สมาชิกเดิม {existingMembersCount} คน
                        </span>
                    )}
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        {editing
                            ? "กำลังแก้ไข 1 คน"
                            : `เลือกใหม่ ${newMembersCount} คน`}
                    </span>
                </div>
            </div>

            {members.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed border-emerald-200 bg-white/70 px-4 py-6 text-center text-sm text-slate-500">
                    ยังไม่มีสมาชิกเดิมและยังไม่ได้เลือกบุคลากรใหม่
                </div>
            ) : (
                <div className="mt-3 space-y-2">
                    {members.map((member, index) => {
                        const user =
                            userMap.get(String(member.user_id)) ||
                            member.fallback_user;
                        const isExisting = member.source === "existing";
                        const isNew = member.source === "new";

                        return (
                            <article
                                key={`${member.source}-${member.user_id}`}
                                className={`rounded-xl border bg-white p-3 shadow-sm ${
                                    isExisting
                                        ? "border-slate-200"
                                        : "border-emerald-300 ring-1 ring-emerald-100"
                                }`}
                            >
                                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                                    <div className="flex min-w-0 flex-1 items-start gap-3">
                                        <div
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                                                isExisting
                                                    ? "bg-slate-100 text-slate-600"
                                                    : "bg-emerald-100 text-emerald-700"
                                            }`}
                                        >
                                            {index + 1}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="font-bold text-slate-800">
                                                    {user?.name || "ไม่พบบุคลากร"}
                                                </div>
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                                        isExisting
                                                            ? "bg-slate-100 text-slate-600"
                                                            : "bg-emerald-100 text-emerald-700"
                                                    }`}
                                                >
                                                    {isExisting
                                                        ? "สมาชิกเดิม"
                                                        : isNew
                                                          ? "เลือกใหม่"
                                                          : "กำลังแก้ไข"}
                                                </span>
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {user?.position_label ||
                                                    "ไม่ระบุตำแหน่ง"}
                                                {user?.group_label
                                                    ? ` · ${user.group_label}`
                                                    : ""}
                                            </div>
                                        </div>
                                    </div>

                                    {isExisting ? (
                                        <div className="md:ml-auto md:shrink-0">
                                            <span className="inline-flex w-full items-center justify-center rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-600 md:w-auto">
                                                {roleLabel(member)}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:ml-auto md:w-[360px] md:shrink-0">
                                            <select
                                                value={member.member_role}
                                                onChange={(event) =>
                                                    onChangeRole(
                                                        member.user_id,
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                            >
                                                {roleOptions.map((role) => (
                                                    <option
                                                        key={role.value}
                                                        value={role.value}
                                                        disabled={isRoleUnavailable(
                                                            role.value,
                                                            member.user_id
                                                        )}
                                                    >
                                                        {role.label}
                                                    </option>
                                                ))}
                                            </select>

                                            {!editing && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onRemove(member.user_id)
                                                    }
                                                    className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 ring-1 ring-slate-200 hover:bg-red-50 hover:text-red-600 hover:ring-red-200"
                                                    aria-label={`นำ ${
                                                        user?.name || "สมาชิก"
                                                    } ออกจากรายการ`}
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

function PersonnelGroup({
    group,
    selectedMembers,
    existingMemberMap,
    roleOptions,
    editing,
    isRoleUnavailable,
    onToggleUser,
    onChangeRole,
}) {
    const isExecutive = group.personType === "executive";
    const GroupIcon = isExecutive ? Crown : School;

    return (
        <section
            className={`overflow-hidden rounded-2xl border ${
                isExecutive
                    ? "border-indigo-200 bg-indigo-50/30"
                    : "border-sky-200 bg-sky-50/20"
            }`}
        >
            <div
                className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${
                    isExecutive
                        ? "border-indigo-200 bg-indigo-50"
                        : "border-sky-200 bg-sky-50"
                }`}
            >
                <div className="flex items-center gap-3">
                    <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            isExecutive
                                ? "bg-indigo-100 text-indigo-700"
                                : "bg-sky-100 text-sky-700"
                        }`}
                    >
                        <GroupIcon size={20} />
                    </div>
                    <div>
                        <h4 className="font-bold text-slate-800">
                            {group.label}
                        </h4>
                        <p className="text-xs text-slate-500">
                            {isExecutive
                                ? "ผู้บริหารของสถานศึกษา"
                                : "บุคลากรครูในแผนกวิชา"}
                        </p>
                    </div>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    {group.users.length} คน
                </span>
            </div>

            <div className="grid grid-cols-1 items-start gap-2 p-3 lg:grid-cols-2">
                {group.users.map((user) => {
                    const existingMember = existingMemberMap.get(
                        String(user.id)
                    );
                    const selectedMember = selectedMembers.find(
                        (member) =>
                            String(member.user_id) === String(user.id)
                    );
                    const isExisting = Boolean(existingMember);
                    const selected = Boolean(selectedMember);
                    const highlighted = isExisting || selected;

                    return (
                        <article
                            key={user.id}
                            className={`overflow-hidden rounded-2xl border bg-white transition ${
                                isExisting
                                    ? "border-emerald-300 bg-emerald-50/30 ring-1 ring-emerald-100"
                                    : selected
                                      ? "border-blue-400 ring-1 ring-blue-200"
                                      : "border-slate-200 hover:border-blue-300"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    !isExisting && onToggleUser(user.id)
                                }
                                disabled={isExisting}
                                aria-pressed={highlighted}
                                className={`flex w-full items-start gap-3 p-3 text-left ${
                                    isExisting
                                        ? "cursor-default"
                                        : "cursor-pointer"
                                }`}
                            >
                                <span
                                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                        isExisting
                                            ? "border-emerald-600 bg-emerald-600 text-white"
                                            : selected
                                              ? "border-blue-600 bg-blue-600 text-white"
                                              : "border-slate-300 bg-white text-transparent"
                                    }`}
                                >
                                    <Check size={14} />
                                </span>

                                <span className="min-w-0 flex-1">
                                    <span className="block font-bold text-slate-800">
                                        {user.name}
                                    </span>
                                    <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                        {user.position_label || "ไม่ระบุตำแหน่ง"}
                                    </span>
                                    {isExisting && (
                                        <span className="ml-1 mt-1 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                            สมาชิกเดิม · {existingMember.member_role_label || existingMember.member_role}
                                        </span>
                                    )}
                                    {selected && !isExisting && (
                                        <span className="ml-1 mt-1 inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                                            เลือกใหม่
                                        </span>
                                    )}
                                </span>
                            </button>

                            {selected && !isExisting && (
                                <div className="border-t border-blue-100 bg-blue-50/40 p-3">
                                    <div className="mb-2 text-xs font-bold text-slate-700">
                                        ตำแหน่งในชุดคณะกรรมการ
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                        {roleOptions.map((role) => {
                                            const active =
                                                selectedMember.member_role ===
                                                role.value;
                                            const disabled =
                                                isRoleUnavailable(
                                                    role.value,
                                                    user.id
                                                );

                                            return (
                                                <button
                                                    key={role.value}
                                                    type="button"
                                                    disabled={disabled}
                                                    onClick={() =>
                                                        onChangeRole(
                                                            user.id,
                                                            role.value
                                                        )
                                                    }
                                                    className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                                                        active
                                                            ? "bg-blue-600 text-white"
                                                            : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                                                    } ${
                                                        disabled
                                                            ? "cursor-not-allowed opacity-40"
                                                            : ""
                                                    }`}
                                                >
                                                    {role.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}