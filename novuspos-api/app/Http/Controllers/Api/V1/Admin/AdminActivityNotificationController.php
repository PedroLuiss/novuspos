<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AdminActivityNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminActivityNotificationController extends Controller
{
    public function __construct(
        private readonly AdminActivityNotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->notificationService->list($request->query()));
    }

    public function unreadCount(): JsonResponse
    {
        return response()->json([
            'unreadCount' => $this->notificationService->unreadCount(),
        ]);
    }

    public function markRead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['sometimes', 'array'],
            'ids.*' => ['integer'],
            'all' => ['sometimes', 'boolean'],
        ]);

        $marked = ! empty($validated['all'])
            ? $this->notificationService->markAllRead()
            : $this->notificationService->markRead($validated['ids'] ?? []);

        return response()->json([
            'marked' => $marked,
            'unreadCount' => $this->notificationService->unreadCount(),
        ]);
    }
}
