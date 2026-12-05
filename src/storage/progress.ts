import type { LevelProgress, PlayerCustomization } from '../types/game';

const CUSTOM_KEY = 'neondash_custom_v1';
const PROGRESS_KEY = 'neondash_progress_v1';

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  primaryColor: '#00f0ff',
  secondaryColor: '#ff2a85',
  pattern: 'classic',
};

export function loadCustomization(): PlayerCustomization {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return DEFAULT_CUSTOMIZATION;
    const parsed = JSON.parse(raw) as Partial<PlayerCustomization>;
    return {
      primaryColor: parsed.primaryColor || DEFAULT_CUSTOMIZATION.primaryColor,
      secondaryColor: parsed.secondaryColor || DEFAULT_CUSTOMIZATION.secondaryColor,
      pattern: parsed.pattern || DEFAULT_CUSTOMIZATION.pattern,
    };
  } catch {
    return DEFAULT_CUSTOMIZATION;
  }
}

export function saveCustomization(custom: PlayerCustomization): void {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom));
  } catch {
    // ignore storage errors
  }
}

export function loadAllProgress(): Record<string, LevelProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LevelProgress>;
  } catch {
    return {};
  }
}

export function getLevelProgress(levelId: string): LevelProgress {
  const all = loadAllProgress();
  return (
    all[levelId] || {
      bestPercent: 0,
      practiceBestPercent: 0,
      attempts: 0,
      completed: false,
    }
  );
}

export function updateLevelProgress(
  levelId: string,
  percent: number,
  practiceMode: boolean,
  incrementAttempt = false
): LevelProgress {
  const all = loadAllProgress();
  const cur = all[levelId] || {
    bestPercent: 0,
    practiceBestPercent: 0,
    attempts: 0,
    completed: false,
  };

  if (practiceMode) {
    cur.practiceBestPercent = Math.max(cur.practiceBestPercent, percent);
  } else {
    cur.bestPercent = Math.max(cur.bestPercent, percent);
    if (percent >= 100) cur.completed = true;
  }

  if (incrementAttempt) {
    cur.attempts += 1;
  }

  all[levelId] = cur;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return cur;
}
