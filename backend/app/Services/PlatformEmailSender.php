<?php

namespace App\Services;

use App\Models\PlatformSetting;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class PlatformEmailSender
{
    public function send(string $email, string $subject, string $text): bool
    {
        $defaultTransport = config('services.resend.key')
            ? 'resend'
            : (config('mail.default') === 'smtp' ? 'smtp' : 'resend');
        $transport = PlatformSetting::valueFor('mail_transport', $defaultTransport);
        $fromEmail = PlatformSetting::valueFor('mail_from_email', config('resend.from_email'));

        if ($transport === 'resend') {
            return $this->sendWithResend(
                $email,
                $subject,
                $text,
                PlatformSetting::valueFor('resend_api_key', config('services.resend.key')),
                $fromEmail,
            );
        }

        if ($transport === 'smtp') {
            return $this->sendWithSmtp($email, $subject, $text, $fromEmail);
        }

        Log::error('Email delivery is configured with an unsupported transport.', [
            'transport' => $transport,
        ]);

        return false;
    }

    private function sendWithResend(
        string $email,
        string $subject,
        string $text,
        ?string $apiKey,
        ?string $fromEmail,
    ): bool {
        if (! $apiKey || ! $fromEmail) {
            Log::error('Resend email delivery is not fully configured.');

            return false;
        }

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout(10)
                ->post('https://api.resend.com/emails', [
                    'from' => $fromEmail,
                    'to' => [$email],
                    'subject' => $subject,
                    'text' => $text,
                ]);
        } catch (ConnectionException $exception) {
            Log::error('Could not connect to Resend.', [
                'email' => $email,
                'exception_class' => $exception::class,
            ]);

            return false;
        }

        if (! $response->successful()) {
            Log::error('Resend rejected an email.', [
                'email' => $email,
                'status' => $response->status(),
            ]);

            return false;
        }

        return true;
    }

    private function sendWithSmtp(string $email, string $subject, string $text, ?string $fromEmail): bool
    {
        $smtpHost = PlatformSetting::valueFor(
            'smtp_host',
            config('mail.default') === 'smtp' ? config('mail.mailers.smtp.host') : null,
        );
        if (! $smtpHost || ! $fromEmail) {
            Log::error('SMTP email delivery is not fully configured.');

            return false;
        }

        $mailer = Mail::build([
            'transport' => 'smtp',
            'scheme' => PlatformSetting::valueFor('smtp_scheme', config('mail.mailers.smtp.scheme')),
            'host' => $smtpHost,
            'port' => (int) PlatformSetting::valueFor(
                'smtp_port',
                config('mail.default') === 'smtp' ? config('mail.mailers.smtp.port') : 587,
            ),
            'username' => PlatformSetting::valueFor(
                'smtp_username',
                config('mail.default') === 'smtp' ? config('mail.mailers.smtp.username') : null,
            ),
            'password' => PlatformSetting::valueFor(
                'smtp_password',
                config('mail.default') === 'smtp' ? config('mail.mailers.smtp.password') : null,
            ),
            'timeout' => 10,
            'local_domain' => parse_url((string) config('app.url'), PHP_URL_HOST),
        ]);

        try {
            $mailer->raw($text, function ($message) use ($email, $subject, $fromEmail): void {
                $message->from($fromEmail, config('mail.from.name'));
                $message->to($email)->subject($subject);
            });
        } catch (TransportExceptionInterface $exception) {
            Log::error('SMTP rejected an email.', [
                'email' => $email,
                'exception_class' => $exception::class,
            ]);

            return false;
        }

        return true;
    }
}
