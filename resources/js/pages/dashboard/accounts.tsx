import { TimingCard, type TimingState } from '@/components/hrms/timing-card';
import { greetingName, HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import type { HrmsPageProps } from '@/types/hrms';
import { Link } from '@inertiajs/react';
import { CircleCheck, Clock3, Receipt } from 'lucide-react';

interface Activity {
    action: string;
    period: string;
    at: string;
}

interface Overview {
    runs: number;
    draft: number;
    calculated: number;
    underReview: number;
    review: number;
    approved: number;
    processed: number;
    outstanding: number;
    processedGross: string;
    processedNet: string;
    employees: number;
    currencyNote: string;
    activity: Activity[];
}

export default function AccountsDashboard({ workspace, timing, payrollBoard }: HrmsPageProps & { timing?: TimingState; payrollBoard?: Overview }) {
    const board = payrollBoard ?? { runs: 0, draft: 0, calculated: 0, underReview: 0, review: 0, approved: 0, processed: 0, outstanding: 0, processedGross: '0.00', processedNet: '0.00', employees: 0, currencyNote: '', activity: [] };

    return (
        <HrmsLayout workspace={workspace} title="Accounts">
            <div className="flex flex-col gap-4">
            <PageIntro title={greetingName(workspace.userName)} subtitle={board.currencyNote || `${workspace.companyName ?? 'Your company'} · payroll figures come from saved runs.`} />
            <div className={`grid grid-cols-1 items-stretch gap-4 ${timing ? 'xl:grid-cols-12' : ''}`}>
                {timing && (
                    <div className="xl:col-span-5">
                        <TimingCard className="h-full" timing={timing} />
                    </div>
                )}
                <div className={`min-w-0 ${timing ? 'xl:col-span-7' : ''}`}>
                    {board.runs === 0 ? (
                        <SectionCard className="h-full" title="Payroll" extra={<PayrollLinks />}>
                            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                                <p className="text-sm font-medium text-slate-800">No payroll runs yet</p>
                                <p className="mx-auto mt-2 max-w-lg text-sm leading-5 text-slate-500">{payrollGuidance}</p>
                            </div>
                        </SectionCard>
                    ) : (
                        <div className="grid h-full gap-3 sm:grid-cols-3">
                            {board.processed > 0 ? (
                                <MetricCard tone="blue" icon={Receipt} label="Processed net" value={board.processedNet} />
                            ) : (
                                <MetricCard tone="blue" icon={Receipt} label="Processed runs" value={String(board.processed)} />
                            )}
                            <MetricCard tone="orange" icon={Clock3} label="Awaiting review" value={String(board.review)} />
                            <MetricCard tone="green" icon={CircleCheck} label="Outstanding payments" value={String(board.outstanding)} />
                        </div>
                    )}
                </div>
            </div>
            {board.runs > 0 && (
                <>
                    <p className="text-sm leading-5 text-[#64748b]">{payrollGuidance}</p>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <SectionCard title="Payroll" extra={<PayrollLinks />}>
                            <PayrollMix board={board} />
                            <ul className="divide-y divide-[#f1f5f9] text-sm text-[#334155]">
                                <Count label="Draft" value={board.draft} />
                                <Count label="Calculated" value={board.calculated} />
                                <Count label="Under review" value={board.underReview} />
                                <Count label="Approved" value={board.approved} />
                                <Count label="Processed" value={board.processed} />
                                <Count label="Employees in processed runs" value={board.employees} />
                            </ul>
                        </SectionCard>
                        <SectionCard title="Recent activity">
                            {board.activity.length === 0 ? <p className="text-sm text-[#64748b]">No payroll actions yet.</p> : (
                                <ul className="divide-y divide-[#f1f5f9] text-sm text-[#334155]">
                                    {board.activity.map((event) => (
                                        <li key={`${event.action}-${event.at}`} className="flex items-start justify-between gap-3 py-2">
                                            <span>{event.action}{event.period ? ` · ${event.period}` : ''}</span>
                                            <time className="shrink-0 text-xs text-slate-500">{event.at}</time>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionCard>
                    </div>
                </>
            )}
            </div>
        </HrmsLayout>
    );
}

const payrollGuidance = 'Upload the completed monthly payroll Excel from Payroll. Veltrix HRMS records the imported amounts and generates payslips. It does not calculate salary or transfer money. Older calculated runs stay under Legacy payroll.';

function PayrollMix({ board }: { board: Overview }) {
    const parts = [
        { label: 'Draft', value: board.draft, color: 'bg-[#94a3b8]' },
        { label: 'Calculated', value: board.calculated, color: 'bg-[#2563eb]' },
        { label: 'Under review', value: board.underReview, color: 'bg-[#d97706]' },
        { label: 'Approved', value: board.approved, color: 'bg-[#16a34a]' },
        { label: 'Processed', value: board.processed, color: 'bg-[#1d4ed8]' },
    ].filter((part) => part.value > 0);
    const total = parts.reduce((sum, part) => sum + part.value, 0);

    if (total === 0) {
        return null;
    }

    return (
        <div className="mb-4">
            <div className="flex h-2 overflow-hidden rounded-full bg-[#f1f5f9]" role="img" aria-label="Payroll runs by status">
                {parts.map((part) => (
                    <span key={part.label} className={part.color} style={{ width: `${(part.value / total) * 100}%` }} />
                ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#64748b]">
                {parts.map((part) => (
                    <li key={part.label} className="inline-flex items-center gap-1.5">
                        <span className={`size-2 rounded-full ${part.color}`} aria-hidden="true" />
                        {part.label} {part.value}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function PayrollLinks() {
    return (
        <span className="flex flex-wrap gap-3 text-sm">
            <Link href="/payroll" className="font-medium text-blue-700 hover:underline">Payroll</Link>
            <Link href="/payroll/runs" className="font-medium text-blue-700 hover:underline">Legacy payroll</Link>
        </span>
    );
}

function Count({ label, value }: { label: string; value: number }) {
    const badge = label === 'Under review' ? 'Under Review' : label;
    const known = ['Draft', 'Calculated', 'Under Review', 'Approved', 'Processed'].includes(badge);

    return (
        <li className="flex items-center justify-between gap-3 py-2">
            {known ? <StatusBadge value={badge} /> : <span>{label}</span>}
            <span className="font-semibold">{value}</span>
        </li>
    );
}
