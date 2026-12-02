<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>{{ $title }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f5f9;color:#191c1e;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{{ $preheader }}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:#f3f5f9;">
        <tr>
            <td align="center" style="padding:32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;border-collapse:separate;">
                    <tr>
                        <td align="center" style="padding:8px 0 24px;">
                            <img src="{{ $message->embed(public_path('images/novuspos-logo.png')) }}" width="220" alt="NovusPOS, diseñado para crecer contigo" style="display:block;width:220px;max-width:100%;height:auto;border:0;">
                        </td>
                    </tr>
                    <tr>
                        <td style="overflow:hidden;border:1px solid #e1e5ee;border-radius:16px;background-color:#ffffff;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                                <tr>
                                    <td height="5" style="height:5px;background-color:#003ec7;font-size:0;line-height:0;">&nbsp;</td>
                                </tr>
                                <tr>
                                    <td style="padding:36px 36px 32px;">
                                        <p style="margin:0 0 10px;color:#006c49;font-size:11px;font-weight:bold;letter-spacing:1.6px;text-transform:uppercase;">NovusPOS · Cuenta segura</p>
                                        <h1 style="margin:0 0 18px;color:#191c1e;font-size:26px;line-height:1.25;font-weight:700;">{{ $title }}</h1>
                                        @yield('content')
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding:22px 18px 0;color:#626875;font-size:12px;line-height:1.6;">
                            <p style="margin:0 0 5px;">Este mensaje fue enviado automáticamente por NovusPOS.</p>
                            <p style="margin:0;">Si necesitas ayuda, visita <a href="{{ rtrim((string) config('app.frontend_url'), '/') }}" style="color:#003ec7;text-decoration:underline;">{{ parse_url((string) config('app.frontend_url'), PHP_URL_HOST) }}</a>.</p>
                        </td>
                    </tr>
                    <tr>
                        <td align="center" style="padding:14px 0 0;color:#8a8f9b;font-size:11px;">
                            © {{ now()->year }} NovusPOS. Todos los derechos reservados.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
