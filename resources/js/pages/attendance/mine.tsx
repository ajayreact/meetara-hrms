import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { MetricCard } from '@/components/hrms/metric-card';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { TimingCard, type TimingState } from '@/components/hrms/timing-card';
import { Button } from '@/components/ui/button';
import { formatDuration } from '@/lib/attendance-metrics';
import type { HrmsPageProps } from '@/types/hrms';
import { router, useForm } from '@inertiajs/react';
import { Briefcase, CalendarDays, CalendarOff, Clock, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';

interface HistoryDay {
    day: number;
    date: string;
    dateLabel: string;
    occurred: boolean;
    expected: boolean;
    workMinutes: number;
    breakMinutes: number;
    missing: boolean;
    lateMinutes: number;
    earlyMinutes: number;
    clockIn: string | null;
    clockOut: string | null;
    clockInIp: string | null;
    clockOutIp: string | null;
    clockInDistance: number | null;
    clockOutDistance: number | null;
    verification: string | null;
    networkStatus: 'verified' | 'not_recorded';
    workMode?: string;
    status?: string;
    holidayName?: string | null;
    pending?: boolean;
}

interface History {
    month: string;
    label: string;
    months: { value: string; label: string }[];
    days: HistoryDay[];
    summary?: { present: number; absent: number; late: number; holiday: number; holidayWork: number; weeklyOff: number };
}

interface Correction {
    id: number;
    date: string;
    type: string;
    reason: string;
    status: string;
    statusValue: string;
    requestedIn: string | null;
    requestedOut: string | null;
    reviewReason: string | null;
    submitted: string | null;
}

interface HomeRequest { id: number; date: string; reason: string; status: string; employee: string }

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function MyAttendancePage({ workspace, timing, history, corrections = [], wfhRequests = [], notice }: HrmsPageProps & { timing: TimingState; history: History; corrections?: Correction[]; wfhRequests?: HomeRequest[]; notice?: string | null }) {
    const days = history.days.filter((day) => day.occurred && (day.clockIn || day.missing || day.status === 'Holiday' || day.status === 'Weekly Off' || day.status === 'Holiday Work'));
    const [requestOpen, setRequestOpen] = useState(false);
    const form = useForm({ work_date: '', type: 'missing_clock_in', check_in: '', check_out: '', reason: '' });
    const homeForm = useForm({ work_date: '', reason: '' });
    const [selectedDate, setSelectedDate] = useState(days[0]?.date ?? null);
    const selected = days.find((day) => day.date === selectedDate) ?? null;

    return (
        <HrmsLayout workspace={workspace} title="My Attendance">
            <div className="flex min-w-0 flex-col gap-4">
            <PageIntro title="My Attendance" subtitle={`Saved attendance for ${workspace.companyName ?? 'your company'}.`} />
            {history.summary && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                    <MetricCard tone="green" icon={UserCheck} label="Present" value={String(history.summary.present)} hint="This month" />
                    <MetricCard tone="red" icon={UserX} label="Absent" value={String(history.summary.absent)} hint="This month" />
                    <MetricCard tone="orange" icon={Clock} label="Late" value={String(history.summary.late)} hint="This month" />
                    <MetricCard tone="blue" icon={CalendarDays} label="Holiday" value={String(history.summary.holiday)} hint="This month" />
                    <MetricCard tone="blue" icon={Briefcase} label="Holiday Work" value={String(history.summary.holidayWork)} hint="This month" />
                    <MetricCard tone="orange" icon={CalendarOff} label="Weekly Off" value={String(history.summary.weeklyOff)} hint="This month" />
                </div>
            )}
            <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
                <div className="grid min-w-0 content-start gap-4">
                <div className="min-w-0">
                    <TimingCard timing={timing} notice={notice} />
                </div>
                {timing.canRequestHome && (
                    <SectionCard title="Hybrid work from home">
                        <p className="mb-3 text-sm text-[#64748b]">A request does not change attendance. Home clock-in is available only after HR or Head of Operations approves that date. Other days still use the office network.</p>
                        <form className="grid grid-cols-1 gap-2" onSubmit={(event) => { event.preventDefault(); homeForm.post(route('hrms.attendance.wfh.request'), { preserveScroll: true }); }}>
                            <input className={fieldClass} type="date" aria-label="Work from home date" value={homeForm.data.work_date} onChange={(event) => homeForm.setData('work_date', event.target.value)} />
                            <input className={fieldClass} aria-label="Work from home reason" placeholder="Reason" value={homeForm.data.reason} onChange={(event) => homeForm.setData('reason', event.target.value)} />
                            {(homeForm.errors.work_date || homeForm.errors.reason || homeForm.errors.attendance) && <p className="text-sm text-[#dc2626]">{homeForm.errors.attendance ?? homeForm.errors.reason ?? homeForm.errors.work_date}</p>}
                            <Button type="submit" disabled={homeForm.processing}>Request approval</Button>
                        </form>
                        <div className="mt-3 grid gap-2">
                            {wfhRequests.length === 0 ? <p className="text-sm text-[#64748b]">No work-from-home requests yet.</p> : wfhRequests.map((item) => (
                                <p key={item.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#334155]">{item.date} · {item.status} · {item.reason}</p>
                            ))}
                        </div>
                    </SectionCard>
                )}
                </div>
                <div className="grid min-w-0 content-start gap-4">
                <SectionCard
                    title="History"
                    extra={(
                        <select
                            className="h-9 w-full min-w-0 max-w-full rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a] sm:w-auto"
                            value={history.month}
                            aria-label="Month"
                            onChange={(event) => router.get(route('hrms.my-attendance'), { month: event.target.value }, { preserveState: true, preserveScroll: true })}
                        >
                            {history.months.map((month) => <option key={month.value} value={month.value}>{month.label}</option>)}
                        </select>
                    )}
                >
                    {days.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                            <CalendarDays className="mx-auto size-8 text-[#94a3b8]" aria-hidden="true" />
                            <p className="mt-3 text-sm text-[#64748b]">No attendance history is available.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                            <table className="w-full min-w-[32rem] text-left text-sm">
                                <thead className="bg-[#f8fafc] text-xs text-[#64748b]">
                                    <tr>
                                        <th className="px-3 py-3 font-medium">Date</th>
                                        <th className="px-3 py-3 font-medium">In</th>
                                        <th className="px-3 py-3 font-medium">Out</th>
                                        <th className="px-3 py-3 font-medium">Break</th>
                                        <th className="px-3 py-3 font-medium">Work</th>
                                        <th className="px-3 py-3 font-medium">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {days.map((day) => (
                                        <tr key={day.date} className={`cursor-pointer border-t border-[#e2e8f0] hover:bg-[#f8fafc] ${selectedDate === day.date ? 'bg-[#eff6ff]' : ''}`} onClick={() => setSelectedDate(day.date)}>
                                            <td className="px-3 py-2 text-[#0f172a]">{day.dateLabel}{day.holidayName ? <span className="block text-xs text-[#2563eb]">{day.holidayName}</span> : null}{day.pending ? <span className="block text-xs text-[#d97706]">Correction pending</span> : null}</td>
                                            <td className="px-3 py-2">{day.clockIn ?? '—'}</td>
                                            <td className="px-3 py-2">{day.clockOut ?? '—'}</td>
                                            <td className="px-3 py-2">{day.breakMinutes > 0 ? formatDuration(day.breakMinutes) : '—'}</td>
                                            <td className="px-3 py-2">{formatDuration(day.workMinutes)}</td>
                                            <td className="px-3 py-2"><StatusBadge value={day.status ?? (day.missing ? 'Missing' : day.earlyMinutes > 0 ? 'Early out' : day.lateMinutes > 0 ? 'Late' : 'Present')} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </SectionCard>
                <SectionCard title="Attendance correction request" extra={<Button type="button" size="sm" variant="outline" onClick={() => setRequestOpen((open) => !open)}>{requestOpen ? 'Hide' : 'Request a correction'}</Button>}>
                    <p className="text-sm text-[#64748b]">Ask HR to correct a missed or incorrect clock time. Submitting a request does not change the attendance record.</p>
                    {requestOpen && (
                        <form className="mt-3 grid grid-cols-1 gap-3" onSubmit={(event) => { event.preventDefault(); form.post(route('hrms.attendance.corrections.store'), { preserveScroll: true, onSuccess: () => { form.reset(); setRequestOpen(false); } }); }}>
                            <label className="grid gap-1 text-sm text-[#334155]">Date<input type="date" className={fieldClass} value={form.data.work_date} onChange={(event) => form.setData('work_date', event.target.value)} /></label>
                            <label className="grid gap-1 text-sm text-[#334155]">Correction type
                                <select className={fieldClass} value={form.data.type} onChange={(event) => form.setData('type', event.target.value)}>
                                    <option value="missing_clock_in">Missing Clock-in</option>
                                    <option value="missing_clock_out">Missing Clock-out</option>
                                    <option value="incorrect_clock_in">Incorrect Clock-in</option>
                                    <option value="incorrect_clock_out">Incorrect Clock-out</option>
                                    <option value="other">Other Attendance Correction</option>
                                </select>
                            </label>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <label className="grid gap-1 text-sm text-[#334155]">Requested clock-in<input type="time" className={fieldClass} value={form.data.check_in} onChange={(event) => form.setData('check_in', event.target.value)} /></label>
                                <label className="grid gap-1 text-sm text-[#334155]">Requested clock-out<input type="time" className={fieldClass} value={form.data.check_out} onChange={(event) => form.setData('check_out', event.target.value)} /></label>
                            </div>
                            <label className="grid gap-1 text-sm text-[#334155]">Reason<textarea className="min-h-20 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]" value={form.data.reason} onChange={(event) => form.setData('reason', event.target.value)} /></label>
                            {Object.values(form.errors)[0] && <p className="text-sm text-[#dc2626]">{Object.values(form.errors)[0]}</p>}
                            <Button type="submit" disabled={form.processing}>Submit request</Button>
                        </form>
                    )}
                    <div className="mt-4 grid gap-2">
                        {corrections.length === 0 ? <p className="text-sm text-[#64748b]">No correction requests yet.</p> : corrections.map((item) => (
                            <div key={item.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-medium text-[#0f172a]">{item.date} · {item.type}</span>
                                    <StatusBadge value={item.status} />
                                </div>
                                <p className="mt-1 text-[#334155]">{item.reason}</p>
                                <p className="text-xs text-[#64748b]">Requested {item.requestedIn ?? '—'} to {item.requestedOut ?? '—'}{item.submitted ? ` · ${item.submitted}` : ''}</p>
                                {item.reviewReason && <p className="text-xs text-[#64748b]">HR: {item.reviewReason}</p>}
                                {item.statusValue === 'pending' && <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => router.post(route('hrms.attendance.corrections.cancel', item.id), {}, { preserveScroll: true })}>Cancel request</Button>}
                            </div>
                        ))}
                    </div>
                </SectionCard>
                <SectionCard title="Detail">
                    {selected ? (
                        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                            <Row label="Date" value={selected.dateLabel} />
                            <Row label="Work mode" value={selected.workMode ?? '—'} />
                            <Row label="Clock in" value={selected.clockIn ?? '—'} />
                            <Row label="Clock out" value={selected.clockOut ?? '—'} />
                            <Row label="Break" value={formatDuration(selected.breakMinutes)} />
                            <Row label="Clock-in network" value={selected.clockInIp ? `${selected.clockInIp} · ${selected.networkStatus === 'verified' ? 'Verified' : 'Not recorded'}` : 'Not recorded'} />
                            <Row label="Clock-out network" value={selected.clockOutIp ?? 'Not recorded'} />
                            <Row label="Verification" value={selected.verification ?? 'Not recorded'} />
                            {selected.clockInDistance !== null && <Row label="Clock-in distance" value={`${selected.clockInDistance} m`} />}
                            {selected.clockOutDistance !== null && <Row label="Clock-out distance" value={`${selected.clockOutDistance} m`} />}
                            <Row label="Late" value={selected.lateMinutes ? `${selected.lateMinutes} min` : 'No'} />
                            <Row label="Early out" value={selected.earlyMinutes ? `${selected.earlyMinutes} min` : 'No'} />
                        </dl>
                    ) : (
                        <p className="text-sm text-[#64748b]">Select a day.</p>
                    )}
                </SectionCard>
                </div>
            </div>
            </div>
        </HrmsLayout>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2">
            <dt className="text-xs text-[#64748b]">{label}</dt>
            <dd className="mt-0.5 break-words font-medium text-[#0f172a]">{value}</dd>
        </div>
    );
}
