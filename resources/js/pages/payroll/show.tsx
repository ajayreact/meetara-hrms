import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { PayrollNav } from '@/components/hrms/payroll-nav';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { HrmsPageProps } from '@/types/hrms';
import { useForm } from '@inertiajs/react';
import { Receipt, Users, Wallet } from 'lucide-react';
import { useState } from 'react';

interface Warning { level: string; message: string }
interface Item {
    id: number;
    employee: string;
    code: string;
    department: string;
    designation: string;
    payrollStatus: string;
    payslipStatus: string;
    currency: string | null;
    basic: string;
    hra: string;
    special: string;
    pf: string;
    esi: string;
    tds: string;
    lop: string;
    gross: string;
    deductions: string;
    net: string;
    workingDays: string;
    presentDays: string;
    leaveDays: string;
}
interface StatutoryItem { key: string; label: string; state: string; action: string }
interface StatutoryReadiness { ready: boolean; approvalBlocked: boolean; processingBlocked: boolean; items: StatutoryItem[] }
interface Member { name: string; code: string; reason: string }
interface Membership { source: string; included: Member[]; excluded: Member[] }
interface Totals { reliable: boolean; currency: string | null; employees: number; gross: string | null; net: string | null; note: string }
interface RunDetail {
    id: number;
    period: string;
    status: string;
    rawStatus: string;
    legacy?: boolean;
    warnings: Warning[];
    membership: Membership;
    totals: Totals | null;
    blocked: boolean;
    statutory: StatutoryReadiness;
    deductionsConfigured: boolean;
    reviewNote: string | null;
    items: Item[];
    history: { action: string; note: string | null; at: string }[];
}

