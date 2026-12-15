import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Bot, Database, BrainCircuit, Sparkles, Factory } from 'lucide-react';

export default function EntryScreen() {
  const navigate = useNavigate();
  const [entering, setEntering] = useState(false);

  const enterDemo = () => {
    setEntering(true);
    sessionStorage.setItem('fg-entered', '1');
    navigate('/', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy-950 lg:flex-row">
      {/* Left brand panel */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden p-8 lg:p-14">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-navy-700/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="rounded-xl bg-navy-700/50 p-2.5">
            <ShieldCheck className="h-7 w-7 text-sky-300" />
          </div>
          <div>
            <p className="text-xl font-bold text-white">FactoryGuard AI</p>
            <p className="text-xs text-navy-200/70">Production Disruption Early Warning System</p>
          </div>
        </div>

        <div className="relative max-w-xl py-12">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Predict Risks.
            <br />
            Prevent Disruptions.
            <br />
            <span className="text-sky-300">Improve Production.</span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-navy-100/80">
            FactoryGuard AI analyses machine, production, material, workforce and quality data to
            predict production disruptions before they happen — then explains the risk and the
            preventive actions that matter most.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { icon: BrainCircuit, title: 'Machine Learning', text: 'Random Forest model predicts disruption category and probability from live operating inputs.' },
              { icon: Sparkles, title: 'Generative AI', text: 'Gemini explains each prediction and builds a prioritised preventive action plan.' },
              { icon: Database, title: 'Unified Data', text: 'Machines, lines, alerts, risks and reports share one consistent factory dataset.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border border-navy-700/50 bg-navy-800/40 p-4">
                <Icon className="h-5 w-5 text-sky-300" />
                <p className="mt-2 text-sm font-semibold text-white">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-navy-200/70">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-navy-200/50">
          Hackathon demonstration · Synthetic factory dataset · Model performance is illustrative
        </p>
      </div>

      {/* Right entry panel */}
      <div className="flex w-full items-center justify-center bg-slate-100 p-8 lg:w-[440px]">
        <div className="w-full max-w-sm">
          <div className="card p-8">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-navy-50 p-2.5">
                <Factory className="h-6 w-6 text-navy-800" />
              </div>
              <div>
                <p className="font-bold text-navy-900">FactoryGuard Demo Plant</p>
                <p className="text-xs text-slate-500">12 machines · 6 production lines · live data</p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                onClick={enterDemo}
                disabled={entering}
                className="btn-primary w-full py-3 text-base"
              >
                {entering ? 'Starting demo…' : 'Enter demo mode'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => { sessionStorage.setItem('fg-entered', '1'); navigate('/assistant', { replace: true }); }}
                className="btn-secondary w-full"
              >
                <Bot className="h-4 w-4" /> Open AI Assistant first
              </button>
            </div>

            <p className="mt-6 text-xs leading-relaxed text-slate-500">
              Demo mode opens the full application with a pre-loaded synthetic factory. No
              registration needed — ideal for judging. All analyses run a real Random Forest
              classifier; Gemini recommendations require a configured API key and are clearly
              labelled if a fallback is used.
            </p>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            Predict Risks · Prevent Disruptions · Improve Production
          </p>
        </div>
      </div>
    </div>
  );
}
