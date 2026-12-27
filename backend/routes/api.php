<?php

use App\Http\Controllers\SupportAssistantController;
use App\Http\Controllers\Account\NotificationController;
use App\Http\Controllers\Account\ProfileController;
use App\Http\Controllers\Account\TechnicianApplicationController as AccountTechnicianApplicationController;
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
use App\Http\Controllers\Customer\BookingActionController;
use App\Http\Controllers\Customer\BookingController as CustomerBookingController;
use App\Http\Controllers\Customer\CardCheckoutController;
use App\Http\Controllers\Customer\StripeController;
use App\Http\Controllers\Customer\DiagnosisController;
use App\Http\Controllers\Customer\DispatchController as CustomerDispatchController;
use App\Http\Controllers\Customer\DispatchLocationController;
use App\Http\Controllers\Customer\FavoriteController;
use App\Http\Controllers\Customer\OfferController as CustomerOfferController;
use App\Http\Controllers\Customer\ReplacementBookingController;
use App\Http\Controllers\DashboardComparisonController;
use App\Http\Controllers\Account\BookingConversationController;
use App\Http\Controllers\PublicSite\ContactController;
use App\Http\Controllers\PublicSite\HomeController;
use App\Http\Controllers\PublicSite\OfferController as PublicOfferController;
use App\Http\Controllers\PublicSite\TechnicianController;
use App\Http\Controllers\Vendor\AvailabilityController as VendorAvailabilityController;
use App\Http\Controllers\Vendor\BookingController as VendorBookingController;
use App\Http\Controllers\Vendor\CatalogServiceController;
use App\Http\Controllers\Vendor\CoverageController;
use App\Http\Controllers\Vendor\DashboardController as VendorDashboardController;
use App\Http\Controllers\Vendor\DispatchController as VendorDispatchController;
use App\Http\Controllers\Vendor\PortfolioController;
use App\Http\Controllers\Vendor\VendorServiceController;
use App\Http\Controllers\Vendor\WalletController as VendorWalletController;
use App\Http\Middleware\ActiveAdmin;
use App\Http\Middleware\ActiveCustomer;
use App\Http\Middleware\ActiveUser;
use App\Http\Middleware\ActiveVendor;
use App\Http\Middleware\SetLocale;
use Illuminate\Support\Facades\Route;

Route::post('stripe/webhook', [StripeController::class, 'webhook']);

Route::get('/admin/session', [SessionController::class, 'user'])->middleware(['auth:admin', ActiveAdmin::class]);

Route::prefix('admin')->name('api.admin.')->middleware([SetLocale::class, 'auth:admin,sanctum', ActiveAdmin::class])->group(function () {
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::patch('notifications', [NotificationController::class, 'markRead']);
    Route::get('dashboard', [DashboardController::class, 'overview'])->name('dashboard');
    Route::get('dashboard/overview', [DashboardController::class, 'overview'])->name('dashboard.overview');
    Route::get('dashboard/comparison', DashboardComparisonController::class)->name('dashboard.comparison');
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
    Route::get('booking-settings/financial', [BookingController::class, 'financialSettings'])->name('booking-settings.financial');
    Route::put('booking-settings/financial', [BookingController::class, 'updateFinancialSettings'])->name('booking-settings.financial.update');
    Route::put('booking-settings/deposit', [BookingController::class, 'updateDeposit'])->name('booking-settings.deposit');
    Route::put('booking-settings/rapid-fee', [BookingController::class, 'updateRapidFee'])->name('booking-settings.rapid-fee');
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
    Route::get('messages/technicians', [MessageController::class, 'technicians'])->name('messages.technicians');
    Route::post('messages', [MessageController::class, 'store'])->middleware('throttle:30,1')->name('messages.store');
    Route::get('messages', [MessageController::class, 'index'])->name('messages.index');
    Route::get('messages/{message}', [MessageController::class, 'show'])->whereNumber('message')->name('messages.show');
    Route::post('messages/{message}/replies', [ContactController::class, 'reply'])->whereNumber('message')->middleware('throttle:30,1');
    Route::patch('messages/{message}', [MessageController::class, 'update'])->whereNumber('message')->name('messages.update');
    Route::get('refunds/{refund}/evidence', [RefundController::class, 'evidence'])->whereNumber('refund')->name('refunds.evidence');
});

