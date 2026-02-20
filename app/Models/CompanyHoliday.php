<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CompanyHoliday extends Model
{
    use HasFactory;

    protected $fillable = [
        'date',
        'name',
        'type',       // ✅ NEW
        'created_by',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
    ];
}