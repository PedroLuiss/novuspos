<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Services\Admin\AdminReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminReportController extends Controller
{
    public function __construct(
        private readonly AdminReportService $reportService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->reportService->list($request->query()));
    }

    public function image(SupportTicket $ticket): BinaryFileResponse
    {
        abort_unless(
            is_string($ticket->image_path) && Storage::disk('local')->exists($ticket->image_path),
            404,
        );

        $response = response()->file(Storage::disk('local')->path($ticket->image_path));
        $response->headers->set('Cache-Control', 'private, no-store');
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        return $response;
    }
}
