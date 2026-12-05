import { Palette, Play, Volume2, VolumeX, Wrench, Zap } from 'lucide-react';
import type { PlayerCustomization } from '../types/game';
import { CubePreview } from './CubePreview';

interface MainMenuProps {
  custom: PlayerCustomization;
  muted: boolean;
  onToggleMute: () => void;
  onPlay: () => void;
  onOpenCustomize: () => void;
  onOpenEditor: () => void;
}

export function MainMenu({
  custom,
  muted,
  onToggleMute,
  onPlay,
  onOpenCustomize,
  onOpenEditor,
}: MainMenuProps) {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#050821] via-[#120933] to-[#1e0728] px-4">
      {/* Decorative Neon Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0,240,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-pink-500/20 blur-[120px]" />

      {/* Audio Toggle Top-Right */}
      <button
        onClick={onToggleMute}
        className="absolute right-6 top-6 z-20 flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 backdrop-blur hover:bg-white/10 transition cursor-pointer"
      >
        {muted ? <VolumeX className="h-4 w-4 text-pink-400" /> : <Volume2 className="h-4 w-4 text-cyan-400" />}
        <span>{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
      </button>

      {/* Center Content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
          <Zap className="h-3.5 w-3.5" />
          60 FPS Web Audio Ritim Platform
        </div>

        <h1 className="font-display text-5xl sm:text-7xl font-black tracking-wider text-white neon-text-cyan">
          NEON <span className="text-pink-400 neon-text-pink">DASH</span>
        </h1>

        <p className="mt-3 max-w-lg text-sm sm:text-base text-slate-300">
          Ritimle senkronize engeller, gemi uçuş portalları, yerçekimi tersine çevirme ve anlık yeniden doğma ile reflekslerini test et.
        </p>

        {/* Animated Cube Showcase */}
        <div className="my-6">
          <CubePreview custom={custom} size={92} animate />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={onPlay}
            className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-10 py-4 font-display text-lg font-black tracking-wider text-slate-950 shadow-lg shadow-cyan-500/30 hover:scale-105 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Play className="h-6 w-6 fill-slate-950" />
            OYNA
          </button>

          <button
            onClick={onOpenCustomize}
            className="flex items-center gap-2.5 rounded-2xl border border-pink-400/40 bg-pink-500/15 px-7 py-4 font-display text-sm font-bold tracking-wider text-pink-200 neon-box-pink hover:bg-pink-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Palette className="h-5 w-5" />
            ÖZELLEŞTİR
          </button>

          <button
            onClick={onOpenEditor}
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-7 py-4 font-display text-sm font-bold tracking-wider text-emerald-200 neon-box-green hover:bg-emerald-500/25 hover:scale-105 active:scale-95 transition cursor-pointer"
          >
            <Wrench className="h-5 w-5" />
            LEVEL EDITOR
          </button>
        </div>

        {/* Quick Controls Hint */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-xs text-slate-400">
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <span className="block font-display text-cyan-300 font-bold mb-0.5">ZIPLA / UÇ</span>
            Space, W, Yukarı Ok veya Sol Tık (Basılı Tut)
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <span className="block font-display text-pink-300 font-bold mb-0.5">PRATİK MODU</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">Z</kbd> Kontrol Noktası &middot;{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">X</kbd> Sil
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <span className="block font-display text-emerald-300 font-bold mb-0.5">HIZLI KONTROL</span>
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">ESC</kbd> Duraklat &middot;{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white">R</kbd> Baştan Başla
          </div>
        </div>
      </div>
    </div>
  );
}
