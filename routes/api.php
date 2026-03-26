<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\CalendarEntryController;
use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\ProfilePhotoController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\CompanyHolidayController;
use App\Http\Controllers\Api\CompanyAlertController;
use App\Http\Controllers\Api\PlannedForcedLeaveController;
use App\Http\Controllers\Api\UserManagementController;
use App\Http\Controllers\UserBalanceController;

// ✅ DEBUG (TEMP): confirm you are hitting the correct Laravel project
Route::get('/ping', function () {
    return response()->json([
        'ok' => true,
        'app' => base_path(),
    ]);
});

/**
 * ✅ NEW (Performance): single endpoint for calendar month data
 * Returns entries + holidays + alerts in one request for a given month.
 */
Route::get('/calendar/month-data', [CalendarEntryController::class, 'monthData']);

// ✅ PUBLIC: holidays + alerts visible without auth
Route::get('/holidays', [CompanyHolidayController::class, 'index']);
Route::get('/alerts', [CompanyAlertController::class, 'index']);

// ✅ PUBLIC (OPTIONAL but common): allow calendar to be viewed without auth
Route::get('/calendar-entries', [CalendarEntryController::class, 'index']);

// Auth
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
Route::post('/recover-account', [AuthController::class, 'verifyRecovery']);
Route::post('/reset-recovered-password', [AuthController::class, 'resetRecoveredPassword']);

// Dashboard routes - temporarily NO AUTH (add back later when you're ready)
// Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
// Route::get('/dashboard/on-leave-not-filed', [DashboardController::class, 'onLeaveNotFiled']);
// Route::get('/dashboard/auto-offset-not-filed', [DashboardController::class, 'autoOffsetNotFiled']);
// Route::get('/dashboard/on-leave', [DashboardController::class, 'onLeave']);
// Route::get('/dashboard/auto-offset', [DashboardController::class, 'autoOffset']);
// Route::get('/dashboard/cto', [DashboardController::class, 'cto']);
// Route::get('/dashboard/on-duty', [DashboardController::class, 'onDuty']);
// Route::get('/dashboard/all', [DashboardController::class, 'all']);

// ✅ Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
    Route::get('/dashboard/on-leave-not-filed', [DashboardController::class, 'onLeaveNotFiled']);
    Route::get('/dashboard/auto-offset-not-filed', [DashboardController::class, 'autoOffsetNotFiled']);
    Route::get('/dashboard/on-leave', [DashboardController::class, 'onLeave']);
    Route::get('/dashboard/auto-offset', [DashboardController::class, 'autoOffset']);
    Route::get('/dashboard/cto', [DashboardController::class, 'cto']);
    Route::get('/dashboard/on-duty', [DashboardController::class, 'onDuty']);
    Route::get('/dashboard/all', [DashboardController::class, 'all']);


    // ✅ DEBUG (TEMP): verify Sanctum auth works with your Bearer token
    Route::get('/me', function (\Illuminate\Http\Request $request) {
        return response()->json([
            'ok' => true,
            'user' => $request->user(),
        ]);
    });

    // ✅ Dashboard export routes (admin-only checked in controller)
    Route::get('/dashboard/export/excel', [DashboardController::class, 'exportExcel']);
    Route::get('/dashboard/export/csv', [DashboardController::class, 'exportCsv']);

    // Employees
    Route::get('/employees', [EmployeeController::class, 'index']);

    // ✅ User Management (admin-only handled inside controller)
    Route::get('/users', [UserManagementController::class, 'index']);
    Route::get('/users/{id}', [UserManagementController::class, 'show']);
    Route::put('/users/{id}', [UserManagementController::class, 'update']);
    Route::delete('/users/{id}', [UserManagementController::class, 'destroy']);
    Route::put('/users/{id}/recovery-info', [UserManagementController::class, 'updateRecoveryInfo']);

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
    Route::post('/profile/avatar', [ProfileController::class, 'setAvatar']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/recovery-info', [ProfileController::class, 'updateRecoveryInfo']);

    // Alerts (admin-only writes inside controller)
    Route::post('/alerts', [CompanyAlertController::class, 'store']);
    Route::put('/alerts/{id}', [CompanyAlertController::class, 'update']);
    Route::delete('/alerts/{id}', [CompanyAlertController::class, 'destroy']);

    // ✅ Planned Forced Leave (employee + admin)
    Route::get('/planned-forced-leaves', [PlannedForcedLeaveController::class, 'index']);
    Route::post('/planned-forced-leaves', [PlannedForcedLeaveController::class, 'store']);
    Route::put('/planned-forced-leaves/{id}', [PlannedForcedLeaveController::class, 'update']);
    Route::delete('/planned-forced-leaves/{id}', [PlannedForcedLeaveController::class, 'destroy']);

    // Logout
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/balances/{userBalance}', [UserBalanceController::class, 'show'])
        ->name('userBalance.show');

    //Employees
    Route::get('/employees', function () {
        return \App\Models\User::where('role', 'employee')
            ->whereNotNull('name')
            ->select('id', 'name')
            ->orderBy('name')
            ->get();
    });
    Route::get('getBalances', [UserBalanceController::class, 'index'])->name('balanace.index');
    Route::get('user-balance', [UserBalanceController::class, 'index']);
});
