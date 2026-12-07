<?php

namespace App\Http\Controllers\Hrms;

use App\Http\Controllers\Controller;
use App\Services\Hrms\I983Cases;
use App\Services\Hrms\I983Evaluations;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class I983SubmissionController extends Controller
{
    public function __construct(
        private readonly I983Cases $cases,
        private readonly I983Evaluations $evaluations,
    ) {}

    public function show(Request $request, string $token): Response
    {
        $page = $this->cases->publicPage($token);
        abort_if($page === null, 404);

        return Inertia::render('i983/submit', [
            'token' => $token,
            'form' => $page,
            'notice' => $request->session()->get('status'),
        ]);
    }

    public function update(Request $request, string $token): RedirectResponse
    {
        if ($request->filled('fax')) {
            abort(404);
        }

        try {
            $this->cases->saveStudent($token, $request->except(['fax', 'submit']), $request->boolean('submit'));
        } catch (ValidationException $exception) {
            throw $exception->redirectTo($this->candidateFormUrl($token));
        }

        return $this->toCandidateForm($token)->with('status', $request->boolean('submit')
            ? 'Section 1 and your Section 2 certification are saved. Section 1 and Student Role are locked. You can still update Goals and Objectives. Employer fields stay with HR. This was not sent to a school or agency.'
            : 'Draft saved on this link. You can return with the same link until it expires.');
    }

    public function saveEvaluation(Request $request, string $token): RedirectResponse
    {
        if ($request->filled('fax')) {
            abort(404);
        }

        $signature = $request->file('signature');

        try {
            $this->evaluations->saveStudent(
                $token,
                $request->except(['fax', 'signature']),
                $signature instanceof UploadedFile ? $signature : null,
            );
        } catch (ValidationException $exception) {
            throw $exception->redirectTo($this->candidateFormUrl($token));
        }

        return $this->toCandidateForm($token)->with('status', $signature instanceof UploadedFile
            ? 'Your evaluation narrative and signature are saved.'
            : 'Your evaluation narrative is saved.');
    }

    public function preview(string $token): HttpResponse
    {
        return $this->pdf($this->cases->studentFinal($token), 'inline');
    }

    public function download(string $token): HttpResponse
    {
        return $this->pdf($this->cases->studentFinal($token), 'attachment');
    }

    public function previewEvaluation(string $token): HttpResponse
    {
        return $this->pdf($this->evaluations->studentEvaluationFile($token), 'inline');
    }

    public function downloadEvaluation(string $token): HttpResponse
    {
        return $this->pdf($this->evaluations->studentEvaluationFile($token), 'attachment');
    }

    public function signature(string $token): HttpResponse
    {
        $file = $this->cases->studentSignatureFile($token);
        abort_if($file === null, 404);

        return response($file['bytes'], 200, [
            'Content-Type' => 'image/png',
            'Content-Disposition' => 'inline; filename="student-signature.png"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    private function toCandidateForm(string $token): RedirectResponse
    {
        return redirect()->to($this->candidateFormUrl($token));
    }

    private function candidateFormUrl(string $token): string
    {
        return route('i983.submit.show', ['token' => $token]);
    }

    /**
     * @param  array{bytes: string, filename: string}  $file
     */
    private function pdf(array $file, string $disposition): HttpResponse
    {
        $filename = str_replace(['"', "\r", "\n"], '', $file['filename']);

        return response($file['bytes'], 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition.'; filename="'.$filename.'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
