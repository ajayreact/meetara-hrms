<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CompanyFixture;
use Tests\Support\I983StudentSignature;
use Tests\TestCase;

class I983EvaluationStudentTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_student_cannot_write_the_final_evaluation(): void
    {
        $company = CompanyFixture::make('Veltrix Digital Solutions', 'i983-eval-student');
        $this->actingAs($company->hr)->post('/i983', [
            'candidate_name' => 'Mina Patel',
            'candidate_email' => 'mina.sign@example.test',
        ])->assertRedirect();
        $link = (string) session('i983_link');
        $caseId = (int) DB::table('i983_cases')->where('tenant_id', $company->id)->value('id');
        $this->post($link, [
            'surname' => 'Patel',
            'given_name' => 'Mina',
            'middle_name' => '',
            'email' => 'mina.sign@example.test',
            'school_recommending' => 'Example State University',
            'school_degree' => 'Example State University',
            'sevis_school_code' => 'DET214F00001000',
            'dso_name' => 'Avery Cole',
            'dso_email' => 'dso@ex.edu',
            'dso_phone' => '+1 (248) 555-0199',
            'sevis_id' => 'N0000000001',
            'opt_start' => '2026-01-15',
            'opt_end' => '2028-01-14',
            'major_cip' => 'Computer Science 11.0701',
            'degree_level' => 'Master',
            'degree_awarded_on' => '2026-05-01',
            'prior_degree' => 'no',
            'ead' => 'IOE0000000001',
            'home_street' => '12 Oak Street',
            'home_city' => 'Austin',
            'home_state' => 'TX',
            'home_zip' => '78701',
            'student_role' => 'Data analyst trainee',
            'goals' => 'Practice one reviewed workflow.',
            'submit' => 1,
            ...I983StudentSignature::fields(),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $this->get($link)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('form.evaluation.available', false)
        );
        $this->post($link.'/evaluation', [
            'narrative' => 'I completed the assigned software projects and documented the results myself.',
            'signature' => I983StudentSignature::fields()['signature'],
        ])->assertNotFound();
        $this->assertSame(0, DB::table('i983_evaluations')->where('case_id', $caseId)->count());
        $this->get($link.'/evaluation')->assertNotFound();
    }
}
