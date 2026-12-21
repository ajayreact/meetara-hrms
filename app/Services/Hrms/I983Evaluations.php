<?php

namespace App\Services\Hrms;

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class I983Evaluations
{
    public const FINAL = 'final';

    public const INITIAL = 'initial';

    public function __construct(
        private readonly I983Cases $cases,
        private readonly I983Pdf $pdf,
        private readonly I983StudentCertifications $certifications,
        private readonly I983Signatory $signatory,
        private readonly I983Documents $documents,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function show(User $actor, int $caseId): array
    {
        $case = $this->finalizedCase($actor, $caseId);

        return $this->present($case);
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function saveDraft(User $actor, int $caseId, array $input): void
    {
        $case = $this->finalizedCase($actor, $caseId);
        $narrative = trim((string) ($input['narrative'] ?? ''));

        if ($narrative === '') {
            throw ValidationException::withMessages([
                'narrative' => 'Enter the final evaluation description.',
            ]);
        }

        $this->pdf->assertFinalNarrative($narrative);
        $from = $this->optionalDate($input['date_from'] ?? null, 'date_from');
        $to = $this->optionalDate($input['date_to'] ?? null, 'date_to');
        $student = DB::table('i983_students')->where('tenant_id', $case->tenant_id)->where('case_id', $caseId)->first();
        $this->assertRange($from, $to, $this->iso($student->opt_start ?? null), $this->iso($student->opt_end ?? null));
        $relieving = $this->relievingDate($input['relieving_date'] ?? null, (string) $from);

        DB::transaction(function () use ($actor, $case, $caseId, $from, $to, $relieving, $narrative): void {
            $row = $this->lockedRow((int) $case->tenant_id, $caseId);
            $now = now();
            $values = [
                'date_from' => $from,
                'date_to' => $to,
                'student_signed_on' => $relieving,
                'employer_signed_on' => $relieving,
                'narrative' => $narrative,
                'status' => $this->statusFromParts(
                    $from,
                    $to,
                    $narrative,
                    $row === null ? null : $row->completed_at,
                    $row === null ? null : $row->document_id,
                ),
                'updated_at' => $now,
            ];

            if ($row === null) {
                $this->insertFinal($case, [
                    ...$values,
                    'created_by' => $actor->id,
                    'created_at' => $now,
                ], 'narrative');
            } else {
                DB::table('i983_evaluations')
                    ->where('id', $row->id)
                    ->where('tenant_id', $case->tenant_id)
                    ->update($values);
            }

            DB::table('i983_events')->insert([
                'tenant_id' => $case->tenant_id,
                'case_id' => $caseId,
                'actor_id' => $actor->id,
                'actor_type' => 'hr',
                'action' => 'evaluation_draft_saved',
                'subject' => self::FINAL,
                'created_at' => $now,
            ]);
        });
    }

    public function confirmEmployer(User $actor, int $caseId): void
    {
        abort_unless($this->cases->canSign($actor), 403);
        $this->finalizedCase($actor, $caseId);

        throw ValidationException::withMessages([
            'signature' => 'Generate the evaluation PDF to apply the stored student and employer signatures.',
        ]);
    }

    /**
     * @return array{bytes: string, overlaid: bool}
     */
    public function applyToNewFinal(object $case, string $bytes): array
    {
        return ['bytes' => $bytes, 'overlaid' => false];
    }

    public function markStored(object $case, int $documentId): void
    {
        DB::table('i983_evaluations')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', self::FINAL)
            ->whereNull('document_id')
            ->update([
                'document_id' => $documentId,
                'completed_at' => now(),
                'status' => 'completed',
                'updated_at' => now(),
            ]);
    }

    /**
     * @return array{bytes: string, filename: string}
     */
    public function preview(User $actor, int $caseId): array
    {
        $case = $this->finalizedCase($actor, $caseId);
        $payload = $this->drawPayload($case, false);

        if ($payload === null) {
            throw ValidationException::withMessages([
                'form' => 'Save the evaluation dates, relieving date, and description before previewing the PDF.',
            ]);
        }

        return [
            'bytes' => $this->pdf->overlayFinalEvaluation($this->previewSource($case), $payload),
            'filename' => 'I983_Final_Evaluation_Preview.pdf',
        ];
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function storeSeparate(User $actor, int $caseId, array $input = []): void
    {
        abort_unless($this->cases->canSign($actor), 403);
        $case = $this->finalizedCase($actor, $caseId);

        if ($input !== []) {
            $this->saveDraft($actor, $caseId, $input);
        }

        $row = $this->row((int) $case->tenant_id, $caseId, self::FINAL);
        $narrative = $row === null ? '' : trim((string) ($row->narrative ?? ''));
        $from = $row === null ? '' : $this->iso($row->date_from);
        $to = $row === null ? '' : $this->iso($row->date_to);
        $relieving = $row === null ? '' : $this->iso($row->student_signed_on ?? null);

        if ($narrative === '' || $from === '' || $to === '' || $relieving === '') {
            throw ValidationException::withMessages([
                'form' => 'Save the evaluation dates, relieving date, and description before generating the PDF.',
            ]);
        }

        $final = DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $caseId)
            ->where('kind', I983Documents::FINAL_SIGNED)
            ->orderByDesc('id')
            ->first();

        if ($final === null) {
            throw ValidationException::withMessages([
                'form' => 'Generate the final I-983 before the evaluation PDF.',
            ]);
        }

        $created = [];

        try {
            DB::transaction(function () use ($actor, $case, $caseId, $final, &$created): void {
                $row = $this->lockedRow((int) $case->tenant_id, $caseId);

                if ($row === null) {
                    throw ValidationException::withMessages([
                        'form' => 'Save the evaluation dates and description before generating the PDF.',
                    ]);
                }

                $copied = $this->copySignatures($case);
                $created = [$copied['student_path'], $copied['employer_path']];
                $signedOn = $this->iso($row->student_signed_on ?? null);

                if ($signedOn === '') {
                    throw ValidationException::withMessages([
                        'relieving_date' => 'Enter the relieving date before generating the evaluation PDF.',
                    ]);
                }

                $now = now();
                DB::table('i983_evaluations')
                    ->where('id', $row->id)
                    ->where('tenant_id', $case->tenant_id)
                    ->update([
                        'student_printed_name' => $copied['student_name'],
                        'student_signature_path' => $copied['student_path'],
                        'student_signed_on' => $signedOn,
                        'employer_printed_name' => $copied['employer_name'],
                        'employer_title' => $copied['employer_title'],
                        'employer_signature_path' => $copied['employer_path'],
                        'employer_signed_on' => $signedOn,
                        'updated_at' => $now,
                    ]);

                $payload = $this->drawPayload($case, true);

                if ($payload === null) {
                    throw ValidationException::withMessages([
                        'form' => 'The evaluation is not complete, so no PDF was stored.',
                    ]);
                }

                $source = Storage::disk('local')->get((string) $final->file_path);

                if (! is_string($source) || ! str_starts_with($source, '%PDF')) {
                    throw ValidationException::withMessages([
                        'form' => 'The stored final I-983 could not be read, so no evaluation PDF was stored.',
                    ]);
                }

                $bytes = $this->pdf->overlayFinalEvaluation($source, $payload);
                $existing = DB::table('i983_documents')
                    ->where('tenant_id', $case->tenant_id)
                    ->where('case_id', $caseId)
                    ->where('kind', I983Documents::EVALUATION_FINAL)
                    ->exists();
                $documentId = $this->documents->storeEvaluation($case, $bytes, (int) $actor->id, (int) $final->id, $existing);
                DB::table('i983_evaluations')
                    ->where('id', $row->id)
                    ->where('tenant_id', $case->tenant_id)
                    ->update([
                        'document_id' => $documentId,
                        'completed_at' => $now,
                        'status' => 'completed',
                        'updated_at' => $now,
                    ]);
            });
        } catch (\Throwable $exception) {
            foreach ($created as $path) {
                $this->discardUnstoredSignature($path);
            }

            throw $exception;
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function publicView(object $case): array
    {
        $document = $this->completedEvaluationDocument($case);
        $view = $this->present($case);

        return [
            'available' => $document !== null,
            'dateFrom' => $view['dateFrom'] === '' ? '' : Carbon::parse($view['dateFrom'])->format('m-d-Y'),
            'dateTo' => $view['dateTo'] === '' ? '' : Carbon::parse($view['dateTo'])->format('m-d-Y'),
            'narrative' => $document === null ? '' : $view['narrative'],
            'employerName' => $view['employerPrintedName'],
            'employerTitle' => $view['employerTitle'],
            'employerSignedOn' => $view['employerSignedOn'],
            'studentName' => $view['studentName'],
            'studentSigned' => $document !== null,
            'studentSignedOn' => $document === null ? '' : $this->signedOnLabel((int) $case->tenant_id, (int) $case->id),
            'employerSigned' => $document !== null,
            'datesReady' => $document !== null,
            'evaluationPdf' => $document !== null,
        ];
    }

    /**
     * @return array{bytes: string, filename: string}
     */
    public function studentEvaluationFile(string $token): array
    {
        $link = $this->cases->openLink($token);
        abort_if($link === null, 404);
        $case = DB::table('i983_cases')->where('id', $link->case_id)->where('tenant_id', $link->tenant_id)->first();
        abort_if($case === null, 404);
        $document = $this->completedEvaluationDocument($case);
        abort_if($document === null, 404);
        $bytes = Storage::disk('local')->get((string) $document->file_path);
        abort_if(! is_string($bytes) || $bytes === '' || ! str_starts_with($bytes, '%PDF'), 404);
        $student = DB::table('i983_students')->where('tenant_id', $case->tenant_id)->where('case_id', $case->id)->first();
        $label = trim(trim((string) ($student->given_name ?? '')).' '.trim((string) ($student->surname ?? '')));

        if ($label === '') {
            $label = trim((string) $case->candidate_name);
        }

        $safe = trim((string) preg_replace('/[^A-Za-z0-9]+/', '_', $label), '_');

        return [
            'bytes' => $bytes,
            'filename' => 'I983_'.($safe === '' ? 'Student' : $safe).'_Final_Evaluation.pdf',
        ];
    }

    public function saveStudent(string $token, array $input, ?UploadedFile $signature): void
    {
        abort(404);
    }

    public function hasFinal(object $case): bool
    {
        return DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', I983Documents::FINAL_SIGNED)
            ->exists();
    }

    public function hasStoredPdf(object $case): bool
    {
        return $this->completedEvaluationDocument($case) !== null;
    }

    /**
     * @return array<string, mixed>
     */
    private function present(object $case): array
    {
        $caseId = (int) $case->id;
        $tenantId = (int) $case->tenant_id;
        $student = DB::table('i983_students')->where('tenant_id', $tenantId)->where('case_id', $caseId)->first();
        $employer = DB::table('i983_employers')->where('tenant_id', $tenantId)->where('case_id', $caseId)->first();
        $training = DB::table('i983_training_plans')->where('tenant_id', $tenantId)->where('case_id', $caseId)->first();
        $row = $this->row($tenantId, $caseId, self::FINAL);
        $optStart = $this->iso($student->opt_start ?? null);
        $optEnd = $this->iso($student->opt_end ?? null);
        $dateFrom = $row === null ? '' : $this->iso($row->date_from);
        $document = $this->completedEvaluationDocument($case);

        return [
            'caseId' => $caseId,
            'reference' => (string) $case->reference,
            'candidate' => (string) $case->candidate_name,
            'caseStatus' => (string) $case->status,
            'evaluationStatus' => $row === null ? 'pending' : $this->status($row),
            'studentName' => $this->sectionOneName($student),
            'employerName' => trim((string) ($employer->legal_name ?? '')),
            'supervisorName' => trim((string) ($training->official_name ?? '')),
            'supervisorTitle' => trim((string) ($training->official_title ?? '')),
            'optStart' => $optStart,
            'optEnd' => $optEnd,
            'employmentStart' => $optStart,
            'suggestedFrom' => $optStart !== '' ? $optStart : $this->suggestedFrom($tenantId, $caseId),
            'suggestedTo' => $optEnd,
            'dateFrom' => $dateFrom !== '' ? $dateFrom : $optStart,
            'dateTo' => $row === null ? '' : $this->iso($row->date_to),
            'relievingDate' => $row === null ? '' : $this->iso($row->student_signed_on ?? null),
            'narrative' => $row === null ? '' : trim((string) ($row->narrative ?? '')),
            'studentSigned' => $row !== null && $this->filled($row->student_signature_path),
            'employerSigned' => $row !== null && $this->filled($row->employer_signature_path),
            'documentId' => $document === null ? null : (int) $document->id,
            'finalStored' => $this->hasFinal($case),
            'evaluationStored' => $document !== null,
            'employerPrintedName' => $row === null ? '' : trim((string) ($row->employer_printed_name ?? '')),
            'employerTitle' => $row === null ? '' : trim((string) ($row->employer_title ?? '')),
            'employerSignedOn' => $row === null || $row->employer_signed_on === null ? '' : Carbon::parse($row->employer_signed_on)->format('m-d-Y'),
        ];
    }

    private function finalizedCase(User $actor, int $caseId): object
    {
        $case = $this->cases->managedCase($actor, $caseId);
        abort_if(! $this->hasFinal($case), 404);

        return $case;
    }

    private function row(int $tenantId, int $caseId, string $kind): ?object
    {
        return DB::table('i983_evaluations')
            ->where('tenant_id', $tenantId)
            ->where('case_id', $caseId)
            ->where('kind', $kind)
            ->first();
    }

    private function suggestedFrom(int $tenantId, int $caseId): string
    {
        $initial = DB::table('i983_evaluations')
            ->where('tenant_id', $tenantId)
            ->where('case_id', $caseId)
            ->where('kind', self::INITIAL)
            ->whereNotNull('completed_at')
            ->whereNotNull('date_to')
            ->first();

        if ($initial === null) {
            return '';
        }

        return Carbon::parse($initial->date_to)->addDay()->toDateString();
    }

    private function sectionOneName(?object $student): string
    {
        $surname = trim((string) ($student->surname ?? ''));
        $given = trim((string) ($student->given_name ?? ''));

        if ($surname === '') {
            return $given;
        }

        if ($given === '') {
            return $surname;
        }

        return $surname.', '.$given;
    }

    private function optionalDate(mixed $value, string $key): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (! is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1) {
            throw ValidationException::withMessages([
                $key => 'Enter a real date.',
            ]);
        }

        $parsed = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);

        if ($parsed === false || $parsed->format('Y-m-d') !== $value) {
            throw ValidationException::withMessages([
                $key => 'Enter a real date.',
            ]);
        }

        return $value;
    }

    private function relievingDate(mixed $value, string $from): string
    {
        $date = $this->optionalDate($value, 'relieving_date');

        if ($date === null) {
            throw ValidationException::withMessages([
                'relieving_date' => 'Enter the relieving date.',
            ]);
        }

        if ($from !== '' && $date < $from) {
            throw ValidationException::withMessages([
                'relieving_date' => 'The relieving date cannot be earlier than the evaluation start.',
            ]);
        }

        return $date;
    }

    private function assertRange(?string $from, ?string $to, string $optStart, string $optEnd): void
    {
        if ($from === null || $to === null || $from === '' || $to === '') {
            throw ValidationException::withMessages([
                'date_from' => 'Enter both the evaluation start and end dates.',
            ]);
        }

        if ($optStart === '' || $optEnd === '') {
            throw ValidationException::withMessages([
                'date_from' => 'Complete the candidate\'s STEM OPT start and end dates before saving an evaluation range.',
            ]);
        }

        $errors = [];

        if ($from < $optStart || $from > $optEnd) {
            $errors['date_from'] = 'The evaluation start must fall within the stored STEM OPT period, from '.$optStart.' through '.$optEnd.'.';
        }

        if ($to < $optStart || $to > $optEnd) {
            $errors['date_to'] = 'The evaluation end must fall within the stored STEM OPT period, from '.$optStart.' through '.$optEnd.'.';
        }

        if ($from > $to) {
            $errors['date_to'] = 'The evaluation end cannot be earlier than the start.';
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function status(object $row): string
    {
        return $this->statusFromParts(
            $this->iso($row->date_from ?? null) ?: null,
            $this->iso($row->date_to ?? null) ?: null,
            trim((string) ($row->narrative ?? '')),
            $row->completed_at ?? null,
            $row->document_id ?? null,
        );
    }

    private function statusFromParts(?string $from, ?string $to, string $narrative, mixed $completedAt, mixed $documentId): string
    {
        if ($completedAt !== null && $documentId !== null) {
            return 'completed';
        }

        if ($from !== null || $to !== null || $narrative !== '') {
            return 'in_progress';
        }

        return 'pending';
    }

    private function iso(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        return Carbon::parse($value)->toDateString();
    }

    /**
     * @return array{date_from: string, date_to: string, narrative: string, student_name: string, student_date: string, student_image: string, employer_name: string, employer_date: string, employer_image: string}|null
     */
    private function drawPayload(object $case, bool $storedSignatures): ?array
    {
        $row = $this->row((int) $case->tenant_id, (int) $case->id, self::FINAL);

        if ($row === null) {
            return null;
        }

        $narrative = trim((string) ($row->narrative ?? ''));
        $from = $this->iso($row->date_from ?? null);
        $to = $this->iso($row->date_to ?? null);
        $relieving = $this->iso($row->student_signed_on ?? null);

        if ($narrative === '' || $from === '' || $to === '' || $relieving === '') {
            return null;
        }

        $printedRelieving = Carbon::parse($relieving)->format('m-d-Y');

        if ($storedSignatures) {
            $studentName = trim((string) ($row->student_printed_name ?? ''));
            $employerName = trim((string) ($row->employer_printed_name ?? ''));
            $title = trim((string) ($row->employer_title ?? ''));

            if ($studentName === '' || $employerName === '' || $row->student_signed_on === null || $row->employer_signed_on === null || ! $this->filled($row->student_signature_path) || ! $this->filled($row->employer_signature_path)) {
                return null;
            }

            $studentImage = Storage::disk('local')->path((string) $row->student_signature_path);
            $employerImage = Storage::disk('local')->path((string) $row->employer_signature_path);
            $studentDate = $printedRelieving;
            $employerDate = $printedRelieving;
        } else {
            $student = $this->certifications->pdfPayload($case);
            $ready = $this->signatory->ready((int) $case->tenant_id);

            if ($student === null) {
                throw ValidationException::withMessages([
                    'form' => 'The stored student signature is missing, so no evaluation PDF was written.',
                ]);
            }

            $studentName = $student['printed_name'];
            $studentImage = $student['image'];
            $employerName = $ready['name'];
            $title = $ready['title'];
            $employerImage = $ready['path'];
            $studentDate = $printedRelieving;
            $employerDate = $printedRelieving;
        }

        if (! is_file($studentImage) || ! is_file($employerImage)) {
            throw ValidationException::withMessages([
                'form' => 'A stored evaluation signature is missing, so no PDF was written.',
            ]);
        }

        return [
            'date_from' => Carbon::parse($from)->format('m-d-Y'),
            'date_to' => Carbon::parse($to)->format('m-d-Y'),
            'narrative' => $narrative,
            'student_name' => $studentName,
            'student_date' => $studentDate,
            'student_image' => $studentImage,
            'employer_name' => $title === '' ? $employerName : $employerName.', '.$title,
            'employer_date' => $employerDate,
            'employer_image' => $employerImage,
        ];
    }

    /**
     * @return array{student_name: string, student_path: string, employer_name: string, employer_title: string, employer_path: string}
     */
    private function copySignatures(object $case): array
    {
        $student = $this->certifications->pdfPayload($case);

        if ($student === null) {
            throw ValidationException::withMessages([
                'form' => 'The stored student signature is missing, so no evaluation PDF was stored.',
            ]);
        }

        $studentBytes = file_get_contents($student['image']);

        if (! is_string($studentBytes) || $studentBytes === '') {
            throw ValidationException::withMessages([
                'form' => 'The stored student signature could not be copied.',
            ]);
        }

        $ready = $this->signatory->ready((int) $case->tenant_id);
        $extension = strtolower(pathinfo($ready['stored'], PATHINFO_EXTENSION));

        if (! in_array($extension, ['png', 'jpg', 'jpeg'], true)) {
            throw ValidationException::withMessages([
                'signature' => 'The stored employer signature could not be copied.',
            ]);
        }

        $employerBytes = file_get_contents($ready['path']);

        if (! is_string($employerBytes) || $employerBytes === '') {
            throw ValidationException::withMessages([
                'signature' => 'The stored employer signature could not be copied.',
            ]);
        }

        $studentPath = $this->signaturePath($case, 'student', 'png');
        $employerPath = $this->signaturePath($case, 'employer', $extension);
        Storage::disk('local')->put($studentPath, $studentBytes);
        Storage::disk('local')->put($employerPath, $employerBytes);

        return [
            'student_name' => $student['printed_name'] !== '' ? $student['printed_name'] : $this->sectionOneName(DB::table('i983_students')->where('case_id', $case->id)->first()),
            'student_path' => $studentPath,
            'employer_name' => $ready['name'],
            'employer_title' => $ready['title'],
            'employer_path' => $employerPath,
        ];
    }

    private function previewSource(object $case): string
    {
        $final = DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', I983Documents::FINAL_SIGNED)
            ->orderByDesc('id')
            ->value('file_path');
        $bytes = is_string($final) ? Storage::disk('local')->get($final) : null;

        if (! is_string($bytes) || ! str_starts_with($bytes, '%PDF')) {
            throw ValidationException::withMessages([
                'form' => 'The stored final I-983 is not available, so no preview was created.',
            ]);
        }

        return $bytes;
    }

    private function filled(mixed $value): bool
    {
        return is_string($value) && $value !== '';
    }

    private function signedOnLabel(int $tenantId, int $caseId): string
    {
        $signed = DB::table('i983_evaluations')
            ->where('tenant_id', $tenantId)
            ->where('case_id', $caseId)
            ->where('kind', self::FINAL)
            ->value('student_signed_on');

        return $signed === null || $signed === '' ? '' : Carbon::parse($signed)->format('m-d-Y');
    }

    private function lockedRow(int $tenantId, int $caseId): ?object
    {
        $query = DB::table('i983_evaluations')
            ->where('tenant_id', $tenantId)
            ->where('case_id', $caseId)
            ->where('kind', self::FINAL);

        if (DB::connection()->getDriverName() !== 'sqlite') {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function insertFinal(object $case, array $values, string $errorKey): void
    {
        try {
            DB::table('i983_evaluations')->insert([
                'tenant_id' => $case->tenant_id,
                'case_id' => $case->id,
                'kind' => self::FINAL,
                ...$values,
            ]);
        } catch (QueryException $exception) {
            if (! $this->duplicateEvaluation($exception)) {
                throw $exception;
            }

            throw ValidationException::withMessages([
                $errorKey => 'This evaluation was already saved. The existing record was not changed.',
            ]);
        }
    }

    private function duplicateEvaluation(QueryException $exception): bool
    {
        $state = (string) ($exception->errorInfo[0] ?? '');
        $message = $exception->getMessage();

        return in_array($state, ['23000', '23505'], true)
            && (str_contains($message, 'UNIQUE constraint failed') || str_contains($message, 'Duplicate entry'));
    }

    private function signaturePath(object $case, string $role, string $extension): string
    {
        return 'i983/'.$case->tenant_id.'/'.$case->id.'/evaluation-'.$role.'-'.bin2hex(random_bytes(16)).'.'.$extension;
    }

    private function discardUnstoredSignature(?string $path): void
    {
        if (! is_string($path) || preg_match('#^i983/\d+/\d+/evaluation-(student|employer)-[a-f0-9]{32}\.(png|jpe?g)$#', $path) !== 1) {
            return;
        }

        try {
            $stored = DB::table('i983_evaluations')
                ->where('student_signature_path', $path)
                ->orWhere('employer_signature_path', $path)
                ->exists();
        } catch (\Throwable) {
            $stored = false;
        }

        if (! $stored) {
            Storage::disk('local')->delete($path);
        }
    }

    private function completedEvaluationDocument(object $case): ?object
    {
        return DB::table('i983_documents')
            ->where('tenant_id', $case->tenant_id)
            ->where('case_id', $case->id)
            ->where('kind', I983Documents::EVALUATION_FINAL)
            ->orderByDesc('version')
            ->orderByDesc('id')
            ->first();
    }
}
