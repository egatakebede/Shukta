@extends('layouts.app')

@section('content')
<form method="POST" action="{{ route('reports.store') }}" class="space-y-5">
    @csrf

    <p class="text-sm text-gray-600">Fields marked <span class="font-semibold">Required</span> must be completed. All other details are optional.</p>

    @if ($errors->any())
    <div role="alert" class="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        <p class="font-semibold">Please review the highlighted information:</p>
        <ul class="list-disc pl-5">
            @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
            @endforeach
        </ul>
    </div>
    @endif

    <label class="block">
        <span class="block text-sm font-medium">Language <span class="text-red-700">(Required)</span></span>
        <select name="language" class="mt-1 w-full rounded border p-2" required aria-invalid="@error('language') true @else false @enderror">
            @foreach (['am' => 'Amharic', 'om' => 'Oromiffa', 'sid' => 'Sidamo', 'en' => 'English'] as $value => $label)
            <option value="{{ $value }}" @selected(old('language', 'am' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
        @error('language')<p class="mt-1 text-sm text-red-700">{{ $message }}</p>@enderror
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Type of harm <span class="text-red-700">(Required)</span></span>
        <select name="abuse_type" class="mt-1 w-full rounded border p-2" required aria-invalid="@error('abuse_type') true @else false @enderror">
            @foreach (['physical' => 'Physical violence', 'online' => 'Online abuse', 'harassment' => 'Harassment', 'property' => 'Property harm', 'other' => 'Other'] as $value => $label)
            <option value="{{ $value }}" @selected(old('abuse_type')===$value)>{{ $label }}</option>
            @endforeach
        </select>
        @error('abuse_type')<p class="mt-1 text-sm text-red-700">{{ $message }}</p>@enderror
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Age band <span class="font-normal text-gray-600">(Optional)</span></span>
        <select name="age_band" class="mt-1 w-full rounded border p-2">
            @foreach (['under_18' => 'Under 18', '18_24' => '18-24', '25_39' => '25-39', '40_plus' => '40+', 'unknown' => 'Prefer not to say'] as $value => $label)
            <option value="{{ $value }}" @selected(old('age_band', 'unknown' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
    </label>

    <div class="grid gap-4 sm:grid-cols-3">
        <label class="block">
            <span class="block text-sm font-medium">Region <span class="font-normal text-gray-600">(Optional)</span></span>
            <input name="region" maxlength="100" value="{{ old('region') }}" class="mt-1 w-full rounded border p-2">
        </label>
        <label class="block">
            <span class="block text-sm font-medium">Zone <span class="font-normal text-gray-600">(Optional)</span></span>
            <input name="zone" maxlength="100" value="{{ old('zone') }}" class="mt-1 w-full rounded border p-2">
        </label>
        <label class="block">
            <span class="block text-sm font-medium">Woreda <span class="font-normal text-gray-600">(Optional)</span></span>
            <input name="woreda" maxlength="100" value="{{ old('woreda') }}" class="mt-1 w-full rounded border p-2">
        </label>
    </div>

    <label class="block">
        <span class="block text-sm font-medium">Description <span class="font-normal text-gray-600">(Optional)</span></span>
        <textarea name="description" maxlength="5000" rows="5" class="mt-1 w-full rounded border p-2">{{ old('description') }}</textarea>
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Contact method <span class="text-red-700">(Required)</span></span>
        <select id="contact-method" name="contact_method" class="mt-1 w-full rounded border p-2" required>
            @foreach (['none' => 'None', 'call' => 'Phone call', 'sms' => 'SMS', 'platform' => 'This platform'] as $value => $label)
            <option value="{{ $value }}" @selected(old('contact_method', 'none' )===$value)>{{ $label }}</option>
            @endforeach
        </select>
        @error('contact_method')<p class="mt-1 text-sm text-red-700">{{ $message }}</p>@enderror
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Phone number <span id="phone-requirement" class="font-normal text-gray-600">(Optional unless call or SMS is selected)</span></span>
        <input id="contact-phone" name="contact_phone" type="tel" maxlength="30" autocomplete="tel" value="{{ old('contact_phone') }}" class="mt-1 w-full rounded border p-2" aria-invalid="@error('contact_phone') true @else false @enderror">
        @error('contact_phone')<p class="mt-1 text-sm text-red-700">{{ $message }}</p>@enderror
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Safe time to contact <span id="safe-time-requirement" class="font-normal text-gray-600">(Optional unless call or SMS is selected)</span></span>
        <select id="safe-time" name="safe_time" class="mt-1 w-full rounded border p-2">
            <option value="">Choose a safe time (optional)</option>
            @foreach (['morning' => 'Morning', 'afternoon' => 'Afternoon', 'evening' => 'Evening', 'any' => 'Any time'] as $value => $label)
            <option value="{{ $value }}" @selected(old('safe_time')===$value)>{{ $label }}</option>
            @endforeach
        </select>
        @error('safe_time')<p class="mt-1 text-sm text-red-700">{{ $message }}</p>@enderror
    </label>

    <label class="block">
        <span class="block text-sm font-medium">Reporter name <span class="font-normal text-gray-600">(Optional)</span></span>
        <input name="reporter_name" maxlength="200" value="{{ old('reporter_name') }}" class="mt-1 w-full rounded border p-2">
    </label>

    <fieldset class="space-y-2">
        <legend class="text-sm font-medium">Are you reporting your own experience? <span class="text-red-700">(Required)</span></legend>
        <label class="flex items-center gap-2">
            <input type="radio" name="reporter_is_victim" value="1" @checked(old('reporter_is_victim')==='1') required>
            <span class="text-sm">Yes, this is my experience</span>
        </label>
        <label class="flex items-center gap-2">
            <input type="radio" name="reporter_is_victim" value="0" @checked(old('reporter_is_victim')==='0') required>
            <span class="text-sm">No, I am reporting for someone else</span>
        </label>
        @error('reporter_is_victim')<p class="text-sm text-red-700">{{ $message }}</p>@enderror
    </fieldset>

    <label class="flex items-start gap-2">
        <input type="checkbox" name="consent" value="1" @checked(old('consent')) required>
        <span class="text-sm">I consent to processing this report for support and follow-up. <span class="text-red-700">(Required)</span></span>
    </label>
    @error('consent')<p class="-mt-4 text-sm text-red-700">{{ $message }}</p>@enderror

    <button type="submit" class="w-full rounded bg-gray-900 px-4 py-3 text-white">Submit report</button>
</form>

<script>
    const contactMethod = document.getElementById('contact-method')
    const contactPhone = document.getElementById('contact-phone')
    const safeTime = document.getElementById('safe-time')
    const phoneRequirement = document.getElementById('phone-requirement')
    const safeTimeRequirement = document.getElementById('safe-time-requirement')

    function updateContactRequirements() {
        const required = ['call', 'sms'].includes(contactMethod.value)
        contactPhone.required = required
        safeTime.required = required
        phoneRequirement.textContent = required ? '(Required)' : '(Optional)'
        safeTimeRequirement.textContent = required ? '(Required)' : '(Optional)'
    }

    contactMethod.addEventListener('change', updateContactRequirements)
    updateContactRequirements()
</script>
@endsection