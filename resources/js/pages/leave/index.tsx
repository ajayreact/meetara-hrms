import { DataTable, bodyCell, headCell } from '@/components/hrms/data-table';
import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { useForm } from '@inertiajs/react';
import { CalendarRange } from 'lucide-react';

interface Balance {
    id: number;
    code: string;
    name: string;
    booked: string;
    remaining: string;
    recorded: boolean;
}

interface LeaveTypeOption {
    id: number;
    name: string;
    code: string;
}

interface HistoryEvent {
    action: string;
    note: string | null;
    at: string;
}

interface LeaveRow {
    id: number;
    employee: string | null;
    type: string | null;
    start: string;
    end: string;
    days: string;
    reason: string | null;
    status: string;
    reviewerNote: string | null;
    canCancel: boolean;
    canReview: boolean;
    history: HistoryEvent[];
}

interface PolicyRow {
    id: number;
    name: string;
    accrual: string;
    applicableAfterDays: number;
    type: string | null;
}

const selectClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function LeavePage({
    workspace,
    balances = [],
    types = [],
    requests = [],
    queue = [],
    policies = [],
    canApply = false,
    canReview = false,
    canManagePolicies = false,
    halfDaySupported = false,
    notice,
    error,
}: HrmsPageProps & {
    balances?: Balance[];
    types?: LeaveTypeOption[];
    requests?: LeaveRow[];
    queue?: LeaveRow[];
    policies?: PolicyRow[];
    canApply?: boolean;
    canReview?: boolean;
    canManagePolicies?: boolean;
    halfDaySupported?: boolean;
    notice?: string | null;
    error?: string | null;
}) {
    const form = useForm({
        leave_type_id: types[0]?.id ?? '',
        start_date: '',
        end_date: '',
        reason: '',
    });

    return (
        <HrmsLayout workspace={workspace} title="Leave">
            <div className="flex min-w-0 flex-col gap-4">
            <PageIntro title="Leave" subtitle={`${workspace.companyName ?? 'Company'} leave types, balances, and requests.`} />
            {(notice || error) && (
                <p className={`rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>
            )}
            <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <SectionCard title="Balances">
                    {balances.length === 0 ? (
                        <Empty copy="No leave balances are recorded for this account." />
                    ) : (
                        <ul className="grid grid-cols-1 gap-2">
                            {balances.map((leave) => (
                                <li key={leave.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-3 text-sm">
                                    <span className="min-w-0">
                                        <span className="block font-medium text-[#0f172a]">{leave.name}</span>
                                        <span className="block text-xs text-[#64748b]">{leave.recorded ? `Booked ${leave.booked}` : 'No balance recorded'}</span>
                                    </span>
                                    <span className="shrink-0 text-base font-semibold text-[#0f172a]">{leave.recorded ? `${leave.remaining} left` : '—'}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
                <SectionCard title="Apply">
                    {canApply ? (
                        <form
                            className="grid grid-cols-1 gap-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                form.post('/leave');
                            }}
                        >
                            <label className="grid gap-1.5 text-sm text-[#334155]">
                                <Label htmlFor="leave-type">Leave type</Label>
                                <select
                                    id="leave-type"
                                    className={selectClass}
                                    value={form.data.leave_type_id}
                                    onChange={(event) => form.setData('leave_type_id', Number(event.target.value))}
                                >
                                    {types.map((type) => (
                                        <option key={type.id} value={type.id}>{type.name}</option>
                                    ))}
                                </select>
                                {form.errors.leave_type_id && <span className="text-xs text-[#dc2626]">{form.errors.leave_type_id}</span>}
                            </label>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <label className="grid gap-1.5 text-sm text-[#334155]">
                                    <Label htmlFor="from">From</Label>
                                    <Input id="from" type="date" value={form.data.start_date} onChange={(event) => form.setData('start_date', event.target.value)} />
                                    {form.errors.start_date && <span className="text-xs text-[#dc2626]">{form.errors.start_date}</span>}
                                </label>
                                <label className="grid gap-1.5 text-sm text-[#334155]">
                                    <Label htmlFor="to">To</Label>
                                    <Input id="to" type="date" value={form.data.end_date} onChange={(event) => form.setData('end_date', event.target.value)} />
                                    {form.errors.end_date && <span className="text-xs text-[#dc2626]">{form.errors.end_date}</span>}
                                </label>
                            </div>
                            <label className="grid gap-1.5 text-sm text-[#334155]">
                                <Label htmlFor="reason">Reason</Label>
                                <Input id="reason" value={form.data.reason} onChange={(event) => form.setData('reason', event.target.value)} />
                                {form.errors.reason && <span className="text-xs text-[#dc2626]">{form.errors.reason}</span>}
                            </label>
                            <p className="text-xs text-[#64748b]">Working days exclude the company weekend and holidays on your calendar. {halfDaySupported ? 'Half days are available.' : 'Half-day leave is not configured.'}</p>
                            <Button type="submit" disabled={form.processing || types.length === 0}>{form.processing ? 'Submitting…' : 'Submit request'}</Button>
                        </form>
                    ) : (
                        <p className="text-sm text-[#64748b]">This account cannot submit leave requests.</p>
                    )}
                </SectionCard>
            </div>
            <div className={`grid min-w-0 grid-cols-1 gap-4 ${canReview ? 'xl:grid-cols-2' : ''}`}>
                <SectionCard title="History">
                    <RequestTable rows={requests} empty="No leave requests yet." showCancel />
                </SectionCard>
                {canReview && (
                    <SectionCard title="Review queue">
                        <RequestTable rows={queue} empty="No requests are waiting for you." showReview />
                    </SectionCard>
                )}
            </div>
            {!canManagePolicies && (
                <SectionCard title="Leave policies">
                    {policies.length === 0 ? (
                        <Empty copy="No leave policies are recorded." />
                    ) : (
                        <ul className="grid gap-2 text-sm">
                            {policies.map((policy) => (
                                <li key={policy.id} className="rounded-lg border border-[#e2e8f0] px-3 py-2">
                                    <span className="font-medium text-[#0f172a]">{policy.type ?? policy.name}</span>
                                    <span className="mt-0.5 block text-xs text-[#64748b]">Accrual {policy.accrual}. Available after {policy.applicableAfterDays} days.</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            )}
            {canManagePolicies && (
                <SectionCard title="Leave policies">
                    {policies.length === 0 ? (
                        <Empty copy="No leave policies are recorded." />
                    ) : (
                        <ul className="grid gap-3">
                            {policies.map((policy) => (
                                <PolicyEditor key={policy.id} policy={policy} />
                            ))}
                        </ul>
                    )}
                </SectionCard>
            )}
            </div>
        </HrmsLayout>
    );
}

function Empty({ copy }: { copy: string }) {
    return (
        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-8 text-center">
            <CalendarRange className="mx-auto size-8 text-[#94a3b8]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#64748b]">{copy}</p>
        </div>
    );
}

function RequestTable({ rows, empty, showCancel = false, showReview = false }: { rows: LeaveRow[]; empty: string; showCancel?: boolean; showReview?: boolean }) {
    if (rows.length === 0) {
        return <Empty copy={empty} />;
    }

    return (
        <DataTable>
            <thead>
                <tr>
                    {showReview && <th className={headCell}>Employee</th>}
                    <th className={headCell}>Type</th>
                    <th className={headCell}>Dates</th>
                    <th className={headCell}>Days</th>
                    <th className={headCell}>Status</th>
                    <th className={headCell}>Approval</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((item) => (
                    <tr key={item.id} className="align-top">
                        {showReview && <td className={bodyCell}>{item.employee}</td>}
                        <td className={bodyCell}>{item.type ?? '—'}</td>
                        <td className={`${bodyCell} whitespace-nowrap`}>{item.start} – {item.end}</td>
                        <td className={bodyCell}>{item.days}</td>
                        <td className={bodyCell}><StatusBadge value={item.status} /></td>
                        <td className="max-w-xs border-t border-[#f1f5f9] px-3 py-3 align-top text-[#0f172a]">
                            <p className="text-[#334155]">{item.reviewerNote || item.reason || '—'}</p>
                            {item.history.length > 0 && (
                                <ul className="mt-1 space-y-1 text-xs text-[#64748b]">
                                    {item.history.map((event) => (
                                        <li key={`${item.id}-${event.action}-${event.at}`}>{event.action} · {event.at}</li>
                                    ))}
                                </ul>
                            )}
                            {showCancel && item.canCancel && <CancelButton id={item.id} />}
                            {showReview && item.canReview && <ReviewButtons id={item.id} />}
                        </td>
                    </tr>
                ))}
            </tbody>
        </DataTable>
    );
}

function CancelButton({ id }: { id: number }) {
    const form = useForm({ note: '' });

    return (
        <Button type="button" variant="outline" className="mt-2" disabled={form.processing} onClick={() => form.post(`/leave/${id}/cancel`)}>
            Cancel request
        </Button>
    );
}

function ReviewButtons({ id }: { id: number }) {
    const form = useForm({ note: '' });

    return (
        <div className="mt-2 grid min-w-0 gap-2">
            <Input aria-label="Decision note" value={form.data.note} onChange={(event) => form.setData('note', event.target.value)} placeholder="Reason" />
            <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={form.processing} onClick={() => form.post(`/leave/${id}/approve`)}>Approve</Button>
                <Button type="button" variant="outline" disabled={form.processing} onClick={() => form.post(`/leave/${id}/reject`)}>Reject</Button>
            </div>
        </div>
    );
}

function PolicyEditor({ policy }: { policy: PolicyRow }) {
    const form = useForm({ applicable_after_days: policy.applicableAfterDays });

    return (
        <li className="flex min-w-0 flex-wrap items-end justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-3 text-sm">
            <span className="min-w-0">
                <span className="block font-medium text-[#0f172a]">{policy.type ?? policy.name}</span>
                <span className="text-xs text-[#64748b]">Accrual {policy.accrual}</span>
            </span>
            <form
                className="flex min-w-0 flex-wrap items-end gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(`/leave/policies/${policy.id}`);
                }}
            >
                <label className="grid gap-1 text-xs text-[#64748b]">
                    Available after days
                    <Input className="h-9 w-full min-w-0 sm:w-24" type="number" min={0} max={365} value={form.data.applicable_after_days} onChange={(event) => form.setData('applicable_after_days', Number(event.target.value))} />
                </label>
                <Button type="submit" variant="outline" disabled={form.processing}>Save</Button>
            </form>
        </li>
    );
}
