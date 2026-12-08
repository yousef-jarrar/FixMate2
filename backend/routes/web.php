<?php

use App\Http\Controllers\Account\UserProfileController;
use App\Http\Controllers\Auth\RegistrationController;
use App\Http\Controllers\Auth\SessionController;
use App\Http\Controllers\CategoryImageController;
use App\Http\Controllers\LocaleController;
use App\Http\Middleware\ActiveUser;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('home');
Route::get('category-images/{category}', CategoryImageController::class)->whereNumber('category')->name('category.image.show');
Route::post('/language/{locale}', LocaleController::class)->whereIn('locale', ['ar', 'en'])->name('language.update');

Route::middleware('guest:web')->group(function () {
    Route::get('/login', [SessionController::class, 'create'])->name('login');
    Route::post('/login', [SessionController::class, 'store'])->middleware('throttle:5,1,account-auth:');
    Route::post('/register', [RegistrationController::class, 'store'])->middleware('throttle:5,1,account-auth:')->name('register');
});
Route::post('/logout', [SessionController::class, 'destroy'])->middleware('auth:web')->name('logout');

Route::get('/users/{user}/profile', UserProfileController::class)->whereNumber('user')
    ->middleware(['auth:web', ActiveUser::class.':admin,vendor'])->name('users.profile.show');

$dashboard = config('app.frontend_url').'/admin/dashboard';
Route::redirect('/admin/dashboard', $dashboard);
Route::redirect('/AdminDashboard', $dashboard);
