<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subjectLine }}</title>
    <!--[if mso]>
    <noscript>
        <xml>
            <o:OfficeDocumentSettings>
                <o:PixelsPerInch>96</o:PixelsPerInch>
            </o:OfficeDocumentSettings>
        </xml>
    </noscript>
    <![endif]-->
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f1f5f9;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
        }
        table {
            border-spacing: 0;
            mso-table-lspace: 0pt;
            mso-table-rspace: 0pt;
        }
        td {
            padding: 0;
        }
        img {
            border: 0;
            -ms-interpolation-mode: bicubic;
        }
        .email-container {
            max-width: 620px;
            margin: 0 auto;
            width: 100%;
        }
        .content-body h1, .content-body h2, .content-body h3 {
            color: #0f172a;
            font-weight: 700;
            margin-top: 20px;
            margin-bottom: 10px;
            line-height: 1.3;
        }
        .content-body h2 { font-size: 20px; }
        .content-body h3 { font-size: 16px; }
        .content-body p {
            font-size: 15px;
            line-height: 1.65;
            color: #334155;
            margin: 0 0 14px;
        }
        .content-body a {
            color: #0284c7;
            text-decoration: underline;
            font-weight: 500;
        }
        .content-body ul, .content-body ol {
            margin: 0 0 16px 20px;
            padding: 0;
            font-size: 15px;
            line-height: 1.65;
            color: #334155;
        }
        .content-body li {
            margin-bottom: 6px;
        }
        .content-body blockquote {
            border-left: 4px solid #0284c7;
            margin: 16px 0;
            padding: 10px 16px;
            background-color: #f0f9ff;
            color: #0369a1;
            font-style: italic;
            border-radius: 0 8px 8px 0;
        }
        .content-body img {
            max-width: 100% !important;
            height: auto !important;
            border-radius: 8px;
            margin: 14px 0;
        }
        .btn-primary {
            display: inline-block;
            background-color: #0067c0;
            color: #ffffff !important;
            font-weight: 600;
            font-size: 14px;
            padding: 12px 24px;
            border-radius: 6px;
            text-decoration: none !important;
            margin: 12px 0;
        }
    </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #f1f5f9;">
    <div class="email-container">
        <!-- Brand Header -->
        <table role="presentation" width="100%" style="margin-bottom: 16px;">
            <tr>
                <td align="left" style="vertical-align: middle;">
                    <div style="display: inline-flex; align-items: center; gap: 8px;">
                        <span style="display: inline-block; width: 28px; height: 28px; line-height: 28px; background: linear-gradient(135deg, #0067c0, #0284c7); border-radius: 6px; color: #ffffff; text-align: center; font-weight: 800; font-size: 15px; font-family: monospace;">N</span>
                        <span style="font-size: 18px; font-weight: 800; letter-spacing: -0.02em; color: #0f172a;">Novus<span style="color: #0067c0;">POS</span></span>
                    </div>
                </td>
                <td align="right" style="vertical-align: middle;">
                    <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.08em; color: #64748b; background-color: #e2e8f0; padding: 4px 8px; border-radius: 4px;">
                        Comunicado Oficial
                    </span>
                </td>
            </tr>
        </table>

        <!-- Main Card -->
        <table role="presentation" width="100%" style="background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); overflow: hidden;">
            <!-- Header Banner Stripe -->
            <tr>
                <td style="height: 4px; background: linear-gradient(90deg, #0067c0, #0ea5e9, #10b981);"></td>
            </tr>

            <!-- Header Title -->
            <tr>
                <td style="padding: 28px 32px 16px; border-bottom: 1px solid #f1f5f9;">
                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                        {{ $subjectLine }}
                    </h1>
                    @if($recipientName && $recipientName !== 'Cliente')
                        <p style="margin: 8px 0 0; font-size: 13px; color: #64748b;">
                            Estimado(a) <strong style="color: #334155;">{{ $recipientName }}</strong>
                            @if($businessName)
                                &bull; {{ $businessName }}
                            @endif
                        </p>
                    @endif
                </td>
            </tr>

            <!-- Rich Body Content -->
            <tr>
                <td class="content-body" style="padding: 24px 32px 32px; font-size: 15px; line-height: 1.65; color: #334155;">
                    {!! $htmlBody !!}
                </td>
            </tr>
        </table>

        <!-- Footer -->
        <table role="presentation" width="100%" style="margin-top: 24px; text-align: center;">
            <tr>
                <td style="padding: 12px 16px; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                    <p style="margin: 0 0 6px;">
                        Has recibido este correo porque formas parte del ecosistema <strong>{{ $appName }}</strong>.
                    </p>
                    <p style="margin: 0;">
                        &copy; {{ date('Y') }} {{ $appName }} &bull; Todos los derechos reservados.
                    </p>
                </td>
            </tr>
        </table>
    </div>
</body>
</html>
