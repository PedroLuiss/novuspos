<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\Messages\MailMessage;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AuthEmailBrandingTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function password_reset_notification_links_to_the_frontend_and_uses_the_branded_template(): void
    {
        config(['app.frontend_url' => 'http://localhost:5174']);
        $user = User::factory()->create(['email' => 'owner@example.com']);

        $mail = (new ResetPassword('test-reset-token'))->toMail($user);

        $this->assertInstanceOf(MailMessage::class, $mail);
        $this->assertSame('emails.auth.password-reset', $mail->view['html']);
        $this->assertSame(
            'http://localhost:5174/auth/restablecer?token=test-reset-token&email=owner%40example.com',
            $mail->viewData['resetUrl'],
        );
        $this->assertSame(15, $mail->viewData['expiresInMinutes']);
        $this->assertFileExists(public_path('images/novuspos-logo.png'));
    }

    #[Test]
    public function verification_notification_uses_the_branded_template_and_signed_api_link(): void
    {
        $user = User::factory()->unverified()->create(['email' => 'owner@example.com']);

        $mail = (new VerifyEmail())->toMail($user);

        $this->assertInstanceOf(MailMessage::class, $mail);
        $this->assertSame('emails.auth.verify-email', $mail->view['html']);
        $this->assertStringContainsString(
            '/api/v1/auth/email/verify/'.$user->id.'/'.sha1($user->email),
            $mail->viewData['verificationUrl'],
        );
        $this->assertStringContainsString('signature=', $mail->viewData['verificationUrl']);
    }
}
