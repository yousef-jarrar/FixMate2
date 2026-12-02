<?php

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
use App\Http\Controllers\Auth\SessionController;
use App\Http\Middleware\ActiveAdmin;
use App\Http\Middleware\ActiveUser;
use App\Http\Middleware\SetLocale;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->name('api.admin.')->middleware([SetLocale::class, 'auth:sanctum', ActiveAdmin::class])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'overview'])->name('dashboard');
    Route::get('dashboard/overview', [DashboardController::class, 'overview'])->name('dashboard.overview');
    Route::get('dashboard/activity/{type}', [DashboardController::class, 'activity'])->whereIn('type', ['reviews', 'refunds'])->name('dashboard.activity');
    Route::get('users', [UserController::class, 'index'])->name('users.index');
    Route::get('users/{user}', [UserController::class, 'show'])->whereNumber('user')->name('users.show');
    Route::put('users/{user}/status', [UserController::class, 'updateStatus'])->whereNumber('user')->name('users.toggle-status');
    Route::delete('users/{user}', [UserController::class, 'destroy'])->whereNumber('user')->name('users.destroy');
    Route::get('applications', [TechnicianApplicationController::class, 'index'])->name('applications.index');
    Route::get('applications/{application}', [TechnicianApplicationController::class, 'show'])->whereNumber('application')->name('applications.show');
    Route::put('applications/{id}/approve', [TechnicianApplicationController::class, 'approve'])->whereNumber('id')->name('applications.approved');
    Route::put('applications/{id}/reject', [TechnicianApplicationController::class, 'reject'])->whereNumber('id')->name('applications.rejected');
    Route::get('applications/{application}/permit', [TechnicianApplicationController::class, 'permit'])->whereNumber('application')->name('applications.permit');
    Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
    Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');
    Route::put('categories/{category}', [CategoryController::class, 'update'])->whereNumber('category')->name('categories.update');
    Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->whereNumber('category')->name('categories.destroy');
    Route::get('bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::get('bookings/{booking}', [BookingController::class, 'show'])->whereNumber('booking')->withTrashed()->name('bookings.show');
    Route::delete('bookings/{booking}', [BookingController::class, 'destroy'])->whereNumber('booking')->name('bookings.destroy');
    Route::put('booking-settings/deposit', [BookingController::class, 'updateDeposit'])->name('booking-settings.deposit');
    Route::get('services', [ServiceCatalogController::class, 'index'])->name('services.index');
    Route::post('services', [ServiceCatalogController::class, 'store'])->name('services.store');
    Route::put('services/{service}', [ServiceCatalogController::class, 'update'])->whereNumber('service')->name('services.update');
    Route::put('services/{service}/status', [ServiceCatalogController::class, 'toggle'])->whereNumber('service')->name('services.status');
    Route::delete('services/{service}', [ServiceCatalogController::class, 'destroy'])->whereNumber('service')->name('services.destroy');
    Route::get('services/{service}/image', [ServiceCatalogController::class, 'image'])->whereNumber('service')->name('services.image');
    Route::get('service-requests', [ServiceSuggestionController::class, 'index'])->name('service-requests.index');
    Route::patch('service-requests/{offer}', [ServiceSuggestionController::class, 'decide'])->whereNumber('offer')->name('service-requests.decide');
    Route::get('service-requests/{offer}/image', [ServiceSuggestionController::class, 'image'])->whereNumber('offer')->name('service-requests.image');
    Route::get('cancellations', [CancellationController::class, 'index'])->name('cancellations.index');
    Route::delete('cancellations/{id}', [CancellationController::class, 'destroy'])->whereNumber('id')->name('cancellations.destroy');
    Route::get('refunds', [RefundController::class, 'index'])->name('refunds.index');
    Route::patch('refunds/{refund}', [RefundController::class, 'decide'])->whereNumber('refund')->name('refunds.decide');
    Route::get('payments', [PaymentController::class, 'index'])->name('payments.index');
    Route::get('payments/{payment}', [PaymentController::class, 'show'])->whereNumber('payment')->name('payments.show');
    Route::get('wallet', WalletController::class)->name('wallet.index');
    Route::get('reviews', [ReviewController::class, 'index'])->name('reviews.index');
    Route::put('reviews/{id}', [ReviewController::class, 'update'])->whereNumber('id')->name('reviews.update');
    Route::delete('reviews/{id}', [ReviewController::class, 'destroy'])->whereNumber('id')->name('reviews.destroy');
    Route::get('messages', [MessageController::class, 'index'])->name('messages.index');
    Route::get('messages/{message}', [MessageController::class, 'show'])->whereNumber('message')->name('messages.show');
    Route::patch('messages/{message}', [MessageController::class, 'update'])->whereNumber('message')->name('messages.update');
    Route::get('refunds/{refund}/evidence', [RefundController::class, 'evidence'])->whereNumber('refund')->name('refunds.evidence');
});

Route::get('/user', [SessionController::class, 'user'])
    ->middleware(['auth:sanctum', ActiveUser::class]);
