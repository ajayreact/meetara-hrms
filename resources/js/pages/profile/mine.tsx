import { HrmsLayout, initials, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import type { HrmsPageProps } from '@/types/hrms';
import { BadgeCheck, Briefcase, Building2, CalendarDays, Globe, Hash, Mail, MapPin, Users, type LucideIcon } from 'lucide-react';

interface OwnEmployee {
    code: string;
    department: string | null;
    status: string;
    joined: string | null;
}

interface ProfileCard {
    personal: { name: string; email: string; phone: string | null; address: string | null; dateOfBirth: string | null };
    employment: { code: string; designation: string | null; department: string | null; joined: string | null; status: string; manager: string | null; office: string | null };
    payroll: { bank: string | null; note: string };
}

interface ProfilePageProps extends HrmsPageProps {
    employee?: OwnEmployee | null;
    profileCard?: ProfileCard | null;
}

function displayDate(value: string | null | undefined): string {
    if (!value) {
        return 'Not recorded';
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

    if (!match) {
        return value;
    }

    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function DetailRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
    return (
        <div className="grid gap-1 border-b border-[#f1f5f9] py-2.5 last:border-b-0 sm:grid-cols-[minmax(8.5rem,0.9fr)_minmax(0,1.1fr)] sm:items-center sm:gap-4">
            <dt className="flex items-center gap-2 text-sm text-[#64748b]">
                <Icon className="size-4 shrink-0 text-[#94a3b8]" aria-hidden="true" />
                {label}
            </dt>
            <dd className="text-sm font-medium break-words text-[#0f172a] sm:text-right">{children}</dd>
        </div>
    );
}

export default function MyProfilePage({ workspace, employee = null, profileCard = null }: ProfilePageProps) {
    const code = employee?.code ?? 'Not linked';
    const department = employee?.department ?? 'Not assigned';
    const office = workspace.officeName ?? 'Not assigned';
    const status = employee?.status ?? 'Not linked';
    const company = workspace.companyName ?? 'Platform';

    return (
        <HrmsLayout workspace={workspace} title="My Profile">
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro title="My Profile" subtitle="View your employment information." />
                <section className="min-w-0 rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex min-w-0 flex-wrap items-center gap-4">
                        <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xl font-semibold text-white sm:size-20 sm:text-2xl">
                            {initials(workspace.userName)}
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-xl font-semibold tracking-tight text-[#0f172a]">{workspace.userName}</h2>
                            <p className="mt-0.5 text-sm text-[#334155]">
                                {workspace.designation}
                                {employee?.code ? ` · ${employee.code}` : ''}
                            </p>
                            <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-[#64748b]">
                                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{workspace.email}</span>
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748b]">
                                <span className="inline-flex items-center gap-1">
                                    <Briefcase className="size-3.5" aria-hidden="true" />
                                    {department}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Building2 className="size-3.5" aria-hidden="true" />
                                    {office}
                                </span>
                            </p>
                            {!employee && <p className="mt-2 text-sm text-[#64748b]">No employee record is linked to this login.</p>}
                        </div>
                        <StatusBadge value={status} />
                    </div>
                </section>
                {profileCard ? (
                    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
                        <div className="grid min-w-0 gap-4">
                            <SectionCard title="Personal information">
                                <dl>
                                    <DetailRow icon={Users} label="Full name">{profileCard.personal.name}</DetailRow>
                                    <DetailRow icon={Mail} label="Email">{profileCard.personal.email}</DetailRow>
                                    <DetailRow icon={Hash} label="Phone">{profileCard.personal.phone || 'Not recorded'}</DetailRow>
                                    <DetailRow icon={MapPin} label="Address">{profileCard.personal.address || 'Not recorded'}</DetailRow>
                                    <DetailRow icon={CalendarDays} label="Date of birth">{displayDate(profileCard.personal.dateOfBirth)}</DetailRow>
                                </dl>
                            </SectionCard>
                            <SectionCard title="Bank and payroll information">
                                <p className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-3 text-sm leading-6 text-[#64748b]">{profileCard.payroll.bank ? `Account ending ${profileCard.payroll.bank}` : profileCard.payroll.note}</p>
                            </SectionCard>
                        </div>
                        <div className="grid min-w-0 gap-4">
                            <SectionCard title="Employment information">
                                <dl>
                                    <DetailRow icon={Hash} label="Employee ID">{profileCard.employment.code}</DetailRow>
                                    <DetailRow icon={Briefcase} label="Designation">{profileCard.employment.designation || 'Not assigned'}</DetailRow>
                                    <DetailRow icon={Users} label="Department">{profileCard.employment.department || 'Not assigned'}</DetailRow>
                                    <DetailRow icon={CalendarDays} label="Joining date">{displayDate(profileCard.employment.joined)}</DetailRow>
                                    <DetailRow icon={BadgeCheck} label="Employment status"><StatusBadge value={profileCard.employment.status} /></DetailRow>
                                    <DetailRow icon={Users} label="Reporting manager">{profileCard.employment.manager || 'Not assigned'}</DetailRow>
                                    <DetailRow icon={Building2} label="Office">{profileCard.employment.office || 'Not assigned'}</DetailRow>
                                </dl>
                            </SectionCard>
                            <SectionCard title="Organization and work location">
                                <dl>
                                    <DetailRow icon={Building2} label="Company">{company}</DetailRow>
                                    <DetailRow icon={MapPin} label="Office">{office}</DetailRow>
                                    <DetailRow icon={Globe} label="Holiday region">{workspace.officeRegion ?? 'Not assigned'}</DetailRow>
                                    <DetailRow icon={Mail} label="Work email">{workspace.email}</DetailRow>
                                </dl>
                            </SectionCard>
                        </div>
                    </div>
                ) : (
                    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
                        <SectionCard title="Employment details">
                            <dl>
                                <DetailRow icon={Hash} label="Employee ID">{code}</DetailRow>
                                <DetailRow icon={Briefcase} label="Designation">{workspace.designation}</DetailRow>
                                <DetailRow icon={Users} label="Department">{department}</DetailRow>
                                <DetailRow icon={CalendarDays} label="Joining date">{displayDate(employee?.joined)}</DetailRow>
                                <DetailRow icon={BadgeCheck} label="Employment status"><StatusBadge value={status} /></DetailRow>
                            </dl>
                        </SectionCard>
                        <SectionCard title="Organization and work location">
                            <dl>
                                <DetailRow icon={Building2} label="Company">{company}</DetailRow>
                                <DetailRow icon={MapPin} label="Office">{office}</DetailRow>
                                <DetailRow icon={Globe} label="Holiday region">{workspace.officeRegion ?? 'Not assigned'}</DetailRow>
                                <DetailRow icon={Mail} label="Work email">{workspace.email}</DetailRow>
                            </dl>
                        </SectionCard>
                    </div>
                )}
            </div>
        </HrmsLayout>
    );
}
