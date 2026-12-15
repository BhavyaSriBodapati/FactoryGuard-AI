export interface Machine {
  id: string;
  name: string;
  type: string;
  production_line_id: string | null;
  temperature: number;
  vibration: number;
  operating_hours: number;
  maintenance_status: string;
  last_maintenance: string | null;
  status: string;
  health_status: string;
  health_score: number;
  temp_limit: number;
  vibration_limit: number;
}

export interface ProductionLine {
  id: string;
  name: string;
  machine_id: string | null;
  target: number;
  actual: number;
  material_availability: number;
  worker_availability: number;
  status: string;
}

export interface Alert {
  id: string;
  created_at: string;
  source: string;
  issue: string;
  risk_level: string;
  recommended_action: string;
  status: string;
}

export interface Risk {
  id: string;
  machine: string;
  production_line: string | null;
  category: string;
  probability: number;
  impact: number;
  urgency: number;
  priority_score: number;
  priority: string;
  reason: string;
  recommended_action: string;
  status: string;
  created_at: string;
}

export interface Recommendation {
  id: string;
  category: string;
  problem: string;
  explanation: string;
  action: string;
  priority: string;
  team: string;
  benefit: string;
  status: string;
  source: string;
  created_at: string;
}

export interface DailyProduction {
  date: string;
  shift: string;
  target: number;
  actual: number;
  efficiency: number;
  downtime_hours: number;
}

export interface Inspection {
  id: number;
  production_line_id: string;
  inspected: number;
  defective: number;
  date: string;
}

export interface MaintenanceRecord {
  id: number;
  machine_id: string;
  date: string;
  type: string;
  notes: string | null;
  downtime_hours: number;
}

export interface AppSettings {
  id: number;
  factory_name: string;
  factory_location: string;
  temp_limit: number;
  vibration_limit: number;
  daily_target: number;
  shift_target: number;
}

export interface PredictionInput {
  machine_id?: string;
  production_line_id?: string;
  machine_temperature: number;
  vibration_level: number;
  operating_hours: number;
  maintenance_status: string;
  production_target: number;
  actual_production: number;
  production_delay: number;
  material_availability: number;
  material_delivery_status: string;
  available_workers: number;
  required_workers: number;
  shift_availability: string;
  products_inspected: number;
  defective_products: number;
}

export interface PredictionResult {
  prediction: string;
  probability: number;
  probabilities: Record<string, number>;
  risk_level: string;
  priority: string;
  priority_score: number;
  impact_score: number;
  urgency_score: number;
  contributing_factors: string[];
  feature_importance: { feature: string; importance: number }[];
  model_info: {
    type: string;
    features: number;
    classes: string[];
    feature_importance: { feature: string; importance: number }[];
  };
}

export interface AiAdvice {
  source: 'gemini' | 'fallback';
  disclaimer?: string;
  explanation: string;
  why_flagged: string;
  impact: string;
  immediate_actions: string[];
  maintenance_recommendations: string[];
  resource_recommendations: string[];
  prioritised_plan: string[];
  manager_summary: string;
  gemini_available?: boolean;
  gemini_error?: string;
}
