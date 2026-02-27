<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    protected $fillable = [
        'name',
        'first_name',
        'middle_name',
        'last_name',
        'suffix',
        'email',
        'password',
        'role',
        'profile_photo',
        'position',
        'unit', 
        'section_head',
        'regional_director',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    // ✅ Automatically include this in API responses
    protected $appends = ['profile_photo_url'];

    // ✅ Accessor
    public function getProfilePhotoUrlAttribute()
    {
        if (!$this->profile_photo) {
            return asset('just_profile.jpg'); 
        }

        // profile_photo example: profile-photos/xxxxx.jpg
        return asset('storage/' . $this->profile_photo);
    }
}
