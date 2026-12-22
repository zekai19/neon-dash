import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Copy,
  Crown,
  Diamond,
  Filter,
  Globe,
  Heart,
  Loader2,
  LogOut,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import {
  type CreatorAuth,
  fetchCommunityLevels,
  getLikedLevelIds,
  getSavedAuthorName,
  type LengthFilter,
  likeCommunityLevel,
  loadCreatorAuth,
  publishCommunityLevel,
  rateCommunityLevel,
  recordCommunityPlay,
  saveCreatorAuth,
  verifyCreatorLogin,
} from '../storage/communityLevels';
import type { CommunityLevel, LevelData, LevelRating, MusicTheme } from '../types/game';
import { validateLevelJson } from '../utils/levelSchema';

const RATING_META: Record<
  LevelRating,
  { label: string; badge: string; cardBorder: string }
> = {
  mythic: {
    label: '✦ MYTHIC',
    badge:
      'border-cyan-300/80 bg-gradient-to-r from-cyan-500/30 via-fuchsia-500/30 to-amber-400/30 text-cyan-100 shadow-[0_0_14px_rgba(0,240,255,0.65)]',
    cardBorder:
      'border-cyan-400/60 bg-gradient-to-b from-[#081a33]/95 via-[#1a0936]/95 to-[#0b0d24]/95 hover:border-cyan-300 shadow-[0_0_20px_rgba(0,240,255,0.18)]',
  },
  legendary: {
    label: '★ LEGENDARY',
    badge:
      'border-amber-300/80 bg-amber-500/25 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.55)]',
    cardBorder:
      'border-amber-400/55 bg-gradient-to-b from-[#241606]/95 to-[#0d0a1f]/95 hover:border-amber-300',
  },
  epic: {
    label: '◆ EPIC',
    badge:
      'border-orange-400/70 bg-orange-500/20 text-orange-200 shadow-[0_0_10px_rgba(251,146,60,0.45)]',
    cardBorder:
      'border-orange-400/45 bg-gradient-to-b from-[#210d09]/95 to-[#0d0c24]/95 hover:border-orange-300',
  },
  siradan: {
    label: 'SIRADAN',
    badge: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
    cardBorder: 'border-white/15 bg-[#0c0e29]/90 hover:border-purple-400/55',
  },
};

const RATING_OPTIONS: { id: 'all' | LevelRating; label: string }[] = [
  { id: 'all', label: 'Filtresiz' },
  { id: 'siradan', label: 'Sıradan' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
  { id: 'mythic', label: 'Mythic' },
];

const LENGTH_OPTIONS: { id: LengthFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'Tümü', hint: '' },
  { id: 'short', label: 'Kısa', hint: '<150' },
  { id: 'medium', label: 'Orta', hint: '150-350' },
  { id: 'long', label: 'Uzun', hint: '351-700' },
  { id: 'xl', label: 'XL', hint: '700+' },
];

const MUSIC_OPTIONS: { id: 'all' | MusicTheme; label: string }[] = [
  { id: 'all', label: 'Tüm Müzikler' },
  { id: 'synthwave', label: 'Synthwave' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'hyperspace', label: 'Hyperspace' },
  { id: 'every_end', label: 'Every End' },
  { id: 'code_red', label: 'Code Red' },
];

function getLengthLabel(len: number): string {
  if (len < 150) return 'Kısa';
  if (len <= 350) return 'Orta';
  if (len <= 700) return 'Uzun';
  return 'XL';
}

function getMusicLabel(theme: MusicTheme): string {
  switch (theme) {
    case 'synthwave':
      return 'Synthwave';
    case 'cyberpunk':
      return 'Cyberpunk';
    case 'hyperspace':
      return 'Hyperspace';
    case 'every_end':
      return 'Every End';
    case 'code_red':
      return 'Code Red';
  }
}

interface CommunityLevelsProps {
  customLevels: LevelData[];
  onPlayLevel: (level: LevelData, practiceMode: boolean) => void;
  onCloneToEditor: (level: LevelData) => void;
  onOpenEditor: () => void;
  onBack: () => void;
}

const DIFFICULTY_STYLES: Record<LevelData['difficulty'], string> = {
  Kolay: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300',
  Orta: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
  Zor: 'border-pink-500/40 bg-pink-500/15 text-pink-300',
  Extreme:
    'border-red-500/70 bg-red-600/25 text-red-200 shadow-[0_0_12px_rgba(255,23,68,0.55)]',
};

