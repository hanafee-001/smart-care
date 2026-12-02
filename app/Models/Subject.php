<?php

namespace App\Models;

use App\Support\SubjectCode;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subject extends Model
{
    use HasFactory;

    protected $fillable = [
        'department_id',
        'education_level_id',
        'subject_code',
        'name_th',
        'short_name_th',
        'name_en',
        'short_name_en',
        'theory_hours',
        'practice_hours',
        'credit',
        'subject_type',
        'is_general',
        'allow_cross_department',
        'status',
        'description',
    ];

    protected $casts = [
        'is_general' => 'boolean',
        'allow_cross_department' => 'boolean',
        'credit' => 'decimal:1',
    ];

    protected $appends = [
        'subject_type_label',
        'status_label',
        'is_active',
        'education_level_from_code_label',
        'vocational_category_code',
        'vocational_category_label',
        'field_code',
        'curriculum_group_code',
        'curriculum_section_label',
        'is_shared_subject',
        'suggested_department_code',
    ];

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function educationLevel()
    {
        return $this->belongsTo(EducationLevel::class);
    }

    public function getIsActiveAttribute()
    {
        return $this->status === 'active';
    }

    public function getSubjectTypeLabelAttribute()
    {
        $labels = config('smartcare.subjects.curriculum_sections', []);

        if (isset($labels[$this->subject_type])) {
            return $labels[$this->subject_type];
        }

        return match ($this->subject_type) {
            'general' => 'วิชาสามัญ (ข้อมูลเดิม)',
            'vocational' => 'วิชาชีพ (ข้อมูลเดิม)',
            'core' => 'วิชาชีพแกน (ข้อมูลเดิม)',
            'elective' => 'วิชาเลือก (ข้อมูลเดิม)',
            'activity' => 'กิจกรรม (ข้อมูลเดิม)',
            default => 'ไม่ระบุหมวดวิชา',
        };
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'active' => 'เปิดใช้',
            'inactive' => 'ปิดใช้',
            'archived' => 'เก็บถาวร',
            default => 'ไม่ระบุ',
        };
    }

    public function getEducationLevelFromCodeLabelAttribute()
    {
        return $this->subjectCodeAnalysis()['education_level_label'];
    }

    public function getVocationalCategoryCodeAttribute()
    {
        return $this->subjectCodeAnalysis()['vocational_category_code'];
    }

    public function getVocationalCategoryLabelAttribute()
    {
        return $this->subjectCodeAnalysis()['vocational_category_label'];
    }

    public function getFieldCodeAttribute()
    {
        return $this->subjectCodeAnalysis()['field_code'];
    }

    public function getCurriculumGroupCodeAttribute()
    {
        return $this->subjectCodeAnalysis()['curriculum_group_code'];
    }

    public function getCurriculumSectionLabelAttribute()
    {
        return $this->subjectCodeAnalysis()['curriculum_section_label'];
    }

    public function getIsSharedSubjectAttribute()
    {
        return $this->subjectCodeAnalysis()['is_shared_subject'];
    }

    public function getSuggestedDepartmentCodeAttribute()
    {
        return $this->subjectCodeAnalysis()['suggested_department_code'];
    }

    public function classSchedules()
    {
        return $this->hasMany(ClassSchedule::class);
    }

    public function enrollments()
    {
        return $this->hasMany(StudentEnrollment::class);
    }

    private function subjectCodeAnalysis(): array
    {
        return SubjectCode::parse($this->subject_code);
    }
}
