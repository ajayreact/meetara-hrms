import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { useForm } from '@inertiajs/react';
import { FileText, UserX } from 'lucide-react';

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';
const areaClass = 'min-h-24 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]';

interface Category {
    key: string;
    name: string;
    group: string;
}

interface Item {
    id: number;
    category: string;
    categoryKey: string;
    status: string;
    reference: string;
    description: string;
    uploadedAt: string;
    note: string;
    latest: boolean;
    preview: boolean;
}

interface ChecklistItem {
    key: string;
    name: string;
    status: string;
}

export default function MyDocumentsPage({
    workspace,
    linked = false,
    employeeId = null,
    checklist = null,
    items = [],
    categories = [],
    notice,
}: HrmsPageProps & {
    linked?: boolean;
    employeeId?: number | null;
    checklist?: { percentage: number; items: ChecklistItem[] } | null;
    items?: Item[];
    categories?: Category[];
    notice?: string | null;
}) {
    const form = useForm<{ category: string; reference: string; description: string; file: File | null }>({
        category: categories[0]?.key ?? '',
        reference: '',
        description: '',
        file: null,
    });
    const latest = items.filter((item) => item.latest);
    const rejected = latest.filter((item) => item.status === 'Rejected').map((item) => item.categoryKey);

    return (
        <HrmsLayout workspace={workspace} title="My Documents">
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro title="My Documents" subtitle={checklist ? `${checklist.percentage}% of required documents are verified.` : 'Upload documents for HR verification.'} />
                {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
                {!linked ? (
                    <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                        <UserX className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
                        <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">Your login is not linked to an employee record.</p>
                    </div>
                ) : (
                    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                        <SectionCard title="Required documents">
                            {!checklist || checklist.items.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                                    <FileText className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
                                    <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">No documents are marked required.</p>
                                </div>
                            ) : (
                                <ul className="grid gap-2 text-sm">
                                    {checklist.items.map((item) => (
                                        <li key={item.key} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2">
                                            <span className="min-w-0 text-[#0f172a]">{item.name}</span>
                                            <DocumentStatus value={item.status} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionCard>
                        <SectionCard title="Upload">
                            <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); form.post(route('hrms.my-documents.store'), { forceFormData: true }); }}>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label>Category</Label>
                                    <select className={fieldClass} value={form.data.category} onChange={(event) => form.setData('category', event.target.value)}>
                                        {categories.map((category) => <option key={category.key} value={category.key}>{category.group} · {category.name}</option>)}
                                    </select>
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label>Reference number</Label>
                                    <Input value={form.data.reference} onChange={(event) => form.setData('reference', event.target.value)} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label>Description</Label>
                                    <textarea className={areaClass} value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label>File</Label>
                                    <FileUpload accept="application/pdf,image/png,image/jpeg" file={form.data.file} hint="PDF, PNG, or JPEG." error={form.errors.file} onChange={(file) => form.setData('file', file)} />
                                </label>
                                {form.errors.category && <p className="text-sm text-[#991b1b]">{form.errors.category}</p>}
                                <Button className="w-full sm:w-fit" type="submit" disabled={form.processing}>Upload</Button>
                                {rejected.includes(form.data.category) && <p className="text-xs text-[#64748b]">The current file was rejected. This upload becomes a new version.</p>}
                            </form>
                        </SectionCard>
                        <div className="min-w-0 lg:col-span-2">
                            <SectionCard title="My uploads">
                                {items.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                                        <FileText className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
                                        <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">No documents uploaded yet.</p>
                                    </div>
                                ) : (
                                    <ul className="grid gap-2 text-sm">
                                        {items.map((item) => (
                                            <li key={item.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2">
                                                <p className="font-medium text-[#0f172a]">{item.category}{item.latest ? '' : ' · earlier version'}</p>
                                                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                                                    <DocumentStatus value={item.status} />
                                                    <span>{item.uploadedAt.slice(0, 10)}{item.reference ? ` · ${item.reference}` : ''}</span>
                                                </p>
                                                {item.note && <p className="mt-1 text-xs text-[#64748b]">{item.note}</p>}
                                                {employeeId && (
                                                    <span className="mt-2 flex flex-wrap gap-3">
                                                        <a className="text-sm font-medium text-[#2563eb] hover:underline" href={route('hrms.employees.documents.download', [employeeId, item.id])}>Download</a>
                                                        {item.preview && <a className="text-sm font-medium text-[#2563eb] hover:underline" href={route('hrms.my-documents.preview', item.id)}>Preview</a>}
                                                    </span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </SectionCard>
                        </div>
                    </div>
                )}
            </div>
        </HrmsLayout>
    );
}

function DocumentStatus({ value }: { value: string }) {
    return <StatusBadge value={value} tone={value === 'Pending Verification' ? 'Pending' : value} />;
}
