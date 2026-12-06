import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import type { HrmsPageProps } from '@/types/hrms';
import { Link } from '@inertiajs/react';

interface Payslip {
    id: number;
    company: string | null;
    employee: string;
    code: string;
    title: string | null;
    department: string | null;
    joined: string | null;
    period: string;
    currency: string | null;
    basic: string;
    hra: string;
    special: string;
    gross: string;
    deductions: string;
    deductionsConfigured: boolean;
    deductionNotice: string;
    net: string;
    paidOn: string | null;
    paymentStatus: string;
    paymentMethod: string | null;
    reference: string;
    generated: string;
}

export default function PayslipShow({ workspace, payslip }: HrmsPageProps & { payslip: Payslip }) {
    const money = (amount: string) => `${payslip.currency ?? ''} ${amount}`.trim();

    return (
        <HrmsLayout workspace={workspace} title="Payslip">
            <div className="min-w-0">
            <PageIntro title="Payslip" subtitle="Generated from the processed payroll record." />
            <div className="mb-4 flex flex-wrap gap-3">
                <Link href="/payslips" className="text-sm font-medium text-[#2563eb] hover:underline">Back</Link>
                <Button asChild size="sm"><a href={`/payslips/${payslip.id}/pdf`}>Download PDF</a></Button>
            </div>
            <article className="payslip-sheet mx-auto max-w-3xl rounded-2xl border border-[#e2e8f0] bg-white p-4 text-[#0f172a] shadow-sm sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] pb-4">
                    <img src="/brand/veltrix-logo.png" alt="Veltrix" className="h-10 w-auto" />
                    <div className="text-right text-sm">
                        <p className="font-semibold text-[#0f172a]">{payslip.company}</p>
                        <p className="text-[#64748b]">{payslip.reference}</p>
                    </div>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-[#64748b]">Employee</dt><dd className="font-medium text-[#0f172a]">{payslip.employee} · {payslip.code}</dd></div>
                    <div><dt className="text-[#64748b]">Role</dt><dd className="font-medium text-[#0f172a]">{payslip.title ?? 'Not recorded'}{payslip.department ? ` · ${payslip.department}` : ''}</dd></div>
                    <div><dt className="text-[#64748b]">Period</dt><dd className="font-medium text-[#0f172a]">{payslip.period}</dd></div>
                    <div><dt className="text-[#64748b]">Joined</dt><dd className="font-medium text-[#0f172a]">{payslip.joined ?? 'Not recorded'}</dd></div>
                    <div><dt className="text-[#64748b]">Payment status</dt><dd className="mt-1"><StatusBadge value={payslip.paymentStatus} /></dd></div>
                    <div><dt className="text-[#64748b]">Payment date</dt><dd className="font-medium text-[#0f172a]">{payslip.paidOn ?? 'Not recorded'}</dd></div>
                </dl>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <table className="w-full min-w-0 text-sm"><tbody>
                        <tr><th className="border-b border-[#e2e8f0] py-2 text-left text-[#0f172a]" colSpan={2}>Earnings</th></tr>
                        <tr className="border-b border-[#e2e8f0]"><td className="py-2 text-[#334155]">Basic</td><td className="py-2 text-right text-[#0f172a]">{money(payslip.basic)}</td></tr>
                        <tr className="border-b border-[#e2e8f0]"><td className="py-2 text-[#334155]">HRA</td><td className="py-2 text-right text-[#0f172a]">{money(payslip.hra)}</td></tr>
                        <tr><td className="py-2 text-[#334155]">Special allowance</td><td className="py-2 text-right text-[#0f172a]">{money(payslip.special)}</td></tr>
                    </tbody></table>
                    <table className="w-full min-w-0 text-sm"><tbody>
                        <tr><th className="border-b border-[#e2e8f0] py-2 text-left text-[#0f172a]" colSpan={2}>Deductions</th></tr>
                        <tr className="border-b border-[#e2e8f0]"><td colSpan={2} className="py-2 text-[#334155]">{payslip.deductionNotice}</td></tr>
                        {payslip.deductionsConfigured && <tr><td className="py-2 text-[#334155]">Configured deductions</td><td className="py-2 text-right text-[#0f172a]">{money(payslip.deductions)}</td></tr>}
                    </tbody></table>
                </div>
                <dl className="mt-6 grid gap-3 border-t border-[#e2e8f0] pt-4 text-sm sm:grid-cols-3">
                    <div className="flex justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2"><dt className="text-[#64748b]">Gross</dt><dd className="font-medium text-[#0f172a]">{money(payslip.gross)}</dd></div>
                    <div className="flex justify-between gap-3 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2"><dt className="text-[#64748b]">Deductions</dt><dd className="font-medium text-[#0f172a]">{money(payslip.deductions)}</dd></div>
                    <div className="flex justify-between gap-3 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 font-semibold"><dt className="text-[#1e3a8a]">Net payable</dt><dd className="text-[#1e3a8a]">{money(payslip.net)}</dd></div>
                </dl>
                <p className="mt-4 text-xs leading-5 text-[#64748b]">Generated {payslip.generated}. Currency: {payslip.currency ?? 'not recorded'}. Method: {payslip.paymentMethod ?? 'not recorded'}. A recorded payment is not a bank transfer.</p>
            </article>
            </div>
        </HrmsLayout>
    );
}
