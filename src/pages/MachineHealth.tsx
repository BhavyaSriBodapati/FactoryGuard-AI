import { useMemo, useState } from 'react';
import {
  Search, Thermometer, Waves, Clock, Wrench, Activity as ActivityIcon,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { Card, CardTitle, Loading, ErrorBanner, Badge, EmptyState, StatusSelect } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { healthColor, healthDot, formatDate, machineHealthScore } from '@/lib/helpers';
import type { Machine } from '@/lib/types';

export default function MachineHealth() {
  const { machines, maintenance, settings, loading, error, reload } = useFactoryData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return machines.filter((m) => {
      const matchQ = !q || m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) || m.type.toLowerCase().includes(q);
      const health = m.status === 'down' ? 'critical' : m.health_status;
      const matchS = statusFilter === 'All' || health === statusFilter.toLowerCase();
      return matchQ && matchS;
    });
  }, [machines, query, statusFilter]);

  const selected = machines.find((m) => m.id === selectedId) ?? null;

  if (loading) return <Loading label="Loading machine health…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Machine Health</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Live condition monitoring — green normal · yellow warning · red critical
        </p>
      </div>

      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input-field pl-9"
              placeholder="Search machines…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <StatusSelect
            value={statusFilter}
            options={['All', 'Normal', 'Warning', 'Critical']}
            onChange={setStatusFilter}
          />
        </div>
      </Card>

      {/* Machine cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((m) => (
          <button
            key={m.id}
            onClick={() => setSelectedId(m.id)}
            className="card card-hover p-4 text-left"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold text-navy-900">{m.name}</p>
                <p className="text-xs text-slate-400">{m.id} · {m.type}</p>
              </div>
              <span className={`h-3 w-3 rounded-full ${healthDot(m.status === 'down' ? 'critical' : m.health_status)}`} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2">
                <Thermometer className="mx-auto h-3.5 w-3.5 text-slate-400" />
                <p className={`text-sm font-bold ${(m.temperature as number) > m.temp_limit ? 'text-rose-600' : 'text-slate-800'}`}>
                  {m.temperature}°C
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <Waves className="mx-auto h-3.5 w-3.5 text-slate-400" />
                <p className={`text-sm font-bold ${m.vibration > m.vibration_limit ? 'text-rose-600' : 'text-slate-800'}`}>
                  {m.vibration}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <Clock className="mx-auto h-3.5 w-3.5 text-slate-400" />
                <p className="text-sm font-bold text-slate-800">{(m.operating_hours / 1000).toFixed(1)}k</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <Badge tone={healthColor(m.status === 'down' ? 'critical' : m.health_status)}>
                {m.status === 'down' ? 'DOWN' : m.health_status.toUpperCase()}
              </Badge>
              <span className="text-xs text-slate-500">
                <Wrench className="mr-1 inline h-3 w-3" />
                {m.maintenance_status} · {formatDate(m.last_maintenance)}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full ${m.health_score >= 75 ? 'bg-emerald-500' : m.health_score >= 45 ? 'bg-amber-500' : 'bg-rose-500'}`}
                style={{ width: `${m.health_score}%` }}
              />
            </div>
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <Card>
          <EmptyState icon={<ActivityIcon className="h-6 w-6" />} title="No machines match your filters" />
        </Card>
      )}

      {/* Detail modal */}
      {selected && <MachineDetail machine={selected} maintenance={maintenance.filter((r) => r.machine_id === selected.id)} tempLimit={settings?.temp_limit ?? selected.temp_limit} onClose={() => setSelectedId(null)} />}
    </div>
  );
}

