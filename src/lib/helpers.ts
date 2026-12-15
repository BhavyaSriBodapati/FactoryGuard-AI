import type { Risk, Machine } from './types';

export const riskLevelColor = (level: string): string => {
  switch (level.toUpperCase()) {
    case 'HIGH': case 'CRITICAL': return 'text-rose-700 bg-rose-50 border-rose-200';
    case 'MEDIUM': case 'HIGH MEDIUM': return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'LOW': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    default: return 'text-slate-700 bg-slate-100 border-slate-200';
  }
};

export const healthColor = (health: string): string => {
  switch (health) {
    case 'normal': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'warning': return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'critical': return 'text-rose-700 bg-rose-50 border-rose-200';
    default: return 'text-slate-700 bg-slate-100 border-slate-200';
  }
};

export const healthDot = (health: string): string => {
  switch (health) {
    case 'normal': return 'bg-emerald-500';
    case 'warning': return 'bg-amber-500';
    case 'critical': return 'bg-rose-500';
    default: return 'bg-slate-400';
  }
};

export const lineStatusColor = (status: string): string => {
  switch (status) {
    case 'normal': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'warning': return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'delayed': return 'text-orange-700 bg-orange-50 border-orange-200';
    case 'down': return 'text-rose-700 bg-rose-50 border-rose-200';
    default: return 'text-slate-700 bg-slate-100 border-slate-200';
  }
};

export const priorityColor = (priority: string): string => {
  switch (priority) {
    case 'Critical': return 'text-rose-700 bg-rose-50 border-rose-200';
    case 'High': return 'text-orange-700 bg-orange-50 border-orange-200';
    case 'Medium': return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'Low': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    default: return 'text-slate-700 bg-slate-100 border-slate-200';
  }
};

export const CATEGORY_COLORS: Record<string, string> = {
  'Machine Failure Risk': '#e11d48',
  'Material Shortage Risk': '#d97706',
  'Workforce Shortage Risk': '#0e7490',
  'Quality Defect Risk': '#7c3aed',
  'Production Delay Risk': '#2563eb',
  'Normal Operations': '#059669',
};

export function machineHealthScore(m: Machine): number {
  const tempRatio = m.temperature / (m.temp_limit || 80);
  const vibRatio = m.vibration / (m.vibration_limit || 5);
  let score = 100;
  score -= Math.max(0, tempRatio - 0.75) * 160;
  score -= Math.max(0, vibRatio - 0.7) * 150;
  if (m.maintenance_status === 'Overdue') score -= 18;
  else if (m.maintenance_status === 'Due Soon') score -= 8;
  if (m.status === 'down') score = Math.min(score, 20);
  return Math.round(Math.min(100, Math.max(0, score)));
}

export function riskPriorityLabel(r: Risk): string {
  return r.priority;
}

export function formatPct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

export function formatDate(d: string | null): string {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(d: string | null): string {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]): void {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadPdf(filename: string, title: string, sections: { heading: string; lines: string[] }[]): void {
  const win = window.open('', '_blank');
  if (!win) return;
  const html = `<!DOCTYPE html><html><head><title>${title}</title><style>
    body{font-family:system-ui,sans-serif;margin:40px;color:#0f172a}
    h1{color:#0c2d5d;font-size:22px} h2{color:#0c2d5d;font-size:15px;margin-top:24px}
    li{margin:4px 0;font-size:13px} .meta{color:#64748b;font-size:12px}
  </style></head><body>
  <h1>${title}</h1>
  <p class="meta">FactoryGuard AI — generated ${new Date().toLocaleString('en-GB')}</p>
  ${sections.map((s) => `<h2>${s.heading}</h2><ul>${s.lines.map((l) => `<li>${l}</li>`).join('')}</ul>`).join('')}
  </body></html>`;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}
