<?php

namespace App\Services;

use App\Models\PortfolioProject;
use App\Models\VendorService;
use App\Services\Customer\CustomerSchedule;
use Illuminate\Support\Collection;

class TechnicianHighlights
{
    public function __construct(private CustomerSchedule $schedule, private SiteImages $images) {}

    public function forVendors(Collection $ids): array
    {
        $offers = VendorService::bookable()->whereIn('vendor_id', $ids)
            ->get(['id', 'vendor_id', 'duration_minutes']);
        $this->schedule->markToday($offers, request()->user('web'));
        $available = $offers->where('available_today', true)->pluck('vendor_id')->flip();

        $ranked = PortfolioProject::whereIn('vendor_id', $ids)->where('is_active', true)
            ->whereHas('images', fn ($query) => $query->where('is_active', true))
            ->selectRaw('id, vendor_id, ROW_NUMBER() OVER (PARTITION BY vendor_id ORDER BY id DESC) AS position');
        $projects = PortfolioProject::fromSub($ranked, 'projects')->where('position', '<=', 3)
            ->with(['images' => fn ($query) => $query->where('is_active', true)->orderBy('id')->limit(1)])
            ->orderByDesc('id')->get()->groupBy('vendor_id');

        return $ids->mapWithKeys(fn ($id) => [$id => [
            'available_today' => $available->has($id),
            'work_samples' => $projects->get($id, collect())->pluck('images')->flatten(1)
                ->map(fn ($image) => $this->images->portfolioImageUrl($image))->filter()->values(),
        ]])->all();
    }
}
