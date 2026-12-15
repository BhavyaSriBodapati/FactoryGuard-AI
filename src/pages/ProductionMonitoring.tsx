import { useMemo, useState } from 'react';
import { Search, Filter, ArrowUpDown, Factory } from 'lucide-react';
import { Card, CardTitle, Loading, ErrorBanner, Badge, EmptyState } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { lineStatusColor } from '@/lib/helpers';
import type { ProductionLine } from '@/lib/types';

type SortKey = 'id' | 'target' | 'actual' | 'efficiency' | 'material_availability' | 'worker_availability';

function efficiencyOf(l: ProductionLine): number {
  return l.target > 0 ? (l.actual / l.target) * 100 : 0;
}

export default function ProductionMonitoring() {
  const { lines, machines, loading, error, reload } = useFactoryData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [selected, setSelected] = useState<ProductionLine | null>(null);

  const machineById = useMemo(() => new Map(machines.map((m) => [m.id, m])), [machines]);

  const rows = useMemo(() => {
    let r = lines.filter((l) => {
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        l.id.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        (l.machine_id ?? '').toLowerCase().includes(q) ||
        (machineById.get(l.machine_id ?? '')?.name ?? '').toLowerCase().includes(q);
      const matchS = statusFilter === 'All' || l.status === statusFilter;
      return matchQ && matchS;
    });
    r = [...r].sort((a, b) => {
      const va = sortKey === 'efficiency' ? efficiencyOf(a) : (a[sortKey] as number | string);
      const vb = sortKey === 'efficiency' ? efficiencyOf(b) : (b[sortKey] as number | string);
      if (typeof va === 'string' || typeof vb === 'string') {
        return String(va).localeCompare(String(vb)) * sortDir;
      }
      return ((va as number) - (vb as number)) * sortDir;
    });
    return r;
  }, [lines, query, statusFilter, sortKey, sortDir, machineById]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(1);
    }
  };

  const machine = selected?.machine_id ? machineById.get(selected.machine_id) : undefined;
  const statusOptions = ['All', 'normal', 'warning', 'delayed', 'down'];

  if (loading) return <Loading label="Loading production lines…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const SortTh = ({ label, k }: { label: string; k: SortKey }) => (
    <th className="table-head">
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-navy-700">
        {label}
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );

  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Production Monitoring</h1>
          <p className="text-sm text-slate-500 mt-0.5">Live output, availability and delay status across all production lines</p>
        </div>
      </div>

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input-field pl-9"
              placeholder="Search by line ID, name or machine…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="relative sm:w-52">
            <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              className="input-field pl-9"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All statuses' : s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr>
              <SortTh label="Line ID" k="id" />
              <th className="table-head">Line Name</th>
              <th className="table-head">Machine</th>
              <SortTh label="Target" k="target" />
              <SortTh label="Actual" k="actual" />
              <SortTh label="Efficiency" k="efficiency" />
              <SortTh label="Material" k="material_availability" />
              <SortTh label="Workers" k="worker_availability" />
              <th className="table-head">Status</th>
              <th className="table-head" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((l) => {
              const eff = efficiencyOf(l);
              const delayed = l.status === 'delayed' || eff < 70;
              const shortage = l.material_availability < 60;
              return (
                <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="table-cell font-semibold text-navy-800">{l.id}</td>
                  <td className="table-cell">{l.name}</td>
                  <td className="table-cell">
                    {machineById.get(l.machine_id ?? '')?.name ?? '—'}
                    <span className="block text-xs text-slate-400">{l.machine_id ?? ''}</span>
                  </td>
                  <td className="table-cell">{l.target.toLocaleString()}</td>
                  <td className={`table-cell font-semibold ${delayed ? 'text-rose-600' : 'text-slate-700'}`}>
                    {l.actual.toLocaleString()}
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${eff >= 90 ? 'bg-emerald-500' : eff >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.min(100, eff)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold">{eff.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={shortage ? 'font-semibold text-rose-600' : ''}>
                      {l.material_availability}%
                      {shortage && ' ⚠'}
                    </span>
                  </td>
                  <td className="table-cell">{l.worker_availability}%</td>
                  <td className="table-cell">
                    <Badge tone={lineStatusColor(l.status)}>
                      {l.status.charAt(0).toUpperCase() + l.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="table-cell text-right">
                    <button onClick={() => setSelected(l)} className="text-xs font-semibold text-navy-600 hover:underline">
                      Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <EmptyState icon={<Factory className="h-6 w-6" />} title="No production lines match your filters" />
        )}
      </Card>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setSelected(null)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{selected.id}</p>
                <h2 className="text-lg font-bold text-navy-900">{selected.name}</h2>
                <Badge tone={lineStatusColor(selected.status)}>{selected.status.toUpperCase()}</Badge>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">✕</button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              {[
                ['Production target', selected.target.toLocaleString()],
                ['Actual output', selected.actual.toLocaleString()],
                ['Efficiency', `${efficiencyOf(selected).toFixed(1)}%`],
                ['Shortfall', `${Math.max(0, selected.target - selected.actual).toLocaleString()} units`],
                ['Material availability', `${selected.material_availability}%`],
                ['Worker availability', `${selected.worker_availability}%`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="font-bold text-navy-900">{v}</dd>
                </div>
              ))}
            </dl>

            {machine && (
              <div className="mt-4 rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Assigned machine — {machine.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {machine.temperature}°C · {machine.vibration} mm/s vibration · health{' '}
                  <span className="font-semibold">{machine.health_status}</span> ({machine.health_score}/100)
                </p>
              </div>
            )}

            {efficiencyOf(selected) < 70 && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                This line is delayed — output is below 70% of target. Check the AI Early Warning page
                for a full disruption analysis.
              </div>
            )}
            {selected.material_availability < 60 && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                Material shortage: only {selected.material_availability}% raw material availability.
                Expedite deliveries or rebalance stock.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
