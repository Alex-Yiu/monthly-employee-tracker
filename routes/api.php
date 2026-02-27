<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\CalendarEntryController;
use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\ProfilePhotoController;
use App\Http\Controllers\Api\CompanyHolidayController;
use App\Http\Controllers\Api\CompanyAlertController;
use App\Http\Controllers\Api\PlannedForcedLeaveController;

// ✅ DEBUG (TEMP): confirm you are hitting the correct Laravel project
Route::get('/ping', function () {
    return response()->json([
        'ok' => true,
        'app' => base_path(),
    ]);
});

// ✅ PUBLIC: holidays + alerts visible without auth
Route::get('/holidays', [CompanyHolidayController::class, 'index']);
Route::get('/alerts', [CompanyAlertController::class, 'index']);

// ✅ PUBLIC (OPTIONAL but common): allow calendar to be viewed without auth
Route::get('/calendar-entries', [CalendarEntryController::class, 'index']);

// Auth
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

// Dashboard routes - temporarily NO AUTH (add back later)
Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
Route::get('/dashboard/on-leave-not-filed', [DashboardController::class, 'onLeaveNotFiled']);
Route::get('/dashboard/auto-offset-not-filed', [DashboardController::class, 'autoOffsetNotFiled']);
Route::get('/dashboard/on-leave', [DashboardController::class, 'onLeave']);
Route::get('/dashboard/auto-offset', [DashboardController::class, 'autoOffset']);
Route::get('/dashboard/cto', [DashboardController::class, 'cto']);
Route::get('/dashboard/on-duty', [DashboardController::class, 'onDuty']);
Route::get('/dashboard/all', [DashboardController::class, 'all']);

// ✅ Protected routes
Route::middleware('auth:sanctum')->group(function () {

    // ✅ DEBUG (TEMP): verify Sanctum auth works with your Bearer token
    Route::get('/me', function (\Illuminate\Http\Request $request) {
        return response()->json([
            'ok' => true,
            'user' => $request->user(),
        ]);
    });

    // Employees
    Route::get('/employees', [EmployeeController::class, 'index']);

    // Calendar (mutations protected)
    Route::post('/calendar-entries', [CalendarEntryController::class, 'store']);
    Route::put('/calendar-entries/{id}', [CalendarEntryController::class, 'update']);
    Route::delete('/calendar-entries/{id}', [CalendarEntryController::class, 'destroy']);
    Route::get('/calendar-entries/{id}/download', [CalendarEntryController::class, 'download']);

    // ✅ Holidays (admin-only writes inside controller)
    Route::post('/holidays', [CompanyHolidayController::class, 'store']);
    Route::put('/holidays/{id}', [CompanyHolidayController::class, 'update']);
    Route::delete('/holidays/{id}', [CompanyHolidayController::class, 'destroy']);

    // Activity Logs
    Route::get('/activity-logs', [ActivityLogController::class, 'index']);

    // ✅ Profile
    Route::post('/profile/photo', [ProfilePhotoController::class, 'update']);
    Route::post('/profile/avatar', [ProfilePhotoController::class, 'avatar']); // ✅ UPDATED (preset avatar endpoint)

    // (keep your profile update route as-is)
    Route::put('/profile', [\App\Http\Controllers\Api\ProfileController::class, 'update']);

    // Alerts (admin-only writes inside controller)
    Route::post('/alerts', [CompanyAlertController::class, 'store']);
    Route::put('/alerts/{id}', [CompanyAlertController::class, 'update']);
    Route::delete('/alerts/{id}', [CompanyAlertController::class, 'destroy']);

    // ✅ Planned Forced Leave (employee + admin)
    Route::get('/planned-forced-leaves', [PlannedForcedLeaveController::class, 'index']);
    Route::post('/planned-forced-leaves', [PlannedForcedLeaveController::class, 'store']);
    Route::put('/planned-forced-leaves/{id}', [PlannedForcedLeaveController::class, 'update']);
    Route::delete('/planned-forced-leaves/{id}', [PlannedForcedLeaveController::class, 'destroy']);
});