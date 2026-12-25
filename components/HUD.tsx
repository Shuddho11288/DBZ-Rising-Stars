import React, { useEffect, useState } from 'react';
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

const KiBar: React.FC<{ ki: number, max: number, alignRight?: boolean }> = ({ ki, max, alignRight }) => {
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
                               marginLeft: alignRight ? 'auto' : undefined
                           }} 
                        />
                    </div>
                );
            })}
        </div>
    );
};

const HealthBarBT3: React.FC<{ current: number, max: number, alignRight?: boolean }> = ({ current, max, alignRight }) => {
    const STOCKS = 5;
    const hpPerStock = max / STOCKS;
    
    // Calculate which stock we are on (1-5)
    // 0 is dead.
    const currentStockIndex = Math.ceil(current / hpPerStock); // 1..5
    const displayStockIndex = Math.max(0, currentStockIndex - 1); // 0..4 index for color array
    
    // Health in current stock
    const stockHealth = current - (Math.max(0, currentStockIndex - 1) * hpPerStock);
    const percent = Math.min(100, Math.max(0, (stockHealth / hpPerStock) * 100));

    const frontColor = HEALTH_BAR_COLORS[Math.min(HEALTH_BAR_COLORS.length - 1, displayStockIndex)];
    const backColor = displayStockIndex > 0 ? HEALTH_BAR_COLORS[displayStockIndex - 1] : '#374151'; // Gray if last bar

    return (
        <div className="relative w-full h-full bg-gray-900">
            {/* Background Layer (Next Stock) */}
            <div className="absolute inset-0 transition-colors duration-300" style={{ backgroundColor: backColor }} />
            
            {/* Foreground Layer (Current Stock) */}
            <div 
                className="absolute top-0 bottom-0 transition-all duration-200 ease-out"
                style={{ 
                    backgroundColor: frontColor,
                    width: `${percent}%`,
                    left: alignRight ? undefined : 0,
                    right: alignRight ? 0 : undefined
                }}
            />
            
            {/* Gloss Effect */}
            <div className="absolute inset-0 opacity-20 bg-[linear-gradient(180deg,rgba(255,255,255,0.4)_0%,transparent_100%)]" />
            
            {/* Stock Count Indicator */}
            <div className={`absolute -bottom-6 ${alignRight ? 'right-0' : 'left-0'} text-xs font-bold text-white drop-shadow-md flex items-center gap-1`}>
                 <div className={`w-3 h-3 rounded-full border border-white`} style={{background: frontColor}}/>
                 <span>x{currentStockIndex}</span>
            </div>
        </div>
    );
};