Route::get('/user', [SessionController::class, 'user'])
    ->middleware(['auth:sanctum', ActiveUser::class]);

Route::prefix('site')->name('api.site.')->group(function () {
    Route::get('home', HomeController::class)->middleware('throttle:120,1,site-browse:')->name('home');
    Route::get('offers', [PublicOfferController::class, 'index'])->middleware('throttle:120,1,site-browse:')->name('offers.index');
    Route::get('categories', [PublicOfferController::class, 'categories'])->middleware('throttle:120,1,site-browse:')->name('categories.index');
    Route::get('locations', [PublicOfferController::class, 'locations'])->middleware('throttle:120,1,site-browse:')->name('locations');
    Route::get('offers/{offer}', [PublicOfferController::class, 'show'])->whereNumber('offer')->middleware('throttle:120,1,site-browse:')->name('offers.show');
    Route::get('offers/{offer}/image', [PublicOfferController::class, 'image'])->whereNumber('offer')->name('offers.image');
    Route::get('technicians', [TechnicianController::class, 'index'])->middleware('throttle:120,1,site-browse:')->name('technicians.index');
    Route::get('technician-trades', [TechnicianController::class, 'trades'])->name('technicians.trades');
    Route::get('technicians/{technician}', [TechnicianController::class, 'show'])->whereNumber('technician')->middleware('throttle:120,1,site-browse:')->name('technicians.show');
    Route::get('technicians/{technician}/photo', [TechnicianController::class, 'photo'])->whereNumber('technician')->middleware('throttle:120,1,site-browse:')->name('technicians.photo');
    Route::get('portfolio/{image}/photo', [TechnicianController::class, 'image'])->whereNumber('image')->name('portfolio.image');
    Route::post('contact', [ContactController::class, 'store'])->middleware(['auth:sanctum', ActiveUser::class.':customer,vendor', 'throttle:6,1,site-contact:'])->name('contact.store');
});

