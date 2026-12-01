<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\AcademicYear;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AcademicYearController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:academic-years.view')->only(['index']);
        $this->middleware('permission:academic-years.create')->only(['store', 'storeTerm']);
        $this->middleware('permission:academic-years.edit')->only(['update', 'updateTerm', 'setCurrentTerm']);
        $this->middleware('permission:academic-years.delete')->only(['destroy', 'destroyTerm']);
    }

    public function index(Request $request)
    {
        $academicYears = AcademicYear::query()
            ->with([
                'terms' => function ($query) {
                    $query->orderBy('term');
                },
            ])
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name_th', 'like', "%{$search}%")
                        ->orWhere('name_en', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('name_th')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('AcademicYears/Index', [
            'academicYears' => $academicYears,
            'filters' => [
                'search' => $request->search,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name_th' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $validated['is_active'] = $request->boolean('is_active');

        AcademicYear::create($validated);

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'เพิ่มปีการศึกษาเรียบร้อยแล้ว');
    }

    public function update(Request $request, AcademicYear $academicYear)
    {
        $validated = $request->validate([
            'name_th' => ['required', 'string', 'max:255'],
            'name_en' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $validated['is_active'] = $request->boolean('is_active');

        $academicYear->update($validated);

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'แก้ไขปีการศึกษาเรียบร้อยแล้ว');
    }

    public function destroy(AcademicYear $academicYear)
    {
        $academicYear->delete();

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'ลบปีการศึกษาเรียบร้อยแล้ว');
    }

    public function storeTerm(Request $request, AcademicYear $academicYear)
    {
        $validated = $request->validate([
            'term' => [
                'required',
                'integer',
                'min:1',
                'max:3',
                'unique:academic_terms,term,NULL,id,academic_year_id,' . $academicYear->id,
            ],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_current' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $validated['academic_year_id'] = $academicYear->id;
        $validated['is_current'] = $request->boolean('is_current');
        $validated['is_active'] = $request->boolean('is_active');

        if ($validated['is_current']) {
            AcademicTerm::query()->update(['is_current' => false]);
        }

        AcademicTerm::create($validated);

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'เพิ่มภาคเรียนเรียบร้อยแล้ว');
    }

    public function updateTerm(Request $request, AcademicTerm $academicTerm)
    {
        $validated = $request->validate([
            'term' => [
                'required',
                'integer',
                'min:1',
                'max:3',
                'unique:academic_terms,term,' . $academicTerm->id . ',id,academic_year_id,' . $academicTerm->academic_year_id,
            ],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_current' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $validated['is_current'] = $request->boolean('is_current');
        $validated['is_active'] = $request->boolean('is_active');

        if ($validated['is_current']) {
            AcademicTerm::query()
                ->where('id', '!=', $academicTerm->id)
                ->update(['is_current' => false]);
        }

        $academicTerm->update($validated);

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'แก้ไขภาคเรียนเรียบร้อยแล้ว');
    }

    public function destroyTerm(AcademicTerm $academicTerm)
    {
        $academicTerm->delete();

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'ลบภาคเรียนเรียบร้อยแล้ว');
    }

    public function setCurrentTerm(AcademicTerm $academicTerm)
    {
        AcademicTerm::query()->update(['is_current' => false]);

        $academicTerm->update([
            'is_current' => true,
            'is_active' => true,
        ]);

        return redirect()
            ->route('admin.academic-years.index')
            ->with('success', 'ตั้งค่าภาคเรียนปัจจุบันเรียบร้อยแล้ว');
    }
}
