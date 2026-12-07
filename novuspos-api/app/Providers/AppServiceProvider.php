<?php

namespace App\Providers;

use App\Support\ApiConsumerTagResolver;
use Dedoc\Scramble\Scramble;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }

        Scramble::resolveTagsUsing([ApiConsumerTagResolver::class, 'resolve']);

        $resetUrl = static function (object $notifiable, string $token): string {
            $query = http_build_query([
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ]);

            return rtrim((string) config('app.frontend_url'), '/').'/auth/restablecer?'.$query;
        };

        ResetPassword::createUrlUsing($resetUrl);
        ResetPassword::toMailUsing(static function (object $notifiable, string $token) use ($resetUrl): MailMessage {
            $resetUrlForUser = $resetUrl($notifiable, $token);
            $expiresInMinutes = (int) config(
                'auth.passwords.'.config('auth.defaults.passwords').'.expire',
                15,
            );
            $data = [
                'title' => 'Restablece tu contraseña',
                'preheader' => 'Recibimos una solicitud para cambiar tu contraseña de NovusPOS.',
                'recipientName' => $notifiable->name ?: 'usuario',
                'resetUrl' => $resetUrlForUser,
                'expiresInMinutes' => $expiresInMinutes,
            ];

            return (new MailMessage)
                ->subject('Restablece tu contraseña | NovusPOS')
                ->view('emails.auth.password-reset', $data)
                ->text('emails.auth.password-reset-text', $data);
        });

        VerifyEmail::createUrlUsing(function (object $notifiable): string {
            return URL::temporarySignedRoute(
                'verification.verify',
                now()->addMinutes((int) config('auth.verification.expire', 60)),
                [
                    'id' => $notifiable->getKey(),
                    'hash' => sha1($notifiable->getEmailForVerification()),
                ]
            );
        });

        VerifyEmail::toMailUsing(static function (object $notifiable, string $url): MailMessage {
            $expiresInMinutes = (int) config('auth.verification.expire', 60);
            $data = [
                'title' => 'Confirma tu correo electrónico',
                'preheader' => 'Confirma tu correo para completar tu cuenta de NovusPOS.',
                'recipientName' => $notifiable->name ?: 'usuario',
                'verificationUrl' => $url,
                'expiresInMinutes' => $expiresInMinutes,
            ];

            return (new MailMessage)
                ->subject('Confirma tu correo | NovusPOS')
                ->view('emails.auth.verify-email', $data)
                ->text('emails.auth.verify-email-text', $data);
        });
    }
}
