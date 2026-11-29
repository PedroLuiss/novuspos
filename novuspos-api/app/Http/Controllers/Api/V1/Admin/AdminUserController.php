<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\AdminCreateUserRequest;
use App\Http\Requests\Api\V1\Admin\AdminSetSubscriptionRequest;
use App\Http\Requests\Api\V1\Admin\AdminUpdateUserRequest;
use App\Services\Admin\AdminUserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function __construct(
        private readonly AdminUserService $userService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->userService->list($request->query()));
    }

    public function options(Request $request): JsonResponse
    {
        $withoutActiveSubscription = filter_var($request->query('withoutActiveSubscription', false), FILTER_VALIDATE_BOOLEAN);

        return response()->json($this->userService->options($withoutActiveSubscription));
    }

    public function store(AdminCreateUserRequest $request): JsonResponse
    {
        return response()->json($this->userService->create($request->validated()), 201);
    }

    public function update(AdminUpdateUserRequest $request, string $user): JsonResponse
    {
        return response()->json($this->userService->update($user, $request->validated()));
    }

    public function setSubscription(AdminSetSubscriptionRequest $request, string $user): JsonResponse
    {
        $data = $request->validated();

        return response()->json($this->userService->setSubscription($user, (string) ($data['planId'] ?? ''), (bool) $data['active']));
    }

    public function destroy(string $user): JsonResponse
    {
        $this->userService->delete($user);

        return response()->json([
            'deleted' => true,
            'message' => 'Usuario eliminado correctamente.',
        ]);
    }
}
