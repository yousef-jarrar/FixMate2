<?php

return [
    'image_driver' => env('FIXMATE_IMAGE_DRIVER', 'local'),
    'cloud_url' => env('CLOUDINARY_URL', 'cloudinary://'.env('CLOUDINARY_KEY').':'.env('CLOUDINARY_SECRET').'@'.env('CLOUDINARY_CLOUD_NAME')),
];
