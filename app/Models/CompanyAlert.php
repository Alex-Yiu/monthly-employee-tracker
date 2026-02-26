<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CompanyAlert extends Model
{
    use HasFactory;

    protected $fillable = [
        'date',
        'type',      // blue | red
        'remarks',
        'created_by',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
    ];
}