<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;

class EmployeeController extends Controller
{
    public function index()
    {
        return Employee::select('id', 'name')
            ->orderBy('name')
            ->get();
    }
}