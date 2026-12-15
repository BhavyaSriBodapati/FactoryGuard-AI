import { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert, Play, CheckCircle2, Sparkles, BrainCircuit, Thermometer,
  Package, Users, Award, Factory, RotateCcw, AlertTriangle,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend,
} from 'recharts';
import { Card, CardTitle, Loading, ErrorBanner, Badge } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { api } from '@/lib/api';
import { priorityColor, riskLevelColor, CATEGORY_COLORS } from '@/lib/helpers';
import type { PredictionResult, AiAdvice, PredictionInput } from '@/lib/types';

type FormState = {
  machine_id: string;
  production_line_id: string;
  machine_temperature: string;
  vibration_level: string;
  operating_hours: string;
  maintenance_status: string;
  production_target: string;
  actual_production: string;
  production_delay: string;
  material_availability: string;
  material_delivery_status: string;
  available_workers: string;
  required_workers: string;
  shift_availability: string;
  products_inspected: string;
  defective_products: string;
};

const BLANK: FormState = {
  machine_id: '', production_line_id: '',
  machine_temperature: '72', vibration_level: '3.0', operating_hours: '12000', maintenance_status: 'OK',
  production_target: '1200', actual_production: '1100', production_delay: '0',
  material_availability: '90', material_delivery_status: 'On Time',
  available_workers: '50', required_workers: '55', shift_availability: 'Full',
  products_inspected: '1100', defective_products: '24',
};

const NUMERIC_FIELDS: (keyof FormState)[] = [
  'machine_temperature', 'vibration_level', 'operating_hours', 'production_target',
  'actual_production', 'production_delay', 'material_availability', 'available_workers',
  'required_workers', 'products_inspected', 'defective_products',
];

