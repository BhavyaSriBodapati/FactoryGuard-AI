import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Set VITE_API_BASE_URL to your local FastAPI URL (e.g. http://localhost:8000/api)
// to run the app against the Python backend instead of the hosted edge API.
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '');
export const API_URL = API_BASE
  ? `${API_BASE}`
  : `${supabaseUrl}/functions/v1/api`;

async function anonHeaders(): Promise<Record<string, string>> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${supabaseAnonKey}`,
  };
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const headers = await anonHeaders();
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof (body as { error: unknown }).error === 'string'
        ? (body as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return body as T;
}

export const api = {
  health: () =>
    request<{
      status: string;
      gemini_configured: boolean;
      ml_model: { name: string; features: number; classes: number };
    }>('/health', { method: 'GET' }),
  predict: (payload: unknown) =>
    request<import('./types').PredictionResult>('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiRecommendations: (payload: unknown) =>
    request<import('./types').AiAdvice>('/ai/recommendations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  assistant: (message: string) =>
    request<{ reply: string; source?: string }>('/assistant', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};

