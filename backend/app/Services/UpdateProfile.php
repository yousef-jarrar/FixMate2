<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class UpdateProfile
{
    public function __construct(private SiteImages $images) {}

    public function save(User $user, array $fields, ?UploadedFile $photo): User
    {
        $role = $user->role;
        $directory = self::photoDirectory($user);
        $path = $photo ? $this->images->store($photo, $directory, authenticated: true) : null;

        try {
            [$current, $oldPath] = DB::transaction(function () use ($user, $fields, $path, $role) {
                $current = User::lockForUpdate()->findOrFail($user->id);
                abort_unless($current->role === $role && in_array($role, ['customer', 'vendor'], true)
                    && $current->status === 'active', 403);
                if (strcasecmp($fields['email'], $current->email) !== 0
                    && ! Hash::check($fields['current_password'] ?? '', $current->password)) {
                    throw ValidationException::withMessages(['current_password' => __('The password is incorrect.')]);
                }
                $oldPath = self::photoReference($current);
                $current->forceFill(Arr::only($fields, ['first_name', 'last_name', 'email', 'phone', 'location', 'area']));
                if ($path) {
                    $current->profile_image = $path;
                }
                $current->save();

                return [$current, $oldPath];
            }, 3);
        } catch (Throwable $failure) {
            if ($path) {
                $this->images->delete($path, $directory, authenticated: true);
            }
            throw $failure;
        }

        if ($path && $oldPath) {
            $this->images->delete($oldPath, $directory, authenticated: true);
        }

        return $current;
    }

    public static function photoReference(User $user): ?string
    {
        $path = $user->profile_image;
        if (! is_string($path)) {
            return null;
        }
        $directory = self::photoDirectory($user);

        if (SiteImages::authenticatedReference($path, $directory)) {
            return $path;
        }

        return preg_match('~\A'.preg_quote($directory, '~').'/[a-zA-Z0-9]+\.(?:jpg|jpeg|png|webp)\z~', $path)
            && Storage::disk('local')->fileExists($path) ? $path : null;
    }

    public function photoResponse(User $user): ?Response
    {
        $path = self::photoReference($user);
        if ($path === null) {
            return null;
        }
        if (str_starts_with($path, 'cloudinary:')) {
            return $this->images->authenticatedPhoto($path, self::photoDirectory($user));
        }

        $disk = Storage::disk('local');
        $type = $disk->mimeType($path);
        if (! in_array($type, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            return null;
        }

        return $disk->response($path, null, [
            'Cache-Control' => 'no-store, private',
            'Content-Type' => $type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public static function photoUrl(User $user): ?string
    {
        $path = self::photoReference($user);

        return $path === null ? null : route('api.'.$user->role.'.profile.photo', ['v' => hash('sha256', $path)]);
    }

    public static function photoDirectory(User $user): string
    {
        return $user->role === 'vendor' ? 'vendor-photos/'.$user->id : 'customer-photos';
    }
}
