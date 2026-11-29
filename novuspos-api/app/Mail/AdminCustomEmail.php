<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminCustomEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $subjectLine,
        public readonly string $htmlBody,
        public readonly string $recipientName = 'Cliente',
        public readonly string $businessName = '',
    ) {}

    public function envelope(): Envelope
    {
        $fromAddress = config('mail.from.address', 'notificaciones@novuspos.com');
        $fromName = config('mail.from.name', 'NovusPOS');

        return new Envelope(
            from: new Address($fromAddress, $fromName),
            subject: $this->subjectLine,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.admin-custom',
            with: [
                'subjectLine' => $this->subjectLine,
                'htmlBody' => $this->htmlBody,
                'recipientName' => $this->recipientName,
                'businessName' => $this->businessName,
                'appName' => config('app.name', 'NovusPOS'),
            ],
        );
    }
}
