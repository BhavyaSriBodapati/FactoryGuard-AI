import { useMemo, useState } from 'react';
import { ListOrdered, ShieldAlert } from 'lucide-react';
import { Card, CardTitle, Loading, ErrorBanner, Badge, StatusSelect, EmptyState } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { priorityColor, riskLevelColor, formatDateTime, CATEGORY_COLORS } from '@/lib/helpers';

const STATUS_OPTIONS = ['New', 'Under Review', 'Action Taken', 'Resolved'];
const LEVEL_OPTIONS = ['All levels', 'Critical', 'High', 'Medium', 'Low'];

export default function RiskPrioritisation() {
  const { risks, lines, updateRiskStatus, loading, error, reload } = useFactoryData();
  const [levelFilter, setLevelFilter] = useState('All levels');
  const [categoryFilter, setCategoryFilter] = useState('All categories');
  const [lineFilter, setLineFilter] = useState('All lines');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const categories = useMemo(
    () => ['All categories', ...Array.from(new Set(risks.map((r) => r.category)))],
    [risks],
  );

  const filtered = useMemo(
    () =>
      risks
        .filter((r) => {
          const matchLevel = levelFilter === 'All levels' || r.priority === levelFilter;
          const matchCat = categoryFilter === 'All categories' || r.category === categoryFilter;
          const matchLine = lineFilter === 'All lines' || r.production_line === lineFilter;
          return matchLevel && matchCat && matchLine;
        })
        .sort((a, b) => b.priority_score - a.priority_score),
    [risks, levelFilter, categoryFilter, lineFilter],
  );

  if (loading) return <Loading label="Loading risk register…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;

  const changeStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    await updateRiskStatus(id, status);
    setUpdatingId(null);
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-2">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Risk Prioritisation</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ranked disruption risks. Priority score = 45% probability ×10 + 35% operational impact + 20% urgency (each out of 10).
        </p>
      </div>

      <Card className="my-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <select className="input-field" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            {LEVEL_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
          <select className="input-field" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            {categories.map((o) => <option key={o}>{o}</option>)}
          </select>
          <select className="input-field" value={lineFilter} onChange={(e) => setLineFilter(e.target.value)}>
            <option>All lines</option>
            {lines.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.name}</option>)}
          </select>
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[1000px]">
          <thead>
            <tr>
              {['Risk ID', 'Affected Machine', 'Category', 'Probability', 'Impact', 'Urgency', 'Priority', 'Why this priority', 'Recommended action', 'Status'].map((h) => (
                <th key={h} className="table-head">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="table-cell font-semibold text-navy-800">{r.id}</td>
                <td className="table-cell">{r.machine}</td>
                <td className="table-cell">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[r.category] ?? '#64748b' }} />
                    {r.category}
                  </span>
                </td>
                <td className="table-cell font-semibold">{(r.probability * 100).toFixed(0)}%</td>
                <td className="table-cell">{r.impact}/10</td>
                <td className="table-cell">{r.urgency}/10</td>
                <td className="table-cell">
                  <Badge tone={priorityColor(r.priority)}>
                    {r.priority} · {r.priority_score}
                  </Badge>
                </td>
                <td className="table-cell max-w-[240px] text-xs text-slate-500">{r.reason}</td>
                <td className="table-cell max-w-[220px] text-xs text-slate-600">{r.recommended_action}</td>
                <td className="table-cell">
                  <StatusSelect
                    value={r.status}
                    options={STATUS_OPTIONS}
                    disabled={updatingId === r.id}
                    onChange={(v) => changeStatus(r.id, v)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState icon={<ListOrdered className="h-6 w-6" />} title="No risks match the selected filters" />
        )}
      </Card>

      <Card className="mt-4 p-5">
        <CardTitle>How the priority score is calculated</CardTitle>
        <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-navy-800">45% — ML probability</p>
            <p className="mt-1 text-xs leading-relaxed">The model's predicted probability that this disruption category occurs.</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-navy-800">35% — Operational impact</p>
            <p className="mt-1 text-xs leading-relaxed">Expected production loss if the disruption happens (machine failures score highest).</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="font-semibold text-navy-800">20% — Urgency</p>
            <p className="mt-1 text-xs leading-relaxed">How fast action is needed, based on delay, overdue maintenance and material level.</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Score bands: ≥ 8 Critical · ≥ 6 High · ≥ 4 Medium · below 4 Low.
        </p>
      </Card>
    </div>
  );
}
