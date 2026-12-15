import {
  Factory, PlayCircle, ShieldAlert, Gauge, BellRing, Package, ArrowUpRight,
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart,
} from 'recharts';
import { Link } from 'react-router-dom';
import { Card, CardTitle, Loading, ErrorBanner, Badge } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { riskLevelColor, priorityColor, healthDot, formatDateTime, CATEGORY_COLORS } from '@/lib/helpers';
const AXIS = { fontSize: 11, fill: '#64748b' };

export default function Dashboard() {
  const data = useFactoryData();
  const { machines, lines, alerts, risks, daily, loading, error, reload } = data;

  if (loading) return <Loading label="Loading factory overview…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const running = machines.filter((m) => m.status === 'running').length;
  const atRisk = machines.filter((m) => m.health_status !== 'normal').length;
  const totalTarget = lines.reduce((s, l) => s + l.target, 0);
  const totalActual = lines.reduce((s, l) => s + l.actual, 0);
  const efficiency = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
  const activeWarnings = alerts.filter((a) => a.status !== 'resolved').length;

  const topRisks = risks.filter((r) => r.category !== 'Normal Operations').slice(0, 4);
  const attentionMachines = machines
    .filter((m) => m.health_status !== 'normal' || m.status === 'down')
    .sort((a, b) => a.health_score - b.health_score)
    .slice(0, 4);
  const recentAlerts = alerts.slice(0, 5);
  const recentActions = data.recommendations
    .filter((r) => r.status !== 'pending')
    .slice(0, 4);

  const categoryDist = Object.entries(
    risks.reduce<Record<string, number>>((acc, r) => {
      acc[r.category] = (acc[r.category] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const healthDist = ['normal', 'warning', 'critical'].map((h) => ({
    name: h.charAt(0).toUpperCase() + h.slice(1),
    value: machines.filter((m) => (m.status === 'down' ? h === 'critical' : m.health_status === h)).length,
  }));

  const last14 = daily.slice(-14);
  const trend = last14.map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    actual: d.actual,
    target: d.target,
    efficiency: Math.round(d.efficiency * 10) / 10,
  }));

  const weekly = daily.reduce<Record<string, { target: number; actual: number }>>((acc, d) => {
    const key = new Date(d.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const week = new Date(d.date);
    week.setDate(week.getDate() - ((week.getDay() + 6) % 7)); // Monday of week
    const wk = week.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    acc[wk] = acc[wk] ?? { target: 0, actual: 0 };
    acc[wk].target += d.target;
    acc[wk].actual += d.actual;
    return acc;
  }, {});
  const weeklyData = Object.entries(weekly).map(([week, v]) => ({
    week,
    efficiency: v.target ? Math.round((v.actual / v.target) * 1000) / 10 : 0,
  }));

  const kpis = [
    { label: 'Total Machines', value: machines.length, icon: Factory, tone: 'text-navy-700 bg-navy-50' },
    { label: 'Running Machines', value: running, icon: PlayCircle, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Machines at Risk', value: atRisk, icon: ShieldAlert, tone: 'text-rose-700 bg-rose-50' },
    { label: 'Production Efficiency', value: `${efficiency.toFixed(1)}%`, icon: Gauge, tone: 'text-sky-700 bg-sky-50' },
    { label: 'Active Warnings', value: activeWarnings, icon: BellRing, tone: 'text-amber-700 bg-amber-50' },
    { label: 'Production Output (today)', value: totalActual.toLocaleString(), icon: Package, tone: 'text-navy-700 bg-navy-50' },
  ];

  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
            Factory Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.settings?.factory_name} · {data.settings?.factory_location} ·
            {' '}Overall status:{' '}
            <span className={efficiency > 85 ? 'font-semibold text-emerald-600' : efficiency > 65 ? 'font-semibold text-amber-600' : 'font-semibold text-rose-600'}>
              {efficiency > 85 ? 'Operational' : efficiency > 65 ? 'Degraded' : 'Critical'}
            </span>
          </p>
        </div>
        <Link to="/early-warning" className="btn-primary">
          Run risk analysis <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-6">
        {kpis.map((k) => (
          <Card key={k.label} className="card-hover p-4">
            <div className={`inline-flex rounded-lg p-2 ${k.tone}`}>
              <k.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-2xl font-bold text-navy-900">{k.value}</p>
            <p className="text-xs font-medium text-slate-500">{k.label}</p>
          </Card>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Production Target vs Actual (last 14 days)</CardTitle>
          <div className="h-64 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trend} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={AXIS} interval={2} />
                <YAxis tick={AXIS} />
                <Tooltip formatter={(v) => Number(v).toLocaleString()} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="actual" name="Actual output" fill="#2f5d90" radius={[3, 3, 0, 0]} />
                <Line dataKey="target" name="Target" stroke="#d97706" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Daily Production Trends</CardTitle>
          <div className="h-64 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={AXIS} interval={2} />
                <YAxis tick={AXIS} domain={['auto', 'auto']} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line dataKey="efficiency" name="Efficiency %" stroke="#059669" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle>Machine Health Distribution</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={healthDist} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                  <Cell fill="#059669" />
                  <Cell fill="#d97706" />
                  <Cell fill="#e11d48" />
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Risk Category Distribution</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDist} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                  {categoryDist.map((c) => (
                    <Cell key={c.name} fill={CATEGORY_COLORS[c.name] ?? '#64748b'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Weekly Production Performance</CardTitle>
          <div className="h-56 px-4 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={AXIS} />
                <YAxis tick={AXIS} domain={[0, 100]} unit="%" />
                <Tooltip />
                <Bar dataKey="efficiency" name="Efficiency %" fill="#0c2d5d" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Lists row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle
            right={
              <Link to="/alerts" className="text-xs font-semibold text-navy-600 hover:underline">
                View all
              </Link>
            }
          >
            Recent Alerts
          </CardTitle>
          <div className="divide-y divide-slate-100 px-5 pb-4">
            {recentAlerts.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-800">{a.issue}</p>
                  <p className="text-xs text-slate-400">
                    {a.source} · {formatDateTime(a.created_at)}
                  </p>
                </div>
                <Badge tone={riskLevelColor(a.risk_level)}>{a.risk_level}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle
            right={
              <Link to="/machines" className="text-xs font-semibold text-navy-600 hover:underline">
                View all
              </Link>
            }
          >
            Machines Requiring Attention
          </CardTitle>
          <div className="divide-y divide-slate-100 px-5 pb-4">
            {attentionMachines.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${healthDot(m.health_status)}`} />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{m.name}</p>
                    <p className="text-xs text-slate-400">
                      {m.id} · {m.temperature}°C · {m.vibration} mm/s
                      {m.maintenance_status !== 'OK' && ` · maintenance ${m.maintenance_status.toLowerCase()}`}
                    </p>
                  </div>
                </div>
                <Badge tone={m.health_status === 'critical' ? riskLevelColor('HIGH') : riskLevelColor('MEDIUM')}>
                  {m.status === 'down' ? 'DOWN' : m.health_score}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle
            right={
              <Link to="/risks" className="text-xs font-semibold text-navy-600 hover:underline">
                View all
              </Link>
            }
          >
            Highest Priority Risks
          </CardTitle>
          <div className="divide-y divide-slate-100 px-5 pb-4">
            {topRisks.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-800">{r.category}</p>
                  <p className="text-xs text-slate-400">
                    {r.machine} · {(r.probability * 100).toFixed(0)}% probability
                  </p>
                </div>
                <Badge tone={priorityColor(r.priority)}>{r.priority}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent preventive actions */}
      <Card className="mt-4">
        <CardTitle
          right={
            <Link to="/recommendations" className="text-xs font-semibold text-navy-600 hover:underline">
              View all
            </Link>
          }
        >
          Recent Preventive Actions
        </CardTitle>
        <div className="grid gap-3 px-5 pb-5 md:grid-cols-2 xl:grid-cols-4">
          {recentActions.map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-navy-700">{r.category}</p>
                <Badge tone={r.status === 'in_progress' ? riskLevelColor('MEDIUM') : riskLevelColor('LOW')}>
                  {r.status === 'in_progress' ? 'In progress' : 'Completed'}
                </Badge>
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-800">{r.problem}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{r.action}</p>
            </div>
          ))}
          {recentActions.length === 0 && (
            <p className="py-4 text-sm text-slate-400">No preventive actions recorded yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
