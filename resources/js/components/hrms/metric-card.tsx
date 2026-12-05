import { StatusBadge } from '@/components/hrms/section-card';
import type { LucideIcon } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

const tones = {
    blue: { icon: 'bg-[#eff6ff] text-[#2563eb]', link: 'text-[#2563eb]' },
    green: { icon: 'bg-[#f0fdf4] text-[#16a34a]', link: 'text-[#16a34a]' },
    orange: { icon: 'bg-[#fffbeb] text-[#d97706]', link: 'text-[#d97706]' },
    red: { icon: 'bg-[#fef2f2] text-[#dc2626]', link: 'text-[#dc2626]' },
};

export function MetricCard({ label, value, hint, badge, href, action, icon: Icon, tone }: {
    label: string;
    value: string;
    hint?: string;
    badge?: string;
    href?: string;
    action?: string;
    icon: LucideIcon;
    tone: keyof typeof tones;
}) {
    const palette = tones[tone];

    return (
        <article className="flex h-full flex-col rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${palette.icon}`}>
                    <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium text-[#64748b]">{label}</p>
            </div>
            <p className="mt-3 text-2xl leading-none font-semibold tracking-tight text-[#0f172a]">{value}</p>
            {(hint || badge) && (
                <div className="mt-2 flex items-center justify-between gap-2">
                    {hint && <p className="text-xs text-[#64748b]">{hint}</p>}
                    {badge && <StatusBadge value={badge} />}
                </div>
            )}
            {href && action && (
                <Link href={href} className={`mt-auto inline-flex items-center gap-1 self-end pt-3 text-sm font-medium hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:outline-none ${palette.link}`}>
                    {action}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
            )}
        </article>
    );
}