export function CommunityLevels({
  customLevels,
  onPlayLevel,
  onCloneToEditor,
  onOpenEditor,
  onBack,
}: CommunityLevelsProps) {
  const [levels, setLevels] = useState<CommunityLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);

  // View tab: Browse vs Dedicated Search
  const [activeTab, setActiveTab] = useState<'browse' | 'search'>('browse');

  // Search, filter, sort
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [lengthFilter, setLengthFilter] = useState<LengthFilter>('all');
  const [musicFilter, setMusicFilter] = useState<'all' | MusicTheme>('all');
  const [ratingFilter, setRatingFilter] = useState<'all' | LevelRating>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'likes' | 'plays'>('newest');
  const [likedIds, setLikedIds] = useState<Set<string>>(() => getLikedLevelIds());

  const activeFilterCount =
    (difficultyFilter !== 'all' ? 1 : 0) +
    (lengthFilter !== 'all' ? 1 : 0) +
    (musicFilter !== 'all' ? 1 : 0) +
    (ratingFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setDifficultyFilter('all');
    setLengthFilter('all');
    setMusicFilter('all');
    setRatingFilter('all');
    setSortBy('newest');
  };

  // Upload modal state
  const [showUpload, setShowUpload] = useState(false);
  const [authorName, setAuthorName] = useState(() => getSavedAuthorName());
  const [uploadTab, setUploadTab] = useState<'saved' | 'json'>(
    customLevels.length > 0 ? 'saved' : 'json'
  );
  const [selectedCustomId, setSelectedCustomId] = useState<string>(customLevels[0]?.id ?? '');
  const [jsonInput, setJsonInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Creator-only (zekai19) rating mode
  const [creatorAuth, setCreatorAuth] = useState<CreatorAuth | null>(() => loadCreatorAuth());
  const [showCreatorLogin, setShowCreatorLogin] = useState(false);
  const [loginUser, setLoginUser] = useState('zekai19');
  const [loginKey, setLoginKey] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [ratingBusyId, setRatingBusyId] = useState<string | null>(null);

  const handleCreatorLogin = async () => {
    setLoginError(null);
    setLoginLoading(true);
    const res = await verifyCreatorLogin(loginUser, loginKey);
    setLoginLoading(false);
    if (!res.ok) {
      setLoginError(res.error || 'Giriş başarısız.');
      return;
    }
    setCreatorAuth(loadCreatorAuth());
    setShowCreatorLogin(false);
    setLoginKey('');
    flashToast('Yapımcı Modu aktif (zekai19) — artık bölümleri derecelendirebilirsin!');
  };

  const handleCreatorLogout = () => {
    saveCreatorAuth(null);
    setCreatorAuth(null);
    flashToast('Yapımcı Modundan çıkıldı.');
  };

  const handleRateLevel = async (item: CommunityLevel, nextRating: LevelRating) => {
    if (!creatorAuth || ratingBusyId === item.id) return;
    setRatingBusyId(item.id);
    const res = await rateCommunityLevel(item.id, nextRating, creatorAuth);
    setRatingBusyId(null);
    if (!res.ok) {
      flashToast(res.error || 'Derecelendirme başarısız.');
      return;
    }
    setLevels((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, rating: nextRating } : x))
    );
    flashToast(`"${item.level.name}" → ${RATING_META[nextRating].label} olarak işaretlendi!`);
  };

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const loadLevels = useCallback(async () => {
    setLoading(true);
    const res = await fetchCommunityLevels({
      q: activeTab === 'search' ? debouncedQuery : '',
      difficulty: activeTab === 'search' ? difficultyFilter : 'all',
      length: activeTab === 'search' ? lengthFilter : 'all',
      music: activeTab === 'search' ? musicFilter : 'all',
      rating: activeTab === 'search' ? ratingFilter : 'all',
      sort: sortBy,
    });
    setLevels(res.levels);
    setOfflineMode(res.offline);
    setLoading(false);
  }, [activeTab, debouncedQuery, difficultyFilter, lengthFilter, musicFilter, ratingFilter, sortBy]);

  useEffect(() => {
    loadLevels();
  }, [loadLevels]);

  const handlePlay = (item: CommunityLevel, practice: boolean) => {
    recordCommunityPlay(item.id);
    setLevels((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, plays: (x.plays ?? 0) + 1 } : x))
    );
    onPlayLevel(item.level, practice);
  };

  const handleLike = async (item: CommunityLevel) => {
    if (likedIds.has(item.id)) return;
    const nextLiked = new Set(likedIds);
    nextLiked.add(item.id);
    setLikedIds(nextLiked);
    setLevels((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, likes: (x.likes ?? 0) + 1 } : x))
    );
    await likeCommunityLevel(item.id);
  };

  const handlePublish = async () => {
    setUploadError(null);
    const cleanAuthor = authorName.trim();
    if (cleanAuthor.length < 2) {
      setUploadError('Lütfen en az 2 karakterlik bir oyuncu adı girin.');
      return;
    }

    let levelToUpload: LevelData | null = null;
    if (uploadTab === 'saved') {
      levelToUpload = customLevels.find((l) => l.id === selectedCustomId) ?? null;
      if (!levelToUpload) {
        setUploadError('Lütfen yüklenecek özel bölümü seçin.');
        return;
      }
    } else {
      const check = validateLevelJson(jsonInput);
      if (!check.ok || !check.data) {
        setUploadError(check.error || 'Geçersiz bölüm JSON verisi.');
        return;
      }
      levelToUpload = check.data;
    }

    setUploading(true);
    const res = await publishCommunityLevel(cleanAuthor, levelToUpload);
    setUploading(false);

    if (!res.ok) {
      setUploadError(res.error || 'Yükleme sırasında bir hata oluştu.');
      return;
    }

    setShowUpload(false);
    setJsonInput('');
    flashToast(
      res.offline
        ? 'Bölüm yerel topluluğa yüklendi!'
        : `"${levelToUpload.name}" tüm oyuncular için yayınlandı!`
    );
    loadLevels();
  };

  return (
    <div className="relative h-screen w-full overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#050821] via-[#13082e] to-[#1e0728]">
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/50 bg-[#071a1a]/95 px-5 py-2.5 font-display text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur">
          {toast}
        </div>
      )}

      <div className="flex min-h-full w-full flex-col items-center px-4 py-10">
        <div className="w-full max-w-5xl">
          {/* Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Ana Menü
            </button>

            <div className="text-center sm:text-left flex-1">
              <div className="inline-flex items-center gap-2">
                <Globe className="h-6 w-6 text-purple-400" />
                <h2 className="font-display text-2xl sm:text-3xl font-black tracking-wider text-purple-300">
                  ONLİNE BÖLÜMLER
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Diğer oyuncuların tasarladığı bölümleri ara, oyna, beğen veya kendi bölümünü yükle!
                {offlineMode && ' (Yerel mod)'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {creatorAuth ? (
                <button
                  onClick={handleCreatorLogout}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3.5 py-2.5 font-display text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
                  title="Yapımcı Modundan Çık"
                >
                  <Crown className="h-4 w-4 text-amber-300" />
                  <span>{creatorAuth.username}</span>
                  <LogOut className="h-3.5 w-3.5 opacity-75" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    setLoginError(null);
                    setShowCreatorLogin(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 font-display text-[11px] font-bold text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
                  title="Sadece oyun yapımcısı (zekai19) içindir"
                >
                  <Crown className="h-4 w-4 text-amber-300" />
                  YAPIMCI
                </button>
              )}

              <button
                onClick={() => {
                  setUploadError(null);
                  setUploadTab(customLevels.length > 0 ? 'saved' : 'json');
                  setSelectedCustomId(customLevels[0]?.id ?? '');
                  setShowUpload(true);
                }}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 px-5 py-2.5 font-display text-xs font-black tracking-wider text-white shadow-lg shadow-fuchsia-500/25 hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                <UploadCloud className="h-4 w-4" />
                BÖLÜM YÜKLE
              </button>
            </div>
          </div>

          {/* Mode Tabs: Keşfet vs Özel Ara */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-2xl border border-white/15 bg-[#0a0f2a]/90 p-1">
              <button
                onClick={() => setActiveTab('browse')}
                className={`flex items-center gap-2 rounded-xl px-5 py-2 font-display text-xs font-bold tracking-wider transition cursor-pointer ${
                  activeTab === 'browse'
                    ? 'bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Globe className="h-4 w-4" />
                KEŞFET
              </button>
              <button
                onClick={() => setActiveTab('search')}
                className={`flex items-center gap-2 rounded-xl px-5 py-2 font-display text-xs font-bold tracking-wider transition cursor-pointer ${
                  activeTab === 'search'
                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Search className="h-4 w-4" />
                ÖZEL ARA
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-black/30 px-1.5 py-0.5 text-[10px]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {(['newest', 'likes', 'plays'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    sortBy === s
                      ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {s === 'newest' ? 'En Yeni' : s === 'likes' ? 'En Beğenilen' : 'En Çok Oynanan'}
                </button>
              ))}
              <button
                onClick={loadLevels}
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition cursor-pointer"
                title="Yenile"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Dedicated Advanced Search Panel */}
          {activeTab === 'search' && (
            <div className="mb-6 space-y-4 rounded-2xl border border-cyan-400/35 bg-[#090e29]/95 p-5 shadow-xl backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-widest text-cyan-300">
                  <Filter className="h-4 w-4" />
                  Özel Online Bölüm Arama
                </div>
                <button
                  onClick={resetAllFilters}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                    activeFilterCount === 0
                      ? 'border-cyan-400/60 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3 w-3" />
                  Filtresiz
                </button>
              </div>

              {/* Text Search Input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Bölüm adı, yapımcı adı, açıklama veya ID yaz..."
                  className="w-full rounded-xl border border-white/15 bg-[#050819] py-2.5 pl-10 pr-9 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Aramayı temizle"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Rows: Rating, Difficulty, Length, Music */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Quality / Rating Filters */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-widest text-slate-400">
                    <Sparkles className="h-3 w-3 text-cyan-300" />
                    Bölüm Derecesi Filtresi
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {RATING_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setRatingFilter(opt.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          ratingFilter === opt.id
                            ? opt.id === 'mythic'
                              ? 'border-cyan-300 bg-gradient-to-r from-cyan-500/35 to-fuchsia-500/35 text-cyan-100'
                              : opt.id === 'legendary'
                                ? 'border-amber-300 bg-amber-500/30 text-amber-100'
                                : opt.id === 'epic'
                                  ? 'border-orange-400 bg-orange-500/25 text-orange-100'
                                  : opt.id === 'siradan'
                                    ? 'border-slate-300 bg-slate-500/30 text-white'
                                    : 'border-cyan-400 bg-cyan-400/25 text-cyan-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Filters */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-2 text-[10px] font-display font-bold uppercase tracking-widest text-slate-400">
                    Zorluk Filtresi
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'Kolay', 'Orta', 'Zor', 'Extreme'] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficultyFilter(d)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          difficultyFilter === d
                            ? d === 'Extreme'
                              ? 'border-red-500 bg-red-600/30 text-red-200'
                              : 'border-purple-400 bg-purple-500/25 text-purple-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {d === 'all' ? 'Filtresiz' : d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Length Filters */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-widest text-slate-400">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    Uzunluk Filtresi
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {LENGTH_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setLengthFilter(opt.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          lengthFilter === opt.id
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.id === 'all' ? 'Filtresiz' : opt.label}
                        {opt.hint && (
                          <span className="ml-1 text-[9px] opacity-70">({opt.hint})</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Music Filters */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-widest text-slate-400">
                    <Music className="h-3 w-3 text-pink-400" />
                    Müzik Filtresi
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MUSIC_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setMusicFilter(m.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          musicFilter === m.id
                            ? 'border-pink-400 bg-pink-500/25 text-pink-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {m.id === 'all' ? 'Filtresiz' : m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-white/10">
                <span>
                  <strong className="text-cyan-300">{levels.length}</strong> eşleşen bölüm bulundu
                </span>
                <button
                  onClick={loadLevels}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-1.5 font-display text-[11px] font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                  ARA
                </button>
              </div>
            </div>
          )}

          {/* Results Grid */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
              <span className="text-sm">Topluluk bölümleri yükleniyor...</span>
            </div>
          ) : levels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-12 text-center">
              <Globe className="mx-auto mb-3 h-10 w-10 text-purple-400/60" />
              <h3 className="font-display text-lg font-bold text-white">
                {searchQuery || difficultyFilter !== 'all'
                  ? 'Aramanızla eşleşen bölüm bulunamadı'
                  : 'Henüz online bölüm yüklenmemiş'}
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                İlk bölümü sen yükleyerek diğer oyuncularla paylaşabilirsin!
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => setShowUpload(true)}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 px-5 py-2.5 font-display text-xs font-black text-white hover:brightness-110 transition cursor-pointer"
                >
                  <UploadCloud className="h-4 w-4" />
                  BÖLÜM YÜKLE
                </button>
                <button
                  onClick={onOpenEditor}
                  className="rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-5 py-2.5 font-display text-xs font-bold text-emerald-200 hover:bg-emerald-400/25 transition cursor-pointer"
                >
                  LEVEL EDITOR&apos;E GİT
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {levels.map((item) => {
                const lvl = item.level;
                const liked = likedIds.has(item.id);
                const rating = item.rating ?? 'siradan';
                const ratingUi = RATING_META[rating];
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-5 backdrop-blur transition ${ratingUi.cardBorder}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 truncate max-w-[120px]">
                          <User className="h-3 w-3 shrink-0" />
                          {item.author}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-display text-[9px] font-black tracking-wider ${ratingUi.badge}`}
                          >
                            {ratingUi.label}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              DIFFICULTY_STYLES[lvl.difficulty] ?? DIFFICULTY_STYLES.Orta
                            }`}
                          >
                            {lvl.difficulty}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold text-white truncate">
                        {lvl.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                        {lvl.subtitle}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-pink-500/15 border border-pink-400/25 px-2 py-0.5 text-pink-200">
                          <Music className="h-3 w-3 text-pink-400" />
                          {getMusicLabel(lvl.musicTheme)}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-400/25 px-2 py-0.5 text-emerald-200">
                          <Clock className="h-3 w-3 text-emerald-400" />
                          {getLengthLabel(lvl.length)} ({lvl.length})
                        </span>
                        <span className="rounded-lg bg-white/5 px-2 py-0.5">
                          {lvl.bpm} BPM
                        </span>
                        <span className="rounded-lg bg-white/5 px-2 py-0.5 text-slate-400">
                          ▶ {item.plays ?? 0}
                        </span>
                        <button
                          onClick={() => handleLike(item)}
                          disabled={liked}
                          className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-bold transition ${
                            liked
                              ? 'border-pink-400/50 bg-pink-500/25 text-pink-200 cursor-default'
                              : 'border-white/15 bg-white/5 text-slate-300 hover:border-pink-400/50 hover:text-pink-200 cursor-pointer'
                          }`}
                          title={liked ? 'Beğendin' : 'Beğen'}
                        >
                          <Heart className={`h-3 w-3 ${liked ? 'fill-pink-400 text-pink-400' : ''}`} />
                          {item.likes ?? 0}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handlePlay(item, false)}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-400 via-fuchsia-400 to-pink-400 py-2.5 font-display text-xs font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-slate-950" />
                          OYNA
                        </button>
                        <button
                          onClick={() => handlePlay(item, true)}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-2.5 font-display text-xs font-bold text-emerald-300 hover:bg-emerald-400/20 transition cursor-pointer"
                        >
                          <Diamond className="h-3 w-3 fill-emerald-400" />
                          PRATİK
                        </button>
                      </div>
                      <button
                        onClick={() => onCloneToEditor(lvl)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 py-1.5 font-display text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/20 transition cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        EDİTÖRE KOPYALA
                      </button>

                      {creatorAuth && (
                        <div className="mt-1 rounded-xl border border-amber-400/35 bg-amber-500/10 p-2">
                          <div className="mb-1.5 flex items-center justify-between text-[9px] font-display font-bold uppercase tracking-wider text-amber-200">
                            <span className="flex items-center gap-1">
                              <Crown className="h-3 w-3 text-amber-300" />
                              Yapımcı Derecesi
                            </span>
                            {ratingBusyId === item.id && (
                              <Loader2 className="h-3 w-3 animate-spin text-amber-300" />
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {(['siradan', 'epic', 'legendary', 'mythic'] as const).map((r) => (
                              <button
                                key={r}
                                disabled={ratingBusyId === item.id}
                                onClick={() => handleRateLevel(item, r)}
                                className={`rounded-md border py-1 text-[9px] font-bold transition cursor-pointer ${
                                  rating === r
                                    ? r === 'mythic'
                                      ? 'border-cyan-300 bg-cyan-500/35 text-white'
                                      : r === 'legendary'
                                        ? 'border-amber-300 bg-amber-500/35 text-amber-100'
                                        : r === 'epic'
                                          ? 'border-orange-400 bg-orange-500/30 text-orange-100'
                                          : 'border-slate-300 bg-slate-500/35 text-white'
                                    : 'border-white/10 bg-black/30 text-slate-400 hover:text-white'
                                }`}
                              >
                                {r === 'siradan'
                                  ? 'Sıradan'
                                  : r === 'epic'
                                    ? 'Epic'
                                    : r === 'legendary'
                                      ? 'Legend'
                                      : 'Mythic'}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CREATOR LOGIN MODAL (zekai19 ONLY) */}
      {showCreatorLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-sm rounded-2xl border border-amber-400/45 bg-[#0b0e24]/95 p-6 shadow-2xl space-y-4">
            <button
              onClick={() => setShowCreatorLogin(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-display text-lg font-black text-amber-300 flex items-center gap-2">
              <Crown className="h-5 w-5" />
              YAPIMCI GİRİŞİ
            </h3>
            <p className="text-xs text-slate-400">
              Bölümlere <strong>Sıradan / Epic / Legendary / Mythic</strong> derecesi verme yetkisi
              yalnızca oyun yapımcısı (<code>zekai19</code>) hesabına özeldir.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Yapımcı Hesabı
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#050819] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Yapımcı Şifresi
                </label>
                <input
                  type="password"
                  value={loginKey}
                  onChange={(e) => setLoginKey(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreatorLogin();
                  }}
                  placeholder="Yapımcı şifresini gir..."
                  className="w-full rounded-xl border border-white/15 bg-[#050819] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              {loginError && (
                <div className="rounded-xl border border-red-500/50 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                  {loginError}
                </div>
              )}
              <button
                onClick={handleCreatorLogin}
                disabled={loginLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 font-display text-xs font-black text-slate-950 hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                <Crown className="h-4 w-4" />
                {loginLoading ? 'DOĞRULANIYOR...' : 'YAPIMCI MODUNU AÇ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-purple-400/40 bg-[#0b0e24]/95 p-6 shadow-2xl">
            <button
              onClick={() => setShowUpload(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-display text-xl font-black text-purple-300 flex items-center gap-2">
              <UploadCloud className="h-5 w-5" />
              ONLİNE BÖLÜM YÜKLE
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Kendi tasarladığın bölümü yükle, diğer oyuncular arayıp oynayabilsin!
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Oyuncu Adın (Yapımcı)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Örn: zekai19"
                  className="w-full rounded-xl border border-white/15 bg-[#050819] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setUploadTab('saved')}
                  className={`rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                    uploadTab === 'saved'
                      ? 'border-purple-400 bg-purple-500/20 text-purple-100'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  Kayıtlı Bölümlerim ({customLevels.length})
                </button>
                <button
                  onClick={() => setUploadTab('json')}
                  className={`rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                    uploadTab === 'json'
                      ? 'border-purple-400 bg-purple-500/20 text-purple-100'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  JSON ile Yükle
                </button>
              </div>

              {uploadTab === 'saved' ? (
                customLevels.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
                    Kayıtlı özel bölümün yok. Önce <strong>Level Editor</strong> ile bölüm yapıp kaydet veya JSON ile yükle.
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {customLevels.map((lvl) => (
                      <button
                        key={lvl.id}
                        onClick={() => setSelectedCustomId(lvl.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                          selectedCustomId === lvl.id
                            ? 'border-purple-400 bg-purple-500/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div>
                          <div className="font-display text-xs font-bold">{lvl.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {lvl.difficulty} · {lvl.bpm} BPM · {lvl.obstacles.length} nesne
                          </div>
                        </div>
                        {selectedCustomId === lvl.id && (
                          <span className="text-[10px] font-bold text-purple-300">SEÇİLİ</span>
                        )}
                      </button>
                    ))}
                  </div>
                )
              ) : (
                <textarea
                  rows={5}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder='{"name": "Benim Bölümüm", "bpm": 140, ...}'
                  className="w-full rounded-xl border border-white/15 bg-[#050819] p-3 font-mono text-xs text-slate-200 focus:border-purple-400 focus:outline-none"
                />
              )}

              {uploadError && (
                <div className="rounded-xl border border-red-500/50 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                  {uploadError}
                </div>
              )}

              <button
                onClick={handlePublish}
                disabled={uploading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 py-3 font-display text-sm font-black text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    YÜKLENİYOR...
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" />
                    ONLİNE YAYINLA
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
