<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'student_group_id',
        'student_code',
        'citizen_id',
        'prefix',
        'first_name',
        'last_name',
        'gender',
        'birth_date',
        'phone',
        'email',
        'address',
        'photo',
        'status',
        'is_active',
        'description',
    ];

    protected $casts = [
        'birth_date' => 'date',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'full_name',
        'gender_label',
        'status_label',
        'photo_url',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function studentGroup()
    {
        return $this->belongsTo(StudentGroup::class);
    }

    public function getFullNameAttribute()
    {
        return trim("{$this->prefix}{$this->first_name} {$this->last_name}");
    }

    public function getGenderLabelAttribute()
    {
        return match ($this->gender) {
            'male' => 'ชาย',
            'female' => 'หญิง',
            'other' => 'อื่น ๆ',
            default => 'ไม่ระบุ',
        };
    }

    public function getStatusLabelAttribute()
    {
        return match ($this->status) {
            'studying' => 'กำลังเรียน',
            'graduated' => 'สำเร็จการศึกษา',
            'resigned' => 'ลาออก',
            'inactive' => 'ปิดใช้งาน',
            default => 'ไม่ระบุ',
        };
    }

    public function getPhotoUrlAttribute()
    {
        return $this->photo
            ? asset('storage/' . $this->photo)
            : null;
    }

    public function guardians()
    {
        return $this->belongsToMany(Guardian::class, 'guardian_student')
            ->withPivot([
                'relationship',
                'is_primary',
                'can_receive_notification',
            ])
            ->withTimestamps();
    }

    public function enrollments()
    {
        return $this->hasMany(StudentEnrollment::class);
    }

    public function attendanceRecords()
    {
        return $this->hasMany(AttendanceRecord::class);
    }

    public function morningAssemblyRecords()
    {
        return $this->hasMany(MorningAssemblyRecord::class, 'student_id');
    }

    public function morningAssemblyExemptions()
    {
        return $this->hasMany(MorningAssemblyStudentExemption::class, 'student_id');
    }
}
