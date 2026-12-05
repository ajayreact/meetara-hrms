import { HrmsLayout, PageIntro } from '@/components/hrms/hrms-layout';
import { LocationMap, type MapMarker, type MapTiles } from '@/components/hrms/office-map';
import { SectionCard } from '@/components/hrms/section-card';
import { Button } from '@/components/ui/button';
import type { HrmsPageProps } from '@/types/hrms';
import { router, useForm } from '@inertiajs/react';
import { Map } from 'lucide-react';
import { useState } from 'react';

interface MapOffice {
    id: number;
    name: string;
    mapLabel: string;
    address: string | null;
    status: string;
    onMap: boolean;
    latitude: number | null;
    longitude: number | null;
}

interface MapPoint {
    id: number;
    employee: string;
    event: string;
    at: string;
    status: string;
    accuracyMeters: number | null;
    latitude: number | null;
    longitude: number | null;
}

interface Acknowledgement {
    employee: string;
    version: string;
    at: string;
}

interface EmployeeChoice {
    id: number;
    name: string;
}

interface RouteMapData {
    ready: boolean;
    captureEnabled: boolean;
    canManageCapture: boolean;
    canViewPreciseLocations: boolean;
    notice: string;
    noticeVersion: string;
    retention: string;
    acknowledged: boolean;
    canAcknowledge: boolean;
    acknowledgements: Acknowledgement[];
    offices: MapOffice[];
    filters: { from: string; to: string; employee: string };
    employees: EmployeeChoice[];
    points: MapPoint[];
}

const fieldClass = 'mt-1 block h-10 w-full min-w-0 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm text-[#0f172a]';

