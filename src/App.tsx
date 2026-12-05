import { useCallback, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CustomizeModal } from './components/CustomizeModal';
import { GameView } from './components/GameView';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { LEVELS } from './levels';
import {
  getLevelProgress,
  loadAllProgress,
  loadCustomization,
  saveCustomization,
  updateLevelProgress,
} from './storage/progress';
import type { LevelData, PlayerCustomization } from './types/game';

type Screen = 'menu' | 'levels' | 'game';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [custom, setCustom] = useState<PlayerCustomization>(() => loadCustomization());
  const [showCustomize, setShowCustomize] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progressMap, setProgressMap] = useState(() => loadAllProgress());

  const [activeLevelIndex, setActiveLevelIndex] = useState(0);
  const [practiceMode, setPracticeMode] = useState(false);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);

  const handleUpdateCustom = useCallback((next: PlayerCustomization) => {
    setCustom(next);
    saveCustomization(next);
  }, []);

  const handleSelectLevel = useCallback((level: LevelData, practice: boolean) => {
    soundEngine.unlock();
    const idx = LEVELS.findIndex((l) => l.id === level.id);
    setActiveLevelIndex(idx >= 0 ? idx : 0);
    setPracticeMode(practice);
    updateLevelProgress(level.id, 0, practice, true);
    setProgressMap(loadAllProgress());
    setScreen('game');
  }, []);

  const activeLevel = LEVELS[activeLevelIndex] || LEVELS[0];

  const handleProgress = useCallback(
    (percent: number, practice: boolean, incrementAttempt = false) => {
      updateLevelProgress(activeLevel.id, percent, practice, incrementAttempt);
      setProgressMap(loadAllProgress());
    },
    [activeLevel.id]
  );

  const handleNextLevel = useCallback(() => {
    if (activeLevelIndex + 1 < LEVELS.length) {
      const nextIdx = activeLevelIndex + 1;
      setActiveLevelIndex(nextIdx);
      updateLevelProgress(LEVELS[nextIdx].id, 0, practiceMode, true);
      setProgressMap(loadAllProgress());
    } else {
      setScreen('levels');
    }
  }, [activeLevelIndex, practiceMode]);

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          custom={custom}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlay={() => {
            soundEngine.unlock();
            setScreen('levels');
          }}
          onOpenCustomize={() => setShowCustomize(true)}
        />
      )}

      {screen === 'levels' && (
        <LevelSelect
          levels={LEVELS}
          progressMap={progressMap}
          onSelectLevel={handleSelectLevel}
          onBack={() => setScreen('menu')}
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
          hasNextLevel={activeLevelIndex + 1 < LEVELS.length}
          onToggleMute={handleToggleMute}
          onProgress={handleProgress}
          onExit={() => setScreen('levels')}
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
