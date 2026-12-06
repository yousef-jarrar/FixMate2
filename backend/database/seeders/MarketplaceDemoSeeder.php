<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\PortfolioImage;
use App\Models\PortfolioProject;
use App\Models\RecurringAvailability;
use App\Models\Service;
use App\Models\User;
use App\Models\VendorProfile;
use App\Models\VendorService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MarketplaceDemoSeeder extends Seeder
{
    private const SERVICES = [
        'plumbing' => ['صيانة المياه المنزلية', 'فحص شبكات المياه وإصلاح التسربات المنزلية.', [
            ['فحص تسرب المغسلة', 'تحديد مصدر التسرب وفحص الوصلات أسفل المغسلة.', 25, 45],
            ['استبدال خلاط المغسلة', 'فك الخلاط القديم وتركيب البديل وفحص التسرب بعد التركيب.', 35, 60],
            ['فتح انسداد تصريف المطبخ', 'فحص السيفون ومجرى التصريف وإزالة الانسداد البسيط.', 32, 60],
        ]],
        'electrical' => ['سلامة الكهرباء المنزلية', 'فحص أعطال الإنارة والمقابس المنزلية.', [
            ['فحص المقابس والقواطع', 'فحص المقابس والقاطع لتحديد سبب انقطاع الكهرباء.', 30, 60],
            ['تركيب وحدة إنارة', 'تركيب وحدة إنارة متوافقة مع نقطة الكهرباء الحالية.', 28, 45],
            ['استبدال مفتاح إنارة', 'فحص نقطة الإنارة واستبدال المفتاح وفحص التشغيل بعد التركيب.', 24, 45],
        ]],
        'carpentry' => ['إصلاح الأبواب والأثاث', 'ضبط الأبواب ومعالجة الأعطال البسيطة في الأثاث.', [
            ['ضبط مفصلات الباب', 'ضبط محاذاة الباب وفحص المفصلات وإحكام المسامير.', 32, 45],
            ['إصلاح درج خزانة', 'ضبط مجرى الدرج وفحص تثبيت المسارات.', 26, 45],
        ]],
        'cooling' => ['العناية بالتكييف المنزلي', 'تشخيص مشاكل التبريد وتنظيف وحدات التكييف.', [
            ['فحص تبريد المكيف', 'فحص درجة التبريد وتحديد سبب ضعف أداء الوحدة.', 40, 60],
            ['تنظيف فلاتر المكيف', 'تنظيف الفلاتر وفحص تدفق الهواء بعد التركيب.', 28, 45],
        ]],
        'appliances' => ['صيانة الأجهزة المنزلية', 'زيارات تشخيص للأجهزة المنزلية الشائعة.', [
            ['فحص عطل الغسالة', 'تشخيص مشكلة التشغيل أو التصريف وتوضيح الخطوة التالية.', 35, 60],
            ['فحص ضعف تبريد الثلاجة', 'فحص درجة الحرارة وإحكام باب الثلاجة.', 40, 60],
        ]],
        'cleaning' => ['تنظيف وصيانة المنزل', 'خدمات تنظيف مركّزة وصيانة خفيفة.', [
            ['تنظيف أريكة منزلية', 'تنظيف قماش الأريكة بمادة تتناسب مع نوعه.', 32, 90],
            ['تنظيف فتحات التهوية', 'إزالة الغبار وتنظيف الأغطية الظاهرة لفتحات التهوية.', 25, 60],
        ]],
        'painting' => ['دهان وترميم الجدران', 'تجهيز الأسطح وتجديد دهان الغرف والجدران.', [
            ['ترميم تشققات الجدار', 'معالجة التشققات السطحية وتجهيز أماكن الإصلاح للدهان.', 33, 75],
            ['دهان جدار داخلي', 'تجهيز جدار واحد وتطبيق طبقات الدهان المتفق عليها.', 48, 120],
        ]],
        'locks' => ['أقفال الأبواب المنزلية', 'فحص الأقفال والمقابض وخدمة استبدالها.', [
            ['فحص قفل باب عالق', 'فحص حركة القفل والمقبض وضبط الأجزاء القابلة للإصلاح.', 27, 45],
            ['استبدال أسطوانة القفل', 'تركيب أسطوانة مناسبة وفحص عمل المفتاح.', 32, 45],
        ]],
        'metalwork' => ['حدادة ولحام منزلي', 'إصلاح الأبواب والحمايات المعدنية وفحص تثبيتها.', [
            ['ضبط باب معدني', 'فحص محاذاة الباب المعدني والمفصلات وتثبيتها.', 32, 60],
            ['إصلاح حماية نافذة معدنية', 'فحص الأجزاء المرتخية وتثبيت حماية النافذة المعدنية.', 42, 75],
        ]],
    ];

    private const TECHNICIANS = [
        ['laith', 'ليث', 'الزعبي', 'male', 'عمان', 31.953, 35.910, ['plumbing', 'carpentry']],
        ['dana', 'دانا', 'العبادي', 'female', 'عمان', 31.985, 35.860, ['electrical', 'cooling']],
        ['hazem', 'حازم', 'المعايطة', 'male', 'عمان', 31.970, 35.935, ['carpentry', 'appliances']],
        ['sara', 'سارة', 'الشوابكة', 'female', 'عمان', 31.935, 35.890, ['cleaning', 'plumbing']],
        ['yazan', 'يزن', 'العزام', 'male', 'إربد', 32.550, 35.851, ['plumbing', 'cooling', 'appliances']],
        ['mariam', 'مريم', 'الحراحشة', 'female', 'الزرقاء', 32.073, 36.093, ['electrical', 'carpentry', 'cleaning']],
        ['omar', 'عمر', 'الرفاعي', 'male', 'عمان', 31.965, 35.900, ['locks', 'painting', 'plumbing']],
        ['reem', 'ريم', 'الطراونة', 'female', 'إربد', 32.564, 35.828, ['painting', 'electrical', 'cleaning']],
        ['firas', 'فراس', 'الحموري', 'male', 'العقبة', 29.548, 35.008, ['cooling', 'appliances', 'plumbing']],
        ['haneen', 'حنين', 'النسور', 'female', 'البلقاء', 32.038, 35.728, ['carpentry', 'painting', 'locks']],
        ['farah', 'فرح', 'الخطيب', 'female', 'عمان', 31.979, 35.925, ['metalwork']],
    ];

    public function run(): void
    {
        abort_unless(app()->environment('local', 'testing'), 403);

        DB::transaction(function () {
            $catalog = [];
            foreach (self::SERVICES as $type => [$name, $description, $items]) {
                $image = $type === 'metalwork' ? 'assets/demo/directory/category-tools.jpg' : 'demo/categories/'.$type.'.jpg';
                $category = Category::firstOrCreate(['name' => $name], compact('description', 'image'));
                foreach ($items as [$title, $details, $price, $duration]) {
                    $service = Service::firstOrCreate(['name' => $title, 'category_id' => $category->id], [
                        'description' => $details, 'image' => $image,
                        'approval_status' => 'approved', 'is_active' => true,
                    ]);
                    $catalog[$type][] = [$service, $price, $duration, $details, $image];
                }
            }

            foreach (self::TECHNICIANS as $index => [$key, $first, $last, $gender, $city, $latitude, $longitude, $trades]) {
                $vendor = User::firstOrCreate(['email' => $key.'@market-demo.fixmate.example'], [
                    'first_name' => $first, 'last_name' => $last, 'gender' => $gender,
                    'location' => $city, 'phone' => '0000000000', 'password' => Str::random(48),
                    'role' => 'vendor', 'status' => 'active',
                ]);
                $photo = 'demo/technicians/'.$key.'.webp';
                if (blank($vendor->profile_image) && is_file(public_path('assets/'.$photo))) {
                    $vendor->forceFill(['profile_image' => $photo])->save();
                }
                VendorProfile::firstOrCreate(['user_id' => $vendor->id], [
                    'work_type' => self::SERVICES[$trades[0]][0], 'experience_years' => $index + 3,
                    'bio' => 'حساب تجريبي لتوضيح طريقة عرض الخدمات والحجز.',
                    'work_permit_path' => 'demo', 'permit_expiry_date' => '2030-01-01',
                    'application_status' => 'approved', 'service_areas' => [$city],
                    'base_latitude' => $latitude, 'base_longitude' => $longitude,
                ]);

                foreach ($trades as $trade) {
                    foreach ($catalog[$trade] as [$service, $price, $duration, $description, $image]) {
                        VendorService::firstOrCreate(['vendor_id' => $vendor->id, 'service_id' => $service->id], [
                            'description' => $description, 'price' => $price + ($index % 3) * 4,
                            'image' => $image, 'duration_minutes' => $duration, 'status' => 'active',
                        ]);
                    }
                }

                if (in_array('plumbing', $trades, true)) {
                    $project = PortfolioProject::unguarded(fn () => PortfolioProject::firstOrCreate([
                        'vendor_id' => $vendor->id, 'name' => 'صيانة تمديدات أسفل المغسلة',
                    ], [
                        'description' => 'مثال توضيحي لعمل سباكة يعرض الوصلات قبل الصيانة وبعدها.',
                        'is_active' => true,
                    ]));
                    foreach (['plumbing-before', 'plumbing'] as $photo) {
                        PortfolioImage::unguarded(fn () => PortfolioImage::firstOrCreate([
                            'project_id' => $project->id, 'image' => 'demo/portfolio/'.$photo.'.jpg',
                        ], ['is_active' => true]));
                    }
                }

                foreach (range(0, 6) as $day) {
                    RecurringAvailability::firstOrCreate([
                        'vendor_id' => $vendor->id, 'day_of_week' => $day,
                        'start_time' => '00:00:00', 'end_time' => '23:59:00',
                    ], ['is_active' => true]);
                }
            }
        });
    }
}
