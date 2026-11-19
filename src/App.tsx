import { useCallback, useEffect, useRef, useState } from 'react';
import { CrabLog } from './components/CrabLog';
import { EvolutionModal } from './components/EvolutionModal';
import { GuideModal, OutcomeModal, PauseModal } from './components/GameModals';
import { HudOverlay } from './components/HudOverlay';
import { ShopModal } from './components/ShopModal';
import { SpeciesUnlockModal } from './components/SpeciesUnlockModal';
import { TitleScreen } from './components/TitleScreen';
import { TUTORIAL_STEPS, TutorialCoach } from './components/TutorialCoach';
import { soundEngine } from './game/audio';
import { CrabEcosystemEngine, clearSavedGame, hasSavedGame } from './game/simulation';
import type { DecorKind, EvolutionFocus, FoodKind, GameState, HudSnapshot, ShopItemId, ToolId } from './game/types';

const TUTORIAL_STORAGE_KEY = 'cangrejal_tutorial_v2';

const INITIAL_HUD: HudSnapshot = {
  day: 1,
  tidePhase: 'MAREA_BAJA',
  tideLevel: 0.16,
  timeOfDay: 0.08,
  season: 'PRIMAVERA',
  seasonDay: 1,
  weather: 'DESPEJADO',
  weatherTimer: 22,
  mapLevel: 1,
  habitatTier: 1,
  prestigeCycles: 0,
  canAdvanceHabitat: false,
  habitatAdvanceCost: 110,
  nacarMultiplier: 1,
  difficultyMultiplier: 1,
  crabCount: 8,
  burrowedCount: 2,
  speciesPresent: 3,
  unlockedSpecies: ['FIDDLER', 'LAND_RED', 'HERMIT'],
  discoveredSpecies: ['FIDDLER', 'LAND_RED', 'HERMIT'],
  pendingUnlockSpecies: null,
  ecosystemHealth: 88,
  happinessAvg: 78,
  soilOxygen: 45,
  decorCount: 2,
  shadeCoverage: 28,
  nacar: 65,
  pearls: 10,
  nacarPerMin: 0,
  frenzyTimer: 0,
  frenzyCooldown: 0,
  moltBoostTimer: 0,
  moltBoostCooldown: 0,
  hasAutoCollector: false,
  shovelLevel: 1,
  hasSprinkler: false,
  calciumRocks: 0,
  excavationsDone: 0,
  moltsCompleted: 0,
  rescuedCount: 0,
  predatorWarning: false,
  predatorAlertText: null,
  evolutionStats: {
    focus: 'AUTO',
    unlockedNodes: [],
    branchCounts: {
      ARMORED: { tier1: 0, tier2: 0 },
      AMPHIBIOUS: { tier1: 0, tier2: 0 },
      AGILE: { tier1: 0, tier2: 0 },
    },
    eligibleForBoost: 8,
  },
  selectedInspect: null,
  crabLog: [],
  victoryReached: false,
  freeMode: false,
  gameOverReason: null,
  roster: [],
  quests: [],
  counters: { inspected: 0, petted: 0, carried: 0, fed: 0, misted: 0, cleaned: 0, dug: 0 },
  moldCount: 0,
  rottenCount: 0,
  timeScale: 1,
  maxPopulation: 13,
  carryingName: null,
};

