<?php

namespace App\Services\Hrms;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class I983Documents
{
    public const STUDENT_SNAPSHOT = 'student_snapshot';

    public const HR_WORKING = 'hr_working';

    public const EMPLOYER_SIGNED = 'employer_signed';

    public const FINAL_SIGNED = 'final_signed';

    public const EVALUATION_FINAL = 'evaluation_final';

    public const REMOTE_SITE_MESSAGE = 'The candidate must enter the street, city, state, and ZIP where they will work. That address is printed as the Site Address for remote training.';

    public function __construct(
        private readonly I983Pdf $pdf,
        private readonly I983StudentCertifications $studentCertifications,
    ) {}

    /** @var list<string> */
    private array $regenerationFiles = [];

    private int $regenerationTracking = 0;

    public function trackRegenerationFiles(): void
    {
        $this->regenerationTracking++;
    }

    /**
     * @return list<string>
     */
    public function trackedRegenerationFiles(): array
    {
        return $this->regenerationFiles;
    }

    public function stopTrackingRegenerationFiles(): void
    {
        if ($this->regenerationTracking > 0) {
            $this->regenerationTracking--;
        }

        if ($this->regenerationTracking === 0) {
            $this->regenerationFiles = [];
        }
    }

    /**
     * @return list<array{id: int, kind: string, version: int, sha256: string, createdAt: string, createdBy: string, bytes: int, sourceDocumentId: int|null}>
     */
    public function list(int $tenantId, int $caseId): array
    {
        if (! DB::getSchemaBuilder()->hasTable('i983_documents') || ! DB::getSchemaBuilder()->hasColumn('i983_documents', 'version')) {
            return [];
        }

        $documents = DB::table('i983_documents')
            ->leftJoin('users', 'users.id', '=', 'i983_documents.created_by')
            ->where('i983_documents.tenant_id', $tenantId)
            ->where('i983_documents.case_id', $caseId)
            ->orderBy('i983_documents.id')
            ->get([
                'i983_documents.id',
                'i983_documents.kind',
                'i983_documents.version',
                'i983_documents.sha256',
                'i983_documents.size',
                'i983_documents.created_at',
                'i983_documents.created_by',
                'i983_documents.source_document_id',
                'users.name as creator',
            ])
            ->map(fn (object $row): array => [
                'id' => (int) $row->id,
                'kind' => (string) $row->kind,
                'version' => (int) $row->version,
                'sha256' => (string) ($row->sha256 ?? ''),
                'createdAt' => substr((string) $row->created_at, 0, 16),
                'createdBy' => $row->created_by === null ? 'Student' : (string) ($row->creator ?? 'HR'),
                'bytes' => (int) $row->size,
                'sourceDocumentId' => $row->source_document_id === null ? null : (int) $row->source_document_id,
            ]);

        $student = $documents->last(fn (array $document): bool => $document['kind'] === self::STUDENT_SNAPSHOT);
        $working = $documents->last(fn (array $document): bool => $document['kind'] === self::HR_WORKING);
        $final = $documents->last(fn (array $document): bool => $document['kind'] === self::FINAL_SIGNED);
        $evaluation = $documents->last(fn (array $document): bool => $document['kind'] === self::EVALUATION_FINAL);

        return array_values(array_filter([$student, $working, $final, $evaluation]));
    }

    /**
     * @return array{bytes: string, filename: string}
     */
    public function draft(object $case): array
    {
        $values = $this->values((int) $case->id);
        $this->pdf->assertFits($values, 'draft');

        return [
            'bytes' => $this->pdf->render($values, null, $this->studentCertification($case), true),
            'filename' => $this->downloadName($case, 'draft', 1),
        ];
    }

    public function studentSnapshot(int $caseId, ?int $actorId, bool $newVersion = false): void
    {
        $case = DB::table('i983_cases')->where('id', $caseId)->first();

        if ($case === null || $case->student_submitted_at === null) {
            throw ValidationException::withMessages([
                'form' => 'The student-submitted PDF is created after Section 1 and the Section 2 certification are saved.',
            ]);
        }

        if (! $newVersion && $this->latest($case, self::STUDENT_SNAPSHOT) !== null) {
            return;
        }

        $this->store($case, self::STUDENT_SNAPSHOT, 'student', $actorId);
    }

