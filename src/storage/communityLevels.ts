import type { CommunityLevel, LevelData, LevelRating } from '../types/game';

const LIKED_KEY = 'neon_dash_liked_community_v1';
const LOCAL_FALLBACK_KEY = 'neon_dash_community_fallback_v1';
const AUTHOR_KEY = 'neon_dash_author_name_v1';
const CREATOR_AUTH_KEY = 'neon_dash_creator_auth_v1';

export interface CreatorAuth {
  username: string;
  creatorKey: string;
}

export function loadCreatorAuth(): CreatorAuth | null {
  try {
    const raw = localStorage.getItem(CREATOR_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CreatorAuth>;
    if (parsed.username && parsed.creatorKey) {
      return { username: parsed.username, creatorKey: parsed.creatorKey };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCreatorAuth(auth: CreatorAuth | null): void {
  try {
    if (!auth) localStorage.removeItem(CREATOR_AUTH_KEY);
    else localStorage.setItem(CREATOR_AUTH_KEY, JSON.stringify(auth));
  } catch {
    // ignore
  }
}

export async function verifyCreatorLogin(
  username: string,
  creatorKey: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify_creator', username, creatorKey }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('offline');
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Yetkisiz giriş.' };
    }
    saveCreatorAuth({ username: username.trim(), creatorKey });
    return { ok: true };
  } catch {
    // Local dev fallback
    if (username.trim().toLowerCase() === 'zekai19' && creatorKey === 'zekai19-admin') {
      saveCreatorAuth({ username: 'zekai19', creatorKey });
      return { ok: true };
    }
    return { ok: false, error: 'Geçersiz yapımcı hesabı veya şifresi.' };
  }
}

export async function rateCommunityLevel(
  id: string,
  rating: LevelRating,
  auth: CreatorAuth
): Promise<{ ok: boolean; item?: CommunityLevel; error?: string }> {
  try {
    const res = await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'rate',
        id,
        rating,
        username: auth.username,
        creatorKey: auth.creatorKey,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('offline');
    const data = (await res.json()) as { ok: boolean; item?: CommunityLevel; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Derecelendirme başarısız.' };
    }
    return { ok: true, item: data.item };
  } catch {
    const all = readLocalFallback();
    const target = all.find((x) => x.id === id);
    if (target) {
      target.rating = rating;
      writeLocalFallback(all);
      return { ok: true, item: target };
    }
    return { ok: false, error: 'Bölüm bulunamadı.' };
  }
}

export function getSavedAuthorName(): string {
  try {
    return localStorage.getItem(AUTHOR_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAuthorName(name: string): void {
  try {
    localStorage.setItem(AUTHOR_KEY, name.trim().slice(0, 24));
  } catch {
    // ignore
  }
}

export function getLikedLevelIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LIKED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function markLikedLocal(id: string): void {
  const set = getLikedLevelIds();
  set.add(id);
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

function readLocalFallback(): CommunityLevel[] {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalFallback(items: CommunityLevel[]): void {
  try {
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export type LengthFilter = 'all' | 'short' | 'medium' | 'long' | 'xl';

export interface FetchCommunityParams {
  q?: string;
  difficulty?: string;
  length?: LengthFilter;
  music?: string;
  rating?: 'all' | LevelRating;
  sort?: 'newest' | 'likes' | 'plays';
}

export async function fetchCommunityLevels(
  params: FetchCommunityParams = {}
): Promise<{ levels: CommunityLevel[]; offline: boolean }> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.difficulty && params.difficulty !== 'all') qs.set('difficulty', params.difficulty);
  if (params.length && params.length !== 'all') qs.set('length', params.length);
  if (params.music && params.music !== 'all') qs.set('music', params.music);
  if (params.rating && params.rating !== 'all') qs.set('rating', params.rating);
  if (params.sort) qs.set('sort', params.sort);

  try {
    const res = await fetch(`/api/levels?${qs.toString()}`, { cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('API unavailable');
    }
    const data = (await res.json()) as { ok: boolean; levels?: CommunityLevel[] };
    if (!data.ok || !Array.isArray(data.levels)) throw new Error('Invalid response');
    const hydrated = data.levels.map((item) => ({
      ...item,
      rating: item.rating ?? 'siradan',
    }));
    return { levels: hydrated, offline: false };
  } catch {
    // Local dev fallback
    let items = readLocalFallback().map((item) => ({
      ...item,
      rating: item.rating ?? 'siradan',
    }));
    const q = (params.q ?? '').trim().toLowerCase();
    if (params.difficulty && params.difficulty !== 'all') {
      items = items.filter((i) => i.level.difficulty === params.difficulty);
    }
    if (params.rating && params.rating !== 'all') {
      items = items.filter((i) => i.rating === params.rating);
    }
    if (params.length && params.length !== 'all') {
      items = items.filter((i) => {
        const len = i.level.length ?? 0;
        if (params.length === 'short') return len < 150;
        if (params.length === 'medium') return len >= 150 && len <= 350;
        if (params.length === 'long') return len > 350 && len <= 700;
        if (params.length === 'xl') return len > 700;
        return true;
      });
    }
    if (params.music && params.music !== 'all') {
      items = items.filter((i) => i.level.musicTheme === params.music);
    }
    if (q) {
      items = items.filter((i) =>
        `${i.level.name} ${i.author} ${i.level.subtitle} ${i.id}`.toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => {
      if (params.sort === 'likes') return b.likes - a.likes;
      if (params.sort === 'plays') return b.plays - a.plays;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return { levels: items, offline: true };
  }
}

export async function publishCommunityLevel(
  author: string,
  level: LevelData
): Promise<{ ok: boolean; item?: CommunityLevel; error?: string; offline?: boolean }> {
  saveAuthorName(author);
  try {
    const res = await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'publish', author, level }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('API unavailable');
    }
    const data = (await res.json()) as { ok: boolean; item?: CommunityLevel; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Yükleme başarısız.' };
    }
    return { ok: true, item: data.item, offline: false };
  } catch {
    // Local fallback when running pure Vite dev without Vercel functions
    const id = `pub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const item: CommunityLevel = {
      id,
      author: author.trim().slice(0, 24) || 'Anonim Oyuncu',
      createdAt: new Date().toISOString(),
      plays: 0,
      likes: 0,
      rating: 'siradan',
      level: { ...level, id, isCustom: true },
    };
    const all = [item, ...readLocalFallback()];
    writeLocalFallback(all);
    return { ok: true, item, offline: true };
  }
}

export async function likeCommunityLevel(id: string): Promise<CommunityLevel | null> {
  markLikedLocal(id);
  try {
    const res = await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'like', id }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok: boolean; item?: CommunityLevel };
    return data.item ?? null;
  } catch {
    const all = readLocalFallback();
    const target = all.find((x) => x.id === id);
    if (target) {
      target.likes += 1;
      writeLocalFallback(all);
      return target;
    }
    return null;
  }
}

export async function recordCommunityPlay(id: string): Promise<void> {
  try {
    await fetch('/api/levels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'play', id }),
    });
  } catch {
    const all = readLocalFallback();
    const target = all.find((x) => x.id === id);
    if (target) {
      target.plays += 1;
      writeLocalFallback(all);
    }
  }
}
