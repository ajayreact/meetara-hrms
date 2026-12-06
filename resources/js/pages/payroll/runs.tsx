import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { PayrollNav } from '@/components/hrms/payroll-nav';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

interface RunRow {
    id: number;
    period: string;
    status: string;
    employees: number;
    gross: string;
    net: string;
}

const statuses = [
    { value: '', label: 'All' },
    { value: 'draft', label: 'Draft' },
    { value: 'calculated', label: 'Calculated' },
    { value: 'review', label: 'Awaiting review' },
    { value: 'under_review', label: 'Under review' },
    { value: 'approved', label: 'Approved' },
    { value: 'processed', label: 'Processed' },
];

const field = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function PayrollRuns({ workspace, runs = [], filter = '', year = null, month = null, canPrepare = false, notice, error }: HrmsPageProps & { runs?: RunRow[]; filter?: string; year?: number | null; month?: number | null; canPrepare?: boolean; notice?: string | null; error?: string | null }) {
    const form = useForm({ year: new Date().getFullYear(), month: new Date().getMonth() + 1 });
    const [filterYear, setFilterYear] = useState(year ? String(year) : '');
    const [filterMonth, setFilterMonth] = useState(month ? String(month) : '');
    const reviewing = filter === 'review';

    return (
        <HrmsLayout workspace={workspace} title={reviewing ? 'Payroll review' : 'Payroll runs'}>
            <div className="min-w-0">
            <PageIntro
                title={reviewing ? 'Payroll review' : 'Payroll runs'}
                subtitle={reviewing
                    ? 'Calculated runs and runs sent for review are listed here. Approval and processing remain blocked while statutory categories are unresolved.'
                    : 'Legacy payroll processing. These runs were calculated inside Veltrix HRMS. New monthly payroll is uploaded from Excel and is not calculated here.'}
            />
            <PayrollNav workspace={workspace} />
            {(notice || error) && <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>}
            <div className={`grid gap-4 ${canPrepare ? 'xl:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]' : ''}`}>
            {canPrepare && (
                <SectionCard title="Create a payroll run">
                    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); form.post('/payroll/runs'); }}>
                        <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="year">Year</Label><Input id="year" className={field} type="number" value={form.data.year} onChange={(event) => form.setData('year', Number(event.target.value))} /></label>
                        <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="month">Month</Label><Input id="month" className={field} type="number" min={1} max={12} value={form.data.month} onChange={(event) => form.setData('month', Number(event.target.value))} /></label>
                        <Button type="submit" disabled={form.processing}>{form.processing ? 'Working…' : 'Create payroll run'}</Button>
                    </form>
                </SectionCard>
            )}
                <SectionCard title="Company runs">
                    <form className="mb-4 flex flex-wrap items-end gap-3" onSubmit={(event) => {
                        event.preventDefault();
                        router.get('/payroll/runs', {
                            status: filter || undefined,
                            year: filterYear || undefined,
                            month: filterMonth || undefined,
                        }, { preserveState: true });
                    }}>
                        <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="filter-year">Year</Label><Input id="filter-year" className={field} type="number" value={filterYear} onChange={(event) => setFilterYear(event.target.value)} /></label>
                        <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="filter-month">Month</Label><Input id="filter-month" className={field} type="number" min={1} max={12} value={filterMonth} onChange={(event) => setFilterMonth(event.target.value)} /></label>
                        <Button type="submit" variant="outline">Filter</Button>
                    </form>
                    <div className="mb-4 flex flex-wrap gap-2">
                        {statuses.map((status) => (
                            <Link key={status.value || 'all'} href={status.value ? `/payroll/runs?status=${status.value}` : '/payroll/runs'} className={`rounded-full px-3 py-1 text-xs font-medium ${filter === status.value ? 'bg-[#2563eb] text-white' : 'border border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc] hover:text-[#2563eb]'}`}>{status.label}</Link>
                        ))}
                    </div>
                    {runs.length === 0 ? <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-8 text-center text-sm text-[#64748b]">{reviewing ? 'No payroll runs are awaiting review.' : 'No payroll runs yet. Creating a run happens only from the form.'}</p> : (
                        <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead className="bg-[#f8fafc] text-xs font-medium text-[#64748b]"><tr><th className="px-3 py-3">Period</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Employees</th><th className="px-3 py-3">Gross</th><th className="px-3 py-3">Net</th></tr></thead>
                                <tbody>
                                    {runs.map((run) => (
                                        <tr key={run.id} className="border-t border-[#e2e8f0] hover:bg-[#f8fafc]">
                                            <td className="px-3 py-3"><Link href={`/payroll/runs/${run.id}`} className="font-medium text-[#2563eb] hover:underline">{run.period}</Link></td>
                                            <td className="px-3 py-3"><StatusBadge value={run.status} /></td>
                                            <td className="px-3 py-3 text-[#0f172a]">{run.employees}</td>
                                            <td className="px-3 py-3 text-[#0f172a]">{run.employees > 0 ? run.gross : 'Not calculated'}</td>
                                            <td className="px-3 py-3 text-[#0f172a]">{run.status === 'Processed' ? run.net : run.employees > 0 ? 'Not finalized' : 'Not calculated'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionCard>
            </div>
            </div>
        </HrmsLayout>
    );
}
