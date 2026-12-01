<?php

namespace Tests\Feature;

use App\Mail\DesktopPasswordResetCode;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class DesktopPasswordResetTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function desktop_can_request_verify_and_consume_a_recovery_code(): void
    {
        Mail::fake();
        $user = User::factory()->create(['email' => 'owner@example.com']);
        $oldToken = $user->createToken('desktop-session')->accessToken;

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])
            ->assertOk()
            ->assertJsonPath('message', 'Si el correo existe, recibirás un código de recuperación.');

        $storedCode = DB::table('desktop_password_reset_codes')
            ->where('email', $user->email)
            ->first();
        $this->assertNotNull($storedCode);

        $code = '';
        Mail::assertSent(DesktopPasswordResetCode::class, function (DesktopPasswordResetCode $mail) use (&$code): bool {
            $code = $mail->code;

            return preg_match('/^\d{6}$/', $code) === 1;
        });

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/verify-otp', [
                'email' => $user->email,
                'code' => $code,
            ])
            ->assertOk();

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/reset-password', [
                'email' => $user->email,
                'code' => $code,
                'password' => 'RenewedPassword#2026',
                'password_confirmation' => 'RenewedPassword#2026',
            ])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'email']]);

        $this->assertTrue(Hash::check('RenewedPassword#2026', $user->fresh()->password));
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $oldToken->id]);
        $this->assertDatabaseMissing('desktop_password_reset_codes', ['email' => $user->email]);

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/verify-otp', [
                'email' => $user->email,
                'code' => $code,
            ])
            ->assertUnprocessable();
    }

    #[Test]
    public function desktop_recovery_does_not_disclose_unknown_emails_or_accept_expired_codes(): void
    {
        Mail::fake();
        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/forgot-password', ['email' => 'unknown@example.com'])
            ->assertOk()
            ->assertJsonPath('message', 'Si el correo existe, recibirás un código de recuperación.');
        Mail::assertNothingSent();

        $user = User::factory()->create(['email' => 'owner@example.com']);
        DB::table('desktop_password_reset_codes')->insert([
            'email' => $user->email,
            'code_hash' => Hash::make('123456'),
            'expires_at' => now()->subMinute(),
            'created_at' => now()->subMinutes(11),
        ]);

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/verify-otp', [
                'email' => $user->email,
                'code' => '123456',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
    }

    #[Test]
    public function desktop_recovery_locks_a_code_after_five_invalid_attempts(): void
    {
        Mail::fake();
        $user = User::factory()->create(['email' => 'owner@example.com']);
        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])
            ->assertOk();

        $code = '';
        Mail::assertSent(DesktopPasswordResetCode::class, function (DesktopPasswordResetCode $mail) use (&$code): bool {
            $code = $mail->code;

            return true;
        });

        $invalidCode = $code === '000000' ? '111111' : '000000';
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
                ->postJson('/api/v1/auth/verify-otp', [
                    'email' => $user->email,
                    'code' => $invalidCode,
                ])
                ->assertUnprocessable();
        }

        $this->withHeader('X-Client-Platform', 'NovusPOS-Desktop')
            ->postJson('/api/v1/auth/verify-otp', [
                'email' => $user->email,
                'code' => $code,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
    }

    #[Test]
    public function web_password_recovery_keeps_using_the_laravel_reset_link(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'owner@example.com']);

        $this->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])
            ->assertOk()
            ->assertJsonPath('message', 'Si el correo existe, recibirás un enlace de recuperación.');

        Notification::assertSentTo($user, ResetPassword::class);
    }
}
