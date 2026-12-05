import { DataTable, bodyCell, bodyRow, headCell } from '@/components/hrms/data-table';
import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, router, useForm } from '@inertiajs/react';
import { CircleCheck, CircleX, Clock, FileText, FileWarning, Users } from 'lucide-react';

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

interface Category {
    key: string;
    name: string;
    group: string;
    groupKey: string;
    required: boolean;
    active: boolean;
}

interface DocumentRow {
    id: number;
    employeeId: number;
    employee: string;
    department: string | null;
    category: string;
    status: string;
    uploadedAt: string;
}

interface Checklist {
    employeeId: number;
    name: string;
    code: string;
    percentage: number;
    complete: boolean;
    missing: number;
    pending: number;
    rejected: number;
}

export default function DocumentsPage({
    workspace,
    summary,
    filters,
    employees = [],
    categories = [],
    groups = {},
    documents = [],
    queue = [],
    checklists = [],
    notice,
}: HrmsPageProps & {
    summary: { total: number; pending: number; verified: number; rejected: number; missing: number; incompleteEmployees: number };
    filters: { employee: number | null; department: number | null; category: string; status: string };
    employees?: { id: number; name: string; department: string | null; departmentId: number | null }[];
    categories?: Category[];
    groups?: Record<string, string>;
    documents?: DocumentRow[];
    queue?: DocumentRow[];
    checklists?: Checklist[];
    notice?: string | null;
}) {
    const departments = employees.filter((employee, index) => employee.departmentId && employees.findIndex((item) => item.departmentId === employee.departmentId) === index);
    const incomplete = checklists.filter((item) => !item.complete);

    return (
        <HrmsLayout workspace={workspace} title="Documents">
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro
                    title="Documents"
                    subtitle="Company document submissions and verification."
                    actions={<Button variant="outline" asChild><Link href={route('hrms.documents')}>Clear filters</Link></Button>}
                />
                {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <MetricCard icon={FileText} tone="blue" label="Total documents" value={String(summary.total)} />
                    <MetricCard icon={Clock} tone="orange" label="Pending verification" value={String(summary.pending)} />
                    <MetricCard icon={CircleCheck} tone="green" label="Verified documents" value={String(summary.verified)} />
                    <MetricCard icon={CircleX} tone="red" label="Rejected documents" value={String(summary.rejected)} />
                    <MetricCard icon={FileWarning} tone="orange" label="Missing required documents" value={String(summary.missing)} />
                    <MetricCard icon={Users} tone="red" label="Incomplete submissions" value={String(summary.incompleteEmployees)} />
                </div>
                <SectionCard title="Filters">
                    <form className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={(event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        router.get(route('hrms.documents'), {
                            employee: String(data.get('employee') ?? ''),
                            department: String(data.get('department') ?? ''),
                            category: String(data.get('category') ?? ''),
                            status: String(data.get('status') ?? ''),
                        }, { preserveState: true });
                    }}>
                        <label className="grid min-w-0 gap-1.5 text-sm">
                            <Label>Employee</Label>
                            <select className={fieldClass} name="employee" defaultValue={filters.employee ?? ''}>
                                <option value="">All employees</option>
                                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
                            </select>
                        </label>
                        <label className="grid min-w-0 gap-1.5 text-sm">
                            <Label>Department</Label>
                            <select className={fieldClass} name="department" defaultValue={filters.department ?? ''}>
                                <option value="">All departments</option>
                                {departments.map((employee) => <option key={employee.departmentId} value={employee.departmentId ?? ''}>{employee.department}</option>)}
                            </select>
                        </label>
                        <label className="grid min-w-0 gap-1.5 text-sm">
                            <Label>Document category</Label>
                            <select className={fieldClass} name="category" defaultValue={filters.category}>
                                <option value="">All categories</option>
                                {categories.map((category) => <option key={category.key} value={category.key}>{category.name}</option>)}
                            </select>
                        </label>
                        <label className="grid min-w-0 gap-1.5 text-sm">
                            <Label>Verification status</Label>
                            <select className={fieldClass} name="status" defaultValue={filters.status}>
                                <option value="">All statuses</option>
                                <option>Pending Verification</option>
                                <option>Verified</option>
                                <option>Rejected</option>
                            </select>
                        </label>
                        <Button className="w-full sm:w-fit" type="submit">Apply filters</Button>
                    </form>
                </SectionCard>
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <SectionCard title="Verification queue">
                        {queue.length === 0 ? <Empty icon={Clock} message="No documents are waiting for verification." /> : <DocumentTable rows={queue} />}
                    </SectionCard>
                    <SectionCard title="Incomplete submissions">
                        {incomplete.length === 0 ? <Empty icon={CircleCheck} message="Every employee has the required documents verified." /> : (
                            <ul className="grid gap-2">
                                {incomplete.map((item) => (
                                    <li key={item.employeeId} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm">
                                        <Link className="min-w-0 font-medium text-[#2563eb] hover:underline" href={route('hrms.documents.employee', item.employeeId)}>{item.name}</Link>
                                        <span className="shrink-0 text-[#64748b]">{item.percentage}% · {item.missing} missing</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                </div>
                <SectionCard title="Latest documents">
                    {documents.length === 0 ? <Empty icon={FileText} message="No documents match these filters." /> : <DocumentTable rows={documents} />}
                </SectionCard>
                <CategoryEditor categories={categories} groups={groups} />
            </div>
        </HrmsLayout>
    );
}

function DocumentStatus({ value }: { value: string }) {
    return <StatusBadge value={value} tone={value === 'Pending Verification' ? 'Pending' : value} />;
}

function DocumentTable({ rows }: { rows: DocumentRow[] }) {
    return (
        <DataTable>
            <thead>
                <tr>
                    <th className={headCell}>Employee</th>
                    <th className={headCell}>Category</th>
                    <th className={headCell}>Status</th>
                    <th className={headCell}>Department</th>
                    <th className={headCell}>Uploaded</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.id} className={bodyRow}>
                        <td className={bodyCell}>
                            <Link className="font-medium text-[#2563eb] hover:underline" href={route('hrms.documents.show', [row.employeeId, row.id])}>{row.employee}</Link>
                        </td>
                        <td className={bodyCell}>{row.category}</td>
                        <td className={bodyCell}><DocumentStatus value={row.status} /></td>
                        <td className={bodyCell}>{row.department || 'No department'}</td>
                        <td className={bodyCell}>{row.uploadedAt.slice(0, 10)}</td>
                    </tr>
                ))}
            </tbody>
        </DataTable>
    );
}

function Empty({ icon: Icon, message }: { icon: typeof FileText; message: string }) {
    return (
        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
            <Icon className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">{message}</p>
        </div>
    );
}

function CategoryEditor({ categories, groups }: { categories: Category[]; groups: Record<string, string> }) {
    const form = useForm({
        categories: categories.map((category) => ({ key: category.key, name: category.name, required: category.required ? 1 : 0, active: category.active ? 1 : 0 })),
    });
    const added = useForm({ name: '', group: 'other' });

    return (
        <div className="grid gap-4">
            <SectionCard title="Document categories">
                <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); form.post(route('hrms.documents.categories')); }}>
                    <ul className="grid gap-2">
                        {form.data.categories.map((category, index) => (
                            <li key={category.key} className="grid grid-cols-1 gap-2 rounded-lg border border-[#e2e8f0] px-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
                                <Input value={category.name} onChange={(event) => form.setData('categories', form.data.categories.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} />
                                <label className="text-sm text-[#334155]"><input className="mr-2" type="checkbox" checked={category.required === 1} onChange={(event) => form.setData('categories', form.data.categories.map((item, itemIndex) => itemIndex === index ? { ...item, required: event.target.checked ? 1 : 0 } : item))} />Required</label>
                                <label className="text-sm text-[#334155]"><input className="mr-2" type="checkbox" checked={category.active === 1} onChange={(event) => form.setData('categories', form.data.categories.map((item, itemIndex) => itemIndex === index ? { ...item, active: event.target.checked ? 1 : 0 } : item))} />Active</label>
                            </li>
                        ))}
                    </ul>
                    <Button className="w-full sm:w-fit" type="submit" disabled={form.processing}>Save categories</Button>
                </form>
            </SectionCard>
            <SectionCard title="Add a category">
                <form className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end" onSubmit={(event) => { event.preventDefault(); added.post(route('hrms.documents.categories.add')); }}>
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Name</Label>
                        <Input value={added.data.name} onChange={(event) => added.setData('name', event.target.value)} />
                    </label>
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Group</Label>
                        <select className={fieldClass} value={added.data.group} onChange={(event) => added.setData('group', event.target.value)}>
                            {Object.entries(groups).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                    </label>
                    <Button className="w-full sm:w-fit" variant="outline" type="submit" disabled={added.processing}>Add category</Button>
                </form>
            </SectionCard>
        </div>
    );
}
