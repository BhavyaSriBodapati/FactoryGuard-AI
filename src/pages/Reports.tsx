import { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { Card, CardTitle, Loading, ErrorBanner, Badge } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { downloadCsv, downloadPdf, formatDate, riskLevelColor } from '@/lib/helpers';

const AXIS = { fontSize: 11, fill: '#64748b' };

export default function Reports() {
  const { daily, machines, maintenance, risks, alerts, inspections, loading, error, reload } = useFactoryData();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const inRange = useMemo(() => {
    return daily.filter((d) => {
      if (from && d.date < from) return false;
      if (to && d.date > to) return false;
      return true;
    });
  }, [daily, from, to]);

  const totals = useMemo(() => {
    const target = inRange.reduce((s, d) => s + d.target, 0);
    const actual = inRange.reduce((s, d) => s + d.actual, 0);
    const downtime = inRange.reduce((s, d) => s + d.downtime_hours, 0);
    return {
      target, actual, downtime,
      efficiency: target ? (actual / target) * 100 : 0,
      avgEfficiency: inRange.length ? inRange.reduce((s, d) => s + d.efficiency, 0) / inRange.length : 0,
    };
  }, [inRange]);

  const downtimeByMachine = useMemo(() => {
    const map = new Map<string, number>();
    maintenance.forEach((m) => map.set(m.machine_id, (map.get(m.machine_id) ?? 0) + m.downtime_hours));
    return Array.from(map.entries())
      .map(([machine, hours]) => ({ machine, hours }))
      .sort((a, b) => b.hours - a.hours);
  }, [maintenance]);

  const riskDist = useMemo(() => {
    const map = new Map<string, number>();
    risks.forEach((r) => map.set(r.category, (map.get(r.category) ?? 0) + 1));
    return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
  }, [risks]);

  const trend = inRange.map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    actual: d.actual,
    target: d.target,
    downtime: d.downtime_hours,
  }));

  const healthHistory = machines.map((m) => ({
    machine: m.id,
    health: m.health_score,
  }));

  const exportCsv = () => {
    downloadCsv(
      `factoryguard-production-${from || 'all'}-to-${to || 'now'}.csv`,
      inRange.map((d) => ({
        date: d.date, shift: d.shift, target: d.target, actual: d.actual,
        efficiency_pct: d.efficiency, downtime_hours: d.downtime_hours,
      })),
    );
  };

  const exportPdf = () => {
    downloadPdf(
      'FactoryGuard AI — Production Report',
      `FactoryGuard Production Report (${from || 'start'} → ${to || 'today'})`,
      [
        {
          heading: 'Summary',
          lines: [
            `Days in range: ${inRange.length}`,
            `Total target: ${totals.target.toLocaleString()} units`,
            `Total actual output: ${totals.actual.toLocaleString()} units`,
            `Overall efficiency: ${totals.efficiency.toFixed(1)}%`,
            `Total downtime: ${totals.downtime.toFixed(1)} hours`,
          ],
        },
        {
          heading: 'Machine downtime (lifetime records)',
          lines: downtimeByMachine.map((d) => `${d.machine}: ${d.hours} hours`),
        },
        {
          heading: 'Disruption history — top risks',
          lines: risks.slice(0, 6).map((r) => `${r.id}: ${r.category} on ${r.machine}, ${(r.probability * 100).toFixed(0)}% probability, priority ${r.priority}, status ${r.status}`),
        },
        {
          heading: 'Alerts',
          lines: alerts.slice(0, 6).map((a) => `${a.id}: [${a.risk_level}] ${a.issue} — ${a.status}`),
        },
        {
          heading: 'Quality inspections (latest)',
          lines: inspections.slice(0, 8).map((i) => `${formatDate(i.date)} — line ${i.production_line_id}: ${i.defective}/${i.inspected} defective (${(100 * i.defective / Math.max(1, i.inspected)).toFixed(1)}%)`),
        },
      ],
    );
  };

  if (loading) return <Loading label="Loading reports…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">Production, downtime, disruption and quality reporting across the factory</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" className="input-field sm:w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-xs text-slate-400">to</span>
          <input type="date" className="input-field sm:w-40" value={to} onChange={(e) => setTo(e.target.value)} />
          <button onClick={exportCsv} className="btn-secondary"><Download className="h-4 w-4" /> CSV</button>
          <button onClick={exportPdf} className="btn-secondary"><FileText className="h-4 w-4" /> PDF</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          ['Total output', totals.actual.toLocaleString(), 'units in range'],
          ['Target', totals.target.toLocaleString(), 'units in range'],
          ['Efficiency', `${totals.efficiency.toFixed(1)}%`, `avg daily ${totals.avgEfficiency.toFixed(1)}%`],
          ['Downtime', `${totals.downtime.toFixed(1)} h`, 'cumulative in range'],
        ].map(([k, v, s]) => (
          <Card key={k} className="p-4">
            <p className="text-xs font-medium text-slate-500">{k}</p>
            <p className="mt-1 text-2xl font-bold text-navy-900">{v}</p>
            <p className="text-[11px] text-slate-400">{s}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Daily production report</CardTitle>
          <div className="h-64 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={AXIS} interval={Math.max(0, Math.floor(trend.length / 10))} />
                <YAxis tick={AXIS} />
                <Tooltip formatter={(v) => Number(v).toLocaleString()} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="actual" name="Actual" fill="#2f5d90" radius={[2, 2, 0, 0]} />
                <Line dataKey="target" name="Target" stroke="#d97706" strokeWidth={2} dot={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Monthly production trend & downtime</CardTitle>
          <div className="h-64 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={AXIS} interval={Math.max(0, Math.floor(trend.length / 10))} />
                <YAxis tick={AXIS} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line dataKey="downtime" name="Downtime (h)" stroke="#e11d48" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Machine downtime report (maintenance records)</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={downtimeByMachine} layout="vertical" margin={{ top: 0, right: 16, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" unit=" h" tick={AXIS} />
                <YAxis type="category" dataKey="machine" width={60} tick={{ fontSize: 10, fill: '#334155' }} />
                <Tooltip formatter={(v) => `${v} hours`} />
                <Bar dataKey="hours" name="Downtime" fill="#0c2d5d" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Risk distribution (disruption history)</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskDist} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 9, fill: '#64748b' }} interval={0} angle={-14} height={54} />
                <YAxis tick={AXIS} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Risks" fill="#d97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>Machine health history (current composite scores)</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={healthHistory} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="machine" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={AXIS} domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="health" name="Health score" fill="#059669" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Preventive action history */}
      <Card className="mt-4">
        <CardTitle>Preventive action & disruption history</CardTitle>
        <div className="overflow-x-auto px-2 pb-4">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className="table-head">Date</th>
                <th className="table-head">Type</th>
                <th className="table-head">Detail</th>
                <th className="table-head">Outcome / status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenance.map((m) => (
                <tr key={`m-${m.id}`} className="hover:bg-slate-50/70">
                  <td className="table-cell">{formatDate(m.date)}</td>
                  <td className="table-cell"><Badge tone={riskLevelColor('LOW')}>{m.type}</Badge></td>
                  <td className="table-cell">{m.notes} — {m.machine_id}</td>
                  <td className="table-cell text-xs text-slate-500">{m.downtime_hours} h downtime</td>
                </tr>
              ))}
              {alerts.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="table-cell">{formatDate(a.created_at)}</td>
                  <td className="table-cell">
                    <Badge tone={riskLevelColor(a.risk_level)}>{a.risk_level} alert</Badge>
                  </td>
                  <td className="table-cell">{a.recommended_action} — {a.source}</td>
                  <td className="table-cell text-xs text-slate-500">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
