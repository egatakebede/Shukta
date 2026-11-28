<?php

namespace App\Http\Controllers;

use App\Models\Provider;
use Illuminate\Http\JsonResponse;

class ProviderController extends Controller
{
    public function index(): JsonResponse
    {
        $providers = Provider::query()
            ->with('organization:id,name,type,region,status')
            ->where('is_active', true)
            ->whereHas('organization', fn ($query) => $query->where('status', 'approved'))
            ->orderBy('name')
            ->get()
            ->map(fn (Provider $provider) => [
                'id' => $provider->id,
                'name' => $provider->name,
                'service_type' => $provider->service_type,
                'region' => $provider->region,
                'capacity' => $provider->capacity,
                'organization' => $provider->organization ? [
                    'id' => $provider->organization->id,
                    'name' => $provider->organization->name,
                    'type' => $provider->organization->type,
                    'region' => $provider->organization->region,
                ] : null,
            ]);

        return response()->json($providers);
    }
}
