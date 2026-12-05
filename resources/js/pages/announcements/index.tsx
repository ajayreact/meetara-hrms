import { DataTable, bodyCell, bodyRow, headCell } from '@/components/hrms/data-table';
import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, useForm } from '@inertiajs/react';
import { Megaphone } from 'lucide-react';

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';
const areaClass = 'min-h-28 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]';

interface AnnouncementRow {
    id: number;
    title: string;
    category: string;
    visibility: string;
    status: string;
    publishAt: string | null;
    expiresOn: string | null;
    createdBy: string;
    hasAttachment: boolean;
}

export default function AnnouncementsPage({
    workspace,
    announcements = [],
    canManage = false,
    categories = {},
    visibility = {},
    unread = 0,
    notice,
}: HrmsPageProps & {
    announcements?: AnnouncementRow[];
    canManage?: boolean;
    categories?: Record<string, string>;
    visibility?: Record<string, string>;
    unread?: number;
    notice?: string | null;
}) {
    const visible = canManage ? announcements : announcements.filter((item) => item.status === 'Published');

    return (
        <HrmsLayout workspace={workspace} title="Announcements">
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro title="Announcements" subtitle={unread > 0 ? `${unread} unread announcement notification${unread === 1 ? '' : 's'}.` : 'Company notices published for you.'} />
                {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
                {canManage && <AnnouncementForm categories={categories} visibility={visibility} />}
                <SectionCard title={canManage ? 'Company announcements' : 'Published announcements'}>
                    {visible.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-10 text-center">
                            <Megaphone className="mx-auto size-6 text-[#94a3b8]" aria-hidden="true" />
                            <p className="mx-auto mt-2 max-w-sm text-sm text-[#64748b]">No announcements are available.</p>
                        </div>
                    ) : (
                        <DataTable>
                            <thead>
                                <tr>
                                    <th className={headCell}>Title</th>
                                    <th className={headCell}>Category</th>
                                    <th className={headCell}>Status</th>
                                    <th className={headCell}>Published</th>
                                    <th className={headCell}>Author</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visible.map((item) => (
                                    <tr key={item.id} className={bodyRow}>
                                        <td className={bodyCell}>
                                            <Link className="font-medium text-[#2563eb] hover:underline" href={route('hrms.announcements.show', item.id)}>{item.title}</Link>
                                        </td>
                                        <td className={bodyCell}>{item.category}</td>
                                        <td className={bodyCell}><AnnouncementStatus value={item.status} /></td>
                                        <td className={bodyCell}>{item.publishAt ? item.publishAt.slice(0, 10) : '—'}</td>
                                        <td className={bodyCell}>{item.createdBy || 'HR'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </DataTable>
                    )}
                </SectionCard>
            </div>
        </HrmsLayout>
    );
}

function AnnouncementStatus({ value }: { value: string }) {
    const tone = value === 'Published' ? 'Approved' : value === 'Archived' ? 'Cancelled' : value;

    return <StatusBadge value={value} tone={tone} />;
}

function AnnouncementForm({ categories, visibility }: { categories: Record<string, string>; visibility: Record<string, string> }) {
    const form = useForm<{ title: string; description: string; category: string; visibility: string; publish_at: string; expires_on: string; attachment: File | null }>({
        title: '',
        description: '',
        category: Object.keys(categories)[0] ?? 'general',
        visibility: 'company',
        publish_at: '',
        expires_on: '',
        attachment: null,
    });

    return (
        <SectionCard title="New announcement">
            <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); form.post(route('hrms.announcements.store'), { forceFormData: true }); }}>
                <label className="grid min-w-0 gap-1.5 text-sm">
                    <Label>Title</Label>
                    <Input value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} />
                    {form.errors.title && <span className="text-sm text-[#991b1b]">{form.errors.title}</span>}
                </label>
                <label className="grid min-w-0 gap-1.5 text-sm">
                    <Label>Description</Label>
                    <textarea className={areaClass} value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} />
                    {form.errors.description && <span className="text-sm text-[#991b1b]">{form.errors.description}</span>}
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Category</Label>
                        <select className={fieldClass} value={form.data.category} onChange={(event) => form.setData('category', event.target.value)}>
                            {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                    </label>
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Visibility</Label>
                        <select className={fieldClass} value={form.data.visibility} onChange={(event) => form.setData('visibility', event.target.value)}>
                            {Object.entries(visibility).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                    </label>
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Publish date</Label>
                        <input className={fieldClass} type="datetime-local" value={form.data.publish_at} onChange={(event) => form.setData('publish_at', event.target.value)} />
                    </label>
                    <label className="grid min-w-0 gap-1.5 text-sm">
                        <Label>Expiry date</Label>
                        <input className={fieldClass} type="date" value={form.data.expires_on} onChange={(event) => form.setData('expires_on', event.target.value)} />
                    </label>
                </div>
                <label className="grid min-w-0 gap-1.5 text-sm">
                    <Label>Attachment</Label>
                    <FileUpload accept="application/pdf,image/png,image/jpeg" file={form.data.attachment} hint="PDF, PNG, or JPEG." error={form.errors.attachment} onChange={(file) => form.setData('attachment', file)} />
                </label>
                <Button className="w-full sm:w-fit" type="submit" disabled={form.processing}>Save draft</Button>
            </form>
        </SectionCard>
    );
}