    /**
     * @return array{bytes: string, filename: string}
     */
    public function file(int $tenantId, int $caseId, int $documentId): array
    {
        $row = DB::table('i983_documents')
            ->where('id', $documentId)
            ->where('tenant_id', $tenantId)
            ->where('case_id', $caseId)
            ->first();
        $bytes = $row === null ? null : Storage::disk('local')->get((string) $row->file_path);

        if (! is_string($bytes) || $bytes === '' || ! str_starts_with($bytes, '%PDF')) {
            abort(404);
        }

        return [
            'bytes' => $bytes,
            'filename' => $this->downloadName($this->caseRow($caseId), (string) $row->kind, (int) $row->version),
        ];
    }

    /**
     * @return array{bytes: string, filename: string}
     */
    public function finalSignedFile(object $case): array
    {
        $row = $this->latest($case, self::FINAL_SIGNED);
        $bytes = $row === null ? null : Storage::disk('local')->get((string) $row->file_path);

        if (! is_string($bytes) || $bytes === '' || ! str_starts_with($bytes, '%PDF')) {
            abort(404);
        }

        return [
            'bytes' => $bytes,
            'filename' => $this->downloadName($case, self::FINAL_SIGNED, (int) $row->version),
        ];
    }

    public function sign(object $case, int $actorId, string $imagePath, string $name, string $title, string $organization): ?string
    {
        $working = $this->latest($case, self::HR_WORKING);

        if ($working === null) {
            throw ValidationException::withMessages([
                'form' => 'Generate an HR working PDF before applying the employer signature.',
            ]);
        }

        if ($this->sourced((int) $case->id, self::EMPLOYER_SIGNED, (int) $working->id)) {
            throw ValidationException::withMessages([
                'form' => 'This HR working PDF version is already signed. The signed file was not replaced.',
            ]);
        }

        $this->assertCurrent($case, (string) $working->created_at);
        $printedDate = $this->requireOfferReleaseDate($case);
        $signature = [
            'image' => $imagePath,
            'name_title' => $name.', '.$title,
            'date' => $printedDate['printed'],
            'organization' => $organization,
        ];
        $this->assertRemoteSite($case);
        $values = $this->values((int) $case->id);
        $studentCertification = $this->studentCertification($case, true);
        $this->pdf->assertFits($values, 'working');
        $this->pdf->assertSignatureFits($signature);
        $bytes = $this->pdf->render($values, $signature, $studentCertification);
        $documentId = $this->persist($case, self::EMPLOYER_SIGNED, $bytes, $actorId, (int) $working->id, 'signature_applied');
        $copy = 'i983/'.$case->tenant_id.'/'.$case->id.'/signature-v'.$documentId.'.'.pathinfo($imagePath, PATHINFO_EXTENSION);
        Storage::disk('local')->put($copy, (string) file_get_contents($imagePath));
        $this->rememberRegenerationFile($copy);
        $existing = DB::table('i983_certifications')->where('case_id', $case->id)->where('party', 'employer')->first();
        $certification = [
            'printed_name' => $name,
            'title' => $title,
            'certified_on' => $printedDate['stored'],
            'signature_path' => $copy,
            'acknowledged' => true,
            'updated_at' => now(),
        ];
        $previousSignature = null;

        if ($existing === null) {
            DB::table('i983_certifications')->insert([
                ...$certification,
                'tenant_id' => $case->tenant_id,
                'case_id' => $case->id,
                'party' => 'employer',
                'created_at' => now(),
            ]);
        } else {
            $previousSignature = is_string($existing->signature_path) && $existing->signature_path !== ''
                ? $existing->signature_path
                : null;

            DB::table('i983_certifications')->where('id', $existing->id)->update($certification);

            if ($previousSignature !== null && $this->regenerationTracking === 0) {
                $this->deleteUnreferencedFile($previousSignature);
                $previousSignature = null;
            }
        }

        return $previousSignature;
    }

