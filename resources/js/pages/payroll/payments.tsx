import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

interface PaymentRow {
    id: number;
    employee: string;
    period: string;
    amount: string;
    currency: string | null;
    status: string;
    method: string | null;
    reference: string | null;
    paidOn: string | null;
    note: string | null;
}

const filters = [
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'paid', label: 'Paid' },
    { value: 'reversed', label: 'Reversed' },
];

const field = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function PaymentsPage({ workspace, payments = [], filter = '', notice, error }: HrmsPageProps & { payments?: PaymentRow[]; filter?: string; notice?: string | null; error?: string | null }) {
    return (
        <HrmsLayout workspace={workspace} title="Payments">
            <div className="min-w-0">
            <PageIntro title="Payments" subtitle="Recording a payment confirms it in Veltrix HRMS. It does not send money to a bank." />
            {(notice || error) && <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>}
            <SectionCard title="Payroll payments">
                <div className="mb-4 flex flex-wrap gap-2">
                    {filters.map((item) => (
                        <Link key={item.value || 'all'} href={item.value ? `/payments?status=${item.value}` : '/payments'} className={`rounded-full px-3 py-1 text-xs font-medium ${filter === item.value ? 'bg-[#2563eb] text-white' : 'border border-[#e2e8f0] bg-white text-[#334155] hover:bg-[#f8fafc] hover:text-[#2563eb]'}`}>{item.label}</Link>
                    ))}
                </div>
                {payments.length === 0 ? <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-8 text-center text-sm text-[#64748b]">No payments are waiting.</p> : (
                    <ul className="grid gap-4 xl:grid-cols-2">
                        {payments.map((payment) => <PaymentEditor key={payment.id} payment={payment} />)}
                    </ul>
                )}
            </SectionCard>
            </div>
        </HrmsLayout>
    );
}

function PaymentEditor({ payment }: { payment: PaymentRow }) {
    const form = useForm({ paid_on: payment.paidOn ?? '', method: payment.method ?? 'bank_transfer', reference: payment.reference ?? '', note: '' });
    const [confirmPay, setConfirmPay] = useState(false);

    return (
        <li className="rounded-xl border border-[#e2e8f0] bg-white p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-medium text-[#0f172a]">{payment.employee} · {payment.period} · {payment.currency ?? ''} {payment.amount}</span>
                <StatusBadge value={payment.status} />
            </div>
            {(payment.paidOn || payment.method || payment.reference) && (
                <p className="mt-2 text-[#334155]">{payment.paidOn ?? 'No date'} · {payment.method ?? 'No method'}{payment.reference ? ` · ${payment.reference}` : ''}</p>
            )}
            {payment.note && <p className="mt-1 text-[#334155]">Note: {payment.note}</p>}
            {payment.status === 'Pending' && (
                <form className="mt-3 grid gap-2 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); form.post(`/payments/${payment.id}`); }}>
                    <Input className={field} aria-label="Payment date" type="date" value={form.data.paid_on} onChange={(event) => form.setData('paid_on', event.target.value)} />
                    <select aria-label="Payment method" className={field} value={form.data.method} onChange={(event) => form.setData('method', event.target.value)}>
                        <option value="bank_transfer">Bank transfer</option>
                        <option value="cheque">Cheque</option>
                        <option value="cash">Cash</option>
                        <option value="other">Other</option>
                    </select>
                    <Input className={field} aria-label="Reference" value={form.data.reference} onChange={(event) => form.setData('reference', event.target.value)} placeholder="Reference" />
                    <label className="flex items-start gap-2 text-[#334155] md:col-span-2"><input type="checkbox" className="mt-0.5" checked={confirmPay} onChange={(event) => setConfirmPay(event.target.checked)} /> This records a confirmation inside Veltrix HRMS. It is not a bank transfer.</label>
                    <InputError message={form.errors.paid_on || form.errors.reference || form.errors.method} />
                    <Button type="submit" disabled={form.processing || !confirmPay}>{form.processing ? 'Working…' : 'Record payment'}</Button>
                </form>
            )}
            {payment.status === 'Paid' && (
                <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); form.post(`/payments/${payment.id}/reverse`); }}>
                    <Input className={`${field} min-w-0 flex-1`} aria-label="Reversal note" value={form.data.note} onChange={(event) => form.setData('note', event.target.value)} placeholder="Reason for reversal" />
                    <Button type="submit" variant="outline" disabled={form.processing}>{form.processing ? 'Working…' : 'Reverse'}</Button>
                    <InputError message={form.errors.note} />
                </form>
            )}
            {payment.status === 'Reversed' && <p className="mt-2 text-[#64748b]">This confirmation was reversed. A second payment row is not created.</p>}
        </li>
    );
}