function loadTutorialStep(): number {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    return raw === null ? 0 : Number(raw) || 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [guideOpen, setGuideOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [evolutionOpen, setEvolutionOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeTool, setActiveTool] = useState<ToolId>('OBSERVE');
  const [activeFoodKind, setActiveFoodKind] = useState<FoodKind>('DETRITUS');
  const [activeDecorKind, setActiveDecorKind] = useState<DecorKind>('CORAL');
  const [muted, setMuted] = useState(false);
  const [saveExists, setSaveExists] = useState(() => hasSavedGame());
  const [tutorialStep, setTutorialStep] = useState(() => loadTutorialStep());
  const [shopOpened, setShopOpened] = useState(false);
  const [isTouch, setIsTouch] = useState(() => (typeof window !== 'undefined' ? window.matchMedia?.('(pointer: coarse)').matches : false));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrabEcosystemEngine | null>(null);
  const gameStateRef = useRef<GameState>(gameState);

  const unlockOpen = gameState === 'PLAYING' && !!hud.pendingUnlockSpecies;

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CrabEcosystemEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onVictory: (snapshot) => {
        setHud(snapshot);
        setShopOpen(false);
        setLogOpen(false);
        setEvolutionOpen(false);
        setGameState('VICTORY');
      },
      onGameOver: (snapshot) => {
        setHud(snapshot);
        setShopOpen(false);
        setLogOpen(false);
        setEvolutionOpen(false);
        setSaveExists(false);
        setGameState('GAME_OVER');
      },
    });

    engineRef.current = engine;
    engine.setPaused(true);
    engine.start();

    const handleResize = () => engine.resize();
    const handleUnload = () => {
      if (gameStateRef.current !== 'TITLE_MENU') engine.saveGame();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('beforeunload', handleUnload);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const paused = gameState !== 'PLAYING' || guideOpen || shopOpen || logOpen || evolutionOpen || unlockOpen;
    engine.setPaused(paused);
    if (paused && gameState !== 'TITLE_MENU' && gameState !== 'GAME_OVER') {
      engine.saveGame();
      setSaveExists(hasSavedGame());
    }
  }, [gameState, guideOpen, shopOpen, logOpen, evolutionOpen, unlockOpen]);

  // Advance the onboarding coach as the player performs each action
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const step = TUTORIAL_STEPS[tutorialStep];
    if (step && step.done(hud, { shopOpened })) {
      const next = tutorialStep + 1;
      setTutorialStep(next);
      try {
        window.localStorage.setItem(TUTORIAL_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      soundEngine.playDiscovery();
    }
  }, [hud, tutorialStep, shopOpened, gameState]);

  const skipTutorial = useCallback(() => {
    setTutorialStep(TUTORIAL_STEPS.length);
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, String(TUTORIAL_STEPS.length));
    } catch {
      // ignore
    }
  }, []);

  const handleSelectTool = useCallback((tool: ToolId) => {
    setActiveTool(tool);
    if (engineRef.current) {
      engineRef.current.activeTool = tool;
    }
  }, []);

  const handleSelectFoodKind = useCallback((kind: FoodKind) => {
    setActiveFoodKind(kind);
    if (engineRef.current) {
      engineRef.current.activeFoodKind = kind;
    }
  }, []);

  const handleSelectDecorKind = useCallback((kind: DecorKind) => {
    setActiveDecorKind(kind);
    if (engineRef.current) {
      engineRef.current.activeDecorKind = kind;
    }
  }, []);

  const closeAllPanels = () => {
    setGuideOpen(false);
    setShopOpen(false);
    setLogOpen(false);
    setEvolutionOpen(false);
  };

  const handleStart = useCallback(() => {
    if (hasSavedGame() && !window.confirm('¿Empezar una partida nueva? Se perderá el santuario guardado.')) return;
    const engine = engineRef.current;
    clearSavedGame();
    if (engine) {
      engine.resetWorld(true, false);
      engine.resize();
      engine.activeTool = 'OBSERVE';
      engine.setTimeScale(1);
    }
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, []);

  const handleContinue = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!engine.loadGame()) {
      window.alert('No se pudo cargar la partida guardada. Se iniciará un santuario nuevo.');
      clearSavedGame();
      setSaveExists(false);
      engine.resetWorld(true, false);
    }
    engine.resize();
    engine.activeTool = 'OBSERVE';
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, []);

  const handleRestart = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.resetWorld(true, true);
      engine.activeTool = 'OBSERVE';
    }
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, []);

  const handleContinueFree = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.setFreeMode(true);
    }
    setGameState('PLAYING');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleBuyShopItem = useCallback((itemId: ShopItemId) => {
    if (!engineRef.current) return { ok: false, message: 'Motor no disponible.' };
    return engineRef.current.buyShopItem(itemId);
  }, []);

  const handleGetShopItemState = useCallback((itemId: ShopItemId) => {
    if (!engineRef.current) return { cost: 0, currency: 'NACAR' as const, disabled: true, label: '—' };
    return engineRef.current.getShopItemState(itemId);
  }, []);

  const handleAdvanceHabitat = useCallback(() => {
    if (!engineRef.current) return { ok: false, message: 'Motor no disponible.' };
    const res = engineRef.current.advanceHabitat();
    if (res.ok) {
      setGameState('PLAYING');
    }
    return res;
  }, []);

  const handleSetEvolutionFocus = useCallback((focus: EvolutionFocus) => {
    engineRef.current?.setEvolutionFocus(focus);
  }, []);

  const handleBoostMutation = useCallback(() => {
    if (!engineRef.current) return { ok: false, message: 'Motor no disponible.' };
    return engineRef.current.boostMutation();
  }, []);

  const handleClearLog = useCallback(() => {
    engineRef.current?.clearCrabLog();
  }, []);

  const openShop = useCallback(() => {
    setShopOpen(true);
    setShopOpened(true);
  }, []);

  const cycleSpeed = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTimeScale(engine.timeScale >= 3 ? 1 : engine.timeScale + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (unlockOpen) {
        if (e.key === 'Escape' || e.key === 'Enter') engineRef.current?.dismissSpeciesUnlock();
        return;
      }
      if (guideOpen) {
        if (e.key === 'Escape') setGuideOpen(false);
        return;
      }
      if (evolutionOpen) {
        if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') setEvolutionOpen(false);
        return;
      }
      if (logOpen) {
        if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') setLogOpen(false);
        return;
      }
      if (shopOpen) {
        if (e.key === 'Escape' || e.key === 't' || e.key === 'T') setShopOpen(false);
        return;
      }

      const current = gameStateRef.current;

      if (current === 'TITLE_MENU') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (hasSavedGame()) handleContinue();
          else handleStart();
        } else if (e.key === 'b' || e.key === 'B') {
          setLogOpen(true);
        }
        return;
      }

      if (current === 'PLAYING') {
        if (e.key === '1') handleSelectTool('OBSERVE');
        else if (e.key === '2') handleSelectTool('DIG');
        else if (e.key === '3') handleSelectTool('FEED');
        else if (e.key === '4') handleSelectTool('MIST');
        else if (e.key === '5') handleSelectTool('PLANT');
        else if (e.key === '6') handleSelectTool('DECOR');
        else if (e.key === 't' || e.key === 'T') openShop();
        else if (e.key === 'e' || e.key === 'E') setEvolutionOpen(true);
        else if (e.key === 'b' || e.key === 'B') setLogOpen(true);
        else if (e.key === 'f' || e.key === 'F') cycleSpeed();
        else if (e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          setGameState('PAUSED');
        }
        return;
      }

      if (current === 'PAUSED') {
        if (e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          setGameState('PLAYING');
        }
      }
    };

    const onBlur = () => {
      engineRef.current?.handlePointerUp();
      if (gameStateRef.current === 'PLAYING') {
        setGameState('PAUSED');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [guideOpen, shopOpen, logOpen, evolutionOpen, unlockOpen, handleContinue, handleSelectTool, handleStart, openShop, cycleSpeed]);

  const cursorClass = hud.carryingName
    ? 'cursor-grabbing'
    : activeTool === 'DIG'
    ? 'cursor-crosshair'
    : activeTool === 'OBSERVE'
    ? 'cursor-pointer'
    : 'cursor-cell';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0F2D33]">
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => engineRef.current?.handlePointerMove(e.clientX, e.clientY)}
          onPointerLeave={() => engineRef.current?.handlePointerLeave()}
          onPointerUp={() => engineRef.current?.handlePointerUp()}
          onPointerCancel={() => engineRef.current?.handlePointerLeave()}
          onPointerDown={(e) => {
            if (e.button === 2) {
              engineRef.current?.handleSecondaryPointerDown(e.clientX, e.clientY);
            } else if (e.button === 0) {
              (e.target as HTMLCanvasElement).setPointerCapture?.(e.pointerId);
              engineRef.current?.handlePointerDown(e.clientX, e.clientY, e.pointerType);
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`block w-full h-full touch-none ${cursorClass}`}
        />
      </div>

      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 z-20">
          <TitleScreen
            onStart={handleStart}
            onContinue={saveExists ? handleContinue : undefined}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenLog={() => setLogOpen(true)}
            logCount={hud.crabLog.length}
          />
        </div>
      )}

      {gameState !== 'TITLE_MENU' && (
        <HudOverlay
          hud={hud}
          activeTool={activeTool}
          activeFoodKind={activeFoodKind}
          activeDecorKind={activeDecorKind}
          muted={muted}
          isTouch={isTouch}
          onSelectTool={handleSelectTool}
          onSelectFoodKind={handleSelectFoodKind}
          onSelectDecorKind={handleSelectDecorKind}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('PAUSED')}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenShop={openShop}
          onOpenLog={() => setLogOpen(true)}
          onOpenEvolution={() => setEvolutionOpen(true)}
          onCareSelected={() => engineRef.current?.careSelectedCrab()}
          onDigSelected={() => engineRef.current?.digSelectedBurrow()}
          onClearInspect={() => engineRef.current?.clearSelection()}
          onSelectCrab={(id) => engineRef.current?.selectCrab(id)}
          onToggleFavorite={(id) => engineRef.current?.toggleFavorite(id)}
          onRename={(id, name) => engineRef.current?.renameCrab(id, name)}
          onSetTimeScale={(s) => engineRef.current?.setTimeScale(s)}
        />
      )}

      {gameState === 'PLAYING' && !shopOpen && !guideOpen && !logOpen && !evolutionOpen && !unlockOpen && (
        <TutorialCoach stepIndex={tutorialStep} onSkip={skipTutorial} />
      )}

      {gameState === 'PAUSED' && !guideOpen && !shopOpen && !logOpen && !evolutionOpen && (
        <PauseModal
          onResume={() => setGameState('PLAYING')}
          onRestart={() => {
            if (window.confirm('¿Reiniciar la colonia de este hábitat? Conservarás Perlas, especies y evolución.')) handleRestart();
          }}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenLog={() => setLogOpen(true)}
          onBackToTitle={() => {
            engineRef.current?.saveGame();
            setSaveExists(hasSavedGame());
            setGameState('TITLE_MENU');
          }}
        />
      )}

      {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
        <OutcomeModal
          mode={gameState}
          hud={hud}
          onContinueFree={gameState === 'VICTORY' ? handleContinueFree : undefined}
          onAdvanceHabitat={gameState === 'VICTORY' ? () => handleAdvanceHabitat() : undefined}
          onRestart={handleRestart}
        />
      )}

      {shopOpen && (
        <ShopModal
          hud={hud}
          onBuy={handleBuyShopItem}
          onAdvanceHabitat={handleAdvanceHabitat}
          getItemState={handleGetShopItemState}
          onClose={() => setShopOpen(false)}
        />
      )}

      {evolutionOpen && (
        <EvolutionModal
          hud={hud}
          onSetFocus={handleSetEvolutionFocus}
          onBoostMutation={handleBoostMutation}
          onClose={() => setEvolutionOpen(false)}
        />
      )}

      {logOpen && <CrabLog entries={hud.crabLog} onClear={handleClearLog} onClose={() => setLogOpen(false)} />}

      {guideOpen && <GuideModal onClose={() => setGuideOpen(false)} />}

      {unlockOpen && hud.pendingUnlockSpecies && (
        <SpeciesUnlockModal species={hud.pendingUnlockSpecies} onClose={() => engineRef.current?.dismissSpeciesUnlock()} />
      )}
    </main>
  );
}
