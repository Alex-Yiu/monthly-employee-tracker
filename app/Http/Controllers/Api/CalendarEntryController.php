<?php

namespace App\Http\Controllers\Api;

use App\Helpers\ActivityLogger;
use App\Http\Controllers\Controller;
use App\Models\CalendarEntry;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;

class CalendarEntryController extends Controller
{
    /**
     * ✅ Admin guard:
     * Only admins can create/update/delete entries.
     */
    private function ensureAdmin(Request $request)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            abort(403, 'Forbidden. Admin access only.');
        }

        return $user;
    }

    public function index(Request $request)
    {
        $query = CalendarEntry::query();

        if ($request->has('month')) {
            $query->where('date', 'like', $request->month . '%');
        }

        return $query->with('employee')->get();
    }

    /**
     * CREATE ENTRY (ADMIN ONLY)
     */
    public function store(Request $request)
    {
        $user = $this->ensureAdmin($request);

        $validated = $request->validate([
            'employee_id'      => 'required|exists:users,id',
            'date'             => 'required|date|date_format:Y-m-d',
            'name'             => 'nullable|string|max:255',
            'status'           => 'required|in:on_leave,cto,auto_offset,on_leave_not_filed,auto_offset_not_filed,on_duty',
            'remarks'          => 'nullable|string|max:1000',
            'color'            => 'required|string|max:20',
            'attachment'       => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'leave_type'       => 'nullable|string|max:255',
            'leave_type_other' => ['nullable', 'string', 'max:255', "regex:/^[A-Za-z\s\-\']+$/"],
        ]);

        $data = $validated;

        // Handle leave fields logic
        $isLeaveStatus = in_array($data['status'], ['on_leave', 'on_leave_not_filed']);
        if (!$isLeaveStatus) {
            $data['leave_type'] = null;
            $data['leave_type_other'] = null;
        } else {
            if (($data['leave_type'] ?? null) !== 'Others') {
                $data['leave_type_other'] = null;
            }
        }

        // Handle file upload
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('attachments', 'public');

            $data['attachment_path'] = $path;
            $data['original_file_name'] = $file->getClientOriginalName();
        }

        // Create the entry
        $entry = CalendarEntry::create($data);

        // ✅ FIXED: Get employee name for better logging
        $employee = User::find($entry->employee_id);
        $employeeName = $employee ? $employee->name : "Employee #{$entry->employee_id}";

        $actor = $user->name ?? 'Admin';

        ActivityLogger::log(
            $actor,
            'create',
            "created a calendar entry for {$employeeName} on {$entry->date}",
            $entry->id
        );

        // Load employee relationship for response
        $entry->load('employee');

        return response()->json($entry, 201);
    }

    /**
     * UPDATE ENTRY (ADMIN ONLY)
     */
    public function update(Request $request, $id)
    {
        $user = $this->ensureAdmin($request);

        $entry = CalendarEntry::findOrFail($id);

        $oldStatus = $entry->status;
        $oldRemarks = $entry->remarks;

        $validated = $request->validate([
            'status'           => 'sometimes|required|string',
            'color'            => 'sometimes|nullable|string',
            'remarks'          => 'sometimes|nullable|string|max:1000',
            'attachment'       => 'sometimes|file|mimes:jpg,jpeg,png,pdf|max:10240',
            'clear_attachment' => 'sometimes|boolean',
            'leave_type'       => 'sometimes|nullable|string|max:255',
            'leave_type_other' => ['sometimes', 'nullable', 'string', 'max:255', "regex:/^[A-Za-z\s\-\']+$/"],
        ]);

        if ($request->has('status')) {
            $entry->status = $validated['status'];
        }
        if ($request->has('color')) {
            $entry->color = $validated['color'];
        }
        if ($request->has('remarks')) {
            $entry->remarks = $validated['remarks'];
        }
        if ($request->has('leave_type')) {
            $entry->leave_type = $validated['leave_type'];
        }
        if ($request->has('leave_type_other')) {
            $entry->leave_type_other = $validated['leave_type_other'];
        }

        // Enforce leave rules
        $isLeaveStatus = in_array($entry->status, ['on_leave', 'on_leave_not_filed']);
        if (!$isLeaveStatus) {
            $entry->leave_type = null;
            $entry->leave_type_other = null;
        } else {
            if ($entry->leave_type !== 'Others') {
                $entry->leave_type_other = null;
            }
        }

        $actor = $user->name ?? 'Admin';

        // Get employee name once for all logs
        $employee = User::find($entry->employee_id);
        $employeeName = $employee ? $employee->name : "Employee #{$entry->employee_id}";

        // Remove existing file if requested
        if ($request->boolean('clear_attachment')) {
            if ($entry->attachment_path) {
                Storage::disk('public')->delete($entry->attachment_path);
            }
            $entry->attachment_path = null;
            $entry->original_file_name = null;
            $entry->file_name = null;

            ActivityLogger::log(
                $actor,
                'remove_attachment',
                "removed attachment from {$employeeName}'s entry on {$entry->date}",
                $entry->id
            );
        }

        // Upload new file
        if ($request->hasFile('attachment')) {
            if ($entry->attachment_path) {
                Storage::disk('public')->delete($entry->attachment_path);
            }

            $file = $request->file('attachment');
            $path = $file->store('attachments', 'public');

            $entry->attachment_path = $path;
            $entry->original_file_name = $file->getClientOriginalName();
            $entry->file_name = basename($path);

            ActivityLogger::log(
                $actor,
                'attach_file',
                "attached a file to {$employeeName}'s entry on {$entry->date}",
                $entry->id
            );
        }

        $entry->save();

        // Log status change with employee name
        if ($oldStatus !== $entry->status) {
            ActivityLogger::log(
                $actor,
                'update_status',
                "changed {$employeeName}'s status from {$oldStatus} to {$entry->status} on {$entry->date}",
                $entry->id
            );
        }

        // Log remarks change
        if ($oldRemarks !== $entry->remarks) {
            ActivityLogger::log(
                $actor,
                'update_remarks',
                "updated remarks for {$employeeName} on {$entry->date}",
                $entry->id
            );
        }

        $entry->load('employee');

        return response()->json($entry);
    }

    /**
     * DELETE ENTRY (ADMIN ONLY)
     */
    public function destroy(Request $request, $id)
    {
        $user = $this->ensureAdmin($request);

        $entry = CalendarEntry::findOrFail($id);

        if ($entry->attachment_path) {
            Storage::disk('public')->delete($entry->attachment_path);
        }

        $employee = User::find($entry->employee_id);
        $employeeName = $employee ? $employee->name : "Employee #{$entry->employee_id}";

        $actor = $user->name ?? 'Admin';

        ActivityLogger::log(
            $actor,
            'delete',
            "deleted calendar entry for {$employeeName} on {$entry->date}",
            $entry->id
        );

        $entry->delete();

        return response()->json(null, 204);
    }

    /**
     * DOWNLOAD ATTACHMENT
     */
    public function download(Request $request, $id)
    {
        $entry = CalendarEntry::findOrFail($id);

        if (!$entry->attachment_path) {
            return response()->json(['error' => 'No attachment found'], 404);
        }

        $fullPath = storage_path('app/public/' . $entry->attachment_path);

        if (!file_exists($fullPath)) {
            return response()->json(['error' => 'File not found'], 404);
        }

        $fileName = $entry->original_file_name ?? basename($entry->attachment_path);

        $response = new BinaryFileResponse($fullPath);
        $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT, $fileName);

        return $response;
    }
}
