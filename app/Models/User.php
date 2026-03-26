<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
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

    /**
     * ✅ Accessor: profile_photo_url
     *
     * Supports:
     * 1) Uploaded photos stored in: storage/app/public/profile-photos/...
     *    profile_photo = "profile-photos/xxxx.jpg"
     *    url => /storage/profile-photos/xxxx.jpg
     *
     * 2) Preset avatars stored either in:
     *    A) public/profiles/...
     *       profile_photo = "/profiles/foxp3.png" OR "profiles/foxp3.png"
     *       url => /profiles/foxp3.png
     *
     *    B) storage/app/public/profiles/...
     *       url => /storage/profiles/foxp3.png
     *
     * If nothing set => /just_profile.jpg
     */
    public function getProfilePhotoUrlAttribute()
    {
        $photo = $this->profile_photo;

        // Default image
        if (!$photo) {
            return asset('just_profile.jpg');
        }

        // Normalize (remove leading slash)
        $normalized = ltrim($photo, '/');

        // ✅ PRESET AVATARS: profiles/....
        if (str_starts_with($normalized, 'profiles/')) {
            // 1) Try public path first => /profiles/...
            $publicPath = public_path($normalized);
            if (file_exists($publicPath)) {
                return url('/' . $normalized);
            }

            // 2) Fallback to storage => /storage/profiles/...
            if (Storage::disk('public')->exists($normalized)) {
                return Storage::disk('public')->url($normalized);
            }

            // If file missing, still return public URL (so you can notice broken file)
            return url('/' . $normalized);
        }

        // ✅ UPLOADED PHOTOS: profile-photos/....
        //    (stored in storage/app/public/profile-photos)
        if (str_starts_with($normalized, 'profile-photos/')) {
            return Storage::disk('public')->url($normalized);
        }

        /**
         * ✅ Backward compatibility / other cases:
         * If the value already starts with "storage/", return as-is.
         * If it's any other relative path, try public disk.
         */
        if (str_starts_with($normalized, 'storage/')) {
            return url('/' . $normalized);
        }

        // Try public disk for anything else stored there
        if (Storage::disk('public')->exists($normalized)) {
            return Storage::disk('public')->url($normalized);
        }

        // Last resort: treat as public file
        return url('/' . $normalized);
    }
    public function userBalance()
    {

        return $this->hasMany(UserBalance::class);
    }
}
