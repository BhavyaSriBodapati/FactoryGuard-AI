import { useMemo, useState } from 'react';
import { Bell } from 'lucide-react';
import { Card, Loading, ErrorBanner, Badge, StatusSelect, EmptyState } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { riskLevelColor, formatDateTime } from '@/lib/helpers';

const STATUS_OPTIONS = ['new', 'acknowledged', 'resolved'];
const LEVELS = ['All levels', 'HIGH', 'MEDIUM', 'LOW'];

export default function Alerts() {
  const { alerts, updateAlertStatus, loading, error, reload } = useFactoryData();
  const [levelFilter, setLevelFilter] = useState('All levels');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      alerts.filter(
        (a) =>
          (levelFilter === 'All levels' || a.risk_level === levelFilter) &&
          (statusFilter === 'All statuses' || a.status === statusFilter),
      ),
    [alerts, levelFilter, statusFilter],
  );

  const counts = useMemo(
    () => ({
      active: alerts.filter((a) => a.status !== 'resolved').length,
      high: alerts.filter((a) => a.risk_level === 'HIGH' && a.status !== 'resolved').length,
      medium: alerts.filter((a) => a.risk_level === 'MEDIUM' && a.status !== 'resolved').length,
    }),
    [alerts],
  );

  if (loading) return <Loading label="Loading alerts…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const changeStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    await updateAlertStatus(id, status);
    setUpdatingId(null);
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Alerts & Notifications</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Warnings raised by analyses that detect medium or high disruption risk
        </p>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          ['Active alerts', counts.active, 'text-amber-700 bg-amber-50'],
          ['High risk', counts.high, 'text-rose-700 bg-rose-50'],
          ['Medium risk', counts.medium, 'text-orange-700 bg-orange-50'],
        ].map(([label, value, tone]) => (
          <Card key={label as string} className="p-4">
            <div className={`inline-flex rounded-lg p-2 ${tone}`}>
              <Bell className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-900">{value as number}</p>
            <p className="text-xs text-slate-500">{label as string}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <select className="input-field" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className="input-field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {['All statuses', ...STATUS_OPTIONS].map((s) => (
              <option key={s}>{s === 'new' ? 'New' : s === 'acknowledged' ? 'Acknowledged' : s === 'resolved' ? 'Resolved' : s}</option>
            ))}
          </select>
        </div>
      </Card>

      <div className="space-y-3">
        {filtered.map((a) => (
          <Card key={a.id} className="card-hover p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <div className={`mt-0.5 rounded-lg p-2 ${
                  a.risk_level === 'HIGH' ? 'bg-rose-50 text-rose-600' : a.risk_level === 'MEDIUM' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                }`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{a.source}</p>
                    <Badge tone={riskLevelColor(a.risk_level)}>{a.risk_level} RISK</Badge>
                    <Badge tone={a.status === 'new'
                      ? 'text-sky-700 bg-sky-50 border-sky-200'
                      : a.status === 'acknowledged'
                        ? 'text-amber-700 bg-amber-50 border-amber-200'
                        : 'text-emerald-700 bg-emerald-50 border-emerald-200'}>
                      {a.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{a.issue}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Recommended action: {a.recommended_action}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {a.id} · {formatDateTime(a.created_at)}
                  </p>
                </div>
              </div>
              <StatusSelect
                value={a.status}
                options={STATUS_OPTIONS}
                disabled={updatingId === a.id}
                onChange={(v) => changeStatus(a.id, v)}
              />
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <Card>
            <EmptyState icon={<Bell className="h-6 w-6" />} title="No alerts match your filters" hint="Medium and high risk analyses automatically raise alerts." />
          </Card>
        )}
      </div>
    </div>
  );
}
