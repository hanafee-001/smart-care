<?php

use App\Http\Controllers\Admin\AcademicYearController;
use App\Http\Controllers\Admin\AccountPageController;
use App\Http\Controllers\Admin\ClassScheduleController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\DepartmentController;
use App\Http\Controllers\Admin\EnrollmentController;
use App\Http\Controllers\Admin\ExecutiveController;
use App\Http\Controllers\Admin\GuardianController;
use App\Http\Controllers\Admin\ProgramController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Admin\StudentGroupController;
use App\Http\Controllers\Admin\SubjectController;
use App\Http\Controllers\Admin\TeacherController;
use App\Http\Controllers\Admin\TeachingSupervisionAssignmentController;
use App\Http\Controllers\Admin\TeachingSupervisionCycleController;
use App\Http\Controllers\Admin\TeachingSupervisionFormController;
use App\Http\Controllers\Admin\TeachingSupervisionReportController;
use App\Http\Controllers\Admin\TeachingSupervisionTeamController;
use App\Http\Controllers\Admin\TeachingSupervisionTrackingController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Spa\TeachingSupervision\TeachingSupervisionFileController;
use App\Http\Controllers\SystemArtisanController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

// Route::get('/', function () {
//     return view('welcome');
// });
Route::get('/logout', function () {
    return redirect('/login');
});
Route::post('/login', [AuthController::class, 'login'])->middleware('guest');
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth');

// Route::get('/system/artisan/{command}/{token}', [SystemArtisanController::class, 'run']);

// Route::prefix('admin')->middleware(['auth'])->group(function () {
//     Route::get('/', function () {
//         return view('admin');
//     });

//     Route::resource('knowledge', KnowledgeBaseController::class);
// });

Route::middleware(['auth', 'permission:teaching-supervision.view'])
    ->prefix('teaching-supervision/files')
    ->name('spa.teaching-supervision.files.')
    ->group(function () {
        Route::get(
            '/submissions/{submission}/lesson-plan',
            [TeachingSupervisionFileController::class, 'lessonPlan']
        )->name('lesson-plan');

        Route::get(
            '/submissions/{submission}/video',
            [TeachingSupervisionFileController::class, 'video']
        )->name('video');
    });

