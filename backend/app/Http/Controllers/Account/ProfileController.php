<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\UpdateProfileRequest;
use App\Models\User;
use App\Services\SiteImages;
use App\Services\UpdateProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return $this->profile($request->user());
    }

    public function update(UpdateProfileRequest $request, UpdateProfile $profiles): JsonResponse
    {
        return $this->profile($profiles->save($request->user(), $request->validated(), $request->file('photo')));
    }

    public function photo(Request $request, UpdateProfile $profiles): Response
    {
        $photo = $profiles->photoResponse($request->user());
        abort_unless($photo, 404);

        return $photo;
    }

    private function profile(User $user): JsonResponse
    {
        return response()->json(['data' => $user->only(['id', 'first_name', 'last_name', 'email', 'phone', 'location', 'area']) + [
            'photo_url' => UpdateProfile::photoUrl($user) ?? ($user->role === 'vendor' ? app(SiteImages::class)->technicianPhotoUrl($user) : null),
        ]])->header('Cache-Control', 'no-store, private');
    }
}
