<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Services\SiteImages;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CategoryImageController extends Controller
{
    public function __invoke(Category $category, SiteImages $images): StreamedResponse
    {
        abort_if($category->is_deleted, 404);
        $path = $images->localPath($category->image, 'categories');
        $disk = Storage::disk('public');
        abort_unless($path && $disk->fileExists($path), 404);
        $type = $disk->mimeType($path);
        abort_unless(in_array($type, ['image/jpeg', 'image/png', 'image/webp'], true), 404);

        return $disk->response($path, headers: ['Content-Type' => $type, 'X-Content-Type-Options' => 'nosniff']);
    }
}
