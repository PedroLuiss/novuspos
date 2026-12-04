<?php

namespace App\Http\Controllers\Api\V1\Desktop;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Desktop\DisconnectDeviceRequest;
use App\Http\Requests\Api\V1\Desktop\HeartbeatRequest;
use App\Services\Desktop\DesktopDeviceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DesktopDeviceController extends Controller
{
    public function __construct(
        private readonly DesktopDeviceService $desktopDeviceService,
    ) {}

    public function heartbeat(HeartbeatRequest $request): JsonResponse
    {
        $device = $this->desktopDeviceService->heartbeat(
            $request->user(),
            $request->validated(),
            $request->ip(),
        );

        return response()->json($this->desktopDeviceService->summary($device));
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->desktopDeviceService->summaryForUser($request->user()));
    }

    public function lanAddresses(Request $request): JsonResponse
    {
        return response()->json([
            'addresses' => $this->desktopDeviceService->lanAddressesForUser($request->user()),
        ]);
    }

    public function disconnect(DisconnectDeviceRequest $request): JsonResponse
    {
        $this->desktopDeviceService->disconnect(
            $request->user(),
            $request->validated('device_id'),
        );

        return response()->json(['disconnected' => true]);
    }
}