export default function RouteMapPage({ workspace, map, mapTiles, notice }: HrmsPageProps & { map: RouteMapData; mapTiles?: MapTiles; notice?: string | null }) {
    const [view, setView] = useState<'map' | 'list'>('map');
    const [selected, setSelected] = useState<string | null>(null);
    const [from, setFrom] = useState(map.filters.from);
    const [to, setTo] = useState(map.filters.to);
    const [employee, setEmployee] = useState(map.filters.employee);
    const acknowledge = useForm({});
    const mappedOffices = map.offices.filter((office) => office.onMap && office.latitude !== null && office.longitude !== null);
    const recordedPoints = map.points.filter((point) => point.latitude !== null && point.longitude !== null);
    const markers: MapMarker[] = [
        ...mappedOffices.map((office) => ({ id: `office-${office.id}`, label: office.mapLabel, latitude: office.latitude as number, longitude: office.longitude as number, tone: 'office' as const })),
        ...recordedPoints.map((point) => ({ id: `point-${point.id}`, label: `${point.employee} ${point.event}`, latitude: point.latitude as number, longitude: point.longitude as number, tone: point.event === 'Clock-out' ? 'out' as const : 'in' as const })),
    ];
    const selectedOffice = map.offices.find((office) => `office-${office.id}` === selected) ?? null;

    function applyFilters(event: React.FormEvent) {
        event.preventDefault();
        router.get(route('hrms.route-map'), { from, to, employee }, { preserveState: true, replace: true });
    }

    return (
        <HrmsLayout workspace={workspace} title="Route Map">
            <div className="flex min-w-0 flex-col gap-4">
            <PageIntro title="Route Map" subtitle="Saved office coordinates and attendance locations that were explicitly shared. This page does not draw a travel route or track a device in the background." />
            {notice && <p className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">{notice}</p>}
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant={view === 'map' ? 'default' : 'outline'} onClick={() => setView('map')}>Map</Button>
                <Button type="button" variant={view === 'list' ? 'default' : 'outline'} onClick={() => setView('list')}>List</Button>
            </div>
            <div className="flex min-w-0 flex-col gap-4 xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)] xl:items-start">
                <div className="contents xl:grid xl:min-w-0 xl:gap-4">
                <SectionCard className="order-1 xl:order-none" title="Offices">
                    {mappedOffices.length === 0 ? (
                        <Empty copy="No active office has saved coordinates. Offices without coordinates remain usable elsewhere and are listed as unavailable here." />
                    ) : view === 'map' ? (
                        <div className="min-w-0">
                            <LocationMap markers={markers.filter((marker) => marker.tone === 'office')} selectedId={selected ?? undefined} tiles={mapTiles} onSelect={setSelected} />
                        </div>
                    ) : (
                        <OfficeList offices={map.offices} onSelect={setSelected} />
                    )}
                    {view === 'map' && mappedOffices.length > 0 && <div className="mt-4"><OfficeList offices={map.offices} onSelect={setSelected} /></div>}
                </SectionCard>
                {map.canViewPreciseLocations && (
                    <SectionCard className="order-3 min-w-0 xl:order-none" title="Attendance locations">
                        <form className="mb-3 grid grid-cols-1 items-end gap-2 sm:flex sm:flex-wrap" onSubmit={applyFilters}>
                            <label className="min-w-0 text-sm text-[#334155]">From
                                <input className={fieldClass} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                            </label>
                            <label className="min-w-0 text-sm text-[#334155]">To
                                <input className={fieldClass} type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                            </label>
                            {map.employees.length > 0 && (
                                <label className="min-w-0 text-sm text-[#334155]">Employee
                                    <select className={fieldClass} value={employee} onChange={(event) => setEmployee(event.target.value)}>
                                        <option value="">Everyone in scope</option>
                                        {map.employees.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                                    </select>
                                </label>
                            )}
                            <Button type="submit" variant="outline">Apply</Button>
                        </form>
                        {!map.ready && <p className="mb-3 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-sm text-[#92400e]">GPS storage is not ready on this database. Attendance locations are not saved.</p>}
                        {recordedPoints.length > 0 && view === 'map' && (
                            <div className="min-w-0">
                                <LocationMap markers={markers.filter((marker) => marker.tone !== 'office')} tiles={mapTiles} />
                            </div>
                        )}
                        {map.points.length === 0 ? (
                            <div className="mt-3">
                                <Empty copy="No attendance location records are in this range." />
                            </div>
                        ) : (
                            <ul className="mt-3 grid gap-2">
                                {map.points.map((point) => (
                                    <li key={point.id} className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-lg border border-[#e2e8f0] px-3 py-3 text-sm">
                                        <span className="min-w-0">
                                            <span className="font-medium text-[#0f172a]">{point.employee}</span>
                                            <span className="block text-[#64748b]">{point.event} · {point.status}{point.accuracyMeters !== null ? ` · ${point.accuracyMeters} m` : ''}</span>
                                        </span>
                                        <span className="text-xs text-[#64748b]">{point.at}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                )}
                </div>
                <div className="contents xl:grid xl:min-w-0 xl:content-start xl:gap-4">
                <SectionCard className="order-2 xl:order-none" title="Selected office">
                    {selectedOffice ? (
                        <dl className="grid gap-2 text-sm">
                            <Fact label="Name" value={selectedOffice.mapLabel} />
                            <Fact label="Address" value={selectedOffice.address || 'Not recorded'} />
                            <Fact label="Status" value={selectedOffice.status} />
                        </dl>
                    ) : (
                        <p className="text-sm text-[#64748b]">Choose an office marker or name to see its address and status.</p>
                    )}
                </SectionCard>
                {map.canViewPreciseLocations && (
                    <SectionCard className="order-4 xl:order-none" title="Location notice">
                        <p className="text-sm leading-6 text-[#334155]">{map.notice}</p>
                        <p className="mt-3 text-xs text-[#64748b]">Notice version {map.noticeVersion}. Retention: {map.retention}.</p>
                        {map.canAcknowledge && (
                            <Button type="button" className="mt-4" disabled={acknowledge.processing} onClick={() => acknowledge.post(route('hrms.route-map.acknowledge'))}>
                                Acknowledge notice
                            </Button>
                        )}
                        {map.acknowledged && <p className="mt-3 text-sm text-[#166534]">You have acknowledged the current notice.</p>}
                        {!map.captureEnabled && <p className="mt-3 text-sm text-[#64748b]">GPS capture is off. Clock-in and clock-out do not request a browser location for this map.</p>}
                        {map.acknowledgements.length > 0 && (
                            <ul className="mt-4 grid gap-2">
                                {map.acknowledgements.map((item) => (
                                    <li key={`${item.employee}-${item.at}`} className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm">
                                        <span className="font-medium text-[#0f172a]">{item.employee}</span>
                                        <span className="block text-xs text-[#64748b]">Version {item.version} · {item.at}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                )}
                </div>
            </div>
            </div>
        </HrmsLayout>
    );
}

function Empty({ copy }: { copy: string }) {
    return (
        <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] px-4 py-8 text-center">
            <Map className="mx-auto size-8 text-[#94a3b8]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#64748b]">{copy}</p>
        </div>
    );
}

function Fact({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2">
            <dt className="text-xs text-[#64748b]">{label}</dt>
            <dd className="mt-0.5 break-words font-medium text-[#0f172a]">{value}</dd>
        </div>
    );
}

function OfficeList({ offices, onSelect }: { offices: MapOffice[]; onSelect: (id: string) => void }) {
    return (
        <ul className="grid gap-2">
            {offices.map((office) => (
                <li key={office.id} className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-[#e2e8f0] px-3 py-3 text-sm">
                    <button type="button" className="min-w-0 text-left" onClick={() => onSelect(`office-${office.id}`)}>
                        <span className="font-medium text-[#0f172a]">{office.mapLabel}</span>
                        <span className="block text-[#64748b]">{office.address || 'Address not recorded'}</span>
                    </button>
                    <span className="shrink-0 text-xs text-[#64748b]">{office.onMap ? office.status : `${office.status} · Not on map`}</span>
                </li>
            ))}
        </ul>
    );
}
