<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\EducationLevel;
use App\Models\Program;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProgramController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:programs.view')->only(['index']);
        $this->middleware('permission:programs.create')->only(['store']);
        $this->middleware('permission:programs.edit')->only(['update']);
        $this->middleware('permission:programs.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $search = $request->input('search');

        $programs = Program::query()
            ->with(['department', 'educationLevel'])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name_th', 'like', "%{$search}%")
                        ->orWhere('short_name_th', 'like', "%{$search}%")
                        ->orWhere('name_en', 'like', "%{$search}%")
                        ->orWhere('short_name_en', 'like', "%{$search}%");
                });
            })
            ->orderBy('name_th')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Programs/Index', [
            'programs' => $programs,
            'departments' => Department::query()
                ->where('is_active', true)
                ->orderBy('name_th')
                ->get(['id', 'name_th', 'short_name_th']),
            'educationLevels' => EducationLevel::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(['id', 'name_th', 'short_name_th']),
            'filters' => [
                'search' => $request->search,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'department_id' => ['required', 'exists:departments,id'],
            'education_level_id' => ['required', 'exists:education_levels,id'],

            'code' => ['required', 'string', 'max:20', 'unique:programs,code'],

            'name_th' => ['required', 'string', 'max:255'],
            'short_name_th' => ['nullable', 'string', 'max:50'],

            'name_en' => ['nullable', 'string', 'max:255'],
            'short_name_en' => ['nullable', 'string', 'max:50'],

            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        Program::create($data);

        return back()->with('success', 'เพิ่มข้อมูลสาขาวิชาเรียบร้อยแล้ว');
    }

    public function update(Request $request, Program $program)
    {
        $data = $request->validate([
            'department_id' => ['required', 'exists:departments,id'],
            'education_level_id' => ['required', 'exists:education_levels,id'],

            'code' => ['required', 'string', 'max:20', 'unique:programs,code,' . $program->id],

            'name_th' => ['required', 'string', 'max:255'],
            'short_name_th' => ['nullable', 'string', 'max:50'],

            'name_en' => ['nullable', 'string', 'max:255'],
            'short_name_en' => ['nullable', 'string', 'max:50'],

            'is_active' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $program->update($data);

        return back()->with('success', 'แก้ไขข้อมูลสาขาวิชาเรียบร้อยแล้ว');
    }

    public function destroy(Program $program)
    {
        $program->delete();

        return back()->with('success', 'ลบข้อมูลสาขาวิชาเรียบร้อยแล้ว');
    }
}
