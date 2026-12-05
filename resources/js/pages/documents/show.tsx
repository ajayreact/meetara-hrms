import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const areaClass = 'min-h-24 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]';

interface Version {
    id: number;
    category: string;
    status: string;
    reference: string;
    description: string;
    fileName: string;
    uploadedAt: string;
    reviewer: string;
    reviewedAt: string | null;
    note: string;
    replacesId: number | null;
    latest: boolean;
    preview: boolean;
}

export default function DocumentShowPage({
    workspace,
    employee,
    document,
    versions = [],
    canReview = false,
    notice,
}: HrmsPageProps & {
    employee: { id: number; name: string; code: string };
    document: Version;
    versions?: Version[];
    canReview?: boolean;
    notice?: string | null;
}) {
    const replacement = useForm({ note: '' });
    const preview = document.preview ? route('hrms.documents.preview', [employee.id, document.id]) : '';
    const image = /\.(jpe?g|png)$/i.test(document.fileName);
    const decide = (status: 'verified' | 'rejected', confirm: 'VERIFY' | 'REJECT', note: string) => {
        router.post(route('hrms.employees.documents.review', [employee.id, document.id]), { status, note, confirm });
    };

    return (
        <HrmsLayout workspace={workspace} title={document.category}>
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro
                    title={document.category}
                    subtitle={`${employee.name} · ${employee.code} · ${document.status}${document.latest ? ' · Latest version' : ''}`}
                    actions={<Button variant="outline" asChild><Link href={route('hrms.documents.employee', employee.id)}>Checklist</Link></Button>}
                />
                {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <SectionCard title="Preview">
                        {!document.preview || preview === '' ? <p className="text-sm text-[#64748b]">This file cannot be previewed.</p> : image ? (
                            <img className="max-h-96 max-w-full rounded-xl border border-[#e2e8f0]" alt="" src={preview} />
                        ) : (
                            <iframe className="h-96 w-full min-w-0 rounded-xl border border-[#e2e8f0]" title={document.category} src={preview} />
                        )}
                        <a className="mt-3 inline-flex text-sm font-medium text-[#2563eb] hover:underline" href={route('hrms.employees.documents.download', [employee.id, document.id])}>Download original</a>
                    </SectionCard>
                    <SectionCard title="Verification">
                        <dl className="grid gap-2 text-sm">
                            <Fact label="Uploaded" value={document.uploadedAt.slice(0, 16).replace('T', ' ')} />
                            <Fact label="Reference" value={document.reference || 'Not recorded'} />
                            <Fact label="Description" value={document.description || 'Not recorded'} />
                            <Fact label="Verified by" value={document.reviewer || 'Not reviewed'} />
                            <Fact label="Verification time" value={document.reviewedAt ? document.reviewedAt.slice(0, 16).replace('T', ' ') : 'Not reviewed'} />
                            <Fact label="HR remarks" value={document.note || 'None'} />
                        </dl>
                        {canReview && document.latest && document.status !== 'Verified' && (
                            <ReviewActions onDecide={decide} />
                        )}
                        {canReview && document.latest && (
                            <form className="mt-4 grid gap-2" onSubmit={(event) => { event.preventDefault(); replacement.post(route('hrms.documents.replacement', [employee.id, document.id])); }}>
                                <label className="grid gap-1.5 text-sm">
                                    <Label>Replacement reason</Label>
                                    <textarea className={areaClass} value={replacement.data.note} onChange={(event) => replacement.setData('note', event.target.value)} />
                                </label>
                                {replacement.errors.note && <p className="text-sm text-[#991b1b]">{replacement.errors.note}</p>}
                                <Button className="w-full sm:w-fit" variant="outline" type="submit">Request replacement</Button>
                            </form>
                        )}
                    </SectionCard>
                </div>
                <SectionCard title="Version history">
                    <ul className="grid gap-2 text-sm">
                        {versions.map((version) => (
                            <li key={version.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2">
                                <Link className="font-medium text-[#2563eb] hover:underline" href={route('hrms.documents.show', [employee.id, version.id])}>{version.latest ? 'Latest version' : `Version ${version.id}`}</Link>
                                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                    <DocumentStatus value={version.status} />
                                    <span>{version.uploadedAt.slice(0, 10)}{version.reviewer ? ` · ${version.reviewer}` : ''}{version.replacesId ? ` · Replaces ${version.replacesId}` : ''}</span>
                                </p>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            </div>
        </HrmsLayout>
    );
}

function DocumentStatus({ value }: { value: string }) {
    return <StatusBadge value={value} tone={value === 'Pending Verification' ? 'Pending' : value} />;
}

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-[#e2e8f0] px-3 py-2">
            <dt className="text-xs text-[#64748b]">{label}</dt>
            <dd className="mt-0.5 break-words text-sm text-[#0f172a]">{value}</dd>
        </div>
    );
}

function ReviewActions({ onDecide }: { onDecide: (status: 'verified' | 'rejected', confirm: 'VERIFY' | 'REJECT', note: string) => void }) {
    const [note, setNote] = useState('');

    return (
        <div className="mt-4 grid gap-2">
            <label className="grid gap-1.5 text-sm">
                <Label>Remarks</Label>
                <textarea className={areaClass} value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => onDecide('verified', 'VERIFY', note)}>Verify</Button>
                <Button type="button" variant="outline" onClick={() => onDecide('rejected', 'REJECT', note)}>Reject</Button>
            </div>
        </div>
    );
}
