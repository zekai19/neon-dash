import { Copy, Globe, Palette, Play, Sparkles, Volume2, VolumeX, Wrench, Zap } from 'lucide-react';
import type { LevelData, PlayerCustomization } from '../types/game';
import { CubePreview } from './CubePreview';

interface MainMenuProps {
  custom: PlayerCustomization;
  muted: boolean;
  totalLevelsCount: number;
  featuredModeLevels: LevelData[];
  onToggleMute: () => void;
  onPlay: () => void;
  onQuickPlayLevel: (level: LevelData) => void;
  onCloneToEditor: (level: LevelData) => void;
  onOpenCustomize: () => void;
  onOpenEditor: () => void;
  onOpenCommunity: () => void;
}

const MODE_BADGES = [
  { name: 'KÜP', color: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' },
  { name: 'GEMİ', color: 'border-pink-400/40 bg-pink-400/10 text-pink-300' },
  { name: 'UFO', color: 'border-amber-400/40 bg-amber-400/10 text-amber-300' },
  { name: 'WAVE', color: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300' },
  { name: 'BALL', color: 'border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-300' },
  { name: 'ROBOT', color: 'border-slate-300/40 bg-slate-300/10 text-slate-200' },
  { name: 'SPIDER', color: 'border-purple-400/40 bg-purple-400/10 text-purple-300' },
  { name: 'SLOPES', color: 'border-sky-400/40 bg-sky-400/10 text-sky-300' },
  { name: '⚡ 5X HIZ', color: 'border-yellow-400/50 bg-yellow-400/15 text-yellow-200' },
  { name: 'MİNİ MOD', color: 'border-pink-400/50 bg-pink-500/15 text-pink-200' },
  { name: 'DUAL MODE', color: 'border-orange-400/60 bg-orange-500/20 text-orange-200' },
  { name: 'MOVE TRIGGER', color: 'border-orange-400/50 bg-orange-500/15 text-orange-200' },
  { name: 'RANDOM EVENT', color: 'border-purple-400/60 bg-purple-500/20 text-purple-200' },
  { name: 'EXTREME', color: 'border-red-500/70 bg-red-600/25 text-red-200' },
];

export function MainMenu({
  custom,
  muted,
  totalLevelsCount,
  featuredModeLevels,
  onToggleMute,
  onPlay,
  onQuickPlayLevel,
  onCloneToEditor,
  onOpenCustomize,
  onOpenEditor,
  onOpenCommunity,
}: MainMenuProps) {
  return (
    <div className="relative h-screen w-full overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#050821] via-[#120933] to-[#1e0728]">
      {/* Decorative Neon Grid Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0,240,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="pointer-events-none fixed -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-32 right-1/4 h-96 w-96 rounded-full bg-pink-500/20 blur-[120px]" />

      {/* Audio Toggle Top-Right */}
      <button
        onClick={onToggleMute}
        className="fixed right-5 top-5 z-20 flex items-center gap-2 rounded-xl border border-white/15 bg-[#080c24]/80 px-4 py-2 text-sm font-medium text-slate-200 backdrop-blur hover:bg-white/10 transition cursor-pointer"
      >
        {muted ? <VolumeX className="h-4 w-4 text-pink-400" /> : <Volume2 className="h-4 w-4 text-cyan-400" />}
        <span>{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
      </button>

      {/* Scrollable Inner Wrapper */}
      <div className="relative z-10 flex min-h-full w-full flex-col items-center px-4 py-10">
        {/* Center Content */}
        <div className="my-auto flex flex-col items-center text-center max-w-4xl w-full">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
          <Zap className="h-3.5 w-3.5" />
          7 Oyun Modu · Slopes · Level Editor
        </div>

        <h1 className="font-display text-5xl sm:text-7xl font-black tracking-wider text-white neon-text-cyan">
          NEON <span className="text-pink-400 neon-text-pink">DASH</span>
        </h1>

        {/* 7 Modes + Slopes Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {MODE_BADGES.map((b) => (
            <span
              key={b.name}
              className={`rounded-full border px-2.5 py-0.5 font-display text-[10px] font-bold tracking-wider ${b.color}`}
            >
              {b.name}
            </span>
          ))}
        </div>

        {/* Animated Cube Showcase */}
        <div className="my-4">
          <CubePreview custom={custom} size={80} animate />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            onClick={onPlay}
            className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-9 py-3.5 font-display text-lg font-black tracking-wider text-slate-950 shadow-lg shadow-cyan-500/30 hover:scale-105 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Play className="h-6 w-6 fill-slate-950" />
            TÜM BÖLÜMLER ({totalLevelsCount})
          </button>

          <button
            onClick={onOpenCustomize}
            className="flex items-center gap-2.5 rounded-2xl border border-pink-400/40 bg-pink-500/15 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-pink-200 neon-box-pink hover:bg-pink-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Palette className="h-5 w-5" />
            ÖZELLEŞTİR
          </button>

          <button
            onClick={onOpenEditor}
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-emerald-200 neon-box-green hover:bg-emerald-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Wrench className="h-5 w-5" />
            LEVEL EDITOR
          </button>

          <button
            onClick={onOpenCommunity}
            className="flex items-center gap-2.5 rounded-2xl border border-purple-400/50 bg-purple-500/20 px-6 py-3.5 font-display text-sm font-bold tracking-wider text-purple-100 shadow-lg shadow-purple-500/20 hover:bg-purple-500/35 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Globe className="h-5 w-5 text-purple-300" />
            ONLİNE BÖLÜMLER
          </button>
        </div>

        {/* New Game Modes Showcase Levels Directly on Main Menu */}
        <div className="mt-8 w-full">
          <div className="mb-3 flex items-center justify-center gap-2 text-xs font-display font-bold tracking-widest text-cyan-300 uppercase">
            <Sparkles className="h-4 w-4 text-amber-300" />
            Yeni Mod Bölümleri — Hızlı Başlat
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-left">
            {featuredModeLevels.map((lvl) => (
              <div
                key={lvl.id}
                className={`group flex flex-col justify-between rounded-2xl border p-4 backdrop-blur hover:-translate-y-0.5 transition ${
                  lvl.difficulty === 'Extreme'
                    ? 'border-red-500/50 bg-gradient-to-b from-[#240610]/90 to-[#0d0517]/90 hover:border-red-400'
                    : 'border-white/15 bg-[#0a0f2a]/85 hover:border-cyan-400/60 hover:bg-[#0e163d]/90'
                }`}
              >
                <div
                  onClick={() => onQuickPlayLevel(lvl)}
                  className="cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] font-bold tracking-widest text-cyan-300">
                      {lvl.bpm} BPM
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        lvl.difficulty === 'Extreme'
                          ? 'border-red-500/70 bg-red-600/30 text-red-200'
                          : 'border-pink-400/35 bg-pink-500/15 text-pink-200'
                      }`}
                    >
                      {lvl.difficulty}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-white group-hover:text-cyan-200 transition">
                    {lvl.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">{lvl.subtitle}</p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <button
                    onClick={() => onQuickPlayLevel(lvl)}
                    className="flex items-center gap-1.5 font-display text-[11px] font-bold text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-emerald-300" />
                    OYNA
                  </button>
                  <button
                    onClick={() => onCloneToEditor(lvl)}
                    className="flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-2 py-1 font-display text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
                    title="Level Editor'e Kopyala"
                  >
                    <Copy className="h-3 w-3" />
                    EDİTÖRE KOPYALA
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
