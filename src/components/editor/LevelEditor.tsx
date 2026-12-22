import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FilePlus2,
  Flag,
  FolderOpen,
  Grid3X3,
  MousePointer2,
  Play,
  RefreshCw,
  Save,
  Sliders,
  Trash2,
  Undo2,
  Upload,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getSavedAuthorName,
  publishCommunityLevel,
} from '../../storage/communityLevels';
import {
  deleteCustomLevel,
  loadCustomLevels,
  saveCustomLevel,
} from '../../storage/customLevels';
import { LEVELS } from '../../levels';
import type {
  GameMode,
  LevelData,
  LevelObject,
  ObstacleType,
  PlayerCustomization,
} from '../../types/game';
import { createDefaultCustomLevel, THEME_PRESETS } from '../../utils/levelSchema';
import { GameView } from '../GameView';
import {
  type EditorTool,
  getDefaultSizeForType,
  renderEditorCanvas,
  screenToGridCell,
} from './editorRenderer';
import { JsonExportModal, JsonImportModal } from './JsonModals';

interface PaletteItem {
  tool: EditorTool;
  label: string;
  badgeColor: string;
  short: string;
}

const PALETTE_ITEMS: PaletteItem[] = [
  { tool: 'select', label: 'Seç / Düzenle', badgeColor: '#94a3b8', short: 'SEL' },
  { tool: 'block', label: 'Blok', badgeColor: '#00f0ff', short: 'BLK' },
  { tool: 'platform', label: 'Platform (3x1)', badgeColor: '#38bdf8', short: 'PLT' },
  { tool: 'slope_up', label: 'Eğim Yukarı /', badgeColor: '#22d3ee', short: 'SL/' },
  { tool: 'slope_down', label: 'Eğim Aşağı \\', badgeColor: '#0ea5e9', short: 'SL\\' },
  { tool: 'slope_up_ceil', label: 'Tavan Eğim \\', badgeColor: '#818cf8', short: 'TC\\' },
  { tool: 'slope_down_ceil', label: 'Tavan Eğim /', badgeColor: '#a78bfa', short: 'TC/' },
  { tool: 'spike', label: 'Diken ▲', badgeColor: '#ff2a85', short: 'SPK' },
  { tool: 'spike_down', label: 'Ters Diken ▼', badgeColor: '#fb7185', short: 'INV' },
  { tool: 'pad_yellow', label: 'Sarı Rampa', badgeColor: '#ffe600', short: 'PAD' },
  { tool: 'pad_pink', label: 'Pembe Rampa', badgeColor: '#ff4fd8', short: 'PPD' },
  { tool: 'pad_red', label: 'Kırmızı Rampa', badgeColor: '#ff2a2a', short: 'RPD' },
  { tool: 'pad_blue', label: 'Mavi Rampa', badgeColor: '#00d4ff', short: 'BPD' },
  { tool: 'orb_yellow', label: 'Sarı Küre', badgeColor: '#facc15', short: 'ORB' },
  { tool: 'orb_pink', label: 'Pembe Küre', badgeColor: '#f472b6', short: 'POB' },
  { tool: 'orb_red', label: 'Kırmızı Küre', badgeColor: '#ff2a2a', short: 'ROB' },
  { tool: 'orb_blue', label: 'Mavi Küre', badgeColor: '#00d4ff', short: 'BOB' },
  { tool: 'orb_green', label: 'Yeşil Küre', badgeColor: '#22ff66', short: 'GOB' },
  { tool: 'orb_black', label: 'Siyah Küre', badgeColor: '#a855f7', short: 'KOB' },
  { tool: 'portal_cube', label: 'Küp Portalı', badgeColor: '#10ff88', short: 'CUB' },
  { tool: 'portal_ship', label: 'Gemi Portalı', badgeColor: '#ff38b8', short: 'SHP' },
  { tool: 'portal_ufo', label: 'UFO Portalı', badgeColor: '#ff9f1c', short: 'UFO' },
  { tool: 'portal_wave', label: 'Wave Portalı', badgeColor: '#00f0ff', short: 'WAV' },
  { tool: 'portal_ball', label: 'Ball Portalı', badgeColor: '#ff4fd8', short: 'BAL' },
  { tool: 'portal_robot', label: 'Robot Portalı', badgeColor: '#e2e8f0', short: 'RBT' },
  { tool: 'portal_spider', label: 'Spider Portalı', badgeColor: '#b94dff', short: 'SPD' },
  { tool: 'portal_gravity_invert', label: 'Ters Yerçekimi', badgeColor: '#ffe600', short: 'GR▲' },
  { tool: 'portal_gravity_normal', label: 'Norm. Yerçekimi', badgeColor: '#00d4ff', short: 'GR▼' },
  { tool: 'portal_mini', label: 'Mini Mod Portalı', badgeColor: '#ff4fd8', short: 'MIN' },
  { tool: 'portal_normal_size', label: 'Normal Boyut', badgeColor: '#10ff88', short: 'NRM' },
  { tool: 'portal_dual', label: 'Dual Portalı (2x)', badgeColor: '#ff8c00', short: 'DUAL' },
  { tool: 'portal_single', label: 'Tekli Portal (1P)', badgeColor: '#38bdf8', short: '1P' },
  { tool: 'portal_speed_05', label: '0.5x Yavaş Hız', badgeColor: '#ff9f1c', short: '0.5x' },
  { tool: 'portal_speed_1', label: '1x Normal Hız', badgeColor: '#38bdf8', short: '1x' },
  { tool: 'portal_speed_2', label: '2x Hız Portalı', badgeColor: '#10ff88', short: '2x' },
  { tool: 'portal_speed_3', label: '3x Hız Portalı', badgeColor: '#ff4fd8', short: '3x' },
  { tool: 'portal_speed_4', label: '4x Hız Portalı', badgeColor: '#ff2a55', short: '4x' },
  { tool: 'portal_speed_5', label: '⚡ 5x Hiper Hız', badgeColor: '#ffe600', short: '5X' },
  { tool: 'trigger_move', label: 'Hareket Tetikleyici', badgeColor: '#ff9100', short: 'MOV' },
  { tool: 'trigger_random', label: 'Rastgele Olay', badgeColor: '#c084fc', short: 'RND' },
  { tool: 'start_marker', label: 'Test Başlangıç X', badgeColor: '#10ff88', short: 'STX' },
  { tool: 'finish', label: 'Bitiş Çizgisi', badgeColor: '#34d399', short: 'END' },
];

