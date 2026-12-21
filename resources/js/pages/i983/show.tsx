import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { FileUpload } from '@/components/ui/file-upload';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SectionCard } from '@/components/hrms/section-card';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';

interface StudentInfo {
    surname: string;
    givenName: string;
    middleName: string;
    email: string;
    schoolRecommending: string;
    schoolDegree: string;
    sevisSchoolCode: string;
    dsoName: string;
    dsoEmail: string;
    dsoPhone: string;
    sevisId: string;
    optStart: string;
    optEnd: string;
    majorCip: string;
    degreeLevel: string;
    degreeAwardedOn: string;
    ead: string;
    homeStreet?: string;
    homeCity?: string;
    homeState?: string;
    homeZip?: string;
}

interface EmployerInfo {
    legalName: string;
    street: string;
    suite: string;
    website: string;
    city: string;
    state: string;
    zip: string;
    ein: string;
    employeeCount: string;
    naics: string;
    optHours: string;
    hourlyRate: string;
    salary: string;
    salaryFrequency: string;
    annualCompensation: string;
    otherCompensation: string;
    startDate: string;
    offerReleaseDate: string;
    finalizedAt: string;
}

interface TrainingInfo {
    studentName: string;
    employerName: string;
    siteName: string;
    siteAddress: string;
    workArrangement: string;
    officialName: string;
    officialTitle: string;
    officialEmail: string;
    officialPhone: string;
    studentRole: string;
    goals: string;
    oversight: string;
    measures: string;
    remarks: string;
    printedSiteAddress?: string;
    printsCandidateSite?: boolean;
}

interface Revision {
    field: string;
    actor: string;
    editor: string;
    previous: string;
    next: string;
    at: string;
}

interface Correction {
    reason: string;
    requestedAt: string;
}

interface DocumentVersion {
    id: number;
    kind: string;
    version: number;
    sha256: string;
    createdAt: string;
    createdBy: string;
    bytes: number;
    sourceDocumentId: number | null;
}

interface Signatory {
    name: string;
    title: string;
    hasImage: boolean;
}

const control = 'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';

const documentLabels: Record<string, string> = {
    student_snapshot: 'Student-submitted Version',
    hr_working: 'HR Working Version',
    final_signed: 'Final Signed Version',
    evaluation_final: 'Final Evaluation',
};
const lockedControl = `${control} bg-slate-50 text-slate-700`;

function usDate(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

    return match ? `${match[2]}-${match[3]}-${match[1]}` : '';
}

function derivedAnnual(hours: string, rate: string, current: string): string {
    if (hours.trim() === '' && rate.trim() === '') {
        return current;
    }

    const weekly = Number(hours);
    const hourly = Number(rate.replace(/,/g, ''));

    if (!Number.isInteger(weekly) || weekly <= 0 || !Number.isFinite(hourly) || hourly <= 0) {
        return '';
    }

    return ((Math.round(hourly * 100) * weekly * 52) / 100).toFixed(2);
}

function trainingPlanSaved(training: TrainingInfo): boolean {
    return [
        training.siteName,
        training.siteAddress,
        training.workArrangement,
        training.officialName,
        training.officialTitle,
        training.officialEmail,
        training.officialPhone,
        training.studentRole,
        training.goals,
        training.oversight,
        training.measures,
        training.remarks,
    ].some((value) => value.trim() !== '');
}

function arrangementLabel(value: string): string {
    if (value === 'remote') {
        return 'Remote';
    }
    if (value === 'on_site') {
        return 'On-site';
    }
    if (value === 'hybrid') {
        return 'Hybrid';
    }

    return value;
}

function trainingSummary(training: TrainingInfo): Array<[string, string]> {
    return [
        ['Student name', training.studentName],
        ['Employer name', training.employerName],
        ['Employer site name', training.siteName],
        ['Site address', training.printsCandidateSite ? (training.printedSiteAddress || 'Candidate address required') : training.siteAddress],
        ['Work arrangement', arrangementLabel(training.workArrangement)],
        ['Official name', training.officialName],
        ['Official title', training.officialTitle],
        ['Official email', training.officialEmail],
        ['Official phone', training.officialPhone],
        ['Student role', training.studentRole],
        ['Goals and objectives', training.goals],
        ['Employer oversight', training.oversight],
        ['Measures and assessments', training.measures],
        ['Additional remarks', training.remarks],
    ];
}

interface StudentCertification {
    latest: { version: number; printedName: string; certifiedOn: string; timezone: string } | null;
    history: Array<{ version: number; printedName: string; certifiedOn: string; timezone: string }>;
}

interface Workflow {
    stage: string;
    label: string;
    canGenerateFinal: boolean;
    blockers: string[];
    steps: Array<{ key: string; label: string; state: 'complete' | 'current' | 'pending' }>;
}

