<?php

namespace App\Http\Controllers;

use App\Models\UssdSession;
use App\Services\Reports\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class BotController extends Controller
{
    private const LANGUAGE_OPTIONS = [
        '1' => 'am', '2' => 'om', '3' => 'sid', '4' => 'en',
    ];

    private const ABUSE_OPTIONS = [
        '1' => 'physical', '2' => 'online', '3' => 'harassment', '4' => 'property', '5' => 'other',
    ];

    private const CONTACT_OPTIONS = [
        '1' => 'platform', '2' => 'call', '3' => 'sms', '4' => 'none',
    ];

    public function __construct(private ReportService $reports) {}

    public function telegram(Request $request): JsonResponse
    {
        $update = $request->json()->all();
        $message = $update['message'] ?? null;
        $callback = $update['callback_query'] ?? null;

        if ($callback) {
            $chatId = (string) ($callback['message']['chat']['id'] ?? '');
            $text = (string) ($callback['data'] ?? '');
        } else {
            $chatId = (string) ($message['chat']['id'] ?? '');
            $text = trim((string) ($message['text'] ?? ''));
        }

        if (! $chatId) {
            return response()->json(['ok' => true]);
        }

        if ($callback) {
            $this->answerTelegramCallback((string) ($callback['id'] ?? ''));
        }

        if ($text === '/start') {
            $this->resetSession('telegram:' . $chatId, 'telegram:' . $chatId);
            $this->sendTelegramMenu('telegram:' . $chatId, $this->telegramLanguageMenu());
            return response()->json(['ok' => true]);
        }

        $session = $this->session('telegram:' . $chatId, 'telegram:' . $chatId);

        if (str_starts_with($text, 'lang_')) {
            $language = substr($text, 5);
            if (in_array($language, ['am', 'om', 'sid', 'en'], true)) {
                $state = $session->state ?? [];
                $state['language'] = $language;
                $this->advance($session, 2, $state);
                $this->sendTelegram($chatId, $this->text($language, 'abuse'));
                return response()->json(['ok' => true]);
            }
        }

        $this->processStep($session, $text, fn (string $message) => $this->sendTelegram($chatId, $message));

        return response()->json(['ok' => true]);
    }

    public function ussd(Request $request): JsonResponse
    {
        $sessionId = (string) ($request->input('sessionId') ?? $request->input('SessionId') ?? $request->input('session_id') ?? '');
        $phone = (string) ($request->input('phoneNumber') ?? $request->input('PhoneNumber') ?? $request->input('phone_number') ?? 'unknown');
        $text = trim((string) $request->input('text', ''));

        if (! $sessionId) {
            return response()->json(['response' => 'END Invalid or missing USSD session.', 'status' => 'error']);
        }

        $session = $this->session('ussd:' . $sessionId, 'ussd:' . $phone);
        $choice = $text !== '' ? (string) collect(explode('*', $text))->last() : '';

        $result = $this->processStep($session, $choice, null);

        return response()->json([
            'response' => $result['ended'] ? 'END ' . $result['message'] : 'CON ' . $result['message'],
            'status' => $result['ended'] ? 'completed' : 'active',
        ]);
    }

    private function session(string $sessionId, string $phoneIdentity): UssdSession
    {
        $session = UssdSession::query()->firstOrNew(['session_id' => $sessionId]);

        if (! $session->exists) {
            $session->fill([
                'session_id' => $sessionId,
                'phone_hash' => hash('sha256', $phoneIdentity),
                'current_step' => 1,
                'state' => ['language' => null],
                'status' => 'active',
                'started_at' => now(),
                'last_activity_at' => now(),
                'expires_at' => now()->addMinutes(15),
            ]);
            $session->save();
        }

        $session->update(['last_activity_at' => now(), 'expires_at' => now()->addMinutes(15)]);
        return $session;
    }

    private function resetSession(string $sessionId, string $phoneIdentity): UssdSession
    {
        UssdSession::query()->updateOrCreate(
            ['session_id' => $sessionId],
            [
                'phone_hash' => hash('sha256', $phoneIdentity),
                'current_step' => 1,
                'state' => ['language' => null],
                'status' => 'active',
                'report_id' => null,
                'started_at' => now(),
                'last_activity_at' => now(),
                'expires_at' => now()->addMinutes(15),
            ],
        );

        return UssdSession::query()->where('session_id', $sessionId)->firstOrFail();
    }

    private function advance(UssdSession $session, int $step, array $state): void
    {
        $session->update(['current_step' => $step, 'state' => $state, 'status' => 'active']);
    }

    private function processStep(UssdSession $session, string $choice, ?callable $send): array
    {
        $state = $session->state ?? [];
        $language = $state['language'] ?? 'en';

        if ($session->status !== 'active') {
            $session = $this->resetSession($session->session_id, $session->session_id);
            $state = $session->state ?? [];
        }

        switch ($session->current_step) {
            case 1:
                $selected = self::LANGUAGE_OPTIONS[$choice] ?? null;
                if ($choice === '' && str_contains($session->session_id, 'telegram:')) {
                    $this->sendTelegramMenu($session->session_id, $this->telegramLanguageMenu());
                    return ['ended' => false, 'message' => $this->text('en', 'language')];
                }
                if (! $selected) {
                    $message = $this->text($language, 'language');
                    if ($send) { $send($message); }
                    return ['ended' => false, 'message' => $message];
                }
                $state['language'] = $selected;
                $this->advance($session, 2, $state);
                $message = $this->text($selected, 'abuse');
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 2:
                $selected = self::ABUSE_OPTIONS[$choice] ?? null;
                if (! $selected) {
                    $message = $this->text($language, 'abuse');
                    if ($send) { $send($message); }
                    return ['ended' => false, 'message' => $message];
                }
                $state['abuse_type'] = $selected;
                $this->advance($session, 3, $state);
                $message = $this->text($language, 'location');
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 3:
                if ($choice !== '0') {
                    $state['location'] = trim($choice);
                }
                $this->advance($session, 4, $state);
                $message = $this->text($language, 'description');
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 4:
                if ($choice !== '0') {
                    $state['description'] = trim($choice);
                }
                $this->advance($session, 5, $state);
                $message = $this->text($language, 'contact');
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 5:
                $selected = self::CONTACT_OPTIONS[$choice] ?? null;
                if (! $selected) {
                    $message = $this->text($language, 'contact');
                    if ($send) { $send($message); }
                    return ['ended' => false, 'message' => $message];
                }
                $state['contact_method'] = $selected;
                if (in_array($selected, ['call', 'sms'], true)) {
                    $this->advance($session, 6, $state);
                    $message = $this->text($language, 'phone');
                } else {
                    $state['safe_time'] = 'none';
                    $this->advance($session, 8, $state);
                    $message = $this->submitSession($session, $state, $language);
                    if ($send) { $send($message); }
                    return ['ended' => true, 'message' => $message];
                }
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 6:
                if (trim($choice) === '') {
                    $message = $this->text($language, 'phone');
                    if ($send) { $send($message); }
                    return ['ended' => false, 'message' => $message];
                }
                $state['contact_phone'] = trim($choice);
                $this->advance($session, 7, $state);
                $message = $this->text($language, 'safe_time');
                if ($send) { $send($message); }
                return ['ended' => false, 'message' => $message];

            case 7:
                $safeTimes = ['1' => 'morning', '2' => 'afternoon', '3' => 'evening', '4' => 'any'];
                $safeTime = $safeTimes[$choice] ?? null;
                if (! $safeTime) {
                    $message = $this->text($language, 'safe_time');
                    if ($send) { $send($message); }
                    return ['ended' => false, 'message' => $message];
                }
                $state['safe_time'] = $safeTime;
                $this->advance($session, 8, $state);
                $message = $this->submitSession($session, $state, $language);
                if ($send) { $send($message); }
                return ['ended' => true, 'message' => $message];

            default:
                $message = $this->submitSession($session, $state, $language);
                if ($send) { $send($message); }
                return ['ended' => true, 'message' => $message];
        }
    }

    private function submitSession(UssdSession $session, array $state, string $language): string
    {
        $channel = str_starts_with($session->session_id, 'ussd:') ? 'ussd' : 'telegram';

        $out = $this->reports->create($channel, [
            'language' => $state['language'] ?? 'en',
            'abuse_type' => $state['abuse_type'] ?? 'other',
            'region' => $state['location'] ?? null,
            'description' => $state['description'] ?? null,
            'reporter_is_victim' => true,
            'contact_method' => $state['contact_method'] ?? 'platform',
            'contact_phone' => $state['contact_phone'] ?? null,
            'safe_time' => $state['safe_time'] ?? 'none',
            'consent_given_at' => now(),
        ]);

        $session->update([
            'status' => 'completed',
            'report_id' => $out['report']->id,
            'state' => $state,
        ]);

        return $this->text($language, 'submitted', [
            'code' => $out['case_code'],
        ]);
    }

    private function telegramLanguageMenu(string $chatId = ''): array
    {
        return [
            'text' => 'Choose your language / ቋንቋ ይምረጡ / Afaan Oromo filadhu',
            'reply_markup' => [
                'inline_keyboard' => [[
                    ['text' => 'English', 'callback_data' => 'lang_en'],
                    ['text' => 'አማርኛ', 'callback_data' => 'lang_am'],
                    ['text' => 'Afaan Oromo', 'callback_data' => 'lang_om'],
                ]],
            ],
        ];
    }

    private function sendTelegramMenu(string $telegramSessionId, array $payload): void
    {
        $chatId = substr($telegramSessionId, strlen('telegram:'));
        $this->telegramRequest('sendMessage', array_merge(['chat_id' => $chatId], $payload));
    }

    private function sendTelegram(string $chatId, string $message): void
    {
        $this->telegramRequest('sendMessage', ['chat_id' => $chatId, 'text' => $message]);
    }

    private function answerTelegramCallback(string $callbackId): void
    {
        if ($callbackId) {
            $this->telegramRequest('answerCallbackQuery', ['callback_query_id' => $callbackId]);
        }
    }

    private function telegramRequest(string $method, array $payload): void
    {
        $token = config('services.telegram.bot_token');
        if (! $token) {
            return;
        }

        Http::timeout(5)->post("https://api.telegram.org/bot{$token}/{$method}", $payload);
    }

    private function text(string $language, string $key, array $data = []): string
    {
        $translations = [
            'en' => [
                'language' => "Choose a language:\n1. Amharic\n2. Afaan Oromo\n3. Sidamo\n4. English",
                'abuse' => "What happened?\n1. Physical violence\n2. Online abuse\n3. Harassment\n4. Property / inheritance\n5. Other",
                'location' => "Location (optional). Enter a location, or send 0 to skip.",
                'description' => "Describe what happened (optional). Send 0 to skip.",
                'contact' => "How should we contact you?\n1. App only (anonymous)\n2. Phone call\n3. SMS\n4. No contact",
                'phone' => 'Enter your phone number.',
                'safe_time' => "Safe time to contact:\n1. Morning\n2. Afternoon\n3. Evening\n4. Any time",
                'submitted' => 'Your report was submitted. Keep this case code private: {code}',
            ],
            'am' => [
                'language' => "ቋንቋ ይምረጡ:\n1. አማርኛ\n2. ኦሮምኛ\n3. ሲዳምኛ\n4. እንግሊዝኛ",
                'abuse' => "ምን ተከስቷል?\n1. አካላዊ ጥቃት\n2. የመስመር ላይ ብድብድ\n3. ማስፈራሪያ\n4. ንብረት / ውርስ\n5. ሌላ",
                'location' => 'ቦታ (አማራጭ)። ቦታውን ያስገቡ፣ ወይም ለመዝለል 0 ይላኩ።',
                'description' => 'ምን እንደተከሰተ ይግለጹ (አማራጭ)። ለመዝለል 0 ይላኩ።',
                'contact' => "እንዴት እንገናኝ?\n1. በመተግበሪያ ብቻ (ስም-አልባ)\n2. የስልክ ጥሪ\n3. ኤስኤምኤስ\n4. አትገናኙኝ",
                'phone' => 'የስልክ ቁጥርዎን ያስገቡ።',
                'safe_time' => "ለማግኘት የሚመች ጊዜ:\n1. ጠዋት\n2. ከሰዓት በኋላ\n3. ምሽት\n4. በማንኛውም ጊዜ",
                'submitted' => 'ሪፖርትዎ ገብቷል። ይህን የጉዳይ ኮድ ለግል ያስቀምጡ: {code}',
            ],
            'om' => [
                'language' => "Afaan filadhu:\n1. Amhaaraa\n2. Oromoo\n3. Sidaamaa\n4. Ingiliffaa",
                'abuse' => "Maali si mudate?\n1. Jeermii qaamaa\n2. Miidhaa intarneetii\n3. Miidhaa / dhoksa\n4. Qabeenya / dhannee\n5. Kan biraa",
                'location' => 'Bakka (dirqama miti). Bakka barreessi, yookiin 0 dhiisi.',
                'description' => 'Waan mudate ibsi (dirqama miti). 0 yoo dhisuu barbaadde.',
                'contact' => "Akkaamiin si qunnamna?\n1. Appii qofaa (maqaa malee)\n2. Bilbila\n3. SMS\n4. Hin quunnamin",
                'phone' => 'Lakkoofsa bilbilaa kee galchi.',
                'safe_time' => "Yeroo siif mijatu:\n1. Ganama\n2. Walgahii booda\n3. Galgala\n4. Yeroo kamiyyuu",
                'submitted' => 'Gabaasni kee ergameera. Koodii dhimmaa kana eegaa deemi: {code}',
            ],
            'sid' => [
                'language' => "Afaan filadhoni:\n1. Amhaaric\n2. Oromo\n3. Sidamo\n4. English",
                'abuse' => "Ma huujje?\n1. Giidhe noosse\n2. Intarneeti mine\n3. Haamiti\n4. Buushshi / dhaala\n5. Wole",
                'location' => 'Bakkichaan (dirqama mito). Bakki kote, yookiin 0 itti dhiisi.',
                'description' => 'Huujje taate ibsi (dirqama mito). 0 itti dhiisi.',
                'contact' => "Hawa qunnamina?\n1. Appi giddam (maqaa motto)\n2. Bilbil\n3. SMS\n4. Hin quunnamin",
                'phone' => 'Lakkoofsa bilbilaa keesi galchi.',
                'safe_time' => "Hawa qunnamana yero:\n1. Ganna\n2. Oobite\n3. Galgala\n4. Yero ulli",
                'submitted' => 'Gabaasi keesi ergame. Koodii diimaa egge: {code}',
            ],
        ];

        $message = $translations[$language][$key] ?? $translations['en'][$key] ?? '';
        foreach ($data as $key => $value) {
            $message = str_replace('{' . $key . '}', (string) $value, $message);
        }
        return $message;
    }
}
