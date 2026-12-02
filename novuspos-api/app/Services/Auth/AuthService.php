<?php

namespace App\Services\Auth;

use App\Contracts\Repositories\UserRepositoryInterface;
use App\Http\Resources\Api\V1\UserResource;
use App\Mail\DesktopPasswordResetCode;
use App\Models\User;
use App\Services\Admin\AdminActivityNotificationService;
use App\Services\Billing\SubscriptionService;
use App\Support\AdminNotificationActions;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepository,
        private readonly AdminActivityNotificationService $activityNotifications,
        private readonly SubscriptionService $subscriptionService,
    ) {}

    /**
     * @return array{token: string, user: array<string, mixed>}
     */
    public function login(string $email, string $password): array
    {
        $user = $this->userRepository->findByEmail($email);

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales no son válidas.'],
            ]);
        }

        return $this->tokenResponse($user);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{token: string, user: array<string, mixed>}
     */
    public function register(array $data): array
    {
        $organization = $data['organization_name'] ?? $data['business'] ?? $data['name'] ?? null;
        $sector = $data['business_sector'] ?? $data['sector'] ?? null;

        $user = $this->userRepository->create([
            'name' => $data['name'],
            'organization_name' => is_string($organization) ? $organization : null,
            'business_sector' => is_string($sector) ? $sector : null,
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        $this->subscriptionService->ensureSubscription($user);

        $this->activityNotifications->notify(AdminNotificationActions::USER_REGISTERED, [
            'name' => $user->name,
            'email' => $user->email,
        ], (int) $user->id);

        return $this->tokenResponse($user);
    }

    /**
     * @return array{user: array<string, mixed>}
     */
    public function me(User $user): array
    {
        return ['user' => (new UserResource($user))->resolve()];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{user: array<string, mixed>}
     */
    public function updateProfile(User $user, array $data): array
    {
        $user = $this->userRepository->update($user, [
            'name' => $data['name'],
            'organization_name' => $data['organization_name'],
            'business_sector' => $data['business_sector'] ?? null,
        ]);

        return ['user' => (new UserResource($user))->resolve()];
    }

    /**
     * @return array{message: string}
     */
    public function sendEmailVerificationNotification(User $user): array
    {
        if ($user->hasVerifiedEmail()) {
            return ['message' => 'Tu correo ya está verificado.'];
        }

        $user->sendEmailVerificationNotification();

        return ['message' => 'Te enviamos un enlace de verificación a tu correo.'];
    }

    /**
     * @return array{user: array<string, mixed>, message: string}
     */
    public function verifyEmail(User $user, string $hash): array
    {
        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            throw ValidationException::withMessages([
                'email' => ['El enlace de verificación no es válido.'],
            ]);
        }

        if ($user->hasVerifiedEmail()) {
            return [
                'message' => 'Tu correo ya está verificado.',
                'user' => (new UserResource($user))->resolve(),
            ];
        }

        $user->markEmailAsVerified();
        event(new Verified($user));

        return [
            'message' => 'Correo verificado correctamente.',
            'user' => (new UserResource($user->fresh()))->resolve(),
        ];
    }

    public function createEmailVerificationHandoff(User $user): string
    {
        if (! $user->hasVerifiedEmail()) {
            throw ValidationException::withMessages([
                'email' => ['Primero debes verificar tu correo.'],
            ]);
        }

        DB::table('email_verification_handoffs')
            ->where('expires_at', '<=', now())
            ->delete();
        DB::table('email_verification_handoffs')
            ->where('user_id', $user->id)
            ->delete();

        $code = Str::random(64);

        DB::table('email_verification_handoffs')->insert([
            'token_hash' => hash('sha256', $code),
            'user_id' => $user->id,
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $code;
    }

    /**
     * @return array{token: string, user: array<string, mixed>}
     */
    public function consumeEmailVerificationHandoff(string $code): array
    {
        $tokenHash = hash('sha256', $code);
        $handoff = DB::table('email_verification_handoffs')
            ->where('token_hash', $tokenHash)
            ->where('expires_at', '>', now())
            ->first();

        if (! $handoff || DB::table('email_verification_handoffs')
            ->where('token_hash', $tokenHash)
            ->where('expires_at', '>', now())
            ->delete() !== 1) {
            throw ValidationException::withMessages([
                'code' => ['El enlace de acceso ya se utilizó o expiró.'],
            ]);
        }

        $user = User::query()->find($handoff->user_id);
        if (! $user || ! $user->hasVerifiedEmail()) {
            throw ValidationException::withMessages([
                'code' => ['No se pudo validar la sesión de la cuenta.'],
            ]);
        }

        return $this->tokenResponse($user);
    }

    public function forgotPassword(string $email, bool $isDesktop = false): void
    {
        if ($isDesktop) {
            $this->sendDesktopResetCode($email);

            return;
        }

        Password::sendResetLink(['email' => $email]);
    }

    /**
     * @return array{message: string}
     */
    public function verifyDesktopOtp(string $email, string $code): array
    {
        $email = Str::lower(trim($email));
        $record = DB::table('desktop_password_reset_codes')->where('email', $email)->first();

        if (! $this->matchesDesktopResetCode($record, $code) || $record->failed_attempts >= 5) {
            $this->recordDesktopResetFailure($email);
            throw ValidationException::withMessages([
                'code' => ['El código no es válido o ha vencido.'],
            ]);
        }

        return ['message' => 'Código verificado correctamente.'];
    }

    /**
     * @return array{message: string}
     */
    public function consumeDesktopOtp(string $email, string $code): array
    {
        $email = Str::lower(trim($email));

        $consumed = DB::transaction(function () use ($email, $code): bool {
            $record = DB::table('desktop_password_reset_codes')
                ->where('email', $email)
                ->lockForUpdate()
                ->first();

            if (! $this->matchesDesktopResetCode($record, $code) || $record->failed_attempts >= 5) {
                return false;
            }

            DB::table('desktop_password_reset_codes')->where('email', $email)->delete();

            return true;
        });

        if (! $consumed) {
            $this->recordDesktopResetFailure($email);
            throw ValidationException::withMessages([
                'code' => ['El código no es válido o ha vencido.'],
            ]);
        }

        return ['message' => 'Código consumido correctamente.'];
    }

    /**
     * @return array{token: string, user: array<string, mixed>}
     */
    public function resetPassword(
        string $email,
        string $password,
        string $token,
    ): array {
        $status = Password::reset(
            ['email' => $email, 'password' => $password, 'token' => $token],
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        $user = $this->userRepository->findByEmail($email);

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['No se pudo restablecer la contraseña.'],
            ]);
        }

        $user->tokens()->delete();

        return $this->tokenResponse($user);
    }

    private function sendDesktopResetCode(string $email): void
    {
        $email = Str::lower(trim($email));
        $rateLimitKey = 'desktop-password-reset-email:'.hash('sha256', $email);
        if (RateLimiter::tooManyAttempts($rateLimitKey, 3)) {
            return;
        }
        RateLimiter::hit($rateLimitKey, 900);

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $expiresInMinutes = max(1, (int) config('services.desktop_password_reset.expire_minutes', 10));

        DB::table('desktop_password_reset_codes')->updateOrInsert(
            ['email' => $email],
            [
                'code_hash' => Hash::make($code),
                'expires_at' => now()->addMinutes($expiresInMinutes),
                'failed_attempts' => 0,
                'created_at' => now(),
            ],
        );

        Mail::to($email)->send(new DesktopPasswordResetCode($code, $expiresInMinutes));
    }

    /**
     * @param  object{code_hash: string, expires_at: string, failed_attempts: int}|null  $record
     */
    private function matchesDesktopResetCode(?object $record, string $code): bool
    {
        return $record !== null
            && now()->lt($record->expires_at)
            && Hash::check($code, $record->code_hash);
    }

    private function recordDesktopResetFailure(string $email): void
    {
        DB::table('desktop_password_reset_codes')
            ->where('email', $email)
            ->where('failed_attempts', '<', 5)
            ->increment('failed_attempts');
    }

    /**
     * @return array{token: string, user: array<string, mixed>}
     */
    private function tokenResponse(User $user): array
    {
        $token = $user->createToken('novuspos-web')->plainTextToken;

        return [
            'token' => $token,
            'user' => (new UserResource($user))->resolve(),
        ];
    }
}
