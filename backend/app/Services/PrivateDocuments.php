<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use League\Flysystem\CorruptedPathDetected;
use League\Flysystem\PathTraversalDetected;
use League\Flysystem\WhitespacePathNormalizer;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PrivateDocuments
{
    public function exists(?string $path, string $directory): bool
    {
        if ($path === null || ! str_starts_with($path, $directory.'/')) {
            return false;
        }

        try {
            return (new WhitespacePathNormalizer)->normalizePath($path) === $path && Storage::disk('local')->fileExists($path);
        } catch (CorruptedPathDetected|PathTraversalDetected) {
            return false;
        }
    }

    public function download(?string $path, string $directory): StreamedResponse
    {
        abort_unless($this->exists($path, $directory), 404);

        return Storage::disk('local')->download($path, headers: ['Cache-Control' => 'no-store', 'X-Content-Type-Options' => 'nosniff']);
    }
}
