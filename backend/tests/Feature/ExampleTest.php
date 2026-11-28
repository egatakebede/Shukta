<?php

namespace Tests\Feature;

use App\Models\Report;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->withoutMiddleware(PreventRequestForgery::class);
    }

    public function test_the_application_returns_a_successful_response(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
    }

    public function test_report_create_page_is_available(): void
    {
        $this->get(route('reports.create'))
            ->assertOk()
            ->assertSee('Submit report');
    }

    public function test_json_report_api_returns_case_details(): void
    {
        $response = $this->postJson('/api/reports', [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => 'unknown',
            'region' => 'sidama',
            'zone' => 'hawassa',
            'woreda' => '05',
            'description' => 'Test API report',
            'reporter_is_victim' => true,
            'contact_method' => 'platform',
            'safe_time' => 'none',
            'consent' => true,
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['report_id', 'case_code', 'case_secret']);

        $this->assertSame(1, Report::query()->count());
    }

    public function test_report_can_be_submitted_with_consent(): void
    {
        $response = $this->post(route('reports.store'), [
            'language' => 'en',
            'abuse_type' => 'harassment',
            'age_band' => '25_39',
            'description' => 'Test report',
            'reporter_is_victim' => 1,
            'contact_method' => 'none',
            'safe_time' => 'none',
            'consent' => 1,
        ]);

        $response->assertRedirect(route('reports.confirmation'));

        $report = Report::query()->first();
        $this->assertNotNull($report);
        $this->assertNotNull($report->consent_given_at);
        $this->assertSame('submitted', $report->status);
    }
}
