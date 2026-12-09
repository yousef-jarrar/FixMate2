<?php

namespace App\Services;

use App\Models\User;
use App\Models\VendorProfile;
use App\Services\Admin\AdminRequestNotifications;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class SubmitTechnicianApplication
{
    public function __construct(private AdminRequestNotifications $notifications) {}

    public function submit(User $applicant, array $data): VendorProfile
    {
        $permitPath = null;

        try {
            return DB::transaction(function () use ($applicant, $data, &$permitPath) {
                $user = User::lockForUpdate()->findOrFail($applicant->id);
                abort_unless($user->status === 'active' && $user->role === 'customer', 403);
                abort_if(VendorProfile::where('user_id', $user->id)->exists(), 409, 'You already have a technician application.');

                if (isset($data['work_permit'])) {
                    $permitPath = $data['work_permit']->store('vendor-permits', 'local');
                    abort_if($permitPath === false, 503, 'Could not save the work permit. Try again.');
                }

                $application = VendorProfile::forceCreate([
                    'user_id' => $user->id,
                    'work_type' => $data['work_type'],
                    'experience_years' => $data['experience_years'],
                    'bio' => $data['bio'],
                    'nationality' => $data['nationality'],
                    'national_number' => $data['national_number'] ?? null,
                    'country_of_origin' => $data['country_of_origin'] ?? null,
                    'work_permit_path' => $permitPath,
                    'permit_expiry_date' => $data['permit_expiry_date'] ?? null,
                    'application_status' => 'pending',
                    'applied_at' => now(),
                ]);
                $this->notifications->send('vendor_application', $application->id,
                    'New technician application awaiting review', trim($user->first_name.' '.$user->last_name));

                return $application;
            });
        } catch (Throwable $exception) {
            if (is_string($permitPath)) {
                Storage::disk('local')->delete($permitPath);
            }

            throw $exception;
        }
    }
}
