<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $title ?? 'Wellness Journal' }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-gray-50 min-h-screen text-gray-800">
    <div class="max-w-2xl mx-auto p-4">
        <div class="flex justify-between items-center mb-6">
            <div class="text-lg font-semibold">{{ $title ?? 'Wellness Journal' }}</div>
            <a href="https://www.google.com" class="text-xs text-gray-500 underline">
                Quick exit
            </a>
        </div>

        @yield('content')

        <div class="mt-12 text-xs text-gray-400 border-t pt-4">
            In danger? Call the national hotline
            <span class="font-mono">{{ config('shukta.hotline') }}</span>.
        </div>
    </div>
</body>
</html>
