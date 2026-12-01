<?php

use App\Http\Controllers\Account\UserProfileController;
use App\Http\Controllers\Admin\BookingController;
use App\Http\Controllers\Admin\CancellationController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\MessageController;
use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\RefundController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\ServiceCatalogController;
use App\Http\Controllers\Admin\ServiceSuggestionController;
use App\Http\Controllers\Admin\TechnicianApplicationController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WalletController;
use App\Http\Controllers\Api\Admin\DashboardController as DashboardApiController;
use App\Http\Controllers\Auth\SessionController;
use App\Http\Controllers\CategoryImageController;
use App\Http\Controllers\LocaleController;
use App\Http\Middleware\ActiveAdmin;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('home');
Route::get('category-images/{category}', CategoryImageController::class)->whereNumber('category')->name('category.image.show');
Route::post('/language/{locale}', LocaleController::class)->whereIn('locale', ['ar', 'en'])->name('language.update');

Route::middleware('guest:web')->group(function () {
    Route::get('/login', [SessionController::class, 'create'])->name('login');
    Route::post('/login', [SessionController::class, 'store'])->middleware('throttle:5,1');
});
Route::post('/logout', [SessionController::class, 'destroy'])->middleware('auth:web')->name('logout');

Route::get('/users/{user}/profile', UserProfileController::class)->whereNumber('user')->middleware('auth:web')->name('users.profile.show');

Route::prefix('admin')->name('admin.')->middleware(['auth:web', ActiveAdmin::class])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('dashboard/activity/{type}', [DashboardApiController::class, 'activity'])->whereIn('type', ['reviews', 'refunds'])->name('dashboard.activity');
    Route::get('Users', [UserController::class, 'index'])->name('admin.Users');
    Route::put('users/{user}/toggle-status', [UserController::class, 'updateStatus'])->whereNumber('user')->name('users.toggle-status');
    Route::delete('deleteUser/{user}', [UserController::class, 'destroy'])->whereNumber('user')->name('users.destroy');
    Route::get('admin-applications', [TechnicianApplicationController::class, 'index'])->name('admin-applications');
    Route::put('admin-applications/{id}/approved', [TechnicianApplicationController::class, 'approve'])->whereNumber('id')->name('admin-applications.approved');
    Route::put('admin-applications/{id}/rejected', [TechnicianApplicationController::class, 'reject'])->whereNumber('id')->name('admin-applications.rejected');
    Route::get('admin-applications/{application}/permit', [TechnicianApplicationController::class, 'permit'])->whereNumber('application')->name('applications.permit');
    Route::get('categories', [CategoryController::class, 'index'])->name('categories');
    Route::get('categories/create', [CategoryController::class, 'create'])->name('categories.create');
    Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');
    Route::get('categories/{category}/edit', [CategoryController::class, 'edit'])->whereNumber('category')->name('categories.edit');
    Route::put('categories/{category}', [CategoryController::class, 'update'])->whereNumber('category')->name('categories.update');
    Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->whereNumber('category')->name('categories.destroy');
    Route::get('bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::get('bookings/{booking}', [BookingController::class, 'show'])->whereNumber('booking')->withTrashed()->name('bookings.show');
    Route::delete('bookings/{booking}', [BookingController::class, 'destroy'])->whereNumber('booking')->name('bookings.destroy');
    Route::post('booking-settings/deposit', [BookingController::class, 'updateDeposit'])->name('booking-settings.deposit');
    Route::get('admin-services', [ServiceCatalogController::class, 'index'])->name('admin-services');
    Route::post('addServices', [ServiceCatalogController::class, 'store'])->name('addServices');
    Route::put('admin-services/{service}', [ServiceCatalogController::class, 'update'])->whereNumber('service')->name('editServices');
    Route::put('admin-services/toggle/{service}', [ServiceCatalogController::class, 'toggle'])->whereNumber('service')->name('toggleServices');
    Route::delete('admin-services/{service}', [ServiceCatalogController::class, 'destroy'])->whereNumber('service')->name('deleteServices');
    Route::get('vendor-service-requests', [ServiceSuggestionController::class, 'index'])->name('service-requests.index');
    Route::post('vendor-service-requests/{offer}', [ServiceSuggestionController::class, 'decide'])->whereNumber('offer')->name('service-requests.decide');
    Route::get('admin-cancellations', [CancellationController::class, 'index'])->name('cancellations.index');
    Route::delete('admin-cancellations/{id}', [CancellationController::class, 'destroy'])->whereNumber('id')->name('cancellations.destroy');
    Route::get('admin-refunds', [RefundController::class, 'index'])->name('refunds.index');
    Route::post('admin-refunds/{refund}', [RefundController::class, 'decide'])->whereNumber('refund')->name('refunds.decide');
    Route::get('payments', [PaymentController::class, 'index'])->name('payments.index');
    Route::get('payments/{payment}', [PaymentController::class, 'show'])->whereNumber('payment')->name('payments.show');
    Route::get('admin-wallet', WalletController::class)->name('wallet.index');
    Route::get('admin-reviews', [ReviewController::class, 'index'])->name('reviews.index');
    Route::put('admin-reviews/{id}', [ReviewController::class, 'update'])->whereNumber('id')->name('reviews.update');
    Route::delete('admin-reviews/{id}', [ReviewController::class, 'destroy'])->whereNumber('id')->name('reviews.destroy');
    Route::get('messages', [MessageController::class, 'index'])->name('messages.index');
    Route::get('messages/{message}', [MessageController::class, 'show'])->whereNumber('message')->name('messages.show');
    Route::patch('messages/{message}', [MessageController::class, 'update'])->whereNumber('message')->name('messages.update');
    Route::get('admin-services/{service}/image', [ServiceCatalogController::class, 'image'])->whereNumber('service')->name('services.image');
    Route::get('vendor-service-requests/{offer}/image', [ServiceSuggestionController::class, 'image'])->whereNumber('offer')->name('service-requests.image');
    Route::get('admin-refunds/{refund}/evidence', [RefundController::class, 'evidence'])->whereNumber('refund')->name('refunds.evidence');
});

Route::get('/AdminDashboard', DashboardController::class)->middleware(['auth:web', ActiveAdmin::class])->name('admin.dashboard.legacy');