// admin area
Route::middleware(['auth'])->prefix('admin')->name('admin.')->group(function () {
    // Route::get('/dashboard', function () {
    //     return Inertia::render('Dashboard');
    // })->name('admin.dashboard');

    // Route::get('/teachers', function () {
    //     return Inertia::render('Teachers/Index');
    // })->name('admin.teachers.index');

    // Smart Care Robot
    require __DIR__.'/robot_admin.php';

    // Knowledge Management
    require __DIR__.'/robot_knowledge.php';

    // AI Lab
    require __DIR__.'/robot_ai.php';

    // Access Control Management
    require __DIR__.'/access_control.php';

    // Route::redirect('/', '/admin/dashboard');
    Route::get('/', [DashboardController::class, 'index']);

    Route::get('/dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');

    Route::get('/profile', [AccountPageController::class, 'profile'])->name('profile');
    Route::get('/change-password', [AccountPageController::class, 'changePassword'])->name('change-password');

    Route::resource('departments', DepartmentController::class)->except(['create', 'show', 'edit']);
    Route::resource('executives', ExecutiveController::class)->except(['create', 'show', 'edit']);
    Route::resource('teachers', TeacherController::class)->except(['create', 'show', 'edit']);
    Route::resource('programs', ProgramController::class)->except(['create', 'show', 'edit']);

    Route::resource('academic-years', AcademicYearController::class)
        ->parameters(['academic-years' => 'academicYear'])
        ->except(['create', 'show', 'edit']);

    Route::post('academic-years/{academicYear}/terms', [AcademicYearController::class, 'storeTerm'])
        ->name('academic-years.terms.store');

    Route::put('academic-terms/{academicTerm}', [AcademicYearController::class, 'updateTerm'])
        ->name('academic-terms.update');

    Route::delete('academic-terms/{academicTerm}', [AcademicYearController::class, 'destroyTerm'])
        ->name('academic-terms.destroy');

    Route::patch('academic-terms/{academicTerm}/set-current', [AcademicYearController::class, 'setCurrentTerm'])
        ->name('academic-terms.set-current');


    Route::resource('groups', StudentGroupController::class)->parameters(['groups' => 'group'])
        ->except(['create', 'show', 'edit']);

    Route::get('students/import/template', [StudentController::class, 'importTemplate'])
        ->name('students.import.template');

    Route::post('students/import', [StudentController::class, 'importExcel'])
        ->name('students.import');

    Route::resource('students', StudentController::class)->parameters(['students' => 'student'])
        ->except(['create', 'show', 'edit']);

    Route::resource('guardians', GuardianController::class)->except(['create', 'show', 'edit']);
    Route::resource('subjects', SubjectController::class)->except(['create', 'show', 'edit']);

    Route::resource('class-schedules', ClassScheduleController::class)->except(['create', 'show', 'edit']);

    Route::prefix('teaching-supervision')
        ->name('teaching-supervision.')
        ->group(function () {

            Route::middleware('permission:teaching-supervision.manage-cycles')
                ->group(function () {
                    Route::get('/', [TeachingSupervisionCycleController::class, 'index'])
                        ->name('index');

                    Route::post('/cycles', [TeachingSupervisionCycleController::class, 'store'])
                        ->name('cycles.store');

                    Route::put('/cycles/{teachingSupervisionCycle}', [TeachingSupervisionCycleController::class, 'update'])
                        ->name('cycles.update');

                    Route::delete('/cycles/{teachingSupervisionCycle}', [TeachingSupervisionCycleController::class, 'destroy'])
                        ->name('cycles.destroy');
                });

            Route::middleware('permission:teaching-supervision.manage-forms')
                ->group(function () {
                    Route::get('/forms', [TeachingSupervisionFormController::class, 'index'])
                        ->name('forms.index');

                    Route::post('/cycles/{teachingSupervisionCycle}/forms/seed-default', [TeachingSupervisionFormController::class, 'seedDefault'])
                        ->name('forms.seed-default');

                    Route::post('/cycles/{teachingSupervisionCycle}/forms/copy', [TeachingSupervisionFormController::class, 'copyFromCycle'])
                        ->name('forms.copy');

                    Route::post('/cycles/{teachingSupervisionCycle}/form-sections', [TeachingSupervisionFormController::class, 'storeSection'])
                        ->name('form-sections.store');

                    Route::put('/form-sections/{teachingSupervisionFormSection}', [TeachingSupervisionFormController::class, 'updateSection'])
                        ->name('form-sections.update');

                    Route::delete('/form-sections/{teachingSupervisionFormSection}', [TeachingSupervisionFormController::class, 'destroySection'])
                        ->name('form-sections.destroy');

                    Route::patch('/form-sections/{teachingSupervisionFormSection}/move', [TeachingSupervisionFormController::class, 'moveSection'])
                        ->name('form-sections.move');

                    Route::post('/form-sections/{teachingSupervisionFormSection}/items', [TeachingSupervisionFormController::class, 'storeItem'])
                        ->name('form-items.store');

                    Route::put('/form-items/{teachingSupervisionFormItem}', [TeachingSupervisionFormController::class, 'updateItem'])
                        ->name('form-items.update');

                    Route::delete('/form-items/{teachingSupervisionFormItem}', [TeachingSupervisionFormController::class, 'destroyItem'])
                        ->name('form-items.destroy');

                    Route::patch('/form-items/{teachingSupervisionFormItem}/move', [TeachingSupervisionFormController::class, 'moveItem'])
                        ->name('form-items.move');
                });

            Route::middleware('permission:teaching-supervision.manage-teams')
                ->group(function () {
                    Route::get('/teams', [TeachingSupervisionTeamController::class, 'index'])
                        ->name('teams.index');

                    Route::post('/cycles/{teachingSupervisionCycle}/teams', [TeachingSupervisionTeamController::class, 'storeTeam'])
                        ->name('teams.store');

                    Route::put('/teams/{teachingSupervisionTeam}', [TeachingSupervisionTeamController::class, 'updateTeam'])
                        ->name('teams.update');

                    Route::delete('/teams/{teachingSupervisionTeam}', [TeachingSupervisionTeamController::class, 'destroyTeam'])
                        ->name('teams.destroy');

                    Route::patch('/teams/{teachingSupervisionTeam}/move', [TeachingSupervisionTeamController::class, 'moveTeam'])
                        ->name('teams.move');

                    Route::post('/teams/{teachingSupervisionTeam}/members', [TeachingSupervisionTeamController::class, 'storeMember'])
                        ->name('team-members.store');

                    Route::put('/team-members/{teachingSupervisionTeamMember}', [TeachingSupervisionTeamController::class, 'updateMember'])
                        ->name('team-members.update');

                    Route::patch('/team-members/{teachingSupervisionTeamMember}/remove', [TeachingSupervisionTeamController::class, 'removeMember'])
                        ->name('team-members.remove');
                });


            Route::middleware('permission:teaching-supervision.manage-assignments')
                ->group(function () {
                    Route::get('/assignments', [TeachingSupervisionAssignmentController::class, 'index'])
                        ->name('assignments.index');

                    Route::post('/cycles/{teachingSupervisionCycle}/assignments', [TeachingSupervisionAssignmentController::class, 'storeBulk'])
                        ->name('assignments.store-bulk');

                    Route::patch('/assignments/{teachingSupervisionAssignment}/move', [TeachingSupervisionAssignmentController::class, 'move'])
                        ->name('assignments.move');

                    Route::patch('/assignments/{teachingSupervisionAssignment}/cancel', [TeachingSupervisionAssignmentController::class, 'cancel'])
                        ->name('assignments.cancel');
                });

            Route::middleware('permission:teaching-supervision.track')
                ->group(function () {
                    Route::get('/tracking', [TeachingSupervisionTrackingController::class, 'index'])
                        ->name('tracking.index');
                });

            Route::middleware('permission:teaching-supervision.track')
                ->group(function () {
                    Route::get(
                        '/tracking',
                        [TeachingSupervisionTrackingController::class, 'index']
                    )->name('tracking.index');
                });

            Route::post(
                '/tracking/submissions/{submission}/return',
                [TeachingSupervisionTrackingController::class, 'returnSubmission']
            )
                ->middleware('permission:teaching-supervision.return-submission')
                ->name('tracking.submissions.return');

            Route::middleware('permission:teaching-supervision.view-reports')
                ->group(function () {
                    Route::get('/reports', [TeachingSupervisionReportController::class, 'index'])
                        ->name('reports.index');

                    Route::post('/reports/export/excel', [TeachingSupervisionReportController::class, 'exportExcel'])
                        ->name('reports.export.excel');
                });
        });

    // Route::resource('enrollments', EnrollmentController::class)->except(['show']);

    // Route::post('enrollments/bulk-store', [EnrollmentController::class, 'bulkStore'])
    //     ->name('enrollments.bulk-store');

    Route::resource('enrollments', EnrollmentController::class)->except(['show']);
    Route::get('enrollments/schedules-by-teacher', [EnrollmentController::class, 'schedulesByTeacher'])->name('enrollments.schedules-by-teacher');
    Route::post('enrollments/bulk-store-selected', [EnrollmentController::class, 'bulkStoreSelected'])->name('enrollments.bulk-store-selected');
    Route::patch('enrollments/{enrollment}/drop', [EnrollmentController::class, 'drop'])->name('enrollments.drop');
    Route::patch('enrollments/{enrollment}/restore', [EnrollmentController::class, 'restore'])->name('enrollments.restore');

    Route::middleware(['role:programmer|admin'])->group(function () {
        Route::resource('users', UserController::class);
        Route::put('/users/{user}/roles', [UserController::class, 'syncRoles'])->name('users.roles.sync');
        Route::put('/users/{user}/reset-password', [UserController::class, 'resetPassword'])->name('users.password.reset');
    });
});

// Smart Care Robot - Internal Data Services
require __DIR__.'/robot_internal.php';

// Smart Care Robot - Public Kiosk
require __DIR__.'/robot_kiosk.php';

Route::get('/', function () {
    return view('spa');
});

Route::get('/{any}', function () {
    return view('spa');
})->where('any', '^(?!admin|api).*$');
