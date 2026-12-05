import { DataTable, bodyCell, headCell } from '@/components/hrms/data-table';
import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { router, useForm } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';

interface HolidayRow {
    id: number | string;
    name: string;
    date: string;
    weekday: string;
    calendar: string;
    officeId: number | null;
    status: string;
    standard?: boolean;
}

interface OfficeOption {
    id: number;
    name: string;
}

const selectClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function HolidaysPage({
    workspace,
    holidays = [],
    calendar = 'india',
    year = new Date().getFullYear(),
    canManage = false,
    offices = [],
    notice,
    error,
}: HrmsPageProps & {
    holidays?: HolidayRow[];
    calendar?: 'india' | 'usa';
    year?: number;
    canManage?: boolean;
    offices?: OfficeOption[];
    notice?: string | null;
    error?: string | null;
}) {
    const form = useForm({
        name: '',
        date: '',
        calendar,
        location_id: '' as number | '',
        status: 'active',
    });

    function filter(nextCalendar: string, nextYear: number) {
        router.get('/holidays', { calendar: nextCalendar, year: nextYear }, { preserveState: true, preserveScroll: true });
    }

    return (
        <HrmsLayout workspace={workspace} title="Holidays">
            <div className="flex min-w-0 flex-col gap-4">
            <PageIntro title="Holidays" subtitle="India dates follow the Central Government gazetted list for 2026 and 2027. United States dates follow the federal holiday schedule, including the observed weekday when a holiday falls on a weekend. A company holiday on the same date replaces the standard one. An office holiday applies only to that office." />
            {(notice || error) && (
                <p className={`rounded-lg border px-3 py-2 text-sm ${error ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]' : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'}`}>{error ?? notice}</p>
            )}
            <div className={`grid min-w-0 grid-cols-1 gap-4 ${canManage ? 'xl:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]' : ''}`}>
            <SectionCard
                title={calendar === 'usa' ? 'United States calendar' : 'India calendar'}
                extra={
                    <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
                        <select aria-label="Holiday calendar" className="h-9 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a] sm:w-auto" value={calendar} onChange={(event) => filter(event.target.value, year)}>
                            <option value="usa">United States</option>
                            <option value="india">India</option>
                        </select>
                        <select aria-label="Holiday year" className="h-9 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a] sm:w-auto" value={year} onChange={(event) => filter(calendar, Number(event.target.value))}>
                            {[year - 1, year, year + 1].map((value) => (
                                <option key={value} value={value}>{value}</option>
                            ))}
                        </select>
                    </div>
                }
            >
                {holidays.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                        <CalendarDays className="mx-auto size-8 text-[#94a3b8]" aria-hidden="true" />
                        <p className="mt-3 text-sm text-[#64748b]">No holidays are recorded for this calendar and year.</p>
                    </div>
                ) : (
                    <DataTable>
                        <thead>
                            <tr>
                                <th className={headCell}>Holiday</th>
                                <th className={headCell}>Date</th>
                                <th className={headCell}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {holidays.map((holiday) => (
                                <tr key={holiday.id}>
                                    <td className="border-t border-[#f1f5f9] px-3 py-3 align-top text-[#0f172a]">
                                        <span className="block font-medium">{holiday.name}</span>
                                        <span className="block text-xs font-normal text-[#64748b]">{holiday.standard ? 'Standard holiday · All offices' : holiday.officeId ? 'One office' : 'Company holiday · All offices'} · {holiday.calendar}</span>
                                        {canManage && !holiday.standard && (
                                            <details className="mt-2">
                                                <summary className="cursor-pointer text-sm font-medium text-[#2563eb]">Edit</summary>
                                                <div className="mt-2 min-w-0">
                                                    <HolidayEditor holiday={holiday} offices={offices} />
                                                </div>
                                            </details>
                                        )}
                                    </td>
                                    <td className={`${bodyCell} whitespace-nowrap`}>{holiday.weekday}, {holiday.date}</td>
                                    <td className={bodyCell}><StatusBadge value={holiday.status === 'inactive' ? 'Inactive' : 'Active'} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </DataTable>
                )}
            </SectionCard>
            {canManage && (
                    <SectionCard title="Add a holiday">
                        <form
                            className="grid grid-cols-1 gap-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                form.post('/holidays');
                            }}
                        >
                            <label className="grid gap-1.5 text-sm text-[#334155]"><Label htmlFor="holiday-name">Name</Label><Input id="holiday-name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />{form.errors.name && <span className="text-xs text-[#dc2626]">{form.errors.name}</span>}</label>
                            <label className="grid gap-1.5 text-sm text-[#334155]"><Label htmlFor="holiday-date">Date</Label><Input id="holiday-date" type="date" value={form.data.date} onChange={(event) => form.setData('date', event.target.value)} />{form.errors.date && <span className="text-xs text-[#dc2626]">{form.errors.date}</span>}</label>
                            <label className="grid gap-1.5 text-sm text-[#334155]">
                                <Label htmlFor="holiday-calendar">Calendar</Label>
                                <select id="holiday-calendar" className={selectClass} value={form.data.calendar} onChange={(event) => form.setData('calendar', event.target.value as 'india' | 'usa')}>
                                    <option value="india">India</option>
                                    <option value="usa">United States</option>
                                </select>
                            </label>
                            <label className="grid gap-1.5 text-sm text-[#334155]">
                                <Label htmlFor="holiday-office">Office</Label>
                                <select id="holiday-office" className={selectClass} value={form.data.location_id} onChange={(event) => form.setData('location_id', event.target.value === '' ? '' : Number(event.target.value))}>
                                    <option value="">All offices</option>
                                    {offices.map((office) => (
                                        <option key={office.id} value={office.id}>{office.name}</option>
                                    ))}
                                </select>
                            </label>
                            <div>
                                <Button type="submit" disabled={form.processing}>Add holiday</Button>
                            </div>
                        </form>
                    </SectionCard>
            )}
            </div>
            </div>
        </HrmsLayout>
    );
}

function HolidayEditor({ holiday, offices }: { holiday: HolidayRow; offices: OfficeOption[] }) {
    const form = useForm({
        name: holiday.name,
        date: holiday.date,
        calendar: holiday.calendar === 'United States' ? 'usa' : 'india',
        location_id: holiday.officeId ?? ('' as number | ''),
        status: holiday.status,
    });

    return (
        <form
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            onSubmit={(event) => {
                event.preventDefault();
                form.put(`/holidays/${holiday.id}`);
            }}
        >
            <Input aria-label={`Name for ${holiday.name}`} className="h-9 w-full min-w-0" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />
            <select aria-label={`Office for ${holiday.name}`} className={selectClass} value={form.data.location_id ?? ''} onChange={(event) => form.setData('location_id', event.target.value === '' ? '' : Number(event.target.value))}>
                <option value="">All offices</option>
                {offices.map((office) => (
                    <option key={office.id} value={office.id}>{office.name}</option>
                ))}
            </select>
            <Button type="submit" variant="outline" disabled={form.processing}>Save</Button>
            <Button
                type="button"
                variant="outline"
                disabled={form.processing}
                onClick={() => { form.transform((data) => ({ ...data, status: holiday.status === 'inactive' ? 'active' : 'inactive' })); form.put(`/holidays/${holiday.id}`); }}
            >
                {holiday.status === 'inactive' ? 'Activate' : 'Deactivate'}
            </Button>
        </form>
    );
}
