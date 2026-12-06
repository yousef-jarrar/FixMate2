<?php

namespace App\Services\Customer;

use App\Models\VendorService;
use App\Support\JordanAreas;
use Illuminate\Database\Eloquent\Builder;

class NearbyTechnicians
{
    public function offers(int|array $serviceIds): Builder
    {
        return VendorService::bookable()->whereIn('service_id', (array) $serviceIds)
            ->whereHas('vendor.vendorProfile', fn (Builder $profiles) => $profiles->where('application_status', 'approved'))
            ->with('vendor.vendorProfile:id,user_id,service_areas,base_latitude,base_longitude', 'service.category:id,name');
    }

    public function covers(VendorService $offer, string $area): bool
    {
        return $this->matchesCoverage($offer, JordanAreas::covering($area));
    }

    public function coverageRank(VendorService $offer, string $city, ?string $neighborhood): ?int
    {
        $region = config('jordan_areas')[$city] ?? null;
        if ($region === null) {
            return $this->covers($offer, $city) ? 0 : null;
        }

        [$english, $districts] = $region;
        $cityNames = [$city, $english];
        if ($neighborhood === null || trim($neighborhood) === '') {
            return $this->matchesCoverage($offer, [...$cityNames, ...array_keys($districts), ...array_values($districts)]) ? 0 : null;
        }

        $districtNames = [$neighborhood];
        foreach ($districts as $arabic => $translation) {
            if (in_array($this->normalize($neighborhood), [$this->normalize($arabic), $this->normalize($translation)], true)) {
                $districtNames = [$arabic, $translation];
                break;
            }
        }

        if ($this->matchesCoverage($offer, $districtNames)) {
            return 0;
        }

        return $this->matchesCoverage($offer, $cityNames) ? 1 : null;
    }

    public function distanceToOffer(VendorService $offer, ?array $position): ?float
    {
        $profile = $offer->vendor->vendorProfile;
        if ($position === null || $profile?->base_latitude === null || $profile->base_longitude === null) {
            return null;
        }

        return $this->distance($position[0], $position[1], $profile->base_latitude, $profile->base_longitude);
    }

    private function matchesCoverage(VendorService $offer, array $names): bool
    {
        $coverage = array_filter($offer->vendor->vendorProfile?->service_areas ?? [], 'is_string');

        return array_intersect(array_map($this->normalize(...), $coverage), array_map($this->normalize(...), $names)) !== [];
    }

    private function normalize(string $name): string
    {
        $name = preg_replace('/[\p{M}ـ]/u', '', $name);

        return mb_strtolower(trim(preg_replace('/\s+/u', ' ', strtr($name, [
            'أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ى' => 'ي',
        ]))));
    }

    public function distance(float $latitude, float $longitude, float $targetLatitude, float $targetLongitude): float
    {
        $a = sin(deg2rad($targetLatitude - $latitude) / 2) ** 2
            + cos(deg2rad($latitude)) * cos(deg2rad($targetLatitude)) * sin(deg2rad($targetLongitude - $longitude) / 2) ** 2;

        return round(12742 * asin(sqrt(min(1, $a))), 1);
    }
}
