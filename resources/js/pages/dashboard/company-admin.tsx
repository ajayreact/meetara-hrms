import { OfferApprovals, type OfferApprovalState } from '@/components/hrms/offer-approvals';
import { TimingCard, type TimingState } from '@/components/hrms/timing-card';
import { WorkplacePanels, type WorkplacePayload } from '@/components/hrms/workplace-panels';
import { greetingName, HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import type { HrmsPageProps } from '@/types/hrms';
import { Building2, CalendarDays, CalendarRange, Globe, Receipt, Users, Wifi, type LucideIcon } from 'lucide-react';
import { Link } from '@inertiajs/react';

interface OfficeCard {
    id: number;
    name: string;
    timezone: string;
    status: string;
}

interface PayrollBoard {
    runs: number;
    review: number;
    approved: number;
    processed: number;
    outstanding: number;
}

const roles: Array<{ title: string; detail: string }> = [
    { title: 'Head of Operations', detail: 'Can manage offices, shifts, and roles. Prepares calculated payroll, approves it, and records payments.' },
    { title: 'HR & Assistant Operations', detail: 'Can maintain employees, attendance, leave, and salary imports.' },
    { title: 'Company Manager', detail: 'Can be assigned as the reporting manager for employees.' },
    { title: 'Team Lead', detail: 'Sees the assigned team.' },
];

const shortcuts: Array<{ href: string; label: string; icon: LucideIcon }> = [
    { href: '/employees', label: 'Employees', icon: Users },
    { href: '/offices', label: 'Offices', icon: Building2 },
    { href: '/payroll/runs', label: 'Payroll runs', icon: Receipt },
    { href: '/holidays', label: 'Holidays', icon: CalendarDays },
    { href: '/leave', label: 'Leave', icon: CalendarRange },
];

function PayrollCount({ label, value, badge }: { label: string; value: number; badge: string }) {
    return (
        <li className="flex items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2">
            <span className="flex items-center gap-2 text-[#475569]"><StatusBadge value={badge} />{label}</span>
            <span className="font-semibold text-[#0f172a]">{value}</span>
        </li>
    );
}

function dateZone(zones: string[], officeName: string | null, role: string): string {
    const recorded = zones.filter((zone) => zone.includes('/'));

    if (recorded.length === 1) {
        return recorded[0];
    }

    return officeName ?? role;
}

export default function CompanyAdminDashboard({ workspace, timing, companyStats, payrollBoard, workplace, offerApprovals = null }: HrmsPageProps & {
    timing?: TimingState;
    offerApprovals?: OfferApprovalState | null;
    workplace?: WorkplacePayload;
    companyStats?: { headcount: number; offices: number; pendingNetworks: number; officeList: OfficeCard[] };
    payrollBoard?: PayrollBoard;
}) {
    const offices = companyStats?.officeList ?? [];
    const runs = payrollBoard?.runs ?? 0;
    const pendingNetworks = companyStats?.pendingNetworks ?? 0;
    const activeOffices = offices.filter((office) => office.status === 'Active').length;
    const zones = [...new Set(offices.map((office) => office.timezone))];
    const now = new Date();
    const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const todayStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const company = workspace.companyName ?? 'your company';
    const metrics = (
        <>
            <MetricCard tone="blue" icon={Users} label="Employees" value={String(companyStats?.headcount ?? 0)} hint="Active employees" badge={(companyStats?.headcount ?? 0) > 0 ? 'Active' : undefined} href="/employees" action="View employees" />
            <MetricCard tone="green" icon={Building2} label="Offices" value={String(companyStats?.offices ?? 0)} hint="Recorded offices" badge={offices.length > 0 && activeOffices === offices.length ? 'Active' : undefined} href="/offices" action="Manage offices" />
            <MetricCard tone="orange" icon={Wifi} label="Networks pending" value={String(pendingNetworks)} hint="No approved public network" badge={pendingNetworks > 0 ? 'Pending' : undefined} href="/offices" action="Review networks" />
            <MetricCard tone="blue" icon={Receipt} label="Payroll runs" value={String(runs)} hint={runs === 0 ? 'No runs yet' : 'Saved runs'} href="/payroll" action="Open payroll" />
        </>
    );

    return (
        <HrmsLayout workspace={workspace} title="Dashboard">
            <div className="flex flex-col gap-4">
            <PageIntro title={greetingName(workspace.userName)} subtitle={`Here's what's happening at ${company} today.`} actions={(
                <div className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 shadow-sm">
                    <div className="flex items-center gap-2 text-sm font-medium text-[#0f172a]">
                        <CalendarDays className="size-4 text-[#2563eb]" aria-hidden="true" />
                        <time dateTime={todayStamp}>{today}</time>
                    </div>
                    <p className="mt-0.5 pl-6 text-xs text-[#64748b]">{dateZone(zones, workspace.officeName, workspace.roleLabel)}</p>
                </div>
            )} />
            <div className={`grid grid-cols-1 items-stretch gap-4 ${timing ? 'xl:grid-cols-12' : ''}`}>
                {timing && (
                    <div className="xl:col-span-5">
                        <TimingCard className="h-full" timing={timing} />
                    </div>
                )}
                <div className={`flex min-w-0 flex-col gap-4 ${timing ? 'xl:col-span-7' : ''}`}>
                    {offerApprovals && <OfferApprovals approvals={offerApprovals} />}
                    <SectionCard className="flex flex-1 flex-col" title="Manage offices" extra={<Link className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline" href="/offices">Open offices</Link>}>
                        {offices.length === 0 ? (
                            <p className="text-sm text-slate-500">No offices are recorded yet.</p>
                        ) : (
                            <ul className="flex flex-1 flex-col gap-3">
                                {offices.map((office) => (
                                    <li key={office.id} className="grid items-center gap-3 rounded-lg border border-[#e2e8f0] bg-white p-3 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
                                        <span className="flex size-12 items-center justify-center rounded-lg bg-[#eff6ff] text-[#2563eb]" aria-hidden="true">
                                            <Building2 className="size-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-base font-semibold text-slate-950">{office.name}</p>
                                                <StatusBadge value={office.status} />
                                            </div>
                                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                                <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                                                {office.timezone}
                                            </p>
                                            <Link href="/offices" className="mt-2 inline-flex text-sm font-medium text-blue-700 hover:underline">Manage {office.name}</Link>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {pendingNetworks > 0 && (
                            <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                                <Wifi className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                                <span>{pendingNetworks === 1 ? '1 office has no approved public network. Clock-in there stays blocked until a network is saved.' : `${pendingNetworks} offices have no approved public network. Clock-in at those offices stays blocked until a network is saved.`}</span>
                            </p>
                        )}
                    </SectionCard>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics}</div>
            <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
                <SectionCard className="flex h-full flex-col xl:col-span-5" title="Payroll status" extra={<Link className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:underline" href="/payroll">Open payroll</Link>}>
                    {runs === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
                            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-slate-800 text-white shadow-sm shadow-slate-800/30" aria-hidden="true">
                                <Receipt className="size-5" />
                            </span>
                            <p className="text-sm font-semibold text-slate-900">No payroll runs yet</p>
                            <p className="mx-auto mt-1 max-w-xs text-sm leading-5 text-slate-500">A run is opened for one company and month. Opening this page does not create one.</p>
                            <Button asChild className="mt-4"><Link href="/payroll/runs">Open payroll runs</Link></Button>
                        </div>
                    ) : (
                        <ul className="grid gap-2 text-sm">
                            <PayrollCount label="Awaiting review" value={payrollBoard?.review ?? 0} badge="Pending" />
                            <PayrollCount label="Approved" value={payrollBoard?.approved ?? 0} badge="Approved" />
                            <PayrollCount label="Processed" value={payrollBoard?.processed ?? 0} badge="Processed" />
                            <PayrollCount label="Outstanding payments" value={payrollBoard?.outstanding ?? 0} badge="Pending" />
                        </ul>
                    )}
                </SectionCard>
                <SectionCard className="flex h-full flex-col xl:col-span-7" title="Quick actions">
                    <ul className="grid flex-1 content-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {shortcuts.map((item) => (
                            <li key={item.href}>
                                <Link href={item.href} className="flex h-full items-center gap-2.5 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-2.5 text-sm font-medium text-[#0f172a] hover:bg-[#f8fafc] focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#2563eb]">
                                        <item.icon className="size-4" aria-hidden="true" />
                                    </span>
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            </div>
            <SectionCard title="Roles and responsibilities">
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    {roles.map((role) => (
                        <li key={role.title} className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5">
                            <p className="text-sm font-medium text-[#0f172a]">{role.title}</p>
                            <p className="mt-0.5 text-xs leading-5 text-[#64748b]">{role.detail}</p>
                        </li>
                    ))}
                </ul>
            </SectionCard>
            <WorkplacePanels workplace={workplace} />
            </div>
        </HrmsLayout>
    );
}
