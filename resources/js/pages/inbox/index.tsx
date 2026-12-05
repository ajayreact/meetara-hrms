import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { SectionCard } from '@/components/hrms/section-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HrmsPageProps } from '@/types/hrms';
import { router, useForm } from '@inertiajs/react';
import {
    Bell,
    CalendarDays,
    ClipboardList,
    Clock,
    ExternalLink,
    LifeBuoy,
    Mail,
    MailOpen,
    PenLine,
    Receipt,
    Send,
    UserRound,
    type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

const fieldClass = 'h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';
const areaClass = 'min-h-28 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-sm text-[#0f172a]';

interface Notice {
    id: string;
    title: string;
    message: string;
    url: string;
    read: boolean;
    at: string;
    direction?: 'in' | 'out';
    kind?: 'mail' | 'notice';
    topic?: 'announcement' | 'leave' | 'attendance' | 'payslip' | 'document' | 'notice';
    from?: string;
    to?: string;
}

interface Recipient {
    id: number;
    name: string;
    email: string;
}

type Mailbox = 'inbox' | 'sent';

type NoticeFilter = 'all' | 'unread' | 'read';

function stamp(value: string): { date: string; time: string; combined: string } {
    const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value);

    if (!match) {
        return { date: value, time: '', combined: value };
    }

    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]));
    const day = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

    return { date: day, time, combined: `${day}, ${time}` };
}

function preview(message: string): string {
    const line = message.replace(/\s+/g, ' ').trim();

    return line.length > 78 ? `${line.slice(0, 75)}…` : line;
}

function noticeStyle(title: string, kind?: string): { icon: LucideIcon; tone: string } {
    if (kind === 'mail') {
        return { icon: Mail, tone: 'bg-[#eff6ff] text-[#2563eb]' };
    }

    const value = title.toLowerCase();

    if (value.includes('employee') || value.includes('joined')) {
        return { icon: UserRound, tone: 'bg-[#eff6ff] text-[#2563eb]' };
    }

    if (value.includes('onboarding')) {
        return { icon: ClipboardList, tone: 'bg-[#fffbeb] text-[#d97706]' };
    }

    if (value.includes('leave')) {
        return { icon: CalendarDays, tone: 'bg-[#f0fdf4] text-[#16a34a]' };
    }

    if (value.includes('payroll') || value.includes('payslip')) {
        return { icon: Receipt, tone: 'bg-[#eff6ff] text-[#1d4ed8]' };
    }

    if (value.includes('overtime')) {
        return { icon: Clock, tone: 'bg-[#fffbeb] text-[#d97706]' };
    }

    if (value.includes('help') || value.includes('ticket')) {
        return { icon: LifeBuoy, tone: 'bg-[#eff6ff] text-[#2563eb]' };
    }

    return { icon: Bell, tone: 'bg-[#f1f5f9] text-[#64748b]' };
}

