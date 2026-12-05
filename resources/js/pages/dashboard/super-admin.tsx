import { greetingName, HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { PlatformEmpty } from '@/components/hrms/platform-mark';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import type { HrmsPageProps } from '@/types/hrms';
import { Link } from '@inertiajs/react';
import { Building2, ChevronRight, CircleMinus, LifeBuoy, ScrollText, Settings, ShieldCheck, Users, type LucideIcon } from 'lucide-react';

interface AuditEvent {
    source: string;
    action: string;
    company: string;
    actor?: string;
    at: string;
}

interface Platform {
    companies: number;
    active: number;
    inactive: number;
    employees: number;
    events: AuditEvent[];
}

const shortcuts: Array<{ href: string; label: string; detail: string; icon: LucideIcon }> = [
    { href: '/companies?create=1', label: 'Add company', detail: 'Name, legal name, contact details, status, and Head of Operations', icon: Building2 },
    { href: '/audit', label: 'Event history', detail: 'Workflow events without pay amounts', icon: ScrollText },
    { href: '/company/settings', label: 'Administration notes', detail: 'What can and cannot be changed here', icon: Settings },
    { href: '/help-desk', label: 'Ticket desk', detail: 'Requests stay inside each company', icon: LifeBuoy },
];

const sourceTone: Record<string, string> = {
    Leave: 'Open',
    Payroll: 'Processed',
    Salary: 'Processed',
    Access: 'Open',
    'Help desk': 'Pending',
    Overtime: 'Open',
    'Payroll settings': 'Pending',
    Company: 'Open',
};

export default function SuperAdminDashboard({ workspace, platform }: HrmsPageProps & { platform?: Platform }) {
    const board = platform ?? { companies: 0, active: 0, inactive: 0, employees: 0, events: [] };

    return (
        <HrmsLayout workspace={workspace} title="Platform">
            <div className="flex flex-col gap-4">
                <PageIntro title={greetingName(workspace.userName)} subtitle="Counts come from saved companies and workflow events. Billing is not connected." />
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard tone="blue" icon={Building2} label="Companies" value={String(board.companies)} href="/companies" action="Open companies" />
                    <MetricCard tone="green" icon={ShieldCheck} label="Active" value={String(board.active)} />
                    <MetricCard tone="orange" icon={CircleMinus} label="Not active" value={String(board.inactive)} />
                    <MetricCard tone="blue" icon={Users} label="Employees" value={String(board.employees)} />
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                    <SectionCard divided title="Recent audit" extra={<Link href="/audit" className="text-sm font-medium text-[#2563eb] hover:underline">View</Link>}>
                        {board.events.length === 0 ? (
                            <PlatformEmpty>No audit events yet.</PlatformEmpty>
                        ) : (
                            <ul className="space-y-2 text-sm">
                                {board.events.slice(0, 8).map((entry) => (
                                    <li key={`${entry.source}-${entry.at}-${entry.company}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-3">
                                        <div className="min-w-0">
                                            <p className="flex flex-wrap items-center gap-2">
                                                <StatusBadge value={entry.source} tone={sourceTone[entry.source]} />
                                                <span className="font-medium text-[#0f172a]">{entry.action}</span>
                                            </p>
                                            <p className="mt-1 text-[#64748b]">{entry.company}{entry.actor ? ` · ${entry.actor}` : ''}</p>
                                        </div>
                                        <time className="text-xs whitespace-nowrap text-[#64748b]">{entry.at}</time>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                    <SectionCard divided title="Platform areas">
                        <ul className="grid grid-cols-1 gap-2">
                            {shortcuts.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <li key={item.href}>
                                        <Link href={item.href} className="flex h-full items-center gap-3 rounded-lg border border-[#e2e8f0] px-3 py-3 hover:bg-[#f8fafc]">
                                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#2563eb]">
                                                <Icon className="size-[18px]" aria-hidden="true" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-medium text-[#0f172a]">{item.label}</span>
                                                <span className="block text-xs text-[#64748b]">{item.detail}</span>
                                            </span>
                                            <ChevronRight className="size-4 shrink-0 text-[#94a3b8]" aria-hidden="true" />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </SectionCard>
                </div>
            </div>
        </HrmsLayout>
    );
}
