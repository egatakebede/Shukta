@extends('layouts.app')

@section('content')
<form method="POST" action="{{ route('reports.store') }}" class="space-y-5">
    @csrf

    @if ($errors->any())
    <div class="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        <ul class="list-disc pl-5">
            @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
            @endforeach
        </ul>
    </div>
    @endif

    <label class="block">
        <span class="block text-sm font-medium">Language</span>
        <select name="language" class="mt-1 w-full rounded border p-2" required>
            @foreach (['am' => 'Amharic', 'om' => 'Oromiffa', 'sid' => 'Sidamo', 'en' => 'English'] as $value => $label)
            <option value="{{ $value }}" @selected(old('language', 'am' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Type of harm</span>
        <select name="abuse_type" class="mt-1 w-full rounded border p-2" required>
            @foreach (['physical' => 'Physical violence', 'online' => 'Online abuse', 'harassment' => 'Harassment', 'property' => 'Property harm', 'other' => 'Other'] as $value => $label)
            <option value="{{ $value }}" @selected(old('abuse_type')===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Age band</span>
        <select name="age_band" class="mt-1 w-full rounded border p-2">
            @foreach (['under_18' => 'Under 18', '18_24' => '18-24', '25_39' => '25-39', '40_plus' => '40+', 'unknown' => 'Prefer not to say'] as $value => $label)
            <option value="{{ $value }}" @selected(old('age_band', 'unknown' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Description</span>
        <textarea name="description" maxlength="5000" rows="5" class="mt-1 w-full rounded border p-2">{{ old('description') }}</textarea>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Contact method</span>
        <select name="contact_method" class="mt-1 w-full rounded border p-2" required>
            @foreach (['none' => 'None', 'call' => 'Phone call', 'sms' => 'SMS', 'platform' => 'This platform'] as $value => $label)
            <option value="{{ $value }}" @selected(old('contact_method', 'none' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Phone number</span>
        <input name="contact_phone" type="tel" maxlength="30" value="{{ old('contact_phone') }}" class="mt-1 w-full rounded border p-2">
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Safe time to contact</span>
        <select name="safe_time" class="mt-1 w-full rounded border p-2" required>
            @foreach (['none' => 'No contact', 'morning' => 'Morning', 'afternoon' => 'Afternoon', 'evening' => 'Evening', 'any' => 'Any time'] as $value => $label)
            <option value="{{ $value }}" @selected(old('safe_time', 'none' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Reporter name</span>
        <input name="reporter_name" maxlength="200" value="{{ old('reporter_name') }}" class="mt-1 w-full rounded border p-2">
    </label>

    <label class="flex items-start gap-2">
        <input type="hidden" name="reporter_is_victim" value="0">
        <input type="checkbox" name="reporter_is_victim" value="1" @checked(old('reporter_is_victim', '1' )=='1' )>
        <span class="text-sm">I am reporting my own experience</span>
    </label>

    <label class="flex items-start gap-2">
        <input type="checkbox" name="consent" value="1" @checked(old('consent')) required>
        <span class="text-sm">I consent to processing this report for support and follow-up.</span>
    </label>

    <button type="submit" class="w-full rounded bg-gray-900 px-4 py-3 text-white">Submit report</button>
</form>
@endsection