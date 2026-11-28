<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'language'       => ['required', 'in:am,om,sid,en'],
            'abuse_type'     => ['required', 'in:physical,online,harassment,property,other'],
            'age_band'       => ['nullable', 'in:under_18,18_24,25_39,40_plus,unknown'],
            'region'         => ['nullable', 'string', 'max:100'],
            'zone'           => ['nullable', 'string', 'max:100'],
            'woreda'         => ['nullable', 'string', 'max:100'],
            'description'    => ['nullable', 'string', 'max:5000'],
            'reporter_name'  => ['nullable', 'string', 'max:200'],
            'reporter_is_victim' => ['required', 'boolean'],
            'contact_method' => ['required', 'in:call,sms,platform,none'],
            'contact_phone'  => ['nullable', 'string', 'max:30', 'required_if:contact_method,call,sms'],
            'safe_time'      => ['required', 'in:morning,afternoon,evening,any,none'],
            'consent'        => ['accepted'],
        ];
    }
}
