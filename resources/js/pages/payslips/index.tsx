import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { PayrollNav } from '@/components/hrms/payroll-nav';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface PayslipRow {
    id: number;
    employee: string;
    code: string;
    period: string;
    currency: string | null;
    gross: string;
    deductions: string;
    deductionsConfigured: boolean;
    net: string;
    paymentStatus: string;
    generatedAt: string | null;
}

interface Filters {
    year: number | null;
    month: number | null;
    search: string;
}

const field = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function PayslipsPage({ workspace, payslips = [], filters = { year: null, month: null, search: '' }, canDownloadAll = false, notice, error }: HrmsPageProps & { payslips?: PayslipRow[]; filters?: Filters; canDownloadAll?: boolean; notice?: string | null; error?: string | null }) {
    const mine = workspace.role === 'employee' || workspace.role === 'team_lead';
    const [year, setYear] = useState(filters.year ?? new Date().getFullYear());
    const [month, setMonth] = useState(filters.month ?? new Date().getMonth() + 1);
    const [search, setSearch] = useState(filters.search ?? '');
    const archive = `/payslips/archive?year=${year}&month=${month}`;

    return (
        <HrmsLayout workspace={workspace} title={mine ? 'My Payslips' : 'Payslips'}>
            <div className="min-w-0">
            <PageIntro title={mine ? 'My Payslips' : 'Payslips'} subtitle={mine ? 'Download the payslips generated for your employee record.' : 'Payslips are created from a confirmed payroll import. Salary records are not changed, and no payment is sent from here.'} />
            {!mine && <PayrollNav workspace={workspace} />}
            {(notice || error) && <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>}
            <SectionCard title={mine ? 'Available payslips' : 'Generated payslips'}>
                <form className="mb-4 flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); router.get('/payslips', { year, month, search }, { preserveState: true }); }}>
                    <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="payslip-year">Year</Label><Input id="payslip-year" className={field} type="number" value={year} onChange={(event) => setYear(Number(event.target.value))} /></label>
                    <label className="grid w-full min-w-0 gap-1 text-sm text-[#0f172a] sm:w-28"><Label htmlFor="payslip-month">Month</Label><Input id="payslip-month" className={field} type="number" min={1} max={12} value={month} onChange={(event) => setMonth(Number(event.target.value))} /></label>
                    {!mine && <label className="grid w-full min-w-0 basis-full gap-1 text-sm text-[#0f172a] sm:basis-auto sm:flex-1 sm:min-w-56"><Label htmlFor="payslip-search">Employee</Label><Input id="payslip-search" className={field} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or employee ID" /></label>}
                    <Button type="submit">Show payslips</Button>
                    {canDownloadAll && <Button asChild variant="outline"><a href={archive}>Download all</a></Button>}
                </form>
                {payslips.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-8 text-center text-sm text-[#64748b]">
                        {mine ? 'No processed payslip is available for your employee record.' : 'No processed payslips match this period. Payslips appear after a payroll run is processed.'}
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                        <table className="w-full min-w-[720px] text-left text-sm">
                            <thead className="bg-[#f8fafc] text-xs font-medium text-[#64748b]"><tr>{!mine && <th className="px-3 py-3">Employee ID</th>}{!mine && <th className="px-3 py-3">Employee</th>}<th className="px-3 py-3">Period</th><th className="px-3 py-3">Generated</th><th className="px-3 py-3">Net</th><th className="px-3 py-3">Payment</th><th className="px-3 py-3">Actions</th></tr></thead>
                            <tbody>
                                {payslips.map((payslip) => (
                                    <tr key={payslip.id} className="border-t border-[#e2e8f0]">
                                        {!mine && <td className="px-3 py-3 text-[#0f172a]">{payslip.code}</td>}
                                        {!mine && <td className="px-3 py-3 text-[#0f172a]">{payslip.employee}</td>}
                                        <td className="px-3 py-3 text-[#0f172a]">{payslip.period}</td>
                                        <td className="px-3 py-3 text-[#334155]">{payslip.generatedAt ?? '—'}</td>
                                        <td className="px-3 py-3 whitespace-nowrap text-[#0f172a]">{payslip.currency ?? ''} {payslip.net}</td>
                                        <td className="px-3 py-3"><StatusBadge value={payslip.paymentStatus} /></td>
                                        <td className="px-3 py-3 whitespace-nowrap">
                                            <div className="flex flex-wrap gap-2">
                                                <Button asChild size="sm" variant="outline"><Link href={`/payslips/${payslip.id}`}>View</Link></Button>
                                                <Button asChild size="sm"><a href={`/payslips/${payslip.id}/pdf`}>Download PDF</a></Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </SectionCard>
            </div>
        </HrmsLayout>
    );
}
