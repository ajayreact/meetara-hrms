interface EvaluationForm {
    available: boolean;
    dateFrom: string;
    dateTo: string;
    narrative: string;
    studentName: string;
    studentSigned: boolean;
    studentSignedOn: string;
    employerSigned: boolean;
    employerName?: string;
    employerTitle?: string;
    employerSignedOn?: string;
    datesReady: boolean;
    evaluationPdf?: boolean;
}

export function StudentEvaluationPanel({ token, evaluation }: { token: string; evaluation: EvaluationForm }) {
    return (
        <section className="mx-auto mt-6 max-w-[860px] rounded-md border border-neutral-300 bg-white p-4">
            <h2 className="text-lg font-semibold text-neutral-950">Final evaluation</h2>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
                Your employer entered this final evaluation. You can view or download the completed PDF.
            </p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                    <dt className="text-neutral-500">Printed name</dt>
                    <dd className="font-medium">{evaluation.studentName === '' ? 'Not recorded in Section 1' : evaluation.studentName}</dd>
                </div>
                <div>
                    <dt className="text-neutral-500">Evaluation dates</dt>
                    <dd className="font-medium">{evaluation.datesReady ? `${evaluation.dateFrom} to ${evaluation.dateTo}` : 'Not recorded'}</dd>
                </div>
            </dl>
            {evaluation.narrative !== '' && <p className="mt-4 whitespace-pre-wrap text-sm text-neutral-900">{evaluation.narrative}</p>}
            {evaluation.evaluationPdf && (
                <p className="mt-3 flex flex-wrap gap-4 text-sm">
                    <a className="font-medium text-neutral-950 underline" href={`/i983/s/${token}/evaluation`}>View completed evaluation</a>
                    <a className="font-medium text-neutral-950 underline" href={`/i983/s/${token}/evaluation/download`}>Download completed evaluation</a>
                </p>
            )}
        </section>
    );
}
