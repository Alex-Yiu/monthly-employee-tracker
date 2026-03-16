<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

class DashboardEntriesExport implements
    FromCollection,
    WithHeadings,
    WithMapping,
    ShouldAutoSize,
    WithColumnWidths,
    WithStyles,
    WithEvents
{
    protected Collection $rows;

    public function __construct(Collection $rows)
    {
        $this->rows = $rows;
    }

    public function collection(): Collection
    {
        return $this->rows;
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

    public function map($row): array
    {
        return [
            $row->employee_id,
            $row->name,
            $row->date ? ExcelDate::stringToExcel(date('Y-m-d', strtotime($row->date))) : null,
            $this->formatStatus($row->status),
            $row->leave_type ? $this->formatTextLabel($row->leave_type) : '',
            $row->leave_type_other ?? '',
            $row->remarks ?? '',
            $row->has_attachment ? 'Yes' : 'No',
            $row->original_file_name ?? '',
            $row->created_at ? ExcelDate::stringToExcel(date('Y-m-d H:i:s', strtotime($row->created_at))) : null,
            $row->updated_at ? ExcelDate::stringToExcel(date('Y-m-d H:i:s', strtotime($row->updated_at))) : null,
        ];
    }

    private function formatStatus(?string $value): string
    {
        if (!$value) return '';
        return $this->formatTextLabel($value);
    }

    private function formatTextLabel(string $value): string
    {
        return ucwords(str_replace('_', ' ', $value));
    }

    public function columnWidths(): array
    {
        return [
            'A' => 14, // Employee ID
            'B' => 28, // Name
            'C' => 14, // Date
            'D' => 24, // Status
            'E' => 24, // Leave Type
            'F' => 26, // Leave Type Other
            'G' => 36, // Remarks
            'H' => 16, // Has Attachment
            'I' => 28, // Original File Name
            'J' => 22, // Created At
            'K' => 22, // Updated At
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => [
                    'bold' => true,
                    'color' => ['rgb' => 'FFFFFF'],
                    'size' => 11,
                ],
                'fill' => [
                    'fillType' => 'solid',
                    'startColor' => ['rgb' => 'F28920'],
                ],
                'alignment' => [
                    'vertical' => 'center',
                    'horizontal' => 'center',
                ],
            ],
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $highestRow = $sheet->getHighestRow();  

                // Freeze header row
                $sheet->freezePane('A2');

                // Auto filter on header row
                $sheet->setAutoFilter("A1:K{$highestRow}");

                // Row height for header
                $sheet->getRowDimension(1)->setRowHeight(24);

                // General alignment
                $sheet->getStyle("A1:K{$highestRow}")->getAlignment()->setVertical('center');

                // Wrap text for longer-content columns
                $sheet->getStyle("B1:K{$highestRow}")->getAlignment()->setWrapText(true);

                // Left align text-heavy columns
                $sheet->getStyle("B2:K{$highestRow}")->getAlignment()->setHorizontal('left');

                // Center smaller utility columns
                $sheet->getStyle("A2:A{$highestRow}")->getAlignment()->setHorizontal('center');
                $sheet->getStyle("C2:C{$highestRow}")->getAlignment()->setHorizontal('center');
                $sheet->getStyle("H2:H{$highestRow}")->getAlignment()->setHorizontal('center');

                // Date format for Date column
                $sheet->getStyle("C2:C{$highestRow}")
                    ->getNumberFormat()
                    ->setFormatCode('m/d/yyyy');

                // Datetime format for Created At / Updated At
                $sheet->getStyle("J2:K{$highestRow}")
                    ->getNumberFormat()
                    ->setFormatCode('m/d/yyyy h:mm AM/PM');

                // Thin borders for all used cells
                $sheet->getStyle("A1:K{$highestRow}")->applyFromArray([
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => \PhpOffice\PhpSpreadsheet\Style\Border::BORDER_THIN,
                            'color' => ['rgb' => 'D9D9D9'],
                        ],
                    ],
                ]);
            },
        ];
    }
}