import type { ColorStop, LevelData, LevelObject, LevelRating, ObstacleType } from '../types/game';

/**
 * Computes Geometry Dash-style quality tier for a level:
 * - mythic: has both Random Event trigger & Move Trigger
 * - legendary: has Move or Random trigger with rich variety (6+ types, dual, or slopes)
 * - epic: has Move/Random trigger, or portals + slopes/5+ object types
 * - siradan: plain difficulty-only level without special trigger/gimmick richness
 */
export function computeLevelRating(level: Pick<LevelData, 'obstacles'>): LevelRating {
  const obs = level.obstacles ?? [];
  let hasRandom = false;
  let hasMove = false;
  let hasDual = false;
  let hasPortal = false;
  let hasSlope = false;
  const uniqueTypes = new Set<string>();

  for (const o of obs) {
    uniqueTypes.add(o.type);
    if (o.type === 'trigger_random') hasRandom = true;
    else if (o.type === 'trigger_move') hasMove = true;
    else if (o.type === 'portal_dual') {
      hasDual = true;
      hasPortal = true;
    } else if (o.type.startsWith('portal_')) hasPortal = true;
    else if (o.type.startsWith('slope_')) hasSlope = true;
  }

  if (hasRandom && hasMove) return 'mythic';
  if ((hasMove || hasRandom) && (uniqueTypes.size >= 6 || hasDual || hasSlope)) return 'legendary';
  if (hasMove || hasRandom || (hasPortal && (hasSlope || uniqueTypes.size >= 5))) return 'epic';
  return 'siradan';
}

export interface ThemePreset {
  id: string;
  name: string;
  preview: string;
  colorStops: ColorStop[];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'neon-cyan',
    name: 'Neon Mavi',
    preview: '#00f0ff',
    colorStops: [
      { at: 0.0, bgTop: '#050b2b', bgBottom: '#111b54', accent: '#00f0ff', ground: '#081036' },
      { at: 0.5, bgTop: '#160836', bgBottom: '#2c115c', accent: '#b94dff', ground: '#150933' },
      { at: 1.0, bgTop: '#2b0622', bgBottom: '#4d0f36', accent: '#ff2a85', ground: '#24081c' },
    ],
  },
  {
    id: 'cyber-purple',
    name: 'Siber Mor',
    preview: '#d946ef',
    colorStops: [
      { at: 0.0, bgTop: '#190633', bgBottom: '#350e5c', accent: '#d946ef', ground: '#16052e' },
      { at: 0.5, bgTop: '#2e072d', bgBottom: '#570d44', accent: '#ff2a85', ground: '#240624' },
      { at: 1.0, bgTop: '#0a113b', bgBottom: '#14246b', accent: '#38bdf8', ground: '#080d2e' },
    ],
  },
  {
    id: 'crimson-blaze',
    name: 'Kızıl Alev',
    preview: '#ff2a55',
    colorStops: [
      { at: 0.0, bgTop: '#2b0512', bgBottom: '#570a22', accent: '#ff2a55', ground: '#21040e' },
      { at: 0.5, bgTop: '#331105', bgBottom: '#612209', accent: '#ff7b00', ground: '#260d04' },
      { at: 1.0, bgTop: '#1f0629', bgBottom: '#3f0c4f', accent: '#e879f9', ground: '#180521' },
    ],
  },
  {
    id: 'emerald-matrix',
    name: 'Zümrüt Matrix',
    preview: '#10ff88',
    colorStops: [
      { at: 0.0, bgTop: '#031f1a', bgBottom: '#074033', accent: '#10ff88', ground: '#031713' },
      { at: 0.5, bgTop: '#051f2b', bgBottom: '#0a3f52', accent: '#00f0ff', ground: '#041621' },
      { at: 1.0, bgTop: '#101d3b', bgBottom: '#1d3363', accent: '#38bdf8', ground: '#0c162e' },
    ],
  },
  {
    id: 'solar-gold',
    name: 'Altın Nabız',
    preview: '#ffe600',
    colorStops: [
      { at: 0.0, bgTop: '#211804', bgBottom: '#423008', accent: '#ffe600', ground: '#1a1203' },
      { at: 0.5, bgTop: '#2e0d12', bgBottom: '#591822', accent: '#ff4f79', ground: '#21090d' },
      { at: 1.0, bgTop: '#160933', bgBottom: '#2b125c', accent: '#a855f7', ground: '#110726' },
    ],
  },
];

