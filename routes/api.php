<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Api\Robot\PublicCatalogController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Spa\AdvisorAttendanceController;
use App\Http\Controllers\Spa\AttendanceController;
use App\Http\Controllers\Spa\DashboardController;
use App\Http\Controllers\Spa\GuardianAttendanceController;
use App\Http\Controllers\Spa\MorningAssemblyController;
use App\Http\Controllers\Spa\MorningAssemblyReportController;
use App\Http\Controllers\Spa\NotificationController;
use App\Http\Controllers\Spa\PushSubscriptionController;
use App\Http\Controllers\Spa\RobotAssistantController;
use App\Http\Controllers\Spa\TeacherAttendanceReportController;
use App\Http\Controllers\Spa\TeacherClassScheduleController;
use App\Http\Controllers\Spa\TeacherEnrollmentController;
use App\Http\Controllers\Spa\TeacherSchedulePdfImportController;
use App\Http\Controllers\Spa\TeacherStudentController;
use App\Http\Controllers\Spa\TeacherStudentGuardianController;
use App\Http\Controllers\Spa\TeacherStudentImportController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionEvaluationController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionEvaluationWorkspaceController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionEvaluatorAccessController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionFileController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionSubmissionController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionUploadController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

Route::prefix('robot')
    ->name('robot.')
    ->middleware('throttle:30,1')
    ->group(function () {
        Route::get('departments', [PublicCatalogController::class, 'departments'])->name('departments.index');
        Route::get('programs', [PublicCatalogController::class, 'programs'])->name('programs.index');
        Route::get('subjects', [PublicCatalogController::class, 'subjects'])->name('subjects.index');
        Route::get('knowledge', [PublicCatalogController::class, 'knowledge'])->name('knowledge.index');
    });

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);

    Route::prefix('account')->name('account.')->group(function () {
        Route::get('/profile', [AccountController::class, 'profile'])->name('profile');
        Route::put('/password', [AccountController::class, 'updatePassword'])->name('password.update');
    });

    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::get('/summary', [NotificationController::class, 'summary'])->name('summary');
        Route::get('/latest', [NotificationController::class, 'latest'])->name('latest');
        Route::get('/', [NotificationController::class, 'index'])->name('index');
        Route::get('/{id}', [NotificationController::class, 'show'])->name('show');
        Route::post('/{id}/read', [NotificationController::class, 'markAsRead'])->name('read');
        Route::post('/read-all', [NotificationController::class, 'markAllAsRead'])->name('read-all');
    });

    Route::get('/dashboard', [DashboardController::class, 'index'])
        ->name('spa.dashboard.index');

    Route::prefix('robot/assistant')->name('spa.robot.assistant.')->group(function () {
        Route::get('/status', [RobotAssistantController::class, 'status'])->name('status');
        Route::post('/ask', [RobotAssistantController::class, 'ask'])->middleware('throttle:20,1')->name('ask');
    });

    Route::prefix('push')->name('push.')->group(function () {
        Route::get('/public-key', [PushSubscriptionController::class, 'publicKey'])->name('public-key');
        Route::post('/subscribe', [PushSubscriptionController::class, 'store'])->name('subscribe');
        Route::post('/unsubscribe', [PushSubscriptionController::class, 'destroy'])->name('unsubscribe');
    });

    Route::prefix('teacher')->name('teacher.')->group(function () {
        /*
        |--------------------------------------------------------------------------
        | Teacher Attendance
        |--------------------------------------------------------------------------
        */
        Route::prefix('attendance')->name('attendance.')->middleware('permission:teacher-attendance.view')->group(function () {
            Route::get('/', [AttendanceController::class, 'index'])->name('index');

            Route::get('/class-schedules/{classSchedule}/students', [AttendanceController::class, 'students'])
                ->name('students');

            Route::post('/sessions', [AttendanceController::class, 'storeSession'])
                ->name('sessions.store')
                ->middleware('permission:teacher-attendance.check');

            Route::put('/sessions/{attendanceSession}/records', [AttendanceController::class, 'updateRecords'])
                ->name('sessions.records.update')
                ->middleware('permission:teacher-attendance.edit');

            Route::post('/sessions/{attendanceSession}/submit', [AttendanceController::class, 'submit'])
                ->name('sessions.submit')
                ->middleware('permission:teacher-attendance.submit');

            Route::get('/reports/overview', [TeacherAttendanceReportController::class, 'overview'])
                ->name('reports.overview');

            Route::get('/reports/summary', [TeacherAttendanceReportController::class, 'summary'])
                ->name('reports.summary');

            Route::post('/reports/export/excel', [TeacherAttendanceReportController::class, 'exportExcel'])
                ->name('reports.export.excel');

            Route::post('/reports/export/pdf', [TeacherAttendanceReportController::class, 'exportPdf'])
                ->name('reports.export.pdf');
        });

        /*
        |--------------------------------------------------------------------------
        | Morning Assembly
        |--------------------------------------------------------------------------
        */
        Route::prefix('morning-assembly')->name('morning-assembly.')->middleware('permission:morning-assembly.view')->group(function () {
            Route::get('/', [MorningAssemblyController::class, 'index'])->name('index');

            Route::put('/groups/{group}/setting', [MorningAssemblyController::class, 'updateGroupSetting'])
                ->middleware('permission:morning-assembly.settings')
                ->name('groups.setting.update');

            Route::get('/groups/{group}/students', [MorningAssemblyController::class, 'students'])
                ->middleware('permission:morning-assembly.check')
                ->name('groups.students');

            Route::post('/sessions', [MorningAssemblyController::class, 'storeSession'])
                ->middleware('permission:morning-assembly.check')
                ->name('sessions.store');

            Route::put('/sessions/{session}/records', [MorningAssemblyController::class, 'updateRecords'])
                ->middleware('permission:morning-assembly.edit')
                ->name('sessions.records.update');

            Route::post('/sessions/{session}/submit', [MorningAssemblyController::class, 'submit'])
                ->middleware('permission:morning-assembly.submit')
                ->name('sessions.submit');

            Route::post('/exemptions', [MorningAssemblyController::class, 'storeExemption'])
                ->middleware('permission:morning-assembly.settings')
                ->name('exemptions.store');

            Route::put('/exemptions/{exemption}', [MorningAssemblyController::class, 'updateExemption'])
                ->middleware('permission:morning-assembly.settings')
                ->name('exemptions.update');

            Route::delete('/exemptions/{exemption}', [MorningAssemblyController::class, 'destroyExemption'])
                ->middleware('permission:morning-assembly.settings')
                ->name('exemptions.destroy');

            Route::get('/report', [MorningAssemblyController::class, 'report'])
                ->middleware('permission:morning-assembly.report')
                ->name('report');

            Route::post('/reports/export/excel', [MorningAssemblyReportController::class, 'exportExcel'])
                ->middleware('permission:morning-assembly.report')
                ->name('reports.export.excel');

            Route::post('/reports/export/pdf', [MorningAssemblyReportController::class, 'exportPdf'])
                ->middleware('permission:morning-assembly.report')
                ->name('reports.export.pdf');
        });

        /*
        |--------------------------------------------------------------------------
        | Advisor Attendance
        |--------------------------------------------------------------------------
        */
        Route::prefix('advisor-attendance')->name('advisor-attendance.')->middleware('permission:advisor-attendance.view')->group(function () {
            Route::get('/risk-students', [AdvisorAttendanceController::class, 'riskStudents'])
                ->name('risk-students');

            Route::get('/', [AdvisorAttendanceController::class, 'show'])
                ->name('show');
        });

        /*
        |--------------------------------------------------------------------------
        | Teacher Enrollments
        |--------------------------------------------------------------------------
        */
        Route::prefix('enrollments')->name('enrollments.')->middleware('permission:teacher-enrollments.view')->group(function () {
            Route::get('/', [TeacherEnrollmentController::class, 'index'])
                ->name('index');

            Route::get('/groups/{studentGroup}', [TeacherEnrollmentController::class, 'showGroup'])
                ->name('groups.show');

            // ดูได้เฉพาะชุดเปิดสอนของครูที่เข้าสู่ระบบ (ไม่รับ teacher_id จาก SPA)
            Route::get('/teaching-offerings', [TeacherEnrollmentController::class, 'teachingOfferings'])
                ->name('teaching-offerings.index');

            Route::get('/teaching-offerings/{subjectId}/groups/{studentGroup}', [TeacherEnrollmentController::class, 'showTeachingGroup'])
                ->whereNumber('subjectId')
                ->name('teaching-offerings.groups.show');

            Route::post('/bulk-enroll', [TeacherEnrollmentController::class, 'bulkEnroll'])
                ->name('bulk-enroll')
                ->middleware('permission:teacher-enrollments.manage');

            Route::patch('/bulk-drop', [TeacherEnrollmentController::class, 'bulkDrop'])
                ->name('bulk-drop')
                ->middleware('permission:teacher-enrollments.drop');

            Route::patch('/bulk-restore', [TeacherEnrollmentController::class, 'bulkRestore'])
                ->name('bulk-restore')
                ->middleware('permission:teacher-enrollments.restore');
        });

        /*
        |--------------------------------------------------------------------------
        | Teacher Students
        |--------------------------------------------------------------------------
        */
        Route::prefix('students')->name('students.')->middleware('permission:advisor-students.view')->group(function () {
            Route::get('/groups', [TeacherStudentController::class, 'groups'])->name('groups');

            Route::get('/import/template', [TeacherStudentImportController::class, 'template'])
                ->name('import.template')
                ->middleware('permission:advisor-students.import');

            Route::post('/import', [TeacherStudentImportController::class, 'import'])
                ->name('import')
                ->middleware('permission:advisor-students.import');

            Route::get('/guardians/search', [TeacherStudentGuardianController::class, 'search'])
                ->name('guardians.search')
                ->middleware('permission:advisor-students.guardians.view');

            Route::get('/{student}/guardians', [TeacherStudentGuardianController::class, 'index'])
                ->name('guardians.index')
                ->middleware('permission:advisor-students.guardians.view');

            Route::post('/{student}/guardians', [TeacherStudentGuardianController::class, 'store'])
                ->name('guardians.store')
                ->middleware('permission:advisor-students.guardians.manage');

            Route::post('/{student}/guardians/attach', [TeacherStudentGuardianController::class, 'attach'])
                ->name('guardians.attach')
                ->middleware('permission:advisor-students.guardians.manage');

            Route::post('/{student}/guardians/{guardian}/account', [TeacherStudentGuardianController::class, 'storeAccount'])
                ->name('guardians.account.store')
                ->middleware('permission:advisor-students.guardians.account.manage');

            Route::patch('/{student}/guardians/{guardian}/relation', [TeacherStudentGuardianController::class, 'updateRelation'])
                ->name('guardians.relation.update')
                ->middleware('permission:advisor-students.guardians.manage');

            Route::delete('/{student}/guardians/{guardian}', [TeacherStudentGuardianController::class, 'detach'])
                ->name('guardians.detach')
                ->middleware('permission:advisor-students.guardians.manage');

            Route::get('/', [TeacherStudentController::class, 'index'])->name('index');

            Route::post('/', [TeacherStudentController::class, 'store'])
                ->name('store')
                ->middleware('permission:advisor-students.create');

            Route::put('/{student}', [TeacherStudentController::class, 'update'])
                ->name('update')
                ->middleware('permission:advisor-students.edit');

            Route::get('/{student}', [TeacherStudentController::class, 'show'])->name('show');
        });

        /*
        |--------------------------------------------------------------------------
        | Teacher ClassSchedules
        |--------------------------------------------------------------------------
        */
        Route::prefix('class-schedules')->name('class-schedules.')->middleware('permission:teacher-class-schedules.view')->group(function () {
            Route::get('/', [TeacherClassScheduleController::class, 'index'])->name('index');

            Route::get('/weekly-grid', [TeacherClassScheduleController::class, 'weeklyGrid'])
                ->name('weekly-grid');

            Route::post('/', [TeacherClassScheduleController::class, 'store'])
                ->name('store')
                ->middleware('permission:teacher-class-schedules.create');

            Route::put('/{classSchedule}', [TeacherClassScheduleController::class, 'update'])
                ->name('update')
                ->middleware('permission:teacher-class-schedules.edit');

            Route::delete('/{classSchedule}', [TeacherClassScheduleController::class, 'destroy'])
                ->name('destroy')
                ->middleware('permission:teacher-class-schedules.delete');

            // PDF Import - Preview
            Route::post('/pdf-import/preview', [TeacherSchedulePdfImportController::class, 'preview'])
                ->middleware('permission:teacher-class-schedules.create')
                ->name('pdf-import.preview');

            // PDF Import - Commit
            Route::post('/pdf-import/commit', [TeacherSchedulePdfImportController::class, 'commit'])
                ->middleware('permission:teacher-class-schedules.create')
                ->name('pdf-import.commit');
        });
    });

    Route::prefix('guardian')->name('guardian.')->group(function () {
        Route::prefix('attendance')->name('attendance.')->middleware('permission:guardian-attendance.view')->group(function () {
            Route::get('/', [GuardianAttendanceController::class, 'show'])->name('show');
        });
    });


    Route::prefix('teaching-supervision')
        ->name('teaching-supervision.')
        ->middleware('permission:teaching-supervision.view')
        ->group(function () {
            Route::get(
                '/my-submission',
                [TeachingSupervisionSubmissionController::class, 'index']
            )->name('my-submission.index');

            Route::put(
                '/assignments/{assignment}/submission',
                [TeachingSupervisionSubmissionController::class, 'update']
            )
                ->middleware('permission:teaching-supervision.edit-own')
                ->name('assignments.submission.update');

            Route::post(
                '/assignments/{assignment}/submission/submit',
                [TeachingSupervisionSubmissionController::class, 'submit']
            )
                ->middleware('permission:teaching-supervision.submit')
                ->name('assignments.submission.submit');

            Route::prefix('uploads')
                ->name('uploads.')
                ->middleware('permission:teaching-supervision.submit')
                ->group(function () {
                    Route::post(
                        '/',
                        [TeachingSupervisionUploadController::class, 'initiate']
                    )->name('initiate');

                    Route::get(
                        '/{uploadSession}',
                        [TeachingSupervisionUploadController::class, 'status']
                    )->name('status');

                    Route::post(
                        '/{uploadSession}/chunks/{chunkIndex}',
                        [TeachingSupervisionUploadController::class, 'storeChunk']
                    )
                        ->whereNumber('chunkIndex')
                        ->name('chunks.store');

                    Route::post(
                        '/{uploadSession}/complete',
                        [TeachingSupervisionUploadController::class, 'complete']
                    )->name('complete');

                    Route::delete(
                        '/{uploadSession}',
                        [TeachingSupervisionUploadController::class, 'cancel']
                    )->name('cancel');
                });

            Route::get(
                '/evaluations',
                [TeachingSupervisionEvaluationWorkspaceController::class, 'index']
            )
                ->middleware('permission:teaching-supervision.view-assigned')
                ->name('evaluations.index');

            Route::get(
                '/evaluations',
                [TeachingSupervisionEvaluationWorkspaceController::class, 'index']
            )
                ->middleware('permission:teaching-supervision.view-assigned')
                ->name('evaluations.index');

            Route::put(
                '/evaluations/assignments/{assignment}',
                [TeachingSupervisionEvaluationController::class, 'update']
            )
                ->middleware('permission:teaching-supervision.evaluate')
                ->name('evaluations.assignments.update');

            Route::post(
                '/evaluations/assignments/{assignment}/submit',
                [TeachingSupervisionEvaluationController::class, 'submit']
            )
                ->middleware('permission:teaching-supervision.evaluate')
                ->name('evaluations.assignments.submit');

            Route::get(
                '/evaluator-access',
                [TeachingSupervisionEvaluatorAccessController::class, 'show']
            )
                ->middleware('permission:teaching-supervision.view-assigned')
                ->name('evaluator-access.show');
        });
});
