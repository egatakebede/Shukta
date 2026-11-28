<?php

namespace Database\Seeders;

use App\Models\Organization;
use App\Models\Provider;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $organization = Organization::query()->updateOrCreate(
            ['name' => 'EWLA Sidama'],
            [
                'type' => 'legal_aid',
                'description' => 'Legal aid and survivor support services in Sidama.',
                'region' => 'Sidama',
                'status' => 'approved',
            ]
        );

        Provider::query()->updateOrCreate(
            ['organization_id' => $organization->id, 'name' => 'EWLA Sidama Legal Aid Desk'],
            [
                'service_type' => 'legal_aid',
                'region' => 'Sidama',
                'languages' => ['am', 'sid', 'om', 'en'],
                'capacity' => 'available',
                'capacity_updated_at' => now(),
                'is_active' => true,
            ]
        );

        $adminEmail = env('SEED_ADMIN_EMAIL');
        $adminPassword = env('SEED_ADMIN_PASSWORD');

        if ($adminEmail && $adminPassword) {
            User::query()->updateOrCreate(
                ['email' => $adminEmail],
                [
                    'name' => 'Shukta Administrator',
                    'password' => $adminPassword,
                    'role' => 'super_admin',
                    'is_active' => true,
                ]
            );
        }

        $providerEmail = env('SEED_PROVIDER_EMAIL');
        $providerPassword = env('SEED_PROVIDER_PASSWORD');

        if ($providerEmail && $providerPassword) {
            User::query()->updateOrCreate(
                ['email' => $providerEmail],
                [
                    'name' => 'EWLA Sidama Provider',
                    'password' => $providerPassword,
                    'role' => 'provider_staff',
                    'organization_id' => $organization->id,
                    'is_active' => true,
                ]
            );
        }
    }
}
