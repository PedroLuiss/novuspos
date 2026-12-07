<?php

use App\Http\Controllers\Api\V1\Admin\AdminActivityNotificationController;
use App\Http\Controllers\Api\V1\Admin\AdminAuthController;
use App\Http\Controllers\Api\V1\Admin\AdminEmailController;
use App\Http\Controllers\Api\V1\Admin\AdminLandingController;
use App\Http\Controllers\Api\V1\Admin\AdminNotificationController;
use App\Http\Controllers\Api\V1\Admin\AdminNotificationPreferenceController;
use App\Http\Controllers\Api\V1\Admin\AdminNotificationTemplateController;
use App\Http\Controllers\Api\V1\Admin\AdminOverviewController;
use App\Http\Controllers\Api\V1\Admin\AdminPaymentController;
use App\Http\Controllers\Api\V1\Admin\AdminPaymentMethodController as AdminPaymentMethodControllerAlias;
use App\Http\Controllers\Api\V1\Admin\AdminPlanController;
use App\Http\Controllers\Api\V1\Admin\AdminProfileController;
use App\Http\Controllers\Api\V1\Admin\AdminReportController;
use App\Http\Controllers\Api\V1\Admin\AdminSettingsController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\Backup\BackupController;
use App\Http\Controllers\Api\V1\Billing\PaymentController;
use App\Http\Controllers\Api\V1\Billing\PaymentMethodController;
use App\Http\Controllers\Api\V1\Billing\PlanController;
use App\Http\Controllers\Api\V1\Billing\SubscriptionController;
use App\Http\Controllers\Api\V1\Dashboard\DashboardController;
use App\Http\Controllers\Api\V1\Desktop\DesktopDeviceController;
use App\Http\Controllers\Api\V1\ExchangeRate\ExchangeRateController;
use App\Http\Controllers\Api\V1\LandingConfigController;
use App\Http\Controllers\Api\V1\Panel\NotificationController as PanelNotificationController;
use App\Http\Controllers\Api\V1\Support\SupportTicketController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/landing/config', [LandingConfigController::class, 'show']);
    Route::get('/landing/update/version', [LandingConfigController::class, 'updateVersion']);
    Route::get('/landing/update/latest.yml', [LandingConfigController::class, 'updateManifest']);

    // Autorización de canales privados con token Sanctum (Bearer).
    Route::post('/broadcasting/auth', function (Request $request) {
        return Broadcast::auth($request);
    })->middleware('auth:sanctum');

    Route::prefix('auth')->group(function (): void {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])
            ->middleware('throttle:5,1');
        Route::post('/verify-otp', [AuthController::class, 'verifyOtp'])
            ->middleware('throttle:10,1');
        Route::post('/consume-otp', [AuthController::class, 'consumeOtp'])
            ->middleware('throttle:5,1');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])
            ->middleware('throttle:5,1');
        Route::post('/email/verification-session', [AuthController::class, 'exchangeEmailVerificationSession'])
            ->middleware('throttle:6,1');
        Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
            ->name('verification.verify');

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::put('/profile', [AuthController::class, 'updateProfile']);
            Route::post('/email/verification-notification', [AuthController::class, 'sendEmailVerification'])
                ->middleware('throttle:6,1');
        });
    });

    Route::get('/billing/plans', [PlanController::class, 'index']);
    Route::get('/billing/payment-methods', [PaymentMethodController::class, 'index']);
    Route::get('/billing/exchange-rate', [ExchangeRateController::class, 'today']);

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/landing/download', [LandingConfigController::class, 'download']);
        Route::get('/panel/overview', [DashboardController::class, 'overview']);
        Route::get('/panel/desktop-device', [DesktopDeviceController::class, 'show']);
        Route::get('/panel/desktop-devices/lan', [DesktopDeviceController::class, 'lanAddresses']);
        Route::post('/desktop-devices/heartbeat', [DesktopDeviceController::class, 'heartbeat']);
        Route::post('/desktop-devices/disconnect', [DesktopDeviceController::class, 'disconnect']);
        Route::get('/panel/notifications', [PanelNotificationController::class, 'index']);
        Route::get('/panel/notifications/unread-count', [PanelNotificationController::class, 'unreadCount']);
        Route::post('/panel/notifications/mark-read', [PanelNotificationController::class, 'markRead']);

        Route::get('/billing/subscription', [SubscriptionController::class, 'show']);
        Route::get('/billing/payments', [PaymentController::class, 'index']);
        Route::post('/billing/payments', [PaymentController::class, 'store']);

        Route::get('/backups/latest', [BackupController::class, 'latest']);
        Route::get('/backups/download', [BackupController::class, 'download']);
        Route::post('/backups', [BackupController::class, 'store']);

        Route::post('/support/tickets', [SupportTicketController::class, 'store']);
    });

    Route::prefix('admin')->group(function (): void {
        Route::post('/login', [AdminAuthController::class, 'login']);

        Route::middleware(['auth:sanctum', 'role:super-admin'])->group(function (): void {
            Route::get('/overview', [AdminOverviewController::class, 'show']);

            Route::get('/payments', [AdminPaymentController::class, 'index']);
            Route::post('/payments', [AdminPaymentController::class, 'store']);
            Route::patch('/payments/{payment}/review', [AdminPaymentController::class, 'review']);

            Route::get('/users', [AdminUserController::class, 'index']);
            Route::post('/users', [AdminUserController::class, 'store']);
            Route::get('/users/options', [AdminUserController::class, 'options']);
            Route::patch('/users/{user}', [AdminUserController::class, 'update']);
            Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);
            Route::patch('/users/{user}/subscription', [AdminUserController::class, 'setSubscription']);

            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::get('/reports/{ticket}/image', [AdminReportController::class, 'image']);

            Route::get('/notifications', [AdminNotificationController::class, 'index']);
            Route::post('/notifications', [AdminNotificationController::class, 'store']);

            // Actividad de los usuarios: bandeja y preferencias del super admin.
            Route::get('/activity-notifications', [AdminActivityNotificationController::class, 'index']);
            Route::get('/activity-notifications/unread-count', [AdminActivityNotificationController::class, 'unreadCount']);
            Route::post('/activity-notifications/mark-read', [AdminActivityNotificationController::class, 'markRead']);
            Route::get('/notification-preferences', [AdminNotificationPreferenceController::class, 'show']);
            Route::put('/notification-preferences', [AdminNotificationPreferenceController::class, 'update']);
            Route::get('/notification-templates', [AdminNotificationTemplateController::class, 'show']);
            Route::put('/notification-templates', [AdminNotificationTemplateController::class, 'update']);

            Route::get('/emails', [AdminEmailController::class, 'index']);
            Route::post('/emails', [AdminEmailController::class, 'store']);
            Route::post('/emails/test', [AdminEmailController::class, 'sendTest']);
            Route::get('/emails/{id}', [AdminEmailController::class, 'show']);
            Route::delete('/emails/{id}', [AdminEmailController::class, 'destroy']);

            Route::get('/settings', [AdminSettingsController::class, 'show']);
            Route::put('/settings', [AdminSettingsController::class, 'update']);

            Route::get('/landing', [AdminLandingController::class, 'show']);
            Route::put('/landing', [AdminLandingController::class, 'update']);
            Route::post('/landing/download', [AdminLandingController::class, 'uploadDownload']);
            Route::delete('/landing/download', [AdminLandingController::class, 'deleteDownload']);

            Route::get('/plans', [AdminPlanController::class, 'index']);
            Route::put('/plans', [AdminPlanController::class, 'update']);

            Route::put('/payment-methods', [AdminPaymentMethodControllerAlias::class, 'update']);

            Route::get('/profile', [AdminProfileController::class, 'show']);
            Route::put('/profile', [AdminProfileController::class, 'update']);
            Route::put('/profile/password', [AdminProfileController::class, 'updatePassword']);
        });
    });
});
