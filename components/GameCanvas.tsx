
import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameEngine } from '../services/GameEngine';
import { HUD } from './HUD';
import { SettingsPage } from './SettingsPage';
import { TutorialPage } from './TutorialPage';
import { CharacterStyle } from '../services/CharacterController';
import { ROSTER_DATA, ROSTER_BY_ID, SAGA_TABS, SagaId } from '../services/RosterData';
import { setTextureMaxAnisotropy } from '../services/CharacterTextures';
import { DEFAULT_SETTINGS, GameSettings, loadSettings, saveSettings } from '../services/settings';
import { MapType } from '../types';

type GameState = 'MENU' | 'CHAR_SELECT' | 'MAP_SELECT' | 'GAME' | 'VIEW_CHARS';
type SelectionPhase = 'P1' | 'P2';
type MenuTab = 'HOME' | 'SETTINGS' | 'TUTORIAL';

const characterList = ROSTER_DATA.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.colorClass,
    saga: r.saga,
}));

interface CharButtonProps {
    style: CharacterStyle;
    label: string;
    color: string;
    selected: boolean;
    onClick: () => void;
    borderColor: string;
}

const CharButton: React.FC<CharButtonProps> = ({ style: _style, label, color, selected, onClick, borderColor }) => {
    const selectedBorder = borderColor === 'blue-400' ? 'border-sky-400' : 'border-red-400';
    const hoverBorder = borderColor === 'blue-400' ? 'hover:border-sky-400' : 'hover:border-red-400';
    return (
        <button
            type="button"
            onClick={onClick}
            className={`
                relative w-full min-h-[32px] sm:min-h-[38px] px-1 py-1 border rounded-md transition-all duration-150 group overflow-hidden cursor-pointer flex items-center justify-center
                ${selected ? `bg-white ${selectedBorder} shadow-[0_0_10px_rgba(255,255,255,0.65)] z-10 scale-[1.03]` : `bg-zinc-950/90 border-zinc-800 ${hoverBorder} hover:bg-zinc-800/90`}
            `}
        >
            <div className={`absolute bottom-0 left-0 right-0 h-[2px] ${color} ${selected ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'}`} />
            <span className={`relative z-10 text-[8.5px] sm:text-[9.5px] font-extrabold leading-[1.05] uppercase tracking-tight text-center break-words ${selected ? 'text-black' : 'text-zinc-100 group-hover:text-white'}`}>
                {label}
            </span>
        </button>
    );
};

const ScouterStat = ({ label, value, color }: { label: string, value: number, color: string }) => (
    <div className="flex items-center gap-2 mb-1">
        <span className="text-[10px] font-bold text-gray-400 w-8 text-right uppercase tracking-tighter">{label}</span>
        <div className="flex-1 h-2 bg-gray-900/80 border border-gray-700 rounded-sm flex p-[1px]">
            <div 
                className={`h-full ${color} shadow-[0_0_5px_currentColor] rounded-sm transition-all duration-500`} 
                style={{ width: `${value * 10}%` }} 
            />
        </div>
    </div>
);

export const isTouchMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return ua || (coarse && Math.min(window.innerWidth, window.innerHeight) <= 900);
};

export const isIOSDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return ua || touchMac;
};

export const isStandalonePWA = (): boolean => {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return !!nav.standalone || (window.matchMedia?.('(display-mode: fullscreen)').matches ?? false) || (window.matchMedia?.('(display-mode: standalone)').matches ?? false);
};

export const requestMobileFullscreenLandscape = async (): Promise<'ok' | 'ios-hint'> => {
  // iPhone Safari/WebKit blocks Element.requestFullscreen() and screen.orientation.lock() by OS policy.
  if (isIOSDevice()) {
    try { window.scrollTo(0, 1); } catch {}
    return 'ios-hint';
  }

  try {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Fullscreen can be blocked by iframe permissions
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape').catch(() => {});
    }
  } catch {
    // Orientation lock is not supported on all browsers
  }
  try {
    window.scrollTo(0, 1);
    window.dispatchEvent(new Event('resize'));
  } catch {}
  return 'ok';
};

