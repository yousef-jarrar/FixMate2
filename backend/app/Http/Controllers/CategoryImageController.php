<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Services\SiteImages;
use Symfony\Component\HttpFoundation\Response;

class CategoryImageController extends Controller
{
    public function __invoke(Category $category, SiteImages $images): Response
    {
        abort_if($category->is_deleted, 404);
        if ($url = SiteImages::cloudinaryImageUrl($category->image)) {
            return redirect()->away($url);
        }

        return $images->serveLocalImage($images->localPath($category->image, 'categories'));
    }
}
