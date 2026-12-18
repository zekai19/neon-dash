import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Diamond,
  Music,
  Pencil,
  Play,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import type { LevelData, LevelProgress } from '../types/game';

interface LevelSelectProps {
  levels: LevelData[];
  customLevels: LevelData[];
  progressMap: Record<string, LevelProgress>;
  onSelectLevel: (level: LevelData, practiceMode: boolean) => void;
  onCloneToEditor: (level: LevelData) => void;
  onEditCustomLevel: (level: LevelData) => void;
  onDeleteCustomLevel: (levelId: string) => void;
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

export function LevelSelect({
  levels,
  customLevels,
  progressMap,
  onSelectLevel,
  onCloneToEditor,
  onEditCustomLevel,
  onDeleteCustomLevel,
  onOpenEditor,
  onBack,
}: LevelSelectProps) {
  return (
    <div className="relative h-screen w-full overflow-y-auto overflow-x-hidden bg-gradient-to-b from-[#050821] via-[#100a2e] to-[#1a0726]">
      <div className="flex min-h-full w-full flex-col items-center px-4 py-10">
        <div className="w-full max-w-5xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Ana Menü
          </button>
          <div className="text-right">
            <h2 className="font-display text-2xl sm:text-3xl font-black tracking-wider text-cyan-300 neon-text-cyan">
              BÖLÜM SEÇİMİ
            </h2>
            <p className="text-xs text-slate-400">
              Normal, Pratik (Checkpoint) veya kendi tasarladığın özel bölümlerde oyna
            </p>
          </div>
        </div>

        {/* Built-in Level Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {levels.map((lvl, idx) => {
            const prog = progressMap[lvl.id] || {
              bestPercent: 0,
              practiceBestPercent: 0,
              attempts: 0,
              completed: false,
            };

            return (
              <div
                key={lvl.id}
                className={`group relative flex flex-col justify-between rounded-2xl border p-6 backdrop-blur transition ${
                  lvl.difficulty === 'Extreme'
                    ? 'border-red-500/45 bg-gradient-to-b from-[#1f0610]/95 to-[#0d0514]/95 hover:border-red-400 hover:shadow-xl hover:shadow-red-600/20'
                    : 'border-white/15 bg-[#0b0f2a]/90 hover:border-cyan-400/50 hover:shadow-xl hover:shadow-cyan-500/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold tracking-widest text-slate-400">
                      BÖLÜM {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${DIFFICULTY_STYLES[lvl.difficulty]}`}
                    >
                      {lvl.difficulty}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-white">{lvl.name}</h3>
                    {prog.completed && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    )}
                  </div>

                  <p className="mt-1.5 text-sm text-slate-400 min-h-[40px]">{lvl.subtitle}</p>

                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1">
                      <Music className="h-3.5 w-3.5 text-cyan-400" />
                      {lvl.bpm} BPM
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1">
                      <Shield className="h-3.5 w-3.5 text-pink-400" />
                      {prog.attempts} Deneme
                    </span>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Normal Mod</span>
                      <span className="font-display font-bold text-cyan-300">
                        %{prog.bestPercent}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                        style={{ width: `${prog.bestPercent}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-xs pt-1">
                      <span className="text-slate-400">Pratik Modu</span>
                      <span className="font-display font-bold text-emerald-300">
                        %{prog.practiceBestPercent}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all"
                        style={{ width: `${prog.practiceBestPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    onClick={() => onSelectLevel(lvl, false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 font-display text-sm font-black tracking-wider text-slate-950 hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    NORMAL OYNA
                  </button>
                  <button
                    onClick={() => onSelectLevel(lvl, true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-2.5 font-display text-xs font-bold tracking-wider text-emerald-300 hover:bg-emerald-400/20 active:scale-[0.98] transition cursor-pointer"
                  >
                    <Diamond className="h-3.5 w-3.5 fill-emerald-400" />
                    PRATİK MODU
                  </button>
                  <button
                    onClick={() => onCloneToEditor(lvl)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 py-2 font-display text-[11px] font-bold tracking-wider text-cyan-200 hover:bg-cyan-400/20 active:scale-[0.98] transition cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    EDİTÖRE KOPYALA
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom User Levels Section */}
        <div className="mt-10 border-t border-white/10 pt-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold tracking-wider text-emerald-300">
                ÖZEL BÖLÜMLERİM ({customLevels.length})
              </h3>
              <p className="text-xs text-slate-400">
                Level Editor ile tasarladığın veya JSON ile içe aktardığın bölümler
              </p>
            </div>
            <button
              onClick={onOpenEditor}
              className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-4 py-2 font-display text-xs font-bold text-emerald-200 hover:bg-emerald-400/25 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              YENİ BÖLÜM TASARLA
            </button>
          </div>

          {customLevels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center text-sm text-slate-400">
              Henüz kayıtlı özel bölümün yok. <strong>Level Editor</strong> ile kendi bölümünü oluşturup hemen oynayabilirsin!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {customLevels.map((lvl) => {
                const prog = progressMap[lvl.id] || {
                  bestPercent: 0,
                  practiceBestPercent: 0,
                  attempts: 0,
                  completed: false,
                };
                return (
                  <div
                    key={lvl.id}
                    className="flex flex-col justify-between rounded-2xl border border-emerald-400/25 bg-[#0a1426]/90 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          ÖZEL BÖLÜM
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onEditCustomLevel(lvl)}
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-cyan-400/20 hover:text-cyan-200 transition cursor-pointer"
                            title="Editörde Düzenle"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteCustomLevel(lvl.id)}
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-pink-500/20 hover:text-pink-300 transition cursor-pointer"
                            title="Bölümü Sil"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="mt-2 font-display text-lg font-bold text-white truncate">
                        {lvl.name}
                      </h4>
                      <div className="mt-2 flex items-center gap-3 text-xs text-slate-300">
                        <span>{lvl.bpm} BPM</span>
                        <span>·</span>
                        <span>{lvl.obstacles.length} nesne</span>
                        <span>·</span>
                        <span className="text-cyan-300">%{prog.bestPercent}</span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => onSelectLevel(lvl, false)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-2 font-display text-xs font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-slate-950" />
                        OYNA
                      </button>
                      <button
                        onClick={() => onSelectLevel(lvl, true)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-2 font-display text-xs font-bold text-emerald-300 hover:bg-emerald-400/20 transition cursor-pointer"
                      >
                        <Diamond className="h-3 w-3 fill-emerald-400" />
                        PRATİK
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
