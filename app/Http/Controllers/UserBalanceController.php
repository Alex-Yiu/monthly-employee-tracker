<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserBalance;
use Illuminate\Http\Request;

class UserBalanceController extends Controller
{

    public function index()
    {

        $userBalance = UserBalance::all();
        return response()->json(['balance' => $userBalance]);
    }

    public function store(Request $request)
    {
        //
    }

    public function show(UserBalance $userBalance)
    {
        $VL = $userBalance->current_vl
            - ($userBalance->undertime + ($userBalance->vl_balance ?? $userBalance->fl_balance ?? 0))
            + 1.25;

        $SL = $userBalance->current_fl
            - ($userBalance->used_fl + 1.25);

        $otherFormulaForVL = 1.25
            - ($userBalance->undertime + ($userBalance->vl_balance ?? $userBalance->fl_balance ?? 0))
            + $userBalance->current_vl;

        return response()->json([
            'VL'    => $VL,
            'SL'    => $SL,
            'Other' => $otherFormulaForVL,
        ]);
    }
}
