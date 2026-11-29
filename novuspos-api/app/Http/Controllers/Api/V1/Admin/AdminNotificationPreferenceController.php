<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\AdminSaveNotificationPreferencesRequest;
use App\Services\Admin\AdminNotificationPreferenceService;
use Illuminate\Http\JsonResponse;

class AdminNotificationPreferenceController extends Controller
{
    public function __construct(
        private readonly AdminNotificationPreferenceService $preferences,
    ) {}

    public function show(): JsonResponse
    {
        return response()->json($this->preferences->all());
    }

    public function update(AdminSaveNotificationPreferencesRequest $request): JsonResponse
    {
        return response()->json($this->preferences->save($request->validated('actions')));
    }
}
