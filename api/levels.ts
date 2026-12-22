import { list, put } from '@vercel/blob';

const PREFIX = 'community-levels/';
const CREATOR_USERNAME = 'zekai19';
const VALID_RATINGS = new Set<LevelRating>(['siradan', 'epic', 'legendary', 'mythic']);

function isCreatorAuthorized(username: unknown, creatorKey: unknown): boolean {
  const expectedKey = process.env.CREATOR_ADMIN_KEY || 'zekai19-admin';
  return (
    typeof username === 'string' &&
    username.trim().toLowerCase() === CREATOR_USERNAME &&
    typeof creatorKey === 'string' &&
    creatorKey === expectedKey
  );
}

type LevelRating = 'siradan' | 'epic' | 'legendary' | 'mythic';

interface StoredCommunityLevel {
  id: string;
  author: string;
  createdAt: string;
  plays: number;
  likes: number;
  rating?: LevelRating;
  level: {
    id: string;
    name: string;
    subtitle: string;
    difficulty: 'Kolay' | 'Orta' | 'Zor' | 'Extreme';
    bpm: number;
    length: number;
    speedMultiplier?: number;
    startMode?: string;
    musicTheme: string;
    colorStops: unknown[];
    obstacles: { type?: string }[];
    isCustom?: boolean;
  };
}

