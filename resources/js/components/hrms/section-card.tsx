export function SectionCard({ title, extra, children, className = '', divided = false }: { title: string; extra?: React.ReactNode; children: React.ReactNode; className?: string; divided?: boolean }) {
    return (
        <section className={`min-w-0 rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm ${className}`}>
            <div className={`mb-3 flex flex-wrap items-center justify-between gap-3 ${divided ? 'border-b border-[#e2e8f0] pb-3' : ''}`}>
                <h2 className="text-[15px] font-semibold text-[#0f172a]">{title}</h2>
                {extra}
            </div>
            {children}
        </section>
    );
}

const ok = 'bg-[#f0fdf4] text-[#16a34a]';
const wait = 'bg-[#fffbeb] text-[#d97706]';
const bad = 'bg-[#fef2f2] text-[#dc2626]';
const info = 'bg-[#eff6ff] text-[#1d4ed8]';
const neutral = 'bg-[#f1f5f9] text-[#475569]';

const tones: Record<string, string> = {
    Present: ok,
    Late: wait,
    'Early out': bad,
    Active: ok,
    Open: info,
    'In progress': wait,
    Waiting: wait,
    Pending: wait,
    'Pending approval': wait,
    Draft: neutral,
    Generated: info,
    Issued: info,
    Declined: bad,
    Calculated: info,
    'Under Review': wait,
    'Pending Review': wait,
    'Changes Requested': wait,
    Approved: ok,
    Processed: ok,
    Paid: ok,
    Reversed: bad,
    Rejected: bad,
    Cancelled: neutral,
    Resolved: neutral,
    Absent: bad,
    Holiday: info,
    'Holiday Work': info,
    'Weekly Off': neutral,
    Missing: bad,
    Inactive: neutral,
    Protected: neutral,
    Recovered: neutral,
    Invited: wait,
    'Invitation Pending': wait,
    'Invitation Expired': bad,
    'On break': wait,
    High: bad,
    Medium: wait,
    Low: neutral,
    Overdue: bad,
    Urgent: bad,
    Assigned: info,
    'On Hold': wait,
    'Sample preview': wait,
    Completed: ok,
    Verified: ok,
    'Not started': neutral,
    Accepted: ok,
    'Not applicable': neutral,
    Expired: neutral,
    Revoked: bad,
    'Email not sent': wait,
    'Location configured': ok,
    'Location not configured': neutral,
    'Approved network configured': ok,
    'Approved network missing': bad,
    'GPS verification on': info,
    'GPS verification off': neutral,
    'Attendance verification ready': ok,
    'Attendance verification blocked': bad,
    'Not linked': neutral,
    Valid: ok,
    'Needs correction': bad,
    New: bad,
    Contacted: info,
    'Follow-up required': wait,
    Interested: info,
    'Not interested': bad,
    Converted: ok,
    'Do not contact': bad,
    'Not answering / Didn\'t connected': bad,
    'alert-expired': 'bg-[#fef2f2] text-[#991b1b] ring-1 ring-[#fecaca]',
    'alert-expiring': 'bg-[#fef2f2] text-[#991b1b] ring-1 ring-[#fecaca]',
    'alert-clear': ok,
    'alert-unset': neutral,
};

export function StatusBadge({ value, tone }: { value: string; tone?: string }) {
    return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone ?? value] ?? neutral}`}>{value}</span>;
}
