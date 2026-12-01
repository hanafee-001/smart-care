<?php

namespace App\Services\TeachingSupervision;

use App\Models\TeachingSupervisionAssignment;
use App\Models\TeachingSupervisionEvaluation;
use App\Models\TeachingSupervisionEvaluationScore;
use App\Models\TeachingSupervisionFormItem;
use App\Models\TeachingSupervisionSubmission;
use App\Models\TeachingSupervisionTeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TeachingSupervisionEvaluationService
{
    public function saveDraft(
        User $user,
        TeachingSupervisionAssignment $assignment,
        array $data
    ): TeachingSupervisionEvaluation {
        [$member, $submission] = $this->evaluationContext($user, $assignment);

        return DB::transaction(function () use (
            $assignment,
            $member,
            $submission,
            $data
        ) {
            $evaluation = TeachingSupervisionEvaluation::query()
                ->where('submission_id', $submission->id)
                ->where('team_member_id', $member->id)
                ->lockForUpdate()
                ->first();

            if ($evaluation?->status === 'submitted') {
                throw ValidationException::withMessages([
                    'evaluation' => 'คุณส่งผลประเมินรายการนี้แล้ว จึงไม่สามารถแก้ไขได้',
                ]);
            }

            if (! $evaluation) {
                $evaluation = new TeachingSupervisionEvaluation([
                    'submission_id' => $submission->id,
                    'team_member_id' => $member->id,
                    'evaluator_role_snapshot' => $member->member_role,
                    'evaluator_name_snapshot' => $this->evaluatorName($member),
                    'status' => 'draft',
                ]);
            }

            $evaluation->forceFill([
                'status' => 'draft',
                'suggestion' => $this->nullableTrim($data['suggestion'] ?? null),
                'submitted_at' => null,
            ])->save();

            $items = $this->activeFormItems($assignment);
            $this->assertSubmittedItemIdsBelongToForm($items, $data['scores'] ?? []);

            foreach ($data['scores'] ?? [] as $scoreData) {
                TeachingSupervisionEvaluationScore::query()->updateOrCreate(
                    [
                        'evaluation_id' => $evaluation->id,
                        'form_item_id' => (int) $scoreData['form_item_id'],
                    ],
                    [
                        'score' => array_key_exists('score', $scoreData)
                            && $scoreData['score'] !== null
                                ? (int) $scoreData['score']
                                : null,
                        'note' => $this->nullableTrim($scoreData['note'] ?? null),
                    ]
                );
            }

            if ($submission->status === 'submitted') {
                $submission->forceFill([
                    'status' => 'in_review',
                ])->save();
            }

            return $evaluation->fresh(['scores.formItem']);
        });
    }

    public function submit(
        User $user,
        TeachingSupervisionAssignment $assignment
    ): TeachingSupervisionEvaluation {
        [$member, $submission] = $this->evaluationContext($user, $assignment);

        return DB::transaction(function () use (
            $assignment,
            $member,
            $submission
        ) {
            $evaluation = TeachingSupervisionEvaluation::query()
                ->with('scores.formItem')
                ->where('submission_id', $submission->id)
                ->where('team_member_id', $member->id)
                ->lockForUpdate()
                ->first();

            if (! $evaluation) {
                throw ValidationException::withMessages([
                    'evaluation' => 'กรุณาบันทึกร่างผลประเมินก่อนส่ง',
                ]);
            }

            if ($evaluation->status === 'submitted') {
                throw ValidationException::withMessages([
                    'evaluation' => 'คุณส่งผลประเมินรายการนี้แล้ว',
                ]);
            }

            $items = $this->activeFormItems($assignment);
            $this->assertEvaluationComplete($items, $evaluation);

            $evaluation->forceFill([
                'status' => 'submitted',
                'submitted_at' => now(),
            ])->save();

            $this->syncSubmissionEvaluationStatus(
                $submission->fresh(),
                $assignment->team_id
            );

            return $evaluation->fresh(['scores.formItem']);
        });
    }

    public function evaluationPayload(
        TeachingSupervisionEvaluation $evaluation
    ): array {
        $evaluation->loadMissing('scores.formItem');

        return [
            'id' => $evaluation->id,
            'status' => $evaluation->status,
            'status_label' => $evaluation->status_label,
            'suggestion' => $evaluation->suggestion,
            'submitted_at' => optional($evaluation->submitted_at)->toIso8601String(),
            'updated_at' => optional($evaluation->updated_at)->toIso8601String(),
            'scores' => $evaluation->scores
                ->map(fn (TeachingSupervisionEvaluationScore $score) => [
                    'form_item_id' => $score->form_item_id,
                    'score' => $score->score,
                    'note' => $score->note,
                ])
                ->values()
                ->all(),
        ];
    }

    private function evaluationContext(
        User $user,
        TeachingSupervisionAssignment $assignment
    ): array {
        $assignment->loadMissing([
            'cycle.sections.items',
            'submission',
            'team.members.user.teacher',
            'team.members.user.executive',
        ]);

        if ($assignment->status !== 'assigned') {
            throw new AuthorizationException('งานนิเทศนี้ไม่ได้อยู่ในสถานะที่ประเมินได้');
        }

        $member = $assignment->team?->members
            ?->first(fn (TeachingSupervisionTeamMember $item) =>
                $item->is_active
                && (int) $item->user_id === (int) $user->id
            );

        if (! $member) {
            throw new AuthorizationException('คุณไม่ได้เป็นสมาชิกของชุดคณะกรรมการนี้');
        }

        if (! $member->can_evaluate) {
            throw new AuthorizationException(
                'ตำแหน่งของคุณสามารถติดตามข้อมูลได้ แต่ไม่มีสิทธิ์ให้คะแนน'
            );
        }

        $submission = $assignment->submission;

        if (! $submission) {
            throw ValidationException::withMessages([
                'submission' => 'ครูยังไม่ได้ส่งข้อมูลรับการนิเทศ',
            ]);
        }

        if (! in_array($submission->status, ['submitted', 'in_review'], true)) {
            throw ValidationException::withMessages([
                'submission' => 'รายการนี้ไม่ได้อยู่ในสถานะที่เปิดให้ประเมิน',
            ]);
        }

        $this->assertEvaluationWindowOpen($assignment);

        return [$member, $submission];
    }

    private function assertEvaluationWindowOpen(
        TeachingSupervisionAssignment $assignment
    ): void {
        $cycle = $assignment->cycle;

        if ($cycle?->status !== 'evaluation_open') {
            throw ValidationException::withMessages([
                'evaluation' => 'รอบนิเทศนี้ไม่ได้อยู่ในช่วงเปิดประเมิน',
            ]);
        }

        $today = Carbon::now(config('app.timezone', 'Asia/Bangkok'))->startOfDay();
        $start = $cycle?->evaluation_start_date?->copy()->startOfDay();
        $end = $cycle?->evaluation_end_date?->copy()->endOfDay();

        if ($start && $today->lt($start)) {
            throw ValidationException::withMessages([
                'evaluation' => 'ยังไม่ถึงช่วงเวลาประเมิน',
            ]);
        }

        if ($end && $today->gt($end)) {
            throw ValidationException::withMessages([
                'evaluation' => 'พ้นกำหนดประเมินแล้ว',
            ]);
        }
    }

    private function activeFormItems(
        TeachingSupervisionAssignment $assignment
    ): Collection {
        $items = ($assignment->cycle?->sections ?? collect())
            ->where('is_active', true)
            ->sortBy(fn ($section) => sprintf(
                '%06d|%06d',
                (int) $section->sort_order,
                (int) $section->id
            ))
            ->flatMap(function ($section) {
                return ($section->items ?? collect())
                    ->where('is_active', true)
                    ->sortBy(fn (TeachingSupervisionFormItem $item) => sprintf(
                        '%06d|%06d',
                        (int) $item->sort_order,
                        (int) $item->id
                    ));
            })
            ->values();

        if ($items->isEmpty()) {
            throw ValidationException::withMessages([
                'evaluation' => 'รอบนิเทศนี้ยังไม่มีรายการแบบประเมิน',
            ]);
        }

        return $items;
    }

    private function assertSubmittedItemIdsBelongToForm(
        Collection $items,
        array $scores
    ): void {
        $validIds = $items->pluck('id')->map(fn ($id) => (int) $id);
        $submittedIds = collect($scores)
            ->pluck('form_item_id')
            ->map(fn ($id) => (int) $id);

        $invalidIds = $submittedIds->diff($validIds);

        if ($invalidIds->isNotEmpty()) {
            throw ValidationException::withMessages([
                'scores' => 'พบรายการคะแนนที่ไม่อยู่ในแบบประเมินของรอบนี้',
            ]);
        }
    }

    private function assertEvaluationComplete(
        Collection $items,
        TeachingSupervisionEvaluation $evaluation
    ): void {
        $scoreMap = $evaluation->scores->keyBy('form_item_id');
        $minScore = (int) config('smartcare.teaching_supervision.score.min', 1);
        $maxScore = (int) config('smartcare.teaching_supervision.score.max', 5);
        $errors = [];

        foreach ($items as $item) {
            $score = $scoreMap->get($item->id);
            $value = $score?->score;

            if ($value === null) {
                $errors["scores.{$item->id}"] = [
                    "กรุณาให้คะแนนข้อ {$this->itemLabel($item)}",
                ];
                continue;
            }

            if ($value < $minScore || $value > $maxScore) {
                $errors["scores.{$item->id}"] = [
                    "คะแนนข้อ {$this->itemLabel($item)} ไม่ถูกต้อง",
                ];
            }

            if (
                $item->requires_note
                && ! filled($item->teacher_evidence_key)
                && ! filled($score?->note)
            ) {
                $errors["notes.{$item->id}"] = [
                    $item->note_label
                        ?: "กรุณาระบุข้อความประกอบข้อ {$this->itemLabel($item)}",
                ];
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function syncSubmissionEvaluationStatus(
        TeachingSupervisionSubmission $submission,
        int $teamId
    ): void {
        $requiredMemberIds = TeachingSupervisionTeamMember::query()
            ->where('team_id', $teamId)
            ->where('is_active', true)
            ->whereIn('member_role', [
                TeachingSupervisionTeamMember::ROLE_CHAIR,
                TeachingSupervisionTeamMember::ROLE_MEMBER,
            ])
            ->pluck('id');

        $submittedCount = TeachingSupervisionEvaluation::query()
            ->where('submission_id', $submission->id)
            ->whereIn('team_member_id', $requiredMemberIds)
            ->where('status', 'submitted')
            ->count();

        $allSubmitted = $requiredMemberIds->isNotEmpty()
            && $submittedCount >= $requiredMemberIds->count();

        $submission->forceFill([
            'status' => $allSubmitted ? 'evaluated' : 'in_review',
        ])->save();
    }

    private function evaluatorName(
        TeachingSupervisionTeamMember $member
    ): string {
        $user = $member->user;

        return $user?->executive?->full_name
            ?: $user?->teacher?->full_name
            ?: $user?->name
            ?: 'ไม่ระบุชื่อผู้ประเมิน';
    }

    private function itemLabel(TeachingSupervisionFormItem $item): string
    {
        return filled($item->item_no)
            ? (string) $item->item_no
            : (string) $item->id;
    }

    private function nullableTrim(?string $value): ?string
    {
        $value = is_string($value) ? trim($value) : null;

        return $value === '' ? null : $value;
    }
}
