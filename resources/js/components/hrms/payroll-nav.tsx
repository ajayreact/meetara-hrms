import type { Workspace } from '@/types/hrms';
import { Link, usePage } from '@inertiajs/react';

export function PayrollNav({ workspace }: { workspace: Workspace }) {
    const path = usePage().url.split('?')[0];

    if (!workspace.permissions.payrollView && !workspace.permissions.payrollImport) {
        return null;
    }

    const links = [
        ['/payroll', 'Payroll'],
        ...(workspace.permissions.payrollView ? [['/payroll/runs', 'Legacy payroll']] : []),
        ['/payslips', 'Payslips'],
    ];

    return (
        <nav className="mb-4 flex flex-wrap gap-2" aria-label="Payroll">
            {links.map(([href, label]) => {
                const current = href === '/payroll' ? path === '/payroll' : path === href || path.startsWith(`${href}/`);

                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={current ? 'page' : undefined}
                        className={current
                            ? 'rounded-full bg-[#2563eb] px-3 py-1 text-sm font-medium text-white'
                            : 'rounded-full border border-[#e2e8f0] bg-white px-3 py-1 text-sm text-[#334155] hover:bg-[#f8fafc] hover:text-[#2563eb]'}
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