export const HUD: React.FC<HUDProps> = ({ engine, onBackToMenu, mobileControlsMode = 'AUTO' }) => {
  const [refresh, setRefresh] = useState(0);
  const [detectedMobile, setDetectedMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const isMobile = mobileControlsMode === 'ON' ? true : mobileControlsMode === 'OFF' ? false : detectedMobile;

  useEffect(() => {
    const checkMobile = () => setDetectedMobile(isTouchMobileDevice());
    checkMobile();
    window.addEventListener('resize', checkMobile);

    const interval = setInterval(() => {
      setRefresh(r => r + 1);
      setPaused(engine.paused);
    }, 1000 / 30); 
    return () => {
      window.removeEventListener('resize', checkMobile);
      clearInterval(interval);
    };
  }, [engine]);

  const p = engine.player;
  const e = engine.enemy;

  if (!p || !e) return null; // Safety check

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

  // Input Helpers
  const handleTouchStart = (key: string) => engine.setInput(key, true);
  const handleTouchEnd = (key: string) => engine.setInput(key, false);

  const Btn = ({ code, label, className, onClick }: { code: string, label: string, className?: string, onClick?: () => void }) => (
      <button 
          className={`bg-white/20 border-2 border-white/50 rounded-full flex items-center justify-center active:bg-white/40 active:scale-95 transition-all select-none touch-none ${className}`}
          onTouchStart={(e) => { e.preventDefault(); if(onClick) onClick(); else handleTouchStart(code); }}
          onTouchEnd={(e) => { e.preventDefault(); if(!onClick) handleTouchEnd(code); }}
          onMouseDown={(e) => { e.preventDefault(); if(onClick) onClick(); else handleTouchStart(code); }}
          onMouseUp={(e) => { e.preventDefault(); if(!onClick) handleTouchEnd(code); }}
          onMouseLeave={(e) => { e.preventDefault(); if(!onClick) handleTouchEnd(code); }}
      >
          {label}
      </button>
  );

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
                  <line x1="10" y1="4" x2="10" y2="20"></line>
                  <line x1="14" y1="4" x2="14" y2="20"></line>
              </svg>
          </button>
          {isMobile && (
              <button
                  className="pointer-events-auto bg-gray-900/85 border border-yellow-400/60 text-yellow-300 w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-transform"
                  onClick={() => void requestMobileFullscreenLandscape()}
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

      {/* Player Stats (BT3 Style) - TOP LEFT */}
      <div className="absolute top-2 left-3 md:top-8 md:left-8 w-[38vw] max-w-[400px] min-w-[165px] transform -skew-x-12 origin-top-left z-10 pointer-events-none safe-left">
         <div className="flex items-end mb-0.5 md:mb-1">
             <div className="text-base md:text-3xl font-black text-yellow-500 italic drop-shadow-md mr-2 md:mr-4 uppercase leading-none">{p.style}</div>
             <div className="text-[10px] md:text-sm font-bold text-white mb-0.5 uppercase tracking-wide opacity-80 truncate">{p.getCurrentForm().name}</div>
         </div>
         <div className="h-3.5 md:h-6 border-2 border-gray-400 rounded-r-lg overflow-visible relative shadow-lg mb-0.5 md:mb-1">
             <HealthBarBT3 current={p.health} max={p.maxHealth} />
         </div>
         <div className="mt-4 md:mt-6 h-3 md:h-5 flex border-2 border-gray-500 rounded-r-lg bg-black shadow-lg overflow-hidden">
             <div className="w-6 md:w-8 flex items-center justify-center bg-gray-800 text-[9px] md:text-xs font-bold text-yellow-500 border-r border-gray-600">Ki</div>
             <div className="flex-1">
                 <KiBar ki={p.ki} max={p.maxKi} />
             </div>
         </div>
         {/* DBZ: Kakarot Surge Gauge */}
         <div className={`mt-1.5 h-3.5 flex border rounded-r-md bg-black/95 shadow-md overflow-hidden ${p.isSurgeActive ? 'border-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.75)]' : surgeReady ? 'border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'border-gray-600'}`}>
             <div className={`w-10 flex items-center justify-center text-[9px] font-black tracking-wider border-r border-gray-700 ${p.isSurgeActive ? 'bg-amber-400 text-black' : surgeReady ? 'bg-amber-600 text-white' : 'bg-gray-900 text-amber-300'}`}>SRG</div>
             <div className="flex-1 relative bg-gray-950">
                 <div
                     className={`h-full transition-all duration-100 ${p.isSurgeActive ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400' : surgeReady ? 'bg-gradient-to-r from-orange-500 to-yellow-300' : 'bg-gradient-to-r from-orange-700 to-amber-400'}`}
                     style={{ width: `${surgePct}%` }}
                 />
                 {(p.isSurgeActive || surgeReady) && (
                     <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-black tracking-widest text-black drop-shadow-sm">
                         {p.isSurgeActive ? 'SURGE ACTIVE' : 'SURGE READY [R]'}
                     </span>
                 )}
             </div>
         </div>
         {/* TRANSFORM INDICATOR */}
         {canTransform && (
             <div className="mt-2 text-yellow-300 text-xs font-black italic tracking-widest drop-shadow-[0_0_6px_#facc15]">
                 TRANSFORM → {nextForm?.name} [T]
             </div>
         )}
      </div>

      {/* Enemy Stats (BT3 Style) - TOP RIGHT */}
      <div className="absolute top-2 right-3 md:top-8 md:right-8 w-[34vw] max-w-[350px] min-w-[140px] transform skew-x-12 origin-top-right text-right z-10 md:mr-12 pointer-events-none safe-right">
         <div className="flex flex-col items-end mb-0.5 md:mb-1">
             <div className="text-sm md:text-2xl font-black text-purple-400 italic drop-shadow-md uppercase leading-none">{e.style}</div>
             <div className="text-[9px] md:text-xs font-bold text-white uppercase tracking-wide opacity-80 truncate">{e.getCurrentForm().name}</div>
         </div>
         {/* Enemy HP */}
         <div className="h-3 md:h-4 border-2 border-gray-400 rounded-l-lg overflow-visible relative shadow-lg mb-0.5 md:mb-1">
             <HealthBarBT3 current={e.health} max={e.maxHealth} alignRight />
         </div>
         {/* Enemy Ki */}
         <div className="mt-4 md:mt-6 h-2.5 md:h-3 flex border border-gray-500 rounded-l-lg bg-black shadow-lg overflow-hidden flex-row-reverse">
             <div className="w-5 md:w-6 flex items-center justify-center bg-gray-800 text-[8px] md:text-[10px] font-bold text-purple-500 border-l border-gray-600">Ki</div>
             <div className="flex-1">
                 <KiBar ki={e.ki} max={e.maxKi} alignRight />
             </div>
         </div>
      </div>

      {/* ACTION CALLOUT BANNER (Perfect Vanish / Surge / Dragon Fist / Transform) */}
      {engine.calloutTimer > 0 && engine.calloutText && !engine.beamClash && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div
                  className="px-6 py-1.5 bg-black/85 border-y-2 transform -skew-x-12 shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
                  style={{ borderColor: engine.calloutColor || '#facc15' }}
              >
                  <span
                      className="text-xl md:text-2xl font-black italic tracking-widest uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]"
                      style={{ color: engine.calloutColor || '#facc15' }}
                  >
                      {engine.calloutText}
                  </span>
              </div>
          </div>
      )}

      {/* DBZ: KAKAROT INSTANT TRANSMISSION FOLLOW-UP PROMPT */}
      {vanishPrompt && !paused && !engine.gameOver && !engine.beamClash && (
          <div className={`absolute ${isMobile ? 'top-14' : 'bottom-14'} left-1/2 -translate-x-1/2 z-30 pointer-events-none`}>
              <div className={`px-4 py-1 md:px-6 md:py-1.5 rounded-sm border-2 transform -skew-x-12 animate-pulse shadow-[0_0_20px_rgba(0,0,0,0.8)] ${vanishIsFinal ? 'bg-yellow-500/95 border-white text-black' : 'bg-cyan-500/90 border-white text-black'}`}>
                  <span className="text-xs md:text-base font-black italic tracking-widest uppercase">
                      {isMobile ? `TAP ATK — ${vanishPrompt}` : `PRESS [J] — ${vanishPrompt}`}
                  </span>
              </div>
          </div>
      )}

      {/* Mobile Controls (Ergonomic Landscape Fullscreen Thumb Zones) */}
      {isMobile && !paused && !engine.gameOver && (
          <div className="absolute inset-0 z-20 pointer-events-none">
              {/* LEFT THUMB: Movement D-Pad + Vertical Flight & Guard */}
              <div className="absolute bottom-3 left-3 safe-left safe-bottom flex items-end gap-2 pointer-events-auto">
                  <div className="relative w-36 h-36 bg-black/20 rounded-full border border-white/15 backdrop-blur-[1px]">
                      <Btn code="ArrowUp" label="▲" className="absolute top-1 left-1/2 -translate-x-1/2 w-11 h-11 text-base font-bold bg-white/15" />
                      <Btn code="ArrowDown" label="▼" className="absolute bottom-1 left-1/2 -translate-x-1/2 w-11 h-11 text-base font-bold bg-white/15" />
                      <Btn code="ArrowLeft" label="◀" className="absolute left-1 top-1/2 -translate-y-1/2 w-11 h-11 text-base font-bold bg-white/15" />
                      <Btn code="ArrowRight" label="▶" className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 text-base font-bold bg-white/15" />
                  </div>
                  <div className="flex flex-col gap-1.5 mb-1">
                      <Btn code="KeyG" label="GRD" className="w-12 h-9 rounded-lg bg-slate-600/55 border-slate-200/70 text-[10px] font-black" />
                      <Btn code="Space" label="UP" className="w-12 h-10 rounded-lg bg-sky-500/40 border-sky-200/70 text-[10px] font-black" />
                      <Btn code="KeyC" label="DN" className="w-12 h-10 rounded-lg bg-sky-800/50 border-sky-200/60 text-[10px] font-black" />
                  </div>
              </div>

              {/* RIGHT THUMB: Kakarot Fighter Action Cluster */}
              <div className="absolute bottom-3 right-3 safe-right safe-bottom flex flex-col items-end gap-2 pointer-events-auto">
                  {/* Contextual & Tactical Pill Row */}
                  <div className="flex items-center gap-1.5">
                      {canTransform && (
                          <Btn code="KeyT" label="FORM" className="px-2.5 h-8 rounded-lg text-[10px] font-black bg-yellow-400/85 border-white text-black animate-pulse" />
                      )}
                      {surgeReady && (
                          <Btn code="KeyR" label="SURGE" className="px-2.5 h-8 rounded-lg text-[10px] font-black bg-amber-500/90 border-yellow-100 text-black animate-pulse" />
                      )}
                      <Btn
                          code="ControlLeft"
                          label="SPEC"
                          className={`px-2.5 h-8 rounded-lg text-[10px] font-black ${engine.showSpecialMenu ? 'bg-yellow-400/85 border-white text-black' : 'bg-purple-600/60 border-purple-200/80'}`}
                          onClick={() => engine.setInput('ControlLeft', !engine.showSpecialMenu)}
                      />
                      <Btn code="ShiftLeft" label="DASH" className="px-2.5 h-8 rounded-lg text-[10px] font-black bg-orange-500/50 border-orange-200/80" />
                      <Btn code="KeyX" label="VAN" className="px-2.5 h-8 rounded-lg text-[10px] font-black bg-cyan-500/60 border-cyan-100" />
                  </div>

                  {/* Primary Action Arc */}
                  <div className="relative w-44 h-32">
                      <Btn code="KeyU" label="KI" className="absolute top-0 left-10 w-12 h-12 bg-blue-500/55 border-blue-200 text-xs font-black" />
                      <Btn code="KeyK" label="HVY" className="absolute top-4 right-1 w-14 h-14 bg-red-500/60 border-red-200 text-xs font-black" />
                      <Btn code="KeyL" label="CHG" className="absolute bottom-2 left-0 w-12 h-12 bg-yellow-500/50 border-yellow-200 text-[10px] font-black" />
                      <Btn
                          code="KeyJ"
                          label={vanishIsFinal ? 'FINAL' : vanishPrompt ? 'VAN!' : 'ATK'}
                          className={`absolute bottom-0 right-14 w-16 h-16 font-black text-sm shadow-lg ${
                              vanishIsFinal
                                  ? 'bg-yellow-400 border-white text-black animate-pulse shadow-[0_0_18px_rgba(250,204,21,0.95)]'
                                  : vanishPrompt
                                      ? 'bg-cyan-400 border-white text-black animate-pulse shadow-[0_0_18px_rgba(56,189,248,0.95)]'
                                      : 'bg-emerald-500/65 border-emerald-100 text-white'
                          }`}
                      />
                  </div>
              </div>
          </div>
      )}

      {/* BOTTOM-RIGHT SUPER ATTACK PALETTE (shown while holding CTRL or toggled on mobile) */}
      {engine.showSpecialMenu && !paused && !engine.gameOver && specials.length > 0 && (
          <div className={`absolute ${isMobile ? 'top-20 right-3 w-60' : 'bottom-5 right-5 w-72 md:w-80'} z-30 pointer-events-auto`}>
              <div className="bg-gray-950/92 border-2 border-yellow-400/90 rounded-sm shadow-[0_8px_28px_rgba(0,0,0,0.8)] overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-gradient-to-r from-yellow-500/25 via-gray-900 to-gray-900 border-b border-yellow-400/40">
                      <span className="text-[11px] font-black uppercase tracking-widest text-yellow-300 italic truncate pr-2">
                          {currentForm.name} Specials
                      </span>
                      <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 bg-yellow-400 text-black rounded-[2px]">
                          {p.isSurgeActive ? '½ KI COST' : 'CTRL + 1-4'}
                      </span>
                  </div>
                  <div className="flex flex-col divide-y divide-gray-800/90">
                      {specials.slice(0, 4).map((spec, idx) => {
                          const effectiveCost = p.isSurgeActive ? Math.ceil(spec.kiCost * 0.5) : spec.kiCost;
                          const canAfford = p.ki >= effectiveCost;
                          const accent = toHexColor(spec.colorMain);
                          return (
                              <button
                                  key={`${currentForm.name}-${spec.name}-${idx}`}
                                  type="button"
                                  disabled={!canAfford}
                                  onMouseDown={(ev) => {
                                      ev.preventDefault();
                                      engine.triggerSpecialSlot(idx);
                                  }}
                                  onTouchStart={(ev) => {
                                      ev.preventDefault();
                                      engine.triggerSpecialSlot(idx);
                                  }}
                                  className={`flex items-center justify-between px-3 py-2 text-left transition-colors border-l-4 ${
                                      canAfford
                                          ? 'hover:bg-white/10 active:bg-white/20 cursor-pointer text-white'
                                          : 'opacity-45 cursor-not-allowed text-gray-400'
                                  }`}
                                  style={{ borderLeftColor: accent }}
                              >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                          className="w-6 h-6 shrink-0 flex items-center justify-center text-xs font-black rounded-[2px] border"
                                          style={{
                                              borderColor: canAfford ? accent : '#4b5563',
                                              backgroundColor: canAfford ? `${accent}26` : 'rgba(17,24,39,0.8)',
                                              color: canAfford ? '#fff' : '#9ca3af',
                                          }}
                                      >
                                          {idx + 1}
                                      </span>
                                      <div className="min-w-0">
                                          <div className="text-xs font-black italic uppercase tracking-wide truncate">
                                              {spec.name}
                                          </div>
                                          <div className="text-[9px] font-bold tracking-widest uppercase text-gray-400">
                                              {kindLabel(spec.kind)}
                                          </div>
                                      </div>
                                  </div>
                                  <span
                                      className={`ml-2 shrink-0 text-[11px] font-black tabular-nums ${
                                          canAfford ? (p.isSurgeActive ? 'text-yellow-300' : 'text-cyan-300') : 'text-red-400'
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

      {!isMobile && !paused && !engine.gameOver && !engine.showSpecialMenu && (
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
                            engine.togglePause();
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

      {/* Beam Clash UI */}
      {engine.beamClash && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-30 pointer-events-none">
            <div className="text-center animate-bounce transform scale-125">
                <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-yellow-500 mb-2 drop-shadow-[0_0_15px_rgba(255,0,0,0.8)] italic">
                    BEAM CLASH
                </h1>
                <p className="text-3xl text-yellow-300 mb-8 font-bold tracking-widest animate-pulse">MASH [SPACE]!</p>
                {isMobile && <div className="text-white bg-red-600 px-4 py-2 animate-pulse mb-4 rounded">TAP THE SCREEN!</div>}
                <div className="w-[600px] max-w-[90vw] h-10 bg-gray-900 border-4 border-white rounded-full overflow-hidden flex relative shadow-[0_0_30px_rgba(255,255,255,0.3)]">
                   <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-white z-10" />
                   <div className="h-full bg-blue-500 shadow-[0_0_20px_#3b82f6] transition-all duration-75" style={{ width: `${engine.beamClash.playerScore}%` }} />
                   <div className="h-full bg-red-600 shadow-[0_0_20px_#dc2626] transition-all duration-75" style={{ width: `${100 - engine.beamClash.playerScore}%` }} />
                </div>
            </div>
        </div>
      )}
      
      {/* Hit Counter */}
      {p.comboCounter > 1 && (
         <div className="absolute left-16 top-1/2 text-6xl text-orange-500 font-black italic -rotate-12 drop-shadow-[5px_5px_0_rgba(0,0,0,1)] transition-transform duration-100 scale-110 pointer-events-none">
             {p.comboCounter} <span className="text-4xl">HITS</span>
         </div>
      )}
    </div>
  );
};