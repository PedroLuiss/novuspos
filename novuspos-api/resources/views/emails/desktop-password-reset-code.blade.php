<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Código de recuperación</title>
</head>
<body style="margin:0;background:#f3f4f6;color:#17212b;font-family:Arial,sans-serif;">
    <main style="max-width:560px;margin:32px auto;padding:32px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;">
        <p style="margin:0 0 8px;color:#0067c0;font-size:12px;font-weight:bold;letter-spacing:1px;">NOVUSPOS DESKTOP</p>
        <h1 style="margin:0 0 16px;font-size:22px;">Recuperación de contraseña</h1>
        <p style="font-size:14px;line-height:1.6;">Use este código en la aplicación para establecer una nueva contraseña:</p>
        <p style="margin:24px 0;padding:16px;background:#f3f6fa;border-radius:8px;text-align:center;font-family:monospace;font-size:30px;font-weight:bold;letter-spacing:8px;">{{ $code }}</p>
        <p style="font-size:13px;line-height:1.6;">El código vence en {{ $expiresInMinutes }} minutos y solo puede utilizarse una vez. Si usted no solicitó este cambio, ignore este mensaje.</p>
    </main>
</body>
</html>
