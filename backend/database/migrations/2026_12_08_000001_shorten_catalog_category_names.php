<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const NAMES = [
        'صيانة المياه المنزلية' => 'سباكة',
        'سلامة الكهرباء المنزلية' => 'كهرباء',
        'إصلاح الأبواب والأثاث' => 'نجارة',
        'العناية بالتكييف المنزلي' => 'تكييف وتدفئة',
        'صيانة الأجهزة المنزلية' => 'صيانة الأجهزة',
        'تنظيف وصيانة المنزل' => 'تنظيف',
        'دهان وترميم الجدران' => 'دهان وترميم',
        'أقفال الأبواب المنزلية' => 'أقفال ومفاتيح',
        'حدادة ولحام منزلي' => 'حدادة ولحام',
    ];

    public function up(): void
    {
        $this->rename(self::NAMES);
    }

    public function down(): void
    {
        $this->rename(array_flip(self::NAMES));
    }

    private function rename(array $names): void
    {
        DB::transaction(function () use ($names) {
            foreach ($names as $current => $replacement) {
                $categories = DB::table('categories')->where('is_deleted', false);
                if ((clone $categories)->where('name', $replacement)->exists()) {
                    continue;
                }

                $categories->where('name', $current)->update(['name' => $replacement]);
            }
        });
    }
};
