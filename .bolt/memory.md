# Project memory

## Product intent & audience

- **FactoryGuard AI** — manufacturing production-disruption early-warning platform combining real ML predictions with real Gemini AI explanations.
- Audience: factory managers; hackathon/demo oriented with clear "synthetic data, not validated industrial performance" disclosure.
- Core flows: ML-based risk prediction → Gemini explanation/action plan → risk prioritisation → recommendations → alerts → reports.
- Multi-stage build; frontend stages complete, Python backend folder, README/setup docs still pending.

## Brand personality & voice

- Trustworthy, transparent, operational: every AI output explains *why*, and fallbacks are honestly labelled (never presented as Gemini output).
- Risk communication uses clear levels (low/medium/high) with urgency and priority reasoning shown, not hidden.

## Visual design & UX direction

- React + Tailwind + Recharts; lucide-react icons; `@/` path alias.
- Demo entry screen → sidebar layout with sections: Dashboard, Production Monitoring, Machine Health, AI Early Warning, Risk Prioritisation, AI Recommendations, AI Assistant, Reports & Analytics, Alerts, Settings.
- Dashboard: 6 KPI cards, 5 charts, active alert counts, priority risks, preventive actions.
- Prediction page: input form → prediction, probability chart, contributing factors, AI explanation/action plan; loading states and error handling throughout.
- Tables support search, sort, filters (risk level, category, production line, date range) and status updates; detail drawer for production records.
- Machine Health: per-machine condition cards with temperature/vibration/output charts and maintenance history.
- Responsive desktop + mobile; exports as CSV + PDF on reports.

## Decisions, constraints & rationale

- **Architecture**: single shared database (Supabase) seeded with synthetic dataset — 12 machines, 6 production lines, 30-day production history, inspections, maintenance, alerts, risks; all pages read from it. Demo data reset option in Settings.
- **Dual backend strategy**: preview environment runs Vite frontend + Supabase Edge Functions (same API shape as FastAPI); full FastAPI + scikit-learn + SQLite implementation in `backend/` for local runs, swappable via config.
- **ML**: random-forest-style tree ensemble over 11 features (machine, production, material, workforce, quality, delay signals); softmax sharpening + explicit risk gates so strong failure profiles dominate and inputs genuinely change predictions — no random/hardcoded outputs. Model saved and loaded by backend; evaluation metrics shown in a separate section with synthetic-data disclaimer.
- **Gemini**: called server-side only; key in backend env var, never displayed. Receives full factory context + ML result; structured JSON output, validated; must explain ML results, not invent readings. Missing key → clearly labelled fallback.
- **Risk module**: transparent priority formula (probability × impact × urgency) with visible reasoning; statuses New/Under Review/Action Taken/Resolved. Alerts auto-created for medium/high risks; acknowledge/resolve supported.
- Edge functions strip the `/api` prefix internally (`/api/health` → `/health` route).
- Verified: typecheck clean, production build passes, 5 prediction scenarios produce correct category/probability/level.

## Open questions & assumptions

- No Gemini API key configured yet — user must supply one; AI features currently show labelled fallbacks.
- Remaining work: `backend/` FastAPI + scikit-learn folder, README/setup instructions (deps, key config, run/train/test steps).
- Preview env lacks scikit-learn; local Python backend assumes user can install requirements.
- Remaining stages: wire ML model from backend, verify end-to-end workflow, fix any integration errors.