const VALID_OBSTACLE_TYPES = new Set<ObstacleType>([
  'block',
  'platform',
  'spike',
  'spike_down',
  'slope_up',
  'slope_down',
  'slope_up_ceil',
  'slope_down_ceil',
  'pad_yellow',
  'pad_pink',
  'pad_red',
  'pad_blue',
  'orb_yellow',
  'orb_pink',
  'orb_red',
  'orb_blue',
  'orb_black',
  'orb_green',
  'portal_ship',
  'portal_cube',
  'portal_ufo',
  'portal_wave',
  'portal_ball',
  'portal_robot',
  'portal_spider',
  'portal_gravity_invert',
  'portal_gravity_normal',
  'portal_mini',
  'portal_normal_size',
  'portal_dual',
  'portal_single',
  'portal_speed_05',
  'portal_speed_1',
  'portal_speed_2',
  'portal_speed_3',
  'portal_speed_4',
  'portal_speed_5',
  'trigger_move',
  'trigger_random',
]);

const VALID_RANDOM_EVENTS = new Set([
  'any',
  'gravity',
  'speed',
  'mode',
  'mini',
  'move_group',
  'pulse',
]);

const VALID_START_MODES = new Set([
  'cube',
  'ship',
  'ufo',
  'wave',
  'ball',
  'robot',
  'spider',
]);

export function createDefaultCustomLevel(): LevelData {
  return {
    id: `custom-${Date.now()}`,
    name: 'Yeni Neon Bölüm',
    subtitle: 'Level Editor ile oluşturuldu',
    difficulty: 'Orta',
    bpm: 124,
    length: 140,
    speedMultiplier: 1.0,
    startMode: 'cube',
    ceilingMode: 'ceiling',
    musicTheme: 'synthwave',
    colorStops: THEME_PRESETS[0].colorStops,
    obstacles: [
      { type: 'spike', x: 16, y: 0 },
      { type: 'block', x: 24, y: 0, w: 3, h: 1 },
      { type: 'pad_yellow', x: 32, y: 0 },
      { type: 'platform', x: 37, y: 3, w: 4, h: 1 },
    ],
    isCustom: true,
  };
}

export interface ValidationResult {
  ok: boolean;
  data?: LevelData;
  error?: string;
}

