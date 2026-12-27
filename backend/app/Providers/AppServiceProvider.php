<?php

namespace App\Providers;

use Stripe\StripeClient;
use App\Console\ServeCommand;
use Illuminate\Foundation\Console\ServeCommand as LaravelServeCommand;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(StripeClient::class, function () {
            $key = config('services.stripe.secret');
            abort_unless(app()->environment('local', 'testing') && str_starts_with((string) $key, 'sk_test_'), 503);

            return new StripeClient(['api_key' => $key, 'stripe_version' => '2025-09-30.clover']);
        });

        if ($this->app->runningInConsole()) {
            $this->app->extend(LaravelServeCommand::class, fn () => new ServeCommand);
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