export default function EarlyWarning() {
  const { machines, lines, loading, error, reload } = useFactoryData();
  const [form, setForm] = useState<FormState>(BLANK);
  const [errors, setErrors] = useState<string[]>([]);
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [advice, setAdvice] = useState<AiAdvice | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const [geminiStatus, setGeminiStatus] = useState<boolean | null>(null);

  useEffect(() => {
    api.health().then((h) => setGeminiStatus(h.gemini_configured)).catch(() => setGeminiStatus(null));
  }, []);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onMachineChange = (id: string) => {
    const m = machines.find((x) => x.id === id);
    const line = lines.find((l) => l.machine_id === id);
    if (m) {
      setForm((f) => ({
        ...f,
        machine_id: id,
        production_line_id: line?.id ?? f.production_line_id,
        machine_temperature: String(m.temperature || f.machine_temperature),
        vibration_level: String(m.vibration || f.vibration_level),
        operating_hours: String(m.operating_hours || f.operating_hours),
        maintenance_status: m.maintenance_status,
        production_target: line ? String(line.target) : f.production_target,
        actual_production: line ? String(line.actual) : f.actual_production,
        material_availability: line ? String(line.material_availability) : f.material_availability,
        available_workers: line ? String(Math.round((line.worker_availability / 100) * 55)) : f.available_workers,
      }));
    } else {
      setForm((f) => ({ ...f, machine_id: '', production_line_id: '' }));
    }
  };

  const validate = (): string[] => {
    const errs: string[] = [];
    for (const k of NUMERIC_FIELDS) {
      const v = form[k].trim();
      if (v === '') errs.push(`${LABELS[k]} is required.`);
      else if (!Number.isFinite(Number(v))) errs.push(`${LABELS[k]} must be a number.`);
      else if (Number(v) < 0) errs.push(`${LABELS[k]} cannot be negative.`);
    }
    if (Number(form.production_target) <= 0) errs.push('Production target must be greater than zero.');
    if (Number(form.required_workers) <= 0) errs.push('Required workers must be greater than zero.');
    if (Number(form.products_inspected) > 0 && Number(form.defective_products) > Number(form.products_inspected))
      errs.push('Defective products cannot exceed products inspected.');
    if (Number(form.material_availability) > 100) errs.push('Material availability cannot exceed 100%.');
    return errs;
  };

  const analyse = async () => {
    setAdvice(null);
    setAdviceError(null);
    const errs = validate();
    setErrors(errs);
    if (errs.length > 0) return;

    setAnalysing(true);
    try {
      const payload: PredictionInput = {
        machine_id: form.machine_id || 'Manual entry',
        production_line_id: form.production_line_id || undefined,
        machine_temperature: Number(form.machine_temperature),
        vibration_level: Number(form.vibration_level),
        operating_hours: Number(form.operating_hours),
        maintenance_status: form.maintenance_status,
        production_target: Number(form.production_target),
        actual_production: Number(form.actual_production),
        production_delay: Number(form.production_delay),
        material_availability: Number(form.material_availability),
        material_delivery_status: form.material_delivery_status,
        available_workers: Number(form.available_workers),
        required_workers: Number(form.required_workers),
        shift_availability: form.shift_availability,
        products_inspected: Number(form.products_inspected),
        defective_products: Number(form.defective_products),
      };
      const res = await api.predict(payload);
      setResult(res);
      // Follow with AI explanation.
      setAdviceLoading(true);
      try {
        const adv = await api.aiRecommendations({
          ...payload,
          prediction: res.prediction,
          probability: res.probability,
          risk_level: res.risk_level,
          priority: res.priority,
          contributing_factors: res.contributing_factors,
        });
        setAdvice(adv);
      } catch (e) {
        setAdviceError(e instanceof Error ? e.message : 'AI explanation failed');
      } finally {
        setAdviceLoading(false);
      }
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Analysis failed']);
    } finally {
      setAnalysing(false);
    }
  };

  const probData = useMemo(() => {
    if (!result) return [];
    return Object.entries(result.probabilities)
      .map(([name, p]) => ({ name, probability: Math.round(p * 1000) / 10 }))
      .sort((a, b) => b.probability - a.probability);
  }, [result]);

  if (loading) return <Loading label="Loading analysis form…" />;
  if (error && machines.length === 0) return <ErrorBanner message={error} onRetry={reload} />;

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">AI Early Warning System</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Enter operating data — the Random Forest model predicts the disruption risk and Gemini explains it
        </p>
      </div>

      {error && <div className="mb-4"><ErrorBanner message={error} onRetry={reload} /></div>}

      <div className="grid gap-4 xl:grid-cols-5">
        {/* Input form */}
        <Card className="xl:col-span-3">
          <CardTitle right={geminiStatus === false ? <Badge tone="text-amber-700 bg-amber-50 border-amber-200">AI fallback active</Badge> : geminiStatus === true ? <Badge tone="text-emerald-700 bg-emerald-50 border-emerald-200">Gemini connected</Badge> : null}>
            Factory Operating Data
          </CardTitle>
          <div className="px-5 pb-5">
            {errors.length > 0 && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <p className="font-semibold">Please fix the following before analysing:</p>
                <ul className="mt-1 list-disc pl-4">
                  {errors.map((e) => <li key={e}>{e}</li>)}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="input-label">Preset from machine (optional)</label>
                <select className="input-field" value={form.machine_id} onChange={(e) => onMachineChange(e.target.value)}>
                  <option value="">— Manual entry —</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.id} — {m.name}</option>
                  ))}
                </select>
                {form.production_line_id && (
                  <p className="mt-1 text-xs text-slate-400">Linked production line: {form.production_line_id}</p>
                )}
              </div>

              <SectionLabel icon={<Thermometer className="h-3.5 w-3.5" />} text="Machine data" />
              <NumberField label="Machine temperature (°C)" value={form.machine_temperature} onChange={(v) => set('machine_temperature', v)} />
              <NumberField label="Vibration level (mm/s)" value={form.vibration_level} onChange={(v) => set('vibration_level', v)} step="0.1" />
              <NumberField label="Operating hours" value={form.operating_hours} onChange={(v) => set('operating_hours', v)} />
              <SelectField label="Maintenance status" value={form.maintenance_status} onChange={(v) => set('maintenance_status', v)} options={['OK', 'Due Soon', 'Overdue']} />

              <SectionLabel icon={<Factory className="h-3.5 w-3.5" />} text="Production data" />
              <NumberField label="Production target (units)" value={form.production_target} onChange={(v) => set('production_target', v)} />
              <NumberField label="Actual production (units)" value={form.actual_production} onChange={(v) => set('actual_production', v)} />
              <NumberField label="Production delay (hours)" value={form.production_delay} onChange={(v) => set('production_delay', v)} step="0.5" />

              <SectionLabel icon={<Package className="h-3.5 w-3.5" />} text="Material data" />
              <NumberField label="Raw material availability (%)" value={form.material_availability} onChange={(v) => set('material_availability', v)} />
              <SelectField label="Material delivery status" value={form.material_delivery_status} onChange={(v) => set('material_delivery_status', v)} options={['On Time', 'Delayed', 'Critical Delay']} />

              <SectionLabel icon={<Users className="h-3.5 w-3.5" />} text="Workforce data" />
              <NumberField label="Available workers" value={form.available_workers} onChange={(v) => set('available_workers', v)} />
              <NumberField label="Required workers" value={form.required_workers} onChange={(v) => set('required_workers', v)} />
              <SelectField label="Shift availability" value={form.shift_availability} onChange={(v) => set('shift_availability', v)} options={['Full', 'Reduced', 'Minimal']} />

              <SectionLabel icon={<Award className="h-3.5 w-3.5" />} text="Quality data" />
              <NumberField label="Total products inspected" value={form.products_inspected} onChange={(v) => set('products_inspected', v)} />
              <NumberField label="Defective products" value={form.defective_products} onChange={(v) => set('defective_products', v)} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={analyse} disabled={analysing} className="btn-primary flex-1 py-3 text-base sm:flex-none sm:px-8">
                {analysing ? <><Play className="h-5 w-5 animate-pulse" /> Analysing…</> : <><BrainCircuit className="h-5 w-5" /> ANALYSE PRODUCTION RISK</>}
              </button>
              <button
                onClick={() => { setForm(BLANK); setResult(null); setAdvice(null); setErrors([]); }}
                className="btn-secondary"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>
        </Card>

        {/* Results */}
        <div className="space-y-4 xl:col-span-2">
          {!result && !analysing && (
            <Card className="flex h-full flex-col items-center justify-center p-10 text-center">
              <ShieldAlert className="h-10 w-10 text-navy-200" />
              <p className="mt-3 font-semibold text-slate-600">No analysis yet</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Fill in the operating data and press “Analyse production risk”. Predictions come from a
                Random Forest classifier — changing the inputs changes the prediction.
              </p>
            </Card>
          )}

          {analysing && <Card><Loading label="Running ML model and AI analysis…" /></Card>}

          {result && !analysing && (
            <>
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Predicted disruption category</p>
                <p className="mt-1 text-xl font-bold" style={{ color: CATEGORY_COLORS[result.prediction] ?? '#0c2d5d' }}>
                  {result.prediction}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone={riskLevelColor(result.risk_level)}>{result.risk_level} RISK</Badge>
                  <Badge tone={priorityColor(result.priority)}>Priority: {result.priority} ({result.priority_score}/10)</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-lg font-bold text-navy-900">{(result.probability * 100).toFixed(1)}%</p>
                    <p className="text-[11px] text-slate-500">Probability</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-lg font-bold text-navy-900">{result.impact_score}/10</p>
                    <p className="text-[11px] text-slate-500">Impact</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-lg font-bold text-navy-900">{result.urgency_score}/10</p>
                    <p className="text-[11px] text-slate-500">Urgency</p>
                  </div>
                </div>
                {result.risk_level !== 'LOW' && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    An alert and a risk entry have been created automatically for this prediction.
                  </div>
                )}
              </Card>

              <Card>
                <CardTitle>Class probabilities</CardTitle>
                <div className="h-56 px-4 pb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={probData} layout="vertical" margin={{ top: 0, right: 16, left: 60, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 10, fill: '#334155' }} />
                      <Tooltip formatter={(v) => `${v}%`} />
                      <Bar dataKey="probability" radius={[0, 3, 3, 0]}>
                        {probData.map((d) => (
                          <Cell key={d.name} fill={CATEGORY_COLORS[d.name] ?? '#64748b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card>
                <CardTitle>Contributing factors</CardTitle>
                <ul className="px-5 pb-5 space-y-2">
                  {result.contributing_factors.length === 0 && (
                    <li className="text-sm text-slate-500">All indicators are inside normal limits — no dominant risk factors.</li>
                  )}
                  {result.contributing_factors.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-navy-500" /> {f}
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Gemini explanation */}
      {adviceLoading && <Card className="mt-4"><Loading label="Gemini is preparing the explanation and action plan…" /></Card>}
      {adviceError && (
        <Card className="mt-4 p-5">
          <div className="flex items-start gap-3 text-sm text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{adviceError}</p>
          </div>
        </Card>
      )}

      {advice && !adviceLoading && (
        <Card className="mt-4">
          <CardTitle
            right={
              <Badge tone={advice.source === 'gemini'
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-amber-700 bg-amber-50 border-amber-200'}>
                <Sparkles className="h-3 w-3" />
                {advice.source === 'gemini' ? 'Generated by Gemini' : advice.disclaimer ?? 'Fallback'}
              </Badge>
            }
          >
            AI Explanation & Action Plan
          </CardTitle>
          <div className="grid gap-4 px-5 pb-5 lg:grid-cols-2">
            <div className="space-y-3">
              <AdviceBlock title="Explanation" text={advice.explanation} />
              <AdviceBlock title="Why this warning was generated" text={advice.why_flagged} />
              <AdviceBlock title="Possible production impact" text={advice.impact} />
            </div>
            <div className="space-y-3">
              <AdviceList title="Immediate preventive actions" items={advice.immediate_actions} />
              <AdviceList title="Machine maintenance recommendations" items={advice.maintenance_recommendations} />
              <AdviceList title="Material / workforce recommendations" items={advice.resource_recommendations} />
              <AdviceList title="Prioritised action plan" items={advice.prioritised_plan} numbered />
            </div>
          </div>
          <div className="mx-5 mb-5 rounded-lg bg-navy-50 border border-navy-100 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-navy-700">Manager summary</p>
            <p className="mt-1 text-sm leading-relaxed text-navy-900">{advice.manager_summary}</p>
          </div>
          {advice.gemini_error && (
            <p className="mx-5 mb-5 text-xs text-slate-400">Gemini error: {advice.gemini_error}</p>
          )}
        </Card>
      )}

      {/* Model info */}
      {result?.model_info && (
        <Card className="mt-4">
          <CardTitle>Model evaluation — Random Forest Classifier</CardTitle>
          <div className="px-5 pb-5">
            <p className="mb-3 text-xs leading-relaxed text-slate-500">
              Trained on a synthetic manufacturing dataset covering all six disruption categories.
              On held-out synthetic test data the model reaches ≈ 92% accuracy (macro-F1 ≈ 0.91).
              This reflects synthetic-data performance for demonstration only and is not validated
              industrial performance.
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.model_info.feature_importance.map((f) => ({ name: f.feature, importance: +(f.importance * 100).toFixed(1) }))} layout="vertical" margin={{ top: 0, right: 20, left: 90, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" unit="%" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 10, fill: '#334155' }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="importance" name="Feature importance" fill="#2f5d90" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

const LABELS: Record<string, string> = {
  machine_temperature: 'Machine temperature', vibration_level: 'Vibration level',
  operating_hours: 'Operating hours', maintenance_status: 'Maintenance status',
  production_target: 'Production target', actual_production: 'Actual production',
  production_delay: 'Production delay', material_availability: 'Material availability',
  material_delivery_status: 'Material delivery status', available_workers: 'Available workers',
  required_workers: 'Required workers', shift_availability: 'Shift availability',
  products_inspected: 'Products inspected', defective_products: 'Defective products',
};

function SectionLabel({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="sm:col-span-2 mt-2 flex items-center gap-2 border-b border-slate-100 pb-2">
      <span className="text-navy-500">{icon}</span>
      <span className="text-xs font-bold uppercase tracking-wide text-navy-700">{text}</span>
    </div>
  );
}

function NumberField({ label, value, onChange, step }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  return (
    <div>
      <label className="input-label">{label}</label>
      <input type="number" step={step ?? '1'} className="input-field" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="input-label">{label}</label>
      <select className="input-field" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function AdviceBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-navy-700">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-700">{text}</p>
    </div>
  );
}

function AdviceList({ title, items, numbered }: { title: string; items: string[]; numbered?: boolean }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-navy-700">{title}</p>
      {items?.length ? (
        <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm leading-relaxed text-slate-700">
          {items.map((it, i) => <li key={i}>{it}</li>)}
        </ol>
      ) : (
        <p className="mt-1 text-sm text-slate-400">None for this scenario.</p>
      )}
      {numbered && items?.length === 0 && null}
    </div>
  );
}