function flipObstacleType(type: ObstacleType): ObstacleType {
  switch (type) {
    case 'spike':
      return 'spike_down';
    case 'spike_down':
      return 'spike';
    case 'slope_up':
      return 'slope_down';
    case 'slope_down':
      return 'slope_up_ceil';
    case 'slope_up_ceil':
      return 'slope_down_ceil';
    case 'slope_down_ceil':
      return 'slope_up';
    case 'portal_ship':
      return 'portal_cube';
    case 'portal_cube':
      return 'portal_ufo';
    case 'portal_ufo':
      return 'portal_wave';
    case 'portal_wave':
      return 'portal_ball';
    case 'portal_ball':
      return 'portal_robot';
    case 'portal_robot':
      return 'portal_spider';
    case 'portal_spider':
      return 'portal_ship';
    case 'portal_gravity_invert':
      return 'portal_gravity_normal';
    case 'portal_gravity_normal':
      return 'portal_gravity_invert';
    case 'portal_mini':
      return 'portal_normal_size';
    case 'portal_normal_size':
      return 'portal_mini';
    case 'portal_dual':
      return 'portal_single';
    case 'portal_single':
      return 'portal_dual';
    case 'portal_speed_05':
      return 'portal_speed_1';
    case 'portal_speed_1':
      return 'portal_speed_2';
    case 'portal_speed_2':
      return 'portal_speed_3';
    case 'portal_speed_3':
      return 'portal_speed_4';
    case 'portal_speed_4':
      return 'portal_speed_5';
    case 'portal_speed_5':
      return 'portal_speed_05';
    case 'pad_yellow':
      return 'pad_pink';
    case 'pad_pink':
      return 'pad_red';
    case 'pad_red':
      return 'pad_blue';
    case 'pad_blue':
      return 'pad_yellow';
    case 'orb_yellow':
      return 'orb_pink';
    case 'orb_pink':
      return 'orb_red';
    case 'orb_red':
      return 'orb_blue';
    case 'orb_blue':
      return 'orb_green';
    case 'orb_green':
      return 'orb_black';
    case 'orb_black':
      return 'orb_yellow';
    default:
      return type;
  }
}

interface LevelEditorProps {
  initialLevel?: LevelData | null;
  custom: PlayerCustomization;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onCustomLevelsChanged: (levels: LevelData[]) => void;
  onPlayImportedLevel: (level: LevelData) => void;
}

