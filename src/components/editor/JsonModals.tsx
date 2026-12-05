import { useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Download, Play, Upload, X } from 'lucide-react';
import type { LevelData } from '../../types/game';
import { validateLevelJson } from '../../utils/levelSchema';

interface JsonExportModalProps {
  level: LevelData;
  onClose: () => void;
}

export function JsonExportModal({ level, onClose }: JsonExportModalProps) {
  const [copied, setCopied] = useState(false);
  const formatted = JSON.stringify(level, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback
    }
  };

  const handleDownload = () => {
    const slug = level.name
      .toLowerCase()
      .replace(/[^a-z0-9ğüşıöç]+/gi, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([formatted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'neon-dash-level'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl rounded-2xl border border-cyan-400/35 bg-[#0a0e24]/95 p-6 neon-box-cyan">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="font-display text-xl font-bold text-cyan-300">JSON DIŞA AKTAR</h3>
        <p className="mt-1 text-xs text-slate-400">
          Bu bölümü panoya kopyalayabilir veya <code>.json</code> dosyası olarak indirebilirsin.
        </p>

        <textarea
          readOnly
          value={formatted}
          className="mt-4 h-72 w-full rounded-xl border border-white/15 bg-[#050714] p-3 font-mono text-xs text-cyan-100 focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-2.5 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
            {copied ? 'KOPYALANDI!' : 'PANOYA KOPYALA'}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 font-display text-xs font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
          >
            <Download className="h-4 w-4" />
            .JSON İNDİR
          </button>
        </div>
      </div>
    </div>
  );
}

interface JsonImportModalProps {
  onImportToEditor: (level: LevelData) => void;
  onImportAndPlay: (level: LevelData) => void;
  onClose: () => void;
}

export function JsonImportModal({
  onImportToEditor,
  onImportAndPlay,
  onClose,
}: JsonImportModalProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setText(content);
      setError(null);
    };
    reader.readAsText(file);
  };

  const handleValidate = (mode: 'editor' | 'play') => {
    const res = validateLevelJson(text);
    if (!res.ok || !res.data) {
      setError(res.error || 'Bilinmeyen doğrulama hatası.');
      return;
    }
    setError(null);
    if (mode === 'editor') {
      onImportToEditor(res.data);
    } else {
      onImportAndPlay(res.data);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-2xl rounded-2xl border border-pink-400/35 bg-[#0a0e24]/95 p-6 neon-box-pink">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="font-display text-xl font-bold text-pink-300">JSON İÇE AKTAR</h3>
        <p className="mt-1 text-xs text-slate-400">
          Bölüm JSON metnini yapıştır veya <code>.json</code> dosyası seç. Şema doğrulaması otomatik yapılır.
        </p>

        <div className="mt-3 flex items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
          >
            <Upload className="h-4 w-4 text-cyan-300" />
            .JSON DOSYASI SEÇ
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          placeholder='{"name": "Özel Bölümüm", "bpm": 128, "length": 150, "obstacles": [...]}'
          className="mt-3 h-64 w-full rounded-xl border border-white/15 bg-[#050714] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-pink-400 focus:outline-none"
        />

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            onClick={() => handleValidate('editor')}
            className="rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-2.5 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
          >
            EDİTÖRE YÜKLE
          </button>
          <button
            onClick={() => handleValidate('play')}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 font-display text-xs font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            KAYDET VE HEMEN OYNA
          </button>
        </div>
      </div>
    </div>
  );
}
