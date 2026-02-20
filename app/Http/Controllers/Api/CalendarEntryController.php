<?php

namespace App\Http\Controllers\Api;

use App\Helpers\ActivityLogger;
use App\Http\Controllers\Controller;
use App\Models\CalendarEntry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;

class CalendarEntryController extends Controller
{
    /**
     * ✅ Admin guard:
     * Only admins can create/update/delete entries.
     * Employees can still view (index) and download.
     */
    private function ensureAdmin(Request $request)
    {
        $user = $request->user();

        // If you put routes behind auth:sanctum, $user exists.
        // If not authenticated, treat as forbidden for mutations.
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

        return $query->get();
    }

    /**
     * CREATE ENTRY (ADMIN ONLY)
     */
    public function store(Request $request)
    {
        $user = $this->ensureAdmin($request);

        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'date' => 'required|date|date_format:Y-m-d',
            'name' => 'nullable|string|max:255',
            'status' => 'required|in:on_leave,cto,auto_offset,on_leave_not_filed,auto_offset_not_filed,on_duty',
            'remarks' => 'nullable|string|max:1000',
            'color' => 'required|string|max:20',
            'attachment' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',

            // ✅ Leave fields
            'leave_type' => 'nullable|string|max:255',

            // ✅ match UI (letters + spaces + hyphen + apostrophe)
            'leave_type_other' => ['nullable', 'string', 'max:255', "regex:/^[A-Za-z\s\-\']+$/"],
        ]);

        $data = $validated;

        // ✅ Keep leave fields ONLY for leave statuses
        $isLeaveStatus = in_array($data['status'], ['on_leave', 'on_leave_not_filed']);
        if (!$isLeaveStatus) {
            $data['leave_type'] = null;
            $data['leave_type_other'] = null;
        } else {
            // if leave_type is not "Others", clear leave_type_other
            if (($data['leave_type'] ?? null) !== 'Others') {
                $data['leave_type_other'] = null;
            }
        }

        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('attachments', 'public');

            $data['attachment_path'] = $path;
            $data['original_file_name'] = $file->getClientOriginalName();
        }

        $entry = CalendarEntry::create($data);

        $actor = $user->name ?? 'Admin';

        ActivityLogger::log(
            $actor,
            'create',
            "created a calendar entry for {$entry->name} on {$entry->date}",
            $entry->id
        );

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

        Log::info('UPDATE REQUEST DATA', $request->all());

        $validated = $request->validate([
            'status' => 'sometimes|required|string',
            'color' => 'sometimes|nullable|string',
            'remarks' => 'sometimes|nullable|string|max:1000',
            'attachment' => 'sometimes|file|mimes:jpg,jpeg,png,pdf|max:10240',
            'clear_attachment' => 'sometimes|boolean',

            // ✅ Leave fields
            'leave_type' => 'sometimes|nullable|string|max:255',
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

        // ✅ leave fields
        if ($request->has('leave_type')) {
            $entry->leave_type = $validated['leave_type'];
        }
        if ($request->has('leave_type_other')) {
            $entry->leave_type_other = $validated['leave_type_other'];
        }

        // ✅ Enforce leave rules based on FINAL status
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

        // 🧹 REMOVE EXISTING FILE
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
                "removed attachment from {$entry->name}'s entry on {$entry->date}",
                $entry->id
            );
        }

        // 📎 UPLOAD NEW FILE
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
                "attached a file to {$entry->name}'s entry on {$entry->date}",
                $entry->id
            );
        }

        $entry->save();

        if ($oldStatus !== $entry->status) {
            ActivityLogger::log(
                $actor,
                'update_status',
                "changed {$entry->name}'s status from **{$oldStatus}** to **{$entry->status}**",
                $entry->id
            );
        }

        if ($oldRemarks !== $entry->remarks) {
            ActivityLogger::log(
                $actor,
                'update_remarks',
                "updated remarks for {$entry->name}'s entry on {$entry->date}",
                $entry->id
            );
        }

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

        $actor = $user->name ?? 'Admin';

        ActivityLogger::log(
            $actor,
            'delete',
            "deleted calendar entry of {$entry->name} on {$entry->date}",
            $entry->id
        );

        $entry->delete();

        return response()->json(null, 204);
    }

    /**
     * DOWNLOAD (viewable by employees)
     * If you want admin-only downloads too, call ensureAdmin() here.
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