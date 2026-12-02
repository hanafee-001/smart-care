export function findTeacherPosition(positions = [], positionId = "") {
    return (
        positions.find(
            (position) => String(position.id) === String(positionId)
        ) || null
    );
}

export function applyTeacherPositionSelection(
    data,
    positions,
    positionId
) {
    const position = findTeacherPosition(positions, positionId);

    return {
        ...data,
        teacher_position_id: positionId,
        teacher_rank_id: position?.uses_rank ? data.teacher_rank_id : "",
    };
}

export function teacherRankLabel(rank) {
    const standing = rank?.academic_standing || "ไม่มีวิทยฐานะ";

    return `${rank?.rank_name || "-"} - ${standing}`;
}
