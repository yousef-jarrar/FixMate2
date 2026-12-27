<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\UpdateProfileRequest;
use App\Http\Resources\Customer\BookingResource;
use App\Models\Booking;
use App\Models\RapidRequest;
use App\Models\Review;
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

    public function overview(Request $request, SiteImages $images): JsonResponse
    {
        $customer = $request->user()->id;
        $bookings = Booking::where('customer_id', $customer);
        $now = now('Asia/Amman');
        $today = $now->toDateString();
        $visit = (clone $bookings)->whereIn('status', ['paid', 'confirmed', 'approved', 'awaiting_payment'])
            ->blockingSlot()
            ->where(fn ($dates) => $dates->where('booking_date', '>', $today)
                ->orWhere(fn ($day) => $day->where('booking_date', $today)->where('start_time', '>=', $now->toTimeString())))
            ->orderBy('booking_date')->orderBy('start_time')->orderBy('id')
            ->with(['vendorService.vendor', 'payment'])->first();

        $next = null;
        if ($visit) {
            $vendor = $visit->vendorService->vendor;
            $next = (new BookingResource($visit))->resolve($request) + [
                'photo' => $images->technicianPhotoUrl($vendor),
                'rating' => Review::publishedTechnicianReviews()->where('reviewed_user_id', $vendor->id)->avg('rating'),
            ];
        }

        return response()->json(['data' => [
            'bookings' => $bookings->count(),
            'completed' => $bookings->where('status', 'completed')->count(),
            'rapid' => RapidRequest::where('customer_id', $customer)->whereNull('customer_deleted_at')->count(),
            'next' => $next,
        ]])->header('Cache-Control', 'no-store, private');
    }

    public function password(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'current_password:web'],
            'password' => ['bail', 'required', 'string', 'min:8', 'different:current_password', 'confirmed',
                function (string $attribute, string $value, \Closure $fail) {
                    if (strlen($value) > 72 || str_contains($value, "\0")) {
                        $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => 72]));
                    }
                },
            ],
        ]);
        $user = $request->user();
        $user->password = $data['password'];
        $user->setRememberToken(\Illuminate\Support\Str::random(60));
        $user->save();
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json(['updated' => true]);
    }

    private function profile(User $user): JsonResponse
    {
        return response()->json(['data' => $user->only(['id', 'first_name', 'last_name', 'email', 'phone', 'location', 'area']) + [
            'joined_at' => $user->created_at?->toIso8601String(),
            'photo_url' => UpdateProfile::photoUrl($user) ?? ($user->role === 'vendor' ? app(SiteImages::class)->technicianPhotoUrl($user) : null),
        ]])->header('Cache-Control', 'no-store, private');
    }
}