function computeRating(obstacles: { type?: string }[] = []): LevelRating {
  let hasRandom = false;
  let hasMove = false;
  let hasDual = false;
  let hasPortal = false;
  let hasSlope = false;
  const uniqueTypes = new Set<string>();

  for (const o of obstacles) {
    const t = typeof o?.type === 'string' ? o.type : '';
    if (!t) continue;
    uniqueTypes.add(t);
    if (t === 'trigger_random') hasRandom = true;
    else if (t === 'trigger_move') hasMove = true;
    else if (t === 'portal_dual') {
      hasDual = true;
      hasPortal = true;
    } else if (t.startsWith('portal_')) hasPortal = true;
    else if (t.startsWith('slope_')) hasSlope = true;
  }

  if (hasRandom && hasMove) return 'mythic';
  if ((hasMove || hasRandom) && (uniqueTypes.size >= 6 || hasDual || hasSlope)) return 'legendary';
  if (hasMove || hasRandom || (hasPortal && (hasSlope || uniqueTypes.size >= 5))) return 'epic';
  return 'siradan';
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function fetchAllLevels(): Promise<StoredCommunityLevel[]> {
  const { blobs } = await list({ prefix: PREFIX, limit: 200 });
  const results = await Promise.all(
    blobs.map(async (b) => {
      try {
        const res = await fetch(b.url, { cache: 'no-store' });
        if (!res.ok) return null;
        return (await res.json()) as StoredCommunityLevel;
      } catch {
        return null;
      }
    })
  );
  return results.filter((x): x is StoredCommunityLevel => Boolean(x && x.id && x.level));
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const difficulty = url.searchParams.get('difficulty') ?? 'all';
    const lengthFilter = url.searchParams.get('length') ?? 'all';
    const musicFilter = url.searchParams.get('music') ?? 'all';
    const ratingFilter = url.searchParams.get('rating') ?? 'all';
    const sort = url.searchParams.get('sort') ?? 'newest';

    let items = (await fetchAllLevels()).map((item) => ({
      ...item,
      rating: item.rating ?? 'siradan',
    }));

    if (difficulty && difficulty !== 'all') {
      items = items.filter((item) => item.level.difficulty === difficulty);
    }

    if (ratingFilter && ratingFilter !== 'all') {
      items = items.filter((item) => item.rating === ratingFilter);
    }

    if (lengthFilter && lengthFilter !== 'all') {
      items = items.filter((item) => {
        const len = item.level.length ?? 0;
        if (lengthFilter === 'short') return len < 150;
        if (lengthFilter === 'medium') return len >= 150 && len <= 350;
        if (lengthFilter === 'long') return len > 350 && len <= 700;
        if (lengthFilter === 'xl') return len > 700;
        return true;
      });
    }

    if (musicFilter && musicFilter !== 'all') {
      items = items.filter((item) => item.level.musicTheme === musicFilter);
    }

    if (q) {
      items = items.filter((item) => {
        const hay = `${item.level.name} ${item.author} ${item.level.subtitle ?? ''} ${item.id}`.toLowerCase();
        return hay.includes(q);
      });
    }

    items.sort((a, b) => {
      if (sort === 'likes') return (b.likes ?? 0) - (a.likes ?? 0);
      if (sort === 'plays') return (b.plays ?? 0) - (a.plays ?? 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return jsonResponse({ ok: true, levels: items });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Sunucu hatası';
    return jsonResponse({ ok: false, error: msg }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : 'publish';

    if (action === 'verify_creator') {
      const ok = isCreatorAuthorized(body.username, body.creatorKey);
      if (!ok) {
        return jsonResponse({ ok: false, error: 'Geçersiz yapımcı hesabı veya şifresi.' }, 403);
      }
      return jsonResponse({ ok: true, creator: CREATOR_USERNAME });
    }

    if (action === 'rate') {
      if (!isCreatorAuthorized(body.username, body.creatorKey)) {
        return jsonResponse(
          { ok: false, error: 'Sadece oyun yapımcısı (zekai19) bölüm derecelendirebilir.' },
          403
        );
      }
      const id = typeof body.id === 'string' ? body.id.replace(/[^a-zA-Z0-9_-]/g, '') : '';
      const rating = body.rating as LevelRating;
      if (!id || !VALID_RATINGS.has(rating)) {
        return jsonResponse({ ok: false, error: 'Geçersiz bölüm ID veya derece.' }, 400);
      }

      const { blobs } = await list({ prefix: `${PREFIX}${id}.json`, limit: 5 });
      const blob = blobs.find((b) => b.pathname === `${PREFIX}${id}.json`);
      if (!blob) return jsonResponse({ ok: false, error: 'Bölüm bulunamadı.' }, 404);

      const res = await fetch(blob.url, { cache: 'no-store' });
      if (!res.ok) return jsonResponse({ ok: false, error: 'Bölüm okunamadı.' }, 500);
      const item = (await res.json()) as StoredCommunityLevel;
      item.rating = rating;

      await put(`${PREFIX}${id}.json`, JSON.stringify(item), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
      });

      return jsonResponse({ ok: true, item });
    }

    if (action === 'like' || action === 'play') {
      const id = typeof body.id === 'string' ? body.id.replace(/[^a-zA-Z0-9_-]/g, '') : '';
      if (!id) return jsonResponse({ ok: false, error: 'Geçersiz bölüm ID.' }, 400);

      const { blobs } = await list({ prefix: `${PREFIX}${id}.json`, limit: 5 });
      const blob = blobs.find((b) => b.pathname === `${PREFIX}${id}.json`);
      if (!blob) return jsonResponse({ ok: false, error: 'Bölüm bulunamadı.' }, 404);

      const res = await fetch(blob.url, { cache: 'no-store' });
      if (!res.ok) return jsonResponse({ ok: false, error: 'Bölüm okunamadı.' }, 500);
      const item = (await res.json()) as StoredCommunityLevel;

      if (action === 'like') item.likes = (item.likes ?? 0) + 1;
      if (action === 'play') item.plays = (item.plays ?? 0) + 1;

      await put(`${PREFIX}${id}.json`, JSON.stringify(item), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
      });

      return jsonResponse({ ok: true, item });
    }

    // Publish a new community level
    const rawAuthor = typeof body.author === 'string' ? body.author.trim() : '';
    const author = rawAuthor.slice(0, 24) || 'Anonim Oyuncu';
    const lvl = body.level as StoredCommunityLevel['level'] | undefined;

    if (!lvl || typeof lvl !== 'object') {
      return jsonResponse({ ok: false, error: 'Geçerli bir bölüm verisi gerekli.' }, 400);
    }
    if (typeof lvl.name !== 'string' || lvl.name.trim().length < 2) {
      return jsonResponse({ ok: false, error: 'Bölüm adı en az 2 karakter olmalıdır.' }, 400);
    }
    if (!Array.isArray(lvl.obstacles) || lvl.obstacles.length === 0) {
      return jsonResponse({ ok: false, error: 'Bölümde en az 1 engel bulunmalıdır.' }, 400);
    }
    if (lvl.obstacles.length > 1500) {
      return jsonResponse({ ok: false, error: 'Bölüm en fazla 1500 engel içerebilir.' }, 400);
    }

    const bpm = Math.max(60, Math.min(240, Math.round(Number(lvl.bpm) || 124)));
    const length = Math.max(30, Math.min(2000, Math.round(Number(lvl.length) || 140)));
    const difficulty =
      lvl.difficulty === 'Kolay' ||
      lvl.difficulty === 'Orta' ||
      lvl.difficulty === 'Zor' ||
      lvl.difficulty === 'Extreme'
        ? lvl.difficulty
        : 'Orta';

    const rand = Math.random().toString(36).slice(2, 6);
    const id = `pub-${Date.now()}-${rand}`;

    const cleanLevel: StoredCommunityLevel['level'] = {
      ...lvl,
      id,
      name: lvl.name.trim().slice(0, 48),
      subtitle: (typeof lvl.subtitle === 'string' ? lvl.subtitle.trim() : '').slice(0, 120) || `${author} tarafından yüklendi`,
      difficulty,
      bpm,
      length,
      isCustom: true,
    };

    const item: StoredCommunityLevel = {
      id,
      author,
      createdAt: new Date().toISOString(),
      plays: 0,
      likes: 0,
      rating: 'siradan',
      level: cleanLevel,
    };

    await put(`${PREFIX}${id}.json`, JSON.stringify(item), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return jsonResponse({ ok: true, item }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Yükleme hatası';
    return jsonResponse({ ok: false, error: msg }, 500);
  }
}
