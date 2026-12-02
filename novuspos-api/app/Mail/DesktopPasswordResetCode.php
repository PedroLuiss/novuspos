<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class DesktopPasswordResetCode extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $code,
        public readonly int $expiresInMinutes,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Código de recuperación de NovusPOS');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.desktop-password-reset-code',
            text: 'emails.desktop-password-reset-code-text',
            with: [
                'title' => 'Código de recuperación',
                'preheader' => 'Usa este código para cambiar la contraseña local de NovusPOS.',
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
