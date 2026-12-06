<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\User;
use App\Models\VendorService;
use App\Services\SiteImages;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class FreshMarketplaceSeeder extends Seeder
{
    private const OFFERS = [
        ['water-pressure', 'صيانة المياه المنزلية', 'laith', 'قياس ضغط المياه في المنزل', 'قياس ضغط المياه عند نقاط الاستخدام وفحص أثر المنظّم والخزان، مع توضيح مصدر ضعف التدفق.', 29, 45],
        ['doorbell', 'سلامة الكهرباء المنزلية', 'dana', 'تركيب جرس باب ذكي', 'فحص نقطة التركيب وتثبيت الجرس وتوصيله وفق مواصفاته، ثم تجربة التنبيه والصوت.', 38, 60],
        ['ac-drain', 'العناية بالتكييف المنزلي', 'firas', 'فحص وتصريف مياه تكاثف المكيف', 'فحص ميل خرطوم التصريف وتسريبه وتنظيف مساره، مع اختبار خروج المياه بعد الصيانة.', 34, 45],
        ['drawer-rails', 'إصلاح الأبواب والأثاث', 'haneen', 'تركيب سكك إغلاق هادئ لدرج المطبخ', 'قياس الدرج ومحاذاة السكك الجديدة وتجربة الإغلاق تحت حمل خفيف.', 36, 60],
        ['balcony-guard', 'حدادة ولحام منزلي', 'farah', 'فحص تثبيت درابزين الشرفة', 'فحص نقاط التثبيت والقطع المرتخية وشد الوصلات القابلة للضبط، مع توضيح إن كان المطلوب استبدالها.', 45, 75],
        ['ceiling-paint', 'دهان وترميم الجدران', 'reem', 'إعادة دهان بقعة في السقف', 'تجهيز بقعة سقف جافة ومعالجة السطح ثم مطابقة اللون وطلاء المساحة المتفق عليها.', 38, 90],
    ];

    public function run(SiteImages $images): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);

        foreach (self::OFFERS as [$photo, $categoryName, $vendorKey, $title, $description, $price, $duration]) {
            $created = DB::transaction(function () use ($images, $photo, $categoryName, $vendorKey, $title, $description, $price, $duration): bool {
                $category = Category::active()->where('name', $categoryName)->lockForUpdate()->firstOrFail();
                if ($category->services()->where('name', $title)->exists()) {
                    return false;
                }

                $vendor = User::where('email', $vendorKey.'@market-demo.fixmate.example')
                    ->where('role', 'vendor')->where('status', 'active')
                    ->whereHas('vendorProfile', fn ($profile) => $profile->where('application_status', 'approved'))
                    ->firstOrFail();

                $filename = $photo.'.jpg';
                $path = __DIR__.'/images/fresh-marketplace/'.$filename;
                if (! is_file($path)) {
                    throw new RuntimeException('Missing demo offer photo: '.$filename);
                }

                $image = $images->store(
                    new UploadedFile($path, $filename, 'image/jpeg', test: true),
                    'vendor-offer-images',
                    assetKey: substr(hash_file('sha256', $path), 0, 32),
                );

                $service = $category->services()->forceCreate([
                    'name' => $title,
                    'description' => $description,
                    'image' => $image,
                    'approval_status' => 'approved',
                    'is_active' => true,
                ]);
                VendorService::forceCreate([
                    'vendor_id' => $vendor->id,
                    'service_id' => $service->id,
                    'description' => $description,
                    'image' => $image,
                    'price' => $price,
                    'duration_minutes' => $duration,
                    'status' => 'active',
                ]);

                return true;
            });

            $this->command?->line(($created ? 'Added: ' : 'Already present: ').$title);
        }
    }
}
