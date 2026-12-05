import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard, StatusBadge } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { Link, router, useForm } from '@inertiajs/react';

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';
const areaClass = 'min-h-24 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]';

interface Announcement {
    id: number;
    title: string;
    description: string;
    category: string;
    categoryKey: string;
    visibility: string;
    visibilityKey: string;
    status: string;
    publishAt: string | null;
    expiresOn: string | null;
    createdBy: string;
    hasAttachment: boolean;
    attachmentName: string;
}

export default function AnnouncementShow({ workspace, announcement, canManage = false }: HrmsPageProps & { announcement: Announcement; canManage?: boolean }) {
    const tone = announcement.status === 'Published' ? 'Approved' : announcement.status === 'Archived' ? 'Cancelled' : announcement.status;

    return (
        <HrmsLayout workspace={workspace} title={announcement.title}>
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro
                    title={announcement.title}
                    subtitle={`${announcement.category} · ${announcement.status}`}
                    actions={<Button variant="outline" asChild><Link href={route('hrms.announcements')}>Back</Link></Button>}
                />
                <SectionCard title="Announcement" extra={<StatusBadge value={announcement.status} tone={tone} />}>
                    <p className="text-sm text-[#64748b]">Published {announcement.publishAt ? announcement.publishAt.slice(0, 16).replace('T', ' ') : 'not yet'} · {announcement.createdBy || 'HR'}{announcement.expiresOn ? ` · Expires ${announcement.expiresOn}` : ''}</p>
                    <p className="mt-1 text-sm text-[#64748b]">{announcement.visibility}</p>
                    <p className="mt-4 text-sm leading-6 whitespace-pre-wrap text-[#334155]">{announcement.description}</p>
                    {announcement.hasAttachment && (
                        <a className="mt-4 inline-flex text-sm font-medium text-[#2563eb] hover:underline" href={route('hrms.announcements.attachment', announcement.id)}>{announcement.attachmentName || 'Download attachment'}</a>
                    )}
                    {canManage && announcement.status !== 'Archived' && (
                        <AnnouncementEditor announcement={announcement} />
                    )}
                </SectionCard>
            </div>
        </HrmsLayout>
    );
}

function AnnouncementEditor({ announcement }: { announcement: Announcement }) {
    const form = useForm({
        title: announcement.title,
        description: announcement.description,
        category: announcement.categoryKey,
        visibility: announcement.visibilityKey,
        publish_at: announcement.publishAt ? announcement.publishAt.slice(0, 16).replace(' ', 'T') : '',
        expires_on: announcement.expiresOn ?? '',
    });

    return (
        <form
            className="mt-5 grid gap-3 border-t border-[#e2e8f0] pt-4"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(route('hrms.announcements.update', announcement.id));
            }}
        >
            <label className="grid min-w-0 gap-1.5 text-sm">
                <Label>Title</Label>
                <Input value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} />
            </label>
            <label className="grid min-w-0 gap-1.5 text-sm">
                <Label>Description</Label>
                <textarea className={areaClass} value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1.5 text-sm">
                    <Label>Category</Label>
                    <select className={fieldClass} value={form.data.category} onChange={(event) => form.setData('category', event.target.value)}>
                        <option value="general">General Updates</option>
                        <option value="hr">HR Notices</option>
                        <option value="holiday">Holidays</option>
                        <option value="payroll">Payroll Updates</option>
                        <option value="event">Company Events</option>
                        <option value="important">Important Notices</option>
                    </select>
                </label>
                <label className="grid min-w-0 gap-1.5 text-sm">
                    <Label>Visibility</Label>
                    <select className={fieldClass} value={form.data.visibility} onChange={(event) => form.setData('visibility', event.target.value)}>
                        <option value="company">Everyone in the company</option>
                        <option value="employees">Employees and team leads</option>
                        <option value="hr">HR and company admin</option>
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
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" type="submit" disabled={form.processing}>Save changes</Button>
                {announcement.status !== 'Published' && announcement.status !== 'Expired' && (
                    <Button type="button" onClick={() => router.post(route('hrms.announcements.publish', announcement.id))}>Publish</Button>
                )}
                <Button variant="outline" type="button" onClick={() => router.post(route('hrms.announcements.archive', announcement.id))}>Archive</Button>
            </div>
        </form>
    );
}
