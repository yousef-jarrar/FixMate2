<?php

namespace Tests\Feature;

use App\Models\BookingSetting;
use App\Models\RecurringAvailability;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DemoDatabaseTest extends TestCase
{
    use DatabaseTransactions;

    public function test_the_factory_persists_a_customer_with_a_hashed_password(): void
    {
        $password = 'FactoryPassword2026!';
        $user = User::factory()->create(['password' => $password])->refresh();

        $this->assertNotEmpty($user->first_name);
        $this->assertNotEmpty($user->last_name);
        $this->assertNotEmpty($user->phone);
        $this->assertSame('customer', $user->role);
        $this->assertSame('active', $user->status);
        $this->assertNotSame($password, $user->password);
        $this->assertTrue(Hash::check($password, $user->password));
    }

    public function test_the_demo_seeder_can_be_run_twice_and_preserves_edits(): void
    {
        $this->seed();
        $demo = User::where('email', 'test@example.com')->sole();
        $this->assertSame('Demo', $demo->first_name);
        $this->assertTrue(Hash::check('FixMateDemo2026!', $demo->password));

        $demo->update(['first_name' => 'Edited']);
        $this->seed();

        $this->assertSame(1, User::where('email', 'test@example.com')->count());
        $this->assertSame('Edited', $demo->refresh()->first_name);
    }

    public function test_deposit_settings_allow_the_minimum_and_maximum(): void
    {
        foreach ([1, 100] as $percentage) {
            BookingSetting::setDepositPercentage($percentage);
            $this->assertSame($percentage, BookingSetting::findOrFail(BookingSetting::BOOKING_POLICY_ID)->deposit_percentage);
        }
    }

    #[DataProvider('invalidDepositPercentages')]
    public function test_the_database_rejects_a_deposit_outside_the_supported_range(int $percentage): void
    {
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('chk_booking_settings_deposit_percentage');

        BookingSetting::setDepositPercentage($percentage);
    }

    public static function invalidDepositPercentages(): array
    {
        return [[0], [101]];
    }

    public function test_the_database_accepts_a_forward_availability_window(): void
    {
        $availability = RecurringAvailability::forceCreate($this->window('09:00:00'));

        $this->assertDatabaseHas('recurring_availability', ['id' => $availability->id, 'end_time' => '09:00:00']);
    }

    #[DataProvider('invalidEndTimes')]
    public function test_the_database_rejects_equal_or_reversed_availability_times(string $end): void
    {
        $window = $this->window($end);

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('chk_recurring_availability_time_order');

        RecurringAvailability::forceCreate($window);
    }

    public static function invalidEndTimes(): array
    {
        return [['07:59:00'], ['08:00:00']];
    }

    private function window(string $end): array
    {
        return [
            'vendor_id' => User::factory()->create(['role' => 'vendor'])->id,
            'day_of_week' => 1,
            'start_time' => '08:00:00',
            'end_time' => $end,
        ];
    }
}
