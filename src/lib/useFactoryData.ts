import { useEffect, useState, useCallback } from 'react';
import { supabase } from './api';
import type {
  Machine,
  ProductionLine,
  Alert,
  Risk,
  Recommendation,
  DailyProduction,
  Inspection,
  MaintenanceRecord,
  AppSettings,
} from './types';

export function useFactoryData() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [lines, setLines] = useState<ProductionLine[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [daily, setDaily] = useState<DailyProduction[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [m, l, a, r, rec, d, ins, maint, s] = await Promise.all([
      supabase.from('machines').select('*').order('id'),
      supabase.from('production_lines').select('*').order('id'),
      supabase.from('alerts').select('*').order('created_at', { ascending: false }),
      supabase.from('risks').select('*').order('priority_score', { ascending: false }),
      supabase.from('recommendations').select('*').order('created_at', { ascending: false }),
      supabase.from('production_daily').select('*').order('date'),
      supabase.from('inspections').select('*').order('date', { ascending: false }),
      supabase.from('maintenance_records').select('*').order('date', { ascending: false }),
      supabase.from('app_settings').select('*').maybeSingle(),
    ]);
    const firstError = [m, l, a, r, rec, d, ins, maint, s].find((x) => x.error)?.error;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }
    setMachines((m.data ?? []) as Machine[]);
    setLines((l.data ?? []) as ProductionLine[]);
    setAlerts((a.data ?? []) as Alert[]);
    setRisks((r.data ?? []) as Risk[]);
    setRecommendations((rec.data ?? []) as Recommendation[]);
    setDaily((d.data ?? []) as DailyProduction[]);
    setInspections((ins.data ?? []) as Inspection[]);
    setMaintenance((maint.data ?? []) as MaintenanceRecord[]);
    setSettings((s.data as AppSettings) ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateAlertStatus = useCallback(async (id: string, status: string) => {
    setAlerts((prev) => prev.map((al) => (al.id === id ? { ...al, status } : al)));
    const { error: e } = await supabase.from('alerts').update({ status }).eq('id', id);
    if (e) setError(e.message);
  }, []);

  const updateRiskStatus = useCallback(async (id: string, status: string) => {
    setRisks((prev) => prev.map((rk) => (rk.id === id ? { ...rk, status } : rk)));
    const { error: e } = await supabase.from('risks').update({ status }).eq('id', id);
    if (e) setError(e.message);
  }, []);

  const updateRecommendationStatus = useCallback(async (id: string, status: string) => {
    setRecommendations((prev) => prev.map((rc) => (rc.id === id ? { ...rc, status } : rc)));
    const { error: e } = await supabase.from('recommendations').update({ status }).eq('id', id);
    if (e) setError(e.message);
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const { error: e, data } = await supabase
      .from('app_settings')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select()
      .maybeSingle();
    if (e) {
      setError(e.message);
      return;
    }
    if (data) setSettings(data as AppSettings);
  }, []);

  const resetDemoData = useCallback(async () => {
    // Re-runs the seed logic client-side by calling the DB through RPC-free
    // approach: delete + re-insert is heavy; instead reload from seed endpoint.
    // Simplest honest reset: delete user-created analysis rows and restore
    // statuses of seeded rows.
    await supabase.from('alerts').delete().like('id', 'A-17%');
    await supabase.from('risks').delete().like('id', 'R-17%');
    await supabase.from('recommendations').delete().like('id', 'REC-17%');
    await supabase.from('alerts').update({ status: 'new' }).in('id', ['A-1001', 'A-1002', 'A-1003']);
    await supabase.from('alerts').update({ status: 'acknowledged' }).in('id', ['A-1004', 'A-1005']);
    await supabase.from('alerts').update({ status: 'resolved' }).in('id', ['A-1006', 'A-1007']);
    await supabase.from('risks').update({ status: 'New' }).in('id', ['R-2003', 'R-2004', 'R-2005']);
    await supabase.from('risks').update({ status: 'Under Review' }).in('id', ['R-2001', 'R-2006']);
    await supabase.from('risks').update({ status: 'Action Taken' }).eq('id', 'R-2002');
    await supabase.from('recommendations').update({ status: 'pending' }).in('id', ['REC-001', 'REC-003', 'REC-004']);
    await supabase.from('recommendations').update({ status: 'in_progress' }).in('id', ['REC-002', 'REC-005']);
    await load();
  }, [load]);

  return {
    machines, lines, alerts, risks, recommendations, daily, inspections, maintenance, settings,
    loading, error, reload: load,
    updateAlertStatus, updateRiskStatus, updateRecommendationStatus, updateSettings, resetDemoData,
  };
}

export type FactoryData = ReturnType<typeof useFactoryData>;
