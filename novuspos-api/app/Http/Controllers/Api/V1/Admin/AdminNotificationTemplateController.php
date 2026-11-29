<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Admin\AdminSaveNotificationTemplatesRequest;
use App\Services\Admin\NotificationTemplateService;
use Illuminate\Http\JsonResponse;

class AdminNotificationTemplateController extends Controller
{
    public function __construct(
        private readonly NotificationTemplateService $templates,
    ) {}

    public function show(): JsonResponse
    {
        return response()->json($this->templates->all());
    }

    public function update(AdminSaveNotificationTemplatesRequest $request): JsonResponse
    {
        return response()->json($this->templates->save($request->validated('templates')));
    }
}
