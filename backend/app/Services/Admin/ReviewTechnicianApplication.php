<?php

namespace App\Services\Admin;

use App\Models\Notification;
use App\Models\VendorProfile;
use App\Services\PrivateDocuments;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReviewTechnicianApplication
{
    public function __construct(private PrivateDocuments $permits) {}

    public function decide(int $id, bool $approve, bool $reviewed = false): string
    {
        DB::transaction(function () use ($id, $approve, $reviewed) {
            $application = VendorProfile::where('application_status', 'pending')->lockForUpdate()->findOrFail($id);
            $applicant = $application->user()->lockForUpdate()->firstOrFail();

            if ($approve) {
                $this->verifyIdentity($application, $reviewed);
                abort_if($applicant->role === 'admin', 422);
                $applicant->role = 'vendor';
                $applicant->save();
            }

            $application->application_status = $approve ? 'approved' : 'rejected';
            $application->save();

            $site = config('app.name');
            Notification::create([
                'user_id' => $applicant->id,
                'type' => 'vendor_application',
                'title' => $approve ? 'تمت الموافقة على طلب الانضمام' : 'لم تتم الموافقة على طلب الانضمام',
                'message' => $approve
                    ? 'تهانينا! تمت الموافقة على طلب انضمامك كفني في '.$site.'.'
                    : 'نعتذر، لم تتم الموافقة على طلب انضمامك كفني في '.$site.'.',
            ]);
        }, 3);

        return $approve ? __('تمت الموافقة على طلب انضمام الفني بنجاح.') : __('تم رفض طلب انضمام الفني.');
    }

    private function verifyIdentity(VendorProfile $application, bool $reviewed): void
    {
        if (! $reviewed) {
            throw ValidationException::withMessages(['permit_reviewed' => __('يجب تأكيد مراجعة الهوية أو التصريح.')]);
        }

        if ($application->nationality === 'jordanian') {
            if (blank($application->readableNationalNumber())) {
                throw ValidationException::withMessages(['permit_reviewed' => __('لا يمكن الموافقة دون الرقم الوطني.')]);
            }

            return;
        }

        if (! $this->permits->exists($application->work_permit_path, 'vendor-permits') || ! $application->permit_expiry_date || $application->permit_expiry_date->lt(today())) {
            throw ValidationException::withMessages(['permit_reviewed' => __('لا يمكن الموافقة دون تصريح عمل مرفق وساري المفعول.')]);
        }
    }
}