Route::prefix('customer')->name('api.customer.')->middleware(['auth:sanctum', ActiveCustomer::class])->group(function () {
    Route::get('profile', [ProfileController::class, 'show'])->name('profile.show');
    Route::get('profile/overview', [ProfileController::class, 'overview'])->name('profile.overview');
    Route::put('profile/password', [ProfileController::class, 'password'])->middleware('throttle:5,1,customer-password:')->name('profile.password');
    Route::post('profile', [ProfileController::class, 'update'])->middleware('throttle:10,1,profile-update:')->name('profile.update');
    Route::get('profile/photo', [ProfileController::class, 'photo'])->name('profile.photo');
    Route::get('offers', [PublicOfferController::class, 'index'])->name('offers.index');
    Route::get('offers/{offer}', [CustomerOfferController::class, 'show'])->whereNumber('offer')->name('offers.show');
    Route::get('offers/{offer}/availability', [CustomerOfferController::class, 'availability'])->whereNumber('offer')->name('offers.availability');
    Route::post('offers/{offer}/bookings', [CustomerBookingController::class, 'store'])->whereNumber('offer')->middleware('throttle:10,1,customer-booking:')->name('bookings.store');
    Route::get('bookings', [CustomerBookingController::class, 'index'])->name('bookings.index');
    Route::get('bookings/{booking}/replacement', [ReplacementBookingController::class, 'show'])->whereNumber('booking')
        ->middleware('throttle:30,1,booking-replacement-preview:')->name('bookings.replacement.show');
    Route::post('bookings/{booking}/replacement/summary', [ReplacementBookingController::class, 'summary'])->whereNumber('booking')
        ->middleware('throttle:6,1,booking-replacement-summary:')->name('bookings.replacement.summary');
    Route::post('bookings/{booking}/replacement', [ReplacementBookingController::class, 'store'])->whereNumber('booking')
        ->middleware('throttle:10,1,customer-booking:')->name('bookings.replacement.store');
    Route::post('bookings/{booking}/stripe', [StripeController::class, 'prepare'])->whereNumber('booking')->middleware('throttle:15,1,stripe-start:');
    Route::post('bookings/{booking}/stripe/confirm', [StripeController::class, 'confirm'])->whereNumber('booking')->middleware('throttle:20,1,stripe-confirm:');
    if (app()->runningUnitTests()) {
        Route::post('bookings/{booking}/checkout', [CardCheckoutController::class, 'store'])->whereNumber('booking');
    }
    Route::post('bookings/{booking}/cancel', [BookingActionController::class, 'cancel'])->whereNumber('booking')->name('bookings.cancel');
    Route::post('bookings/{booking}/complete', [BookingActionController::class, 'complete'])->whereNumber('booking')->name('bookings.complete');
    Route::post('bookings/{booking}/refund', [BookingActionController::class, 'requestRefund'])->whereNumber('booking')->name('bookings.refund');
    Route::post('bookings/{booking}/review', [BookingActionController::class, 'review'])->whereNumber('booking')->name('bookings.review');
    Route::get('favorites', [FavoriteController::class, 'index'])->name('favorites.index');
    Route::get('diagnosis/areas', [DiagnosisController::class, 'areas'])->name('diagnosis.areas');
    Route::post('diagnosis', DiagnosisController::class)->middleware('throttle:3,1,customer-diagnosis:')->name('diagnosis');
    Route::post('diagnosis/live', [DiagnosisController::class, 'live'])->middleware('throttle:3,1,customer-diagnosis:')->name('diagnosis.live');
    Route::get('dispatch/location', DispatchLocationController::class)->middleware('throttle:20,1,dispatch-location:')->name('dispatch.location');
    Route::get('dispatch/options', [CustomerDispatchController::class, 'options'])->name('dispatch.options');
    Route::post('dispatch/nearby', [CustomerDispatchController::class, 'nearby'])->middleware('throttle:30,1,dispatch-search:')->name('dispatch.nearby');
    Route::get('dispatch', [CustomerDispatchController::class, 'index'])->name('dispatch.index');
    Route::post('dispatch', [CustomerDispatchController::class, 'store'])->middleware('throttle:5,1,dispatch-create:')->name('dispatch.store');
    Route::post('dispatch/{rapid}/cancel', [CustomerDispatchController::class, 'cancel'])->whereNumber('rapid')->name('dispatch.cancel');
    Route::delete('dispatch/{rapid}', [CustomerDispatchController::class, 'destroy'])->whereNumber('rapid')->name('dispatch.destroy');
    Route::put('favorites/{offer}', [FavoriteController::class, 'update'])->whereNumber('offer')->name('favorites.update');
});

