<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;

class DashboardEntriesCsvExport implements FromCollection, WithHeadings
{
    protected Collection $rows;

    public function __construct(Collection $rows)
    {
        $this->rows = $rows;
    }

    public function collection(): Collection
    {
        return $this->rows->map(function ($row) {
            return [
                'Employee ID' => $row->employee_id ?? '',
                'Name' => $row->name ?? '',
                'Date' => $row->date
                    ? $this->asExcelText(date('m/d/Y', strtotime($row->date)))
                    : '',
                'Status' => $this->formatTextLabel($row->status),
                'Leave Type' => $row->leave_type ? $this->formatTextLabel($row->leave_type) : '',
                'Leave Type Other' => $row->leave_type_other ?? '',
                'Remarks' => $row->remarks ?? '',
                'Has Attachment' => $row->has_attachment ? 'Yes' : 'No',
                'Original File Name' => $row->original_file_name ?? '',
                'Created At' => $row->created_at
                    ? $this->asExcelText(date('m/d/Y g:i A', strtotime($row->created_at)))
                    : '',
                'Updated At' => $row->updated_at
                    ? $this->asExcelText(date('m/d/Y g:i A', strtotime($row->updated_at)))
                    : '',
            ];
        });
    }

    public function headings(): array
    {
        return [
            'Employee ID',
            'Name',
            'Date',
            'Status',
            'Leave Type',
            'Leave Type Other',
            'Remarks',
            'Has Attachment',
            'Original File Name',
            'Created At',
            'Updated At',
        ];
    }

    private function formatTextLabel(?string $value): string
    {
        if (!$value) {
            return '';
        }

        return ucwords(str_replace('_', ' ', $value));
    }

    private function asExcelText(string $value): string
    {
        $escaped = str_replace('"', '""', $value);
        return "=\"{$escaped}\"";
    }
}