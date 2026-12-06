<?php

namespace App\Providers;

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
