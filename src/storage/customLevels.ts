import type { LevelData } from '../types/game';

const CUSTOM_LEVELS_KEY = 'neondash_custom_levels_v1';

export function loadCustomLevels(): LevelData[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((lvl: LevelData) => ({ ...lvl, isCustom: true }));
  } catch {
    return [];
  }
}

export function saveCustomLevel(level: LevelData): LevelData[] {
  const existing = loadCustomLevels();
  const normalized: LevelData = { ...level, isCustom: true };
  const idx = existing.findIndex((l) => l.id === normalized.id);
  if (idx >= 0) {
    existing[idx] = normalized;
  } else {
    existing.unshift(normalized);
  }
  try {
    localStorage.setItem(CUSTOM_LEVELS_KEY, JSON.stringify(existing));
  } catch {
    // ignore quota errors
  }
  return existing;
}

export function deleteCustomLevel(levelId: string): LevelData[] {
  const next = loadCustomLevels().filter((l) => l.id !== levelId);
  try {
    localStorage.setItem(CUSTOM_LEVELS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
