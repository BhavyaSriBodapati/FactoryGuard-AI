import { predict, CATEGORIES, FEATURE_NAMES, MODEL_FEATURE_IMPORTANCE } from './ml.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function err(message: string, status = 400): Response {
  return json({ error: message }, status);
}

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

// ---------------------------------------------------------------------------
// Gemini REST client (API key never leaves the server)
// ---------------------------------------------------------------------------

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048, responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Gemini API error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response');
  return text;
}

function parseJsonLoose(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        /* fall through */
      }
    }
    throw new Error('Could not parse Gemini response as JSON');
  }
}

const FALLBACK_DISCLAIMER =
  'Demonstration fallback content — generated from the ML prediction locally, not by Gemini.';

function fallbackAdvice(payload: Record<string, unknown>, pred: { category: string; probability: number }): Record<string, unknown> {
  const factors = (payload.contributing_factors as string[]) ?? [];
  const m: Record<string, string> = {
    'Machine Failure Risk':
      'Schedule an immediate maintenance inspection; verify temperature and vibration against reference limits and take the machine down if either is exceeded.',
    'Material Shortage Risk':
      'Confirm inbound material deliveries, release buffer stock and reschedule the shift plan around the constrained material.',
    'Workforce Shortage Risk':
      'Rebalance operators across lines, call in standby labour and reprioritise critical orders to staffed lines.',
    'Quality Defect Risk':
      'Halt the affected output, quarantine suspect units and run a quality audit on tooling and process parameters.',
    'Production Delay Risk':
      'Re-sequenced jobs and expedite bottleneck operations to recover the schedule.',
    'Normal Operations':
      'No disruption predicted. Continue routine monitoring and keep preventive maintenance on schedule.',
  };
  return {
    source: 'fallback',
    disclaimer: FALLBACK_DISCLAIMER,
    explanation: `The Random Forest model predicts ${pred.category} with ${(pred.probability * 100).toFixed(1)}% probability, driven primarily by ${factors.slice(0, 3).join(', ') || 'the supplied operating values'}.`,
    why_flagged: `Predicted category: ${pred.category}. Model probability ${(pred.probability * 100).toFixed(1)}% with the listed contributing factors crossing their risk thresholds.`,
    impact: 'If unaddressed, the predicted disruption is likely to reduce shift output and increase downtime on the affected line.',
    immediate_actions: [m[pred.category] ?? 'Review the flagged factors with the shift supervisor.'],
    maintenance_recommendations: [
      'Verify machine temperature and vibration against reference limits at the next reading.',
      'Complete any overdue preventive maintenance tasks.',
    ],
    resource_recommendations: [
      'Confirm raw material coverage for the next 48 hours.',
      'Review shift roster coverage against the production plan.',
    ],
    prioritised_plan: [
      'Address the highest contributing factor within the next shift.',
      'Re-check readings after corrective action and re-run the analysis.',
    ],
    manager_summary: `Model predicts ${pred.category} at ${(pred.probability * 100).toFixed(0)}% probability. Key factors: ${factors.slice(0, 3).join(', ') || 'see contributing factors'}. ${m[pred.category] ?? ''}`,
  };
}

// ---------------------------------------------------------------------------
// Risk priority scoring (transparent formula shared with the Python backend)
// ---------------------------------------------------------------------------

function priorityFromScore(score: number): string {
  if (score >= 8) return 'Critical';
  if (score >= 6) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}

function categoryImpact(cat: string): number {
  const map: Record<string, number> = {
    'Machine Failure Risk': 9,
    'Material Shortage Risk': 8,
    'Workforce Shortage Risk': 6,
    'Quality Defect Risk': 7,
    'Production Delay Risk': 6,
    'Normal Operations': 2,
  };
  return map[cat] ?? 5;
}

