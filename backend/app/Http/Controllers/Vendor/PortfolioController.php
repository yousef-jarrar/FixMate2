<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\PortfolioImage;
use App\Models\PortfolioProject;
use App\Services\SiteImages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response as ImageResponse;

class PortfolioController extends Controller
{
    public function index(Request $request, SiteImages $images): JsonResponse
    {
        $projects = PortfolioProject::where('vendor_id', $request->user()->id)->where('is_active', true)
            ->with(['images' => fn ($query) => $query->where('is_active', true)->orderBy('id')])
            ->latest('id')->paginate(8, ['id', 'name', 'description'])
            ->through(fn (PortfolioProject $project) => $project->only(['id', 'name', 'description']) + [
                'image_url' => $project->images->map(fn (PortfolioImage $photo) => $images->portfolioImageUrl($photo, 'api.vendor.portfolio.image'))->filter()->first(),
            ]);

        return response()->json($projects)->header('Cache-Control', 'no-store, private');
    }

    public function image(Request $request, string $image, SiteImages $images): ImageResponse
    {
        $photo = PortfolioImage::where('is_active', true)
            ->whereHas('project', fn ($project) => $project
                ->where('vendor_id', $request->user()->id)->where('is_active', true))
            ->findOrFail($image);

        return $images->serveLocalImage($images->localPath($photo->image, 'portfolio'), cacheControl: 'no-store, private');
    }

    public function store(Request $request, SiteImages $images): Response
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:1500'],
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);
        $path = $images->store($request->file('photo'), 'portfolio');
        try {
            DB::transaction(function () use ($request, $data, $path) {
                $project = PortfolioProject::forceCreate([
                    'vendor_id' => $request->user()->id,
                    'name' => $data['name'],
                    'description' => $data['description'],
                    'is_active' => true,
                ]);
                $project->images()->forceCreate(['image' => $path, 'is_active' => true]);
            }, 3);
        } catch (\Throwable $failure) {
            $images->delete($path, 'portfolio');
            throw $failure;
        }

        return response()->noContent(201);
    }

    public function destroy(Request $request, string $project): Response
    {
        $record = PortfolioProject::where('vendor_id', $request->user()->id)->findOrFail($project);
        $record->forceFill(['is_active' => false])->save();

        return response()->noContent();
    }
}
