<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Support\Facades\Storage;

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
        'recovery_favorite_color',
        'recovery_pet_name',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'recovery_favorite_color',
        'recovery_pet_name',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected $appends = ['profile_photo_url'];

    public function getProfilePhotoUrlAttribute()
    {
        $photo = $this->profile_photo;

        if (!$photo) {
            return asset('just_profile.jpg');
        }

        $normalized = ltrim($photo, '/');

        if (str_starts_with($normalized, 'profiles/')) {
            $publicPath = public_path($normalized);
            if (file_exists($publicPath)) {
                return url('/' . $normalized);
            }

            if (Storage::disk('public')->exists($normalized)) {
                return Storage::disk('public')->url($normalized);
            }

            return url('/' . $normalized);
        }

        if (str_starts_with($normalized, 'profile-photos/')) {
            return Storage::disk('public')->url($normalized);
        }

        if (str_starts_with($normalized, 'storage/')) {
            return url('/' . $normalized);
        }

        if (Storage::disk('public')->exists($normalized)) {
            return Storage::disk('public')->url($normalized);
        }

        return url('/' . $normalized);
    }
}