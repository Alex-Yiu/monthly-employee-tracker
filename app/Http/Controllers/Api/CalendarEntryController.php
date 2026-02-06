<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEntry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\ResponseHeaderBag;

class CalendarEntryController extends Controller
{
    public function index(Request $request)
    {
        $query = CalendarEntry::query();
        if ($request->has('month')) {
            $query->where('date', 'like', $request->month . '%');
        }
        return $query->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'date' => 'required|date|date_format:Y-m-d',
            'name' => 'nullable|string|max:255',
            'status' => 'required|in:on_leave,cto,auto_offset,on_leave_not_filed,auto_offset_not_filed,on_duty',
            'remarks' => 'nullable|string|max:1000',
            'color' => 'required|string|max:20',
            'attachment' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
        ]);

        $data = $validated;

        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('attachments', 'public');
            $data['attachment_path'] = $path;
            $data['original_file_name'] = $file->getClientOriginalName();
        }

        $entry = CalendarEntry::create($data);

        return response()->json($entry, 201);
    }

    public function update(Request $request, $id)
    {
        $entry = CalendarEntry::findOrFail($id);

        $validated = $request->validate([
            'employee_id' => 'sometimes|exists:employees,id',
            'date' => 'sometimes|date|date_format:Y-m-d',
            'name' => 'nullable|string|max:255',
            'status' => 'sometimes|in:on_leave,cto,auto_offset,on_leave_not_filed,auto_offset_not_filed,on_duty',
            'remarks' => 'nullable|string|max:1000',
            'color' => 'sometimes|string|max:20',
            'attachment' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'clear_attachment' => 'nullable|boolean',
        ]);

        $data = $validated;

        if ($request->hasFile('attachment')) {
            if ($entry->attachment_path) {
                Storage::disk('public')->delete($entry->attachment_path);
            }
            $file = $request->file('attachment');
            $path = $file->store('attachments', 'public');
            $data['attachment_path'] = $path;
            $data['original_file_name'] = $file->getClientOriginalName();
        } elseif ($validated['clear_attachment'] ?? false) {
            if ($entry->attachment_path) {
                Storage::disk('public')->delete($entry->attachment_path);
            }
            $data['attachment_path'] = null;
            $data['original_file_name'] = null;
        }

        $entry->update($data);

        return response()->json($entry);
    }

    public function destroy($id)
    {
        $entry = CalendarEntry::findOrFail($id);

        if ($entry->attachment_path) {
            Storage::disk('public')->delete($entry->attachment_path);
        }

        $entry->delete();

        return response()->json(null, 204);
    }

    public function download($id)
    {
        $entry = CalendarEntry::findOrFail($id);

        if (!$entry->attachment_path) {
            Log::warning("No attachment_path for entry ID {$id}");
            return response()->json(['error' => 'No attachment found'], 404);
        }

        $fullPath = storage_path('app/public/' . $entry->attachment_path);

        if (!file_exists($fullPath)) {
            Log::error("File not found for entry {$id}", ['path' => $fullPath]);
            return response()->json(['error' => 'File not found'], 404);
        }

        $fileName = $entry->original_file_name ?? basename($entry->attachment_path);

        $response = new BinaryFileResponse($fullPath);
        $response->setContentDisposition(ResponseHeaderBag::DISPOSITION_ATTACHMENT, $fileName);

        return $response;
    }
}