<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\Support\CompanyFixture;
use Tests\Support\I983StudentSignature;
use Tests\TestCase;

class I983EvaluationSignatureTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_student_cannot_replace_the_evaluation_and_generation_stores_copied_signatures(): void
    {
        [$company, $caseId, $link] = $this->finalizedCase('i983-eval-race', 'mina.race@example.test');
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation', [
            'date_from' => '2026-06-01',
            'date_to' => '2028-01-14',
            'relieving_date' => '2028-01-14',
            'narrative' => 'Completed the assigned software projects.',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation/document')->assertRedirect()->assertSessionHasNoErrors();

        $saved = DB::table('i983_evaluations')->where('case_id', $caseId)->first();
        $studentHash = hash('sha256', (string) Storage::disk('local')->get((string) $saved->student_signature_path));
        $employerHash = hash('sha256', (string) Storage::disk('local')->get((string) $saved->employer_signature_path));
        $this->post($link.'/evaluation', [
            'narrative' => 'A second request tried to replace the narrative.',
            'signature' => I983StudentSignature::fields()['signature'],
        ])->assertNotFound();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation/signature')->assertSessionHasErrors('signature');

        $again = DB::table('i983_evaluations')->where('case_id', $caseId)->first();
        $this->assertSame($saved->student_signature_path, $again->student_signature_path);
        $this->assertSame($saved->employer_signature_path, $again->employer_signature_path);
        $this->assertSame('Completed the assigned software projects.', $again->narrative);
        $this->assertSame('Patel, Mina', $again->student_printed_name);
        $this->assertSame($studentHash, hash('sha256', (string) Storage::disk('local')->get((string) $again->student_signature_path)));
        $this->assertSame($employerHash, hash('sha256', (string) Storage::disk('local')->get((string) $again->employer_signature_path)));
        $this->assertSame(1, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'evaluation_final')->count());
    }

    /**
     * @return array{0: CompanyFixture, 1: int, 2: string}
     */
    private function finalizedCase(string $slug, string $email): array
    {
        $company = CompanyFixture::make('Veltrix Digital Solutions', $slug);
        $this->actingAs($company->hr)->post('/i983', [
            'candidate_name' => 'Mina Patel',
            'candidate_email' => $email,
        ])->assertRedirect();
        $link = (string) session('i983_link');
        $caseId = (int) DB::table('i983_cases')->where('tenant_id', $company->id)->value('id');
        $this->post($link, [
            'surname' => 'Patel',
            'given_name' => 'Mina',
            'middle_name' => '',
            'email' => $email,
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
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/employer', [
            'legal_name' => 'Veltrix Digital Solutions Inc',
            'street' => '1 Main Street',
            'suite' => '200',
            'website' => 'https://veltrix.test',
            'city' => 'Farmington',
            'state' => 'MI',
            'zip' => '48335',
            'ein' => '98-7654321',
            'employee_count' => 12,
            'naics' => '541511',
            'opt_hours' => 20,
            'salary' => '72000',
            'salary_frequency' => 'year',
            'other_compensation' => 'None',
            'start_date' => '2026-01-15',
            'offer_release_date' => now()->toDateString(),
        ])->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/training', [
            'student_name' => 'Patel, Mina',
            'employer_name' => 'Veltrix Digital Solutions Inc',
            'site_name' => 'Veltrix Remote',
            'site_address' => '500 Training Plaza, Austin, TX 78701',
            'work_arrangement' => 'remote',
            'official_name' => 'Priya Shah',
            'official_title' => 'HR Manager',
            'official_email' => 'priya@veltrix.test',
            'official_phone' => '248-555-0100',
            'student_role' => 'Data analyst trainee',
            'goals' => 'Practice one reviewed workflow.',
            'oversight' => 'Weekly check-in with the hiring manager.',
            'measures' => 'Reviewed project notes each month.',
            'remarks' => 'Sample remarks for the training plan.',
        ])->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/signature', [
            'signatory_name' => 'Jordan Hale',
            'signatory_title' => 'Director',
            'signature' => UploadedFile::fake()->image('signature.jpg', 240, 60),
        ])->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/documents/working')->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/final', ['confirm' => '1'])->assertRedirect();

        return [$company, $caseId, $link];
    }
}
