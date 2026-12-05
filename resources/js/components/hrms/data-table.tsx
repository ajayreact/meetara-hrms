import type { ReactNode } from 'react';

export const headCell = 'sticky top-0 z-10 bg-[#f8fafc] px-3 py-2.5 text-left text-xs font-semibold tracking-wide text-[#64748b] uppercase';
export const bodyCell = 'h-12 border-t border-[#f1f5f9] px-3 align-middle text-[#0f172a]';
export const bodyRow = 'hover:bg-[#f8fafc]';
export const selectedRow = 'bg-[#eff6ff] shadow-[inset_3px_0_0_0_#2563eb]';

export function DataTable({ children, wide = false, fit = false }: { children: ReactNode; wide?: boolean; fit?: boolean }) {
    if (fit) {
        return (
            <div className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
                <table className="w-full table-fixed border-separate border-spacing-0 text-left text-sm">
                    {children}
                </table>
            </div>
        );
    }

    return (
        <div className="max-h-[32rem] w-full min-w-0 max-w-full overflow-auto rounded-xl border border-[#e2e8f0] bg-white shadow-sm">
            <table className={`${wide ? 'w-max min-w-full' : 'w-full min-w-[720px]'} border-separate border-spacing-0 text-left text-sm`}>
                {children}
            </table>
        </div>
    );
}
