import { DataTable, headCell } from '@/components/hrms/data-table';
import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { useForm } from '@inertiajs/react';
import { Timer } from 'lucide-react';

interface Entry {
    id: number;
    employee: string;
    date: string;
    requestedHours: string;
    status: string;
    rawStatus: string;
    reason: string | null;
    payroll: string;
}

const cell = 'border-t border-[#f1f5f9] px-3 py-3 align-top text-sm text-[#0f172a]';

export default function OvertimePage({ workspace, entries = [], canReview = false, notice, error }: HrmsPageProps & { entries?: Entry[]; canReview?: boolean; notice?: string | null; error?: string | null }) {
    const form = useForm({ work_date: '', hours: '', reason: '' });
    const decision = useForm({ decision: '' });

    return (
        <HrmsLayout workspace={workspace} title="Overtime">
            <div className="flex min-w-0 flex-col gap-4">
            <PageIntro title="Overtime" subtitle="Requests are saved. Approved hours are not paid until an overtime rate is configured." />
            {(notice || error) && <p className={`rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>}
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <SectionCard title="Request">
                    <form className="grid grid-cols-1 gap-3" onSubmit={(event) => { event.preventDefault(); form.post('/overtime'); }}>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <label className="grid gap-1.5 text-sm text-[#334155]"><Label htmlFor="ot-date">Date</Label><Input id="ot-date" type="date" value={form.data.work_date} onChange={(event) => form.setData('work_date', event.target.value)} /><InputError message={form.errors.work_date} /></label>
                            <label className="grid gap-1.5 text-sm text-[#334155]"><Label htmlFor="ot-hours">Hours</Label><Input id="ot-hours" value={form.data.hours} onChange={(event) => form.setData('hours', event.target.value)} placeholder="1 or 1.5" /><InputError message={form.errors.hours} /></label>
                        </div>
                        <label className="grid gap-1.5 text-sm text-[#334155]"><Label htmlFor="ot-reason">Reason</Label><textarea id="ot-reason" className="min-h-20 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]" value={form.data.reason} onChange={(event) => form.setData('reason', event.target.value)} /><InputError message={form.errors.reason} /></label>
                        <Button type="submit" disabled={form.processing}>{form.processing ? 'Working…' : 'Submit request'}</Button>
                    </form>
                </SectionCard>
                <SectionCard title="Requests">
                    {entries.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                            <Timer className="mx-auto size-8 text-[#94a3b8]" aria-hidden="true" />
                            <p className="mt-3 text-sm text-[#64748b]">No overtime requests yet.</p>
                        </div>
                    ) : (
                        <DataTable>
                            <thead>
                                <tr>
                                    <th className={headCell}>Employee</th>
                                    <th className={headCell}>Date</th>
                                    <th className={headCell}>Hours</th>
                                    <th className={headCell}>Payroll</th>
                                    <th className={headCell}>Status</th>
                                    <th className={headCell}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {entries.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className={cell}>
                                            <span className="font-medium">{entry.employee}</span>
                                            {entry.reason && <span className="mt-1 block text-xs font-normal text-[#64748b]">{entry.reason}</span>}
                                        </td>
                                        <td className={`${cell} whitespace-nowrap`}>{entry.date}</td>
                                        <td className={cell}>{entry.requestedHours}</td>
                                        <td className={cell}>{entry.payroll}</td>
                                        <td className={cell}><StatusBadge value={entry.status} /></td>
                                        <td className={cell}>
                                            <div className="flex flex-wrap gap-2">
                                                {canReview && entry.rawStatus === 'pending' && (
                                                    <>
                                                        <Button type="button" size="sm" disabled={decision.processing} onClick={() => { decision.transform(() => ({ decision: 'approved' })); decision.post(`/overtime/${entry.id}/decide`); }}>Approve</Button>
                                                        <Button type="button" size="sm" variant="outline" disabled={decision.processing} onClick={() => { decision.transform(() => ({ decision: 'rejected' })); decision.post(`/overtime/${entry.id}/decide`); }}>Reject</Button>
                                                    </>
                                                )}
                                                {entry.rawStatus === 'pending' && <Button type="button" size="sm" variant="outline" disabled={decision.processing} onClick={() => decision.post(`/overtime/${entry.id}/cancel`)}>Cancel</Button>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </DataTable>
                    )}
                </SectionCard>
            </div>
            </div>
        </HrmsLayout>
    );
}