export default function InboxPage({
    workspace,
    notifications = [],
    recipients = [],
    canCompose = false,
    notice,
}: HrmsPageProps & { notifications?: Notice[]; recipients?: Recipient[]; canCompose?: boolean; notice?: string | null }) {
    const [composing, setComposing] = useState(false);
    const [mailbox, setMailbox] = useState<Mailbox>('inbox');
    const [filter, setFilter] = useState<NoticeFilter>('all');
    const [topic, setTopic] = useState<'all' | 'leave' | 'attendance' | 'payslip' | 'announcement' | 'document'>('all');
    const [order, setOrder] = useState<'newest' | 'oldest'>('newest');
    const [active, setActive] = useState(notifications[0]?.id ?? '');
    const form = useForm({ recipient_id: '', subject: '', message: '' });
    const unreadCount = notifications.filter((item) => item.direction !== 'out' && !item.read).length;
    const mailboxRows = useMemo(
        () => notifications.filter((item) => (mailbox === 'sent' ? item.direction === 'out' : item.direction !== 'out')),
        [notifications, mailbox],
    );
    const mailboxUnread = mailboxRows.filter((item) => !item.read).length;
    const visible = useMemo(() => {
        const rows = mailboxRows.filter((item) => (filter === 'all' || (filter === 'unread' ? !item.read : item.read)) && (topic === 'all' || item.topic === topic));

        return [...rows].sort((left, right) => (order === 'newest' ? right.at.localeCompare(left.at) : left.at.localeCompare(right.at)));
    }, [mailboxRows, filter, order, topic]);
    const message = visible.find((item) => item.id === active) ?? visible[0] ?? null;
    const filters: Array<{ id: NoticeFilter; label: string; count: number }> = [
        { id: 'all', label: 'All', count: mailboxRows.length },
        { id: 'unread', label: 'Unread', count: mailboxUnread },
        { id: 'read', label: 'Read', count: mailboxRows.length - mailboxUnread },
    ];

    return (
        <HrmsLayout workspace={workspace} title="Inbox">
            <div className="flex min-w-0 flex-col gap-4">
                <PageIntro
                    title="Inbox"
                    subtitle="Notices and messages stay in the app. They are not sent by email, SMS, or push."
                    mark={
                        <span className="flex size-10 items-center justify-center rounded-xl bg-[#2563eb] text-white" aria-hidden="true">
                            <Mail className="size-5" />
                        </span>
                    }
                    actions={
                        canCompose ? (
                            <Button type="button" onClick={() => setComposing((open) => !open)}>
                                <PenLine aria-hidden="true" />
                                {composing ? 'Close' : 'Compose'}
                            </Button>
                        ) : undefined
                    }
                />
                {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
                {composing && canCompose && (
                    <SectionCard title="New message">
                        <p className="text-sm text-[#64748b]">This is saved in the recipient&apos;s inbox. It is not sent by email.</p>
                        {recipients.length === 0 ? (
                            <p className="mt-3 text-sm text-[#64748b]">No other active accounts in your company can receive a message.</p>
                        ) : (
                            <form
                                className="mt-4 grid gap-3"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    form.post('/inbox', {
                                        preserveScroll: true,
                                        onSuccess: () => {
                                            form.reset();
                                            setComposing(false);
                                            setMailbox('sent');
                                            setFilter('all');
                                        },
                                    });
                                }}
                            >
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label htmlFor="mail-to">To</Label>
                                    <select
                                        id="mail-to"
                                        className={fieldClass}
                                        value={form.data.recipient_id}
                                        onChange={(event) => form.setData('recipient_id', event.target.value)}
                                        required
                                    >
                                        <option value="">Choose a person</option>
                                        {recipients.map((person) => (
                                            <option key={person.id} value={person.id}>
                                                {person.name} ({person.email})
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={form.errors.recipient_id} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label htmlFor="mail-subject">Subject</Label>
                                    <Input
                                        id="mail-subject"
                                        value={form.data.subject}
                                        maxLength={191}
                                        onChange={(event) => form.setData('subject', event.target.value)}
                                        required
                                    />
                                    <InputError message={form.errors.subject} />
                                </label>
                                <label className="grid min-w-0 gap-1.5 text-sm">
                                    <Label htmlFor="mail-body">Message</Label>
                                    <textarea
                                        id="mail-body"
                                        className={areaClass}
                                        value={form.data.message}
                                        maxLength={5000}
                                        onChange={(event) => form.setData('message', event.target.value)}
                                        required
                                    />
                                    <InputError message={form.errors.message} />
                                </label>
                                <div>
                                    <Button className="w-full sm:w-fit" type="submit" disabled={form.processing}>
                                        <Send aria-hidden="true" />
                                        {form.processing ? 'Sending…' : 'Send inside the app'}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </SectionCard>
                )}
                {notifications.length === 0 ? (
                    <section className="rounded-xl border border-[#e2e8f0] bg-white px-6 py-16 text-center shadow-sm">
                        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#eff6ff] text-[#2563eb]" aria-hidden="true">
                            <Mail className="size-5" />
                        </span>
                        <h2 className="mt-3 text-base font-semibold text-[#0f172a]">No notices yet</h2>
                        <p className="mx-auto mt-1 max-w-sm text-sm text-[#64748b]">
                            Saved account notices and messages from people in your company will appear here.
                        </p>
                    </section>
                ) : (
                    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
                        <section className="min-w-0 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1f5f9] px-4 py-3">
                                <div className="flex rounded-lg bg-[#f1f5f9] p-0.5">
                                    {(['inbox', 'sent'] as const).map((item) => (
                                        <button
                                            key={item}
                                            type="button"
                                            aria-pressed={mailbox === item}
                                            className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${mailbox === item ? 'bg-white text-[#0f172a] shadow-sm' : 'text-[#64748b] hover:text-[#0f172a]'}`}
                                            onClick={() => setMailbox(item)}
                                        >
                                            {item === 'inbox' ? 'Inbox' : 'Sent'}
                                        </button>
                                    ))}
                                </div>
                                <span className="rounded-full bg-[#eff6ff] px-2.5 py-1 text-xs font-medium text-[#1d4ed8]">{unreadCount} unread</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 border-b border-[#f1f5f9] px-3 py-3">
                                {filters.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        aria-pressed={filter === item.id}
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${filter === item.id ? 'bg-[#2563eb] text-white' : 'bg-[#f1f5f9] text-[#475569]'}`}
                                        onClick={() => setFilter(item.id)}
                                    >
                                        {item.id === 'unread' && (
                                            <span
                                                className={`size-1.5 rounded-full ${filter === item.id ? 'bg-white' : 'bg-[#dc2626]'}`}
                                                aria-hidden="true"
                                            />
                                        )}
                                        {item.label}
                                        <span className={filter === item.id ? 'text-[#dbeafe]' : 'text-[#94a3b8]'}>({item.count})</span>
                                    </button>
                                ))}
                                <label className="w-full min-w-0 text-sm text-[#64748b] sm:ml-auto sm:w-auto">
                                    <span className="sr-only">Sort notices</span>
                                    <select
                                        className={fieldClass}
                                        value={order}
                                        onChange={(event) => setOrder(event.target.value === 'oldest' ? 'oldest' : 'newest')}
                                    >
                                        <option value="newest">Newest first</option>
                                        <option value="oldest">Oldest first</option>
                                    </select>
                                </label>
                            </div>
                            <div className="flex flex-wrap gap-2 border-b border-[#f1f5f9] px-3 py-2">
                                {(['all', 'leave', 'attendance', 'payslip', 'announcement', 'document'] as const).map((item) => (
                                    <button
                                        key={item}
                                        type="button"
                                        className={`rounded-full px-3 py-1 text-xs font-medium ${topic === item ? 'bg-[#0f172a] text-white' : 'bg-[#f1f5f9] text-[#475569]'}`}
                                        onClick={() => setTopic(item)}
                                    >
                                        {item === 'all' ? 'All topics' : item}
                                    </button>
                                ))}
                            </div>
                            {visible.length === 0 ? (
                                <p className="px-4 py-8 text-sm text-[#64748b]">{emptyMailbox(mailbox, filter)}</p>
                            ) : (
                                <ul className="max-h-[28rem] overflow-y-auto lg:max-h-[70vh]">
                                    {visible.map((item) => {
                                        const style = noticeStyle(item.title, item.kind);
                                        const when = stamp(item.at);
                                        const selected = item.id === message?.id;

                                        return (
                                            <li key={item.id}>
                                                <button
                                                    type="button"
                                                    aria-current={selected ? 'true' : undefined}
                                                    className={`flex w-full min-w-0 items-start gap-3 border-b border-[#f1f5f9] px-4 py-3 text-left ${selected ? 'bg-[#eff6ff]' : 'hover:bg-[#f8fafc]'}`}
                                                    onClick={() => setActive(item.id)}
                                                >
                                                    <span
                                                        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${style.tone}`}
                                                        aria-hidden="true"
                                                    >
                                                        <style.icon className="size-4" />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span
                                                            className={`block truncate text-sm ${item.read ? 'font-medium text-[#334155]' : 'font-semibold text-[#0f172a]'}`}
                                                        >
                                                            {item.title}
                                                        </span>
                                                        <span className="mt-0.5 line-clamp-1 block text-xs text-[#64748b]">
                                                            {preview(item.message) || (item.read ? 'Read' : 'Unread')}
                                                        </span>
                                                        {item.direction === 'out' && item.to ? (
                                                            <span className="mt-0.5 block truncate text-xs text-[#94a3b8]">To {item.to}</span>
                                                        ) : null}
                                                        {item.direction !== 'out' && item.from ? (
                                                            <span className="mt-0.5 block truncate text-xs text-[#94a3b8]">From {item.from}</span>
                                                        ) : null}
                                                        <span className="sr-only">
                                                            {item.read ? 'Read' : 'Unread'}. {when.combined}
                                                        </span>
                                                    </span>
                                                    <span className="shrink-0 text-right">
                                                        <span className="block text-xs text-[#64748b]">{when.date}</span>
                                                        {when.time !== '' && <span className="mt-0.5 block text-xs text-[#94a3b8]">{when.time}</span>}
                                                    </span>
                                                    <span
                                                        className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read ? 'border border-[#cbd5e1] bg-transparent' : 'bg-[#2563eb]'}`}
                                                        aria-hidden="true"
                                                    />
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                        <section className="flex min-h-72 min-w-0 flex-col overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
                            {message ? (
                                <>
                                    <header className="flex items-start gap-3 border-b border-[#f1f5f9] px-4 py-4">
                                        <NoticeMark title={message.title} kind={message.kind} />
                                        <div className="min-w-0 flex-1">
                                            <h2 className="text-base font-semibold break-words text-[#0f172a]">{message.title}</h2>
                                            <p className="mt-1 text-xs text-[#64748b]">{stamp(message.at).combined}</p>
                                            {message.direction === 'out' && message.to ? (
                                                <p className="mt-1 text-xs text-[#64748b]">To {message.to}</p>
                                            ) : null}
                                            {message.direction !== 'out' && message.from ? (
                                                <p className="mt-1 text-xs text-[#64748b]">From {message.from}</p>
                                            ) : null}
                                        </div>
                                        <span
                                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${message.read ? 'bg-[#f1f5f9] text-[#475569]' : 'bg-[#eff6ff] text-[#1d4ed8]'}`}
                                        >
                                            <span
                                                className={`size-1.5 rounded-full ${message.read ? 'bg-[#94a3b8]' : 'bg-[#2563eb]'}`}
                                                aria-hidden="true"
                                            />
                                            {message.read ? 'Read' : 'Unread'}
                                        </span>
                                    </header>
                                    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                                        <p className="text-sm leading-6 whitespace-pre-wrap text-[#334155]">{message.message}</p>
                                    </div>
                                    {(!message.read || message.url !== '') && (
                                        <footer className="flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] px-4 py-3">
                                            {!message.read && (
                                                <Button type="button" onClick={() => router.post(`/inbox/${message.id}/read`)}>
                                                    <MailOpen aria-hidden="true" />
                                                    Mark as read
                                                </Button>
                                            )}
                                            {message.url !== '' && (
                                                <Button asChild variant="outline">
                                                    <a href={message.url}>
                                                        <ExternalLink aria-hidden="true" />
                                                        Open the related page
                                                    </a>
                                                </Button>
                                            )}
                                        </footer>
                                    )}
                                </>
                            ) : (
                                <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                                    <span className="flex size-12 items-center justify-center rounded-xl bg-[#f1f5f9] text-[#64748b]" aria-hidden="true">
                                        <Mail className="size-5" />
                                    </span>
                                    <h2 className="mt-3 text-base font-semibold text-[#0f172a]">No notice selected</h2>
                                    <p className="mt-1 max-w-sm text-sm text-[#64748b]">Choose a notification from the list to read it here.</p>
                                </div>
                            )}
                        </section>
                    </div>
                )}
            </div>
        </HrmsLayout>
    );
}

function emptyMailbox(mailbox: Mailbox, filter: NoticeFilter): string {
    if (mailbox === 'sent') {
        if (filter === 'unread') {
            return 'No unread sent messages.';
        }

        if (filter === 'read') {
            return 'No read sent messages.';
        }

        return 'You have not sent any messages.';
    }

    if (filter === 'unread') {
        return 'No unread notices.';
    }

    if (filter === 'read') {
        return 'No read notices.';
    }

    return 'No notices in your inbox.';
}

function NoticeMark({ title, kind }: { title: string; kind?: string }) {
    const style = noticeStyle(title, kind);

    return (
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${style.tone}`} aria-hidden="true">
            <style.icon className="size-5" />
        </span>
    );
}