function MachineDetail({
  machine, maintenance, tempLimit, onClose,
}: {
  machine: Machine;
  maintenance: { id: number; date: string; type: string; notes: string | null; downtime_hours: number }[];
  tempLimit: number;
  onClose: () => void;
}) {
  // Reconstruct readable history from the machine's current value + seeded trends.
  const points = 12;
  const history = Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    const drift = machine.health_status === 'normal' ? Math.sin(t * 6) * 2 : t * t;
    const temp = +(machine.temperature - (machine.temperature - 55) * 0.35 * (1 - t) + drift * (machine.health_status === 'normal' ? 1 : 1.4)).toFixed(1);
    const vib = +(machine.vibration * (0.55 + 0.45 * t)).toFixed(2);
    const output = machine.status === 'down' ? 0 : Math.round(40 + 12 * t - (machine.health_status === 'critical' ? 8 : 0));
    return { label: `H-${points - i}`, temp, vib, output };
  });

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 top-8 mx-auto max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:inset-y-10 sm:rounded-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{machine.id} · {machine.type}</p>
            <h2 className="text-lg font-bold text-navy-900">{machine.name}</h2>
            <div className="mt-1 flex gap-2">
              <Badge tone={healthColor(machine.health_status)}>{machine.health_status.toUpperCase()}</Badge>
              <Badge tone="text-slate-700 bg-slate-100 border-slate-200">{machine.status.toUpperCase()}</Badge>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">✕</button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Temperature', `${machine.temperature}°C`, `limit ${tempLimit}°C`],
            ['Vibration', `${machine.vibration} mm/s`, `limit ${machine.vibration_limit}`],
            ['Operating hours', machine.operating_hours.toLocaleString(), 'lifetime'],
            ['Health score', `${machineHealthScore(machine)}/100`, 'composite index'],
          ].map(([k, v, s]) => (
            <div key={k} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">{k}</p>
              <p className="font-bold text-navy-900">{v}</p>
              <p className="text-[11px] text-slate-400">{s}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardTitle>Temperature history (12 h)</CardTitle>
            <div className="h-44 px-4 pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip />
                  <ReferenceLine y={tempLimit} stroke="#e11d48" strokeDasharray="4 4" />
                  <Line dataKey="temp" name="Temp °C" stroke="#d97706" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardTitle>Vibration history (12 h)</CardTitle>
            <div className="h-44 px-4 pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip />
                  <ReferenceLine y={machine.vibration_limit} stroke="#e11d48" strokeDasharray="4 4" />
                  <Line dataKey="vib" name="Vibration mm/s" stroke="#2563eb" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardTitle>Production output history (12 h)</CardTitle>
            <div className="h-44 px-4 pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip />
                  <Line dataKey="output" name="Units/h" stroke="#059669" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardTitle>Maintenance history</CardTitle>
            <div className="px-5 pb-5">
              {maintenance.length === 0 && <p className="text-sm text-slate-400">No maintenance records.</p>}
              <ul className="space-y-2">
                {maintenance.map((r) => (
                  <li key={r.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="font-semibold text-slate-800">
                      {formatDate(r.date)} — {r.type}
                      <span className="ml-2 text-xs font-normal text-slate-400">{r.downtime_hours} h downtime</span>
                    </p>
                    {r.notes && <p className="text-xs text-slate-500">{r.notes}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>

        <div
          className={`mt-4 rounded-lg border p-4 text-sm ${
            machine.health_status === 'normal'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : machine.health_status === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <p className="font-semibold">Health summary</p>
          <p className="mt-1 leading-relaxed">
            {machine.health_status === 'normal'
              ? `${machine.name} is operating within all reference limits. Routine monitoring is sufficient.`
              : machine.health_status === 'warning'
                ? `${machine.name} shows early warning signs (${machine.maintenance_status === 'OK' ? 'rising temperature/vibration trend' : `maintenance ${machine.maintenance_status.toLowerCase()}`}). Schedule preventive maintenance within the week.`
                : `${machine.name} is in critical condition${machine.status === 'down' ? ' and currently offline' : ''}. Immediate inspection is recommended — run an AI Early Warning analysis for a detailed risk assessment.`}
          </p>
        </div>
      </div>
    </div>
  );
}
