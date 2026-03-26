<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\User;

class UserBalance extends Model
{
    use HasFactory;

    protected $table = 'user_balances';

    protected $fillable = [
        'user_id',

        // VL
        'vl_balance',
        'used_vl',

        // FL
        'fl_balance',
        'used_fl',

        // SL
        'sl_balance',
        'used_sl',

        // Others
        'undertime',

        // Period
        'month',
        'year',
    ];

    protected $casts = [
        'vl_balance' => 'decimal:3',
        'fl_balance' => 'decimal:3',
        'sl_balance' => 'decimal:3',
        'undertime' => 'decimal:3',
        'month' => 'integer',
        'year' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
