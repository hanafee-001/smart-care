<?php
namespace App\Services\Robot;
use App\Models\User;
use App\Models\Student;
final class AttendanceAccessService
{
    public function authorizeStudent(User $user,string $source,int $id): void
    {
        abort_unless(in_array($source,['assembly','attendance'],true)&&$id>0,404);
        abort_unless($user->can('robot.'.$source.'.view'),403);
        if($user->hasRole('student')){
            abort_unless($user->student()->where('id',$id)->where('is_active',true)->where('status','studying')->exists(),403);return;
        }
        if($user->hasRole('teacher')){
            $groups=$this->advisorGroups($user);
            abort_unless(Student::query()->where('id',$id)->where('is_active',true)->where('status','studying')->whereIn('student_group_id',$groups)->exists(),403);return;
        }
        $this->all($user,$source);
    }
    public function riskGroups(User $user): ?array
    {
        abort_unless($user->can('robot.attendance-risk.view')&&!$user->hasRole('student'),403);
        if($user->hasRole('teacher'))return $this->advisorGroups($user);
        $this->all($user,'attendance-risk');return null;
    }
    private function advisorGroups(User $user): array
    {
        $teacher=$user->teacher()->where('is_active',true)->first();
        abort_unless($teacher&&$user->can('advisor-students.view'),403);
        return $teacher->advisingGroups()->where('student_groups.is_active',true)->where('student_groups.status','studying')->pluck('student_groups.id')->map(fn($id)=>(int)$id)->all();
    }
    private function all(User $user,string $source): void
    {
        abort_unless($user->hasAnyRole(['programmer','admin','executive'])&&$user->can('robot.'.$source.'.view-all'),403);
        if($user->hasRole('executive'))abort_unless($user->executive()->where('is_active',true)->exists(),403);
    }
}
