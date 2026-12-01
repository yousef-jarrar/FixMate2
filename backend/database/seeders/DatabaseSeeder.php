<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        User::firstOrCreate(['email' => 'test@example.com'], [
            'first_name' => 'Demo',
            'last_name' => 'Customer',
            'password' => 'FixMateDemo2026!',
            'phone' => '0790000000',
            'location' => 'عمّان',
            'gender' => 'male',
        ]);
    }
}
