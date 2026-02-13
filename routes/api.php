<?php
use App\Http\Controllers\Api\ActivityLogController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\CalendarEntryController;

// Auth
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);  

// Employees
Route::get('/employees', [EmployeeController::class, 'index']);

// Calendar
Route::get('/calendar-entries', [CalendarEntryController::class, 'index']);
Route::post('/calendar-entries', [CalendarEntryController::class, 'store']);
Route::put('/calendar-entries/{id}', [CalendarEntryController::class, 'update']);
Route::delete('/calendar-entries/{id}', [CalendarEntryController::class, 'destroy']);
Route::get('/calendar-entries/{id}/download', [CalendarEntryController::class, 'download']); // Removed auth for now

// Dashboard routes - temporarily NO AUTH (add back later)
Route::get('/dashboard/stats', [DashboardController::class, 'stats']);
Route::get('/dashboard/on-leave-not-filed', [DashboardController::class, 'onLeaveNotFiled']);
Route::get('/dashboard/auto-offset-not-filed', [DashboardController::class, 'autoOffsetNotFiled']);
Route::get('/dashboard/on-leave', [DashboardController::class, 'onLeave']);
Route::get('/dashboard/auto-offset', [DashboardController::class, 'autoOffset']);
Route::get('/dashboard/cto', [DashboardController::class, 'cto']);
Route::get('/dashboard/on-duty', [DashboardController::class, 'onDuty']);

Route::get('/activity-logs', [ActivityLogController::class, 'index']);

Route::get('/dashboard/all', [DashboardController::class, 'all']);