const field = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function PayrollShow({ workspace, run, canPrepare = false, canProcess = false, canApprove = false, notice, error }: HrmsPageProps & { run: RunDetail; canPrepare?: boolean; canProcess?: boolean; canApprove?: boolean; notice?: string | null; error?: string | null }) {
    const note = useForm({ note: '', confirm: '' });
    const [confirmProcess, setConfirmProcess] = useState(false);
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('all');
    const [status, setStatus] = useState('all');
    const departments = [...new Set(run.items.map((item) => item.department).filter(Boolean))];
    const rows = run.items.filter((item) => {
        const haystack = `${item.employee} ${item.code}`.toLowerCase();
        return (query.trim() === '' || haystack.includes(query.trim().toLowerCase()))
            && (department === 'all' || item.department === department)
            && (status === 'all' || item.payrollStatus === status || item.payslipStatus === status);
    });

    return (
        <HrmsLayout workspace={workspace} title="Payroll review">
            <div className="min-w-0">
            <PageIntro title={`Payroll ${run.period}`} subtitle={run.legacy === false ? 'Imported payroll. The amounts were stored as uploaded and were not recalculated.' : 'Legacy payroll processing. This run was calculated inside Veltrix HRMS. New monthly payroll is uploaded from Excel.'} />
            <PayrollNav workspace={workspace} />
            {(notice || error) && <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>}
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
            <SectionCard title="Status" extra={<StatusBadge value={run.status} />}>
                {run.warnings.length === 0 ? <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-6 text-center text-sm text-[#64748b]">No warnings yet. Calculate the run to review inputs.</p> : (
                    <ul className="space-y-2 text-sm">
                        {run.warnings.map((warning) => <li key={warning.message} className={warning.level === 'critical' ? 'rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[#991b1b]' : 'rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[#92400e]'}>{warning.message}</li>)}
                    </ul>
                )}
                {run.reviewNote && <p className="mt-3 text-sm text-[#334155]">Review note: {run.reviewNote}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                    {canPrepare && ['draft', 'calculated'].includes(run.rawStatus) && <Button type="button" disabled={note.processing} onClick={() => note.post(`/payroll/runs/${run.id}/calculate`)}>{note.processing ? 'Working…' : 'Calculate'}</Button>}
                    {canPrepare && run.rawStatus === 'calculated' && <Button type="button" variant="outline" disabled={note.processing} onClick={() => note.post(`/payroll/runs/${run.id}/review`)}>{note.processing ? 'Working…' : 'Send for review'}</Button>}
                    {canApprove && run.rawStatus === 'under_review' && <Button type="button" disabled={note.processing || run.statutory.ready !== true} onClick={() => note.post(`/payroll/runs/${run.id}/approve`)}>{note.processing ? 'Working…' : 'Approve'}</Button>}
                    {canProcess && run.rawStatus === 'approved' && (
                        <label className="flex items-center gap-2 text-sm text-[#334155]">
                            <input type="checkbox" checked={confirmProcess} onChange={(event) => setConfirmProcess(event.target.checked)} />
                            Confirm processing. This finalizes the saved calculation.
                        </label>
                    )}
                    {canProcess && run.rawStatus === 'approved' && <Button type="button" disabled={note.processing || !confirmProcess || run.blocked} onClick={() => { note.transform((data) => ({ ...data, confirm: 'PROCESS' })); note.post(`/payroll/runs/${run.id}/process`); }}>{note.processing ? 'Working…' : 'Process payroll'}</Button>}
                    {canPrepare && run.rawStatus === 'processed' && <Button type="button" variant="outline" disabled={note.processing} onClick={() => note.post(`/payroll/runs/${run.id}/correct`)}>{note.processing ? 'Working…' : 'Open correction'}</Button>}
                </div>
                <label className="mt-3 grid max-w-xl gap-1 text-sm text-[#0f172a]">
                    Note
                    <Input className={field} value={note.data.note} onChange={(event) => note.setData('note', event.target.value)} />
                    <InputError message={note.errors.note} />
                </label>
                {run.blocked && run.rawStatus !== 'processed' && <p className="mt-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#991b1b]">Approval and processing stay off until statutory readiness is proven. A zero deduction is not a ready status.</p>}
                {run.rawStatus === 'processed' && <p className="mt-3 text-sm text-[#334155]">This run is finalized. Ordinary edits are closed. A correction is a separate audited step.</p>}
            </SectionCard>
            <div className="grid content-start gap-4">
                <section className={`rounded-xl border px-4 py-3 ${run.statutory.ready ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]' : 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'}`}>
                    <h2 className="text-sm font-semibold">Statutory readiness</h2>
                    <p className="mt-2 text-sm">{run.statutory.ready ? 'Statutory readiness is proven.' : 'Statutory readiness is unresolved. Approval and processing stay blocked until each category is reviewed.'}</p>
                    <ul className="mt-2 space-y-2 text-sm">
                        {run.statutory.items.map((item) => (
                            <li key={item.key}>
                                <span className="font-medium">{item.label}</span>
                                <span> · {item.state === 'not_configured' ? 'Not configured' : item.state === 'incomplete' ? 'Incomplete' : 'Invalid'}</span>
                                <span className="block">{item.action}</span>
                            </li>
                        ))}
                    </ul>
                </section>
                <SectionCard title="Audit">
                    {run.history.length === 0 ? <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-6 text-center text-sm text-[#64748b]">No payroll actions yet.</p> : (
                        <ul className="divide-y divide-[#e2e8f0] text-sm text-[#334155]">
                            {run.history.map((event) => (
                                <li key={`${event.action}-${event.at}`} className="py-2">
                                    <span className="font-medium text-[#0f172a]">{event.action}</span>
                                    <span className="mt-1 block text-xs text-[#64748b]">{event.at}{event.note ? ` · ${event.note}` : ''}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <SectionCard title={run.membership.source === 'preview' ? 'Employees who would be included' : 'Employees included'}>
                    <p className="mb-3 text-sm text-[#64748b]">{run.membership.source === 'preview' ? 'This is a preview. Calculating the run is what saves the result.' : `${run.membership.included.length} employees are in the saved calculation.`}</p>
                    <MemberList rows={run.membership.included} empty="No employees are included." />
                </SectionCard>
                <SectionCard title="Employees excluded">
                    <MemberList rows={run.membership.excluded} empty="No employees are excluded." />
                </SectionCard>
            </div>
            <div className="mt-4">
                <SectionCard title="Saved totals" extra={run.totals?.currency ?? undefined}>
                    {run.totals === null ? (
                        <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-6 text-center text-sm text-[#64748b]">No saved calculation yet, so gross pay and net payable are not shown.</p>
                    ) : (
                        <div className="space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                <MetricCard icon={Users} tone="blue" label="Employees" value={String(run.totals.employees)} />
                                <MetricCard icon={Receipt} tone="blue" label="Gross" value={run.totals.reliable && run.totals.gross ? `${run.totals.currency ?? ''} ${run.totals.gross}`.trim() : 'Gross is not combined.'} />
                                {run.totals.net ? <MetricCard icon={Wallet} tone="green" label="Net payable" value={`${run.totals.currency ?? ''} ${run.totals.net}`.trim()} /> : null}
                            </div>
                            <p className="text-sm text-[#64748b]">{run.totals.note}</p>
                        </div>
                    )}
                </SectionCard>
            </div>
            <div className="mt-4">
                <SectionCard title="Employees">
                    {run.items.length === 0 ? <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-6 text-center text-sm text-[#64748b]">No calculated employees yet.</p> : (
                        <>
                            <div className="mb-3 flex flex-wrap gap-2">
                                <Input className={`${field} max-w-xs`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or employee ID" aria-label="Search employees" />
                                <select className={`${field} sm:w-48`} value={department} onChange={(event) => setDepartment(event.target.value)} aria-label="Department">
                                    <option value="all">All departments</option>
                                    {departments.map((name) => <option key={name} value={name}>{name}</option>)}
                                </select>
                                <select className={`${field} sm:w-56`} value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status">
                                    <option value="all">All statuses</option>
                                    <option value="Available">Payslip available</option>
                                    <option value="Not generated">Payslip not generated</option>
                                </select>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                                <table className="w-full min-w-[1100px] text-left text-sm">
                                    <thead className="bg-[#f8fafc] text-xs font-medium text-[#64748b]">
                                        <tr>
                                            {['Employee ID', 'Employee', 'Department', 'Designation', 'Basic', 'HRA', 'Allowances', 'Gross', 'Deductions', 'Net', 'Payroll', 'Payslip'].map((heading) => (
                                                <th key={heading} className="px-3 py-3 font-medium whitespace-nowrap">{heading}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((item) => (
                                            <tr key={item.id} className="border-t border-[#e2e8f0]">
                                                <td className="px-3 py-3 whitespace-nowrap text-[#0f172a]">{item.code}</td>
                                                <td className="px-3 py-3 whitespace-nowrap text-[#0f172a]">{item.employee}</td>
                                                <td className="px-3 py-3 text-[#334155]">{item.department || '—'}</td>
                                                <td className="px-3 py-3 text-[#334155]">{item.designation || '—'}</td>
                                                <td className="px-3 py-3 text-[#334155]">{item.basic}</td>
                                                <td className="px-3 py-3 text-[#334155]">{item.hra}</td>
                                                <td className="px-3 py-3 text-[#334155]">{item.special}</td>
                                                <td className="px-3 py-3 whitespace-nowrap text-[#0f172a]">{item.currency ?? ''} {item.gross}</td>
                                                <td className="px-3 py-3 text-[#334155]">{run.deductionsConfigured ? item.deductions : 'Not configured'}</td>
                                                <td className="px-3 py-3 text-[#334155]">{run.deductionsConfigured || run.rawStatus === 'processed' ? item.net : 'Not finalized'}</td>
                                                <td className="px-3 py-3"><StatusBadge value={item.payrollStatus || run.status} /></td>
                                                <td className="px-3 py-3">{item.payslipStatus === 'Available' ? <a className="font-medium text-[#2563eb] hover:underline" href={`/payslips/${item.id}`}>Available</a> : 'Not generated'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {rows.length === 0 && <p className="mt-3 text-sm text-[#64748b]">No employees match this search.</p>}
                            <p className="mt-3 text-sm text-[#64748b]">Working days, recorded attendance, and approved leave stay on the saved calculation. PF, ESI, TDS, and unpaid leave stay unmarked until those rules are configured.</p>
                        </>
                    )}
                </SectionCard>
            </div>
            </div>
        </HrmsLayout>
    );
}

function MemberList({ rows, empty }: { rows: { name: string; code: string; reason: string }[]; empty: string }) {
    if (rows.length === 0) {
        return <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-6 text-center text-sm text-[#64748b]">{empty}</p>;
    }

    return (
        <ul className="divide-y divide-[#e2e8f0] text-sm">
            {rows.map((row) => (
                <li key={`${row.code}-${row.reason}`} className="py-2">
                    <span className="font-medium text-[#0f172a]">{row.name} · {row.code}</span>
                    <span className="mt-0.5 block text-[#64748b]">{row.reason}</span>
                </li>
            ))}
        </ul>
    );
}
