<?php

namespace App\Support;

use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\RouteInfo;

class ApiConsumerTagResolver
{
    private const DESKTOP_TAG = '01 - Escritorio';

    private const WEB_TAG = '02 - Web';

    private const UNASSIGNED_TAG = '03 - Sin cliente confirmado';

    /**
     * Endpoints shared by the desktop application and the web application.
     *
     * @var list<string>
     */
    private const SHARED_ENDPOINTS = [
        'POST /auth/login',
        'POST /auth/logout',
        'GET /auth/me',
        'POST /auth/forgot-password',
        'GET /panel/overview',
        'GET /panel/notifications',
        'POST /panel/notifications/mark-read',
        'GET /backups/latest',
        'POST /backups',
        'GET /landing/download',
        'POST /support/tickets',
    ];

    /**
     * Endpoints called only by the installed desktop application.
     *
     * @var list<string>
     */
    private const DESKTOP_ENDPOINTS = [
        'POST /auth/verify-otp',
        'POST /auth/consume-otp',
        'GET /panel/desktop-devices/lan',
        'GET /backups/download',
        'POST /desktop-devices/heartbeat',
        'POST /desktop-devices/disconnect',
        'GET /landing/update/version',
        'GET /landing/update/latest.yml',
    ];

    /**
     * Endpoints called only by the public website, user panel, or superadmin panel.
     *
     * @var list<string>
     */
    private const WEB_ENDPOINTS = [
        'POST /auth/register',
        'POST /auth/reset-password',
        'PUT /auth/profile',
        'POST /auth/email/verification-notification',
        'POST /auth/email/verification-session',
        'GET /auth/email/verify/{id}/{hash}',
        'GET /billing/exchange-rate',
        'GET /billing/payment-methods',
        'GET /billing/payments',
        'POST /billing/payments',
        'GET /billing/plans',
        'GET /billing/subscription',
        'POST /broadcasting/auth',
        'GET /landing/config',
        'GET /panel/desktop-device',
        'GET /panel/notifications/unread-count',
        'POST /admin/login',
        'GET /admin/activity-notifications',
        'POST /admin/activity-notifications/mark-read',
        'GET /admin/activity-notifications/unread-count',
        'GET /admin/emails',
        'POST /admin/emails',
        'POST /admin/emails/test',
        'GET /admin/emails/{id}',
        'DELETE /admin/emails/{id}',
        'GET /admin/landing',
        'PUT /admin/landing',
        'POST /admin/landing/download',
        'DELETE /admin/landing/download',
        'GET /admin/notification-preferences',
        'PUT /admin/notification-preferences',
        'GET /admin/notification-templates',
        'PUT /admin/notification-templates',
        'GET /admin/notifications',
        'POST /admin/notifications',
        'GET /admin/overview',
        'PUT /admin/payment-methods',
        'GET /admin/payments',
        'POST /admin/payments',
        'PATCH /admin/payments/{payment}/review',
        'GET /admin/plans',
        'PUT /admin/plans',
        'GET /admin/profile',
        'PUT /admin/profile',
        'PUT /admin/profile/password',
        'GET /admin/reports',
        'GET /admin/reports/{ticket}/image',
        'GET /admin/settings',
        'PUT /admin/settings',
        'GET /admin/users',
        'POST /admin/users',
        'GET /admin/users/options',
        'PATCH /admin/users/{user}',
        'DELETE /admin/users/{user}',
        'PATCH /admin/users/{user}/subscription',
    ];

    /**
     * @return list<string>
     */
    public static function resolve(RouteInfo $routeInfo, Operation $_operation): array
    {
        $uri = preg_replace('#^api/v1/?#', '', $routeInfo->route->uri());
        $endpoint = strtoupper($routeInfo->method).' /'.trim((string) $uri, '/');

        if (in_array($endpoint, self::SHARED_ENDPOINTS, true)) {
            return [self::DESKTOP_TAG, self::WEB_TAG];
        }

        if (in_array($endpoint, self::DESKTOP_ENDPOINTS, true)) {
            return [self::DESKTOP_TAG];
        }

        if (in_array($endpoint, self::WEB_ENDPOINTS, true)) {
            return [self::WEB_TAG];
        }

        return [self::UNASSIGNED_TAG];
    }
}
