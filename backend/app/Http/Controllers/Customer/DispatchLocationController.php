<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Support\JordanAreas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DispatchLocationController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'area' => ['required', Rule::in(array_keys(JordanAreas::names()))],
            'street' => ['sometimes', 'required', 'string', 'min:2', 'max:120'],
        ]);

        $locations = json_decode(file_get_contents(resource_path('data/jordan-streets.json')), true, flags: JSON_THROW_ON_ERROR);
        $area = $data['area'];
        $center = $locations['centers'][$area] ?? null;
        $approximate = $center === null;
        if ($approximate) {
            foreach (config('jordan_areas') as $parent => [, $districts]) {
                if (isset($districts[$area])) {
                    $center = $locations['centers'][$parent] ?? null;
                    break;
                }
            }
        }

        if (! isset($data['street'])) {
            return response()->json(['data' => $center ? [$center + ['approximate' => $approximate]] : []]);
        }

        if (! isset($center['point'])) {
            return response()->json(['data' => []]);
        }

        $query = $this->normalize($data['street']);
        [$latitude, $longitude] = $center['point'];
        $radius = $center['zoom'] === 15 ? 6 : 20;
        $matches = [];
        foreach ($locations['roads'] as [$label, $lat, $lon]) {
            $distance = hypot(($lat - $latitude) * 111, ($lon - $longitude) * 95);
            if ($distance > $radius) {
                continue;
            }

            $name = $this->normalize($label);
            if ($query === '' || ! str_contains($name, $query)) {
                continue;
            }

            if (! isset($matches[$name]) || $distance < $matches[$name]['distance']) {
                $matches[$name] = ['label' => $label, 'point' => [$lat, $lon], 'distance' => $distance, 'exact' => $name === $query];
            }
        }

        $ordered = collect($matches)->sortBy(fn (array $match) => [! $match['exact'], $match['distance']])
            ->take(5)->map(fn (array $match) => ['label' => $match['label'], 'point' => $match['point']])->values();

        return response()->json(['data' => $ordered]);
    }

    private function normalize(string $text): string
    {
        return preg_replace('/[^\p{L}\p{N}]+/u', '', strtr(mb_strtolower($text), [
            'أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ة' => 'ه', 'ى' => 'ي', 'ـ' => '',
        ]));
    }
}
