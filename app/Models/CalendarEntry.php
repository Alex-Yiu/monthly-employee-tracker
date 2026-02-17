<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CalendarEntry extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'date',
        'name',
        'status',
        'remarks',
        'color',

        // ✅ leave fields
        'leave_type',
        'leave_type_other',

        // ✅ attachment fields
        'attachment_path',
        'original_file_name',
        'file_name',
        'file_base64',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }
}
