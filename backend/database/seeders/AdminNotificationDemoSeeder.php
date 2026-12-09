<?php

namespace Database\Seeders;

use App\Models\Notification;
use App\Models\RefundRequest;
use App\Models\User;
use App\Models\VendorProfile;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AdminNotificationDemoSeeder extends Seeder
{
    public function run(): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);

        $walkthrough = fn (Builder $query) => $query->where('email', 'like', '%@walkthrough.fixmate.example');
        $applications = VendorProfile::where('application_status', 'pending')
            ->whereHas('user', $walkthrough)->with('user:id,first_name,last_name')->orderBy('id')->limit(2)->get();
        $refunds = RefundRequest::whereIn('status', ['pending', 'accepted'])
            ->whereHas('customer', $walkthrough)->with('booking:id,service_name')->orderBy('id')->limit(2)->get();

        DB::transaction(function () use ($applications, $refunds) {
            $admins = User::where('role', 'admin')->where('status', 'active')->pluck('id');
            foreach ($admins as $admin) {
                foreach ($applications as $application) {
                    Notification::firstOrCreate([
                        'user_id' => $admin, 'type' => 'vendor_application', 'action_record_id' => $application->id,
                    ], [
                        'title' => 'Demo technician application awaiting review',
                        'message' => trim($application->user->first_name.' '.$application->user->last_name),
                    ]);
                }

                foreach ($refunds as $refund) {
                    Notification::firstOrCreate([
                        'user_id' => $admin, 'type' => 'refund', 'action_record_id' => $refund->id,
                    ], [
                        'booking_id' => $refund->booking_id,
                        'title' => $refund->status === 'pending' ? 'Demo refund request awaiting review' : 'Demo refund approved',
                        'message' => $refund->booking->service_name,
                    ]);
                }
            }
        });
    }
}
