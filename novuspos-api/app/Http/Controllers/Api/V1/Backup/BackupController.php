<?php

namespace App\Http\Controllers\Api\V1\Backup;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Backup\StoreBackupRequest;
use App\Services\Backup\BackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class BackupController extends Controller
{
    public function __construct(
        private readonly BackupService $backupService,
    ) {}

    public function latest(Request $request): JsonResponse
    {
        $backup = $this->backupService->latestForUser($request->user()->id);

        if ($backup === null) {
            return response()->json(null);
        }

        return response()->json($backup);
    }

    public function store(StoreBackupRequest $request): JsonResponse
    {
        $backup = $this->backupService->storeForUser(
            $request->user()->id,
            $request->file('database'),
            $request->validated('created_at'),
            $request->validated('sha256'),
            $request->validated('source'),
        );

        return response()->json($backup, 201);
    }

    public function download(Request $request): Response
    {
        $downloadInfo = $this->backupService->getDownloadInfoForUser($request->user()->id);

        if ($downloadInfo === null) {
            return response()->json(['message' => 'No hay backups disponibles'], 404);
        }

        $filePath = $downloadInfo['file_path'];
        $fileName = $downloadInfo['file_name'];

        if (! file_exists($filePath)) {
            return response()->json(['message' => 'Archivo de backup no encontrado'], 404);
        }

        return response()->download(
            $filePath,
            $fileName,
            [
                'Content-Type' => 'application/vnd.sqlite3',
                'Content-Disposition' => 'attachment',
            ]
        );
    }
}
