<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>{{ $subjectLine }}</title>
</head>
<body style="margin:0;padding:24px;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#1b1b1f;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;">
        <p style="margin:0 0 8px;font-size:12px;letter-spacing:.12em;color:#003ec7;font-weight:bold;">NOVUSPOS</p>
        <h1 style="margin:0 0 16px;font-size:22px;">{{ $emailTitle }}</h1>
        <div style="font-size:15px;line-height:1.6;white-space:pre-line;">{{ $emailBody }}</div>
        <p style="margin:24px 0 0;font-size:12px;color:#6b6b76;">Este aviso fue enviado automáticamente por NovusPOS.</p>
    </div>
</body>
</html>
