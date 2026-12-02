<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\ForgotPasswordRequest;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Requests\Api\V1\Auth\RegisterRequest;
use App\Http\Requests\Api\V1\Auth\ResetPasswordRequest;
use App\Http\Requests\Api\V1\Auth\UpdateProfileRequest;
use App\Http\Requests\Api\V1\Auth\VerifyOtpRequest;
use App\Models\User;
use App\Services\Auth\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(
        private readonly AuthService $authService,
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        return response()->json($this->authService->login($data['email'], $data['password']));
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        return response()->json($this->authService->register($request->validated()), 201);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->authService->me($request->user()));
    }

    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return response()->json(['message' => 'Sesión cerrada.']);
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        return response()->json($this->authService->updateProfile($request->user(), $request->validated()));
    }

    public function sendEmailVerification(Request $request): JsonResponse
    {
        return response()->json($this->authService->sendEmailVerificationNotification($request->user()));
    }

    public function verifyEmail(Request $request, int $id, string $hash): JsonResponse|RedirectResponse
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $redirectBase = $frontendUrl.'/auth/verificar-correo';

        if (! URL::hasValidSignature($request)) {
            return redirect()->away($redirectBase.'?status=invalid');
        }

        $user = User::query()->findOrFail($id);

        try {
            $result = $this->authService->verifyEmail($user, $hash);
        } catch (ValidationException) {
            return redirect()->away($redirectBase.'?status=invalid');
        }

        $status = $result['message'] === 'Tu correo ya está verificado.' ? 'already_verified' : 'verified';
        $redirectQuery = [
            'status' => $status,
            'verified_user_id' => (string) $user->getKey(),
        ];
        if ($status === 'verified') {
            $redirectQuery['login_code'] = $this->authService->createEmailVerificationHandoff($user);
        }

        return redirect()->away($redirectBase.'?'.http_build_query($redirectQuery));
    }

    public function exchangeEmailVerificationSession(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:64'],
        ]);

        return response()->json(
            $this->authService->consumeEmailVerificationHandoff($validated['code'])
        );
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $isDesktop = $request->header('X-Client-Platform') === 'NovusPOS-Desktop';
        $this->authService->forgotPassword($request->validated('email'), $isDesktop);

        return response()->json([
            'message' => $isDesktop
                ? 'Si el correo existe, recibirás un código de recuperación.'
                : 'Si el correo existe, recibirás un enlace de recuperación.',
        ]);
    }

    public function verifyOtp(VerifyOtpRequest $request): JsonResponse
    {
        abort_unless($request->header('X-Client-Platform') === 'NovusPOS-Desktop', 404);

        return response()->json($this->authService->verifyDesktopOtp(
            $request->validated('email'),
            $request->validated('code'),
        ));
    }

    public function consumeOtp(VerifyOtpRequest $request): JsonResponse
    {
        abort_unless($request->header('X-Client-Platform') === 'NovusPOS-Desktop', 404);

        return response()->json($this->authService->consumeDesktopOtp(
            $request->validated('email'),
            $request->validated('code'),
        ));
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $data = $request->validated();

        return response()->json($this->authService->resetPassword(
            $data['email'],
            $data['password'],
            $data['token'],
        ));
    }
}
