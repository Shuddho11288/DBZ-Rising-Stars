import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../services/GameEngine';
import { MobileControlsMode } from '../services/settings';
import { isTouchMobileDevice, requestMobileFullscreenLandscape } from './GameCanvas';

interface HUDProps {
  engine: GameEngine;
  onBackToMenu: () => void;
  mobileControlsMode?: MobileControlsMode;
}

const HEALTH_BAR_COLORS = [
  '#dc2626', // Red (0-20%)
  '#ea580c', // Orange (20-40%)
  '#eab308', // Yellow (40-60%)
  '#16a34a', // Green (60-80%)
  '#2563eb', // Blue (80-100%)
];

const KiBar: React.FC<{ ki: number; max: number; alignRight?: boolean }> = ({ ki, max, alignRight }) => {
  const kiSegments = 5;
  const kiPerSegment = max / kiSegments;
  const currentSegments = Math.floor(ki / kiPerSegment);
  const remainderKi = ki % kiPerSegment;
  const remainderPercent = (remainderKi / kiPerSegment) * 100;

  return (
    <div className={`h-full flex ${alignRight ? 'flex-row-reverse' : ''} w-full`}>
      {Array.from({ length: kiSegments }).map((_, i) => {
        let fill = 0;
        if (i < currentSegments) fill = 100;
        else if (i === currentSegments) fill = remainderPercent;

        let colorClass = 'bg-yellow-400';
        if (i === currentSegments) colorClass = 'bg-yellow-200 animate-pulse';
        if (currentSegments === kiSegments) colorClass = 'bg-blue-400 animate-pulse shadow-[0_0_10px_#00ffff]';

        return (
          <div key={i} className={`flex-1 h-full bg-gray-900 ${alignRight ? 'border-l' : 'border-r'} border-black relative overflow-hidden`}>
            <div
              className={`h-full ${colorClass} transition-all duration-100`}
              style={{
                width: `${fill}%`,
                marginLeft: alignRight ? 'auto' : undefined,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

const HealthBarBT3: React.FC<{ current: number; max: number; alignRight?: boolean }> = ({ current, max, alignRight }) => {
  const STOCKS = 5;
  const hpPerStock = max / STOCKS;
  const currentStockIndex = Math.ceil(current / hpPerStock);
  const displayStockIndex = Math.max(0, currentStockIndex - 1);
  const stockHealth = current - Math.max(0, currentStockIndex - 1) * hpPerStock;
  const percent = Math.min(100, Math.max(0, (stockHealth / hpPerStock) * 100));

  const frontColor = HEALTH_BAR_COLORS[Math.min(HEALTH_BAR_COLORS.length - 1, displayStockIndex)];
  const backColor = displayStockIndex > 0 ? HEALTH_BAR_COLORS[displayStockIndex - 1] : '#374151';

  return (
    <div className="relative w-full h-full bg-gray-900">
      <div className="absolute inset-0 transition-colors duration-300" style={{ backgroundColor: backColor }} />
      <div
        className="absolute top-0 bottom-0 transition-all duration-200 ease-out"
        style={{
          backgroundColor: frontColor,
          width: `${percent}%`,
          left: alignRight ? undefined : 0,
          right: alignRight ? 0 : undefined,
        }}
      />
      <div className="absolute inset-0 opacity-20 bg-[linear-gradient(180deg,rgba(255,255,255,0.4)_0%,transparent_100%)]" />
      <div className={`absolute -bottom-6 ${alignRight ? 'right-0' : 'left-0'} text-xs font-bold text-white drop-shadow-md flex items-center gap-1`}>
        <div className="w-3 h-3 rounded-full border border-white" style={{ background: frontColor }} />
        <span>x{currentStockIndex}</span>
      </div>
    </div>
  );
};

// Authentic PlayStation vector face symbols
const PsSymbol: React.FC<{ kind: 'triangle' | 'square' | 'circle' | 'cross'; color: string; size?: number }> = ({
  kind,
  color,
  size = 20,
}) => {
  if (kind === 'triangle') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round">
        <polygon points="12,4 21,19 3,19" />
      </svg>
    );
  }
  if (kind === 'square') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinejoin="round">
        <rect x="5" y="5" width="14" height="14" rx="1" />
      </svg>
    );
  }
  if (kind === 'circle') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8">
        <circle cx="12" cy="12" r="7.5" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
};

const PS_SPECIAL_SLOTS: { symbol: 'triangle' | 'square' | 'circle' | 'cross'; color: string }[] = [
  { symbol: 'triangle', color: '#4ade80' },
  { symbol: 'square', color: '#f472b6' },
  { symbol: 'circle', color: '#f87171' },
  { symbol: 'cross', color: '#60a5fa' },
];

// Module-level touch button so React never unmounts/remounts held buttons on 30fps HUD ticks!
interface HoldBtnProps {
  code: string;
  pressed: boolean;
  children: React.ReactNode;
  className?: string;
  onTap?: () => void;
  ariaLabel?: string;
  slidePad?: number;
  onPressStart: (pointerId: number, code: string, el: HTMLElement) => void;
  onPressMove: (pointerId: number, code: string, clientX: number, clientY: number, pad: number) => void;
  onPressEnd: (pointerId: number, code: string) => void;
}

const HoldBtn: React.FC<HoldBtnProps> = ({
  code,
  pressed,
  children,
  className = '',
  onTap,
  ariaLabel,
  slidePad = 14,
  onPressStart,
  onPressMove,
  onPressEnd,
}) => (
  <button
    type="button"
    aria-label={ariaLabel}
    className={`flex items-center justify-center select-none touch-none transition-transform duration-75 ${
      pressed ? 'scale-92 brightness-125' : ''
    } ${className}`}
    onPointerDown={(ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (onTap) {
        onTap();
        return;
      }
      onPressStart(ev.pointerId, code, ev.currentTarget);
    }}
    onPointerMove={(ev) => {
      if (onTap) return;
      onPressMove(ev.pointerId, code, ev.clientX, ev.clientY, slidePad);
    }}
    onPointerUp={(ev) => {
      ev.preventDefault();
      if (!onTap) onPressEnd(ev.pointerId, code);
    }}
    onPointerCancel={(ev) => {
      if (!onTap) onPressEnd(ev.pointerId, code);
    }}
    onContextMenu={(ev) => ev.preventDefault()}
  >
    {children}
  </button>
);

export const HUD: React.FC<HUDProps> = ({ engine, onBackToMenu, mobileControlsMode = 'AUTO' }) => {
  const [, setRefresh] = useState(0);
  const [detectedMobile, setDetectedMobile] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [paused, setPaused] = useState(false);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [activeBtns, setActiveBtns] = useState<Record<string, boolean>>({});
  const [lHeld, setLHeld] = useState(false);
  const [iosTip, setIosTip] = useState(false);

  // Track every pressed pointer so dragging outside ANY button immediately releases it (zero stuck keys!)
  const heldPointersRef = useRef<Map<number, { keyCode: string; el: HTMLElement; pad: number }>>(new Map());
  const joystickPointerIdRef = useRef<number | null>(null);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const lastDirRef = useRef({ up: false, down: false, left: false, right: false });
  const lPointerIdRef = useRef<number | null>(null);

  const isMobile = mobileControlsMode === 'ON' ? true : mobileControlsMode === 'OFF' ? false : detectedMobile;

  const setKeyHeld = (code: string, held: boolean) => {
    engine.setInput(code, held);
    setActiveBtns((prev) => (prev[code] === held ? prev : { ...prev, [code]: held }));
  };

  const resetJoystickDirs = () => {
    const prev = lastDirRef.current;
    if (prev.up) engine.setInput('ArrowUp', false);
    if (prev.down) engine.setInput('ArrowDown', false);
    if (prev.left) engine.setInput('ArrowLeft', false);
    if (prev.right) engine.setInput('ArrowRight', false);
    lastDirRef.current = { up: false, down: false, left: false, right: false };
    setStickOffset({ x: 0, y: 0 });
    setStickActive(false);
    joystickPointerIdRef.current = null;
  };

  const releaseAllVirtualInputs = () => {
    heldPointersRef.current.forEach(({ keyCode }) => {
      engine.setInput(keyCode, false);
    });
    heldPointersRef.current.clear();
    if (lPointerIdRef.current !== null) {
      lPointerIdRef.current = null;
      setLHeld(false);
      engine.setInput('ControlLeft', false);
    }
    resetJoystickDirs();
    setActiveBtns({});
  };

  useEffect(() => {
    const checkViewport = () => {
      setDetectedMobile(isTouchMobileDevice());
      setIsCompact(window.innerHeight < 560 || window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);

    const onGlobalPointerUp = (ev: PointerEvent) => {
      const entry = heldPointersRef.current.get(ev.pointerId);
      if (entry) {
        heldPointersRef.current.delete(ev.pointerId);
        // Only clear key if no other finger is holding the same key
        let stillHeld = false;
        heldPointersRef.current.forEach((v) => {
          if (v.keyCode === entry.keyCode) stillHeld = true;
        });
        if (!stillHeld) setKeyHeld(entry.keyCode, false);
      }
      if (lPointerIdRef.current === ev.pointerId) {
        lPointerIdRef.current = null;
        setLHeld(false);
        engine.setInput('ControlLeft', false);
      }
      if (joystickPointerIdRef.current === ev.pointerId) {
        resetJoystickDirs();
      }
    };

    const onGlobalPointerMove = (ev: PointerEvent) => {
      const entry = heldPointersRef.current.get(ev.pointerId);
      if (entry) {
        if (!entry.el.isConnected) return;
        const rect = entry.el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        const pad = entry.pad;
        const inside =
          ev.clientX >= rect.left - pad &&
          ev.clientX <= rect.right + pad &&
          ev.clientY >= rect.top - pad &&
          ev.clientY <= rect.bottom + pad;
        if (!inside) {
          heldPointersRef.current.delete(ev.pointerId);
          let stillHeld = false;
          heldPointersRef.current.forEach((v) => {
            if (v.keyCode === entry.keyCode) stillHeld = true;
          });
          if (!stillHeld) setKeyHeld(entry.keyCode, false);
        }
      }
      if (lPointerIdRef.current === ev.pointerId) {
        const lEl = document.querySelector('[data-l-shoulder="true"]') as HTMLElement | null;
        if (lEl) {
          const rect = lEl.getBoundingClientRect();
          const pad = 22;
          const inside =
            ev.clientX >= rect.left - pad &&
            ev.clientX <= rect.right + pad &&
            ev.clientY >= rect.top - pad &&
            ev.clientY <= rect.bottom + pad;
          if (!inside) {
            lPointerIdRef.current = null;
            setLHeld(false);
            engine.setInput('ControlLeft', false);
          }
        }
      }
    };

    const onVisibilityOrBlur = () => releaseAllVirtualInputs();

    window.addEventListener('pointermove', onGlobalPointerMove);
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);

    const interval = setInterval(() => {
      setRefresh((r) => r + 1);
      setPaused(engine.paused);
    }, 1000 / 30);

    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
      window.removeEventListener('blur', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
      clearInterval(interval);
      releaseAllVirtualInputs();
    };
  }, [engine]);

  // Safety: if paused or game ends, release any held mobile buttons immediately
  useEffect(() => {
    if (paused || engine.gameOver) {
      releaseAllVirtualInputs();
    }
  }, [paused, engine.gameOver]);

  const p = engine.player;
  const e = engine.enemy;
  if (!p || !e) return null;

  const currentForm = p.getCurrentForm();
  const nextForm = p.forms[p.currentFormIndex + 1];
  const canTransform = !!nextForm && p.ki >= 50;
  const surgePct = Math.min(100, Math.max(0, (p.surge / p.maxSurge) * 100));
  const surgeReady = !p.isSurgeActive && p.surge >= p.maxSurge;
  const specials = currentForm.specials || [];
  const toHexColor = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  const kindLabel = (kind: string) => {
    switch (kind) {
      case 'DRAGON_FIST': return 'ULTIMATE';
      case 'SPHERE': return 'SPHERE';
      case 'RUSH': return 'RUSH';
      default: return 'BEAM';
    }
  };

  // --- Virtual Analog Joystick Handlers ---
  const MAX_STICK_R = 40;
  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_STICK_R);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;
    setStickOffset({ x: nx * clamped, y: ny * clamped });

    const normMag = dist / MAX_STICK_R;
    const dead = 0.22;
    const nextUp = normMag > dead && ny < -0.36;
    const nextDown = normMag > dead && ny > 0.36;
    const nextLeft = normMag > dead && nx < -0.36;
    const nextRight = normMag > dead && nx > 0.36;

    const prev = lastDirRef.current;
    if (prev.up !== nextUp) engine.setInput('ArrowUp', nextUp);
    if (prev.down !== nextDown) engine.setInput('ArrowDown', nextDown);
    if (prev.left !== nextLeft) engine.setInput('ArrowLeft', nextLeft);
    if (prev.right !== nextRight) engine.setInput('ArrowRight', nextRight);
    lastDirRef.current = { up: nextUp, down: nextDown, left: nextLeft, right: nextRight };
  };

  const handleJoystickDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (joystickPointerIdRef.current !== null) return;
    joystickPointerIdRef.current = ev.pointerId;
    setStickActive(true);
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch {}
    updateJoystickFromClient(ev.clientX, ev.clientY);
  };

  const handleJoystickMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== ev.pointerId) return;
    ev.preventDefault();
    updateJoystickFromClient(ev.clientX, ev.clientY);
  };

  const handleJoystickUp = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current !== ev.pointerId) return;
    ev.preventDefault();
    try { ev.currentTarget.releasePointerCapture(ev.pointerId); } catch {}
    resetJoystickDirs();
  };

  // --- Pointer-safe Touch Button (auto-releases if finger slides outside button!) ---
  const releasePointerKey = (pointerId: number, keyCode: string) => {
    heldPointersRef.current.delete(pointerId);
    let stillHeld = false;
    heldPointersRef.current.forEach((v) => {
      if (v.keyCode === keyCode) stillHeld = true;
    });
    if (!stillHeld) setKeyHeld(keyCode, false);
  };

  const handlePressStart = (pointerId: number, code: string, el: HTMLElement) => {
    const pad = code === 'ShiftLeft' ? 22 : 14;
    heldPointersRef.current.set(pointerId, { keyCode: code, el, pad });
    setKeyHeld(code, true);
  };

  const handlePressMove = (pointerId: number, code: string, clientX: number, clientY: number, pad: number) => {
    const held = heldPointersRef.current.get(pointerId);
    if (!held || held.keyCode !== code || !held.el.isConnected) return;
    const rect = held.el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    const inside =
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad;
    if (!inside) {
      releasePointerKey(pointerId, code);
    }
  };

  const handlePressEnd = (pointerId: number, code: string) => {
    if (heldPointersRef.current.has(pointerId)) {
      releasePointerKey(pointerId, code);
    }
  };

  const specialModeActive = lHeld || engine.showSpecialMenu;
  const vanishPrompt = engine.vanishChainPrompt;
  const vanishIsFinal = vanishPrompt === 'FINAL BLOW!';

  return (
    <div className="absolute inset-0 text-white font-mono select-none overflow-hidden">
      {/* PAUSE & FULLSCREEN BUTTONS (Center Top) */}
      <div className="absolute top-2 md:top-4 left-0 right-0 flex justify-center items-center gap-2 z-50 pointer-events-none">
        <button
          className="pointer-events-auto bg-gray-900/85 border border-white/50 text-white w-9 h-9 md:w-12 md:h-12 rounded-full flex items-center justify-center hover:bg-gray-700 cursor-pointer shadow-[0_0_10px_rgba(0,0,0,0.5)] active:scale-95 transition-transform"
          onClick={() => engine.togglePause()}
          aria-label="Pause"
        >
          <svg className="w-4 h-4 md:w-6 md:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" y1="4" x2="10" y2="20" />
            <line x1="14" y1="4" x2="14" y2="20" />
          </svg>
        </button>
        {isMobile && (
          <button
            className="pointer-events-auto bg-gray-900/85 border border-yellow-400/60 text-yellow-300 w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-transform"
            onClick={() => {
              void requestMobileFullscreenLandscape().then((res) => {
                if (res === 'ios-hint') {
                  setIosTip(true);
                  window.setTimeout(() => setIosTip(false), 4500);
                }
              });
            }}
            aria-label="Fullscreen Landscape"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
        )}
      </div>

      {iosTip && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 bg-zinc-950/92 border border-amber-400/65 text-amber-200 text-[11px] font-medium px-3.5 py-2 rounded-lg shadow-xl text-center max-w-[85vw] pointer-events-auto" onClick={() => setIosTip(false)}>
          On iPhone, turn sideways &amp; use <span className="font-bold text-white">Share → Add to Home Screen</span> for true fullscreen.
        </div>
      )}

      {/* Player Stats (BT3 Style) - TOP LEFT */}
      <div className={`absolute ${isCompact ? 'top-2 left-2.5 w-[37vw] max-w-[260px]' : 'top-8 left-8 w-[38vw] max-w-[400px]'} min-w-[140px] transform -skew-x-12 origin-top-left z-10 pointer-events-none safe-left`}>
        <div className={`flex items-end ${isCompact ? 'mb-0.5' : 'mb-1'}`}>
          <div className={`${isCompact ? 'text-sm mr-1.5' : 'text-3xl mr-4'} font-black text-yellow-500 italic drop-shadow-md uppercase leading-none`}>{p.style}</div>
          <div className={`${isCompact ? 'text-[9px]' : 'text-sm'} font-bold text-white mb-0.5 uppercase tracking-wide opacity-80 truncate`}>{p.getCurrentForm().name}</div>
        </div>
        <div className={`${isCompact ? 'h-3 mb-0.5' : 'h-6 mb-1'} border-2 border-gray-400 rounded-r-lg overflow-visible relative shadow-lg`}>
          <HealthBarBT3 current={p.health} max={p.maxHealth} />
        </div>
        <div className={`${isCompact ? 'mt-4 h-2.5' : 'mt-6 h-5'} flex border-2 border-gray-500 rounded-r-lg bg-black shadow-lg overflow-hidden`}>
          <div className={`${isCompact ? 'w-5 text-[8px]' : 'w-8 text-xs'} flex items-center justify-center bg-gray-800 font-bold text-yellow-500 border-r border-gray-600`}>Ki</div>
          <div className="flex-1">
            <KiBar ki={p.ki} max={p.maxKi} />
          </div>
        </div>
        {/* Surge Gauge */}
        <div className={`mt-1 ${isCompact ? 'h-2.5' : 'h-3.5'} flex border rounded-r-md bg-black/95 shadow-md overflow-hidden ${p.isSurgeActive ? 'border-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.75)]' : surgeReady ? 'border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'border-gray-600'}`}>
          <div className={`${isCompact ? 'w-7 text-[7px]' : 'w-10 text-[9px]'} flex items-center justify-center font-black tracking-wider border-r border-gray-700 ${p.isSurgeActive ? 'bg-amber-400 text-black' : surgeReady ? 'bg-amber-600 text-white' : 'bg-gray-900 text-amber-300'}`}>SRG</div>
          <div className="flex-1 relative bg-gray-950">
            <div
              className={`h-full transition-all duration-100 ${p.isSurgeActive ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400' : surgeReady ? 'bg-gradient-to-r from-orange-500 to-yellow-300' : 'bg-gradient-to-r from-orange-700 to-amber-400'}`}
              style={{ width: `${surgePct}%` }}
            />
            {(p.isSurgeActive || surgeReady) && (
              <span className="absolute inset-0 flex items-center justify-end pr-1.5 text-[7px] sm:text-[9px] font-black tracking-widest text-black drop-shadow-sm">
                {p.isSurgeActive ? 'SURGE ACTIVE' : 'READY'}
              </span>
            )}
          </div>
        </div>
        {canTransform && !isMobile && (
          <div className="mt-2 text-yellow-300 text-xs font-black italic tracking-widest drop-shadow-[0_0_6px_#facc15]">
            TRANSFORM → {nextForm?.name} [T]
          </div>
        )}
      </div>

      {/* Enemy Stats (BT3 Style) - TOP RIGHT */}
      <div className={`absolute ${isCompact ? 'top-2 right-2.5 w-[34vw] max-w-[230px]' : 'top-8 right-8 w-[34vw] max-w-[350px] mr-12'} min-w-[125px] transform skew-x-12 origin-top-right text-right z-10 pointer-events-none safe-right`}>
        <div className={`flex flex-col items-end ${isCompact ? 'mb-0.5' : 'mb-1'}`}>
          <div className={`${isCompact ? 'text-xs' : 'text-2xl'} font-black text-purple-400 italic drop-shadow-md uppercase leading-none`}>{e.style}</div>
          <div className={`${isCompact ? 'text-[8px]' : 'text-xs'} font-bold text-white uppercase tracking-wide opacity-80 truncate`}>{e.getCurrentForm().name}</div>
        </div>
        <div className={`${isCompact ? 'h-2.5 mb-0.5' : 'h-4 mb-1'} border-2 border-gray-400 rounded-l-lg overflow-visible relative shadow-lg`}>
          <HealthBarBT3 current={e.health} max={e.maxHealth} alignRight />
        </div>
        <div className={`${isCompact ? 'mt-4 h-2' : 'mt-6 h-3'} flex border border-gray-500 rounded-l-lg bg-black shadow-lg overflow-hidden flex-row-reverse`}>
          <div className={`${isCompact ? 'w-4 text-[7px]' : 'w-6 text-[10px]'} flex items-center justify-center bg-gray-800 font-bold text-purple-500 border-l border-gray-600`}>Ki</div>
          <div className="flex-1">
            <KiBar ki={e.ki} max={e.maxKi} alignRight />
          </div>
        </div>
      </div>

      {/* ACTION CALLOUT BANNER */}
      {engine.calloutTimer > 0 && engine.calloutText && !engine.beamClash && (() => {
        const isIntroCallout = engine.calloutText === 'READY...' || engine.calloutText === 'FIGHT!';
        return (
          <div className={`absolute ${isIntroCallout ? 'top-1/2 -translate-y-1/2' : isCompact ? 'top-14' : 'top-20'} left-1/2 -translate-x-1/2 z-30 pointer-events-none`}>
            <div
              className={`${isIntroCallout ? (isCompact ? 'px-8 py-2 border-y-4' : 'px-16 py-3.5 border-y-4') : 'px-4 py-1 border-y-2'} bg-black/85 transform -skew-x-12 shadow-[0_8px_32px_rgba(0,0,0,0.75)]`}
              style={{ borderColor: engine.calloutColor || '#facc15' }}
            >
              <span
                className={`${isIntroCallout ? (isCompact ? 'text-4xl' : 'text-7xl') : isCompact ? 'text-sm' : 'text-2xl'} font-black italic tracking-widest uppercase drop-shadow-[0_3px_0_rgba(0,0,0,0.95)] whitespace-nowrap`}
                style={{ color: engine.calloutColor || '#facc15' }}
              >
                {engine.calloutText}
              </span>
            </div>
          </div>
        );
      })()}

      {/* INSTANT TRANSMISSION FOLLOW-UP PROMPT */}
      {vanishPrompt && !paused && !engine.gameOver && !engine.beamClash && (
        <div className={`absolute ${isMobile ? 'top-14' : 'bottom-14'} left-1/2 -translate-x-1/2 z-30 pointer-events-none`}>
          <div className={`px-3.5 py-1 ${isCompact ? '' : 'px-6 py-1.5'} rounded-sm border-2 transform -skew-x-12 animate-pulse shadow-[0_0_20px_rgba(0,0,0,0.8)] ${vanishIsFinal ? 'bg-yellow-500/95 border-white text-black' : 'bg-cyan-500/90 border-white text-black'}`}>
            <span className={`${isCompact ? 'text-[11px]' : 'text-base'} font-black italic tracking-widest uppercase whitespace-nowrap`}>
              {isMobile ? `PRESS □ — ${vanishPrompt}` : `PRESS [J] — ${vanishPrompt}`}
            </span>
          </div>
        </div>
      )}

      {/* --- PPSSPP / PS4 STYLE MOBILE CONTROLS (Virtual Analog Stick + L/R Shoulders + PS4 Face Diamond) --- */}
      {isMobile && !paused && !engine.gameOver && (
        <div className="absolute inset-0 z-20 pointer-events-none">
          {/* LEFT THUMB ZONE: L Shoulder (Specials Modifier) + Guard + Analog Joystick */}
          <div className="absolute bottom-3 left-3 safe-left safe-bottom flex flex-col items-start gap-2.5 pointer-events-auto">
            <div className="flex items-center gap-2 pl-1">
              {/* L Shoulder — Hold (or tap) to switch face buttons to Specials 1-4 just like PPSSPP/PS4! */}
              <button
                type="button"
                data-l-shoulder="true"
                aria-label="L Specials"
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  ev.stopPropagation();
                  lPointerIdRef.current = ev.pointerId;
                  setLHeld(true);
                  engine.setInput('ControlLeft', true);
                }}
                onPointerUp={(ev) => {
                  ev.preventDefault();
                  if (lPointerIdRef.current === ev.pointerId) {
                    lPointerIdRef.current = null;
                    setLHeld(false);
                    engine.setInput('ControlLeft', false);
                  }
                }}
                onPointerCancel={(ev) => {
                  if (lPointerIdRef.current === ev.pointerId) {
                    lPointerIdRef.current = null;
                    setLHeld(false);
                    engine.setInput('ControlLeft', false);
                  }
                }}
                onContextMenu={(ev) => ev.preventDefault()}
                className={`w-16 h-9 rounded-t-xl rounded-b-sm border-2 font-black text-sm tracking-widest flex items-center justify-center shadow-lg touch-none transition-all ${
                  specialModeActive
                    ? 'bg-amber-400 border-white text-zinc-950 scale-95 shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                    : 'bg-zinc-900/72 border-white/45 text-white'
                }`}
              >
                L
              </button>

              {/* Ki Charge (L2 style) */}
              <HoldBtn
                code="KeyL"
                pressed={!!activeBtns['KeyL']}
                onPressStart={handlePressStart}
                onPressMove={handlePressMove}
                onPressEnd={handlePressEnd}
                ariaLabel="Ki Charge"
                className="w-14 h-9 rounded-lg bg-zinc-900/72 border border-amber-300/60 text-[10px] font-black tracking-wider text-amber-200 shadow-md"
              >
                CHG
              </HoldBtn>
            </div>

            {/* Smooth Multi-Touch Virtual Analog Joystick */}
            <div
              ref={joystickBaseRef}
              onPointerDown={handleJoystickDown}
              onPointerMove={handleJoystickMove}
              onPointerUp={handleJoystickUp}
              onPointerCancel={handleJoystickUp}
              onContextMenu={(ev) => ev.preventDefault()}
              className="relative w-32 h-32 rounded-full bg-zinc-950/42 border-2 border-white/28 shadow-[inset_0_0_24px_rgba(0,0,0,0.6)] touch-none flex items-center justify-center"
            >
              {/* Subtle analog guide ring & ticks */}
              <div className="absolute inset-4 rounded-full border border-white/12 pointer-events-none" />
              <div className="absolute top-1.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
              <div className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
              <div className="absolute left-1.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
              <div className="absolute right-1.5 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />

              {/* Thumb Puck */}
              <div
                className={`w-14 h-14 rounded-full border-2 shadow-xl pointer-events-none transition-colors ${
                  stickActive
                    ? 'bg-amber-400/55 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                    : 'bg-white/22 border-white/55'
                }`}
                style={{
                  transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
                }}
              />
            </div>
          </div>

          {/* RIGHT THUMB ZONE: R Shoulder (Dash) + Utility Arc + DBZ: Kakarot PS4 Face Diamond */}
          <div className="absolute bottom-3 right-3 safe-right safe-bottom flex flex-col items-end gap-2 pointer-events-auto">
            {/* Top Shoulder Row: Contextual Form/Surge + Heavy + Flight Up/Dn + R Dash */}
            <div className="flex items-center gap-1.5">
              {canTransform && (
                <HoldBtn
                  code="KeyT"
                  pressed={!!activeBtns['KeyT']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel="Transform"
                  className="px-2.5 h-8 rounded-lg bg-amber-400/90 border border-white text-zinc-950 text-[10px] font-black animate-pulse"
                >
                  FORM
                </HoldBtn>
              )}
              {surgeReady && (
                <HoldBtn
                  code="KeyR"
                  pressed={!!activeBtns['KeyR']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel="Surge"
                  className="px-2.5 h-8 rounded-lg bg-orange-500/90 border border-yellow-100 text-zinc-950 text-[10px] font-black animate-pulse"
                >
                  SRG
                </HoldBtn>
              )}
              <HoldBtn
                code="KeyK"
                pressed={!!activeBtns['KeyK']}
                onPressStart={handlePressStart}
                onPressMove={handlePressMove}
                onPressEnd={handlePressEnd}
                ariaLabel="Heavy Attack"
                className="w-11 h-8 rounded-lg bg-rose-950/80 border border-rose-400/65 text-rose-100 text-[10px] font-black"
              >
                HVY
              </HoldBtn>
              <HoldBtn
                code="Space"
                pressed={!!activeBtns['Space']}
                onPressStart={handlePressStart}
                onPressMove={handlePressMove}
                onPressEnd={handlePressEnd}
                ariaLabel="Ascend"
                className="w-10 h-8 rounded-lg bg-zinc-900/72 border border-white/35 text-zinc-100 text-[10px] font-black"
              >
                UP
              </HoldBtn>
              <HoldBtn
                code="KeyC"
                pressed={!!activeBtns['KeyC']}
                onPressStart={handlePressStart}
                onPressMove={handlePressMove}
                onPressEnd={handlePressEnd}
                ariaLabel="Descend"
                className="w-10 h-8 rounded-lg bg-zinc-900/72 border border-white/35 text-zinc-300 text-[10px] font-black"
              >
                DN
              </HoldBtn>
              {/* R Shoulder — Continuous Super Dash (holds smoothly & tracks opponent even without stick!) */}
              <HoldBtn
                code="ShiftLeft"
                pressed={!!activeBtns['ShiftLeft']}
                slidePad={22}
                onPressStart={handlePressStart}
                onPressMove={handlePressMove}
                onPressEnd={handlePressEnd}
                ariaLabel="R Dash"
                className={`w-16 h-9 rounded-t-xl rounded-b-sm border-2 text-sm font-black tracking-widest shadow-lg ${
                  activeBtns['ShiftLeft']
                    ? 'bg-orange-400 border-white text-zinc-950 shadow-[0_0_16px_rgba(251,146,60,0.85)]'
                    : 'bg-orange-600/78 border-orange-200/85 text-white'
                }`}
              >
                R
              </HoldBtn>
            </div>

            {/* DBZ: Kakarot PS4 Face Diamond: △ Ki Blast · □ Melee · ○ Guard · × Vanishing Step */}
            <div className="relative w-44 h-40">
              {/* △ Triangle (TOP) — Ki Blast (or Special 1 while L held) */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <HoldBtn
                  code="KeyU"
                  pressed={!!activeBtns['KeyU']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel={specialModeActive ? 'Special 1' : 'Ki Blast'}
                  onTap={specialModeActive ? () => engine.triggerSpecialSlot(0) : undefined}
                  className={`w-14 h-14 rounded-full border-2 shadow-xl ${
                    specialModeActive
                      ? 'bg-emerald-500/75 border-emerald-100 shadow-[0_0_16px_rgba(74,222,128,0.65)]'
                      : 'bg-zinc-950/78 border-emerald-400/80'
                  }`}
                >
                  <div className="flex flex-col items-center leading-none">
                    <PsSymbol kind="triangle" color={specialModeActive ? '#052e16' : '#4ade80'} size={19} />
                    <span className={`text-[8px] font-black mt-0.5 ${specialModeActive ? 'text-zinc-950' : 'text-emerald-200'}`}>
                      {specialModeActive ? 'SP1' : 'KI'}
                    </span>
                  </div>
                </HoldBtn>
              </div>

              {/* □ Square (LEFT) — Melee Rush / Vanish Follow-up (or Special 2 while L held) */}
              <div className="absolute top-1/2 left-0 -translate-y-1/2 flex flex-col items-center">
                <HoldBtn
                  code="KeyJ"
                  pressed={!!activeBtns['KeyJ']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel={specialModeActive ? 'Special 2' : 'Melee Attack'}
                  onTap={specialModeActive ? () => engine.triggerSpecialSlot(1) : undefined}
                  className={`w-15 h-15 rounded-full border-2 shadow-xl ${
                    specialModeActive
                      ? 'bg-pink-500/78 border-pink-100 shadow-[0_0_16px_rgba(244,114,182,0.65)]'
                      : vanishIsFinal
                        ? 'bg-amber-400 border-white animate-pulse shadow-[0_0_18px_rgba(250,204,21,0.9)]'
                        : vanishPrompt
                          ? 'bg-cyan-400 border-white animate-pulse shadow-[0_0_18px_rgba(56,189,248,0.9)]'
                          : 'bg-zinc-950/82 border-pink-400/85'
                  }`}
                >
                  <div className="flex flex-col items-center leading-none">
                    <PsSymbol kind="square" color={specialModeActive || vanishPrompt ? '#09090b' : '#f472b6'} size={18} />
                    <span className={`text-[8px] font-black mt-0.5 ${specialModeActive || vanishPrompt ? 'text-zinc-950' : 'text-pink-200'}`}>
                      {specialModeActive ? 'SP2' : vanishIsFinal ? 'FINAL' : vanishPrompt ? 'VAN!' : 'ATK'}
                    </span>
                  </div>
                </HoldBtn>
              </div>

              {/* ○ Circle (RIGHT) — Guard (or Special 3 while L held) */}
              <div className="absolute top-1/2 right-0 -translate-y-1/2 flex flex-col items-center">
                <HoldBtn
                  code="KeyG"
                  pressed={!!activeBtns['KeyG']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel={specialModeActive ? 'Special 3' : 'Guard'}
                  onTap={specialModeActive ? () => engine.triggerSpecialSlot(2) : undefined}
                  className={`w-14 h-14 rounded-full border-2 shadow-xl ${
                    specialModeActive
                      ? 'bg-red-500/78 border-red-100 shadow-[0_0_16px_rgba(248,113,113,0.65)]'
                      : 'bg-zinc-950/78 border-red-400/80'
                  }`}
                >
                  <div className="flex flex-col items-center leading-none">
                    <PsSymbol kind="circle" color={specialModeActive ? '#450a0a' : '#f87171'} size={19} />
                    <span className={`text-[8px] font-black mt-0.5 ${specialModeActive ? 'text-zinc-950' : 'text-red-200'}`}>
                      {specialModeActive ? 'SP3' : 'GRD'}
                    </span>
                  </div>
                </HoldBtn>
              </div>

              {/* × Cross (BOTTOM) — Vanishing Step (or Special 4 while L held) */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <HoldBtn
                  code="KeyX"
                  pressed={!!activeBtns['KeyX']}
                  onPressStart={handlePressStart}
                  onPressMove={handlePressMove}
                  onPressEnd={handlePressEnd}
                  ariaLabel={specialModeActive ? 'Special 4' : 'Vanishing Step'}
                  onTap={specialModeActive ? () => engine.triggerSpecialSlot(3) : undefined}
                  className={`w-14 h-14 rounded-full border-2 shadow-xl ${
                    specialModeActive
                      ? 'bg-blue-500/80 border-blue-100 shadow-[0_0_16px_rgba(96,165,250,0.65)]'
                      : 'bg-zinc-950/80 border-sky-400/85'
                  }`}
                >
                  <div className="flex flex-col items-center leading-none">
                    <PsSymbol
                      kind="cross"
                      color={specialModeActive ? '#09090b' : '#60a5fa'}
                      size={19}
                    />
                    <span className={`text-[8px] font-black mt-0.5 ${specialModeActive ? 'text-zinc-950' : 'text-sky-200'}`}>
                      {specialModeActive ? 'SP4' : 'VAN'}
                    </span>
                  </div>
                </HoldBtn>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUPER ATTACK PALETTE (shown while holding CTRL on desktop OR holding L on mobile) */}
      {specialModeActive && !paused && !engine.gameOver && specials.length > 0 && (
        <div className={`absolute ${isMobile ? 'top-16 right-3 w-60' : 'bottom-5 right-5 w-72 md:w-80'} z-30 pointer-events-auto`}>
          <div className="bg-zinc-950/92 border border-amber-400/85 rounded-lg shadow-[0_8px_28px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900/90 border-b border-white/10">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 italic truncate pr-2">
                {currentForm.name} Specials
              </span>
              <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 bg-amber-400 text-zinc-950 rounded-[3px] whitespace-nowrap">
                {p.isSurgeActive ? '½ KI' : isMobile ? 'L + FACE' : 'CTRL + 1-4'}
              </span>
            </div>
            <div className="flex flex-col divide-y divide-white/10">
              {specials.slice(0, 4).map((spec, idx) => {
                const effectiveCost = p.isSurgeActive ? Math.ceil(spec.kiCost * 0.5) : spec.kiCost;
                const canAfford = p.ki >= effectiveCost;
                const accent = toHexColor(spec.colorMain);
                const psIcon = PS_SPECIAL_SLOTS[idx];
                return (
                  <button
                    key={`${currentForm.name}-${spec.name}-${idx}`}
                    type="button"
                    disabled={!canAfford}
                    onPointerDown={(ev) => {
                      ev.preventDefault();
                      engine.triggerSpecialSlot(idx);
                    }}
                    className={`flex items-center justify-between px-3 py-2 text-left transition-colors ${
                      canAfford
                        ? 'hover:bg-white/10 active:bg-white/20 cursor-pointer text-white'
                        : 'opacity-45 cursor-not-allowed text-gray-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isMobile && psIcon ? (
                        <span className="w-6 h-6 shrink-0 flex items-center justify-center rounded-full bg-zinc-900 border border-white/25">
                          <PsSymbol kind={psIcon.symbol} color={psIcon.color} size={13} />
                        </span>
                      ) : (
                        <span
                          className="w-6 h-6 shrink-0 flex items-center justify-center text-xs font-black rounded-[3px] border"
                          style={{
                            borderColor: canAfford ? accent : '#4b5563',
                            backgroundColor: canAfford ? `${accent}26` : 'rgba(17,24,39,0.8)',
                            color: canAfford ? '#fff' : '#9ca3af',
                          }}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black italic uppercase tracking-wide truncate">
                          {spec.name}
                        </div>
                        <div className="text-[9px] font-semibold tracking-wider uppercase text-zinc-400">
                          {kindLabel(spec.kind)}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`ml-2 shrink-0 text-[11px] font-black tabular-nums ${
                        canAfford ? (p.isSurgeActive ? 'text-amber-300' : 'text-cyan-300') : 'text-red-400'
                      }`}
                    >
                      {effectiveCost} KI
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!isMobile && !paused && !engine.gameOver && !specialModeActive && (
        <div className="absolute bottom-4 right-4 bg-black/65 border border-white/15 px-3 py-1 rounded-[2px] text-[10px] text-gray-200 tracking-wide text-right pointer-events-none">
          WASD:Move | SPACE:Up | C:Down | SHIFT:Dash | X:Vanish | G:Guard | T:Transform | R:Surge | J:Rush | K:Heavy | U:Blast | L:Charge | CTRL+1-4:Specials
        </div>
      )}

      {/* PAUSE MENU */}
      {paused && !engine.gameOver && (
        <div className="absolute inset-0 bg-black/70 z-40 flex items-center justify-center pointer-events-auto">
          <div className="bg-gray-900 border-2 border-white p-8 rounded-lg text-center transform skew-x-[-10deg]">
            <h2 className="text-4xl font-black text-yellow-500 mb-6 italic">PAUSED</h2>
            <div className="flex flex-col gap-4">
              <button
                className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded skew-x-[10deg]"
                onClick={() => engine.togglePause()}
              >
                RESUME
              </button>
              <button
                className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded skew-x-[10deg]"
                onClick={() => {
                  engine.resetGame();
                  setPaused(false);
                }}
              >
                RESTART MATCH
              </button>
              <button
                className="px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white font-bold rounded skew-x-[10deg]"
                onClick={() => {
                  engine.togglePause();
                  onBackToMenu();
                }}
              >
                QUIT TO MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Tutorial Guidance Overlay (compact, never blocks touch controls!) */}
      {engine.isTutorial && !paused && !engine.gameOver && !engine.beamClash && (() => {
        const info = engine.getTutorialInfo();
        if (!info) return null;
        return (
          <div className={`absolute ${isCompact ? 'top-12 left-1/2 -translate-x-1/2 w-[56vw] max-w-[390px]' : 'top-20 left-1/2 -translate-x-1/2 w-[520px] max-w-[90vw]'} z-30 pointer-events-auto`}>
            <div className="bg-zinc-950/90 border border-sky-400/70 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.85)] backdrop-blur-sm overflow-hidden">
              <div className={`flex items-center justify-between gap-2 ${isCompact ? 'px-2.5 py-1' : 'px-3.5 py-1.5'} bg-sky-500/15 border-b border-white/10`}>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-black text-sky-300 tabular-nums shrink-0">
                    {info.step + 1}/{info.totalSteps}
                  </span>
                  <span className={`${isCompact ? 'text-[11px]' : 'text-sm'} font-black italic uppercase text-white truncate`}>
                    {info.title}
                  </span>
                  {info.done && (
                    <span className="px-1.5 py-0.5 text-[9px] font-black bg-emerald-400 text-zinc-950 rounded shrink-0">
                      DONE
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onBackToMenu()}
                  className="text-[10px] font-bold text-zinc-300 hover:text-white px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
                >
                  Exit
                </button>
              </div>
              <div className={`${isCompact ? 'px-2.5 py-1.5' : 'px-3.5 py-2.5'} space-y-1.5`}>
                <div className={`${isCompact ? 'text-[10px]' : 'text-xs'} text-zinc-100 font-medium leading-snug`}>
                  {isMobile ? info.mobile : info.desktop}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    {Array.from({ length: info.totalSteps }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Lesson ${i + 1}`}
                        onClick={() => engine.setTutorialStep(i)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          i === info.step ? 'w-5 bg-amber-400' : 'w-2 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {info.id === 'BEAM_CLASH' && (
                      <button
                        type="button"
                        onClick={() => engine.triggerTutorialBeamClash()}
                        className="px-2 py-0.5 rounded text-[10px] font-black bg-cyan-400 text-zinc-950 cursor-pointer"
                      >
                        Clash
                      </button>
                    )}
                    {info.step > 0 && (
                      <button
                        type="button"
                        onClick={() => engine.setTutorialStep(info.step - 1)}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      >
                        Prev
                      </button>
                    )}
                    {info.step < info.totalSteps - 1 ? (
                      <button
                        type="button"
                        onClick={() => engine.setTutorialStep(info.step + 1)}
                        className={`px-2.5 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                          info.done ? 'bg-emerald-400 text-zinc-950 animate-pulse' : 'bg-amber-400 text-zinc-950'
                        }`}
                      >
                        Next
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBackToMenu()}
                        className="px-2.5 py-0.5 rounded text-[10px] font-black bg-amber-400 text-zinc-950 cursor-pointer"
                      >
                        Finish
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Beam Clash UI */}
      {engine.beamClash && (() => {
        const bc = engine.beamClash;
        const pPct = Math.round(bc.playerScore);
        const ePct = Math.max(0, 100 - pPct);
        const isFinish = bc.phase === 'FINISH';
        return (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-end pb-10 sm:pb-14 z-30 select-none touch-none ${
              isFinish ? 'pointer-events-none bg-transparent' : 'pointer-events-auto cursor-pointer bg-black/20'
            }`}
            onPointerDown={(ev) => {
              if (isFinish) return;
              ev.preventDefault();
              engine.boostBeamClash();
            }}
          >
            <div className={`text-center ${isCompact ? 'px-3' : 'px-6'}`}>
              {isFinish ? (
                <div className={`${isCompact ? 'text-2xl' : 'text-5xl'} font-black italic tracking-widest uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] ${bc.winner === 'player' ? 'text-cyan-300' : 'text-red-400'}`}>
                  {bc.winner === 'player' ? 'BEAM CLASH WON!' : 'OVERPOWERED!'}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-3 mb-1">
                    <span className={`${isCompact ? 'text-xl' : 'text-4xl'} font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-yellow-300 italic drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]`}>
                      BEAM CLASH
                    </span>
                    <span className={`${isCompact ? 'text-base px-2 py-0.5' : 'text-2xl px-3 py-1'} font-black tabular-nums rounded bg-black/80 border border-amber-400/80 text-amber-300`}>
                      {bc.timeLeft.toFixed(1)}s
                    </span>
                  </div>
                  <p className={`${isCompact ? 'text-xs mb-2' : 'text-lg mb-3'} text-yellow-200 font-extrabold tracking-widest animate-pulse drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]`}>
                    {isMobile ? 'TAP RAPIDLY TO PUSH!' : 'MASH [SPACE] / [J] OR CLICK!'}
                  </p>
                  <div className={`${isCompact ? 'w-[78vw] h-6' : 'w-[560px] h-9'} max-w-[90vw] mx-auto bg-gray-950/90 border-2 sm:border-4 border-white rounded-full overflow-hidden flex relative shadow-[0_0_30px_rgba(0,0,0,0.8)]`}>
                    <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-white z-10" />
                    <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-75" style={{ width: `${bc.playerScore}%` }} />
                    <div className="h-full bg-gradient-to-l from-red-600 to-orange-500 transition-all duration-75" style={{ width: `${100 - bc.playerScore}%` }} />
                    <div className="absolute inset-0 flex items-center justify-between px-3 text-[11px] sm:text-sm font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tabular-nums">
                      <span>YOU {pPct}%</span>
                      <span>{ePct}% CPU</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Hit Counter */}
      {p.comboCounter > 1 && (
        <div className="absolute left-16 top-1/2 text-6xl text-orange-500 font-black italic -rotate-12 drop-shadow-[5px_5px_0_rgba(0,0,0,1)] transition-transform duration-100 scale-110 pointer-events-none">
          {p.comboCounter} <span className="text-4xl">HITS</span>
        </div>
      )}
    </div>
  );
};