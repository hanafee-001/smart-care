<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TeachingSupervisionCycle;
use App\Models\TeachingSupervisionFormItem;
use App\Models\TeachingSupervisionFormSection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TeachingSupervisionFormController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'cycle_id' => [
                'nullable',
                'integer',
                'exists:teaching_supervision_cycles,id',
            ],
        ]);

        $cycles = TeachingSupervisionCycle::query()
            ->with('academicTerm.academicYear')
            ->withCount('sections')
            ->latest('id')
            ->get();

        $selectedCycleId = $validated['cycle_id'] ?? null;

        if (!$selectedCycleId) {
            $selectedCycleId = $cycles
                ->first(fn (TeachingSupervisionCycle $cycle) => $cycle->status === 'draft')
                ?->id
                ?? $cycles->first()?->id;
        }

        $selectedCycle = null;

        if ($selectedCycleId) {
            $selectedCycle = TeachingSupervisionCycle::query()
                ->with([
                    'academicTerm.academicYear',
                    'sections' => fn ($query) => $query
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                    'sections.items' => fn ($query) => $query
                        ->orderBy('sort_order')
                        ->orderBy('id'),
                ])
                ->find($selectedCycleId);
        }

        $cycleOptions = $cycles
            ->map(fn (TeachingSupervisionCycle $cycle) => [
                'id' => $cycle->id,
                'label' => $this->cycleLabel($cycle),
                'status' => $cycle->status,
                'status_label' => $cycle->status_label,
                'sections_count' => (int) $cycle->sections_count,
            ])
            ->values();

        $sourceCycles = $cycles
            ->filter(fn (TeachingSupervisionCycle $cycle) =>
                (int) $cycle->id !== (int) $selectedCycleId
                && (int) $cycle->sections_count > 0
            )
            ->map(fn (TeachingSupervisionCycle $cycle) => [
                'id' => $cycle->id,
                'label' => $this->cycleLabel($cycle),
                'status_label' => $cycle->status_label,
                'sections_count' => (int) $cycle->sections_count,
            ])
            ->values();

        return Inertia::render('TeachingSupervision/Forms', [
            'cycles' => $cycleOptions,
            'selectedCycle' => $selectedCycle
                ? $this->selectedCyclePayload($selectedCycle)
                : null,
            'sourceCycles' => $sourceCycles,
        ]);
    }

    public function seedDefault(TeachingSupervisionCycle $teachingSupervisionCycle)
    {
        if ($response = $this->ensureCycleEditable($teachingSupervisionCycle)) {
            return $response;
        }

        if ($teachingSupervisionCycle->sections()->exists()) {
            return back()->with(
                'error',
                'รอบนิเทศนี้มีแบบประเมินอยู่แล้ว จึงไม่สามารถสร้างแบบเริ่มต้นซ้ำได้'
            );
        }

        DB::transaction(function () use ($teachingSupervisionCycle) {
            foreach ($this->defaultFormTemplate() as $sectionIndex => $sectionData) {
                $section = $teachingSupervisionCycle->sections()->create([
                    'title' => $sectionData['title'],
                    'description' => $sectionData['description'] ?? null,
                    'sort_order' => ($sectionIndex + 1) * 10,
                    'is_active' => true,
                ]);

                foreach ($sectionData['items'] as $itemIndex => $itemData) {
                    $section->items()->create([
                        'item_no' => (string) $itemData['item_no'],
                        'description' => $itemData['description'],
                        'requires_note' => (bool) ($itemData['requires_note'] ?? false),
                        'note_label' => $itemData['note_label'] ?? null,
                        'teacher_evidence_key' => $itemData['teacher_evidence_key'] ?? null,
                        'weight' => 1,
                        'sort_order' => ($itemIndex + 1) * 10,
                        'is_active' => true,
                    ]);
                }
            }
        });

        return back()->with('success', 'สร้างแบบประเมินเริ่มต้นเรียบร้อยแล้ว');
    }

    public function copyFromCycle(
        Request $request,
        TeachingSupervisionCycle $teachingSupervisionCycle
    ) {
        if ($response = $this->ensureCycleEditable($teachingSupervisionCycle)) {
            return $response;
        }

        if ($teachingSupervisionCycle->sections()->exists()) {
            return back()->with(
                'error',
                'กรุณาลบหัวข้อแบบประเมินของรอบนี้ให้หมดก่อนคัดลอกจากรอบอื่น'
            );
        }

        $validated = $request->validate([
            'source_cycle_id' => [
                'required',
                'integer',
                'exists:teaching_supervision_cycles,id',
            ],
        ], [
            'source_cycle_id.required' => 'กรุณาเลือกรอบต้นทาง',
            'source_cycle_id.exists' => 'ไม่พบรอบนิเทศต้นทางที่เลือก',
        ]);

        if ((int) $validated['source_cycle_id'] === (int) $teachingSupervisionCycle->id) {
            return back()->with('error', 'ไม่สามารถคัดลอกแบบประเมินจากรอบเดียวกันได้');
        }

        $sourceCycle = TeachingSupervisionCycle::query()
            ->with([
                'sections' => fn ($query) => $query
                    ->orderBy('sort_order')
                    ->orderBy('id'),
                'sections.items' => fn ($query) => $query
                    ->orderBy('sort_order')
                    ->orderBy('id'),
            ])
            ->findOrFail($validated['source_cycle_id']);

        if ($sourceCycle->sections->isEmpty()) {
            return back()->with('error', 'รอบต้นทางยังไม่มีแบบประเมินให้คัดลอก');
        }

        DB::transaction(function () use ($sourceCycle, $teachingSupervisionCycle) {
            foreach ($sourceCycle->sections as $section) {
                $newSection = $teachingSupervisionCycle->sections()->create([
                    'title' => $section->title,
                    'description' => $section->description,
                    'sort_order' => $section->sort_order,
                    'is_active' => $section->is_active,
                ]);

                foreach ($section->items as $item) {
                    $newSection->items()->create([
                        'item_no' => $item->item_no,
                        'description' => $item->description,
                        'requires_note' => $item->requires_note,
                        'note_label' => $item->note_label,
                        'teacher_evidence_key' => $item->teacher_evidence_key,
                        'weight' => $item->weight,
                        'sort_order' => $item->sort_order,
                        'is_active' => $item->is_active,
                    ]);
                }
            }
        });

        return back()->with('success', 'คัดลอกแบบประเมินเรียบร้อยแล้ว');
    }

    public function storeSection(
        Request $request,
        TeachingSupervisionCycle $teachingSupervisionCycle
    ) {
        if ($response = $this->ensureCycleEditable($teachingSupervisionCycle)) {
            return $response;
        }

        $validated = $this->validateSection($request, $teachingSupervisionCycle);

        $validated['sort_order'] = ((int) $teachingSupervisionCycle
            ->sections()
            ->max('sort_order')) + 10;

        $validated['is_active'] = $request->boolean('is_active');

        $teachingSupervisionCycle->sections()->create($validated);

        return back()->with('success', 'เพิ่มหัวข้อแบบประเมินเรียบร้อยแล้ว');
    }

    public function updateSection(
        Request $request,
        TeachingSupervisionFormSection $teachingSupervisionFormSection
    ) {
        $teachingSupervisionFormSection->load('cycle');

        if ($response = $this->ensureCycleEditable($teachingSupervisionFormSection->cycle)) {
            return $response;
        }

        $validated = $this->validateSection(
            $request,
            $teachingSupervisionFormSection->cycle,
            $teachingSupervisionFormSection
        );

        $validated['is_active'] = $request->boolean('is_active');

        $teachingSupervisionFormSection->update($validated);

        return back()->with('success', 'แก้ไขหัวข้อแบบประเมินเรียบร้อยแล้ว');
    }

    public function destroySection(
        TeachingSupervisionFormSection $teachingSupervisionFormSection
    ) {
        $teachingSupervisionFormSection->load('cycle');

        if ($response = $this->ensureCycleEditable($teachingSupervisionFormSection->cycle)) {
            return $response;
        }

        if ($teachingSupervisionFormSection->items()->whereHas('scores')->exists()) {
            return back()->with(
                'error',
                'ไม่สามารถลบหัวข้อนี้ได้ เนื่องจากมีคะแนนประเมินอ้างอิงอยู่แล้ว'
            );
        }

        $teachingSupervisionFormSection->delete();
        $this->normalizeSectionOrder($teachingSupervisionFormSection->cycle_id);

        return back()->with('success', 'ลบหัวข้อแบบประเมินเรียบร้อยแล้ว');
    }

    public function moveSection(
        Request $request,
        TeachingSupervisionFormSection $teachingSupervisionFormSection
    ) {
        $teachingSupervisionFormSection->load('cycle');

        if ($response = $this->ensureCycleEditable($teachingSupervisionFormSection->cycle)) {
            return $response;
        }

        $validated = $request->validate([
            'direction' => ['required', Rule::in(['up', 'down'])],
        ]);

        $this->normalizeSectionOrder($teachingSupervisionFormSection->cycle_id);
        $teachingSupervisionFormSection->refresh();

        $neighborQuery = TeachingSupervisionFormSection::query()
            ->where('cycle_id', $teachingSupervisionFormSection->cycle_id);

        if ($validated['direction'] === 'up') {
            $neighborQuery
                ->where('sort_order', '<', $teachingSupervisionFormSection->sort_order)
                ->orderByDesc('sort_order');
        } else {
            $neighborQuery
                ->where('sort_order', '>', $teachingSupervisionFormSection->sort_order)
                ->orderBy('sort_order');
        }

        $neighbor = $neighborQuery->first();

        if ($neighbor) {
            DB::transaction(function () use ($teachingSupervisionFormSection, $neighbor) {
                $currentOrder = $teachingSupervisionFormSection->sort_order;
                $teachingSupervisionFormSection->update([
                    'sort_order' => $neighbor->sort_order,
                ]);
                $neighbor->update(['sort_order' => $currentOrder]);
            });
        }

        return back();
    }

    public function storeItem(
        Request $request,
        TeachingSupervisionFormSection $teachingSupervisionFormSection
    ) {
        $teachingSupervisionFormSection->load('cycle');

        if ($response = $this->ensureCycleEditable($teachingSupervisionFormSection->cycle)) {
            return $response;
        }

        $validated = $this->validateItem($request, $teachingSupervisionFormSection);
        $validated['requires_note'] = $request->boolean('requires_note');
        $validated['is_active'] = $request->boolean('is_active');
        $validated['note_label'] = $validated['requires_note']
            ? ($validated['note_label'] ?? null)
            : null;
        $validated['sort_order'] = ((int) $teachingSupervisionFormSection
            ->items()
            ->max('sort_order')) + 10;

        $teachingSupervisionFormSection->items()->create($validated);

        return back()->with('success', 'เพิ่มรายการประเมินเรียบร้อยแล้ว');
    }

    public function updateItem(
        Request $request,
        TeachingSupervisionFormItem $teachingSupervisionFormItem
    ) {
        $teachingSupervisionFormItem->load('section.cycle');
        $section = $teachingSupervisionFormItem->section;

        if ($response = $this->ensureCycleEditable($section->cycle)) {
            return $response;
        }

        $validated = $this->validateItem(
            $request,
            $section,
            $teachingSupervisionFormItem
        );
        $validated['requires_note'] = $request->boolean('requires_note');
        $validated['is_active'] = $request->boolean('is_active');
        $validated['note_label'] = $validated['requires_note']
            ? ($validated['note_label'] ?? null)
            : null;

        $teachingSupervisionFormItem->update($validated);

        return back()->with('success', 'แก้ไขรายการประเมินเรียบร้อยแล้ว');
    }

    public function destroyItem(
        TeachingSupervisionFormItem $teachingSupervisionFormItem
    ) {
        $teachingSupervisionFormItem->load('section.cycle');

        if ($response = $this->ensureCycleEditable(
            $teachingSupervisionFormItem->section->cycle
        )) {
            return $response;
        }

        if ($teachingSupervisionFormItem->scores()->exists()) {
            return back()->with(
                'error',
                'ไม่สามารถลบรายการนี้ได้ เนื่องจากมีคะแนนประเมินอ้างอิงอยู่แล้ว'
            );
        }

        $sectionId = $teachingSupervisionFormItem->section_id;
        $teachingSupervisionFormItem->delete();
        $this->normalizeItemOrder($sectionId);

        return back()->with('success', 'ลบรายการประเมินเรียบร้อยแล้ว');
    }

    public function moveItem(
        Request $request,
        TeachingSupervisionFormItem $teachingSupervisionFormItem
    ) {
        $teachingSupervisionFormItem->load('section.cycle');

        if ($response = $this->ensureCycleEditable(
            $teachingSupervisionFormItem->section->cycle
        )) {
            return $response;
        }

        $validated = $request->validate([
            'direction' => ['required', Rule::in(['up', 'down'])],
        ]);

        $this->normalizeItemOrder($teachingSupervisionFormItem->section_id);
        $teachingSupervisionFormItem->refresh();

        $neighborQuery = TeachingSupervisionFormItem::query()
            ->where('section_id', $teachingSupervisionFormItem->section_id);

        if ($validated['direction'] === 'up') {
            $neighborQuery
                ->where('sort_order', '<', $teachingSupervisionFormItem->sort_order)
                ->orderByDesc('sort_order');
        } else {
            $neighborQuery
                ->where('sort_order', '>', $teachingSupervisionFormItem->sort_order)
                ->orderBy('sort_order');
        }

        $neighbor = $neighborQuery->first();

        if ($neighbor) {
            DB::transaction(function () use ($teachingSupervisionFormItem, $neighbor) {
                $currentOrder = $teachingSupervisionFormItem->sort_order;
                $teachingSupervisionFormItem->update([
                    'sort_order' => $neighbor->sort_order,
                ]);
                $neighbor->update(['sort_order' => $currentOrder]);
            });
        }

        return back();
    }

    private function validateSection(
        Request $request,
        TeachingSupervisionCycle $cycle,
        ?TeachingSupervisionFormSection $section = null
    ): array {
        return $request->validate([
            'title' => [
                'required',
                'string',
                'max:255',
                Rule::unique('teaching_supervision_form_sections', 'title')
                    ->where(fn ($query) => $query->where('cycle_id', $cycle->id))
                    ->ignore($section?->id),
            ],
            'description' => ['nullable', 'string', 'max:5000'],
            'is_active' => ['boolean'],
        ], [
            'title.required' => 'กรุณากรอกชื่อหัวข้อแบบประเมิน',
            'title.unique' => 'ชื่อหัวข้อนี้มีอยู่แล้วในรอบนิเทศที่เลือก',
        ]);
    }

    private function validateItem(
        Request $request,
        TeachingSupervisionFormSection $section,
        ?TeachingSupervisionFormItem $item = null
    ): array {
        return $request->validate([
            'item_no' => [
                'required',
                'string',
                'max:30',
                Rule::unique('teaching_supervision_form_items', 'item_no')
                    ->where(fn ($query) => $query->where('section_id', $section->id))
                    ->ignore($item?->id),
            ],
            'description' => ['required', 'string', 'max:5000'],
            'requires_note' => ['boolean'],
            'note_label' => [
                'nullable',
                'string',
                'max:255',
                Rule::requiredIf($request->boolean('requires_note')),
            ],
            'weight' => ['required', 'numeric', 'min:0.01', 'max:999.99'],
            'is_active' => ['boolean'],
        ], [
            'item_no.required' => 'กรุณาระบุเลขข้อ',
            'item_no.unique' => 'เลขข้อนี้มีอยู่แล้วภายในหัวข้อเดียวกัน',
            'description.required' => 'กรุณากรอกรายการประเมิน',
            'note_label.required' => 'กรุณาระบุชื่อช่องข้อความเพิ่มเติม',
            'weight.required' => 'กรุณาระบุน้ำหนักคะแนน',
            'weight.min' => 'น้ำหนักคะแนนต้องมากกว่า 0',
        ]);
    }

    private function ensureCycleEditable(TeachingSupervisionCycle $cycle)
    {
        if ($cycle->status !== 'draft') {
            return back()->with(
                'error',
                'แบบประเมินถูกล็อกแล้ว เนื่องจากรอบนิเทศไม่ได้อยู่ในสถานะร่าง'
            );
        }

        $hasEvaluation = $cycle->assignments()
            ->whereHas('submission.evaluations')
            ->exists();

        if ($hasEvaluation) {
            return back()->with(
                'error',
                'ไม่สามารถแก้ไขแบบประเมินได้ เนื่องจากมีการบันทึกผลประเมินแล้ว'
            );
        }

        return null;
    }

    private function normalizeSectionOrder(int $cycleId): void
    {
        TeachingSupervisionFormSection::query()
            ->where('cycle_id', $cycleId)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->each(function (TeachingSupervisionFormSection $section, int $index) {
                $section->update(['sort_order' => ($index + 1) * 10]);
            });
    }

    private function normalizeItemOrder(int $sectionId): void
    {
        TeachingSupervisionFormItem::query()
            ->where('section_id', $sectionId)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->each(function (TeachingSupervisionFormItem $item, int $index) {
                $item->update(['sort_order' => ($index + 1) * 10]);
            });
    }

    private function selectedCyclePayload(TeachingSupervisionCycle $cycle): array
    {
        $hasEvaluation = $cycle->assignments()
            ->whereHas('submission.evaluations')
            ->exists();

        return [
            'id' => $cycle->id,
            'name' => $cycle->name,
            'status' => $cycle->status,
            'status_label' => $cycle->status_label,
            'academic_term_label' => $this->academicTermLabel($cycle),
            'is_form_locked' => $cycle->status !== 'draft' || $hasEvaluation,
            'sections' => $cycle->sections
                ->map(fn (TeachingSupervisionFormSection $section) => [
                    'id' => $section->id,
                    'title' => $section->title,
                    'description' => $section->description,
                    'sort_order' => $section->sort_order,
                    'is_active' => (bool) $section->is_active,
                    'items' => $section->items
                        ->map(fn (TeachingSupervisionFormItem $item) => [
                            'id' => $item->id,
                            'item_no' => $item->item_no,
                            'description' => $item->description,
                            'requires_note' => (bool) $item->requires_note,
                            'note_label' => $item->note_label,
                            'teacher_evidence_key' => $item->teacher_evidence_key,
                            'weight' => (float) $item->weight,
                            'sort_order' => $item->sort_order,
                            'is_active' => (bool) $item->is_active,
                        ])
                        ->values(),
                ])
                ->values(),
        ];
    }

    private function cycleLabel(TeachingSupervisionCycle $cycle): string
    {
        return $cycle->name . ' — ' . $this->academicTermLabel($cycle);
    }

    private function academicTermLabel(TeachingSupervisionCycle $cycle): string
    {
        $term = $cycle->academicTerm;
        $year = $term?->academicYear?->name_th ?? '-';

        if ((int) $term?->term === 3) {
            return "ภาคฤดูร้อน ปีการศึกษา {$year}";
        }

        return "ภาคเรียนที่ {$term?->term} ปีการศึกษา {$year}";
    }

    private function defaultFormTemplate(): array
    {
        return [
            [
                'title' => 'ด้านแผนการจัดการเรียนรู้',
                'items' => [
                    [
                        'item_no' => '1',
                        'description' => 'วิเคราะห์และออกแบบแผนการจัดการเรียนรู้ตรงตามหลักสูตรรายวิชา',
                    ],
                    [
                        'item_no' => '2',
                        'description' => 'มีการทบทวนความรู้ ทักษะ หรือประสบการณ์เดิม เช่น การใช้คำถาม แบบฝึก หรือกิจกรรม',
                    ],
                    [
                        'item_no' => '3',
                        'description' => 'ออกแบบงานหรือกิจกรรมการเรียนรู้ให้ผู้เรียนสร้างความรู้หรือประสบการณ์ใหม่อย่างเหมาะสมกับวัย สภาพ และบริบทของผู้เรียนและชั้นเรียน',
                    ],
                    [
                        'item_no' => '4',
                        'description' => 'ใช้สื่อการเรียนรู้หรือตัวอย่างประกอบที่หลากหลาย และกระตุ้นให้ผู้เรียนคิด วิเคราะห์ หรือเปรียบเทียบ',
                    ],
                    [
                        'item_no' => '5',
                        'description' => 'ใช้เทคนิควิธีการสอนที่หลากหลายเหมาะสมกับรายวิชา',
                        'requires_note' => false,
                        'note_label' => 'ระบุเทคนิคที่ใช้',
                        'teacher_evidence_key' => 'teaching_methods',
                    ],
                    [
                        'item_no' => '6',
                        'description' => 'ผู้เรียนได้รับการพัฒนาการเรียนรู้ในบรรยากาศชั้นเรียนที่เหมาะสม',
                    ],
                    [
                        'item_no' => '7',
                        'description' => 'ผู้เรียนสามารถกำกับการเรียนรู้และมีการเรียนรู้แบบนำตนเอง',
                    ],
                ],
            ],
            [
                'title' => 'ด้านผลลัพธ์การเรียนรู้',
                'items' => [
                    [
                        'item_no' => '8',
                        'description' => 'มีเครื่องมือวัดผลที่หลากหลายอย่างน้อย 2 ชนิด',
                        'requires_note' => false,
                        'note_label' => 'ระบุเครื่องมือที่ใช้',
                        'teacher_evidence_key' => 'teaching_tools',
                    ],
                    [
                        'item_no' => '9',
                        'description' => 'ผลงานหรือผลการปฏิบัติเป็นผลลัพธ์ที่เกิดขึ้นจากการจัดการเรียนรู้ของครู',
                    ],
                    [
                        'item_no' => '10',
                        'description' => 'ผลงานหรือผลการปฏิบัติสะท้อนการได้รับการพัฒนาทักษะพื้นฐาน (Basic Skills) ตามวัยและลักษณะของผู้เรียน',
                    ],
                ],
            ],
        ];
    }
}
