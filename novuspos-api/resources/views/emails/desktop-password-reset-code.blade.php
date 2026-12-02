@extends('emails.layouts.novuspos')

@section('content')
    <p style="margin:0 0 14px;color:#434656;font-size:15px;line-height:1.7;">Usa este código en NovusPOS para establecer una nueva contraseña local:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;border-collapse:collapse;background-color:#f3f5f9;">
        <tr>
            <td align="center" style="padding:18px 12px;color:#003ec7;font-family:Arial,Helvetica,sans-serif;font-size:32px;font-weight:bold;letter-spacing:8px;">{{ $code }}</td>
        </tr>
    </table>
    <p style="margin:0 0 18px;color:#626875;font-size:13px;line-height:1.6;">El código vence en <strong>{{ $expiresInMinutes }} minutos</strong> y solo puede utilizarse una vez.</p>
    <p style="margin:0;color:#626875;font-size:13px;line-height:1.6;">Si no solicitaste este cambio, ignora este mensaje.</p>
@endsection
