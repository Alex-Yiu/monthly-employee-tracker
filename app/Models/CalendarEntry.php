<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CalendarEntry extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_id',
        'created_by',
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

    /**
     * Relationship to User (since employees are stored in users table)
     */
    public function employee()
    {
        return $this->belongsTo(User::class, 'employee_id');
    }

    /**
     * Alternative cleaner name (recommended to use this in code)
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'employee_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function userBalance()
    {
        return $this->hasMany(UserBalance::class);   // Fixed class name (capital U)
    }
}
