import type { PersistedState } from '@/types/domain';
import { SCHEMA_VERSION } from '@/types/domain';
import { STORAGE_KEY } from '@/config/constants';

export function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) return null;
    if (!Array.isArray(parsed.contracts) || !parsed.settings) return null;
    return parsed as PersistedState;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
