<?php

namespace App\Helpers;

use App\Models\ActivityLog;

class ActivityLogger
{
    public static function log($actor, $action, $description, $entryId = null)
    {
        ActivityLog::create([
            'actor' => $actor,
            'action' => $action,
            'description' => $description,
            'entry_id' => $entryId,
        ]);
    }
}