export default function I983Show({ workspace, case: record, student, employer, training, link, linkUrl, revisions = [], correction = null, documents = [], signatory = { name: '', title: '', hasImage: false }, canSign = false, canPreviewDraft = false, canEnterEvaluation = false, evaluationStored = false, studentCertification = { latest: null, history: [] }, workflow = { stage: 'student_submission', label: 'Student Submission', canGenerateFinal: false, blockers: [], steps: [] }, addressLayout = [], notice }: HrmsPageProps & {
    case: { id: number; reference: string; candidateName: string; candidateEmail: string; status: string; submittedAt: string };
    student: StudentInfo;
    employer: EmployerInfo;
    training: TrainingInfo;
    link: { active: boolean; expiresAt: string; revoked: boolean };
    linkUrl?: string;
    revisions?: Revision[];
    correction?: Correction | null;
    documents?: DocumentVersion[];
    signatory?: Signatory;
    canSign?: boolean;
    canPreviewDraft?: boolean;
    canEnterEvaluation?: boolean;
    evaluationStored?: boolean;
    studentCertification?: StudentCertification;
    workflow?: Workflow;
    addressLayout?: string[];
    notice?: string;
}) {
    const employerForm = useForm({
        legal_name: employer.legalName,
        street: employer.street,
        suite: employer.suite,
        website: employer.website,
        city: employer.city,
        state: employer.state,
        zip: employer.zip,
        ein: employer.ein,
        employee_count: employer.employeeCount,
        naics: employer.naics,
        opt_hours: employer.optHours,
        hourly_rate: employer.hourlyRate,
        salary_frequency: employer.salaryFrequency || 'year',
        annual_compensation: employer.annualCompensation,
        other_compensation: employer.otherCompensation,
        start_date: student.optStart.slice(0, 10),
        offer_release_date: employer.offerReleaseDate.slice(0, 10),
        regenerate_final: '',
        confirm: '',
    });
    const trainingForm = useForm({
        student_name: training.studentName,
        employer_name: training.employerName,
        site_name: training.siteName,
        site_address: training.siteAddress,
        work_arrangement: training.workArrangement,
        official_name: training.officialName,
        official_title: training.officialTitle,
        official_email: training.officialEmail,
        official_phone: training.officialPhone,
        student_role: training.studentRole,
        goals: training.goals,
        oversight: training.oversight,
        measures: training.measures,
        remarks: training.remarks,
    });
    const studentForm = useForm({
        surname: student.surname,
        given_name: student.givenName,
        middle_name: student.middleName,
        email: student.email,
        school_recommending: student.schoolRecommending,
        school_degree: student.schoolDegree,
        sevis_school_code: student.sevisSchoolCode,
        dso_name: student.dsoName,
        dso_email: student.dsoEmail,
        dso_phone: student.dsoPhone,
        sevis_id: student.sevisId,
        opt_start: student.optStart.slice(0, 10),
        opt_end: student.optEnd.slice(0, 10),
        major_cip: student.majorCip,
        degree_level: student.degreeLevel,
        degree_awarded_on: student.degreeAwardedOn.slice(0, 10),
        ead: student.ead,
        home_street: student.homeStreet ?? '',
        home_city: student.homeCity ?? '',
        home_state: student.homeState ?? '',
        home_zip: student.homeZip ?? '',
        student_role: training.studentRole,
        regenerate_final: '',
        confirm: '',
    });
    const correctionForm = useForm({ reason: '' });
    const signatureForm = useForm<{ signatory_name: string; signatory_title: string; signature: File | null }>({
        signatory_name: signatory.name,
        signatory_title: signatory.title,
        signature: null,
    });
    const finalForm = useForm({ confirm: false });
    const [editing, setEditing] = useState<string | null>(null);
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const [studentRegenerateOpen, setStudentRegenerateOpen] = useState(false);
    const hasFinal = record.status === 'finalized' || documents.some((document) => document.kind === 'final_signed');

    useEffect(() => {
        if (trainingForm.data.employer_name !== training.employerName) {
            trainingForm.setData('employer_name', training.employerName);
        }
        // useForm returns a new object on every render, so only the name values belong in the dependency list.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [training.employerName, trainingForm.data.employer_name]);

    useEffect(() => {
        const next = derivedAnnual(employerForm.data.opt_hours, employerForm.data.hourly_rate, employerForm.data.annual_compensation);
        if (next !== employerForm.data.annual_compensation) {
            employerForm.setData('annual_compensation', next);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [employerForm.data.opt_hours, employerForm.data.hourly_rate, employerForm.data.annual_compensation]);

    useEffect(() => {
        if (employerForm.errors.regenerate_final) {
            setRegenerateOpen(true);
        }
    }, [employerForm.errors.regenerate_final]);

    useEffect(() => {
        if (studentForm.errors.regenerate_final) {
            setStudentRegenerateOpen(true);
        }
    }, [studentForm.errors.regenerate_final]);

    function employerSectionChanged(): boolean {
        const pairs: Array<[string, string]> = [
            [employerForm.data.legal_name, employer.legalName],
            [employerForm.data.street, employer.street],
            [employerForm.data.suite, employer.suite],
            [employerForm.data.website, employer.website],
            [employerForm.data.city, employer.city],
            [employerForm.data.state, employer.state],
            [employerForm.data.zip, employer.zip],
            [employerForm.data.ein, employer.ein],
            [employerForm.data.employee_count, employer.employeeCount],
            [employerForm.data.naics, employer.naics],
            [employerForm.data.opt_hours, employer.optHours],
            [employerForm.data.hourly_rate, employer.hourlyRate],
            [employerForm.data.salary_frequency, employer.salaryFrequency || 'year'],
            [employerForm.data.annual_compensation, employer.annualCompensation],
            [employerForm.data.other_compensation, employer.otherCompensation],
            [employerForm.data.start_date, student.optStart.slice(0, 10)],
            [employerForm.data.offer_release_date, employer.offerReleaseDate.slice(0, 10)],
        ];

        return pairs.some(([next, stored]) => next.trim() !== stored.trim());
    }

    function saveEmployer(event: FormEvent) {
        event.preventDefault();

        if (hasFinal && employerSectionChanged()) {
            setRegenerateOpen(true);
            return;
        }

        employerForm.post(route('hrms.i983.employer', record.id), {
            onSuccess: () => setEditing(null),
        });
    }

    function confirmRegenerate() {
        employerForm.transform((data) => ({ ...data, regenerate_final: '1', confirm: '1' }));
        employerForm.post(route('hrms.i983.employer', record.id), {
            onFinish: () => employerForm.transform((data) => ({ ...data, regenerate_final: '', confirm: '' })),
            onSuccess: () => {
                setRegenerateOpen(false);
                setEditing(null);
            },
        });
    }

    function saveTraining(event: FormEvent) {
        event.preventDefault();
        trainingForm.post(route('hrms.i983.training', record.id), {
            onSuccess: () => setEditing(null),
        });
    }

    function studentSectionChanged(): boolean {
        const pairs: Array<[string, string]> = [
            [studentForm.data.surname, student.surname],
            [studentForm.data.given_name, student.givenName],
            [studentForm.data.middle_name, student.middleName],
            [studentForm.data.email, student.email],
            [studentForm.data.school_recommending, student.schoolRecommending],
            [studentForm.data.school_degree, student.schoolDegree],
            [studentForm.data.sevis_school_code, student.sevisSchoolCode],
            [studentForm.data.dso_name, student.dsoName],
            [studentForm.data.dso_email, student.dsoEmail],
            [studentForm.data.dso_phone, student.dsoPhone],
            [studentForm.data.sevis_id, student.sevisId],
            [studentForm.data.opt_start, student.optStart.slice(0, 10)],
            [studentForm.data.opt_end, student.optEnd.slice(0, 10)],
            [studentForm.data.major_cip, student.majorCip],
            [studentForm.data.degree_level, student.degreeLevel],
            [studentForm.data.degree_awarded_on, student.degreeAwardedOn.slice(0, 10)],
            [studentForm.data.ead, student.ead],
            [studentForm.data.home_street, student.homeStreet ?? ''],
            [studentForm.data.home_city, student.homeCity ?? ''],
            [studentForm.data.home_state, student.homeState ?? ''],
            [studentForm.data.home_zip, student.homeZip ?? ''],
            [studentForm.data.student_role, training.studentRole],
        ];

        return pairs.some(([next, stored]) => next.trim() !== stored.trim());
    }

    function saveStudent(event: FormEvent) {
        event.preventDefault();

        if (hasFinal && studentSectionChanged()) {
            setStudentRegenerateOpen(true);
            return;
        }

        studentForm.post(route('hrms.i983.student', record.id));
    }

    function confirmStudentRegenerate() {
        studentForm.transform((data) => ({ ...data, regenerate_final: '1', confirm: '1' }));
        studentForm.post(route('hrms.i983.student', record.id), {
            onFinish: () => studentForm.transform((data) => ({ ...data, regenerate_final: '', confirm: '' })),
            onSuccess: () => setStudentRegenerateOpen(false),
        });
    }

    function generateStudentPdf() {
        studentForm.post(route('hrms.i983.documents.student', record.id));
    }

    function requestCorrection(event: FormEvent) {
        event.preventDefault();
        correctionForm.post(route('hrms.i983.correction', record.id));
    }

    function saveSignature(event: FormEvent) {
        event.preventDefault();
        signatureForm.post(route('hrms.i983.signature.save'));
    }

    function generateFinal(event: FormEvent) {
        event.preventDefault();
        finalForm.post(route('hrms.i983.final', record.id));
    }

    function presentation(key: string): 'form' | 'summary' | 'later' {
        if (editing === key) {
            return 'form';
        }

        const step = workflow.steps.find((item) => item.key === key);

        if (step?.state === 'current') {
            if (key === 'training_plan' && trainingPlanSaved(training)) {
                return 'summary';
            }

            return 'form';
        }

        if (step?.state === 'complete') {
            return 'summary';
        }

        return 'later';
    }

    return (
        <HrmsLayout workspace={workspace}>
            <PageIntro title={record.reference} subtitle={`${record.candidateName} · ${record.candidateEmail} · ${workflow.label}`} />
            {notice && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
            <div className="mb-4"><Link className="text-sm font-medium text-blue-700" href={route('hrms.i983')}>Back to I-983 cases</Link></div>
            <ol className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
                {workflow.steps.map((step, index) => (
                    <li key={step.key} className={`rounded-xl border px-3 py-2 text-sm ${step.state === 'current' ? 'border-blue-700 bg-blue-50 text-blue-950' : step.state === 'complete' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-500'}`}>
                        <p className="text-[11px] font-semibold tracking-wide uppercase">{index + 1}. {step.state === 'current' ? 'Now' : step.state === 'complete' ? 'Done' : 'Later'}</p>
                        <p className="font-medium">{step.label}</p>
                    </li>
                ))}
            </ol>
            {canPreviewDraft && record.status !== 'finalized' && (
                <p className="mb-4 text-sm text-slate-600">
                    <a className="text-blue-700" href={route('hrms.i983.draft', record.id)} target="_blank" rel="noreferrer">Preview draft</a>
                    {' '}— DRAFT – NOT FOR SUBMISSION. This preview is not stored and does not apply the employer signature.
                </p>
            )}
            <div className="grid gap-4">
                <SectionCard title="1. Create Case">
                    <p className="text-sm text-slate-700">{record.candidateName} · {record.candidateEmail}</p>
                    <p className="mt-1 text-sm text-slate-500">This case is open. The student link is in the next step.</p>
                </SectionCard>
                {presentation('student_submission') === 'later' && <SectionCard title="2. Student Submission"><p className="text-sm text-slate-600">This step opens after Create Case.</p></SectionCard>}
                {presentation('student_submission') !== 'later' && (
                <div className="grid gap-4">
                <SectionCard title="2. Student Submission">
                    {record.submittedAt ? <p className="text-sm text-slate-700">Submitted {record.submittedAt}{studentCertification.latest ? ` · ${studentCertification.latest.printedName}` : ''}.</p> : null}
                    <p className={`${record.submittedAt ? 'mt-2 ' : ''}text-sm text-slate-600`}>{link.revoked ? 'The latest link is revoked.' : link.active ? `Active until ${link.expiresAt}.` : 'The latest link is expired.'} The link is not emailed. Head of Operations and HR can correct Section 1 and Student Role, then generate a new student-submitted PDF. You can also ask the student to correct the form. Goals stay shared. Employer fields stay on this page. Section 2 stays with the student.</p>
                    {linkUrl && <p className="mt-3 break-all rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-800">{linkUrl}</p>}
                    <div className="mt-3 flex flex-wrap gap-3">
                        <Link className="rounded-xl border border-slate-200 px-4 py-2 text-sm" href={route('hrms.i983.link.reissue', record.id)} method="post" as="button">Issue a new link</Link>
                        <Link className="rounded-xl border border-slate-200 px-4 py-2 text-sm" href={route('hrms.i983.link.revoke', record.id)} method="post" as="button">Revoke link</Link>
                    </div>
                </SectionCard>
                <form onSubmit={saveStudent}>
                    <SectionCard title="Section 1">
                        {record.submittedAt ? <p className="mb-3 text-sm text-slate-600">Submitted {record.submittedAt}. Saving a correction stores a new student-submitted PDF and keeps the earlier file. The student signature on Section 2 is not replaced.</p> : <p className="mb-3 text-sm text-slate-600">The student has not submitted Section 1 yet. You can correct a saved draft here. The student-submitted PDF is created after the student submits.</p>}
                        <div className="grid gap-3 md:grid-cols-2">
                            <label className="text-sm text-slate-700">Surname<input className={control} value={studentForm.data.surname} onChange={(event) => studentForm.setData('surname', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Given name<input className={control} value={studentForm.data.given_name} onChange={(event) => studentForm.setData('given_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Middle name<input className={control} value={studentForm.data.middle_name} onChange={(event) => studentForm.setData('middle_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Email<input className={control} value={studentForm.data.email} onChange={(event) => studentForm.setData('email', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">School recommending STEM OPT<input className={control} value={studentForm.data.school_recommending} onChange={(event) => studentForm.setData('school_recommending', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">School where STEM degree was earned<input className={control} value={studentForm.data.school_degree} onChange={(event) => studentForm.setData('school_degree', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">SEVIS school code<input className={control} value={studentForm.data.sevis_school_code} onChange={(event) => studentForm.setData('sevis_school_code', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">DSO name<input className={control} value={studentForm.data.dso_name} onChange={(event) => studentForm.setData('dso_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">DSO email<input className={control} value={studentForm.data.dso_email} onChange={(event) => studentForm.setData('dso_email', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">DSO phone<input className={control} value={studentForm.data.dso_phone} onChange={(event) => studentForm.setData('dso_phone', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Student SEVIS ID<input className={control} value={studentForm.data.sevis_id} onChange={(event) => studentForm.setData('sevis_id', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">STEM OPT start<input className={control} type="date" value={studentForm.data.opt_start} onChange={(event) => studentForm.setData('opt_start', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">STEM OPT end<input className={control} type="date" value={studentForm.data.opt_end} onChange={(event) => studentForm.setData('opt_end', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Qualifying major and CIP code<input className={control} value={studentForm.data.major_cip} onChange={(event) => studentForm.setData('major_cip', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Degree level
                                <select className={control} value={studentForm.data.degree_level} onChange={(event) => studentForm.setData('degree_level', event.target.value)}>
                                    <option value="">Select degree level</option>
                                    <option value="Bachelor">Bachelor</option>
                                    <option value="Master">Master</option>
                                    <option value="Doctorate">Doctorate</option>
                                </select>
                            </label>
                            <label className="text-sm text-slate-700">Degree award date<input className={control} type="date" value={studentForm.data.degree_awarded_on} onChange={(event) => studentForm.setData('degree_awarded_on', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Employment authorization number<input className={control} value={studentForm.data.ead} onChange={(event) => studentForm.setData('ead', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Work site street<input className={control} value={studentForm.data.home_street} onChange={(event) => studentForm.setData('home_street', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Work site city<input className={control} value={studentForm.data.home_city} onChange={(event) => studentForm.setData('home_city', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Work site state<input className={control} value={studentForm.data.home_state} onChange={(event) => studentForm.setData('home_state', event.target.value)} maxLength={2} /></label>
                            <label className="text-sm text-slate-700">Work site ZIP<input className={control} value={studentForm.data.home_zip} onChange={(event) => studentForm.setData('home_zip', event.target.value)} /></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Student role<textarea className={control} rows={4} value={studentForm.data.student_role} onChange={(event) => studentForm.setData('student_role', event.target.value)} /></label>
                        </div>
                        {Object.values(studentForm.errors).filter((message) => message && message !== studentForm.errors.regenerate_final).slice(0, 4).map((message) => <p key={message} className="mt-2 text-sm text-rose-700">{message}</p>)}
                        <div className="mt-3 flex flex-wrap gap-3">
                            <button className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white" type="submit" disabled={studentForm.processing}>{record.submittedAt ? 'Save Section 1 and generate student PDF' : 'Save Section 1'}</button>
                            {record.submittedAt && (
                                <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm" type="button" disabled={studentForm.processing} onClick={generateStudentPdf}>Generate student-submitted PDF</button>
                            )}
                        </div>
                    </SectionCard>
                </form>
                {record.submittedAt && (
                    <form onSubmit={requestCorrection}>
                        <SectionCard title="Request a student correction">
                            <p className="mb-3 text-sm text-slate-600">This unlocks Section 1 and Student Role for the student. Saving Section 1 here also corrects the stored student form.</p>
                            {correction && <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Open request from {correction.requestedAt}: {correction.reason}</p>}
                            <label className="text-sm text-slate-700">Reason<textarea className={control} rows={3} value={correctionForm.data.reason} onChange={(event) => correctionForm.setData('reason', event.target.value)} /></label>
                            {correctionForm.errors.reason && <p className="mt-2 text-sm text-rose-700">{correctionForm.errors.reason}</p>}
                            <button className="mt-3 rounded-xl border border-slate-200 px-4 py-2 text-sm" type="submit" disabled={correctionForm.processing}>Request correction</button>
                        </SectionCard>
                    </form>
                )}
                </div>
                )}
                {presentation('employer_information') === 'later' && <SectionCard title="3. Employer Information"><p className="text-sm text-slate-600">This step opens after the student submits Section 1 and Section 2.</p></SectionCard>}
                {presentation('employer_information') === 'summary' && (
                    <SectionCard title="3. Employer Information">
                        {addressLayout.length > 0 && <ul className="mb-3 space-y-1 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{addressLayout.map((message) => <li key={message}>{message}</li>)}</ul>}
                        <p className="text-sm text-slate-700">{employer.legalName || '—'} · {employer.city || '—'}, {employer.state || '—'} {employer.zip || ''}</p>
                        <p className="mt-1 text-sm text-slate-600">EIN {employer.ein || '—'} · {employer.optHours || '—'} hours · starts {usDate(student.optStart) || '—'} · offer letter {usDate(employer.offerReleaseDate) || '—'}</p>
                        <button className="mt-3 text-sm font-medium text-blue-700" type="button" onClick={() => setEditing('employer_information')}>Edit employer information</button>
                    </SectionCard>
                )}
                {presentation('employer_information') === 'form' && (
                <form onSubmit={saveEmployer}>
                    <SectionCard title="3. Employer Information">
                        {addressLayout.length > 0 && <ul className="mb-3 space-y-1 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{addressLayout.map((message) => <li key={message}>{message}</li>)}</ul>}
                        <p className="mb-3 text-sm text-slate-600">Legal name through annual salary are filled from the company record. Saving this section stores this I-983&apos;s snapshot and updates the company record used for the next I-983. An I-983 that already stored its own snapshot keeps that snapshot. Start Date of Employment is the STEM OPT From date. Other compensation stays on this I-983. <Link className="font-medium text-blue-700" href={route('hrms.company-settings')}>Edit the saved company record</Link></p>
                        <div className="grid gap-3 md:grid-cols-2">
                            <label className="text-sm text-slate-700">Legal employer name<input className={control} value={employerForm.data.legal_name} onChange={(event) => employerForm.setData('legal_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Website<input className={control} value={employerForm.data.website} onChange={(event) => employerForm.setData('website', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Street address<input className={control} value={employerForm.data.street} onChange={(event) => employerForm.setData('street', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Suite<input className={control} value={employerForm.data.suite} onChange={(event) => employerForm.setData('suite', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">City<input className={control} value={employerForm.data.city} onChange={(event) => employerForm.setData('city', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">State<input className={control} value={employerForm.data.state} onChange={(event) => employerForm.setData('state', event.target.value)} maxLength={2} /></label>
                            <label className="text-sm text-slate-700">ZIP<input className={control} value={employerForm.data.zip} onChange={(event) => employerForm.setData('zip', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">EIN<input className={control} value={employerForm.data.ein} onChange={(event) => employerForm.setData('ein', event.target.value)} autoComplete="off" /></label>
                            <label className="text-sm text-slate-700">Full-time employees in the U.S.<input className={control} value={employerForm.data.employee_count} onChange={(event) => employerForm.setData('employee_count', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">NAICS code<input className={control} value={employerForm.data.naics} onChange={(event) => employerForm.setData('naics', event.target.value)} /></label>
                            <p className="text-sm text-slate-600 md:col-span-2">OPT hours and the hourly rate calculate the annual salary for this company. Other compensation stays on this I-983.</p>
                            <label className="text-sm text-slate-700">OPT hours per week<input className={control} value={employerForm.data.opt_hours} onChange={(event) => employerForm.setData('opt_hours', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Hourly rate in U.S. dollars<input className={control} value={employerForm.data.hourly_rate} onChange={(event) => employerForm.setData('hourly_rate', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Pay frequency
                                <select className={control} value={employerForm.data.salary_frequency} onChange={(event) => employerForm.setData('salary_frequency', event.target.value)}>
                                    <option value="year">Per year</option>
                                    <option value="month">Per month</option>
                                    <option value="hour">Per hour</option>
                                </select>
                            </label>
                            <label className="text-sm text-slate-700">Annual salary in U.S. dollars<input className={lockedControl} readOnly value={employerForm.data.annual_compensation} /><span className="mt-1 block text-xs text-slate-500">Hourly rate × OPT hours per week × 52. A $20 rate and 25 hours is $26,000. This amount is printed in Section 3.</span></label>
                            <label className="text-sm text-slate-700">Start Date of Employment<input className={lockedControl} readOnly value={usDate(student.optStart)} /><span className="mt-1 block text-xs text-slate-500">Printed from the STEM OPT From date in Section 1. Students are not asked for a separate employment start date.</span></label>
                            <label className="text-sm text-slate-700">Offer letter release date<input className={control} type="date" value={employerForm.data.offer_release_date} onChange={(event) => employerForm.setData('offer_release_date', event.target.value)} /><span className="mt-1 block text-xs text-slate-500">Printed as the date on Section 2, Section 4, and Section 6 when the PDF is generated. Save this date before generating the PDF.</span></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Other compensation<textarea className={control} rows={2} value={employerForm.data.other_compensation} onChange={(event) => employerForm.setData('other_compensation', event.target.value)} /></label>
                        </div>
                        {employerForm.errors.employer && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.employer}</p>}
                        {employerForm.errors.street && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.street}</p>}
                        {employerForm.errors.suite && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.suite}</p>}
                        {employerForm.errors.city && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.city}</p>}
                        {employerForm.errors.state && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.state}</p>}
                        {employerForm.errors.zip && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.zip}</p>}
                        {employerForm.errors.opt_hours && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.opt_hours}</p>}
                        {employerForm.errors.hourly_rate && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.hourly_rate}</p>}
                        {employerForm.errors.annual_compensation && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.annual_compensation}</p>}
                        {employerForm.errors.salary && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.salary}</p>}
                        {employerForm.errors.offer_release_date && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.offer_release_date}</p>}
                        {employerForm.errors.regenerate_final && <p className="mt-2 text-sm text-rose-700">{employerForm.errors.regenerate_final}</p>}
                        <button className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white" type="submit" disabled={employerForm.processing}>Save employer information</button>
                    </SectionCard>
                </form>
                )}
                {presentation('training_plan') === 'later' && <SectionCard title="4. Training Plan"><p className="text-sm text-slate-600">This step opens after Employer Information is saved.</p></SectionCard>}
                {presentation('training_plan') === 'summary' && (
                    <SectionCard title="4. Training Plan">
                        <p className="mb-3 text-sm text-slate-600">Saved on this I-983. The record stays in place until you choose Edit training plan.</p>
                        <dl className="grid gap-3 md:grid-cols-2">
                            {trainingSummary(training).map(([labelText, value]) => (
                                <div key={labelText} className={value.length > 80 ? 'md:col-span-2' : undefined}>
                                    <dt className="text-xs uppercase tracking-wide text-slate-500">{labelText}</dt>
                                    <dd className="text-sm whitespace-pre-wrap text-slate-900">{value || '—'}</dd>
                                </div>
                            ))}
                        </dl>
                        <button className="mt-3 text-sm font-medium text-blue-700" type="button" onClick={() => setEditing('training_plan')}>Edit training plan</button>
                    </SectionCard>
                )}
                {presentation('training_plan') === 'form' && (
                <>
                <form onSubmit={saveTraining}>
                    <SectionCard title="4. Training Plan">
                        <p className="mb-3 text-sm text-slate-600">Student Name comes from Section 1. Employer Name comes from Section 3. Employer HR and the student can both complete Student Role. Goals and Objectives are shared. The training site is saved separately from the employer&apos;s registered address. Employer oversight and measures and assessments start from the company default. Changing them here updates this I-983 only. <Link className="font-medium text-blue-700" href={route('hrms.company-settings')}>Edit the company default</Link></p>
                        <div className="grid gap-3 md:grid-cols-2">
                            <label className="text-sm text-slate-700">Student name · student-owned, from Section 1<input className={lockedControl} readOnly value={trainingForm.data.student_name} /></label>
                            <label className="text-sm text-slate-700">Employer name · from Section 3<input className={lockedControl} readOnly value={training.employerName} /></label>
                            <label className="text-sm text-slate-700">Employer site name · employer-owned<input className={control} value={trainingForm.data.site_name} onChange={(event) => trainingForm.setData('site_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Site address · street, city, state, ZIP<input className={control} value={trainingForm.data.site_address} onChange={(event) => trainingForm.setData('site_address', event.target.value)} /><span className="mt-1 block text-xs text-slate-500">{trainingForm.data.work_arrangement === 'remote' ? 'This case is remote. The official Site Address is the candidate address from Section 1, not this employer site. This employer address stays on the case for on-site or hybrid training.' : 'Street, city, state, and ZIP of the training site. Do not copy the registered company address unless the student trains there.'}</span></label>
                            <label className="text-sm text-slate-700">Work arrangement
                                <select className={control} value={trainingForm.data.work_arrangement} onChange={(event) => trainingForm.setData('work_arrangement', event.target.value)}>
                                    <option value="">Select remote, on-site, or hybrid</option>
                                    <option value="remote">Remote</option>
                                    <option value="on_site">On-site</option>
                                    <option value="hybrid">Hybrid</option>
                                </select>
                            </label>
                            <label className="text-sm text-slate-700">Official name · from the company signatory<input className={control} value={trainingForm.data.official_name} onChange={(event) => trainingForm.setData('official_name', event.target.value)} /><span className="mt-1 block text-xs text-slate-500">Copied from the authorized company signatory. It is not the signed-in user. Changing it here changes only this I-983.</span></label>
                            <label className="text-sm text-slate-700">Official title · from the company signatory<input className={control} value={trainingForm.data.official_title} onChange={(event) => trainingForm.setData('official_title', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Official email · employer-owned<input className={control} value={trainingForm.data.official_email} onChange={(event) => trainingForm.setData('official_email', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Official phone · employer-owned<input className={control} value={trainingForm.data.official_phone} onChange={(event) => trainingForm.setData('official_phone', event.target.value)} /></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Student role<textarea className={control} rows={5} value={trainingForm.data.student_role} onChange={(event) => trainingForm.setData('student_role', event.target.value)} /><span className="mt-1 block text-xs text-slate-500">Describe the student&apos;s position and responsibilities, how the position relates to the qualifying STEM degree, and the technical knowledge and skills the student will apply and develop. Changes are kept in the training-plan history.</span></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Goals and objectives · shared<textarea className={control} rows={3} value={trainingForm.data.goals} onChange={(event) => trainingForm.setData('goals', event.target.value)} /></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Employer oversight · employer-owned<textarea className={control} rows={3} value={trainingForm.data.oversight} onChange={(event) => trainingForm.setData('oversight', event.target.value)} /></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Measures and assessments · employer-owned<textarea className={control} rows={3} value={trainingForm.data.measures} onChange={(event) => trainingForm.setData('measures', event.target.value)} /></label>
                            <label className="text-sm text-slate-700 md:col-span-2">Additional remarks · employer-owned<textarea className={control} rows={2} value={trainingForm.data.remarks} onChange={(event) => trainingForm.setData('remarks', event.target.value)} /></label>
                        </div>
                        {trainingForm.errors.official_email && <p className="mt-2 text-sm text-rose-700">{trainingForm.errors.official_email}</p>}
                        {trainingForm.errors.student_role && <p className="mt-2 text-sm text-rose-700">{trainingForm.errors.student_role}</p>}
                        {trainingForm.errors.student_name && <p className="mt-2 text-sm text-rose-700">{trainingForm.errors.student_name}</p>}
                        {trainingForm.errors.site_address && <p className="mt-2 text-sm text-rose-700">{trainingForm.errors.site_address}</p>}
                        {trainingForm.errors.work_arrangement && <p className="mt-2 text-sm text-rose-700">{trainingForm.errors.work_arrangement}</p>}
                        <div className="mt-3 flex flex-wrap gap-3">
                            <button className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white" type="submit" disabled={trainingForm.processing}>Save training plan</button>
                            {trainingPlanSaved(training) && (
                                <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm" type="button" onClick={() => { trainingForm.reset(); setEditing(null); }}>Cancel</button>
                            )}
                        </div>
                    </SectionCard>
                </form>
                </>
                )}
                {presentation('training_plan') !== 'later' && revisions.length > 0 && (
                    <SectionCard title="Training plan changes">
                        <ul className="space-y-3 text-sm text-slate-700">
                            {revisions.map((revision, index) => (
                                <li key={`${revision.field}-${revision.at}-${index}`}>
                                    <p>{revision.at} · {revision.editor} ({revision.actor}) changed {revision.field.replaceAll('_', ' ')}</p>
                                    <p className="text-slate-500">Previous: {revision.previous || '—'}</p>
                                    <p>New: {revision.next || '—'}</p>
                                </li>
                            ))}
                        </ul>
                    </SectionCard>
                )}
                {presentation('employer_certification') === 'later' && <SectionCard title="5. Employer Certification"><p className="text-sm text-slate-600">This step opens after the Training Plan is saved.</p></SectionCard>}
                {presentation('employer_certification') === 'summary' && (
                    <SectionCard title="5. Employer Certification">
                        <p className="text-sm text-slate-700">{signatory.name || '—'}, {signatory.title || '—'}. The signature image is saved for this company and is applied when the final PDF is generated.</p>
                        <button className="mt-3 text-sm font-medium text-blue-700" type="button" onClick={() => setEditing('employer_certification')}>Replace the saved signature</button>
                    </SectionCard>
                )}
                {presentation('employer_certification') === 'form' && (
                <form onSubmit={saveSignature}>
                    <SectionCard title="5. Employer Certification">
                        <p className="mb-3 text-sm text-slate-600">Upload the employer official&apos;s signature, name, and title. Saving this image does not sign an I-983. The image stays private to this company.</p>
                        {signatory.hasImage && <img alt="Uploaded employer signature" className="mb-3 h-16 rounded-lg border border-slate-200 bg-white p-2" src={route('hrms.i983.signature.show')} />}
                        <div className="grid gap-3 md:grid-cols-2">
                            <label className="text-sm text-slate-700">Signatory full name<input className={control} value={signatureForm.data.signatory_name} onChange={(event) => signatureForm.setData('signatory_name', event.target.value)} /></label>
                            <label className="text-sm text-slate-700">Official title<input className={control} value={signatureForm.data.signatory_title} onChange={(event) => signatureForm.setData('signatory_title', event.target.value)} /></label>
                            <div className="text-sm text-slate-700 md:col-span-2">Signature image (PNG or JPEG)<FileUpload className="mt-1.5" accept="image/png,image/jpeg" file={signatureForm.data.signature} hint="PNG or JPEG." error={signatureForm.errors.signature} onChange={(file) => signatureForm.setData('signature', file)} /></div>
                        </div>
                        {signatureForm.errors.signatory_name && <p className="mt-2 text-sm text-rose-700">{signatureForm.errors.signatory_name}</p>}
                        {signatureForm.errors.signatory_title && <p className="mt-2 text-sm text-rose-700">{signatureForm.errors.signatory_title}</p>}
                        {signatureForm.errors.signature && <p className="mt-2 text-sm text-rose-700">{signatureForm.errors.signature}</p>}
                        <button className="mt-3 rounded-xl border border-slate-200 px-4 py-2 text-sm" type="submit" disabled={signatureForm.processing}>Save signature</button>
                    </SectionCard>
                </form>
                )}
                {presentation('final_pdf') === 'later' && <SectionCard title="6. Generate Final PDF"><p className="text-sm text-slate-600">Generate Final PDF stores the final signed copy after the student submission and the HR working copy are complete.</p></SectionCard>}
                {presentation('final_pdf') !== 'later' && (
                <SectionCard title="6. Generate Final PDF">
                    <p className="mb-3 text-sm text-slate-600">The case keeps three PDFs: the original student submission, the latest HR working copy, and the final signed copy. Preview and download use those stored files. Nothing is emailed.</p>
                    <p className="mb-3 text-sm text-slate-600">{studentCertification.latest ? `Student Section 2 certification version ${studentCertification.latest.version}: ${studentCertification.latest.printedName}, ${studentCertification.latest.certifiedOn} (${studentCertification.latest.timezone}).${studentCertification.history.length > 1 ? ' Earlier certifications remain stored.' : ''}` : 'Section 2 stays blank until the student certifies it. HR cannot sign Section 2 for the student.'}</p>
                    {canSign && presentation('final_pdf') === 'form' && record.status !== 'finalized' && (
                        <form className="mb-4" onSubmit={generateFinal}>
                            <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={finalForm.data.confirm} onChange={(event) => finalForm.setData('confirm', event.target.checked)} /><span>I confirm this official is authorized to sign, and Section 1 through Section 6 are complete.</span></label>
                            {finalForm.errors.confirm && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.confirm}</p>}
                            {finalForm.errors.form && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.form}</p>}
                            {finalForm.errors.offer_release_date && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.offer_release_date}</p>}
                            {finalForm.errors.street && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.street}</p>}
                            {finalForm.errors.suite && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.suite}</p>}
                            {finalForm.errors.city && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.city}</p>}
                            {finalForm.errors.state && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.state}</p>}
                            {finalForm.errors.zip && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.zip}</p>}
                            {finalForm.errors.site_address && <p className="mt-2 text-sm text-rose-700">{finalForm.errors.site_address}</p>}
                            {addressLayout.length > 0 && <ul className="mt-2 space-y-1 text-sm text-rose-800">{addressLayout.map((message) => <li key={message}>{message}</li>)}</ul>}
                            {workflow.blockers.length > 0 && <ul className="mt-2 space-y-1 text-sm text-slate-600">{workflow.blockers.slice(0, 4).map((item) => <li key={item}>{item}</li>)}</ul>}
                            <button className="mt-3 w-full rounded-xl bg-teal-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-50" type="submit" disabled={finalForm.processing || !finalForm.data.confirm || !workflow.canGenerateFinal}>Generate Final PDF</button>
                        </form>
                    )}
                    {record.status === 'finalized' && <p className="mb-4 text-sm text-slate-600">The final PDF is stored below. Changing Section 1 or Section 3 asks you to regenerate it before the new information is saved.</p>}
                    {canEnterEvaluation && (
                        <p className="mb-4">
                            <Link className="inline-flex rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white" href={route('hrms.i983.evaluation', record.id)}>
                                {evaluationStored ? 'Edit Evaluation' : 'Enter Evaluation'}
                            </Link>
                        </p>
                    )}
                    {documents.length === 0 ? <p className="text-sm text-slate-600">No official PDF has been stored.</p> : (
                        <ul className="space-y-3 text-sm text-slate-700">
                            {documents.map((document) => (
                                <li key={document.id} className="rounded-xl border border-slate-200 px-3 py-2">
                                    <p>{documentLabels[document.kind] ?? document.kind}</p>
                                    <p className="text-slate-500">{document.createdAt} · Created by {document.createdBy}</p>
                                    <p className="break-all font-mono text-xs text-slate-600">SHA-256 {document.sha256}</p>
                                    <p className="mt-2 flex gap-3">
                                        <a className="text-blue-700" href={route('hrms.i983.documents.preview', [record.id, document.id])} target="_blank" rel="noreferrer">Preview</a>
                                        <a className="text-blue-700" href={route('hrms.i983.documents.download', [record.id, document.id])}>Download</a>
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
                )}
            </div>
            <Dialog open={regenerateOpen} onOpenChange={setRegenerateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Regenerate the final PDF?</DialogTitle>
                        <DialogDescription>Section 3 changed after the final PDF was generated. Regenerating stores a new final PDF from this employer information. The previous final PDF will no longer be the final version.</DialogDescription>
                    </DialogHeader>
                    {employerForm.errors.regenerate_final && <p className="text-sm text-rose-700">{employerForm.errors.regenerate_final}</p>}
                    <DialogFooter>
                        <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm" type="button" onClick={() => setRegenerateOpen(false)}>Cancel</button>
                        <button className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50" type="button" disabled={employerForm.processing} onClick={confirmRegenerate}>Regenerate final PDF</button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={studentRegenerateOpen} onOpenChange={setStudentRegenerateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Regenerate the final PDF?</DialogTitle>
                        <DialogDescription>Section 1 changed after the final PDF was generated. Regenerating stores a new student-submitted PDF and a new final PDF. The previous final PDF will no longer be the final version. Earlier student PDFs stay stored.</DialogDescription>
                    </DialogHeader>
                    {studentForm.errors.regenerate_final && <p className="text-sm text-rose-700">{studentForm.errors.regenerate_final}</p>}
                    <DialogFooter>
                        <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm" type="button" onClick={() => setStudentRegenerateOpen(false)}>Cancel</button>
                        <button className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50" type="button" disabled={studentForm.processing} onClick={confirmStudentRegenerate}>Regenerate final PDF</button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </HrmsLayout>
    );
}