export function validateLevelJson(rawText: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    return {
      ok: false,
      error: `Geçersiz JSON sözdizimi: ${e instanceof Error ? e.message : 'Parse hatası'}`,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'JSON kök elemanı bir nesne ({ ... }) olmalıdır.' };
  }

  const obj = parsed as Record<string, unknown>;

  if (typeof obj.name !== 'string' || obj.name.trim().length === 0) {
    return { ok: false, error: '"name" alanı boş olmayan bir metin olmalıdır.' };
  }

  const bpm = Number(obj.bpm);
  if (!Number.isFinite(bpm) || bpm < 60 || bpm > 240) {
    return { ok: false, error: '"bpm" değeri 60 ile 240 arasında geçerli bir sayı olmalıdır.' };
  }

  const length = Number(obj.length);
  if (!Number.isFinite(length) || length < 30 || length > 2000) {
    return { ok: false, error: '"length" değeri 30 ile 2000 arasında bir sayı olmalıdır.' };
  }

  if (!Array.isArray(obj.obstacles)) {
    return { ok: false, error: '"obstacles" alanı bir dizi ([...]) olmalıdır.' };
  }

  const cleanObstacles: LevelObject[] = [];
  for (let i = 0; i < obj.obstacles.length; i++) {
    const item = obj.obstacles[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `obstacles[${i}] geçerli bir nesne değil.` };
    }
    if (typeof item.type !== 'string' || !VALID_OBSTACLE_TYPES.has(item.type as ObstacleType)) {
      return {
        ok: false,
        error: `obstacles[${i}].type ("${String(item.type)}") desteklenen bir nesne türü değil.`,
      };
    }
    const x = Number(item.x);
    const y = Number(item.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < -5 || y > 24) {
      return {
        ok: false,
        error: `obstacles[${i}] için geçersiz koordinatlar (x >= 0, -5 <= y <= 24 olmalı).`,
      };
    }
    const clean: LevelObject = {
      type: item.type as ObstacleType,
      x,
      y,
    };
    if (item.w !== undefined) {
      const w = Number(item.w);
      if (Number.isFinite(w) && w > 0 && w <= 50) clean.w = w;
    }
    if (item.h !== undefined) {
      const h = Number(item.h);
      if (Number.isFinite(h) && h > 0 && h <= 10) clean.h = h;
    }
    if (item.groupId !== undefined) {
      const g = Math.round(Number(item.groupId));
      if (Number.isFinite(g) && g >= 1 && g <= 99) clean.groupId = g;
    }
    if (item.moveX !== undefined) {
      const mx = Number(item.moveX);
      if (Number.isFinite(mx) && mx >= -40 && mx <= 40) clean.moveX = mx;
    }
    if (item.moveY !== undefined) {
      const my = Number(item.moveY);
      if (Number.isFinite(my) && my >= -20 && my <= 20) clean.moveY = my;
    }
    if (item.moveDuration !== undefined) {
      const md = Number(item.moveDuration);
      if (Number.isFinite(md) && md >= 0.05 && md <= 10) clean.moveDuration = md;
    }
    if (typeof item.randomEvent === 'string' && VALID_RANDOM_EVENTS.has(item.randomEvent)) {
      clean.randomEvent = item.randomEvent as LevelObject['randomEvent'];
    }
    if (item.randomChance !== undefined) {
      const rc = Math.round(Number(item.randomChance));
      if (Number.isFinite(rc) && rc >= 1 && rc <= 100) clean.randomChance = rc;
    }
    cleanObstacles.push(clean);
  }

  const difficulty =
    obj.difficulty === 'Kolay' ||
    obj.difficulty === 'Orta' ||
    obj.difficulty === 'Zor' ||
    obj.difficulty === 'Extreme'
      ? obj.difficulty
      : 'Orta';

  const startMode =
    typeof obj.startMode === 'string' && VALID_START_MODES.has(obj.startMode)
      ? (obj.startMode as LevelData['startMode'])
      : 'cube';
  const ceilingMode: LevelData['ceilingMode'] =
    obj.ceilingMode === 'no_ceiling' ? 'no_ceiling' : 'ceiling';
  const musicTheme =
    obj.musicTheme === 'synthwave' ||
    obj.musicTheme === 'cyberpunk' ||
    obj.musicTheme === 'hyperspace' ||
    obj.musicTheme === 'every_end' ||
    obj.musicTheme === 'code_red'
      ? obj.musicTheme
      : 'synthwave';

  let colorStops = THEME_PRESETS[0].colorStops;
  if (Array.isArray(obj.colorStops) && obj.colorStops.length > 0) {
    const validStops = obj.colorStops.filter(
      (s): s is ColorStop =>
        Boolean(s) &&
        typeof s === 'object' &&
        typeof (s as ColorStop).at === 'number' &&
        typeof (s as ColorStop).bgTop === 'string' &&
        typeof (s as ColorStop).bgBottom === 'string' &&
        typeof (s as ColorStop).accent === 'string' &&
        typeof (s as ColorStop).ground === 'string'
    );
    if (validStops.length > 0) colorStops = validStops;
  }

  const levelData: LevelData = {
    id:
      typeof obj.id === 'string' && obj.id.trim().length > 0
        ? obj.id.trim()
        : `custom-${Date.now()}`,
    name: obj.name.trim(),
    subtitle:
      typeof obj.subtitle === 'string' && obj.subtitle.trim().length > 0
        ? obj.subtitle.trim()
        : 'İçe aktarılan özel bölüm',
    difficulty,
    bpm: Math.round(bpm),
    length: Math.round(length),
    speedMultiplier:
      typeof obj.speedMultiplier === 'number' && Number.isFinite(obj.speedMultiplier)
        ? obj.speedMultiplier
        : 1.0,
    startMode,
    ceilingMode,
    musicTheme,
    colorStops,
    obstacles: cleanObstacles,
    isCustom: true,
  };

  return { ok: true, data: levelData };
}
