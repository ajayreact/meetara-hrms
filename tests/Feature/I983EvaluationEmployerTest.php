<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\Support\CompanyFixture;
use Tests\Support\I983StudentSignature;
use Tests\TestCase;

class I983EvaluationEmployerTest extends TestCase
{
    use RefreshDatabase;

    public function test_generating_the_evaluation_copies_the_stored_signatures(): void
    {
        [$company, $caseId] = $this->finalizedCase('i983-eval-employer', 'mina.employer@example.test');
        $source = storage_path('framework/testing/signatory-copy-'.bin2hex(random_bytes(4)).'.png');
        $image = imagecreatetruecolor(680, 48);
        $ink = imagecolorallocate($image, 20, 30, 40);
        imagefilledrectangle($image, 24, 14, 360, 30, $ink);
        imagepng($image, $source);
        imagedestroy($image);
        Storage::disk('local')->put('i983/'.$company->id.'/signatory.png', (string) file_get_contents($source));
        DB::table('i983_signatories')->where('tenant_id', $company->id)->update([
            'signatory_name' => 'Jordan Hale',
            'signatory_title' => 'Director',
            'image_path' => 'i983/'.$company->id.'/signatory.png',
            'image_mime' => 'image/png',
        ]);

        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation/signature')->assertSessionHasErrors('signature');
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation', [
            'date_from' => '2026-06-01',
            'date_to' => '2027-06-01',
            'relieving_date' => '2027-06-01',
            'narrative' => 'Completed the assigned software projects.',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->actingAs($company->lead)->post('/i983/'.$caseId.'/evaluation/document')->assertForbidden();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/evaluation/document')->assertRedirect()->assertSessionHasNoErrors();
        $saved = DB::table('i983_evaluations')->where('case_id', $caseId)->first();
        $copied = Storage::disk('local')->get((string) $saved->employer_signature_path);
        $this->assertSame(hash('sha256', (string) file_get_contents($source)), hash('sha256', (string) $copied));
        $this->assertSame('Jordan Hale', $saved->employer_printed_name);
        $this->assertSame('Director', $saved->employer_title);
        $this->assertSame('Quinn, Riley', $saved->student_printed_name);
        $this->assertSame('completed', $saved->status);
        $this->assertNotNull($saved->completed_at);
        $this->assertTrue(Storage::disk('local')->exists((string) $saved->student_signature_path));

        $replacement = imagecreatetruecolor(680, 48);
        $other = imagecolorallocate($replacement, 200, 10, 10);
        imagefilledrectangle($replacement, 10, 10, 200, 36, $other);
        ob_start();
        imagepng($replacement);
        $different = ob_get_clean();
        imagedestroy($replacement);
        Storage::disk('local')->put('i983/'.$company->id.'/signatory.png', (string) $different);
        DB::table('i983_signatories')->where('tenant_id', $company->id)->update([
            'signatory_name' => 'New Person',
            'signatory_title' => 'New Title',
        ]);
        $this->assertSame('Jordan Hale', DB::table('i983_evaluations')->where('case_id', $caseId)->value('employer_printed_name'));
        $this->assertSame(hash('sha256', (string) file_get_contents($source)), hash('sha256', (string) Storage::disk('local')->get((string) $saved->employer_signature_path)));
        $this->assertNotSame(hash('sha256', (string) $different), hash('sha256', (string) Storage::disk('local')->get((string) $saved->employer_signature_path)));
    }

    /**
     * @return array{0: CompanyFixture, 1: int}
     */
    private function finalizedCase(string $slug, string $email): array
    {
        $company = CompanyFixture::make('Acme People', $slug);
        $this->actingAs($company->hr)->post('/i983', [
            'candidate_name' => 'Riley Quinn',
            'candidate_email' => $email,
        ])->assertRedirect();
        $link = (string) session('i983_link');
        $caseId = (int) DB::table('i983_cases')->where('tenant_id', $company->id)->value('id');
        $this->post($link, [
            'surname' => 'Quinn',
            'given_name' => 'Riley',
            'middle_name' => '',
            'email' => $email,
            'school_recommending' => 'Example State University',
            'school_degree' => 'Example State University',
            'sevis_school_code' => 'DET214F00001000',
            'dso_name' => 'Avery Cole',
            'dso_email' => 'dso@ex.edu',
            'dso_phone' => '+1 (248) 555-0199',
            'sevis_id' => 'N0000000001',
            'opt_start' => '2026-04-06',
            'opt_end' => '2028-04-05',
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
            'legal_name' => 'Acme People LLC',
            'street' => '1 Main Street',
            'suite' => '200',
            'website' => 'https://acme.test',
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
            'start_date' => '2026-04-06',
            'offer_release_date' => now()->toDateString(),
        ])->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/training', [
            'student_name' => 'Quinn, Riley',
            'employer_name' => 'Acme People LLC',
            'site_name' => 'Acme Remote',
            'site_address' => '500 Training Plaza, Austin, TX 78701',
            'work_arrangement' => 'remote',
            'official_name' => 'Priya Shah',
            'official_title' => 'HR Manager',
            'official_email' => 'priya@acme.test',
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

        return [$company, $caseId];
    }
}
