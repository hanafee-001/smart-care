<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;
use NotificationChannels\WebPush\HasPushSubscriptions;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, HasRoles, HasPushSubscriptions;

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        // 'password' => 'hashed',
    ];

    protected $appends = [
        'role_name',
        'role_name_th',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function executive()
    {
        return $this->hasOne(Executive::class);
    }

    public function teacher()
    {
        return $this->hasOne(Teacher::class);
    }

    public function guardian()
    {
        return $this->hasOne(Guardian::class);
    }

    public function student()
    {
        return $this->hasOne(Student::class);
    }

    public function teachingSupervisionTeamMemberships()
    {
        return $this->hasMany(TeachingSupervisionTeamMember::class);
    }

    public function teachingSupervisionEvaluations()
    {
        return $this->hasManyThrough(
            TeachingSupervisionEvaluation::class,
            TeachingSupervisionTeamMember::class,
            'user_id',
            'team_member_id'
        );
    }
    /*
    |--------------------------------------------------------------------------
    | Role Helpers
    |--------------------------------------------------------------------------
    */

    public function isProgrammer(): bool
    {
        return $this->hasRole('programmer');
    }

    public function isAdmin(): bool
    {
        return $this->hasRole('admin');
    }

    public function isTeacher(): bool
    {
        return $this->hasRole('teacher');
    }

    public function isExecutive(): bool
    {
        return $this->hasRole('executive');
    }

    public function isOfficer(): bool
    {
        return $this->hasRole('officer');
    }

    public function isTeachingSupervisionManager(): bool
    {
        return $this->hasRole('teaching_supervision_manager');
    }

    public function isStudent(): bool
    {
        return $this->hasRole('student');
    }

    public function isParent(): bool
    {
        return $this->hasRole('parent');
    }

    public function isAdvisor(): bool
    {
        return $this->teacher()
            ->whereHas('advisingGroups')
            ->exists();
    }

    public function teachingSchedules()
    {
        return $this->hasManyThrough(
            ClassSchedule::class,
            Teacher::class,
            'user_id',
            'teacher_id',
            'id',
            'id'
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Attendance Permissions
    |--------------------------------------------------------------------------
    */

    public function canCheckAttendance(): bool
    {
        return $this->can('teacher-attendance.check');
    }

    public function canEditAttendance(): bool
    {
        return $this->can('teacher-attendance.edit');
    }

    public function canSubmitAttendance(): bool
    {
        return $this->can('teacher-attendance.submit');
    }

    public function canViewAttendanceReports(): bool
    {
        return $this->can('attendance.report');
    }

    /*
    |--------------------------------------------------------------------------
    | Advisor Permissions
    |--------------------------------------------------------------------------
    */

    public function canViewAdvisorStudents(): bool
    {
        return $this->can('advisor-students.view');
    }

    public function canViewAdvisorAttendance(): bool
    {
        return $this->can('advisor-attendance.view');
    }


    /*
    |--------------------------------------------------------------------------
    | Teaching Supervision Access
    |--------------------------------------------------------------------------
    */

    public function canManageTeachingSupervision(): bool
    {
        return $this->isProgrammer()
            || $this->isTeachingSupervisionManager()
            || $this->can('teaching-supervision.manage-cycles')
            || $this->can('teaching-supervision.manage-forms')
            || $this->can('teaching-supervision.manage-teams')
            || $this->can('teaching-supervision.manage-assignments');
    }

    public function hasTeachingSupervisionTeamMembership(): bool
    {
        return $this->teachingSupervisionTeamMemberships()
            ->where('is_active', true)
            ->exists();
    }

    public function canViewAssignedTeachingSupervisions(): bool
    {
        return $this->teachingSupervisionTeamMemberships()
            ->where('is_active', true)
            ->exists();
    }

    public function canEvaluateTeachingSupervision(): bool
    {
        return $this->teachingSupervisionTeamMemberships()
            ->where('is_active', true)
            ->whereIn('member_role', ['chair', 'member'])
            ->exists();
    }

    public function canTrackTeachingSupervisionTeam(): bool
    {
        return $this->teachingSupervisionTeamMemberships()
            ->where('is_active', true)
            ->whereIn('member_role', ['chair', 'secretary'])
            ->exists();
    }

    public function canApproveTeachingSupervisionResult(): bool
    {
        return $this->teachingSupervisionTeamMemberships()
            ->where('is_active', true)
            ->where('member_role', 'chair')
            ->exists();
    }

    public function canAccessTeachingSupervision(): bool
    {
        return $this->isProgrammer()
            || $this->canManageTeachingSupervision()
            || $this->can('teaching-supervision.view')
            || $this->hasTeachingSupervisionTeamMembership();
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getRoleNameAttribute()
    {
        return $this->roles->first()?->name;
    }

    public function getRoleNameThAttribute()
    {
        return $this->roles->first()?->display_name_th ?? 'ผู้ใช้งาน';
    }

    /*
    |--------------------------------------------------------------------------
    | Attendance Access
    |--------------------------------------------------------------------------
    */

    public function accessibleAttendanceGroupIds()
    {
        if ($this->isProgrammer() || $this->isAdmin()) {
            return null;
        }

        if ($this->isTeacher() && $this->teacher) {
            return StudentGroup::query()
                ->whereHas('classSchedules', function ($query) {
                    $query->where('class_schedules.teacher_id', $this->teacher->id);
                })
                ->pluck('student_groups.id')
                ->unique()
                ->values();
        }

        return collect();
    }

    public function canAccessTeacherAttendance(): bool
    {
        return $this->isProgrammer()
            || $this->isAdmin()
            || $this->can('teacher-attendance.view')
            || $this->can('teacher-attendance.check');
    }
}
