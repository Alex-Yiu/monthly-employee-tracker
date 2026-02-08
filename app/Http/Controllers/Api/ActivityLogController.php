<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;

class ActivityLogController extends Controller
{
    public function index()
    {
        $logs = ActivityLog::latest()
            ->paginate(15) // 🔹 pagination ready
            ->through(function ($log) {
                return [
                    'id' => $log->id,
                    'actor' => $log->actor,
                    'action' => $log->action,
                    'description' => $log->description,
                    'entry_id' => $log->entry_id,
                    'created_at' => $log->created_at, // 🔹 raw date
                    'timestamp' => optional($log->created_at)->format('M d, Y h:i A'),
                ];
            });

        return response()->json($logs);
    }
}
