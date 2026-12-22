import { X } from 'lucide-react';
import type { CubePattern, PlayerCustomization } from '../types/game';
import { CubePreview } from './CubePreview';

const PRIMARY_COLORS = [
  '#00f0ff',
  '#10ff88',
  '#ffe600',
  '#ff2a85',
  '#b94dff',
  '#ff7b00',
  '#38bdf8',
  '#ffffff',
];

const SECONDARY_COLORS = [
  '#ff2a85',
  '#00f0ff',
  '#ffffff',
  '#ffe600',
  '#10ff88',
  '#b94dff',
  '#ff3838',
  '#090b18',
];

const PATTERNS: { id: CubePattern; label: string }[] = [
  { id: 'classic', label: 'Klasik' },
  { id: 'core', label: 'Çekirdek' },
  { id: 'cross', label: 'Haç' },
  { id: 'cyber', label: 'Siber' },
  { id: 'eye', label: 'Göz' },
  { id: 'star', label: 'Yıldız' },
  { id: 'smiley', label: 'Gülen Yüz' },
  { id: 'bot_eyes', label: '2 Gözlü Robot' },
  { id: 'tnt', label: 'TNT' },
];

interface CustomizeModalProps {
  custom: PlayerCustomization;
  onChange: (next: PlayerCustomization) => void;
  onClose: () => void;
}

export function CustomizeModal({ custom, onChange, onClose }: CustomizeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-xl rounded-2xl border border-cyan-400/30 bg-[#0b0e24]/95 p-6 shadow-2xl neon-box-cyan">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-2xl font-bold tracking-wider text-cyan-300 neon-text-cyan">
          KARAKTER ÖZELLEŞTİRME
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Küpünün renklerini ve iç desenini seç — tercihlerin tarayıcında kaydedilir.
        </p>

        {/* Live Preview */}
        <div className="my-5 flex items-center justify-center rounded-xl border border-white/10 bg-[#060818] py-4">
          <CubePreview custom={custom} size={86} animate />
        </div>

        {/* Primary Color */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-slate-300 mb-2">
              Ana Renk
            </label>
            <div className="flex flex-wrap gap-2.5">
              {PRIMARY_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => onChange({ ...custom, primaryColor: color })}
                  className={`h-9 w-9 rounded-lg border-2 transition-transform hover:scale-110 ${
                    custom.primaryColor === color
                      ? 'border-white scale-110 ring-2 ring-cyan-400'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Ana renk ${color}`}
                />
              ))}
            </div>
          </div>

          {/* Secondary Color */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-slate-300 mb-2">
              İç Desen Rengi
            </label>
            <div className="flex flex-wrap gap-2.5">
              {SECONDARY_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => onChange({ ...custom, secondaryColor: color })}
                  className={`h-9 w-9 rounded-lg border-2 transition-transform hover:scale-110 ${
                    custom.secondaryColor === color
                      ? 'border-white scale-110 ring-2 ring-pink-400'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`İkincil renk ${color}`}
                />
              ))}
            </div>
          </div>

          {/* Inner Pattern */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-widest text-slate-300 mb-2">
              İç Desen
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {PATTERNS.map((pat) => {
                const active = custom.pattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    onClick={() => onChange({ ...custom, pattern: pat.id })}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200 neon-box-cyan'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 font-display text-sm font-bold tracking-wider text-slate-950 hover:brightness-110 transition cursor-pointer"
          >
            KAYDET VE DÖN
          </button>
        </div>
      </div>
    </div>
  );
}
