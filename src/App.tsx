import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { CrabLog } from './components/CrabLog';
import { EvolutionModal } from './components/EvolutionModal';
import { ExpeditionModal } from './components/ExpeditionModal';
import { ConfirmModal, GuideModal, OutcomeModal, PauseModal } from './components/GameModals';
import { HudOverlay } from './components/HudOverlay';
import { InventoryModal } from './components/InventoryModal';
import { ShopModal } from './components/ShopModal';
import { SkinChestModal } from './components/SkinChestModal';
import { SpeciesUnlockModal } from './components/SpeciesUnlockModal';
import { TitleScreen } from './components/TitleScreen';
import { TUTORIAL_STEPS, TutorialCoach } from './components/TutorialCoach';
import { WeatherOverlay } from './components/WeatherOverlay';
import { buildInitialAchievementsSnapshot } from './game/achievements';
import { soundEngine } from './game/audio';
import { buildDailyMissionsSnapshot, createDailyMissionsState } from './game/dailyMissions';
import { createInitialExpeditionState } from './game/expedition';
import { getPlayerSetting, loadMutedPreference, MUTE_STORAGE_KEY, parseTutorialStep, setPlayerSetting, TUTORIAL_STORAGE_KEY } from './game/playerPreferences';
import { CrabEcosystemEngine, clearSavedGame, hasSavedGame } from './game/simulation';
import type { DecorKind, EvolutionFocus, FoodKind, GameState, HabitatMode, HudSnapshot, ShopItemId, ToolId, WeatherType } from './game/types';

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
  activeHabitat: 'TERRARIUM',
  prestigeCycles: 0,
  canAdvanceHabitat: false,
  habitatAdvanceCost: 110,
  nacarMultiplier: 1,
  difficultyMultiplier: 1,
  crabCount: 4,
  terrariumCount: 4,
  terrariumMaxPopulation: 5,
  beachCount: 6,
  beachMaxPopulation: 12,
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
      ARMORED: { tier1: 0, tier2: 0, tier3: 0 },
      AMPHIBIOUS: { tier1: 0, tier2: 0, tier3: 0 },
      AGILE: { tier1: 0, tier2: 0, tier3: 0 },
    },
    eligibleForBoost: 8,
    synergyBonusPct: 0,
  },
  expedition: createInitialExpeditionState(),
  specialEvents: [],
  selectedInspect: null,
  crabLog: [],
  victoryReached: false,
  freeMode: false,
  gameOverReason: null,
  roster: [],
  quests: [],
  dailyMissions: buildDailyMissionsSnapshot(createDailyMissionsState(1)),
  counters: { inspected: 0, petted: 0, carried: 0, fed: 0, misted: 0, cleaned: 0, dug: 0 },
  moldCount: 0,
  rottenCount: 0,
  timeScale: 1,
  maxPopulation: 5,
  carryingName: null,
  achievements: buildInitialAchievementsSnapshot(),
  inventory: {
    chestsAvailable: 2,
    chestPearlsCost: 5,
    chestNacarCost: 55,
    unlockedGlazes: ['NATURAL'],
    unlockedAccessories: ['NONE'],
    unlockedAuras: ['NONE'],
    unlockedTerrariums: ['CLASSIC_WOOD', 'SLATE_GROTTO', 'BOTANIC_OAK', 'MOON_REEF', 'CORAL_PALACE'],
    activeTerrariumStyle: 'CLASSIC_WOOD',
    storedCrabs: [],
    terrariumCrabs: [],
    beachCrabs: [],
    pendingChestReward: null,
    totalUnlockedCosmetics: 0,
    totalCosmeticsPool: 20,
  },
};

function loadTutorialStep(): number {
  return parseTutorialStep(getPlayerSetting(TUTORIAL_STORAGE_KEY), TUTORIAL_STEPS.length);
}

function detectTouchEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)').matches ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

function readViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 800 };
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width ?? window.innerWidth),
    height: Math.round(vv?.height ?? window.innerHeight),
  };
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [guideOpen, setGuideOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [chestOpen, setChestOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [evolutionOpen, setEvolutionOpen] = useState(false);
  const [expeditionOpen, setExpeditionOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<'NEW_GAME' | 'RESTART' | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeTool, setActiveTool] = useState<ToolId>('OBSERVE');
  const [activeFoodKind, setActiveFoodKind] = useState<FoodKind>('DETRITUS');
  const [activeDecorKind, setActiveDecorKind] = useState<DecorKind>('CORAL');
  const [muted, setMuted] = useState(loadMutedPreference);
  const [saveExists, setSaveExists] = useState(() => hasSavedGame());
  const [tutorialStep, setTutorialStep] = useState(() => loadTutorialStep());
  const [shopOpened, setShopOpened] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [isTouch, setIsTouch] = useState(() => detectTouchEnvironment());
  const [viewport, setViewport] = useState(() => readViewportSize());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CrabEcosystemEngine | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const selectedInspectRef = useRef(hud.selectedInspect);

  useEffect(() => { selectedInspectRef.current = hud.selectedInspect; }, [hud.selectedInspect]);

  useEffect(() => {
    if (soundEngine.isMuted() !== muted) soundEngine.setMuted(muted);
    setPlayerSetting(MUTE_STORAGE_KEY, muted ? '1' : '0');
  }, [muted]);

  const unlockOpen = gameState === 'PLAYING' && !!hud.pendingUnlockSpecies;
  const chestRewardOpen = gameState === 'PLAYING' && (chestOpen || !!hud.inventory.pendingChestReward);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        gameState === 'TITLE_MENU'
          ? 'title'
          : gameState === 'PLAYING'
          ? 'playing'
          : gameState === 'PAUSED'
          ? 'paused'
          : 'gameover';
    }
  }, [gameState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CrabEcosystemEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onVictory: (snapshot) => {
        setHud(snapshot);
        setShopOpen(false);
        setInventoryOpen(false);
        setChestOpen(false);
        setLogOpen(false);
        setEvolutionOpen(false);
        setExpeditionOpen(false);
        setGameState('VICTORY');
      },
      onGameOver: (snapshot) => {
        setHud(snapshot);
        setShopOpen(false);
        setInventoryOpen(false);
        setChestOpen(false);
        setLogOpen(false);
        setEvolutionOpen(false);
        setExpeditionOpen(false);
        setSaveExists(false);
        setGameState('GAME_OVER');
      },
    });

    engineRef.current = engine;
    const searchParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const autostart = searchParams?.get('autostart') === '1';
    if (autostart) {
      engine.resetWorld(true, false);
      const habitatParam = searchParams?.get('habitat');
      if (habitatParam === 'BEACH' || habitatParam === 'TERRARIUM') {
        engine.switchHabitatMode(habitatParam);
      }
      const weatherParam = searchParams?.get('weather') as WeatherType | null;
      if (
        weatherParam === 'DESPEJADO' ||
        weatherParam === 'TORMENTA_VERANO' ||
        weatherParam === 'MAREA_EXCEPCIONAL' ||
        weatherParam === 'OLA_CALOR'
      ) {
        engine.setWeather(weatherParam);
      }
      engine.resize();
      engine.activeTool = 'OBSERVE';
      engine.setTimeScale(1);
      engine.setPaused(false);
      setGameState('PLAYING');
    } else {
      engine.setPaused(true);
    }
    engine.start();

    let orientTimer: number | null = null;
    let rafResizeId: number | null = null;

    const syncEnvironmentAndResize = () => {
      const nextTouch = detectTouchEnvironment();
      setIsTouch(nextTouch);
      engine.setTouchDevice(nextTouch);
      setViewport(readViewportSize());
      engine.resize();
      if (rafResizeId !== null) window.cancelAnimationFrame(rafResizeId);
      rafResizeId = window.requestAnimationFrame(() => {
        setViewport(readViewportSize());
        engine.resize();
      });
    };

    const handleOrientation = () => {
      syncEnvironmentAndResize();
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(syncEnvironmentAndResize, 160);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        engine.handlePointerLeave();
        soundEngine.suspend();
        engine.setPaused(true);
        if (gameStateRef.current !== 'TITLE_MENU') {
          engine.saveGame();
          setSaveExists(hasSavedGame());
        }
        if (gameStateRef.current === 'PLAYING') {
          setGameState('PAUSED');
        }
      } else {
        soundEngine.resume();
        handleOrientation();
      }
    };

    const handleUnload = () => {
      if (gameStateRef.current !== 'TITLE_MENU') engine.saveGame();
    };
    const mq = window.matchMedia?.('(pointer: coarse)');
    const handleMq = () => syncEnvironmentAndResize();

    window.addEventListener('resize', syncEnvironmentAndResize);
    window.addEventListener('orientationchange', handleOrientation);
    window.visualViewport?.addEventListener('resize', syncEnvironmentAndResize);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    mq?.addEventListener?.('change', handleMq);

    return () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      if (rafResizeId !== null) window.cancelAnimationFrame(rafResizeId);
      window.removeEventListener('resize', syncEnvironmentAndResize);
      window.removeEventListener('orientationchange', handleOrientation);
      window.visualViewport?.removeEventListener('resize', syncEnvironmentAndResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      mq?.removeEventListener?.('change', handleMq);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const paused = gameState !== 'PLAYING' || guideOpen || unlockOpen || confirmDialog !== null;
    engine.setRenderEnabled(gameState !== 'TITLE_MENU');
    engine.setPaused(paused);
    if (paused && gameState !== 'TITLE_MENU' && gameState !== 'GAME_OVER') {
      engine.saveGame();
      setSaveExists(hasSavedGame());
    }
  }, [gameState, guideOpen, unlockOpen, confirmDialog]);

  useEffect(() => {
    if (!noticeMessage) return;
    const t = window.setTimeout(() => setNoticeMessage(null), 4500);
    return () => window.clearTimeout(t);
  }, [noticeMessage]);

  // Advance the onboarding coach as the player performs each action
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const step = TUTORIAL_STEPS[tutorialStep];
    if (step && step.done(hud, { shopOpened })) {
      const next = tutorialStep + 1;
      setTutorialStep(next);
      setPlayerSetting(TUTORIAL_STORAGE_KEY, String(next));
      soundEngine.playDiscovery();
    }
  }, [hud, tutorialStep, shopOpened, gameState]);

  const skipTutorial = useCallback(() => {
    setTutorialStep(TUTORIAL_STEPS.length);
    setPlayerSetting(TUTORIAL_STORAGE_KEY, String(TUTORIAL_STEPS.length));
  }, []);

  const resetIncompleteTutorial = useCallback(() => {
    if (loadTutorialStep() < TUTORIAL_STEPS.length) {
      setTutorialStep(0);
      setPlayerSetting(TUTORIAL_STORAGE_KEY, '0');
    }
    setShopOpened(false);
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
    setInventoryOpen(false);
    setChestOpen(false);
    setLogOpen(false);
    setEvolutionOpen(false);
    setExpeditionOpen(false);
    setPrivacyOpen(false);
    setConfirmDialog(null);
    setZenMode(false);
  };

  const executeNewGame = useCallback(() => {
    soundEngine.unlock();
    const engine = engineRef.current;
    clearSavedGame();
    setSaveExists(false);
    if (engine) {
      engine.resetWorld(true, false);
      engine.resize();
      engine.activeTool = 'OBSERVE';
      engine.setTimeScale(1);
      engine.saveGame();
      setSaveExists(hasSavedGame());
    }
    resetIncompleteTutorial();
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, [resetIncompleteTutorial]);

  const handleStart = useCallback(() => {
    soundEngine.unlock();
    if (hasSavedGame()) {
      setConfirmDialog('NEW_GAME');
      return;
    }
    executeNewGame();
  }, [executeNewGame]);

  const handleContinue = useCallback(() => {
    soundEngine.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    if (!engine.loadGame()) {
      clearSavedGame();
      setSaveExists(false);
      engine.resetWorld(true, false);
      engine.saveGame();
      setSaveExists(hasSavedGame());
      resetIncompleteTutorial();
      setNoticeMessage('No se pudo cargar la partida guardada. Se inició un santuario nuevo.');
    }
    engine.resize();
    engine.activeTool = 'OBSERVE';
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, [resetIncompleteTutorial]);

  const handleRestart = useCallback(() => {
    soundEngine.unlock();
    const engine = engineRef.current;
    if (engine) {
      engine.resetWorld(true, true);
      engine.resize();
      engine.activeTool = 'OBSERVE';
      engine.setTimeScale(1);
      engine.saveGame();
      setSaveExists(hasSavedGame());
    }
    resetIncompleteTutorial();
    setActiveTool('OBSERVE');
    closeAllPanels();
    setGameState('PLAYING');
  }, [resetIncompleteTutorial]);

  const handleContinueFree = useCallback(() => {
    soundEngine.unlock();
    if (engineRef.current) {
      engineRef.current.setFreeMode(true);
    }
    setGameState('PLAYING');
  }, []);

  const handleToggleMute = useCallback(() => {
    if (muted) soundEngine.unlock();
    setMuted(!muted);
  }, [muted]);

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

  const handleBoostMutation = useCallback(
    (crabId?: string, targetBranch?: 'ARMORED' | 'AMPHIBIOUS' | 'AGILE', allowReorient?: boolean) => {
      if (!engineRef.current) return { ok: false, message: 'Motor no disponible.' };
      return engineRef.current.boostMutation(crabId, targetBranch, allowReorient);
    },
    []
  );

  const handleClearLog = useCallback(() => {
    engineRef.current?.clearCrabLog();
  }, []);

  const openShop = useCallback(() => {
    setEvolutionOpen(false);
    setExpeditionOpen(false);
    setInventoryOpen(false);
    setLogOpen(false);
    setZenMode(false);
    setShopOpen(true);
    setShopOpened(true);
  }, []);

  const openExpedition = useCallback(() => {
    setShopOpen(false);
    setEvolutionOpen(false);
    setInventoryOpen(false);
    setLogOpen(false);
    setZenMode(false);
    setExpeditionOpen(true);
  }, []);

  const openInventory = useCallback(() => {
    setShopOpen(false);
    setEvolutionOpen(false);
    setExpeditionOpen(false);
    setLogOpen(false);
    setZenMode(false);
    setInventoryOpen(true);
  }, []);

  const openChestModal = useCallback(() => {
    setZenMode(false);
    setChestOpen(true);
  }, []);

  const openEvolution = useCallback(() => {
    setShopOpen(false);
    setExpeditionOpen(false);
    setInventoryOpen(false);
    setLogOpen(false);
    setZenMode(false);
    setEvolutionOpen(true);
  }, []);

  const openLog = useCallback(() => {
    setShopOpen(false);
    setExpeditionOpen(false);
    setInventoryOpen(false);
    setEvolutionOpen(false);
    setZenMode(false);
    setLogOpen(true);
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

      if (confirmDialog !== null) {
        if (e.key === 'Escape') setConfirmDialog(null);
        return;
      }
      if (privacyOpen) {
        if (e.key === 'Escape') setPrivacyOpen(false);
        return;
      }
      if (chestRewardOpen) {
        if (e.key === 'Escape') {
          setChestOpen(false);
          engineRef.current?.dismissChestReward();
        }
        return;
      }
      if (unlockOpen) {
        if (e.key === 'Escape' || e.key === 'Enter') engineRef.current?.dismissSpeciesUnlock();
        return;
      }
      if (guideOpen) {
        if (e.key === 'Escape') setGuideOpen(false);
        return;
      }
      if (expeditionOpen) {
        if (e.key === 'Escape' || e.key === 'x' || e.key === 'X') setExpeditionOpen(false);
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
      if (inventoryOpen) {
        if (e.key === 'Escape' || e.key === 'i' || e.key === 'I') setInventoryOpen(false);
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
        else if (e.key === 'x' || e.key === 'X') openExpedition();
        else if (e.key === 'i' || e.key === 'I') openInventory();
        else if (e.key === 'e' || e.key === 'E') openEvolution();
        else if (e.key === 'b' || e.key === 'B') openLog();
        else if (e.key === 'h' || e.key === 'H') setZenMode((v) => !v);
        else if (e.key === 'f' || e.key === 'F') cycleSpeed();
        else if (e.key === 'Escape' && zenMode) {
          e.preventDefault();
          setZenMode(false);
        } else if (e.key === 'Escape' || e.key === ' ') {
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
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [confirmDialog, privacyOpen, guideOpen, shopOpen, expeditionOpen, inventoryOpen, chestRewardOpen, logOpen, evolutionOpen, unlockOpen, zenMode, handleContinue, handleSelectTool, handleStart, openShop, openExpedition, openInventory, openEvolution, openLog, cycleSpeed]);

  // Native Android back button & foreground/background lifecycle
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!active) return;
      const engine = engineRef.current;
      if (!isActive) {
        engine?.handlePointerLeave();
        soundEngine.suspend();
        engine?.setPaused(true);
        if (engine && gameStateRef.current !== 'TITLE_MENU') {
          engine.saveGame();
          setSaveExists(hasSavedGame());
        }
        if (gameStateRef.current === 'PLAYING') {
          setGameState('PAUSED');
        }
      } else {
        soundEngine.resume();
        if (engine) {
          const nextTouch = detectTouchEnvironment();
          setIsTouch(nextTouch);
          engine.setTouchDevice(nextTouch);
          setViewport(readViewportSize());
          engine.resize();
        }
      }
    }).then((h) => {
      if (active) handles.push(h);
      else void h.remove();
    });

    void CapacitorApp.addListener('backButton', () => {
      if (!active) return;
      if (confirmDialog !== null) {
        setConfirmDialog(null);
        return;
      }
      if (privacyOpen) {
        setPrivacyOpen(false);
        return;
      }
      if (chestRewardOpen) {
        setChestOpen(false);
        engineRef.current?.dismissChestReward();
        return;
      }
      if (unlockOpen) {
        engineRef.current?.dismissSpeciesUnlock();
        return;
      }
      if (guideOpen) {
        setGuideOpen(false);
        return;
      }
      if (expeditionOpen) {
        setExpeditionOpen(false);
        return;
      }
      if (evolutionOpen) {
        setEvolutionOpen(false);
        return;
      }
      if (logOpen) {
        setLogOpen(false);
        return;
      }
      if (inventoryOpen) {
        setInventoryOpen(false);
        return;
      }
      if (shopOpen) {
        setShopOpen(false);
        return;
      }
      if (zenMode) {
        setZenMode(false);
        return;
      }
      const current = gameStateRef.current;
      if (current === 'PLAYING') {
        if (selectedInspectRef.current) {
          engineRef.current?.clearSelection();
          return;
        }
        setGameState('PAUSED');
        return;
      }
      if (current === 'PAUSED') {
        setGameState('PLAYING');
        return;
      }
      if (current === 'TITLE_MENU') {
        void CapacitorApp.exitApp();
      }
    }).then((h) => {
      if (active) handles.push(h);
      else void h.remove();
    });

    return () => {
      active = false;
      for (const h of handles) {
        void h.remove();
      }
    };
  }, [confirmDialog, privacyOpen, chestRewardOpen, unlockOpen, guideOpen, expeditionOpen, evolutionOpen, logOpen, inventoryOpen, shopOpen, zenMode]);

  const cursorClass = hud.carryingName
    ? 'cursor-grabbing'
    : activeTool === 'DIG'
    ? 'cursor-crosshair'
    : activeTool === 'OBSERVE'
    ? 'cursor-pointer'
    : 'cursor-cell';

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#0F2D33]">
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => engineRef.current?.handlePointerMove(e.clientX, e.clientY)}
          onPointerLeave={() => engineRef.current?.handlePointerLeave()}
          onPointerUp={() => engineRef.current?.handlePointerUp()}
          onPointerCancel={() => engineRef.current?.handlePointerLeave()}
          onPointerDown={(e) => {
            if (e.pointerType === 'touch' && !isTouch) setIsTouch(true);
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
            privacyOpen={privacyOpen}
            onOpenPrivacy={() => setPrivacyOpen(true)}
            onClosePrivacy={() => setPrivacyOpen(false)}
          />
        </div>
      )}

      {gameState !== 'TITLE_MENU' && (
        <WeatherOverlay
          weather={hud.weather}
          activeHabitat={hud.activeHabitat}
          paused={gameState !== 'PLAYING' || guideOpen || unlockOpen || confirmDialog !== null}
          viewportWidth={viewport.width}
          viewportHeight={viewport.height}
        />
      )}

      {gameState !== 'TITLE_MENU' && (
        <HudOverlay
          hud={hud}
          activeTool={activeTool}
          activeFoodKind={activeFoodKind}
          activeDecorKind={activeDecorKind}
          muted={muted}
          isTouch={isTouch}
          zenMode={zenMode}
          viewportWidth={viewport.width}
          viewportHeight={viewport.height}
          tutorialNode={
            gameState === 'PLAYING' &&
            !zenMode &&
            !shopOpen &&
            !expeditionOpen &&
            !inventoryOpen &&
            !chestRewardOpen &&
            !guideOpen &&
            !logOpen &&
            !evolutionOpen &&
            !unlockOpen &&
            confirmDialog === null ? (
              <TutorialCoach stepIndex={tutorialStep} onSkip={skipTutorial} compact={viewport.height <= 500} isTouch={isTouch} />
            ) : undefined
          }
          onToggleZenMode={() => setZenMode((v) => !v)}
          onSelectTool={handleSelectTool}
          onSelectFoodKind={handleSelectFoodKind}
          onSelectDecorKind={handleSelectDecorKind}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('PAUSED')}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenShop={openShop}
          onOpenExpedition={openExpedition}
          onOpenInventory={openInventory}
          onOpenChest={openChestModal}
          onOpenLog={openLog}
          onOpenEvolution={openEvolution}
          onCareSelected={() => engineRef.current?.careSelectedCrab()}
          onOfferTreatSelected={() => engineRef.current?.offerFavoriteTreatToSelected()}
          onCallSelected={() => engineRef.current?.callSelectedCrab()}
          onDigSelected={() => engineRef.current?.digSelectedBurrow()}
          onClearInspect={() => engineRef.current?.clearSelection()}
          onSelectCrab={(id) => engineRef.current?.selectCrab(id)}
          onToggleFavorite={(id) => engineRef.current?.toggleFavorite(id)}
          onRename={(id, name) => engineRef.current?.renameCrab(id, name)}
          onCustomizeCrab={(id, patch) => engineRef.current?.customizeCrab(id, patch)}
          onSwitchHabitat={(mode: HabitatMode) => engineRef.current?.switchHabitatMode(mode)}
          onTransferCrab={(id, dest: HabitatMode) => engineRef.current?.transferCrabToHabitat(id, dest)}
          onSetTimeScale={(s) => engineRef.current?.setTimeScale(s)}
        />
      )}

      {gameState === 'PAUSED' && !guideOpen && !shopOpen && !expeditionOpen && !inventoryOpen && !logOpen && !evolutionOpen && confirmDialog === null && (
        <PauseModal
          onResume={() => setGameState('PLAYING')}
          onRestart={() => setConfirmDialog('RESTART')}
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

      {expeditionOpen && (
        <ExpeditionModal
          hud={hud}
          onStartExpedition={(biomeId, baitId) =>
            engineRef.current?.startExpedition(biomeId, baitId) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onRushExpedition={() =>
            engineRef.current?.rushExpedition() ?? { ok: false, message: 'Motor no disponible.' }
          }
          onClaimCandidate={(candidateId, destination) =>
            engineRef.current?.claimExpeditionCandidate(candidateId, destination) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onDismissCandidates={() =>
            engineRef.current?.dismissExpeditionCandidates() ?? { ok: false, message: 'Motor no disponible.' }
          }
          onClose={() => setExpeditionOpen(false)}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          hud={hud}
          onOpenChestModal={openChestModal}
          onSwitchHabitat={(mode: HabitatMode) =>
            engineRef.current?.switchHabitatMode(mode) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onTransferCrab={(id, dest: HabitatMode) =>
            engineRef.current?.transferCrabToHabitat(id, dest) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onCustomizeCrab={(id, patch) =>
            engineRef.current?.customizeCrab(id, patch) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onSelectTerrarium={(id) =>
            engineRef.current?.selectTerrariumStyle(id) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {evolutionOpen && (
        <EvolutionModal
          hud={hud}
          selectedCrabId={hud.selectedInspect?.type === 'CRAB' ? hud.selectedInspect.id : undefined}
          onSetFocus={handleSetEvolutionFocus}
          onBoostMutation={handleBoostMutation}
          onClose={() => setEvolutionOpen(false)}
        />
      )}

      {logOpen && <CrabLog entries={hud.crabLog} onClear={handleClearLog} onClose={() => setLogOpen(false)} />}

      {guideOpen && <GuideModal achievements={hud.achievements} onClose={() => setGuideOpen(false)} />}

      {unlockOpen && hud.pendingUnlockSpecies && (
        <SpeciesUnlockModal species={hud.pendingUnlockSpecies} onClose={() => engineRef.current?.dismissSpeciesUnlock()} />
      )}

      {chestRewardOpen && (
        <SkinChestModal
          hud={hud}
          onOpenChest={(payment) =>
            engineRef.current?.openSkinChest(payment) ?? { ok: false, message: 'Motor no disponible.' }
          }
          onApplyNow={() => engineRef.current?.applyChestRewardNow()}
          onDismiss={() => {
            setChestOpen(false);
            engineRef.current?.dismissChestReward();
          }}
        />
      )}
      {confirmDialog === 'NEW_GAME' && (
        <ConfirmModal
          title="¿Empezar una partida nueva?"
          description="Se borrará el santuario guardado en este dispositivo y comenzarás desde el día 1 en el terrario inicial."
          confirmLabel="Sí, nueva partida"
          cancelLabel="Seguir con mi partida"
          tone="danger"
          onConfirm={executeNewGame}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {confirmDialog === 'RESTART' && (
        <ConfirmModal
          title="¿Reiniciar la colonia de este hábitat?"
          description="Comenzarás una colonia fresca manteniendo tus Perlas, especies descubiertas, cofres, estilos y avances evolutivos."
          confirmLabel="Reiniciar colonia"
          cancelLabel="Cancelar"
          onConfirm={handleRestart}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {noticeMessage && (
        <div className="fixed top-3 inset-x-0 z-50 flex justify-center px-3 pointer-events-none">
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="pointer-events-auto rounded-lg bg-[#0E2429]/95 border border-[#FDE68A]/45 px-4 py-2 text-xs sm:text-sm text-[#FDE68A] shadow-xl cursor-pointer"
          >
            {noticeMessage}
          </button>
        </div>
      )}
    </main>
  );
}