    /**
     * @return list<string> Stored paths of earlier final PDFs. The caller deletes them after the new final is committed.
     */
    public function finalize(object $case, int $actorId, bool $replace = false): array
    {
        $previous = DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', self::FINAL_SIGNED)
            ->orderBy('id')
            ->get();

        if (! $replace && $previous->isNotEmpty()) {
            throw ValidationException::withMessages([
                'form' => 'This I-983 is already finalized. The finalized PDF was not replaced.',
            ]);
        }

        if ($replace && $previous->isEmpty()) {
            throw ValidationException::withMessages([
                'form' => 'There is no final PDF to regenerate.',
            ]);
        }

        $signed = $this->latest($case, self::EMPLOYER_SIGNED);

        if ($signed === null) {
            throw ValidationException::withMessages([
                'form' => 'Apply the employer signature before finalizing the I-983.',
            ]);
        }

        if ($this->sourced((int) $case->id, self::FINAL_SIGNED, (int) $signed->id)) {
            throw ValidationException::withMessages([
                'form' => 'This signed I-983 is already finalized. The finalized PDF was not replaced.',
            ]);
        }

        $working = DB::table('i983_documents')->where('id', $signed->source_document_id)->first();

        if ($working === null || $this->latest($case, self::HR_WORKING)?->id !== $working->id) {
            throw ValidationException::withMessages([
                'form' => 'Generate a new HR working PDF and apply the signature again before finalizing.',
            ]);
        }

        $this->assertCurrent($case, (string) $signed->created_at);
        $this->assertRemoteSite($case);
        $this->pdf->assertFits($this->values((int) $case->id), 'working');
        $bytes = Storage::disk('local')->get((string) $signed->file_path);

        if (! is_string($bytes) || ! str_starts_with($bytes, '%PDF') || preg_match_all('/\/Type\s*\/Page(?!s)/', $bytes) !== 5) {
            throw ValidationException::withMessages([
                'form' => 'The signed PDF is missing one of the five official pages, so it was not finalized.',
            ]);
        }

        $prepared = app(I983Evaluations::class)->applyToNewFinal($case, $bytes);
        $documentId = $this->persist($case, self::FINAL_SIGNED, $prepared['bytes'], $actorId, (int) $signed->id, 'i983_finalized');

        if ($prepared['overlaid']) {
            app(I983Evaluations::class)->markStored($case, $documentId);
        }

        if (! $replace) {
            return [];
        }

        $previousIds = $previous->pluck('id')->map(fn (mixed $id): int => (int) $id)->all();

        if ($previousIds !== []) {
            DB::table('i983_evaluations')
                ->where('tenant_id', $case->tenant_id)
                ->where('case_id', $case->id)
                ->whereIn('document_id', $previousIds)
                ->update([
                    'document_id' => $documentId,
                    'updated_at' => now(),
                ]);
        }

        $paths = [];

        foreach ($previous as $row) {
            DB::table('i983_documents')
                ->where('id', $row->id)
                ->where('tenant_id', $case->tenant_id)
                ->where('case_id', $case->id)
                ->where('kind', self::FINAL_SIGNED)
                ->delete();
            $paths[] = (string) $row->file_path;
        }

        return $paths;
    }

    public function storeEvaluation(object $case, string $bytes, int $actorId, int $sourceId, bool $regenerated = false): int
    {
        return $this->persist($case, self::EVALUATION_FINAL, $bytes, $actorId, $sourceId, $regenerated ? 'evaluation_regenerated' : 'evaluation_completed');
    }

    public function workingCopy(int $caseId, int $actorId): void
    {
        $case = DB::table('i983_cases')->where('id', $caseId)->first();

        if ($case === null || $case->student_submitted_at === null) {
            throw ValidationException::withMessages([
                'form' => 'Generate the HR working PDF after the student submits Section 1 and certifies Section 2.',
            ]);
        }

        $this->store($case, self::HR_WORKING, 'working', $actorId);
    }

    public function assertStudentFormFits(int $caseId): void
    {
        $this->pdf->assertFits($this->values($caseId), 'student');
    }

    /**
     * @param  array<string, string>  $values
     */
    public function assertEmployerAddressLayout(array $values): void
    {
        $this->pdf->assertEmployerAddressLayout($values);
    }

