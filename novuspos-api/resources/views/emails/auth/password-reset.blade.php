@extends('emails.layouts.novuspos')

@section('content')
    <p style="margin:0 0 14px;color:#434656;font-size:15px;line-height:1.7;">Hola {{ $recipientName }},</p>
    <p style="margin:0 0 24px;color:#434656;font-size:15px;line-height:1.7;">Recibimos una solicitud para crear una nueva contraseña para tu cuenta. Usa el botón para continuar:</p>

    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-collapse:collapse;">
        <tr>
            <td align="center" style="border-radius:8px;background-color:#003ec7;">
                <a href="{{ $resetUrl }}" style="display:inline-block;padding:14px 24px;border:1px solid #003ec7;border-radius:8px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;">Crear nueva contraseña</a>
            </td>
        </tr>
    </table>

    <p style="margin:0 0 8px;color:#626875;font-size:13px;line-height:1.6;">Si el botón no funciona, copia este enlace en tu navegador:</p>
    <p style="margin:0 0 24px;word-break:break-all;color:#003ec7;font-size:13px;line-height:1.6;"><a href="{{ $resetUrl }}" style="color:#003ec7;">{{ $resetUrl }}</a></p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-collapse:collapse;background-color:#f3f5f9;">
        <tr>
            <td style="padding:14px 16px;border-left:3px solid #006c49;color:#434656;font-size:13px;line-height:1.6;">
                Por seguridad, este enlace vence en <strong>{{ $expiresInMinutes }} minutos</strong> y solo puede utilizarse una vez.
            </td>
        </tr>
    </table>

    <p style="margin:0;color:#626875;font-size:13px;line-height:1.6;">Si no solicitaste este cambio, ignora este correo. Tu contraseña actual permanecerá igual.</p>
@endsection
