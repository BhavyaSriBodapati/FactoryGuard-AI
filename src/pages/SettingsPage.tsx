import { useEffect, useState } from 'react';
import { Building2, SlidersHorizontal, KeyRound, BrainCircuit, Info, RefreshCcw, Check } from 'lucide-react';
import { Card, CardTitle, Loading, ErrorBanner, Badge } from '@/components/ui';
import { useFactoryData } from '@/lib/useFactoryData';
import { api } from '@/lib/api';

export default function SettingsPage() {
  const { settings, updateSettings, resetDemoData, loading, error, reload } = useFactoryData();
  const [health, setHealth] = useState<{
    status: string;
    gemini_configured: boolean;
    ml_model: { name: string; features: number; classes: number };
  } | null>(null);
  const [form, setForm] = useState({
    factory_name: '', factory_location: '', temp_limit: '', vibration_limit: '',
    daily_target: '', shift_target: '',
  });
  const [saved, setSaved] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        factory_name: settings.factory_name,
        factory_location: settings.factory_location,
        temp_limit: String(settings.temp_limit),
        vibration_limit: String(settings.vibration_limit),
        daily_target: String(settings.daily_target),
        shift_target: String(settings.shift_target),
      });
    }
  }, [settings]);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  if (loading) return <Loading label="Loading settings…" />;
  if (error) return <ErrorBanner message={error} onRetry={reload} />;
  if (!settings) return <ErrorBanner message="Settings not found." onRetry={reload} />;

  const save = async () => {
    await updateSettings({
      factory_name: form.factory_name,
      factory_location: form.factory_location,
      temp_limit: Number(form.temp_limit),
      vibration_limit: Number(form.vibration_limit),
      daily_target: Number(form.daily_target),
      shift_target: Number(form.shift_target),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const reset = async () => {
    setResetting(true);
    await resetDemoData();
    setResetting(false);
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Factory configuration, system connections and application information</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle><span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-navy-500" /> Factory profile</span></CardTitle>
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="input-label">Factory name</label>
              <input className="input-field" value={form.factory_name} onChange={(e) => setForm((f) => ({ ...f, factory_name: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Factory location</label>
              <input className="input-field" value={form.factory_location} onChange={(e) => setForm((f) => ({ ...f, factory_location: e.target.value }))} />
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle><span className="inline-flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-navy-500" /> Machine reference limits & production config</span></CardTitle>
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <div>
              <label className="input-label">Temperature limit (°C)</label>
              <input type="number" className="input-field" value={form.temp_limit} onChange={(e) => setForm((f) => ({ ...f, temp_limit: e.target.value }))} />
            </div>
            <div>
              <label className="input-label">Vibration limit (mm/s)</label>
              <input type="number" step="0.5" className="input-field" value={form.vibration_limit} onChange={(e) => setForm((f) => ({ ...f, vibration_limit: e.target.value }))} />
            </div>
            <div>
              <label className="input-label">Daily production target (units)</label>
              <input type="number" className="input-field" value={form.daily_target} onChange={(e) => setForm((f) => ({ ...f, daily_target: e.target.value }))} />
            </div>
            <div>
              <label className="input-label">Shift production target (units)</label>
              <input type="number" className="input-field" value={form.shift_target} onChange={(e) => setForm((f) => ({ ...f, shift_target: e.target.value }))} />
            </div>
            <div className="sm:col-span-2 flex items-center gap-3">
              <button onClick={save} className="btn-primary">
                {saved ? <><Check className="h-4 w-4" /> Saved</> : 'Save settings'}
              </button>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle><span className="inline-flex items-center gap-2"><KeyRound className="h-4 w-4 text-navy-500" /> Gemini API connection</span></CardTitle>
          <div className="px-5 pb-5 space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-800">Connection status</p>
                <p className="text-xs text-slate-500">
                  {health
                    ? health.gemini_configured
                      ? 'Connected — AI explanations and assistant answers are generated live.'
                      : 'Not configured — AI features use clearly labelled local fallbacks.'
                    : 'API unreachable — check the backend service.'}
                </p>
              </div>
              <Badge tone={health?.gemini_configured
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : 'text-amber-700 bg-amber-50 border-amber-200'}>
                {health?.gemini_configured ? 'Connected' : health ? 'Not configured' : 'Unknown'}
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              The Gemini key is stored as a server-side environment variable and is never exposed to
              the browser. Configure <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">GEMINI_API_KEY</code> in
              the backend secrets to enable live generation.
            </p>
          </div>
        </Card>

        <Card>
          <CardTitle><span className="inline-flex items-center gap-2"><BrainCircuit className="h-4 w-4 text-navy-500" /> ML model information</span></CardTitle>
          <div className="px-5 pb-5 space-y-2 text-sm">
            {[
              ['Model type', 'Random Forest Classifier (ensemble of decision trees)'],
              ['Input features', String(health?.ml_model.features ?? 11)],
              ['Disruption classes', String(health?.ml_model.classes ?? 6)],
              ['Backend service', health?.status ?? 'unreachable'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-slate-500">{k}</span>
                <span className="font-semibold text-slate-800 text-right">{v}</span>
              </div>
            ))}
            <p className="text-xs leading-relaxed text-slate-400">
              Trained on synthetic factory data; evaluation metrics are illustrative for demonstration
              purposes and are not validated industrial performance.
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle><span className="inline-flex items-center gap-2"><Info className="h-4 w-4 text-navy-500" /> Application information & demo data</span></CardTitle>
          <div className="px-5 pb-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 text-sm text-slate-600">
              <p><span className="font-semibold text-slate-800">FactoryGuard AI</span> — AI-Enabled Production Disruption Early Warning System</p>
              <p>Random Forest prediction + Gemini explanation, React + FastAPI/Edge architecture.</p>
              <p className="text-xs text-slate-400">Version 1.0 · Hackathon build</p>
            </div>
            <div className="flex flex-col items-start justify-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">
                Restore the original demo dataset, statuses and alerts. Rows created by your analyses
                are removed and seeded rows are reset.
              </p>
              <button onClick={reset} disabled={resetting} className="btn-secondary">
                <RefreshCcw className={`h-4 w-4 ${resetting ? 'animate-spin' : ''}`} />
                {resetting ? 'Resetting…' : 'Reset demo data'}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