Route::prefix('vendor')->name('api.vendor.')->middleware(['auth:sanctum', ActiveVendor::class])->group(function () {
    Route::get('profile', [ProfileController::class, 'show'])->name('profile.show');
    Route::post('profile', [ProfileController::class, 'update'])->middleware('throttle:10,1,profile-update:')->name('profile.update');
    Route::get('profile/photo', [ProfileController::class, 'photo'])->name('profile.photo');
    Route::get('dashboard', VendorDashboardController::class)->name('dashboard');
    Route::get('dashboard/comparison', DashboardComparisonController::class)->name('dashboard.comparison');
    Route::get('bookings', [VendorBookingController::class, 'index'])->name('bookings.index');
    Route::patch('bookings/{booking}', [VendorBookingController::class, 'update'])->whereNumber('booking')->name('bookings.update');
    Route::post('bookings/{booking}/cancel', [BookingActionController::class, 'cancel'])->whereNumber('booking')->name('bookings.cancel');
    Route::post('bookings/{booking}/complete', [BookingActionController::class, 'complete'])->whereNumber('booking')->name('bookings.complete');
    Route::get('coverage', [CoverageController::class, 'show'])->name('coverage.show');
    Route::put('coverage', [CoverageController::class, 'update'])->name('coverage.update');
    Route::get('dispatch', [VendorDispatchController::class, 'index'])->name('dispatch.index');
    Route::post('dispatch/{rapid}', [VendorDispatchController::class, 'accept'])->whereNumber('rapid')->name('dispatch.accept');
    Route::post('dispatch/{rapid}/decline', [VendorDispatchController::class, 'decline'])->whereNumber('rapid')->name('dispatch.decline');
    Route::get('portfolio', [PortfolioController::class, 'index'])->name('portfolio.index');
    Route::get('portfolio/{image}/photo', [PortfolioController::class, 'image'])->whereNumber('image')->name('portfolio.image');
    Route::post('portfolio', [PortfolioController::class, 'store'])->middleware('throttle:10,1,portfolio-create:')->name('portfolio.store');
    Route::delete('portfolio/{project}', [PortfolioController::class, 'destroy'])->whereNumber('project')->name('portfolio.destroy');
    Route::get('availability', [VendorAvailabilityController::class, 'index'])->name('availability.index');
    Route::post('availability', [VendorAvailabilityController::class, 'store'])->name('availability.store');
    Route::patch('availability/{window}', [VendorAvailabilityController::class, 'update'])->whereNumber('window')->name('availability.update');
    Route::delete('availability/{window}', [VendorAvailabilityController::class, 'destroy'])->whereNumber('window')->name('availability.destroy');
    Route::get('wallet', VendorWalletController::class)->name('wallet');
    Route::get('catalog-services', [CatalogServiceController::class, 'index'])->name('catalog-services.index');
    Route::get('services', [VendorServiceController::class, 'index'])->name('services.index');
    Route::post('services', [VendorServiceController::class, 'store'])->name('services.store');
    Route::post('services/suggestions', [VendorServiceController::class, 'suggest'])->name('services.suggest');
    Route::patch('services/suggestions/{offer}', [VendorServiceController::class, 'resubmitSuggestion'])->whereNumber('offer')->name('services.suggestions.resubmit');
    Route::get('services/{offer}/image', [VendorServiceController::class, 'image'])->whereNumber('offer')->name('services.image');
    Route::patch('services/{offer}', [VendorServiceController::class, 'update'])->whereNumber('offer')->name('services.update');
    Route::delete('services/{offer}', [VendorServiceController::class, 'destroy'])->whereNumber('offer')->name('services.destroy');
});

Route::middleware(['auth:sanctum', ActiveUser::class])->group(function () {
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::patch('notifications', [NotificationController::class, 'markRead']);
    Route::middleware(ActiveUser::class.':customer,vendor')->group(function () {
        Route::post('messages/assistant/{message?}', [SupportAssistantController::class, 'ask'])->where('message', '[1-9][0-9]*')->middleware('throttle:12,1');
        Route::post('messages/{message}/handoff', [SupportAssistantController::class, 'handoff'])->whereNumber('message')->middleware('throttle:12,1');
        Route::get('messages/booking/{booking}', [BookingConversationController::class, 'show'])->whereNumber('booking');
        Route::post('messages/booking/{booking}/replies', [BookingConversationController::class, 'store'])->whereNumber('booking')->middleware('throttle:30,1');
        Route::get('messages', [ContactController::class, 'index']);
        Route::get('messages/{message}', [ContactController::class, 'show'])->whereNumber('message');
        Route::post('messages/{message}/replies', [ContactController::class, 'reply'])->whereNumber('message')->middleware('throttle:30,1');
    });
    Route::get('technician-application', [AccountTechnicianApplicationController::class, 'show']);
    Route::post('technician-application', [AccountTechnicianApplicationController::class, 'store']);
});