    /**
     * @param  array<string, string>  $values
     * @return list<string>
     */
    public function employerAddressMessages(array $values): array
    {
        try {
            $this->pdf->assertEmployerAddressLayout($values);
        } catch (ValidationException $exception) {
            $messages = [];

            foreach ($exception->errors() as $errors) {
                foreach ($errors as $message) {
                    if (is_string($message) && $message !== '') {
                        $messages[] = $message;
                    }
                }
            }

            return $messages;
        }

        return [];
    }

    private function store(object $case, string $kind, string $mode, ?int $actorId): void
    {
        if ($mode === 'working') {
            $this->assertRemoteSite($case);
        }

        $values = $this->values((int) $case->id);

        if ($mode === 'student') {
            foreach (I983Pdf::EMPLOYER_PRINT_KEYS as $key) {
                $values[$key] = '';
            }
        }

        $studentCertification = $this->studentCertification($case, $mode === 'working');
        $signature = $mode === 'working' ? $this->employerSignature($case) : null;
        $this->pdf->assertFits($values, $mode);

        if ($signature !== null) {
            $this->pdf->assertSignatureFits($signature);
        }

        $this->persist($case, $kind, $this->pdf->render($values, $signature, $studentCertification, false, $mode === 'student'), $actorId, null, 'pdf_generated');
    }

    /**
     * @return array{image: string, printed_name: string, date: string}|null
     */
    private function studentCertification(object $case, bool $requireOfferDate = false): ?array
    {
        $certification = $this->studentCertifications->pdfPayload($case);
        $offerDate = $requireOfferDate
            ? $this->requireOfferReleaseDate($case)['printed']
            : $this->offerReleasePrintDate($case);

        if ($certification !== null && $offerDate !== null) {
            $certification['date'] = $offerDate;
        }

        if ($certification !== null) {
            $this->pdf->assertStudentCertificationFits($certification);
        }

        return $certification;
    }

    /**
     * @return array{stored: string, printed: string}
     */
    private function requireOfferReleaseDate(object $case): array
    {
        $stored = $this->offerReleaseStoredDate($case);

        if ($stored === null) {
            throw ValidationException::withMessages([
                'offer_release_date' => 'Enter the offer letter release date in Employer Information. That date is printed on Sections 2, 4, and 6.',
            ]);
        }

        return [
            'stored' => $stored,
            'printed' => $this->printDate($stored),
        ];
    }

    private function offerReleasePrintDate(object $case): ?string
    {
        $stored = $this->offerReleaseStoredDate($case);

        return $stored === null ? null : $this->printDate($stored);
    }

