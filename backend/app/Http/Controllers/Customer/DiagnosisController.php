<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Services\Customer\RepairDiagnosis;
use App\Support\JordanAreas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DiagnosisController extends Controller
{
    public function areas(): JsonResponse
    {
        $areas = collect(config('jordan_areas'))->map(
            fn (array $region, string $governorate) => [
                'city' => $governorate,
                'label' => $region[0] === 'Balqa'
                    ? (app()->isLocale('en') ? 'As Salt (Balqa)' : 'السلط (البلقاء)')
                    : (app()->isLocale('en') ? $region[0] : $governorate),
                'options' => [$governorate => $region[0]] + $region[1],
            ]
        )->values();

        return response()->json($areas);
    }

    public function __invoke(Request $request, RepairDiagnosis $diagnosis): JsonResponse
    {
        return response()->json($diagnosis->analyze(...$this->diagnosisInput($request)))
            ->header('Cache-Control', 'no-store, private');
    }

    public function live(Request $request, RepairDiagnosis $diagnosis): StreamedResponse
    {
        [$description, $image, $area, $neighborhood, $position] = $this->diagnosisInput($request);

        return response()->stream(function () use ($diagnosis, $description, $image, $area, $neighborhood, $position) {
            try {
                $preview = $diagnosis->previewOffers($description, $area, $neighborhood, $position);
                if (($preview['offers'] ?? []) !== []) {
                    yield $this->frame('offers', $preview);
                }

                yield $this->frame('result', $diagnosis->analyze($description, $image, $area, $neighborhood, $position, $preview));
            } catch (Throwable $failure) {
                report($failure);
                yield $this->frame('error');
            }
        }, 200, [
            'Content-Type' => 'application/x-ndjson; charset=UTF-8',
            'Cache-Control' => 'no-store, private, no-transform',
        ]);
    }

    private function frame(string $type, ?array $data = null): string
    {
        return json_encode(['type' => $type, 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE)."\n";
    }

    private function diagnosisInput(Request $request): array
    {
        $data = $request->validate([
            'problem' => ['required_without:image', 'nullable', 'string', 'max:1000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'visit_area' => ['nullable', 'string', Rule::in(array_keys(JordanAreas::names()))],
            'city' => ['nullable', 'string', Rule::in(array_keys(config('jordan_areas')))],
            'neighborhood' => ['nullable', 'string', 'max:100'],
            'latitude' => ['nullable', 'required_with:longitude', 'numeric', 'between:29,34'],
            'longitude' => ['nullable', 'required_with:latitude', 'numeric', 'between:34,40'],
        ]);

        $position = isset($data['latitude'], $data['longitude']) ? [(float) $data['latitude'], (float) $data['longitude']] : null;

        return [
            $data['problem'] ?? '',
            $request->file('image'),
            $data['city'] ?? $data['visit_area'] ?? null,
            isset($data['city']) ? ($data['neighborhood'] ?? null) : null,
            $position,
        ];
    }
}
