import { useCallback, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CommunityLevels } from './components/CommunityLevels';
import { CustomizeModal } from './components/CustomizeModal';
import { LevelEditor } from './components/editor/LevelEditor';
import { GameView } from './components/GameView';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { LEVELS } from './levels';
import { deleteCustomLevel, loadCustomLevels } from './storage/customLevels';
import {
  getLevelProgress,
  loadAllProgress,
  loadCustomization,
  saveCustomization,
  updateLevelProgress,
} from './storage/progress';
import type { LevelData, PlayerCustomization } from './types/game';

type Screen = 'menu' | 'levels' | 'community' | 'game' | 'editor';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [custom, setCustom] = useState<PlayerCustomization>(() => loadCustomization());
  const [showCustomize, setShowCustomize] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progressMap, setProgressMap] = useState(() => loadAllProgress());
  const [customLevels, setCustomLevels] = useState<LevelData[]>(() => loadCustomLevels());

  const [activeLevel, setActiveLevel] = useState<LevelData>(LEVELS[0]);
  const [editingLevel, setEditingLevel] = useState<LevelData | null>(null);
  const [practiceMode, setPracticeMode] = useState(false);
  const [returnScreen, setReturnScreen] = useState<'levels' | 'community'>('levels');

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);

  const handleUpdateCustom = useCallback((next: PlayerCustomization) => {
    setCustom(next);
    saveCustomization(next);
  }, []);

  const handleSelectLevel = useCallback(
    (level: LevelData, practice: boolean, from: 'levels' | 'community' = 'levels') => {
      soundEngine.unlock();
      setActiveLevel(level);
      setPracticeMode(practice);
      setReturnScreen(from);
      updateLevelProgress(level.id, 0, practice, true);
      setProgressMap(loadAllProgress());
      setScreen('game');
    },
    []
  );

  const handleProgress = useCallback(
    (percent: number, practice: boolean, incrementAttempt = false) => {
      const prev = getLevelProgress(activeLevel.id);
      const changed =
        incrementAttempt ||
        (practice ? percent > prev.practiceBestPercent : percent > prev.bestPercent);
      if (!changed) return;
      updateLevelProgress(activeLevel.id, percent, practice, incrementAttempt);
      setProgressMap(loadAllProgress());
    },
    [activeLevel.id]
  );

  const builtInIndex = LEVELS.findIndex((l) => l.id === activeLevel.id);
  const hasNextLevel = builtInIndex >= 0 && builtInIndex + 1 < LEVELS.length;

  const handleNextLevel = useCallback(() => {
    if (builtInIndex >= 0 && builtInIndex + 1 < LEVELS.length) {
      const next = LEVELS[builtInIndex + 1];
      setActiveLevel(next);
      updateLevelProgress(next.id, 0, practiceMode, true);
      setProgressMap(loadAllProgress());
    } else {
      setScreen('levels');
    }
  }, [builtInIndex, practiceMode]);

  const handleOpenEditor = useCallback((levelToEdit: LevelData | null = null) => {
    soundEngine.unlock();
    setEditingLevel(levelToEdit);
    setScreen('editor');
  }, []);

  const handleCloneToEditor = useCallback((source: LevelData) => {
    soundEngine.unlock();
    const cloned: LevelData = {
      ...source,
      id: `custom-${Date.now()}`,
      name: `${source.name} (Kopya)`,
      subtitle: `${source.name} bölümünden kopyalandı`,
      colorStops: source.colorStops.map((s) => ({ ...s })),
      obstacles: source.obstacles.map((o) => ({ ...o })),
      isCustom: true,
    };
    setEditingLevel(cloned);
    setScreen('editor');
  }, []);

  const handleDeleteCustomLevel = useCallback((levelId: string) => {
    const next = deleteCustomLevel(levelId);
    setCustomLevels(next);
  }, []);

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          custom={custom}
          muted={muted}
          totalLevelsCount={LEVELS.length}
          featuredModeLevels={[LEVELS[LEVELS.length - 1], ...LEVELS.slice(5, LEVELS.length - 1)]}
          onToggleMute={handleToggleMute}
          onPlay={() => {
            soundEngine.unlock();
            setScreen('levels');
          }}
          onQuickPlayLevel={(lvl) => handleSelectLevel(lvl, false)}
          onCloneToEditor={handleCloneToEditor}
          onOpenCustomize={() => setShowCustomize(true)}
          onOpenEditor={() => handleOpenEditor(null)}
          onOpenCommunity={() => {
            soundEngine.unlock();
            setScreen('community');
          }}
        />
      )}

      {screen === 'community' && (
        <CommunityLevels
          customLevels={customLevels}
          onPlayLevel={(lvl, practice) => handleSelectLevel(lvl, practice, 'community')}
          onCloneToEditor={handleCloneToEditor}
          onOpenEditor={() => handleOpenEditor(null)}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'levels' && (
        <LevelSelect
          levels={LEVELS}
          customLevels={customLevels}
          progressMap={progressMap}
          onSelectLevel={handleSelectLevel}
          onCloneToEditor={handleCloneToEditor}
          onEditCustomLevel={(lvl) => handleOpenEditor(lvl)}
          onDeleteCustomLevel={handleDeleteCustomLevel}
          onOpenEditor={() => handleOpenEditor(null)}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'editor' && (
        <LevelEditor
          initialLevel={editingLevel}
          custom={custom}
          muted={muted}
          onToggleMute={handleToggleMute}
          onBack={() => setScreen('menu')}
          onCustomLevelsChanged={(updated) => setCustomLevels(updated)}
          onPlayImportedLevel={(lvl) => handleSelectLevel(lvl, false)}
        />
      )}

      {screen === 'game' && (
        <GameView
          key={`${activeLevel.id}-${practiceMode}`}
          level={activeLevel}
          custom={custom}
          initialPracticeMode={practiceMode}
          initialBestPercent={
            practiceMode
              ? getLevelProgress(activeLevel.id).practiceBestPercent
              : getLevelProgress(activeLevel.id).bestPercent
          }
          muted={muted}
          hasNextLevel={hasNextLevel}
          onToggleMute={handleToggleMute}
          onProgress={handleProgress}
          onExit={() => setScreen(returnScreen)}
          onNextLevel={handleNextLevel}
        />
      )}

      {showCustomize && (
        <CustomizeModal
          custom={custom}
          onChange={handleUpdateCustom}
          onClose={() => setShowCustomize(false)}
        />
      )}
    </>
  );
}
