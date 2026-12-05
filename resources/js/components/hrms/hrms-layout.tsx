import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { branchActive, itemActive, navigationCrumbs, sidebarItems, type SidebarItem } from '@/lib/navigation';
import type { Workspace } from '@/types/hrms';
import type { SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Building2, ChevronDown, ChevronRight, Inbox, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound, X } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

export function initials(name: string): string {
    const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '');

    return letters.join('') || '?';
}

export function greetingName(name: string): string {
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const first = name.trim().split(/\s+/)[0] || name;

    return `${hello}, ${first}`;
}

export function HrmsLayout({ workspace, title, children }: { workspace: Workspace; title?: string; children: React.ReactNode }) {
    const { url } = usePage<SharedData>();
    const [open, setOpen] = useState(false);
    const [compact, setCompact] = useState(false);
    const items = sidebarItems(workspace);
    const crumbs = navigationCrumbs(items, url, title);
    const sections = items.reduce<string[]>((names, item) => (names.includes(item.section) ? names : [...names, item.section]), []);
    const pageTitle = title?.trim() || 'Veltrix HRMS';

    useEffect(() => {
        setCompact(window.localStorage.getItem('meetara-sidebar') === 'compact');
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }

        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previous;
        };
    }, [open]);

    function logout() {
        router.post(route('logout'));
    }

    function toggleCompact() {
        setCompact((value) => {
            window.localStorage.setItem('meetara-sidebar', value ? 'expanded' : 'compact');

            return !value;
        });
    }

    return (
        <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">
                Skip to content
            </a>
            <div className="flex min-h-screen w-full min-w-0">
                <TooltipProvider delayDuration={300}>
                    <aside className={`${open ? 'translate-x-0' : '-translate-x-full'} ${compact ? 'md:w-[72px]' : 'md:w-64'} no-print fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-[#e2e8f0] bg-white transition-[width,transform] md:sticky md:top-0 md:h-dvh md:translate-x-0 md:self-start`}>
                        <div className={`flex items-center gap-2 border-b border-[#e2e8f0] px-3 py-3 ${compact ? 'md:flex-col' : ''}`}>
                            <Link href="/dashboard" className="flex min-w-0 flex-1 items-center justify-center md:justify-start" onClick={() => setOpen(false)}>
                                <img src="/brand/veltrix-logo.png" alt="Veltrix" className={`h-8 w-auto object-contain ${compact ? 'max-w-[148px] md:max-w-9' : 'max-w-[148px]'}`} />
                            </Link>
                            <Button type="button" variant="ghost" size="icon" className="hidden size-8 md:inline-flex" aria-label={compact ? 'Expand navigation' : 'Collapse navigation'} onClick={toggleCompact}>
                                {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
                            </Button>
                        </div>
                        <p className={`truncate px-4 pt-3 text-xs font-medium text-[#64748b] ${compact ? 'md:hidden' : ''}`}>{workspace.companyName ?? 'Veltrix HRMS'}</p>
                        <nav aria-label="Primary" className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 py-3">
                            {sections.map((section) => (
                                <div key={section}>
                                    <p className={`px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-[#94a3b8] uppercase ${compact ? 'md:sr-only' : ''}`}>{section}</p>
                                    <div className="flex flex-col gap-0.5">
                                        {items.filter((item) => item.section === section).map((item) => (
                                            <NavNode key={item.label} item={item} url={url} compact={compact} depth={0} onNavigate={() => setOpen(false)} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </nav>
                        <div className="border-t border-[#e2e8f0] p-2">
                            <NavTip label="Logout" compact={compact}>
                                <button type="button" onClick={logout} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#64748b] hover:bg-[#f8fafc] hover:text-[#0f172a] focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none ${compact ? 'md:justify-center' : ''}`}>
                                    <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
                                    <span className={compact ? 'md:sr-only' : ''}>Logout</span>
                                </button>
                            </NavTip>
                        </div>
                    </aside>
                </TooltipProvider>
                {open && <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-slate-950/40 md:hidden" onClick={() => setOpen(false)} />}

                <div className="min-w-0 flex-1">
                    <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[#e2e8f0] bg-white px-3 md:gap-3 md:px-6">
                        <Button type="button" variant="outline" size="icon" className="size-9 shrink-0 md:hidden" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
                            {open ? <X /> : <Menu />}
                        </Button>
                        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
                            <ol className="flex min-w-0 items-center gap-1 text-sm">
                                {crumbs.map((crumb, index) => {
                                    const last = index === crumbs.length - 1;

                                    return (
                                        <li key={`${crumb.label}-${index}`} className={`flex min-w-0 items-center gap-1 ${last ? '' : 'hidden sm:flex'}`}>
                                            {index > 0 && <ChevronRight className="hidden size-3.5 shrink-0 text-[#94a3b8] sm:block" aria-hidden="true" />}
                                            {crumb.href && !last ? (
                                                <Link href={crumb.href} className="truncate text-[#64748b] hover:text-[#0f172a]">{crumb.label}</Link>
                                            ) : (
                                                <span className="truncate font-medium text-[#0f172a]" aria-current={last ? 'page' : undefined}>{crumb.label}</span>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>
                        </nav>
                        <div className="hidden min-w-0 max-w-52 items-center gap-2 lg:flex">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#2563eb]" aria-hidden="true">
                                <Building2 className="size-4" />
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-[#0f172a]">{workspace.companyName ?? 'Veltrix platform'}</span>
                                <span className="block truncate text-xs text-[#64748b]">{workspace.officeName ?? workspace.roleLabel}</span>
                            </span>
                        </div>
                        <Link href="/inbox" aria-label="Inbox" className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f8fafc] hover:text-[#0f172a] focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none">
                            <Inbox className="size-4" aria-hidden="true" />
                        </Link>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button type="button" className="flex min-w-0 items-center gap-2 rounded-lg py-1 pr-1 pl-1 hover:bg-[#f8fafc] focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none">
                                    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-semibold text-white">{initials(workspace.userName)}</span>
                                    <span className="hidden min-w-0 text-left sm:block">
                                        <span className="block max-w-36 truncate text-sm font-medium text-[#0f172a]">{workspace.userName}</span>
                                        <span className="block max-w-36 truncate text-xs text-[#64748b]">{workspace.roleLabel}</span>
                                    </span>
                                    <ChevronDown className="hidden size-4 text-[#94a3b8] sm:block" aria-hidden="true" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel className="font-normal">
                                    <span className="block truncate text-sm font-medium text-[#0f172a]">{workspace.userName}</span>
                                    <span className="block truncate text-xs font-normal text-[#64748b]">{workspace.email || workspace.roleLabel}</span>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={() => router.visit('/my-profile')}>
                                    <UserRound />
                                    My Profile
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => router.visit('/inbox')}>
                                    <Inbox />
                                    Inbox
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={logout}>
                                    <LogOut />
                                    Logout
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </header>
                    <Head title={pageTitle} />
                    <main id="main" className="px-4 py-5 md:px-6 xl:px-8">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}

function NavTip({ label, compact, children }: { label: string; compact: boolean; children: ReactElement }) {
    if (!compact) {
        return children;
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent side="right" className="hidden md:block">{label}</TooltipContent>
        </Tooltip>
    );
}

function NavNode({ item, url, compact, depth, onNavigate }: { item: SidebarItem; url: string; compact: boolean; depth: number; onNavigate: () => void }) {
    const childActive = item.children?.some((child) => branchActive(child, url)) ?? false;
    const [expanded, setExpanded] = useState(childActive);

    useEffect(() => {
        if (childActive) {
            setExpanded(true);
        }
    }, [childActive, url]);

    if (item.children) {
        return <NavGroup item={item} url={url} compact={compact} depth={depth} expanded={expanded} onToggle={() => setExpanded((value) => !value)} onNavigate={onNavigate} />;
    }

    if (!item.href) {
        return null;
    }

    return <NavLink item={{ ...item, href: item.href }} url={url} compact={compact} depth={depth} onNavigate={onNavigate} />;
}

function NavGroup({ item, url, compact, depth, expanded, onToggle, onNavigate }: { item: SidebarItem; url: string; compact: boolean; depth: number; expanded: boolean; onToggle: () => void; onNavigate: () => void }) {
    const Icon = item.icon;
    const containsActive = item.children?.some((child) => branchActive(child, url)) ?? false;
    const pad = depth === 0 ? 'px-2.5' : depth === 1 ? 'pl-8 pr-2.5' : 'pl-11 pr-2.5';

    return (
        <div className={depth === 0 ? 'relative' : undefined}>
            <NavTip label={item.label} compact={compact && depth === 0}>
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={onToggle}
                    className={`flex w-full items-center gap-2.5 rounded-lg py-2 text-left text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none ${pad} ${compact && depth === 0 ? 'md:justify-center md:px-2' : ''} ${containsActive ? 'text-[#0f172a]' : 'text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]'}`}
                >
                    {depth === 0 && <Icon className="size-[18px] shrink-0" aria-hidden="true" />}
                    <span className={`min-w-0 flex-1 truncate ${compact && depth === 0 ? 'md:sr-only' : ''}`}>{item.label}</span>
                    <ChevronRight className={`size-4 shrink-0 text-[#94a3b8] transition-transform ${expanded ? 'rotate-90' : ''} ${compact && depth === 0 ? 'md:hidden' : ''}`} aria-hidden="true" />
                </button>
            </NavTip>
            {expanded && item.children && (
                <>
                    <div className={`mt-0.5 flex flex-col gap-0.5 ${compact && depth === 0 ? 'md:hidden' : ''}`}>
                        {item.children.map((child) => (
                            <NavNode key={`${item.label}-${child.label}`} item={child} url={url} compact={false} depth={depth + 1} onNavigate={onNavigate} />
                        ))}
                    </div>
                    {compact && depth === 0 && (
                        <div className="absolute top-0 left-full z-50 ml-2 hidden w-64 rounded-lg border border-[#e2e8f0] bg-white p-2 shadow-sm md:block">
                            {item.children.map((child) => (
                                <NavNode key={`${item.label}-flyout-${child.label}`} item={child} url={url} compact={false} depth={0} onNavigate={onNavigate} />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

function NavLink({ item, url, compact, depth, onNavigate }: { item: SidebarItem & { href: string }; url: string; compact: boolean; depth: number; onNavigate: () => void }) {
    const active = itemActive(item, url);
    const Icon = item.icon;
    const pad = depth === 0 ? 'px-2.5' : depth === 1 ? 'pl-8 pr-2.5' : 'pl-11 pr-2.5';

    return (
        <NavTip label={item.label} compact={compact && depth === 0}>
            <Link
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 rounded-lg py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:outline-none ${pad} ${compact && depth === 0 ? 'md:justify-center md:px-2' : ''} ${active ? 'bg-[#eff6ff] text-[#1d4ed8]' : 'text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]'}`}
                aria-current={active ? 'page' : undefined}
            >
                {depth === 0 && <Icon className="size-[18px] shrink-0" aria-hidden="true" />}
                <span className={`truncate ${compact && depth === 0 ? 'md:sr-only' : ''}`}>{item.label}</span>
            </Link>
        </NavTip>
    );
}

export function PageIntro({ title, subtitle, actions, mark }: { title: string; subtitle?: string; actions?: React.ReactNode; mark?: React.ReactNode }) {
    return (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
                {mark}
                <div className="min-w-0">
                    <h1 className="text-xl font-semibold tracking-tight text-[#0f172a] md:text-2xl">{title}</h1>
                    {subtitle && <p className="mt-1 max-w-3xl text-sm leading-6 text-[#64748b]">{subtitle}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