export const GameCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const dragRef = useRef<{ active: boolean; lastX: number; pointerId: number | null }>({ active: false, lastX: 0, pointerId: null });
  const showcaseOriginRef = useRef<MenuTab>('HOME');

  const [gameState, setGameState] = useState<GameState>('MENU');
  const [menuTab, setMenuTab] = useState<MenuTab>('HOME');
  const [selectionPhase, setSelectionPhase] = useState<SelectionPhase>('P1');
  const [isGameOver, setIsGameOver] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissPortrait, setDismissPortrait] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [selectedP1, setSelectedP1] = useState<CharacterStyle | null>(null);
  const [selectedP2, setSelectedP2] = useState<CharacterStyle | null>(null);
  const [selectedMap, setSelectedMap] = useState<MapType>('PLAINS');
  const [showcaseStyle, setShowcaseStyle] = useState<CharacterStyle>('GOKU');
  const [showcaseInfo, setShowcaseInfo] = useState<ReturnType<GameEngine['getShowcaseInfo']>>(null);
  const [activeSaga, setActiveSaga] = useState<SagaId>('ALL');
  const [rosterSearch, setRosterSearch] = useState('');

  const q = rosterSearch.trim().toLowerCase();
  const filteredRoster = characterList.filter((ch) => {
    if (activeSaga !== 'ALL' && ch.saga !== activeSaga) return false;
    if (q && !ch.name.toLowerCase().includes(q) && !ch.id.toLowerCase().replace(/_/g, ' ').includes(q)) return false;
    return true;
  });
  const p1Entry = selectedP1 ? ROSTER_BY_ID[selectedP1] : null;
  const p2Entry = selectedP2 ? ROSTER_BY_ID[selectedP2] : null;

  useEffect(() => {
    const syncViewport = () => {
      const mobile = isTouchMobileDevice();
      const portrait = mobile && window.innerHeight > window.innerWidth;
      setIsMobile(mobile);
      setIsIOS(isIOSDevice());
      setIsStandalone(isStandalonePWA());
      setIsCompact(window.innerHeight < 560 || window.innerWidth < 768);
      setIsPortrait(portrait);
      if (!portrait) setDismissPortrait(false);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      vv?.removeEventListener('resize', syncViewport);
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    // Hard reset container to prevent stacking canvases
    containerRef.current.innerHTML = '';

    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let envTex: THREE.Texture | null = null;
    let engine: GameEngine | null = null;
    let handleResize: (() => void) | null = null;

    try {
      engine = new GameEngine();
      engineRef.current = engine;

      const isSoftwareGl = (() => {
        try {
          const testCanvas = document.createElement('canvas');
          const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param) || '');
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      isSoftwareGlRef.current = isSoftwareGl;
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      rendererRef.current = renderer;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setSize(window.innerWidth, window.innerHeight);
      const initialSettings = loadSettings();
      const maxDpr = initialSettings.graphics === 'PERFORMANCE' ? 1 : initialSettings.graphics === 'BALANCED' ? 1.5 : 2;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.shadowMap.enabled = !isSoftwareGl && initialSettings.graphics !== 'PERFORMANCE';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      containerRef.current.appendChild(renderer.domElement);
      engine.soundManager.setVolume(initialSettings.volume / 100);
      engine.soundManager.setMuted(initialSettings.muted);
      engine.setDifficulty(initialSettings.difficulty);
      engine.cameraShakeEnabled = initialSettings.cameraShake;

      // Ensure crisp procedural character texture sampling at grazing angles
      try {
        setTextureMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
      } catch {
        // Non-fatal fallback
      }

      // Procedural Studio Environment Reflection (PMREM RoomEnvironment)
      try {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        engine.scene.environment = envTex;
        engine.scene.environmentIntensity = 0.45;
        pmremGenerator.dispose();
      } catch {
        // Non-fatal if GPU driver skips PMREM
      }

      const activeEngine = engine;
      const activeRenderer = renderer;

      handleResize = () => {
        const w = window.innerWidth;
        const h = Math.max(1, window.innerHeight);
        activeEngine.camera.aspect = w / h;
        activeEngine.camera.updateProjectionMatrix();
        activeRenderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      const afterDraw = (cb: () => void) => {
        const gl = activeRenderer.getContext() as WebGL2RenderingContext;
        const sync = gl && typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        if (gl?.flush) gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync && gl?.deleteSync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl?.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl?.SIGNALED;
          if (gl && state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync && gl?.deleteSync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const animate = () => {
        if (disposed) return;
        try {
          activeEngine.update();
          activeRenderer.toneMappingExposure = THREE.MathUtils.lerp(
            activeRenderer.toneMappingExposure,
            activeEngine.currentExposure,
            0.08
          );
          activeRenderer.render(activeEngine.scene, activeEngine.camera);
        } catch (e) {
          console.error('Game Loop Error:', e);
        }
        if (isSoftwareGl) afterDraw(animate);
        else frameId = requestAnimationFrame(animate);
      };
      animate();
      setWebglError(null);
    } catch (err) {
      console.error('3D Engine Init Error:', err);
      setWebglError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL renderer.');
    }

    return () => {
      disposed = true;
      if (handleResize) window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      envTex?.dispose();
      engine?.dispose();
      if (renderer && containerRef.current && containerRef.current.contains(renderer.domElement)) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
      const interval = setInterval(() => {
          if (engineRef.current && engineRef.current.gameOver !== isGameOver) {
              setIsGameOver(engineRef.current.gameOver);
          }
      }, 200);
      return () => clearInterval(interval);
  }, [isGameOver]);

  useEffect(() => {
      if (gameState === 'CHAR_SELECT') {
          setSelectionPhase('P1');
          setSelectedP1(null);
          setSelectedP2(null);
          if(engineRef.current) {
              engineRef.current.clearCharacters(); 
              engineRef.current.setPreviewFocusPhase('P1');
          }
      }
  }, [gameState]);

  useEffect(() => {
      if (gameState === 'CHAR_SELECT' && engineRef.current) {
          engineRef.current.setPreviewFocusPhase(selectionPhase);
      }
  }, [gameState, selectionPhase]);

  useEffect(() => {
      if (gameState !== 'VIEW_CHARS') return;
      const timer = setInterval(() => {
          if (engineRef.current) {
              setShowcaseInfo(engineRef.current.getShowcaseInfo());
          }
      }, 150);
      return () => clearInterval(timer);
  }, [gameState]);

  const openViewCharacters = (origin: MenuTab = 'HOME') => {
      showcaseOriginRef.current = origin;
      engineRef.current?.soundManager.resume();
      const targetStyle = showcaseStyle || 'GOKU';
      engineRef.current?.enterShowcase(targetStyle);
      setShowcaseInfo(engineRef.current?.getShowcaseInfo() ?? null);
      setGameState('VIEW_CHARS');
  };

  const closeViewCharacters = () => {
      engineRef.current?.exitShowcase();
      setMenuTab(showcaseOriginRef.current);
      setGameState('MENU');
  };

  const selectShowcaseFighter = (style: CharacterStyle) => {
      setShowcaseStyle(style);
      engineRef.current?.setShowcaseCharacter(style);
      setShowcaseInfo(engineRef.current?.getShowcaseInfo() ?? null);
  };

  useEffect(() => {
      saveSettings(settings);
      const engine = engineRef.current;
      if (engine) {
          engine.soundManager.setVolume(settings.volume / 100);
          engine.soundManager.setMuted(settings.muted);
          engine.setDifficulty(settings.difficulty);
          engine.cameraShakeEnabled = settings.cameraShake;
      }
      const renderer = rendererRef.current;
      if (renderer && !isSoftwareGlRef.current) {
          const maxDpr = settings.graphics === 'PERFORMANCE' ? 1 : settings.graphics === 'BALANCED' ? 1.5 : 2;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
          renderer.shadowMap.enabled = settings.graphics !== 'PERFORMANCE';
          renderer.setSize(window.innerWidth, window.innerHeight);
      }
  }, [settings]);

  const updateSetting = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
      setSettings(prev => ({ ...prev, [key]: value }));
  };

  const confirmP1 = () => {
      if (selectedP1) {
          setSelectionPhase('P2');
      }
  };

  const handlePlayClick = () => {
      if (isMobile) {
          void requestMobileFullscreenLandscape();
      }
      setGameState('CHAR_SELECT');
  };

  const handleStartGame = () => {
      if (selectedP1 && selectedP2) {
          if (isMobile) {
              void requestMobileFullscreenLandscape();
          }
          engineRef.current?.startMatch(selectedP1, selectedP2, selectedMap);
          setIsGameOver(false);
          setGameState('GAME');
      }
  };

  const handleRestart = () => {
      if (!engineRef.current) return;
      engineRef.current.resetGame();
      setIsGameOver(false);
  }

  const handleTutorialClick = () => {
      engineRef.current?.soundManager.resume();
      setMenuTab('TUTORIAL');
  };

  const handleStartLiveTutorial = (stepIndex = 0) => {
      if (!engineRef.current) return;
      engineRef.current.soundManager.resume();
      if (isMobile) {
          void requestMobileFullscreenLandscape();
      }
      engineRef.current.startTutorial(stepIndex);
      setIsGameOver(false);
      setGameState('GAME');
  };

  const handleBackToMenu = () => {
      if (!engineRef.current) return;
      if (engineRef.current.isTutorial) {
          engineRef.current.exitTutorial();
      } else {
          engineRef.current.setMenuMode();
      }
      setIsGameOver(false);
      setMenuTab('HOME');
      setGameState('MENU');
      setSelectedP1(null);
      setSelectedP2(null);
  }

  const handleGoToCharSelect = () => {
      if (!engineRef.current) return;
      if (engineRef.current.isTutorial) {
          engineRef.current.exitTutorial();
      } else {
          engineRef.current.clearCharacters();
          engineRef.current.setMenuMode();
      }
      setIsGameOver(false);
      setSelectedP1(null);
      setSelectedP2(null);
      setSelectionPhase('P1');
      setGameState('CHAR_SELECT');
  };

  const selectCharacter = (style: CharacterStyle) => {
      if (selectionPhase === 'P1') {
          setSelectedP1(style);
          engineRef.current?.previewCharacter(style, true);
      } else {
          setSelectedP2(style);
          engineRef.current?.previewCharacter(style, false);
      }
  }
  
  const previewMap = (type: MapType) => {
      if (!engineRef.current || engineRef.current.currentMap === type) return;
      try {
          engineRef.current.buildMap(type);
      } catch (err) {
          console.error('Arena preview failed:', type, err);
      }
  };

  const confirmMapSelection = (type: MapType) => {
      setSelectedMap(type);
      previewMap(type);
  };

  const MapButton = ({ type, label, bg, selected }: { type: MapType, label: string, bg: string, selected: boolean }) => (
      <button 
          type="button"
          onMouseEnter={() => previewMap(type)}
          onClick={() => confirmMapSelection(type)}
          className={`
              w-full ${isCompact ? 'h-14 rounded-lg' : 'h-24 rounded-xl'} border-2 flex items-center justify-center relative overflow-hidden transition-all duration-200 cursor-pointer
              ${selected ? 'border-yellow-400 scale-[1.03] shadow-[0_0_20px_#eab308]' : 'border-gray-600 hover:border-white'}
              bg-gray-900
          `}
      >
          <div className={`absolute inset-0 opacity-40 ${bg}`} />
          <span className={`relative z-10 ${isCompact ? 'text-xs' : 'text-lg'} font-black italic text-white tracking-wider drop-shadow-lg text-center leading-tight px-2`}>{label}</span>
      </button>
  );

  return (
    <div className="relative w-full h-[100dvh] bg-black font-sans overflow-hidden">
      {/* 3D Canvas */}
      <div ref={containerRef} className="absolute inset-0 z-0" />
      
      {/* Decorative Overlays */}
      <div className="speed-lines absolute inset-0 opacity-20 pointer-events-none z-10" />

      {/* Mobile Portrait Rotate-to-Landscape Prompt (iPhone-safe with non-blocking fallback!) */}
      {isMobile && isPortrait && !dismissPortrait && (
          <div className="fixed inset-0 z-[10050] bg-black/95 flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
              <div className="w-16 h-10 border-4 border-yellow-400 rounded-md mb-5 animate-pulse flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 ml-auto mr-1" />
              </div>
              <h2 className="text-2xl font-black italic text-yellow-400 tracking-widest mb-2">
                  ROTATE TO LANDSCAPE
              </h2>
              {isIOS ? (
                  <div className="max-w-xs space-y-2.5 mb-6 text-xs text-gray-200 leading-relaxed">
                      <p>
                          Turn your iPhone sideways to play in landscape (make sure Portrait Orientation Lock is off in Control Center).
                      </p>
                      {!isStandalone && (
                          <p className="text-amber-300/95 bg-amber-500/12 border border-amber-400/35 rounded-lg px-3 py-2 text-[11px]">
                              iPhone browsers block auto-fullscreen. For true fullscreen without bars, tap{' '}
                              <span className="font-bold text-white">Share → Add to Home Screen</span> and launch from the icon.
                          </p>
                      )}
                  </div>
              ) : (
                  <p className="text-xs text-gray-300 max-w-xs mb-6">
                      Dragon Ball Z Rising Stars (Beta) plays best fullscreen in landscape orientation.
                  </p>
              )}
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs">
                  {!isIOS && (
                      <button
                          type="button"
                          onClick={() => void requestMobileFullscreenLandscape()}
                          className="w-full px-6 py-3 bg-yellow-500 active:bg-yellow-400 text-black font-black italic uppercase tracking-wider rounded border-2 border-white shadow-[0_0_24px_rgba(234,179,8,0.6)] cursor-pointer"
                      >
                          Fullscreen &amp; Rotate
                      </button>
                  )}
                  <button
                      type="button"
                      onClick={() => {
                          setDismissPortrait(true);
                          if (isIOS) void requestMobileFullscreenLandscape();
                      }}
                      className={`w-full px-6 py-2.5 font-bold uppercase tracking-wider rounded border cursor-pointer text-xs ${
                          isIOS
                              ? 'bg-amber-400 text-zinc-950 border-white font-black'
                              : 'bg-zinc-900 text-zinc-200 border-white/25 hover:bg-zinc-800'
                      }`}
                  >
                      {isIOS ? 'Continue' : 'Play in Portrait'}
                  </button>
              </div>
          </div>
      )}

      {/* Non-blocking WebGL Warning Banner */}
      {webglError && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[10020] bg-red-950/90 border border-red-400 text-red-100 text-xs px-4 py-2 rounded max-w-[90vw] text-center">
              3D Renderer Notice: {webglError}
          </div>
      )}
      
      {/* --- REDESIGNED HOME SCREEN WITH SETTINGS TAB --- */}
      {gameState === 'MENU' && (
          <div className="fixed inset-0 z-[9999] pointer-events-auto flex flex-col justify-between bg-gradient-to-r from-black/88 via-black/55 to-black/15 safe-left safe-right safe-bottom">
              {/* Top Minimal Tab Bar */}
              <header className={`flex items-center justify-between gap-4 ${isCompact ? 'px-4 pt-2 pb-1' : 'px-14 pt-8 pb-2'} shrink-0`}>
                  <div className={`${isCompact ? 'text-xs' : 'text-base'} font-black tracking-wide text-amber-400 whitespace-nowrap shrink-0`}>
                      Dragon Ball Z Rising Stars
                  </div>
                  <nav className={`flex items-center ${isCompact ? 'gap-4 text-xs' : 'gap-6 text-sm'} font-semibold`}>
                      <button
                          onClick={() => setMenuTab('HOME')}
                          className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              menuTab === 'HOME'
                                  ? 'border-amber-400 text-white'
                                  : 'border-transparent text-zinc-400 hover:text-white'
                          }`}
                      >
                          Home
                      </button>
                      <button
                          onClick={handleTutorialClick}
                          className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              menuTab === 'TUTORIAL'
                                  ? 'border-amber-400 text-white'
                                  : 'border-transparent text-zinc-400 hover:text-white'
                          }`}
                      >
                          Tutorial
                      </button>
                      <button
                          onClick={() => {
                              engineRef.current?.soundManager.resume();
                              setMenuTab('SETTINGS');
                          }}
                          className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              menuTab === 'SETTINGS'
                                  ? 'border-amber-400 text-white'
                                  : 'border-transparent text-zinc-400 hover:text-white'
                          }`}
                      >
                          Settings
                      </button>
                  </nav>
              </header>

              {/* Main Content Column (items-start + my-auto prevents negative top clipping on short screens!) */}
              <main className={`flex-1 flex items-start ${isCompact ? 'px-4 py-1.5' : 'px-14 py-3'} overflow-y-auto min-h-0 custom-scrollbar`}>
                  {menuTab === 'HOME' && (
                      <div className="max-w-xl w-full my-auto">
                          <div className="text-xs md:text-sm font-semibold text-amber-300/95 tracking-widest uppercase mb-2">
                              Dragon Ball Z
                          </div>
                          <h1 className={`${isCompact ? 'text-3xl' : 'text-7xl'} font-black italic text-white leading-[0.95] tracking-tight text-balance`}>
                              Rising Stars{' '}
                              <span className={`${isCompact ? 'text-base' : 'text-3xl'} font-bold not-italic text-amber-400 tracking-normal align-top`}>
                                  (Beta)
                              </span>
                          </h1>
                          <p className={`${isCompact ? 'mt-2 text-xs' : 'mt-5 text-base'} text-zinc-300 max-w-md leading-relaxed`}>
                              3D arena combat with high-speed flight, instant vanish follow-up chains, transformations, and evolving specials.
                          </p>

                          <div className={`${isCompact ? 'mt-4 gap-2.5' : 'mt-8 gap-3.5'} flex flex-wrap items-center`}>
                              <button
                                  type="button"
                                  onClick={() => {
                                      engineRef.current?.soundManager.resume();
                                      handlePlayClick();
                                  }}
                                  className={`${isCompact ? 'px-7 py-2.5 text-base' : 'px-12 py-4 text-2xl'} bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-zinc-950 font-black italic tracking-wide rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_8px_28px_rgba(245,158,11,0.35)]`}
                              >
                                  Play
                              </button>
                              <button
                                  type="button"
                                  onClick={() => {
                                      engineRef.current?.soundManager.resume();
                                      openViewCharacters('HOME');
                                  }}
                                  className={`${isCompact ? 'px-4 py-2.5 text-xs' : 'px-6 py-4 text-base'} border border-amber-400/55 hover:border-amber-300 text-amber-200 hover:text-zinc-950 hover:bg-amber-300 font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-amber-400/12`}
                              >
                                  View Characters
                              </button>
                              <button
                                  type="button"
                                  onClick={handleTutorialClick}
                                  className={`${isCompact ? 'px-4 py-2.5 text-xs' : 'px-6 py-4 text-base'} border border-sky-400/55 hover:border-sky-300 text-sky-200 hover:text-zinc-950 hover:bg-sky-300 font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-sky-500/14`}
                              >
                                  Tutorial
                              </button>
                              <button
                                  type="button"
                                  onClick={() => setMenuTab('SETTINGS')}
                                  className={`${isCompact ? 'px-4 py-2.5 text-xs' : 'px-6 py-4 text-base'} border border-white/20 hover:border-white/50 text-white font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-white/5 hover:bg-white/10`}
                              >
                                  Settings
                              </button>
                          </div>
                      </div>
                  )}
              </main>

              {/* Fullscreen Dark Liquid Crystal Settings Page */}
              {menuTab === 'SETTINGS' && (
                  <SettingsPage
                      settings={settings}
                      isCompact={isCompact}
                      onUpdateSetting={updateSetting}
                      onResetDefaults={() => setSettings({ ...DEFAULT_SETTINGS })}
                      onClose={() => setMenuTab('HOME')}
                      onOpenViewCharacters={() => openViewCharacters('SETTINGS')}
                      onOpenTutorial={() => setMenuTab('TUTORIAL')}
                  />
              )}

              {/* Fullscreen Multi-Section Tutorial Page */}
              {menuTab === 'TUTORIAL' && (
                  <TutorialPage
                      isCompact={isCompact}
                      onBack={() => setMenuTab('HOME')}
                      onLaunchPractice={handleStartLiveTutorial}
                      onOpenSettings={() => setMenuTab('SETTINGS')}
                  />
              )}

              {/* Footer with Creator Credit & Social Links */}
              <footer className="px-6 md:px-14 pb-2.5 md:pb-5 flex flex-wrap items-center justify-between gap-2 text-[10px] md:text-xs text-zinc-400">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-zinc-300 font-medium whitespace-nowrap">
                          Created by <span className="text-amber-300 font-bold">Tasawar Ahmed Shuddho</span>
                      </span>
                      <div className="flex items-center gap-2">
                          <a
                              href="https://www.facebook.com/tasawar.shuddho"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Facebook"
                              className="text-zinc-400 hover:text-amber-300 transition-colors"
                          >
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                              </svg>
                          </a>
                          <a
                              href="https://github.com/Shuddho11288"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="GitHub"
                              className="text-zinc-400 hover:text-amber-300 transition-colors"
                          >
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                              </svg>
                          </a>
                          <a
                              href="https://www.linkedin.com/in/tasawar-shuddho/"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="LinkedIn"
                              className="text-zinc-400 hover:text-amber-300 transition-colors"
                          >
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                              </svg>
                          </a>
                          <a
                              href="https://www.instagram.com/shu_ddho/"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Instagram"
                              className="text-zinc-400 hover:text-amber-300 transition-colors"
                          >
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 01-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 017.8 2m-.2 2A3.6 3.6 0 004 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 003.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 011.25 1.25A1.25 1.25 0 0117.25 8 1.25 1.25 0 0116 6.75a1.25 1.25 0 011.25-1.25M12 7a5 5 0 015 5 5 5 0 01-5 5 5 5 0 01-5-5 5 5 0 015-5m0 2a3 3 0 00-3 3 3 3 0 003 3 3 3 0 003-3 3 3 0 00-3-3z" />
                              </svg>
                          </a>
                          <a
                              href="https://www.youtube.com/@tasawarshuddho"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="YouTube"
                              className="text-zinc-400 hover:text-amber-300 transition-colors"
                          >
                              <svg className="w-4 h-4 md:w-4.5 md:h-4.5" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                              </svg>
                          </a>
                      </div>
                  </div>
                  <div className="pointer-events-none hidden sm:block">
                      WASD Move · J Rush · K Heavy · X Counter · Ctrl+1–4 Specials
                  </div>
              </footer>
          </div>
      )}

      {/* --- VIEW CHARACTERS 3D ANIMATION SHOWCASE --- */}
      {gameState === 'VIEW_CHARS' && (
          <div className="absolute inset-0 z-50 pointer-events-auto overflow-hidden">
              {/* Interactive 360-Degree Horizontal Turntable Drag Zone */}
              <div
                  className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={(e) => {
                      dragRef.current = { active: true, lastX: e.clientX, pointerId: e.pointerId };
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                  }}
                  onPointerMove={(e) => {
                      if (!dragRef.current.active) return;
                      const dx = e.clientX - dragRef.current.lastX;
                      dragRef.current.lastX = e.clientX;
                      engineRef.current?.rotateShowcase(dx * 0.0115);
                  }}
                  onPointerUp={(e) => {
                      dragRef.current.active = false;
                      try {
                          if (dragRef.current.pointerId !== null) e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
                      } catch {}
                      dragRef.current.pointerId = null;
                  }}
                  onPointerCancel={() => {
                      dragRef.current.active = false;
                      dragRef.current.pointerId = null;
                  }}
              />

              {/* Subtle Top/Bottom Contrast Scrim */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/65 pointer-events-none z-[11]" />

              {/* Top Bar */}
              <div className="absolute top-0 left-0 right-0 px-4 md:px-6 py-2.5 md:py-3 flex items-center justify-between gap-4 z-20 pointer-events-none safe-left safe-right">
                  <button
                      type="button"
                      onClick={closeViewCharacters}
                      className="pointer-events-auto px-4 py-1.5 bg-zinc-950/88 hover:bg-zinc-800 border border-white/20 text-white text-xs md:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                      {showcaseOriginRef.current === 'SETTINGS' ? '← Back to Settings' : '← Back to Home'}
                  </button>
                  <div className="text-right pointer-events-none">
                      <h2 className={`${isCompact ? 'text-sm' : 'text-2xl'} font-black italic text-white leading-none uppercase`}>
                          View Characters
                      </h2>
                      <div className={`${isCompact ? 'text-[10px]' : 'text-xs'} text-amber-300/95 font-medium truncate`}>
                          {showcaseStyle.replace(/_/g, ' ')}
                          {showcaseInfo?.formName ? ` · ${showcaseInfo.formName}` : ''}
                          {showcaseInfo?.activeLabel ? ` · ${showcaseInfo.activeLabel}` : ''}
                      </div>
                  </div>
              </div>

              {/* Left Roster Selector Panel */}
              <div className="absolute top-14 md:top-16 bottom-3 left-2.5 md:left-5 w-[160px] sm:w-[200px] md:w-[240px] z-20 pointer-events-auto safe-left safe-bottom flex flex-col">
                  <div className="bg-zinc-950/92 border border-white/15 rounded-xl p-2 flex flex-col h-full min-h-0 shadow-2xl">
                      <div className="text-[11px] font-semibold text-zinc-400 px-1 pb-1.5 flex items-center justify-between">
                          <span>Roster</span>
                          <span className="tabular-nums text-amber-300">{filteredRoster.length}/{characterList.length}</span>
                      </div>
                      <div className="flex gap-1 overflow-x-auto pb-1.5 mb-1.5 border-b border-white/10">
                          {SAGA_TABS.map((tab) => {
                              const active = activeSaga === tab.id;
                              return (
                                  <button
                                      key={tab.id}
                                      type="button"
                                      onClick={() => setActiveSaga(tab.id)}
                                      className={`px-1.5 py-0.5 text-[9px] font-bold uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                                          active ? 'border-amber-400 text-amber-300' : 'border-transparent text-zinc-400 hover:text-white'
                                      }`}
                                  >
                                      {tab.label}
                                  </button>
                              );
                          })}
                      </div>
                      <div className="relative mb-1.5">
                          <input
                              type="text"
                              value={rosterSearch}
                              onChange={(e) => setRosterSearch(e.target.value)}
                              placeholder="Search 100 fighters..."
                              className="w-full px-2 py-1 text-[10px] rounded-md bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                          />
                          {rosterSearch && (
                              <button
                                  type="button"
                                  onClick={() => setRosterSearch('')}
                                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-zinc-400 hover:text-white cursor-pointer"
                              >
                                  ×
                              </button>
                          )}
                      </div>
                      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
                          {filteredRoster.length === 0 ? (
                              <div className="text-center py-6 text-[10px] text-zinc-400">
                                  No fighters match.
                                  <button type="button" onClick={() => { setActiveSaga('ALL'); setRosterSearch(''); }} className="block mx-auto mt-1 text-amber-400 hover:underline cursor-pointer">
                                      Reset filters
                                  </button>
                              </div>
                          ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                                  {filteredRoster.map((ch) => {
                                      const active = showcaseStyle === ch.id;
                                      return (
                                          <button
                                              key={ch.id}
                                              type="button"
                                              onClick={() => selectShowcaseFighter(ch.id)}
                                              className={`relative min-h-[36px] rounded-md border text-[8.5px] md:text-[9px] font-bold uppercase leading-tight px-1 py-1.5 flex items-center justify-center text-center transition-all cursor-pointer overflow-hidden ${
                                                  active
                                                      ? 'bg-amber-400 border-white text-zinc-950 shadow-md scale-[1.03]'
                                                      : 'bg-zinc-900/90 border-white/10 text-zinc-200 hover:bg-zinc-800 hover:border-white/30'
                                              }`}
                                          >
                                              <span className={`absolute bottom-0 left-0 right-0 h-[2px] ${ch.color} opacity-80`} />
                                              <span className="relative z-10">{ch.name}</span>
                                          </button>
                                      );
                                  })}
                              </div>
                          )}
                      </div>
                  </div>
              </div>

              {/* Right Animation Controls Panel */}
              <div className="absolute top-14 md:top-16 bottom-3 right-2.5 md:right-5 w-[205px] sm:w-[240px] md:w-[272px] z-20 pointer-events-auto safe-right safe-bottom flex flex-col">
                  <div className="bg-zinc-950/88 border border-white/12 rounded-xl p-3 flex flex-col gap-3 h-full overflow-y-auto custom-scrollbar backdrop-blur-sm shadow-2xl">
                      {/* Forms / Transformations */}
                      <div>
                          <div className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                              Transformations
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                              {(showcaseInfo?.forms || []).map((f) => {
                                  const isCurr = showcaseInfo?.formIndex === f.idx;
                                  return (
                                      <button
                                          key={`${showcaseStyle}-${f.name}-${f.idx}`}
                                          type="button"
                                          onClick={() => {
                                              engineRef.current?.setShowcaseForm(f.idx);
                                              setShowcaseInfo(engineRef.current?.getShowcaseInfo() ?? null);
                                          }}
                                          className={`px-2 py-1 rounded-md text-[10px] md:text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                              isCurr
                                                  ? 'bg-amber-400 border-amber-200 text-zinc-950'
                                                  : 'bg-white/5 border-white/12 text-zinc-200 hover:bg-white/15'
                                          }`}
                                      >
                                          {f.name}
                                      </button>
                                  );
                              })}
                          </div>
                      </div>

                      {/* Basic Action Animations */}
                      <div className="border-t border-white/10 pt-2.5">
                          <div className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                              Actions
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                              {([
                                  { id: 'MELEE', label: 'Melee Combo' },
                                  { id: 'HEAVY', label: 'Heavy Blow' },
                                  { id: 'KI_CHARGE', label: 'Ki Charge' },
                                  { id: 'TRANSFORM', label: 'Next Form' },
                                  { id: 'GUARD', label: 'Guard' },
                                  { id: 'VANISH', label: 'Vanish Step' },
                                  { id: 'IDLE', label: 'Idle Stance' },
                              ] as const).map((act) => (
                                  <button
                                      key={act.id}
                                      type="button"
                                      onClick={() => {
                                          engineRef.current?.playShowcaseAction(act.id);
                                          setShowcaseInfo(engineRef.current?.getShowcaseInfo() ?? null);
                                      }}
                                      className={`px-2 py-1.5 rounded-md text-[10px] md:text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                          act.id === 'IDLE' ? 'col-span-2 bg-white/5 border-white/12 text-zinc-300 hover:bg-white/15' : 'bg-white/8 border-white/15 text-white hover:bg-amber-400/25 hover:border-amber-300/60'
                                      }`}
                                  >
                                      {act.label}
                                  </button>
                              ))}
                          </div>
                      </div>

                      {/* Unique Special Attacks */}
                      <div className="border-t border-white/10 pt-2.5">
                          <div className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                              Special Attacks
                          </div>
                          <div className="flex flex-col gap-1.5">
                              {(showcaseInfo?.specials || []).map((sp) => {
                                  const accent = `#${sp.colorMain.toString(16).padStart(6, '0')}`;
                                  return (
                                      <button
                                          key={`${showcaseStyle}-${showcaseInfo?.formIndex}-${sp.name}-${sp.idx}`}
                                          type="button"
                                          onClick={() => {
                                              engineRef.current?.playShowcaseSpecial(sp.idx);
                                              setShowcaseInfo(engineRef.current?.getShowcaseInfo() ?? null);
                                          }}
                                          className="w-full text-left px-2.5 py-2 rounded-md border border-white/12 bg-white/6 hover:bg-white/15 transition-colors cursor-pointer flex items-center justify-between gap-2"
                                      >
                                          <div className="min-w-0">
                                              <div className="text-[11px] font-bold text-white truncate">
                                                  {sp.name}
                                              </div>
                                              <div className="text-[9px] text-zinc-400 uppercase tracking-wide">
                                                  {sp.kind.replace(/_/g, ' ')}
                                              </div>
                                          </div>
                                          <span
                                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                                              style={{ backgroundColor: accent }}
                                          />
                                      </button>
                                  );
                              })}
                          </div>
                      </div>
                  </div>
              </div>

              {/* Center Bottom Turntable Controls */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-auto safe-bottom">
                  <div className="flex items-center gap-1 bg-zinc-950/88 border border-white/15 rounded-lg p-1 shadow-xl">
                      <button
                          type="button"
                          onClick={() => engineRef.current?.rotateShowcase(-Math.PI / 4)}
                          className="w-8 h-8 flex items-center justify-center rounded text-white hover:bg-white/15 active:bg-white/25 text-base font-bold cursor-pointer"
                          aria-label="Rotate left"
                      >
                          &#8592;
                      </button>
                      <button
                          type="button"
                          onClick={() => engineRef.current?.setShowcaseYaw(0)}
                          className="px-2.5 h-8 rounded text-[11px] font-semibold text-zinc-200 hover:bg-white/15 active:bg-white/25 cursor-pointer whitespace-nowrap"
                      >
                          Front
                      </button>
                      <button
                          type="button"
                          onClick={() => engineRef.current?.setShowcaseYaw(Math.PI)}
                          className="px-2.5 h-8 rounded text-[11px] font-semibold text-zinc-200 hover:bg-white/15 active:bg-white/25 cursor-pointer whitespace-nowrap"
                      >
                          Back
                      </button>
                      <button
                          type="button"
                          onClick={() => engineRef.current?.rotateShowcase(Math.PI / 4)}
                          className="w-8 h-8 flex items-center justify-center rounded text-white hover:bg-white/15 active:bg-white/25 text-base font-bold cursor-pointer"
                          aria-label="Rotate right"
                      >
                          &#8594;
                      </button>
                  </div>
                  <span className="text-[10px] text-zinc-300/90 pointer-events-none hidden sm:block">
                      Drag fighter to rotate 360°
                  </span>
              </div>
          </div>
      )}

      {/* --- CHARACTER SELECT SCREEN --- */}
      {gameState === 'CHAR_SELECT' && (
          <div className="absolute inset-0 z-50 pointer-events-auto overflow-hidden">
              
              {/* Interactive 360-Degree Horizontal Drag/Swipe Turntable Zone */}
              <div
                  className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={(e) => {
                      dragRef.current = { active: true, lastX: e.clientX, pointerId: e.pointerId };
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                  }}
                  onPointerMove={(e) => {
                      if (!dragRef.current.active) return;
                      const dx = e.clientX - dragRef.current.lastX;
                      dragRef.current.lastX = e.clientX;
                      engineRef.current?.rotatePreview(selectionPhase === 'P1', dx * 0.0115);
                  }}
                  onPointerUp={(e) => {
                      dragRef.current.active = false;
                      try {
                          if (dragRef.current.pointerId !== null) e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
                      } catch {}
                      dragRef.current.pointerId = null;
                  }}
                  onPointerCancel={() => {
                      dragRef.current.active = false;
                      dragRef.current.pointerId = null;
                  }}
              />

              {/* Background Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/70 pointer-events-none z-[11]" />

              {/* TOP HEADER */}
              <div className={`absolute top-0 left-0 right-0 ${isCompact ? 'px-2 pt-1' : 'p-4'} flex justify-center items-start pointer-events-none z-40 safe-left safe-right`}>
                  <button
                      type="button"
                      onClick={handleBackToMenu}
                      className={`pointer-events-auto absolute ${isCompact ? 'left-2 top-1 px-2.5 py-1 text-[10px]' : 'left-5 top-4 px-4 py-1.5 text-xs md:text-sm'} bg-zinc-950/90 hover:bg-zinc-800 border border-white/25 text-white font-bold rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors shadow-lg z-50`}
                  >
                      ← Home
                  </button>
                  <div className={`bg-black/82 ${isCompact ? 'px-4 py-1' : 'px-12 py-2'} border-b-2 border-yellow-500 rounded-b-xl shadow-lg`}>
                      <h2 className={`${isCompact ? 'text-sm tracking-wider' : 'text-3xl tracking-widest'} font-black text-white italic drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] leading-tight whitespace-nowrap`}>
                          {selectionPhase === 'P1' ? "SELECT YOUR FIGHTER" : "SELECT OPPONENT"}
                      </h2>
                  </div>
              </div>

              {/* 360° Turntable Controls on the Open Fighter Side */}
              {((selectionPhase === 'P1' && selectedP1) || (selectionPhase === 'P2' && selectedP2)) && (
                  <div className={`absolute ${isCompact ? 'bottom-2' : 'bottom-7'} z-30 safe-bottom flex flex-col items-center gap-1 pointer-events-auto ${
                      selectionPhase === 'P1'
                        ? isCompact ? 'right-3 safe-right' : 'right-14 safe-right'
                        : isCompact ? 'left-3 safe-left' : 'left-14 safe-left'
                  }`}>
                      <div className="flex items-center gap-1 bg-zinc-950/88 border border-white/15 rounded-lg p-1 shadow-xl">
                          <button
                              type="button"
                              onClick={() => engineRef.current?.rotatePreview(selectionPhase === 'P1', -Math.PI / 4)}
                              className={`${isCompact ? 'w-7 h-7 text-sm' : 'w-10 h-9 text-base'} flex items-center justify-center rounded text-white hover:bg-white/15 active:bg-white/25 font-bold cursor-pointer`}
                              aria-label="Rotate left"
                          >
                              &#8592;
                          </button>
                          <button
                              type="button"
                              onClick={() => engineRef.current?.setPreviewYaw(selectionPhase === 'P1', 0)}
                              className={`${isCompact ? 'px-2 h-7 text-[10px]' : 'px-2.5 h-9 text-xs'} rounded font-semibold text-zinc-200 hover:bg-white/15 active:bg-white/25 cursor-pointer whitespace-nowrap shrink-0`}
                          >
                              Front
                          </button>
                          <button
                              type="button"
                              onClick={() => engineRef.current?.setPreviewYaw(selectionPhase === 'P1', Math.PI)}
                              className={`${isCompact ? 'px-2 h-7 text-[10px]' : 'px-2.5 h-9 text-xs'} rounded font-semibold text-zinc-200 hover:bg-white/15 active:bg-white/25 cursor-pointer whitespace-nowrap shrink-0`}
                          >
                              Back
                          </button>
                          <button
                              type="button"
                              onClick={() => engineRef.current?.rotatePreview(selectionPhase === 'P1', Math.PI / 4)}
                              className={`${isCompact ? 'w-7 h-7 text-sm' : 'w-10 h-9 text-base'} flex items-center justify-center rounded text-white hover:bg-white/15 active:bg-white/25 font-bold cursor-pointer`}
                              aria-label="Rotate right"
                          >
                              &#8594;
                          </button>
                      </div>
                      <span className={`${isCompact ? 'text-[9px]' : 'text-xs'} text-zinc-300/90 tracking-wide pointer-events-none`}>
                          Drag fighter to rotate 360°
                      </span>
                  </div>
              )}

              {/* SELECTION UI - SEQUENTIAL */}
              
              {/* PLAYER 1 SELECTION (LEFT) */}
              <div className={`absolute ${isCompact ? 'top-8 bottom-1 p-1.5 w-[56vw] max-w-[410px] min-w-[235px]' : 'top-0 bottom-0 p-6 w-[44vw] max-w-[440px] min-w-[320px]'} left-0 flex flex-col justify-end safe-left safe-bottom z-20 transition-all duration-400 ease-out ${selectionPhase === 'P1' ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-full pointer-events-none'}`}>
                  {/* P1 Badge (Desktop only) */}
                  {!isCompact && (
                      <div className="absolute top-24 left-6 bg-gradient-to-r from-blue-600 to-transparent px-4 py-1 border-l-4 border-blue-400 rounded-r-lg">
                          <span className="text-xl font-black text-white italic tracking-widest block">PLAYER 1</span>
                      </div>
                  )}

                  {/* Character Info Card */}
                  <div className={`bg-gray-900/92 border border-gray-600/80 ${isCompact ? 'rounded-xl p-2 h-full' : 'rounded-2xl p-5 max-h-[75vh]'} relative flex flex-col shadow-[0_0_40px_rgba(0,0,0,0.85)] min-h-0`}>
                      <div className="flex flex-col h-full min-h-0">
                           <div className="flex items-baseline justify-between gap-2 mb-1">
                               <h2 className={`${isCompact ? 'text-base' : 'text-4xl'} font-black text-white italic uppercase leading-none drop-shadow-md truncate`}>
                                   {selectedP1 ? selectedP1.replace(/_/g, ' ') : "SELECT"}
                               </h2>
                               <span className={`${isCompact ? 'text-[9px]' : 'text-xs'} text-blue-400 font-bold tracking-wider uppercase whitespace-nowrap shrink-0`}>
                                   {selectedP1 ? "P1 READY" : "TAP FIGHTER"}
                               </span>
                           </div>

                           {/* P1 Stats & Signature Move (Desktop only) */}
                           {!isCompact && (
                               <div className="mb-2 opacity-95">
                                   <ScouterStat label="ATK" value={p1Entry ? p1Entry.stats.atk : 0} color="bg-red-500" />
                                   <ScouterStat label="SPD" value={p1Entry ? p1Entry.stats.spd : 0} color="bg-green-500" />
                                   <ScouterStat label="KI" value={p1Entry ? p1Entry.stats.ki : 0} color="bg-yellow-500" />
                                   {p1Entry && (
                                       <div className="mt-1 text-[10px] text-zinc-300 truncate">
                                           <span className="text-sky-400 font-bold uppercase">Signature:</span> {p1Entry.canonMoves.b} · {p1Entry.canonMoves.u}
                                       </div>
                                   )}
                               </div>
                           )}

                           {/* Saga Tabs & Search */}
                           <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-1 border-b border-zinc-800 shrink-0">
                               {SAGA_TABS.map((tab) => {
                                   const active = activeSaga === tab.id;
                                   const count = tab.id === 'ALL' ? characterList.length : characterList.filter((c) => c.saga === tab.id).length;
                                   return (
                                       <button
                                           key={tab.id}
                                           type="button"
                                           onClick={() => setActiveSaga(tab.id)}
                                           className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                                               active ? 'border-sky-400 text-sky-300' : 'border-transparent text-zinc-400 hover:text-white'
                                           }`}
                                       >
                                           {tab.label} <span className="opacity-65 tabular-nums">{count}</span>
                                       </button>
                                   );
                               })}
                           </div>
                           <div className="relative mb-1.5 shrink-0">
                               <input
                                   type="text"
                                   value={rosterSearch}
                                   onChange={(e) => setRosterSearch(e.target.value)}
                                   placeholder="Search 100 fighters..."
                                   className="w-full px-2.5 py-1 text-[11px] rounded-md bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-sky-400"
                               />
                               {rosterSearch && (
                                   <button
                                       type="button"
                                       onClick={() => setRosterSearch('')}
                                       className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                                   >
                                       ×
                                   </button>
                               )}
                           </div>

                           {/* P1 Scrollable Compact Grid */}
                           <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-0 bg-black/55 rounded-lg p-1.5 border border-zinc-800">
                               {filteredRoster.length === 0 ? (
                                   <div className="text-center py-6 text-[11px] text-zinc-400">
                                       No fighters match &ldquo;{rosterSearch}&rdquo;.
                                       <button type="button" onClick={() => { setActiveSaga('ALL'); setRosterSearch(''); }} className="block mx-auto mt-1 text-sky-400 hover:underline cursor-pointer">
                                           Clear search
                                       </button>
                                   </div>
                               ) : (
                                   <div className={`grid ${isCompact ? 'grid-cols-3 gap-1' : 'grid-cols-5 gap-1'}`}>
                                       {filteredRoster.map(c => (
                                           <CharButton 
                                              key={c.id} 
                                              style={c.id} 
                                              label={c.name} 
                                              color={c.color} 
                                              selected={selectedP1 === c.id} 
                                              onClick={() => selectCharacter(c.id)} 
                                              borderColor="blue-400"
                                           />
                                       ))}
                                   </div>
                               )}
                           </div>
                           
                           {/* Confirm P1 Button */}
                           {selectedP1 && (
                               <button 
                                   type="button"
                                   onClick={confirmP1}
                                   className={`mt-1.5 ${isCompact ? 'py-1.5 text-xs rounded-lg' : 'mt-4 py-3 text-base rounded-xl'} w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-black uppercase tracking-wider shadow-lg transition-transform hover:scale-[1.01] cursor-pointer shrink-0`}
                               >
                                   NEXT: OPPONENT
                               </button>
                           )}
                      </div>
                  </div>
              </div>

              {/* PLAYER 2 SELECTION (RIGHT) */}
              <div className={`absolute ${isCompact ? 'top-8 bottom-1 p-1.5 w-[56vw] max-w-[410px] min-w-[235px]' : 'top-0 bottom-0 p-6 w-[44vw] max-w-[440px] min-w-[320px]'} right-0 flex flex-col justify-end safe-right safe-bottom z-20 items-end transition-all duration-400 ease-out ${selectionPhase === 'P2' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full pointer-events-none'}`}>
                  {/* P2 Badge (Desktop only) */}
                  {!isCompact && (
                      <div className="absolute top-24 right-6 bg-gradient-to-l from-red-600 to-transparent px-4 py-1 border-r-4 border-red-400 rounded-l-lg">
                          <span className="text-xl font-black text-white italic tracking-widest block">PLAYER 2 (CPU)</span>
                      </div>
                  )}

                  {/* Character Info Card */}
                  <div className={`bg-gray-900/92 border border-gray-600/80 ${isCompact ? 'rounded-xl p-2 h-full' : 'rounded-2xl p-5 max-h-[75vh]'} relative w-full flex flex-col shadow-[0_0_40px_rgba(0,0,0,0.85)] min-h-0`}>
                      <div className="flex flex-col h-full min-h-0">
                           <div className="flex items-baseline justify-between gap-2 mb-1">
                               <span className={`${isCompact ? 'text-[9px]' : 'text-xs'} text-red-400 font-bold tracking-wider uppercase whitespace-nowrap shrink-0`}>
                                   {selectedP2 ? "CPU READY" : "TAP OPPONENT"}
                               </span>
                               <h2 className={`${isCompact ? 'text-base' : 'text-4xl'} font-black text-white italic uppercase leading-none drop-shadow-md truncate text-right`}>
                                   {selectedP2 ? selectedP2.replace(/_/g, ' ') : "SELECT"}
                               </h2>
                           </div>

                           {/* P2 Stats & Signature Move (Desktop only) */}
                           {!isCompact && (
                               <div className="mb-2 opacity-95">
                                   <ScouterStat label="ATK" value={p2Entry ? p2Entry.stats.atk : 0} color="bg-red-500" />
                                   <ScouterStat label="SPD" value={p2Entry ? p2Entry.stats.spd : 0} color="bg-green-500" />
                                   <ScouterStat label="KI" value={p2Entry ? p2Entry.stats.ki : 0} color="bg-yellow-500" />
                                   {p2Entry && (
                                       <div className="mt-1 text-[10px] text-zinc-300 truncate text-right">
                                           <span className="text-red-400 font-bold uppercase">Signature:</span> {p2Entry.canonMoves.b} · {p2Entry.canonMoves.u}
                                       </div>
                                   )}
                               </div>
                           )}

                           {/* Saga Tabs & Search */}
                           <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-1 border-b border-zinc-800 shrink-0">
                               {SAGA_TABS.map((tab) => {
                                   const active = activeSaga === tab.id;
                                   const count = tab.id === 'ALL' ? characterList.length : characterList.filter((c) => c.saga === tab.id).length;
                                   return (
                                       <button
                                           key={tab.id}
                                           type="button"
                                           onClick={() => setActiveSaga(tab.id)}
                                           className={`px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                                               active ? 'border-red-400 text-red-300' : 'border-transparent text-zinc-400 hover:text-white'
                                           }`}
                                       >
                                           {tab.label} <span className="opacity-65 tabular-nums">{count}</span>
                                       </button>
                                   );
                               })}
                           </div>
                           <div className="relative mb-1.5 shrink-0">
                               <input
                                   type="text"
                                   value={rosterSearch}
                                   onChange={(e) => setRosterSearch(e.target.value)}
                                   placeholder="Search 100 fighters..."
                                   className="w-full px-2.5 py-1 text-[11px] rounded-md bg-zinc-950 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:border-red-400"
                               />
                               {rosterSearch && (
                                   <button
                                       type="button"
                                       onClick={() => setRosterSearch('')}
                                       className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                                   >
                                       ×
                                   </button>
                               )}
                           </div>

                           {/* P2 Scrollable Compact Grid */}
                           <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-0 bg-black/55 rounded-lg p-1.5 border border-zinc-800">
                               {filteredRoster.length === 0 ? (
                                   <div className="text-center py-6 text-[11px] text-zinc-400">
                                       No fighters match &ldquo;{rosterSearch}&rdquo;.
                                       <button type="button" onClick={() => { setActiveSaga('ALL'); setRosterSearch(''); }} className="block mx-auto mt-1 text-red-400 hover:underline cursor-pointer">
                                           Clear search
                                       </button>
                                   </div>
                               ) : (
                                   <div className={`grid ${isCompact ? 'grid-cols-3 gap-1' : 'grid-cols-5 gap-1'}`}>
                                       {filteredRoster.map(c => (
                                           <CharButton 
                                              key={c.id} 
                                              style={c.id} 
                                              label={c.name} 
                                              color={c.color} 
                                              selected={selectedP2 === c.id} 
                                              onClick={() => selectCharacter(c.id)} 
                                              borderColor="red-400"
                                           />
                                       ))}
                                   </div>
                               )}
                           </div>

                           {/* Navigation Buttons for P2 Phase */}
                           <div className={`flex gap-2 shrink-0 ${isCompact ? 'mt-1.5' : 'mt-4'}`}>
                               <button 
                                   type="button"
                                   onClick={() => setSelectionPhase('P1')}
                                   className={`flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold ${isCompact ? 'py-1.5 text-xs rounded-lg' : 'py-3 text-base rounded-xl'} uppercase tracking-wider cursor-pointer`}
                               >
                                   BACK
                               </button>
                               {selectedP2 && (
                                   <button 
                                       type="button"
                                       onClick={() => setGameState('MAP_SELECT')}
                                       className={`flex-[2] bg-gradient-to-r from-yellow-500 to-yellow-400 hover:from-yellow-400 hover:to-yellow-300 text-black font-black ${isCompact ? 'py-1.5 text-xs rounded-lg' : 'py-3 text-base rounded-xl'} uppercase tracking-wider shadow-lg transition-transform hover:scale-[1.01] cursor-pointer`}
                                   >
                                       NEXT: MAP
                                   </button>
                               )}
                           </div>
                      </div>
                  </div>
              </div>

          </div>
      )}

      {/* --- MAP SELECT SCREEN --- */}
      {gameState === 'MAP_SELECT' && (
          <div className={`absolute inset-0 flex flex-col items-center justify-center z-50 pointer-events-auto bg-black/60 ${isCompact ? 'p-2.5' : 'p-6'} safe-left safe-right safe-bottom`}>
              <h2 className={`${isCompact ? 'text-xl mb-2' : 'text-5xl mb-8'} text-white font-black italic tracking-widest text-center`}>SELECT ARENA</h2>
              
              <div className={`grid ${isCompact ? 'grid-cols-4 gap-2 mb-2.5 max-h-[60dvh] p-2' : 'grid-cols-3 lg:grid-cols-4 gap-5 mb-8 max-h-[58dvh] p-4'} w-full max-w-6xl overflow-y-auto custom-scrollbar bg-black/25 rounded-xl border border-white/10`}>
                  <MapButton type="PLAINS" label="PLAINS" bg="bg-green-600" selected={selectedMap === 'PLAINS'} />
                  <MapButton type="CANYON" label="CANYON" bg="bg-yellow-700" selected={selectedMap === 'CANYON'} />
                  <MapButton type="VALLEY" label="VALLEY" bg="bg-cyan-600" selected={selectedMap === 'VALLEY'} />
                  <MapButton type="WASTELAND" label="WASTELAND" bg="bg-purple-900" selected={selectedMap === 'WASTELAND'} />
                  <MapButton type="TIME_CHAMBER" label="HYPERBOLIC" bg="bg-white text-black" selected={selectedMap === 'TIME_CHAMBER'} />
                  <MapButton type="CELL_ARENA" label="CELL GAMES" bg="bg-gray-400" selected={selectedMap === 'CELL_ARENA'} />
                  <MapButton type="NAMEK" label="NAMEK" bg="bg-teal-600" selected={selectedMap === 'NAMEK'} />
                  <MapButton type="NULL_REALM" label="NULL REALM" bg="bg-indigo-900" selected={selectedMap === 'NULL_REALM'} />
                  <MapButton type="BEERUS_PLANET" label="BEERUS" bg="bg-violet-600" selected={selectedMap === 'BEERUS_PLANET'} />
                  <MapButton type="RUINS" label="RUINS" bg="bg-red-900" selected={selectedMap === 'RUINS'} />
                  <MapButton type="KORIN" label="KORIN" bg="bg-emerald-800" selected={selectedMap === 'KORIN'} />
                  <MapButton type="SUPREME_KAI" label="SUPREME KAI" bg="bg-pink-300 text-black" selected={selectedMap === 'SUPREME_KAI'} />
                  <MapButton type="TOURNAMENT" label="TOURNAMENT" bg="bg-yellow-200 text-black" selected={selectedMap === 'TOURNAMENT'} />
                  <MapButton type="KAME_HOUSE" label="KAME HOUSE" bg="bg-pink-500" selected={selectedMap === 'KAME_HOUSE'} />
              </div>

              <div className="flex gap-3">
                  <button 
                      type="button"
                      onClick={() => setGameState('CHAR_SELECT')}
                      className={`${isCompact ? 'text-xs px-5 py-2' : 'text-2xl px-12 py-4'} bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-transform hover:scale-105 cursor-pointer`}
                  >
                      BACK
                  </button>
                  <button 
                      type="button"
                      onClick={handleStartGame}
                      className={`${isCompact ? 'text-sm px-7 py-2' : 'text-4xl px-20 py-5'} bg-yellow-500 hover:bg-yellow-400 text-black font-black rounded-lg shadow-[0_0_30px_#eab308] animate-pulse transition-transform hover:scale-105 cursor-pointer`}
                  >
                      BATTLE START!
                  </button>
              </div>
          </div>
      )}

      {/* --- HUD --- */}
      {gameState === 'GAME' && engineRef.current && engineRef.current.player && engineRef.current.enemy && (
          <HUD engine={engineRef.current} onBackToMenu={handleBackToMenu} mobileControlsMode={settings.mobileControls} />
      )}

      {/* --- K.O. OVERLAY --- */}
      {gameState === 'GAME' && isGameOver && (
           <div className="absolute inset-0 flex flex-col items-center justify-center z-[100] pointer-events-auto bg-black/80 p-4">
                <div className={`relative ${isCompact ? 'mb-5' : 'mb-12'}`}>
                    {engineRef.current?.player && engineRef.current.player.health > 0 ? (
                        <>
                            <h1 className={`${isCompact ? 'text-6xl' : 'text-[180px]'} font-black text-transparent bg-clip-text bg-gradient-to-t from-yellow-600 to-yellow-300 italic tracking-tighter drop-shadow-[0_0_30px_rgba(255,215,0,0.8)] animate-pulse transform -rotate-6 text-center leading-none`}>
                                K.O.
                            </h1>
                            <div className={`${isCompact ? 'text-xl mt-2' : 'text-6xl mt-4'} text-white font-bold text-center tracking-widest uppercase drop-shadow-lg`}>
                                {engineRef.current.player.style} WINS
                            </div>
                        </>
                    ) : (
                        <>
                            <h1 className={`${isCompact ? 'text-6xl' : 'text-[150px]'} font-black text-gray-400 italic tracking-tighter drop-shadow-[0_0_30px_rgba(255,0,0,0.5)] transform rotate-6 text-center leading-none`}>
                                LOSE...
                            </h1>
                            <div className={`${isCompact ? 'text-xl mt-2' : 'text-6xl mt-4'} text-red-500 font-bold text-center tracking-widest uppercase`}>
                                DEFEATED
                            </div>
                        </>
                    )}
                </div>
                
                <div className={`${isCompact ? 'gap-2.5' : 'gap-5'} flex flex-wrap justify-center`}>
                    <button 
                       className={`bg-white text-black ${isCompact ? 'text-xs px-4 py-2' : 'text-xl px-7 py-3'} font-black rounded hover:scale-105 transition-transform shadow-xl border-4 border-transparent hover:border-yellow-400 cursor-pointer whitespace-nowrap`}
                       onClick={handleRestart}
                    >
                        PLAY AGAIN
                    </button>
                    <button 
                       className={`bg-gray-800 text-white ${isCompact ? 'text-xs px-4 py-2' : 'text-xl px-7 py-3'} font-black rounded hover:scale-105 transition-transform shadow-xl border-4 border-gray-600 hover:border-white cursor-pointer whitespace-nowrap`}
                       onClick={handleGoToCharSelect}
                    >
                        CHARACTER SELECT
                    </button>
                    <button 
                       className={`bg-zinc-900/90 text-zinc-200 ${isCompact ? 'text-xs px-4 py-2' : 'text-xl px-6 py-3'} font-bold rounded hover:scale-105 transition-transform shadow-xl border-2 border-white/25 hover:border-amber-400 cursor-pointer whitespace-nowrap`}
                       onClick={handleBackToMenu}
                    >
                        HOME
                    </button>
                </div>
           </div>
      )}
    </div>
  );
};