export function LevelEditor({
  initialLevel,
  custom,
  muted,
  onToggleMute,
  onBack,
  onCustomLevelsChanged,
  onPlayImportedLevel,
}: LevelEditorProps) {
  const [level, setLevel] = useState<LevelData>(
    () => initialLevel ?? createDefaultCustomLevel()
  );
  const [undoStack, setUndoStack] = useState<LevelData[]>([]);
  const [activeTool, setActiveTool] = useState<EditorTool>('block');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [cameraX, setCameraX] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [showGrid, setShowGrid] = useState(true);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [testStartX, setTestStartX] = useState(0);

  const [rightTab, setRightTab] = useState<'settings' | 'saved'>('settings');
  const [savedLevels, setSavedLevels] = useState<LevelData[]>(() => loadCustomLevels());
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [publishAuthor, setPublishAuthor] = useState(() => getSavedAuthorName());
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Embedded Test Play state
  const [testPlayConfig, setTestPlayConfig] = useState<{ startX: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPaintingRef = useRef(false);
  const strokePushedRef = useRef(false);
  const lastPaintedKeyRef = useRef<string | null>(null);

  const pushUndo = useCallback((snapshot: LevelData) => {
    setUndoStack((prev) => [...prev.slice(-59), snapshot]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setLevel(last);
      setSelectedIndex(null);
      return prev.slice(0, -1);
    });
  }, []);

  const flashToast = useCallback((msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2000);
  }, []);

  const handleSaveLevel = useCallback(
    (targetLevel: LevelData = level) => {
      const updated = saveCustomLevel(targetLevel);
      setSavedLevels(updated);
      onCustomLevelsChanged(updated);
      flashToast('Tarayıcıya kaydedildi!');
    },
    [level, onCustomLevelsChanged, flashToast]
  );

  const findObjectIndexAt = useCallback(
    (gx: number, gy: number, obstacles: LevelObject[]): number => {
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        const w = o.w ?? 1;
        const h = o.h ?? 1;
        if (gx >= o.x && gx < o.x + w && gy >= o.y && gy < o.y + h) {
          return i;
        }
      }
      return -1;
    },
    []
  );

  const placeAtCell = useCallback(
    (gx: number, gy: number, tool: EditorTool, recordUndo: boolean) => {
      if (tool === 'finish') {
        const nextLen = Math.max(30, gx);
        if (recordUndo) pushUndo(level);
        setLevel((prev) => ({ ...prev, length: nextLen }));
        return;
      }
      if (tool === 'start_marker') {
        setTestStartX(Math.max(0, gx));
        return;
      }
      if (tool === 'select') {
        const idx = findObjectIndexAt(gx, gy, level.obstacles);
        setSelectedIndex(idx >= 0 ? idx : null);
        return;
      }

      const key = `${tool}:${gx}:${gy}`;
      if (lastPaintedKeyRef.current === key) return;
      lastPaintedKeyRef.current = key;

      setLevel((prev) => {
        // Avoid exact duplicate at same cell & type
        const exists = prev.obstacles.some(
          (o) => o.type === tool && Math.floor(o.x) === gx && Math.floor(o.y) === gy
        );
        if (exists) return prev;
        if (recordUndo && !strokePushedRef.current) {
          pushUndo(prev);
          strokePushedRef.current = true;
        }
        const sz = getDefaultSizeForType(tool);
        const newObj: LevelObject = {
          type: tool,
          x: gx,
          y: gy,
          ...(sz.w !== 1 ? { w: sz.w } : {}),
          ...(sz.h !== 1 ? { h: sz.h } : {}),
          ...(tool === 'trigger_move'
            ? { groupId: 1, moveX: 0, moveY: 2, moveDuration: 0.45 }
            : {}),
          ...(tool === 'trigger_random'
            ? { randomEvent: 'any', randomChance: 100 }
            : {}),
        };
        const nextObstacles = [...prev.obstacles, newObj];
        setSelectedIndex(nextObstacles.length - 1);
        return { ...prev, obstacles: nextObstacles };
      });
    },
    [level, pushUndo, findObjectIndexAt]
  );

  const deleteAtCell = useCallback(
    (gx: number, gy: number) => {
      setLevel((prev) => {
        const idx = findObjectIndexAt(gx, gy, prev.obstacles);
        if (idx < 0) return prev;
        pushUndo(prev);
        const nextObstacles = prev.obstacles.filter((_, i) => i !== idx);
        setSelectedIndex(null);
        return { ...prev, obstacles: nextObstacles };
      });
    },
    [findObjectIndexAt, pushUndo]
  );

  const deleteSelected = useCallback(() => {
    if (selectedIndex === null) return;
    setLevel((prev) => {
      if (selectedIndex < 0 || selectedIndex >= prev.obstacles.length) return prev;
      pushUndo(prev);
      const next = prev.obstacles.filter((_, i) => i !== selectedIndex);
      setSelectedIndex(null);
      return { ...prev, obstacles: next };
    });
  }, [selectedIndex, pushUndo]);

  const flipSelected = useCallback(() => {
    if (selectedIndex === null) return;
    setLevel((prev) => {
      const target = prev.obstacles[selectedIndex];
      if (!target) return prev;
      const flipped = flipObstacleType(target.type);
      if (flipped === target.type) return prev;
      pushUndo(prev);
      const next = prev.obstacles.map((o, i) =>
        i === selectedIndex ? { ...o, type: flipped } : o
      );
      return { ...prev, obstacles: next };
    });
  }, [selectedIndex, pushUndo]);

  const resizeSelected = useCallback(
    (dw: number, dh: number) => {
      if (selectedIndex === null) return;
      setLevel((prev) => {
        const target = prev.obstacles[selectedIndex];
        if (!target) return prev;
        pushUndo(prev);
        const nextW = Math.max(1, Math.min(20, (target.w ?? 1) + dw));
        const nextH = Math.max(1, Math.min(8, (target.h ?? 1) + dh));
        const next = prev.obstacles.map((o, i) =>
          i === selectedIndex ? { ...o, w: nextW, h: nextH } : o
        );
        return { ...prev, obstacles: next };
      });
    },
    [selectedIndex, pushUndo]
  );

  const updateSelectedProps = useCallback(
    (patch: Partial<LevelObject>) => {
      if (selectedIndex === null) return;
      setLevel((prev) => {
        const target = prev.obstacles[selectedIndex];
        if (!target) return prev;
        pushUndo(prev);
        const next = prev.obstacles.map((o, i) =>
          i === selectedIndex ? { ...o, ...patch } : o
        );
        return { ...prev, obstacles: next };
      });
    },
    [selectedIndex, pushUndo]
  );

  // Keyboard shortcuts (Ctrl+Z, Delete/Backspace, Arrows, F)
  useEffect(() => {
    if (testPlayConfig || showExport || showImport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      } else if (e.code === 'Delete' || e.code === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        flipSelected();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setCameraX((c) => Math.min(level.length + 20, c + 3));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setCameraX((c) => Math.max(0, c - 3));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [testPlayConfig, showExport, showImport, handleUndo, deleteSelected, flipSelected, level.length]);

  // Canvas Rendering Effect
  useEffect(() => {
    if (testPlayConfig) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      renderEditorCanvas({
        ctx,
        width: rect.width,
        height: rect.height,
        level,
        cameraX,
        zoom,
        showGrid,
        selectedIndex,
        hoverCell,
        activeTool,
        testStartX,
      });
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    testPlayConfig,
    level,
    cameraX,
    zoom,
    showGrid,
    selectedIndex,
    hoverCell,
    activeTool,
    testStartX,
  ]);

  // Pointer handlers for Canvas
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cell = screenToGridCell(e.clientX, e.clientY, rect, cameraX, zoom);

    if (e.button === 2) {
      e.preventDefault();
      deleteAtCell(cell.x, cell.y);
      return;
    }

    if (e.button !== 0) return;
    isPaintingRef.current = true;
    strokePushedRef.current = false;
    lastPaintedKeyRef.current = null;
    placeAtCell(cell.x, cell.y, activeTool, true);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cell = screenToGridCell(e.clientX, e.clientY, rect, cameraX, zoom);
    setHoverCell(cell);

    if (isPaintingRef.current && activeTool !== 'select' && activeTool !== 'finish' && activeTool !== 'start_marker') {
      placeAtCell(cell.x, cell.y, activeTool, true);
    }
  };

  const handleCanvasPointerUp = () => {
    isPaintingRef.current = false;
    strokePushedRef.current = false;
    lastPaintedKeyRef.current = null;
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey) {
      e.preventDefault();
      setZoom((z) => Math.max(0.5, Math.min(1.75, Number((z - e.deltaY * 0.001).toFixed(2)))));
    } else {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      setCameraX((c) => Math.max(0, Math.min(level.length + 20, c + delta * 0.025)));
    }
  };

  // Drag-and-Drop from Palette onto Canvas
  const handleDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setHoverCell(screenToGridCell(e.clientX, e.clientY, rect, cameraX, zoom));
  };

  const handleDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const droppedTool = e.dataTransfer.getData('text/plain') as EditorTool;
    const canvas = canvasRef.current;
    if (!canvas || !droppedTool) return;
    const rect = canvas.getBoundingClientRect();
    const cell = screenToGridCell(e.clientX, e.clientY, rect, cameraX, zoom);
    strokePushedRef.current = false;
    lastPaintedKeyRef.current = null;
    setActiveTool(droppedTool);
    placeAtCell(cell.x, cell.y, droppedTool, true);
  };

  const selectedObj =
    selectedIndex !== null ? level.obstacles[selectedIndex] ?? null : null;

  // Embedded Test Play View
  if (testPlayConfig) {
    return (
      <GameView
        key={`test-${level.id}-${testPlayConfig.startX}`}
        level={level}
        custom={custom}
        initialPracticeMode={false}
        initialBestPercent={0}
        muted={muted}
        hasNextLevel={false}
        startX={testPlayConfig.startX}
        isTestPlay
        onToggleMute={onToggleMute}
        onProgress={() => {}}
        onExit={() => setTestPlayConfig(null)}
        onNextLevel={() => setTestPlayConfig(null)}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col bg-[#050819] text-white overflow-hidden select-none">
      {/* TOP TOOLBAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#080d24] px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Menü
          </button>
          <span className="font-display text-sm font-black tracking-wider text-cyan-300 neon-text-cyan hidden sm:inline">
            LEVEL EDITOR
          </span>
          <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300 font-medium truncate max-w-[160px]">
            {level.name}
          </span>
          {saveToast && (
            <span className="rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              {saveToast}
            </span>
          )}
        </div>

        {/* Center Canvas Tools */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Geri Al (Ctrl+Z)"
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40 transition cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Geri Al</span>
          </button>
          <button
            onClick={() => setShowGrid((g) => !g)}
            title="Izgarayı Aç/Kapat"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition cursor-pointer ${
              showGrid
                ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-200'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center rounded-lg border border-white/15 bg-white/5">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Uzaklaştır"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11px] text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Yakınlaştır"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Actions: Save, Publish, Export, Import, Test Play */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleSaveLevel(level)}
            className="flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-3 py-1.5 font-display text-[11px] font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            KAYDET
          </button>
          <button
            onClick={() => {
              setPublishError(null);
              setShowPublish(true);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-purple-400/50 bg-purple-500/20 px-3 py-1.5 font-display text-[11px] font-bold text-purple-200 hover:bg-purple-500/35 transition cursor-pointer"
            title="Online Topluluğa Yükle"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">YAYINLA</span>
          </button>
          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
            title="JSON Dışa Aktar"
          >
            <Download className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden lg:inline">Export</span>
          </button>
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
            title="JSON İçe Aktar"
          >
            <Upload className="h-3.5 w-3.5 text-pink-300" />
            <span className="hidden lg:inline">Import</span>
          </button>
          <button
            onClick={() => setTestPlayConfig({ startX: 0 })}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 px-3.5 py-1.5 font-display text-[11px] font-black text-slate-950 hover:brightness-110 transition cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-slate-950" />
            TEST PLAY
          </button>
          {testStartX > 0 && (
            <button
              onClick={() => setTestPlayConfig({ startX: testStartX })}
              className="flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 font-display text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/30 transition cursor-pointer"
              title="Seçili X konumundan test et"
            >
              <Play className="h-3 w-3 fill-emerald-300" />
              X:{testStartX}
            </button>
          )}
        </div>
      </header>

      {/* MAIN WORKSPACE BODY */}
      <div className="flex flex-1 min-h-0">
        {/* LEFT TOOL PALETTE */}
        <aside className="w-44 sm:w-48 shrink-0 border-r border-white/10 bg-[#070b1e] p-2.5 overflow-y-auto">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-display text-[10px] font-bold uppercase tracking-widest text-slate-400">
              ARAÇ PALETİ
            </span>
            <span className="text-[10px] text-slate-500">Sürükle / Tıkla</span>
          </div>
          <div className="space-y-1.5">
            {PALETTE_ITEMS.map((item) => {
              const active = activeTool === item.tool;
              return (
                <button
                  key={item.tool}
                  draggable={item.tool !== 'select'}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', item.tool);
                    setActiveTool(item.tool);
                  }}
                  onClick={() => setActiveTool(item.tool)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-cyan-400 bg-cyan-400/15 text-white neon-box-cyan'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md font-display text-[9px] font-black text-slate-950"
                    style={{ backgroundColor: item.badgeColor }}
                  >
                    {item.tool === 'select' ? (
                      <MousePointer2 className="h-3.5 w-3.5" />
                    ) : item.tool === 'finish' ? (
                      <Flag className="h-3.5 w-3.5" />
                    ) : (
                      item.short
                    )}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER CANVAS + TIMELINE */}
        <main className="flex flex-1 flex-col min-w-0">
          <div ref={containerRef} className="relative flex-1 min-h-0">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={() => {
                handleCanvasPointerUp();
                setHoverCell(null);
              }}
              onContextMenu={(e) => e.preventDefault()}
              onWheel={handleCanvasWheel}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="h-full w-full block cursor-crosshair"
            />

            {/* Floating Coordinates & Quick Hint */}
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-white/10 bg-black/60 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur">
              <span>
                {hoverCell ? `X: ${hoverCell.x}, Y: ${hoverCell.y}` : 'Canvas üzerine tıkla veya sürükle'}
              </span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">Sağ Tık: Sil · Tekerlek: Kaydır</span>
            </div>

            {/* Selected Object Inspector Pill */}
            {selectedObj && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#090e26]/95 px-3.5 py-2 text-xs shadow-xl backdrop-blur neon-box-cyan">
                <span className="font-display text-[11px] font-bold text-cyan-300">
                  {selectedObj.type}
                </span>
                <span className="text-slate-400">
                  ({selectedObj.x}, {selectedObj.y})
                </span>
                {flipObstacleType(selectedObj.type) !== selectedObj.type && (
                  <button
                    onClick={flipSelected}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Çevir (F)
                  </button>
                )}
                {(selectedObj.type === 'block' ||
                  selectedObj.type === 'platform' ||
                  selectedObj.type === 'slope_up' ||
                  selectedObj.type === 'slope_down' ||
                  selectedObj.type === 'slope_up_ceil' ||
                  selectedObj.type === 'slope_down_ceil') && (
                  <div className="flex items-center gap-1 border-l border-white/15 pl-2">
                    <span className="text-[10px] text-slate-400">W:{selectedObj.w ?? 1}</span>
                    <button
                      onClick={() => resizeSelected(-1, 0)}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() => resizeSelected(1, 0)}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                    <span className="ml-1 text-[10px] text-slate-400">H:{selectedObj.h ?? 1}</span>
                    <button
                      onClick={() => resizeSelected(0, -1)}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() => resizeSelected(0, 1)}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )}
                {/* Group ID (for Move Triggers & target blocks/spikes) */}
                <div className="flex items-center gap-1 border-l border-white/15 pl-2">
                  <span className="text-[10px] text-amber-300 font-bold">
                    G:{selectedObj.groupId ?? 0}
                  </span>
                  <button
                    onClick={() =>
                      updateSelectedProps({
                        groupId: Math.max(
                          selectedObj.type === 'trigger_move' ? 1 : 0,
                          (selectedObj.groupId ?? 0) - 1
                        ) || undefined,
                      })
                    }
                    className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                  >
                    -
                  </button>
                  <button
                    onClick={() =>
                      updateSelectedProps({
                        groupId: Math.min(20, (selectedObj.groupId ?? 0) + 1),
                      })
                    }
                    className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* Move Trigger ΔX, ΔY, Duration controls */}
                {selectedObj.type === 'trigger_move' && (
                  <div className="flex items-center gap-1.5 border-l border-white/15 pl-2">
                    <span className="text-[10px] text-slate-300">ΔX:{selectedObj.moveX ?? 0}</span>
                    <button
                      onClick={() => updateSelectedProps({ moveX: (selectedObj.moveX ?? 0) - 1 })}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() => updateSelectedProps({ moveX: (selectedObj.moveX ?? 0) + 1 })}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                    <span className="text-[10px] text-slate-300 ml-1">ΔY:{selectedObj.moveY ?? 2}</span>
                    <button
                      onClick={() => updateSelectedProps({ moveY: (selectedObj.moveY ?? 2) - 1 })}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() => updateSelectedProps({ moveY: (selectedObj.moveY ?? 2) + 1 })}
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                    <span className="text-[10px] text-slate-300 ml-1">
                      {(selectedObj.moveDuration ?? 0.45).toFixed(2)}s
                    </span>
                    <button
                      onClick={() =>
                        updateSelectedProps({
                          moveDuration: Math.max(
                            0.1,
                            Number(((selectedObj.moveDuration ?? 0.45) - 0.1).toFixed(2))
                          ),
                        })
                      }
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedProps({
                          moveDuration: Math.min(
                            3,
                            Number(((selectedObj.moveDuration ?? 0.45) + 0.1).toFixed(2))
                          ),
                        })
                      }
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )}

                {/* Random Event Trigger controls */}
                {selectedObj.type === 'trigger_random' && (
                  <div className="flex items-center gap-1.5 border-l border-white/15 pl-2">
                    <button
                      onClick={() => {
                        const order = [
                          'any',
                          'gravity',
                          'speed',
                          'mode',
                          'mini',
                          'move_group',
                          'pulse',
                        ] as const;
                        const cur = selectedObj.randomEvent ?? 'any';
                        const next = order[(order.indexOf(cur) + 1) % order.length];
                        updateSelectedProps({
                          randomEvent: next,
                          ...(next === 'move_group' && !selectedObj.groupId ? { groupId: 1 } : {}),
                        });
                      }}
                      className="rounded bg-purple-500/25 border border-purple-400/40 px-2 py-0.5 text-[10px] font-bold text-purple-200 hover:bg-purple-500/40 cursor-pointer"
                      title="Olay Türünü Değiştir"
                    >
                      Olay:{' '}
                      {selectedObj.randomEvent === 'gravity'
                        ? 'Yerçekimi'
                        : selectedObj.randomEvent === 'speed'
                          ? 'Hız'
                          : selectedObj.randomEvent === 'mode'
                            ? 'Mod'
                            : selectedObj.randomEvent === 'mini'
                              ? 'Mini'
                              : selectedObj.randomEvent === 'move_group'
                                ? 'Grup Hareket'
                                : selectedObj.randomEvent === 'pulse'
                                  ? 'Şok'
                                  : 'Tümü'}
                    </button>
                    <span className="text-[10px] text-purple-300 font-bold">
                      %{selectedObj.randomChance ?? 100}
                    </span>
                    <button
                      onClick={() =>
                        updateSelectedProps({
                          randomChance: Math.max(10, (selectedObj.randomChance ?? 100) - 10),
                        })
                      }
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      onClick={() =>
                        updateSelectedProps({
                          randomChance: Math.min(100, (selectedObj.randomChance ?? 100) + 10),
                        })
                      }
                      className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                )}

                <button
                  onClick={deleteSelected}
                  className="flex items-center gap-1 rounded-lg border border-pink-400/40 bg-pink-500/20 px-2.5 py-1 text-[11px] font-bold text-pink-200 hover:bg-pink-500/30 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Sil
                </button>
              </div>
            )}
          </div>

          {/* BOTTOM TIMELINE SCRUBBER */}
          <div className="flex items-center gap-3 border-t border-white/10 bg-[#080d24] px-4 py-2">
            <button
              onClick={() => setCameraX((c) => Math.max(0, c - 10))}
              className="rounded-md border border-white/15 bg-white/5 p-1 text-slate-300 hover:bg-white/15 cursor-pointer"
              aria-label="Sola Kaydır"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-[11px] text-slate-400 w-16">
              X: {Math.round(cameraX)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(40, level.length + 10)}
              step={1}
              value={Math.round(cameraX)}
              onChange={(e) => setCameraX(Number(e.target.value))}
              className="flex-1 accent-cyan-400 cursor-pointer"
            />
            <span className="font-mono text-[11px] text-slate-400 w-24 text-right">
              {level.obstacles.length} nesne
            </span>
            <button
              onClick={() => setCameraX((c) => Math.min(level.length + 10, c + 10))}
              className="rounded-md border border-white/15 bg-white/5 p-1 text-slate-300 hover:bg-white/15 cursor-pointer"
              aria-label="Sağa Kaydır"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </main>

        {/* RIGHT INSPECTOR / SETTINGS & SAVED LEVELS */}
        <aside className="w-64 shrink-0 border-l border-white/10 bg-[#070b1e] flex flex-col">
          <div className="grid grid-cols-2 border-b border-white/10">
            <button
              onClick={() => setRightTab('settings')}
              className={`flex items-center justify-center gap-1.5 py-2.5 font-display text-[11px] font-bold transition cursor-pointer ${
                rightTab === 'settings'
                  ? 'border-b-2 border-cyan-400 text-cyan-300 bg-cyan-400/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              AYARLAR
            </button>
            <button
              onClick={() => setRightTab('saved')}
              className={`flex items-center justify-center gap-1.5 py-2.5 font-display text-[11px] font-bold transition cursor-pointer ${
                rightTab === 'saved'
                  ? 'border-b-2 border-pink-400 text-pink-300 bg-pink-400/5'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              KAYITLAR ({savedLevels.length})
            </button>
          </div>

          {rightTab === 'settings' ? (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Bölüm Adı
                </label>
                <input
                  type="text"
                  value={level.name}
                  onChange={(e) => setLevel((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-[#050816] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  <span>Tempo (BPM)</span>
                  <span className="font-display text-cyan-300">{level.bpm} BPM</span>
                </div>
                <input
                  type="range"
                  min={90}
                  max={180}
                  step={2}
                  value={level.bpm}
                  onChange={(e) =>
                    setLevel((prev) => ({ ...prev, bpm: Number(e.target.value) }))
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  <span>Bölüm Uzunluğu</span>
                  <span className="font-mono text-emerald-300">{level.length} kare</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={1500}
                  step={10}
                  value={level.length}
                  onChange={(e) =>
                    setLevel((prev) => ({ ...prev, length: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Zorluk Seviyesi
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {(['Kolay', 'Orta', 'Zor', 'Extreme'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setLevel((prev) => ({ ...prev, difficulty: diff }))}
                      className={`rounded-lg border py-1 text-[10px] font-bold transition cursor-pointer ${
                        level.difficulty === diff
                          ? diff === 'Extreme'
                            ? 'border-red-500 bg-red-600/30 text-red-200'
                            : 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Başlangıç Modu
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['cube', 'KÜP'],
                      ['ship', 'GEMİ'],
                      ['ufo', 'UFO'],
                      ['wave', 'WAVE'],
                      ['ball', 'BALL'],
                      ['robot', 'ROBOT'],
                      ['spider', 'SPIDER'],
                    ] as [GameMode, string][]
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      onClick={() => setLevel((prev) => ({ ...prev, startMode: m }))}
                      className={`rounded-lg border py-1.5 font-display text-[10px] font-bold transition cursor-pointer ${
                        (level.startMode ?? 'cube') === m
                          ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Tavan Ayarı
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setLevel((prev) => ({ ...prev, ceilingMode: 'ceiling' }))}
                    className={`rounded-lg border py-1.5 text-[10px] font-bold transition cursor-pointer ${
                      (level.ceilingMode ?? 'ceiling') === 'ceiling'
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    Tavanlı (Klasik)
                  </button>
                  <button
                    onClick={() => setLevel((prev) => ({ ...prev, ceilingMode: 'no_ceiling' }))}
                    className={`rounded-lg border py-1.5 text-[10px] font-bold transition cursor-pointer ${
                      level.ceilingMode === 'no_ceiling'
                        ? 'border-red-400 bg-red-500/25 text-red-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                    title="Yukarıya çok çıkabilirsin ama en üstteki diken platformuna değersen ölürsün"
                  >
                    Tavansız (▲ Diken)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Müzik Sentezi
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['synthwave', 'cyberpunk', 'hyperspace', 'every_end', 'code_red'] as const).map((th) => (
                    <button
                      key={th}
                      onClick={() => setLevel((prev) => ({ ...prev, musicTheme: th }))}
                      className={`rounded-lg border py-1.5 text-[10px] font-semibold transition cursor-pointer ${
                        level.musicTheme === th
                          ? 'border-pink-400 bg-pink-400/20 text-pink-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {th === 'synthwave'
                        ? 'Synth'
                        : th === 'cyberpunk'
                          ? 'Cyber'
                          : th === 'hyperspace'
                            ? 'Hyper'
                            : th === 'every_end'
                              ? 'Every End'
                              : 'Code Red'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Arka Plan Teması
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = level.colorStops[0]?.accent === preset.preview;
                    return (
                      <button
                        key={preset.id}
                        title={preset.name}
                        onClick={() =>
                          setLevel((prev) => ({ ...prev, colorStops: preset.colorStops }))
                        }
                        className={`h-7 rounded-lg border-2 transition cursor-pointer ${
                          active ? 'border-white scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: preset.preview }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                <button
                  onClick={() => {
                    pushUndo(level);
                    setLevel((prev) => ({ ...prev, obstacles: [] }));
                    setSelectedIndex(null);
                  }}
                  className="w-full rounded-lg border border-pink-400/30 bg-pink-500/10 py-2 text-xs font-semibold text-pink-200 hover:bg-pink-500/20 transition cursor-pointer"
                >
                  Tüm Nesneleri Temizle
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
              <button
                onClick={() => {
                  const fresh = createDefaultCustomLevel();
                  setLevel(fresh);
                  setUndoStack([]);
                  setSelectedIndex(null);
                  setCameraX(0);
                  setTestStartX(0);
                  flashToast('Yeni boş bölüm oluşturuldu');
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/15 py-2 font-display text-[11px] font-bold text-cyan-200 hover:bg-cyan-400/25 transition cursor-pointer"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                YENİ BÖLÜM
              </button>

              {savedLevels.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Henüz kayıtlı özel bölüm yok. Üstteki KAYDET butonuyla kaydedebilirsin.
                </p>
              ) : (
                savedLevels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-xs font-bold text-white truncate max-w-[140px]">
                          {lvl.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {lvl.bpm} BPM · {lvl.obstacles.length} nesne
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const next = deleteCustomLevel(lvl.id);
                          setSavedLevels(next);
                          onCustomLevelsChanged(next);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-pink-500/20 hover:text-pink-300 cursor-pointer"
                        aria-label="Sil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          setLevel(lvl);
                          setUndoStack([]);
                          setSelectedIndex(null);
                          setCameraX(0);
                          flashToast('Bölüm yüklendi');
                        }}
                        className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/20 cursor-pointer"
                      >
                        DÜZENLE
                      </button>
                      <button
                        onClick={() => onPlayImportedLevel(lvl)}
                        className="rounded-lg bg-emerald-400/20 border border-emerald-400/40 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-400/30 cursor-pointer"
                      >
                        OYNA
                      </button>
                    </div>
                  </div>
                ))
              )}

              <div className="pt-3 mt-3 border-t border-white/10 space-y-2">
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-cyan-300">
                  Ana Bölümlerden Kopyala
                </div>
                {LEVELS.map((builtIn) => (
                  <div
                    key={builtIn.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-[11px] font-bold text-white truncate">
                        {builtIn.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {builtIn.bpm} BPM · {builtIn.obstacles.length} nesne
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        pushUndo(level);
                        const cloned: LevelData = {
                          ...builtIn,
                          id: `custom-${Date.now()}`,
                          name: `${builtIn.name} (Kopya)`,
                          subtitle: `${builtIn.name} bölümünden kopyalandı`,
                          colorStops: builtIn.colorStops.map((s) => ({ ...s })),
                          obstacles: builtIn.obstacles.map((o) => ({ ...o })),
                          isCustom: true,
                        };
                        setLevel(cloned);
                        setSelectedIndex(null);
                        setCameraX(0);
                        setTestStartX(0);
                        flashToast(`${builtIn.name} editöre kopyalandı!`);
                      }}
                      className="shrink-0 flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-400/15 px-2 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/30 cursor-pointer"
                      title="Editöre Kopyala"
                    >
                      <Copy className="h-3 w-3" />
                      KOPYALA
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* JSON EXPORT / IMPORT & PUBLISH MODALS */}
      {showPublish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-purple-400/40 bg-[#0b0e24]/95 p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-black text-purple-300 flex items-center gap-2">
              <UploadCloud className="h-5 w-5" />
              ONLİNE YAYINLA
            </h3>
            <p className="text-xs text-slate-400">
              <strong>{level.name}</strong> bölümünü diğer oyuncuların arayıp oynayabilmesi için
              online topluluğa yükle.
            </p>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Oyuncu Adın
              </label>
              <input
                type="text"
                maxLength={24}
                value={publishAuthor}
                onChange={(e) => setPublishAuthor(e.target.value)}
                placeholder="Örn: zekai19"
                className="w-full rounded-xl border border-white/15 bg-[#050819] px-3 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
              />
            </div>
            {publishError && (
              <div className="rounded-xl border border-red-500/50 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {publishError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowPublish(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                İptal
              </button>
              <button
                disabled={publishing}
                onClick={async () => {
                  const cleanAuthor = publishAuthor.trim();
                  if (cleanAuthor.length < 2) {
                    setPublishError('Lütfen en az 2 karakterlik bir oyuncu adı girin.');
                    return;
                  }
                  setPublishError(null);
                  setPublishing(true);
                  const res = await publishCommunityLevel(cleanAuthor, level);
                  setPublishing(false);
                  if (!res.ok) {
                    setPublishError(res.error || 'Yükleme başarısız.');
                    return;
                  }
                  setShowPublish(false);
                  flashToast('Bölüm online topluluğa yayınlandı!');
                }}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 px-5 py-2 font-display text-xs font-black text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {publishing ? 'YÜKLENİYOR...' : 'YAYINLA'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showExport && (
        <JsonExportModal level={level} onClose={() => setShowExport(false)} />
      )}
      {showImport && (
        <JsonImportModal
          onImportToEditor={(imported) => {
            pushUndo(level);
            setLevel(imported);
            setSelectedIndex(null);
            setCameraX(0);
            setShowImport(false);
            flashToast('JSON editöre yüklendi!');
          }}
          onImportAndPlay={(imported) => {
            const updated = saveCustomLevel(imported);
            setSavedLevels(updated);
            onCustomLevelsChanged(updated);
            setShowImport(false);
            onPlayImportedLevel(imported);
          }}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  );
}
