import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import type { HrmsPageProps } from '@/types/hrms';
import { Link } from '@inertiajs/react';
import { CircleCheck, ClipboardList, Clock, FileText, TriangleAlert } from 'lucide-react';

interface ChecklistItem {
    key: string;
    name: string;
    status: string;
    documentId: number | null;
}

interface Version {
    id: number;
    category: string;
    status: string;
    uploadedAt: string;
    latest: boolean;
    fileName: string;
}

export default function EmployeeDocumentsPage({
    workspace,
    employee,
    checklist,
    items = [],
}: HrmsPageProps & {
    employee: { id: number; name: string; code: string; department: string | null };
    checklist: { percentage: number; required: number; verified: number; missing: number; pending: number; rejected: number; items: ChecklistItem[] };
    items?: Version[];
}) {
    return (
        <HrmsLayout workspace={workspace} title={`${employee.name} documents`}>
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro
                    title={employee.name}
                    subtitle={`${employee.code} · ${employee.department || 'No department'} · ${checklist.percentage}% complete`}
                    actions={<Button variant="outline" asChild><Link href={route('hrms.documents')}>All documents</Link></Button>}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard icon={ClipboardList} tone="blue" label="Required" value={String(checklist.required)} />
                    <MetricCard icon={CircleCheck} tone="green" label="Verified" value={String(checklist.verified)} />
                    <MetricCard icon={Clock} tone="orange" label="Pending" value={String(checklist.pending)} />
                    <MetricCard icon={TriangleAlert} tone="red" label="Missing or rejected" value={`${checklist.missing} / ${checklist.rejected}`} />
                </div>
                <SectionCard title="Required document checklist">
                    {checklist.items.length === 0 ? <Empty icon={ClipboardList} message="No document categories are marked required." /> : (
                        <ul className="grid gap-2">
                            {checklist.items.map((item) => (
                                <li key={item.key} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm">
                                    <span className="min-w-0 text-[#0f172a]">{item.name}</span>
                                    {item.documentId ? (
                                        <Link className="shrink-0" href={route('hrms.documents.show', [employee.id, item.documentId])}><DocumentStatus value={item.status} /></Link>
                                    ) : (
                                        <DocumentStatus value={item.status} />
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
                <SectionCard title="Uploaded documents">
                    {items.length === 0 ? <Empty icon={FileText} message="No documents have been uploaded." /> : (
                        <ul className="grid gap-2">
                            {items.map((item) => (
                                <li key={item.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2">
                                    <Link className="font-medium text-[#2563eb] hover:underline" href={route('hrms.documents.show', [employee.id, item.id])}>{item.category}</Link>
                                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                        <DocumentStatus value={item.status} />
                                        <span>{item.uploadedAt.slice(0, 10)}{item.latest ? ' · Latest version' : ' · Earlier version'}</span>
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>
        </HrmsLayout>
    );
}

function DocumentStatus({ value }: { value: string }) {
    return <StatusBadge value={value} tone={value === 'Pending Verification' ? 'Pending' : value} />;
}

function Empty({ icon: Icon, message }: { icon: typeof FileText; message: string }) {
    return (
        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
            <Icon className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">{message}</p>
        </div>
    );
}
