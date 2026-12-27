<?php

namespace App\Services;

use App\Models\Booking;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class SupportAssistant
{
    private const ANSWERS = [
        'book' => ['افتح الخدمات، اختر عرض الفني واضغط «اختر موعدًا». حدّد اليوم والمنطقة وأرسل الطلب قبل الزيارة بثلاث ساعات على الأقل.', 'Select a service offer, choose a day and area, then submit your request at least three hours before the visit.'],
        'rapid' => ['لزيارة خلال ساعة، افتح «إصلاح سريع» وحدّد الخدمة وموقعك. الزيارة تعتمد على توفّر فني وقبوله للطلب.', 'For a visit within an hour, open Quick repair and select the service and location. A technician needs to be available and accept.'],
        'payment' => ['بعد موافقة الفني، افتح «حجوزاتي» وادفع العربون قبل انتهاء المهلة. ادفع المبلغ المتبقي بعد إتمام الخدمة.', 'After approval, open My bookings and pay the deposit before the deadline. Pay the balance after service.'],
        'refund' => ['افتح تفاصيل الحجز في «حجوزاتي» لمراجعة خيارات الإلغاء والاسترداد. لمراجعة حالتك مع الإدارة اضغط «تواصل مع الإدارة».', 'Check cancellation and refund options in My bookings. For a review, select Contact support.'],
        'status' => ['اكتب رقم الحجز مع علامة #، مثل #123، لأعرض حالته.', 'Enter your booking number, for example #123, to check its status.'],
        'diagnosis' => ['افتح «شخّص المشكلة» وأرفق صورة للعطل أو اكتب وصفًا لتحصل على تشخيص أولي.', 'Open Diagnose the issue and upload a photo or describe the problem for an initial assessment.'],
        'other' => ['بقدر أساعدك بالحجز والدفع والإصلاح السريع. إذا بدك متابعة من الفريق، اضغط «تواصل مع الإدارة».', 'I can help with booking, payments and quick repairs. Select Contact support to have the team review this chat.'],
    ];

    public function answer(int $customer, string $question, string $locale): string
    {
        $lang = $locale === 'ar' ? 0 : 1;
        $text = strtr($question, array_combine(mb_str_split('٠١٢٣٤٥٦٧٨٩'), range(0, 9)));
        if (preg_match('/(?:#|حجز(?:ي)?\s*(?:رقم)?|booking\s*(?:number|no\.?)?|^)\s*([0-9]{1,18})\b/iu', $text, $match)) {
            $booking = Booking::where('customer_id', $customer)->find($match[1]);
            if (! $booking) {
                return ['ما لقيت هالرقم ضمن حجوزاتك. تأكّد منه في «حجوزاتي».', 'No matching booking in your account. Check the number in My bookings.'][$lang];
            }

            $status = match ($booking->participantStatus()) {
                'pending' => ['بانتظار موافقة الفني', 'Waiting for technician approval'],
                'approved', 'awaiting_payment' => ['بانتظار دفع العربون', 'Deposit due'],
                'confirmed', 'paid' => ['تم تأكيد الحجز', 'Booking confirmed'],
                'in_progress' => ['الزيارة قيد التنفيذ', 'Visit in progress'],
                'awaiting_balance' => ['بانتظار دفع المبلغ المتبقي', 'Balance due'],
                'completed' => ['اكتملت الخدمة', 'Service completed'],
                'cancelled' => ['تم إلغاء الحجز', 'Booking cancelled'],
                'expired' => ['انتهت مهلة الحجز', 'Booking expired'],
                'refunded' => ['تم الاسترداد', 'Refunded'],
                'rejected', 'declined' => ['تم رفض الطلب', 'Request declined'],
                default => ['راجع تفاصيل الحجز في «حجوزاتي»', 'Check details in My bookings'],
            };

            return '#'.$booking->id.' · '.$status[$lang];
        }

        return self::ANSWERS[$this->topic($text)][$lang];
    }

    // The model selects a topic only. It cannot change bookings or invent policies.
    private function topic(string $text): string
    {
        $topics = array_keys(self::ANSWERS);
        try {
            $response = Http::connectTimeout(2)->timeout(15)->post(rtrim(config('services.fixmate_ai.url'), '/').'/api/generate', [
                'model' => config('services.fixmate_ai.model'),
                'stream' => false,
                'system' => 'Classify the Arabic or English customer question. book = how to schedule, rapid = urgent repair, payment = deposit or balance, refund = refund or cancellation, status = check an existing booking, diagnosis = diagnose a problem, other = unrelated or human support.',
                'prompt' => preg_replace('/\S+@\S+|[\d٠-٩]+/u', '…', $text),
                'format' => ['type' => 'object', 'properties' => ['topic' => ['type' => 'string', 'enum' => $topics]], 'required' => ['topic']],
                'options' => ['temperature' => 0, 'num_predict' => 32],
            ]);
            $topic = json_decode((string) $response->json('response'), true)['topic'] ?? null;
            if ($response->successful() && in_array($topic, $topics, true)) {
                return $topic;
            }
        } catch (ConnectionException) {
            // Keep common answers available when local inference is offline.
        }

        return match (true) {
            (bool) preg_match('/استرداد|إلغاء|الغاء|refund|cancel/iu', $text) => 'refund',
            (bool) preg_match('/سريع|عاجل|urgent|rapid|quick/iu', $text) => 'rapid',
            (bool) preg_match('/دفع|عربون|deposit|pay/iu', $text) => 'payment',
            (bool) preg_match('/حجزي|حالة|status|my booking/iu', $text) => 'status',
            (bool) preg_match('/حجز|book/iu', $text) => 'book',
            (bool) preg_match('/تشخيص|diagnos/iu', $text) => 'diagnosis',
            default => 'other',
        };
    }
}
