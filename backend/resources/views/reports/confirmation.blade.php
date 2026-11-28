@extends('layouts.app')

@section('content')
<div class="space-y-5 rounded border border-green-300 bg-green-50 p-5">
    <h1 class="text-xl font-semibold">Report submitted</h1>
    <p>Keep these details private. They can be used to retrieve or update the report.</p>

    <dl class="grid gap-3 text-sm">
        <div>
            <dt class="font-medium">Case code</dt>
            <dd class="mt-1 rounded border bg-white p-2 font-mono">{{ $caseCode }}</dd>
        </div>
        <div>
            <dt class="font-medium">Case secret</dt>
            <dd class="mt-1 break-all rounded border bg-white p-2 font-mono">{{ $caseSecret }}</dd>
        </div>
    </dl>

    <a href="{{ route('reports.create') }}" class="inline-block rounded bg-gray-900 px-4 py-2 text-white">
        Submit another report
    </a>
</div>
@endsection