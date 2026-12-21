<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CompanyFixture;
use Tests\Support\I983StudentSignature;
use Tests\TestCase;

class I983HrStudentEditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->isolatePrivateDisk();
    }

    protected function tearDown(): void
    {
        foreach (['i983_documents' => 'file_path', 'i983_signatories' => 'image_path', 'i983_certifications' => 'signature_path', 'i983_student_certifications' => 'signature_path'] as $table => $column) {
            if (DB::getSchemaBuilder()->hasTable($table)) {
                foreach (DB::table($table)->pluck($column) as $path) {
                    if (is_string($path) && $path !== '') {
                        Storage::disk('local')->delete($path);
                    }
                }
            }
        }

        parent::tearDown();
    }

    public function test_hr_and_the_operations_head_can_correct_section_1_and_store_a_new_student_pdf(): void
    {
        Mail::fake();
        $company = CompanyFixture::make('Acme People', 'acme-i983-hr-student-edit');
        $other = CompanyFixture::make('Other Company', 'other-i983-hr-student-edit');
        $owner = $this->owner($company);
        $this->actingAs($company->hr)->post('/i983', [
            'candidate_name' => 'Riley Quinn',
            'candidate_email' => 'riley.hr-edit@example.test',
        ])->assertRedirect();
        $link = (string) session('i983_link');
        $caseId = (int) DB::table('i983_cases')->where('tenant_id', $company->id)->value('id');

        $this->post($link, $this->student([
            'email' => 'riley.hr-edit@example.test',
            'opt_start' => '2027-02-02',
            'opt_end' => '2029-02-01',
            'degree_awarded_on' => '2025-12-14',
            'student_role' => 'Data analyst trainee',
        ], true))->assertRedirect();

        $first = DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->first();
        $firstBytes = Storage::disk('local')->get($first->file_path);
        $certification = DB::table('i983_student_certifications')->where('case_id', $caseId)->first();
        $this->assertStringContainsString('02-02-2027', $firstBytes);
        $this->assertStringContainsString('12-14-2025', $firstBytes);

        $this->actingAs($company->lead)->post('/i983/'.$caseId.'/student', $this->sectionOne([
            'opt_start' => '2027-03-01',
        ]))->assertForbidden();
        $this->actingAs($other->hr)->post('/i983/'.$caseId.'/student', $this->sectionOne([
            'opt_start' => '2027-03-01',
        ]))->assertNotFound();

        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/student', $this->sectionOne([
            'email' => 'riley.hr-edit@example.test',
            'opt_start' => '2027-03-01',
            'opt_end' => '2029-02-28',
            'degree_awarded_on' => '2025-12-20',
            'sevis_id' => 'N0000000099',
        ]))->assertRedirect()->assertSessionHas('status', 'Section 1 was updated and a new student-submitted PDF was stored. Earlier student PDFs were kept. Section 2 certification was not changed.');

        $this->assertSame('2027-03-01', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_start'), 0, 10));
        $this->assertSame('2029-02-28', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_end'), 0, 10));
        $this->assertSame('2025-12-20', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('degree_awarded_on'), 0, 10));
        $this->assertSame('N0000000099', Crypt::decryptString((string) DB::table('i983_students')->where('case_id', $caseId)->value('sevis_id_ciphertext')));
        $this->assertSame(1, DB::table('i983_student_certifications')->where('case_id', $caseId)->count());
        $this->assertSame($certification->signature_path, DB::table('i983_student_certifications')->where('case_id', $caseId)->value('signature_path'));
        $this->assertSame($certification->printed_name, DB::table('i983_student_certifications')->where('case_id', $caseId)->value('printed_name'));
        $this->assertSame(2, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->count());
        $this->assertSame($firstBytes, Storage::disk('local')->get($first->file_path));

        $second = DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->orderByDesc('id')->first();
        $secondBytes = Storage::disk('local')->get($second->file_path);
        $this->assertSame(2, (int) $second->version);
        $this->assertStringContainsString('03-01-2027', $secondBytes);
        $this->assertStringContainsString('02-28-2029', $secondBytes);
        $this->assertStringContainsString('12-20-2025', $secondBytes);
        $this->assertStringNotContainsString('02-02-2027', $secondBytes);
        $this->assertStringContainsString('144.00 173.90 Td (Quinn, Riley)', $secondBytes);

        $revisions = DB::table('i983_field_revisions')->where('case_id', $caseId)->where('actor_type', 'hr')->get();
        $this->assertTrue($revisions->contains(fn (object $row): bool => $row->field_name === 'opt_start' && $row->previous_value === '2027-02-02' && $row->new_value === '2027-03-01'));
        $this->assertTrue($revisions->contains(fn (object $row): bool => $row->field_name === 'sevis_id' && $row->previous_value === '[updated]' && $row->new_value === '[updated]'));
        $this->assertFalse($revisions->contains(fn (object $row): bool => str_contains((string) $row->previous_value, 'N00000000') || str_contains((string) $row->new_value, 'N00000000')));

        $this->post($link, $this->student([
            'email' => 'riley.hr-edit@example.test',
            'opt_start' => '2027-04-01',
            'student_role' => 'Data analyst trainee',
        ], true))->assertSessionHasErrors('student');
        $this->assertSame('2027-03-01', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_start'), 0, 10));

        $this->actingAs($owner)->post('/i983/'.$caseId.'/student', $this->sectionOne([
            'email' => 'riley.hr-edit@example.test',
            'opt_start' => '2027-03-15',
            'opt_end' => '2029-02-28',
            'degree_awarded_on' => '2025-12-20',
            'sevis_id' => 'N0000000099',
        ]))->assertRedirect();
        $this->assertSame('2027-03-15', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_start'), 0, 10));
        $this->assertSame(3, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->count());

        $this->actingAs($company->hr)->get('/i983/'.$caseId)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('student.optStart', '2027-03-15')
            ->where('student.degreeAwardedOn', '2025-12-20')
            ->where('documents.0.kind', 'student_snapshot')
            ->where('documents.0.version', 3)
        );
        Mail::assertNothingSent();
    }

    public function test_a_finalized_section_1_change_regenerates_the_final_pdf_and_keeps_the_first_student_file(): void
    {
        Mail::fake();
        $company = CompanyFixture::make('Acme People', 'acme-i983-hr-student-final');
        $owner = $this->owner($company);
        $this->actingAs($company->hr)->post('/i983', [
            'candidate_name' => 'Riley Quinn',
            'candidate_email' => 'riley.hr-final@example.test',
        ])->assertRedirect();
        $link = (string) session('i983_link');
        $caseId = (int) DB::table('i983_cases')->where('tenant_id', $company->id)->value('id');
        $this->post($link, $this->student([
            'email' => 'riley.hr-final@example.test',
            'student_role' => 'Data analyst trainee',
        ], true))->assertRedirect();
        $student = DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->first();
        $studentBytes = Storage::disk('local')->get($student->file_path);

        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/employer', $this->employer())->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/training', $this->training('Practice one reviewed workflow.'))->assertRedirect();
        $this->actingAs($company->hr)->post('/i983/signature', [
            'signatory_name' => 'Priya Shah',
            'signatory_title' => 'HR Manager',
            'signature' => UploadedFile::fake()->image('signature.jpg', 240, 60),
        ])->assertRedirect();
        $this->actingAs($owner)->post('/i983/'.$caseId.'/final', ['confirm' => '1'])->assertRedirect();

        $original = DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'final_signed')->first();
        $originalBytes = Storage::disk('local')->get($original->file_path);
        $this->assertStringContainsString('04-06-2026', $originalBytes);

        $changed = $this->sectionOne([
            'email' => 'riley.hr-final@example.test',
            'opt_start' => '2026-05-01',
            'opt_end' => '2028-04-30',
        ]);
        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/student', $changed)->assertSessionHasErrors('regenerate_final');
        $this->assertSame('2026-04-06', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_start'), 0, 10));
        $this->assertSame($originalBytes, Storage::disk('local')->get($original->file_path));
        $this->assertSame(1, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->count());

        $this->actingAs($company->hr)->post('/i983/'.$caseId.'/student', [
            ...$changed,
            'regenerate_final' => '1',
            'confirm' => '1',
        ])->assertRedirect()->assertSessionHas('status', 'The final I-983 PDF was regenerated from the updated Section 1. A new student-submitted PDF was stored. The previous final PDF is no longer the final version.');

        $this->assertSame('2026-05-01', substr((string) DB::table('i983_students')->where('case_id', $caseId)->value('opt_start'), 0, 10));
        $this->assertSame('finalized', DB::table('i983_cases')->where('id', $caseId)->value('status'));
        $this->assertSame(2, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'student_snapshot')->count());
        $this->assertSame($studentBytes, Storage::disk('local')->get($student->file_path));
        $this->assertSame(1, DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'final_signed')->count());
        $replacement = DB::table('i983_documents')->where('case_id', $caseId)->where('kind', 'final_signed')->first();
        $replacementBytes = Storage::disk('local')->get($replacement->file_path);
        $this->assertNotSame((int) $original->id, (int) $replacement->id);
        $this->assertStringContainsString('05-01-2026', $replacementBytes);
        $this->assertSame(1, DB::table('i983_student_certifications')->where('case_id', $caseId)->count());
        Mail::assertNothingSent();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function sectionOne(array $overrides = []): array
    {
        return [
            'surname' => 'Quinn',
            'given_name' => 'Riley',
            'middle_name' => '',
            'email' => 'riley.quinn@example.test',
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
            'ead' => 'IOE0000000001',
            'home_street' => '12 Oak Street',
            'home_city' => 'Austin',
            'home_state' => 'TX',
            'home_zip' => '78701',
            'student_role' => 'Data analyst trainee',
            ...$overrides,
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function student(array $overrides, bool $submit): array
    {
        return [
            ...$this->sectionOne(),
            'goals' => '',
            'submit' => $submit ? 1 : 0,
            ...($submit ? I983StudentSignature::fields() : []),
            ...$overrides,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function employer(): array
    {
        return [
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
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function training(string $goals): array
    {
        return [
            'student_name' => 'Quinn, Riley',
            'employer_name' => 'Acme People LLC',
            'site_name' => 'Acme Remote',
            'site_address' => '500 Training Plaza, Austin, TX 78701',
            'work_arrangement' => 'on_site',
            'official_name' => 'Priya Shah',
            'official_title' => 'HR Manager',
            'official_email' => 'priya@acme.test',
            'official_phone' => '248-555-0100',
            'student_role' => 'Data analyst trainee',
            'goals' => $goals,
            'oversight' => 'Weekly check-in with the hiring manager.',
            'measures' => 'Reviewed project notes each month.',
            'remarks' => 'Sample remarks for the training plan.',
        ];
    }

    private function owner(CompanyFixture $company): User
    {
        $user = User::factory()->create();
        $user->forceFill([
            'tenant_id' => $company->id,
            'is_platform_admin' => false,
            'invite_accepted_at' => now(),
        ])->save();
        DB::table('model_has_roles')->insert([
            'role_id' => DB::table('roles')->where('tenant_id', $company->id)->where('name', 'Owner')->value('id'),
            'model_type' => User::class,
            'model_id' => $user->id,
            'tenant_id' => $company->id,
        ]);

        return $user->refresh();
    }
}
