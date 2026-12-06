import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { HrmsPageProps } from '@/types/hrms';
import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';

interface HistoryRow {
    id: number;
    effectiveFrom: string;
    currency: string | null;
    basic: string;
    hra: string;
    special: string;
}

interface SalaryRow {
    id: number;
    name: string;
    code: string;
    status: string;
    history: HistoryRow[];
}

interface EditingSalary {
    id: number;
    employeeName: string;
    employeeCode: string;
}

const field = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function SalaryPage({
    workspace,
    rows = [],
    suggestedCurrency = null,
    notice,
    error,
}: HrmsPageProps & { rows?: SalaryRow[]; suggestedCurrency?: string | null; notice?: string | null; error?: string | null }) {
    const [confirmSave, setConfirmSave] = useState(false);
    const [confirmEdit, setConfirmEdit] = useState(false);
    const [editing, setEditing] = useState<EditingSalary | null>(null);
    const form = useForm({
        employee_id: rows[0]?.id ?? '',
        basic: '',
        hra: '0.00',
        special_allowance: '0.00',
        effective_from: '',
        currency: suggestedCurrency ?? '',
    });
    const editForm = useForm({
        basic: '',
        hra: '',
        special_allowance: '',
        effective_from: '',
        currency: '',
    });
    const selected = rows.find((row) => row.id === Number(form.data.employee_id));

    function openEdit(employee: SalaryRow, item: HistoryRow) {
        setEditing({ id: item.id, employeeName: employee.name, employeeCode: employee.code });
        setConfirmEdit(false);
        editForm.clearErrors();
        editForm.setData({
            basic: item.basic,
            hra: item.hra,
            special_allowance: item.special,
            effective_from: item.effectiveFrom,
            currency: item.currency ?? '',
        });
    }

    return (
        <HrmsLayout workspace={workspace} title="Salary">
            <div className="min-w-0">
            <PageIntro title="Salary" subtitle="Each change is a new effective date. Earlier salary records stay in place." />
            {(notice || error) && (
                <p className={`mb-4 rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>
                    {error ?? notice}
                </p>
            )}
            <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
                <SectionCard title="New salary record">
                    <form
                        className="grid gap-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post('/salary', { preserveScroll: true });
                        }}
                    >
                        <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                            <Label htmlFor="salary-employee">Employee</Label>
                            <select
                                id="salary-employee"
                                className={`${field} ${selected && selected.history.length > 0 ? 'text-[#166534]' : 'text-[#334155]'}`}
                                value={form.data.employee_id}
                                onChange={(event) => form.setData('employee_id', Number(event.target.value))}
                            >
                                {rows.map((row) => {
                                    const added = row.history.length > 0;

                                    return (
                                        <option key={row.id} value={row.id} style={{ color: added ? '#166534' : '#334155' }}>
                                            {row.name} · {row.code} · {added ? 'Salary Added' : 'Not Added'}
                                        </option>
                                    );
                                })}
                            </select>
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                <Label htmlFor="basic">Basic</Label>
                                <Input id="basic" className={field} value={form.data.basic} onChange={(event) => form.setData('basic', event.target.value)} />
                                <InputError message={form.errors.basic} />
                            </label>
                            <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                <Label htmlFor="hra">HRA</Label>
                                <Input id="hra" className={field} value={form.data.hra} onChange={(event) => form.setData('hra', event.target.value)} />
                                <InputError message={form.errors.hra} />
                            </label>
                            <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                <Label htmlFor="special">Special allowance</Label>
                                <Input
                                    id="special"
                                    className={field}
                                    value={form.data.special_allowance}
                                    onChange={(event) => form.setData('special_allowance', event.target.value)}
                                />
                                <InputError message={form.errors.special_allowance} />
                            </label>
                            <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                <Label htmlFor="effective">Effective from</Label>
                                <Input
                                    id="effective"
                                    className={field}
                                    type="date"
                                    value={form.data.effective_from}
                                    onChange={(event) => form.setData('effective_from', event.target.value)}
                                />
                                <InputError message={form.errors.effective_from} />
                            </label>
                        </div>
                        <label className="grid max-w-40 gap-1.5 text-sm text-[#0f172a]">
                            <Label htmlFor="currency">Currency</Label>
                            <Input
                                id="currency"
                                className={field}
                                maxLength={3}
                                value={form.data.currency}
                                onChange={(event) => form.setData('currency', event.target.value.toUpperCase())}
                                placeholder="Three-letter code"
                            />
                            <InputError message={form.errors.currency} />
                        </label>
                        <p className="text-xs leading-5 text-[#64748b]">
                            Earlier salary records stay in place. Recurring deductions and statutory rates are not configured, so they are not
                            calculated here.{suggestedCurrency ? ` The company default for a new record is ${suggestedCurrency}.` : ''}
                        </p>
                        <label className="flex items-start gap-2 text-sm text-[#334155]">
                            <input type="checkbox" className="mt-0.5" checked={confirmSave} onChange={(event) => setConfirmSave(event.target.checked)} /> Save this as a
                            new salary record. It does not replace earlier effective dates.
                        </label>
                        <Button type="submit" disabled={form.processing || rows.length === 0 || !confirmSave}>
                            {form.processing ? 'Working…' : 'Save salary record'}
                        </Button>
                    </form>
                </SectionCard>
                <SectionCard
                    title="History"
                    extra={
                        <Input
                            aria-label="Search employees"
                            className="h-10 w-full min-w-0 border-[#e2e8f0] text-sm text-[#0f172a] sm:w-48"
                            placeholder="Search"
                            onChange={(event) => router.get('/salary', { search: event.target.value }, { preserveState: true, replace: true })}
                        />
                    }
                >
                    {rows.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-3 py-8 text-center text-sm text-[#64748b]">No employees are available for salary records.</p>
                    ) : (
                        <ul className="space-y-4">
                            {rows.map((row) => (
                                <li key={row.id} className="rounded-xl border border-[#e2e8f0] bg-white p-3 text-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <span className="font-medium text-[#0f172a]">
                                            {row.name} · {row.code}
                                        </span>
                                        <StatusBadge value={row.status} />
                                    </div>
                                    {row.history.length === 0 ? (
                                        <p className="mt-2 text-[#64748b]">No salary record yet.</p>
                                    ) : (
                                        <div className="mt-2 overflow-x-auto">
                                            <table className="w-full min-w-[32rem] text-left text-xs">
                                                <thead className="text-[#64748b]">
                                                    <tr>
                                                        <th className="py-1 font-medium">Effective</th>
                                                        <th className="py-1 font-medium">Currency</th>
                                                        <th className="py-1 font-medium">Basic</th>
                                                        <th className="py-1 font-medium">HRA</th>
                                                        <th className="py-1 font-medium">Special</th>
                                                        <th className="py-1 text-right font-medium">
                                                            <span className="sr-only">Actions</span>
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {row.history.map((item, index) => (
                                                        <tr key={item.id} className="border-t border-[#e2e8f0]">
                                                            <td className="py-1.5 text-[#0f172a]">
                                                                {item.effectiveFrom}
                                                                {index === 0 ? ' · Latest' : ''}
                                                            </td>
                                                            <td className="text-[#334155]">{item.currency ?? 'No currency'}</td>
                                                            <td className="text-[#334155]">{item.basic}</td>
                                                            <td className="text-[#334155]">{item.hra}</td>
                                                            <td className="text-[#334155]">{item.special}</td>
                                                            <td className="py-1.5 text-right">
                                                                <Button type="button" size="sm" variant="outline" onClick={() => openEdit(row, item)}>
                                                                    Edit
                                                                </Button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>
            </div>
            <Sheet
                open={editing !== null}
                onOpenChange={(open) => {
                    if (!open) setEditing(null);
                }}
            >
                <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
                    <SheetHeader className="pr-8 text-left">
                        <SheetTitle>Edit salary</SheetTitle>
                        <SheetDescription>{editing ? `${editing.employeeName} · ${editing.employeeCode}` : 'Salary record'}</SheetDescription>
                    </SheetHeader>
                    {editing && (
                        <form
                            className="mt-6 grid gap-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                editForm.put(`/salary/${editing.id}`, {
                                    preserveScroll: true,
                                    onSuccess: (page) => {
                                        const nextError = (page.props as { error?: string | null }).error;

                                        if (!nextError) {
                                            setEditing(null);
                                            setConfirmEdit(false);
                                        }
                                    },
                                });
                            }}
                        >
                            <p className="text-xs leading-5 text-[#64748b]">This updates the selected record. Other effective dates stay in place.</p>
                            {error && <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#991b1b]">{error}</p>}
                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                    <Label htmlFor="edit-basic">Basic</Label>
                                    <Input
                                        id="edit-basic"
                                        className={field}
                                        value={editForm.data.basic}
                                        onChange={(event) => editForm.setData('basic', event.target.value)}
                                    />
                                    <InputError message={editForm.errors.basic} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                    <Label htmlFor="edit-hra">HRA</Label>
                                    <Input
                                        id="edit-hra"
                                        className={field}
                                        value={editForm.data.hra}
                                        onChange={(event) => editForm.setData('hra', event.target.value)}
                                    />
                                    <InputError message={editForm.errors.hra} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                    <Label htmlFor="edit-special">Special allowance</Label>
                                    <Input
                                        id="edit-special"
                                        className={field}
                                        value={editForm.data.special_allowance}
                                        onChange={(event) => editForm.setData('special_allowance', event.target.value)}
                                    />
                                    <InputError message={editForm.errors.special_allowance} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm text-[#0f172a]">
                                    <Label htmlFor="edit-effective">Effective from</Label>
                                    <Input
                                        id="edit-effective"
                                        className={field}
                                        type="date"
                                        value={editForm.data.effective_from}
                                        onChange={(event) => editForm.setData('effective_from', event.target.value)}
                                    />
                                    <InputError message={editForm.errors.effective_from} />
                                </label>
                            </div>
                            <label className="grid max-w-40 gap-1.5 text-sm text-[#0f172a]">
                                <Label htmlFor="edit-currency">Currency</Label>
                                <Input
                                    id="edit-currency"
                                    className={field}
                                    maxLength={3}
                                    value={editForm.data.currency}
                                    onChange={(event) => editForm.setData('currency', event.target.value.toUpperCase())}
                                />
                                <InputError message={editForm.errors.currency} />
                            </label>
                            <label className="flex items-start gap-2 text-sm text-[#334155]">
                                <input type="checkbox" className="mt-0.5" checked={confirmEdit} onChange={(event) => setConfirmEdit(event.target.checked)} /> Update this
                                salary record. Other effective dates stay in place.
                            </label>
                            <Button type="submit" disabled={editForm.processing || !confirmEdit}>
                                {editForm.processing ? 'Working…' : 'Save changes'}
                            </Button>
                        </form>
                    )}
                </SheetContent>
            </Sheet>
        </HrmsLayout>
    );
}
