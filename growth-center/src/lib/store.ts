import fs from 'fs';
import path from 'path';
import {
  fetchStoreFromSupabase,
  isSupabaseConfigured,
  persistStoreToSupabase,
} from './supabase';
import type { StoreData } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const TMP_STORE_PATH = '/tmp/campusfest_store.json';

let memoryStore: StoreData | null = null;

function readJsonFile(filePath: string): StoreData {
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as StoreData;
}

export function getPersistenceMode(): 'supabase_postgres' | 'local_file_store' {
  return isSupabaseConfigured() ? 'supabase_postgres' : 'local_file_store';
}

export async function getStoreAsync(): Promise<StoreData> {
  if (isSupabaseConfigured()) {
    try {
      const remote = await fetchStoreFromSupabase();
      if (remote) {
        memoryStore = remote;
        return remote;
      }
      const seed = getStore();
      await persistStoreToSupabase(seed);
      return seed;
    } catch {
      return getStore();
    }
  }
  return getStore();
}

export function getStore(): StoreData {
  if (memoryStore) return memoryStore;

  if (fs.existsSync(STORE_PATH)) {
    memoryStore = readJsonFile(STORE_PATH);
    return memoryStore;
  }
  if (fs.existsSync(TMP_STORE_PATH)) {
    memoryStore = readJsonFile(TMP_STORE_PATH);
    return memoryStore;
  }

  const seed = readJsonFile(SEED_PATH);
  memoryStore = seed;
  return seed;
}

export function saveStore(next: StoreData): StoreData {
  memoryStore = next;
  const serialized = JSON.stringify(next);
  try {
    fs.writeFileSync(STORE_PATH, serialized, 'utf-8');
  } catch {
    try {
      fs.writeFileSync(TMP_STORE_PATH, serialized, 'utf-8');
    } catch {
      // Keep memory store updated
    }
  }
  if (isSupabaseConfigured()) {
    void persistStoreToSupabase(next);
  }
  return next;
}

export async function saveStoreAsync(next: StoreData): Promise<StoreData> {
  saveStore(next);
  if (isSupabaseConfigured()) {
    try {
      await persistStoreToSupabase(next);
    } catch {
      // File fallback already saved
    }
  }
  return next;
}

export function resetStore(): StoreData {
  const seed = readJsonFile(SEED_PATH);
  return saveStore(seed);
}

export async function resetStoreAsync(): Promise<StoreData> {
  const seed = readJsonFile(SEED_PATH);
  return saveStoreAsync(seed);
}
