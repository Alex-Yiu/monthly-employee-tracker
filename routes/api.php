<?php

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

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/calendar-entries/{id}/download', [CalendarEntryController::class, 'download']);
});
