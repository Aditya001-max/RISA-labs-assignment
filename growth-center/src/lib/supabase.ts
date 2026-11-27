import type { StoreData } from './types';

function getSupabaseConfig() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !key) return null;

  const url = rawUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  const headers: Record<string, string> = { apikey: key };
  // Legacy JWT keys (eyJ...) require Bearer token; sb_secret_/sb_publishable_ keys authenticate via apikey header
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return { url, headers };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export async function fetchStoreFromSupabase(): Promise<StoreData | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const res = await fetch(
    `${cfg.url}/rest/v1/growth_store_state?id=eq.primary&select=state_json`,
    {
      headers: cfg.headers,
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ state_json: StoreData }>;
  return rows?.[0]?.state_json ?? null;
}

export async function persistStoreToSupabase(store: StoreData): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  const res = await fetch(`${cfg.url}/rest/v1/growth_store_state`, {
    method: 'POST',
    headers: {
      ...cfg.headers,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      id: 'primary',
      state_json: store,
      updated_at: new Date().toISOString(),
    }),
  });
  return res.ok;
}