    private function offerReleaseStoredDate(object $case): ?string
    {
        if (! Schema::hasColumn('i983_employers', 'offer_release_date')) {
            return null;
        }

        $stored = DB::table('i983_employers')->where('case_id', $case->id)->value('offer_release_date');

        if ($stored === null || $stored === '') {
            return null;
        }

        $text = $stored instanceof \DateTimeInterface ? $stored->format('Y-m-d') : substr((string) $stored, 0, 10);

        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $text) === 1 ? $text : null;
    }

    private function printDate(string $stored): string
    {
        return substr($stored, 5, 2).'-'.substr($stored, 8, 2).'-'.substr($stored, 0, 4);
    }

    private function persist(object $case, string $kind, string $bytes, ?int $actorId, ?int $sourceId, string $action): int
    {
        $version = ((int) DB::table('i983_documents')->where('case_id', $case->id)->where('kind', $kind)->max('version')) + 1;
        $path = 'i983/'.$case->tenant_id.'/'.$case->id.'/'.$kind.'-v'.$version.'.pdf';
        Storage::disk('local')->put($path, $bytes);
        $this->rememberRegenerationFile($path);

        try {
            $id = DB::table('i983_documents')->insertGetId([
                'tenant_id' => $case->tenant_id,
                'case_id' => $case->id,
                'kind' => $kind,
                'version' => $version,
                'sha256' => hash('sha256', $bytes),
                'source_document_id' => $sourceId,
                'file_path' => $path,
                'original_name' => $this->downloadName($case, $kind, $version),
                'mime' => 'application/pdf',
                'size' => strlen($bytes),
                'created_by' => $actorId,
                'created_at' => now(),
            ]);
            DB::table('i983_events')->insert([
                'tenant_id' => $case->tenant_id,
                'case_id' => $case->id,
                'actor_id' => $actorId,
                'actor_type' => $action === 'signature_applied' || $action === 'i983_finalized' ? 'signatory' : ($actorId === null ? 'student' : 'hr'),
                'action' => $action,
                'subject' => hash('sha256', $bytes),
                'created_at' => now(),
            ]);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }

        return (int) $id;
    }

    private function rememberRegenerationFile(string $path): void
    {
        if ($this->regenerationTracking > 0 && $path !== '') {
            $this->regenerationFiles[] = $path;
        }
    }

    public function deleteUnreferencedFile(string $path): void
    {
        if ($path === '' || $this->fileIsReferenced($path)) {
            return;
        }

        Storage::disk('local')->delete($path);
    }

    private function fileIsReferenced(string $path): bool
    {
        if (DB::table('i983_documents')->where('file_path', $path)->exists()) {
            return true;
        }

        if (Schema::hasTable('i983_certifications') && DB::table('i983_certifications')->where('signature_path', $path)->exists()) {
            return true;
        }

        if (Schema::hasTable('i983_student_certifications') && DB::table('i983_student_certifications')->where('signature_path', $path)->exists()) {
            return true;
        }

        if (Schema::hasTable('i983_signatories') && DB::table('i983_signatories')->where('image_path', $path)->exists()) {
            return true;
        }

        return Schema::hasTable('i983_evaluations') && DB::table('i983_evaluations')
            ->where(function ($query) use ($path): void {
                $query->where('student_signature_path', $path)->orWhere('employer_signature_path', $path);
            })
            ->exists();
    }

    private function latest(object $case, string $kind): ?object
    {
        return DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', $kind)
            ->orderByDesc('id')
            ->first();
    }

    private function sourced(int $caseId, string $kind, int $sourceId): bool
    {
        return DB::table('i983_documents')
            ->where('case_id', $caseId)
            ->where('kind', $kind)
            ->where('source_document_id', $sourceId)
            ->exists();
    }

    private function assertCurrent(object $case, string $createdAt): void
    {
        foreach (['i983_students', 'i983_employers', 'i983_training_plans'] as $table) {
            $updated = DB::table($table)->where('case_id', $case->id)->value('updated_at');

            if ($updated !== null && (string) $updated > $createdAt) {
                throw ValidationException::withMessages([
                    'form' => 'The case changed after that PDF was stored. Generate a new HR working PDF before signing or finalizing. Earlier files were not replaced.',
                ]);
            }
        }
    }

    private function caseRow(int $caseId): object
    {
        return DB::table('i983_cases')->where('id', $caseId)->first();
    }

    private function downloadName(object $case, string $kind, int $version): string
    {
        $student = DB::table('i983_students')->where('case_id', $case->id)->first();
        $label = trim(trim((string) ($student->given_name ?? '')).' '.trim((string) ($student->surname ?? '')));

        if ($label === '') {
            $label = trim((string) $case->candidate_name);
        }

        $safe = trim((string) preg_replace('/[^A-Za-z0-9]+/', '_', $label), '_');
        $safe = $safe === '' ? 'Student' : $safe;
        $suffix = match ($kind) {
            'draft' => 'Draft',
            self::HR_WORKING => 'HR_Working_v'.$version,
            self::EMPLOYER_SIGNED => 'Employer_Signed_v'.$version,
            self::FINAL_SIGNED => $version === 1 ? 'Final_Signed' : 'Final_Signed_v'.$version,
            self::EVALUATION_FINAL => $version === 1 ? 'Final_Evaluation' : 'Final_Evaluation_v'.$version,
            default => 'Student_Submitted_v'.$version,
        };

        return 'I983_'.$safe.'_'.$suffix.'.pdf';
    }

    /**
     * @return array<string, string>
     */
    private function values(int $caseId): array
    {
        $student = DB::table('i983_students')->where('case_id', $caseId)->first();
        $employer = DB::table('i983_employers')->where('case_id', $caseId)->first();
        $training = DB::table('i983_training_plans')->where('case_id', $caseId)->first();
        $surname = trim((string) ($student->surname ?? ''));
        $given = trim((string) ($student->given_name ?? ''));
        $studentName = $surname === '' ? $given : ($given === '' ? $surname : $surname.', '.$given);

        return [
            'student_name' => $studentName,
            'email' => trim((string) ($student->email ?? '')),
            'school_recommending' => trim((string) ($student->school_recommending ?? '')),
            'school_degree' => trim((string) ($student->school_degree ?? '')),
            'sevis_school_code' => trim((string) ($student->sevis_school_code ?? '')),
            'dso_name' => trim((string) ($student->dso_name ?? '')),
            'dso_email' => trim((string) ($student->dso_email ?? '')),
            'dso_phone' => trim((string) ($student->dso_phone ?? '')),
            'sevis_id' => $this->reveal($student->sevis_id_ciphertext ?? null),
            'opt_start' => $this->printedDate($student->opt_start ?? null),
            'opt_end' => $this->printedDate($student->opt_end ?? null),
            'major_cip' => trim((string) ($student->major_cip ?? '')),
            'degree_level' => trim((string) ($student->degree_level ?? '')),
            'degree_awarded_on' => $this->printedDate($student->degree_awarded_on ?? null),
            'prior_degree' => '',
            'ead' => $this->reveal($student->ead_ciphertext ?? null),
            'employer_name' => trim((string) ($employer->legal_name ?? '')),
            ...$this->splitEmployerAddress($employer),
            'website' => trim((string) ($employer->website ?? '')),
            'ein' => $this->reveal($employer->ein_ciphertext ?? null),
            'employee_count' => $employer === null || $employer->employee_count === null ? '' : (string) $employer->employee_count,
            'naics' => trim((string) ($employer->naics ?? '')),
            'opt_hours' => $employer === null || $employer->opt_hours === null ? '' : (string) $employer->opt_hours,
            'salary' => $employer === null ? '' : $this->annualSalary($employer),
            'start_date' => $this->printedDate($student->opt_start ?? null),
            'other_compensation' => trim((string) ($employer->other_compensation ?? '')),
            'site_name' => $this->trainingValue($training, 'site_name'),
            'site_address' => $this->resolvedSiteAddress($student, $training),
            'official_name' => $this->trainingValue($training, 'official_name'),
            'official_title' => $this->trainingValue($training, 'official_title'),
            'official_email' => $this->trainingValue($training, 'official_email'),
            'official_phone' => $this->trainingValue($training, 'official_phone'),
            'student_role' => $this->trainingValue($training, 'student_role'),
            'goals' => $this->trainingValue($training, 'goals'),
            'oversight' => $this->trainingValue($training, 'oversight'),
            'measures' => $this->trainingValue($training, 'measures'),
            'remarks' => trim((string) ($training->remarks ?? '')),
        ];
    }

    /**
     * @return array{image: string, name_title: string, date: string, organization: string}
     */
    private function employerSignature(object $case): array
    {
        try {
            $profile = app(I983Signatory::class)->ready((int) $case->tenant_id);
        } catch (ValidationException) {
            throw ValidationException::withMessages([
                'signature' => 'Save the employer official\'s signature, printed name, and title in I-983 settings before generating the official form.',
            ]);
        }

        $organization = trim((string) DB::table('i983_employers')->where('case_id', $case->id)->value('legal_name'));

        if ($organization === '') {
            throw ValidationException::withMessages([
                'employer_name' => 'Enter the printed name of the employing organization before generating the official form.',
            ]);
        }

        $storedArrangement = DB::table('i983_training_plans')->where('case_id', $case->id)->value('work_arrangement');
        $arrangement = $storedArrangement === null
            ? app(I983EmployerProfile::class)->trainingDefaults((int) $case->tenant_id)['work_arrangement']
            : trim((string) $storedArrangement);

        if (! in_array($arrangement, ['remote', 'on_site', 'hybrid'], true)) {
            throw ValidationException::withMessages([
                'work_arrangement' => 'Select whether the training site is remote, on-site, or hybrid before generating the official form.',
            ]);
        }

        return [
            'image' => $profile['path'],
            'name_title' => $profile['name'].', '.$profile['title'],
            'date' => $this->requireOfferReleaseDate($case)['printed'],
            'organization' => $organization,
        ];
    }

    private function annualSalary(object $employer): string
    {
        $stored = property_exists($employer, 'annual_compensation') ? $employer->annual_compensation : null;
        $frequency = (string) ($employer->salary_frequency ?? '');
        $amount = $stored !== null
            ? $stored
            : (in_array($frequency, ['hour', 'month'], true) ? null : $employer->salary);

        if ($amount === null || $amount === '' || (float) $amount <= 0) {
            return '';
        }

        return number_format((float) $amount, 2, '.', '');
    }

    public function officialSiteAddress(int $caseId): string
    {
        $student = DB::table('i983_students')->where('case_id', $caseId)->first();
        $training = DB::table('i983_training_plans')->where('case_id', $caseId)->first();

        return $this->resolvedSiteAddress($student, $training);
    }

    public function usesCandidateSite(int $caseId): bool
    {
        $training = DB::table('i983_training_plans')->where('case_id', $caseId)->first();

        return $this->arrangement($training) === 'remote';
    }

    public function remoteSiteBlocker(int $caseId): ?string
    {
        return $this->remoteCandidateSiteMissing($caseId) ? self::REMOTE_SITE_MESSAGE : null;
    }

    private function assertRemoteSite(object $case): void
    {
        if ($this->remoteCandidateSiteMissing((int) $case->id)) {
            throw ValidationException::withMessages([
                'home_street' => self::REMOTE_SITE_MESSAGE,
            ]);
        }
    }

    private function remoteCandidateSiteMissing(int $caseId): bool
    {
        $student = DB::table('i983_students')->where('case_id', $caseId)->first();
        $training = DB::table('i983_training_plans')->where('case_id', $caseId)->first();

        return $this->arrangement($training) === 'remote' && $this->candidateSiteLine($student) === null;
    }

    private function resolvedSiteAddress(?object $student, ?object $training): string
    {
        if ($this->arrangement($training) !== 'remote') {
            return $this->trainingValue($training, 'site_address');
        }

        return $this->candidateSiteLine($student) ?? '';
    }

    private function candidateSiteLine(?object $student): ?string
    {
        $street = trim((string) ($student->home_street ?? ''));
        $city = trim((string) ($student->home_city ?? ''));
        $state = trim((string) ($student->home_state ?? ''));
        $zip = trim((string) ($student->home_zip ?? ''));

        if ($student === null || $street === '' || $city === '' || $state === '' || $zip === '') {
            return null;
        }

        $line = app(I983EmployerProfile::class)->siteAddress([
            'street' => $street,
            'city' => $city,
            'state' => $state,
            'zip' => $zip,
        ]);

        return $line === '' ? null : $line;
    }

    private function arrangement(?object $training): string
    {
        $value = $this->trainingValue($training, 'work_arrangement');

        return in_array($value, ['remote', 'on_site', 'hybrid'], true) ? $value : '';
    }

    private function trainingValue(?object $training, string $field): string
    {
        if ($training === null) {
            return '';
        }

        if ($training->{$field} !== null) {
            return trim((string) $training->{$field});
        }

        $companyId = (int) $training->tenant_id;

        if ($companyId === 0) {
            return '';
        }

        $defaults = app(I983EmployerProfile::class)->trainingDefaults($companyId);
        $signatory = app(I983Signatory::class)->present($companyId);
        $fallbacks = [
            'official_name' => $signatory['name'],
            'official_title' => $signatory['title'],
        ];

        return trim((string) ($fallbacks[$field] ?? $defaults[$field] ?? ''));
    }

    /**
     * @return array{street: string, suite: string, city: string, state: string, zip: string}
     */
    private function splitEmployerAddress(?object $employer): array
    {
        return app(I983EmployerProfile::class)->splitAddress(
            trim((string) ($employer->street ?? '')),
            trim((string) ($employer->suite ?? '')),
            trim((string) ($employer->city ?? '')),
            trim((string) ($employer->state ?? '')),
            trim((string) ($employer->zip ?? '')),
        );
    }

    private function printedDate(mixed $value): string
    {
        $text = substr(trim((string) $value), 0, 10);

        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $text)) {
            return '';
        }

        return substr($text, 5, 2).'-'.substr($text, 8, 2).'-'.substr($text, 0, 4);
    }

    private function reveal(mixed $value): string
    {
        if (! is_string($value) || $value === '') {
            return '';
        }

        try {
            return Crypt::decryptString($value);
        } catch (\Throwable) {
            return '';
        }
    }
}
