import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Diamond,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameEngine } from '../engine/gameEngine';
import type { GameHUDState, LevelData, PlayerCustomization } from '../types/game';

interface GameViewProps {
  level: LevelData;
  custom: PlayerCustomization;
  initialPracticeMode: boolean;
  initialBestPercent: number;
  muted: boolean;
  hasNextLevel: boolean;
  startX?: number;
  isTestPlay?: boolean;
  onToggleMute: () => void;
  onProgress: (percent: number, practice: boolean, incrementAttempt?: boolean) => void;
  onExit: () => void;
  onNextLevel: () => void;
}

export function GameView({
  level,
  custom,
  initialPracticeMode,
  initialBestPercent,
  muted,
  hasNextLevel,
  startX = 0,
  isTestPlay = false,
  onToggleMute,
  onProgress,
  onExit,
  onNextLevel,
}: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const initialBestPercentRef = useRef(initialBestPercent);
  const customRef = useRef(custom);
  customRef.current = custom;

  const [hud, setHud] = useState<GameHUDState>({
    progress: 0,
    attempt: 1,
    mode: level.startMode ?? 'cube',
    gravityDir: 1,
    mini: false,
    speedLabel: '1x',
    practiceMode: initialPracticeMode,
    checkpointCount: 0,
    paused: false,
    won: false,
    bestPercent: initialBestPercent,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      level,
      customRef.current,
      initialPracticeMode,
      initialBestPercentRef.current,
      {
        onHUDUpdate: (nextHud) => setHud(nextHud),
        onAttempt: () => onProgressRef.current(0, initialPracticeMode, true),
        onProgress: (pct, practice) => onProgressRef.current(pct, practice, false),
        onWin: (practice) => onProgressRef.current(100, practice, false),
      },
      startX
    );
    engineRef.current = engine;
    engine.start();

    const handleResize = () => engine.setupCanvasScale();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.pressInput();
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        engine.placeCheckpoint();
      } else if (e.code === 'KeyX') {
        e.preventDefault();
        engine.removeLastCheckpoint();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        engine.togglePause();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        engine.restartFull();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine.releaseInput();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      engine.destroy();
      engineRef.current = null;
    };
  }, [level, initialPracticeMode, startX]);

  const handlePointerDown = () => {
    engineRef.current?.pressInput();
  };

  const handlePointerUp = () => {
    engineRef.current?.releaseInput();
  };

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center bg-[#040614] overflow-hidden select-none">
      {/* Main Responsive 16:9 Canvas Stage */}
      <div
        className="relative w-full h-full max-w-[1600px] max-h-[900px] aspect-video flex items-center justify-center"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full object-contain rounded-none sm:rounded-xl border border-white/10 shadow-2xl"
        />

        {/* TOP HUD BAR */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-4 px-4 sm:px-6 pt-3 sm:pt-4"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Left Badges */}
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-cyan-400/35 bg-[#070b22]/80 px-2.5 py-1 font-display text-xs font-bold text-cyan-300 backdrop-blur">
              {hud.mode === 'cube'
                ? 'KÜP'
                : hud.mode === 'ship'
                  ? 'GEMİ'
                  : hud.mode === 'ufo'
                    ? 'UFO'
                    : hud.mode === 'wave'
                      ? 'WAVE'
                      : hud.mode === 'ball'
                        ? 'BALL'
                        : hud.mode === 'robot'
                          ? 'ROBOT'
                          : 'SPIDER'}
            </span>
            <span
              className={`rounded-lg border px-2.5 py-1 font-display text-xs font-bold backdrop-blur ${
                hud.speedLabel === '5x'
                  ? 'border-amber-300/70 bg-amber-400/25 text-amber-200 animate-pulse'
                  : hud.speedLabel === '4x' || hud.speedLabel === '3x'
                    ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                    : hud.speedLabel === '2x'
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/15 bg-[#070b22]/80 text-slate-300'
              }`}
            >
              {hud.speedLabel === '5x' ? '⚡ 5X' : hud.speedLabel}
            </span>
            {hud.mini && (
              <span className="rounded-lg border border-fuchsia-400/60 bg-fuchsia-500/25 px-2.5 py-1 font-display text-xs font-bold text-fuchsia-200 backdrop-blur">
                MİNİ
              </span>
            )}
            {hud.dual && (
              <span className="rounded-lg border border-orange-400/70 bg-orange-500/25 px-2.5 py-1 font-display text-xs font-bold text-orange-200 backdrop-blur">
                DUAL
              </span>
            )}
            <span
              className={`rounded-lg border px-2.5 py-1 font-display text-xs font-bold backdrop-blur ${
                hud.gravityDir === -1
                  ? 'border-amber-400/50 bg-amber-400/20 text-amber-300'
                  : 'border-white/15 bg-[#070b22]/80 text-slate-300'
              }`}
            >
              {hud.gravityDir === -1 ? '▲ TERS' : '▼ NORM'}
            </span>
            <span className="hidden sm:inline-block rounded-lg border border-white/15 bg-[#070b22]/80 px-2.5 py-1 text-xs font-medium text-slate-300 backdrop-blur">
              Deneme {hud.attempt}
            </span>
          </div>

          {/* Center Progress Bar */}
          <div className="flex flex-1 max-w-md flex-col items-center">
            <div className="flex w-full items-center justify-between text-[11px] font-display tracking-wider text-slate-200 mb-1">
              <span>{level.name}</span>
              <span className={hud.practiceMode ? 'text-emerald-300' : 'text-cyan-300'}>
                %{hud.progress}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/20 bg-black/60 backdrop-blur">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  hud.practiceMode
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                    : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-pink-400'
                }`}
                style={{ width: `${hud.progress}%` }}
              />
            </div>
            {hud.eventBanner && (
              <div className="mt-2 rounded-full border border-purple-400/70 bg-purple-950/85 px-4 py-1 font-display text-[11px] font-bold tracking-wider text-purple-100 shadow-[0_0_16px_rgba(192,132,252,0.55)] backdrop-blur animate-pulse">
                {hud.eventBanner}
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="pointer-events-auto flex items-center gap-2">
            {isTestPlay && (
              <button
                onClick={onExit}
                className="flex items-center gap-1.5 rounded-lg border border-pink-400/50 bg-pink-500/20 px-3 py-1.5 font-display text-xs font-bold text-pink-200 hover:bg-pink-500/35 transition cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                EDİTÖRE DÖN
              </button>
            )}
            <button
              onClick={onToggleMute}
              className="rounded-lg border border-white/15 bg-[#070b22]/80 p-2 text-slate-200 hover:bg-white/15 transition cursor-pointer"
              aria-label="Ses"
            >
              {muted ? <VolumeX className="h-4 w-4 text-pink-400" /> : <Volume2 className="h-4 w-4 text-cyan-400" />}
            </button>
            <button
              onClick={() => engineRef.current?.togglePause()}
              className="rounded-lg border border-white/15 bg-[#070b22]/80 p-2 text-slate-200 hover:bg-white/15 transition cursor-pointer"
              aria-label="Duraklat"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* PRACTICE MODE CHECKPOINT BAR */}
        {hud.practiceMode && !hud.paused && !hud.won && (
          <div
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 z-20"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => engineRef.current?.placeCheckpoint()}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/25 px-4 py-2 font-display text-xs font-bold tracking-wider text-emerald-200 backdrop-blur neon-box-green hover:bg-emerald-500/35 active:scale-95 transition cursor-pointer"
            >
              <Diamond className="h-4 w-4 fill-emerald-400" />
              KONTROL NOKTASI (Z)
            </button>
            <button
              onClick={() => engineRef.current?.removeLastCheckpoint()}
              disabled={hud.checkpointCount === 0}
              className="flex items-center gap-1.5 rounded-xl border border-pink-400/40 bg-pink-500/20 px-3.5 py-2 font-display text-xs font-bold tracking-wider text-pink-200 backdrop-blur hover:bg-pink-500/30 disabled:opacity-40 transition cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              SİL (X) [{hud.checkpointCount}]
            </button>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {hud.paused && !hud.won && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-sm rounded-2xl border border-cyan-400/30 bg-[#0a0d24]/95 p-6 text-center neon-box-cyan">
              <h2 className="font-display text-2xl font-black tracking-wider text-cyan-300">
                DURAKLATILDI
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {level.name} &middot; %{hud.progress} &middot; Deneme {hud.attempt}
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  onClick={() => engineRef.current?.setPaused(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 font-display text-sm font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  DEVAM ET
                </button>
                <button
                  onClick={() => engineRef.current?.restartFull()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 font-display text-xs font-bold text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  BAŞTAN BAŞLA
                </button>
                <button
                  onClick={() => engineRef.current?.setPracticeMode(!hud.practiceMode)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-2.5 font-display text-xs font-bold text-emerald-300 hover:bg-emerald-400/20 transition cursor-pointer"
                >
                  <Diamond className="h-3.5 w-3.5" />
                  {hud.practiceMode ? 'PRATİK MODUNU KAPAT' : 'PRATİK MODUNU AÇ'}
                </button>
                <button
                  onClick={onExit}
                  className="flex items-center justify-center gap-2 rounded-xl border border-pink-400/30 bg-pink-500/10 py-2.5 font-display text-xs font-bold text-pink-200 hover:bg-pink-500/20 transition cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {isTestPlay ? 'EDİTÖRE DÖN' : 'BÖLÜMLERE DÖN'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY OVERLAY */}
        {hud.won && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-md rounded-2xl border border-emerald-400/40 bg-[#091224]/95 p-7 text-center neon-box-green">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-300">
                <Trophy className="h-8 w-8" />
              </div>
              <h2 className="font-display text-3xl font-black tracking-wider text-emerald-300">
                BÖLÜM TAMAMLANDI!
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {level.name} {hud.practiceMode ? '(Pratik Modu)' : ''} &middot; {hud.attempt} Denemede Geçildi
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                {hasNextLevel && (
                  <button
                    onClick={onNextLevel}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3 font-display text-sm font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    SONRAKİ BÖLÜM
                  </button>
                )}
                <button
                  onClick={() => engineRef.current?.restartFull()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 font-display text-xs font-bold text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  TEKRAR OYNA
                </button>
                <button
                  onClick={onExit}
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 py-2.5 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-400/20 transition cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {isTestPlay ? 'EDİTÖRE DÖN' : 'BÖLÜMLERE DÖN'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
