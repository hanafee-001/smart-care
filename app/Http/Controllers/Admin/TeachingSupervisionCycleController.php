<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\TeachingSupervisionCycle;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TeachingSupervisionCycleController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'academic_term_id' => ['nullable', 'integer', 'exists:academic_terms,id'],
            'status' => [
                'nullable',
                'string',
                Rule::in(array_keys($this->cycleStatuses())),
            ],
        ]);

        $cycles = TeachingSupervisionCycle::query()
            ->with([
                'academicTerm.academicYear',
            ])
            ->withCount([
                'sections',
                'teams',
                'assignments',
            ])
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery
                        ->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhereHas('academicTerm.academicYear', function ($yearQuery) use ($search) {
                            $yearQuery
                                ->where('name_th', 'like', "%{$search}%")
                                ->orWhere('name_en', 'like', "%{$search}%");
                        });
                });
            })
            ->when(
                $filters['academic_term_id'] ?? null,
                fn($query, $academicTermId) => $query->where('academic_term_id', $academicTermId)
            )
            ->when(
                $filters['status'] ?? null,
                fn($query, $status) => $query->where('status', $status)
            )
            ->latest('id')
            ->paginate(10);

            // $cycles->withQueryString();
            $cycles->appends(
                array_filter(
                    $filters,
                    fn ($value) => $value !== null && $value !== ''
                )
            );

        $academicTerms = AcademicTerm::query()
            ->with('academicYear')
            ->join(
                'academic_years',
                'academic_years.id',
                '=',
                'academic_terms.academic_year_id'
            )
            ->where('academic_terms.is_active', true)
            ->select('academic_terms.*')
            ->orderByDesc('academic_years.name_th')
            ->orderByDesc('academic_terms.term')
            ->get()
            ->map(function (AcademicTerm $term) {
                return [
                    'id' => $term->id,
                    'label' => $this->academicTermLabel($term),
                    'is_current' => (bool) $term->is_current,
                    'start_date' => optional($term->start_date)->toDateString(),
                    'end_date' => optional($term->end_date)->toDateString(),
                ];
            })
            ->values();

        return Inertia::render('TeachingSupervision/Index', [
            'cycles' => $cycles,
            'academicTerms' => $academicTerms,
            'cycleStatuses' => $this->cycleStatusOptions(),
            'filters' => [
                'search' => $filters['search'] ?? null,
                'academic_term_id' => $filters['academic_term_id'] ?? null,
                'status' => $filters['status'] ?? null,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateCycle($request);

        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;

        TeachingSupervisionCycle::create($validated);

        return redirect()
            ->route('admin.teaching-supervision.index')
            ->with('success', 'เพิ่มรอบนิเทศเรียบร้อยแล้ว');
    }

    public function update(
        Request $request,
        TeachingSupervisionCycle $teachingSupervisionCycle
    ) {
        $validated = $this->validateCycle($request);

        $hasRelatedData = $teachingSupervisionCycle->sections()->exists()
            || $teachingSupervisionCycle->teams()->exists()
            || $teachingSupervisionCycle->assignments()->exists();

        if (
            $hasRelatedData
            && (int) $validated['academic_term_id'] !== (int) $teachingSupervisionCycle->academic_term_id
        ) {
            return back()->with(
                'error',
                'ไม่สามารถเปลี่ยนภาคเรียนได้ เนื่องจากรอบนิเทศนี้มีข้อมูลที่เกี่ยวข้องแล้ว'
            );
        }

        $validated['updated_by'] = $request->user()->id;

        $teachingSupervisionCycle->update($validated);

        return redirect()
            ->route('admin.teaching-supervision.index')
            ->with('success', 'แก้ไขรอบนิเทศเรียบร้อยแล้ว');
    }

    public function destroy(TeachingSupervisionCycle $teachingSupervisionCycle)
    {
        $teachingSupervisionCycle->loadCount([
            'sections',
            'teams',
            'assignments',
        ]);

        if ($teachingSupervisionCycle->status !== 'draft') {
            return back()->with(
                'error',
                'ลบได้เฉพาะรอบนิเทศที่ยังอยู่ในสถานะร่างเท่านั้น'
            );
        }

        if (
            $teachingSupervisionCycle->sections_count > 0
            || $teachingSupervisionCycle->teams_count > 0
            || $teachingSupervisionCycle->assignments_count > 0
        ) {
            return back()->with(
                'error',
                'ไม่สามารถลบรอบนิเทศนี้ได้ เนื่องจากมีแบบประเมิน ชุดกรรมการ หรือรายชื่อครูที่เกี่ยวข้องแล้ว'
            );
        }

        $teachingSupervisionCycle->delete();

        return redirect()
            ->route('admin.teaching-supervision.index')
            ->with('success', 'ลบรอบนิเทศเรียบร้อยแล้ว');
    }

    private function validateCycle(Request $request): array
    {
        $validator = Validator::make($request->all(), [
            'academic_term_id' => [
                'required',
                'integer',
                Rule::exists('academic_terms', 'id')->where(
                    fn($query) => $query->where('is_active', true)
                ),
            ],
            'name' => ['required', 'string', 'max:255'],
            'submission_start_date' => [
                'nullable',
                'required_with:submission_end_date',
                'date',
            ],
            'submission_end_date' => [
                'nullable',
                'required_with:submission_start_date',
                'date',
                'after_or_equal:submission_start_date',
            ],
            'evaluation_start_date' => [
                'nullable',
                'required_with:evaluation_end_date',
                'date',
            ],
            'evaluation_end_date' => [
                'nullable',
                'required_with:evaluation_start_date',
                'date',
                'after_or_equal:evaluation_start_date',
            ],
            'status' => [
                'required',
                'string',
                Rule::in(array_keys($this->cycleStatuses())),
            ],
            'description' => ['nullable', 'string', 'max:5000'],
        ], [
            'academic_term_id.required' => 'กรุณาเลือกภาคเรียน',
            'academic_term_id.exists' => 'ภาคเรียนที่เลือกไม่ถูกต้องหรือถูกปิดใช้งานแล้ว',
            'name.required' => 'กรุณากรอกชื่อรอบนิเทศ',
            'submission_start_date.required_with' => 'กรุณาระบุวันเริ่มส่งข้อมูล',
            'submission_end_date.required_with' => 'กรุณาระบุวันสิ้นสุดการส่งข้อมูล',
            'submission_end_date.after_or_equal' => 'วันสิ้นสุดการส่งข้อมูลต้องไม่ก่อนวันเริ่มส่งข้อมูล',
            'evaluation_start_date.required_with' => 'กรุณาระบุวันเริ่มประเมิน',
            'evaluation_end_date.required_with' => 'กรุณาระบุวันสิ้นสุดการประเมิน',
            'evaluation_end_date.after_or_equal' => 'วันสิ้นสุดการประเมินต้องไม่ก่อนวันเริ่มประเมิน',
            'status.required' => 'กรุณาเลือกสถานะรอบนิเทศ',
            'status.in' => 'สถานะรอบนิเทศไม่ถูกต้อง',
        ]);

        $validator->after(function ($validator) use ($request) {
            $submissionEnd = $request->input('submission_end_date');
            $evaluationStart = $request->input('evaluation_start_date');

            if (
                $submissionEnd
                && $evaluationStart
                && !$validator->errors()->has('submission_end_date')
                && !$validator->errors()->has('evaluation_start_date')
                && Carbon::parse($evaluationStart)->lt(Carbon::parse($submissionEnd))
            ) {
                $validator->errors()->add(
                    'evaluation_start_date',
                    'วันเริ่มประเมินต้องไม่ก่อนวันสิ้นสุดการส่งข้อมูล'
                );
            }

            $status = $request->input('status');

            if (
                in_array($status, ['submission_open', 'evaluation_open', 'completed', 'closed'], true)
                && (!$request->filled('submission_start_date') || !$request->filled('submission_end_date'))
            ) {
                $validator->errors()->add(
                    'submission_start_date',
                    'สถานะนี้ต้องกำหนดช่วงเวลาส่งข้อมูลให้ครบ'
                );
            }

            if (
                in_array($status, ['evaluation_open', 'completed', 'closed'], true)
                && (!$request->filled('evaluation_start_date') || !$request->filled('evaluation_end_date'))
            ) {
                $validator->errors()->add(
                    'evaluation_start_date',
                    'สถานะนี้ต้องกำหนดช่วงเวลาประเมินให้ครบ'
                );
            }
        });

        return $validator->validate();
    }

    private function cycleStatuses(): array
    {
        return config('smartcare.teaching_supervision.cycle_statuses', []);
    }

    private function cycleStatusOptions(): array
    {
        return collect($this->cycleStatuses())
            ->map(fn($item, $value) => [
                'value' => $value,
                'label' => $item['label'] ?? $value,
            ])
            ->values()
            ->all();
    }

    private function academicTermLabel(AcademicTerm $term): string
    {
        $year = $term->academicYear?->name_th ?? '-';

        if ((int) $term->term === 3) {
            return "ภาคฤดูร้อน ปีการศึกษา {$year}";
        }

        return "ภาคเรียนที่ {$term->term} ปีการศึกษา {$year}";
    }
}