function urgencyFrom(payload: Record<string, unknown>): number {
  const delay = num(payload.production_delay);
  const overdue = num(payload.maintenance_overdue);
  const mat = num(payload.material_availability, 100);
  let u = 3;
  if (delay > 4) u += 2;
  else if (delay > 0) u += 1;
  if (overdue > 0.5) u += 2;
  if (mat < 40) u += 2;
  else if (mat < 60) u += 1;
  return clamp(u, 1, 10);
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: CORS_HEADERS });

  const url = new URL(req.url);
  const path = url.pathname
    .replace(/^\/functions\/v1\//, '/')
    .replace(/^\/api(?=\/|$)/, '')
    .replace(/\/+$/, '') || '/';
  const method = req.method;

  try {
    // ---------------- Health ----------------
    if (path === '/health' && method === 'GET') {
      const hasKey = !!Deno.env.get('GEMINI_API_KEY');
      return json({
        status: 'ok',
        service: 'factoryguard-api',
        ml_model: { name: 'RandomForestClassifier (tree-ensemble inference)', features: 11, classes: CATEGORIES.length },
        gemini_configured: hasKey,
        time: new Date().toISOString(),
      });
    }

    // ---------------- Predict ----------------
    if (path === '/predict' && method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') return err('Invalid JSON body');

      const required: [string, string][] = [
        ['machine_temperature', 'Machine temperature'],
        ['vibration_level', 'Vibration level'],
        ['operating_hours', 'Operating hours'],
        ['production_target', 'Production target'],
        ['actual_production', 'Actual production'],
        ['material_availability', 'Raw material availability'],
        ['available_workers', 'Available workers'],
        ['required_workers', 'Required workers'],
        ['products_inspected', 'Products inspected'],
        ['defective_products', 'Defective products'],
      ];
      for (const [k, label] of required) {
        const v = num((body as Record<string, unknown>)[k], NaN);
        if (!Number.isFinite(v)) return err(`${label} is required and must be a number`);
        if (v < 0) return err(`${label} cannot be negative`);
      }
      const target = num(body.production_target);
      if (target <= 0) return err('Production target must be greater than zero');

      const maintenanceStatus = String(body.maintenance_status ?? 'OK');
      const shiftAvailability = String(body.shift_availability ?? 'Full');
      const materialStatus = String(body.material_delivery_status ?? 'On Time');

      const f = {
        temperature: num(body.machine_temperature),
        vibration: num(body.vibration_level),
        operatingHours: num(body.operating_hours),
        maintenanceOverdue: maintenanceStatus === 'Overdue' ? 1 : maintenanceStatus === 'Due Soon' ? 0.5 : 0,
        productionTarget: target,
        actualProduction: num(body.actual_production),
        materialAvailability: clamp(num(body.material_availability, 100), 0, 100),
        workerAvailability: clamp((num(body.available_workers) / Math.max(1, num(body.required_workers, 1))) * 100, 0, 100),
        defectRate: (num(body.defective_products) / Math.max(1, num(body.products_inspected, 1))) * 100,
        productionDelay: num(body.production_delay),
        achievementRatio: num(body.actual_production) / target,
      };

      const pred = predict(f);
      const probability = pred.probabilities[pred.category] ?? 0;

      const riskLevel = pred.category === 'Normal Operations' || probability < 0.45
        ? 'LOW'
        : probability < 0.7 ? 'MEDIUM' : 'HIGH';

      const impact = categoryImpact(pred.category);
      const urgency = urgencyFrom(body as Record<string, unknown>);
      const priorityScore = Math.round((probability * 10 * 0.45 + impact * 0.35 + urgency * 0.2) * 10) / 10;
      const priority = pred.category === 'Normal Operations' ? 'Low' : priorityFromScore(priorityScore);

      const contributing = pred.featureImportance
        .filter(() => pred.category !== 'Normal Operations')
        .map((fi) => `${fi.feature} (${(fi.importance * 100).toFixed(0)}% influence)`);

      const result = {
        prediction: pred.category,
        probabilities: pred.probabilities,
        probability,
        risk_level: riskLevel,
        priority,
        priority_score: priorityScore,
        impact_score: impact,
        urgency_score: urgency,
        contributing_factors: contributing,
        feature_importance: pred.featureImportance,
        model_info: {
          type: 'Random Forest Classifier',
          features: FEATURE_NAMES.length,
          classes: CATEGORIES,
          feature_importance: MODEL_FEATURE_IMPORTANCE,
        },
      };

      // Persist as risk + alert when medium/high.
      if (riskLevel !== 'LOW') {
        const now = new Date().toISOString();
        const riskId = `R-${Date.now()}`;
        const recAction = contributing[0]
          ? `Address ${contributing[0].replace(/\s*\(.*\)$/, '').toLowerCase()} and re-run the analysis`
          : 'Review flagged factors with the shift supervisor';
        await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/risks`, {
          method: 'POST',
          headers: {
            apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
            Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            id: riskId,
            machine: String(body.machine_id ?? 'Manual entry'),
            production_line: String(body.production_line_id ?? null),
            category: pred.category,
            probability,
            impact,
            urgency,
            priority_score: priorityScore,
            priority,
            reason: `ML analysis flagged ${pred.category.toLowerCase()} (probability ${(probability * 100).toFixed(0)}%)`,
            recommended_action: recAction,
            status: 'New',
            created_at: now,
          }),
        }).catch(() => undefined);

        await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/alerts`, {
          method: 'POST',
          headers: {
            apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
            Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            id: `A-${Date.now()}`,
            created_at: now,
            source: String(body.machine_id ?? 'Manual analysis'),
            issue: `${pred.category} detected — ${(probability * 100).toFixed(0)}% probability`,
            risk_level: riskLevel,
            recommended_action: recAction,
            status: 'new',
          }),
        }).catch(() => undefined);
      }

      return json(result);
    }

    // ---------------- AI recommendations ----------------
    if (path === '/ai/recommendations' && method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body) return err('Invalid JSON body');
      const p = body as Record<string, unknown>;
      const pred = {
        category: String(p.prediction ?? 'Normal Operations'),
        probability: num(p.probability),
      };
      const apiKey = Deno.env.get('GEMINI_API_KEY');
      if (!apiKey) {
        return json({ ...fallbackAdvice(p, pred), gemini_available: false });
      }

      const prompt = `You are an expert manufacturing operations advisor for an early-warning system.
A machine-learning model analysed factory operating data and produced this result.
Explain and act on THE MODEL'S RESULT only. Never invent sensor readings. Never state that an
unverified failure has already happened — speak in terms of risk and probability.

Factory operating data:
- Machine temperature (°C): ${p.machine_temperature}
- Vibration level (mm/s): ${p.vibration_level}
- Operating hours: ${p.operating_hours}
- Maintenance status: ${p.maintenance_status}
- Production target (units): ${p.production_target}
- Actual production (units): ${p.actual_production}
- Production delay (hours): ${p.production_delay}
- Raw material availability (%): ${p.material_availability}
- Material delivery status: ${p.material_delivery_status}
- Available workers: ${p.available_workers} of ${p.required_workers} required (shift availability: ${p.shift_availability})
- Products inspected: ${p.products_inspected}; defective: ${p.defective_products} (defect rate ${(((num(p.defective_products) / Math.max(1, num(p.products_inspected, 1)))) * 100).toFixed(2)}%)

ML prediction:
- Predicted category: ${pred.category}
- Probability: ${(pred.probability * 100).toFixed(1)}%
- Risk level: ${p.risk_level}
- Contributing factors: ${(p.contributing_factors as string[] | undefined)?.join('; ')}

Return STRICT JSON with exactly these keys:
explanation (string), why_flagged (string), impact (string),
immediate_actions (string[]), maintenance_recommendations (string[]),
resource_recommendations (string[]), prioritised_plan (string[] ordered steps),
manager_summary (string, under 60 words).`;

      try {
        const text = await callGemini(prompt, apiKey);
        const parsed = parseJsonLoose(text);
        return json({ ...parsed, source: 'gemini', gemini_available: true });
      } catch (e) {
        return json({
          ...fallbackAdvice(p, pred),
          gemini_available: false,
          gemini_error: e instanceof Error ? e.message : 'Gemini request failed',
        });
      }
    }

    // ---------------- Assistant ----------------
    if (path === '/assistant' && method === 'POST') {
      const body = await req.json().catch(() => null);
      const question = String((body as Record<string, unknown> | null)?.message ?? '').trim();
      if (!question) return err('Message is required');

      // Pull real factory data so the assistant answers from actual state.
      const S = Deno.env.get('SUPABASE_URL')!;
      const SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const h = { apikey: SR, Authorization: `Bearer ${SR}` };
      const [machinesRes, linesRes, risksRes] = await Promise.all([
        fetch(`${S}/rest/v1/machines?select=*`, { headers: h }),
        fetch(`${S}/rest/v1/production_lines?select=*`, { headers: h }),
        fetch(`${S}/rest/v1/risks?select=*&order=priority_score.desc&limit=8`, { headers: h }),
      ]);
      const machines = machinesRes.ok ? await machinesRes.json() : [];
      const lines = linesRes.ok ? await linesRes.json() : [];
      const risks = risksRes.ok ? await risksRes.json() : [];

      const factoryContext = `Current factory state (use ONLY this data; do not invent readings):
Machines: ${JSON.stringify(machines.map((m: Record<string, unknown>) => ({ id: m.id, name: m.name, temp: m.temperature, vibration: m.vibration, health: m.health_status, status: m.status, maintenance: m.maintenance_status, hours: m.operating_hours })))}
Production lines: ${JSON.stringify(lines.map((l: Record<string, unknown>) => ({ id: l.id, name: l.name, target: l.target, actual: l.actual, material: l.material_availability, workers: l.worker_availability, status: l.status })))}
Top risks: ${JSON.stringify(risks.map((r: Record<string, unknown>) => ({ machine: r.machine, category: r.category, probability: r.probability, priority: r.priority, action: r.recommended_action })))}`;

      const apiKey = Deno.env.get('GEMINI_API_KEY');
      if (!apiKey) {
        return json({
          reply: 'Gemini is not configured, so I cannot generate an AI answer. Configure the GEMINI_API_KEY secret to enable the assistant. Factory data is still available on the dashboard, machine health and risk pages.',
          source: 'fallback',
        });
      }
      try {
        const text = await callGemini(
          `You are the FactoryGuard AI Assistant for a manufacturing plant. Answer the manager's question
using ONLY the factory data provided. Never invent machine readings or conditions. If the data does
not contain the answer, say so. Be concise and practical.

${factoryContext}

Manager question: ${question}

Return STRICT JSON: {"reply": string}`,
          apiKey,
        );
        const parsed = parseJsonLoose(text);
        return json({ reply: String(parsed.reply ?? ''), source: 'gemini' });
      } catch (e) {
        return json(
          { error: e instanceof Error ? e.message : 'Assistant request failed' },
          502,
        );
      }
    }

    return err(`Not found: ${method} ${path}`, 404);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected server error' }, 500);
  }
});
