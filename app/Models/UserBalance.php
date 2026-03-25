<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserBalance extends Model
{
    protected $fillable = [
        'calendar_entry_id',
        'undertime',
        'current_vl',
        'current_fl',
        'used_vl',
        'used_fl',
    ];

    public function calendarEntry()
    {
        return $this->belongsTo(CalendarEntry::class);
    }
}
