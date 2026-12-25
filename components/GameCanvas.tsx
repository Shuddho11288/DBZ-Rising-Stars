
import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameEngine } from '../services/GameEngine';
import { HUD } from './HUD';
import { CharacterStyle } from '../services/CharacterController';
import { setTextureMaxAnisotropy } from '../services/CharacterTextures';
import { MapType } from '../types';

type GameState = 'MENU' | 'CHAR_SELECT' | 'MAP_SELECT' | 'GAME';
type SelectionPhase = 'P1' | 'P2';

const characterList: { id: CharacterStyle, name: string, color: string }[] = [
    { id: 'GOKU', name: 'GOKU', color: 'bg-orange-500' },
    { id: 'VEGETA', name: 'VEGETA', color: 'bg-blue-600' },
    { id: 'GOHAN', name: 'GOHAN', color: 'bg-purple-600' },
    { id: 'TRUNKS', name: 'TRUNKS', color: 'bg-indigo-600' },
    { id: 'PICCOLO', name: 'PICCOLO', color: 'bg-green-600' },
    { id: 'KRILLIN', name: 'KRILLIN', color: 'bg-orange-400' },
    { id: 'GOTEN', name: 'GOTEN', color: 'bg-orange-600' },
    { id: 'KID_TRUNKS', name: 'KID TRUNKS', color: 'bg-teal-600' },
    { id: 'ANDROID_16', name: 'C-16', color: 'bg-green-800' },
    { id: 'ANDROID_17', name: 'C-17', color: 'bg-gray-800' },
    { id: 'ANDROID_18', name: 'C-18', color: 'bg-blue-400' },
    { id: 'DR_GERO', name: 'DR. GERO', color: 'bg-orange-700' },
    { id: 'GOTENKS', name: 'GOTENKS', color: 'bg-yellow-200' },
    { id: 'GOGETA', name: 'GOGETA', color: 'bg-yellow-400' },
    { id: 'VEGITO', name: 'VEGITO', color: 'bg-blue-800' },
    { id: 'FRIEZA', name: 'FRIEZA', color: 'bg-purple-400' },
    { id: 'BROLY', name: 'BROLY', color: 'bg-green-500' },
    { id: 'CELL', name: 'CELL', color: 'bg-green-700' },
    { id: 'BUU', name: 'BUU', color: 'bg-pink-400' },
    { id: 'JIREN', name: 'JIREN', color: 'bg-red-600' },
    { id: 'HIT', name: 'HIT', color: 'bg-purple-800' },
    { id: 'BEERUS', name: 'BEERUS', color: 'bg-violet-500' },
    { id: 'WHIS', name: 'WHIS', color: 'bg-teal-300' },
    { id: 'GOKU_BLACK', name: 'BLACK', color: 'bg-gray-900' },
    { id: 'ZAMASU', name: 'ZAMASU', color: 'bg-green-800' },
    { id: 'FUSED_ZAMASU', name: 'F. ZAMASU', color: 'bg-green-400' },
    { id: 'MORO', name: 'MORO', color: 'bg-blue-900' },
    { id: 'GRANOLAH', name: 'GRANOLAH', color: 'bg-emerald-600' },
    { id: 'KALE', name: 'KALE', color: 'bg-green-700' },
    { id: 'CAULIFLA', name: 'CAULIFLA', color: 'bg-pink-600' },
    { id: 'KEFLA', name: 'KEFLA', color: 'bg-green-500' },
    { id: 'CABBA', name: 'CABBA', color: 'bg-blue-500' },
    { id: 'BARDOCK', name: 'BARDOCK', color: 'bg-green-800' },
    { id: 'RADITZ', name: 'RADITZ', color: 'bg-gray-800' },
    { id: 'NAPPA', name: 'NAPPA', color: 'bg-yellow-800' },
    { id: 'FAT_BUU', name: 'FAT BUU', color: 'bg-pink-300' },
    { id: 'TOPPO', name: 'TOPPO', color: 'bg-red-700' },
    { id: 'DYSPO', name: 'DYSPO', color: 'bg-purple-500' },
];

interface CharButtonProps {
    style: CharacterStyle;
    label: string;
    color: string;
    selected: boolean;
    onClick: () => void;
    borderColor: string;
}

const CharButton: React.FC<CharButtonProps> = ({ style, label, color, selected, onClick, borderColor }) => (
    <button
        onClick={onClick}
        className={`
            relative w-full aspect-square border-2 rounded-lg transition-all duration-150 group overflow-hidden
            ${selected ? `bg-white border-${borderColor} shadow-[0_0_15px_rgba(255,255,255,0.8)] z-10 scale-105` : `bg-black/60 border-gray-700 hover:border-${borderColor} hover:bg-gray-800`}
        `}
    >
        <div className={`absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity ${color}`} />
        <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-[10px] md:text-xs font-bold leading-none uppercase tracking-tight text-center ${selected ? 'text-black' : 'text-gray-400 group-hover:text-white'}`}>
                {label}
            </span>
        </div>
    </button>
);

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

export const GameCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [selectionPhase, setSelectionPhase] = useState<SelectionPhase>('P1');
  const [isGameOver, setIsGameOver] = useState(false);
  
  const [selectedP1, setSelectedP1] = useState<CharacterStyle | null>(null);
  const [selectedP2, setSelectedP2] = useState<CharacterStyle | null>(null);
  const [selectedMap, setSelectedMap] = useState<MapType>('PLAINS');

  useEffect(() => {
    if (!containerRef.current) return;

    // Hard reset container to prevent stacking canvases
    containerRef.current.innerHTML = '';

    const engine = new GameEngine();
    engineRef.current = engine;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);

    // Ensure crisp procedural character texture sampling at grazing angles
    setTextureMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

    // Procedural Studio Environment Reflection (PMREM RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    engine.scene.environment = envTex;
    engine.scene.environmentIntensity = 0.45;
    pmremGenerator.dispose();

    const handleResize = () => {
      engine.camera.aspect = window.innerWidth / window.innerHeight;
      engine.camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const animate = () => {
      if (disposed) return;
      try {
        engine.update();
        renderer.render(engine.scene, engine.camera);
      } catch (e) {
        console.error("Game Loop Error:", e);
      }
      if (isSoftwareGl) afterDraw(animate);
      else frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      envTex.dispose();
      engine.dispose();
      if (containerRef.current && containerRef.current.contains(renderer.domElement)) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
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
          }
      }
  }, [gameState]);

  const confirmP1 = () => {
      if (selectedP1) {
          setSelectionPhase('P2');
      }
  };

  const handleStartGame = () => {
      if (selectedP1 && selectedP2) {
          engineRef.current?.buildMap(selectedMap);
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

  const handleBackToMenu = () => {
      if (!engineRef.current) return;
      engineRef.current.setMenuMode();
      setIsGameOver(false);
      setGameState('MENU');
      setSelectedP1(null);
      setSelectedP2(null);
  }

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
      engineRef.current?.buildMap(type);
  };

  const confirmMapSelection = (type: MapType) => {
      setSelectedMap(type);
      engineRef.current?.buildMap(type);
  };

  const MapButton = ({ type, label, bg, selected }: { type: MapType, label: string, bg: string, selected: boolean }) => (
      <button 
          onMouseEnter={() => previewMap(type)}
          onClick={() => confirmMapSelection(type)}
          className={`
              w-full h-24 border-2 rounded-xl flex items-center justify-center relative overflow-hidden transition-all duration-200
              ${selected ? 'border-yellow-400 scale-105 shadow-[0_0_20px_#eab308]' : 'border-gray-600 hover:border-white'}
              bg-gray-900
          `}
      >
          <div className={`absolute inset-0 opacity-40 ${bg}`} />
          <span className="relative z-10 text-xl font-black italic text-white tracking-widest drop-shadow-lg text-center leading-none px-2">{label}</span>
      </button>
  );

  return (
    <div className="relative w-full h-screen bg-black font-sans overflow-hidden">
      {/* 3D Canvas */}
      <div ref={containerRef} className="absolute inset-0 z-0" />
      
      {/* Decorative Overlays */}
      <div className="speed-lines absolute inset-0 opacity-20 pointer-events-none z-10" />
      
      {/* --- MENU SCREEN --- */}
      {gameState === 'MENU' && (
          <div className="fixed inset-0 flex flex-col items-center justify-center z-[9999] bg-black/55 pointer-events-auto">
              <div className="transform -skew-x-12 mb-16 text-center pointer-events-none select-none">
                  <h1 className="text-6xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-red-500 italic drop-shadow-[0_0_20px_rgba(255,200,0,0.5)] tracking-tighter">
                      TENKAICHI
                  </h1>
                  <h2 className="text-3xl md:text-5xl font-bold text-white tracking-[1em] mt-2">
                      WEB ARENA
                  </h2>
              </div>
              
              <button 
                  onClick={() => setGameState('CHAR_SELECT')}
                  className="px-24 py-6 bg-yellow-500 hover:bg-yellow-400 text-black text-4xl md:text-6xl font-black italic border-4 border-white shadow-[0_0_50px_rgba(234,179,8,0.8)] transform -skew-x-12 hover:scale-110 active:scale-95 transition-all cursor-pointer select-none"
              >
                  PLAY
              </button>
              
              <div className="mt-8 text-white/50 font-mono text-sm tracking-widest animate-pulse">
                  PRESS BUTTON TO START
              </div>
          </div>
      )}

      {/* --- CHARACTER SELECT SCREEN --- */}
      {gameState === 'CHAR_SELECT' && (
          <div className="absolute inset-0 z-50 pointer-events-auto overflow-hidden">
              
              {/* Background Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/75 pointer-events-none" />

              {/* TOP HEADER */}
              <div className="absolute top-0 left-0 right-0 p-4 flex justify-center items-start pointer-events-none">
                  <div className="bg-black/80 px-12 py-2 border-b-2 border-yellow-500 rounded-b-xl shadow-lg">
                      <h2 className="text-3xl md:text-4xl font-black text-white italic tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                          {selectionPhase === 'P1' ? "SELECT YOUR FIGHTER" : "SELECT OPPONENT"}
                      </h2>
                  </div>
              </div>

              {/* SELECTION UI - SEQUENTIAL */}
              
              {/* PLAYER 1 SELECTION (LEFT) */}
              <div className={`absolute top-0 bottom-0 left-0 w-[350px] md:w-[420px] flex flex-col justify-end p-4 md:p-6 z-20 transition-all duration-500 ease-out ${selectionPhase === 'P1' ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-full pointer-events-none'}`}>
                  {/* P1 Badge */}
                  <div className="absolute top-24 left-6 bg-gradient-to-r from-blue-600 to-transparent px-4 py-1 border-l-4 border-blue-400 rounded-r-lg">
                       <span className="text-2xl font-black text-white italic tracking-widest block">PLAYER 1</span>
                  </div>

                  {/* Character Info Card */}
                  <div className="bg-gray-900/92 border-2 border-gray-700 rounded-2xl p-4 md:p-6 relative flex flex-col max-h-[75vh] shadow-[0_0_40px_rgba(0,0,0,0.8)]">
                      <div className="flex flex-col h-full">
                           <h2 className="text-4xl md:text-5xl font-black text-white italic uppercase leading-none mb-1 drop-shadow-md truncate">
                               {selectedP1 || "SELECT"}
                           </h2>
                           <div className="text-blue-400 font-bold tracking-widest text-sm mb-4">
                               {selectedP1 ? "SUPER WARRIOR" : "WAITING FOR INPUT"}
                           </div>

                           {/* P1 Stats */}
                           <div className="mb-4 opacity-90">
                               <ScouterStat label="ATK" value={selectedP1 ? 8 : 0} color="bg-red-500" />
                               <ScouterStat label="SPD" value={selectedP1 ? 7 : 0} color="bg-green-500" />
                               <ScouterStat label="KI" value={selectedP1 ? 9 : 0} color="bg-yellow-500" />
                           </div>

                           {/* P1 Scrollable Grid */}
                           <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar min-h-0 bg-black/40 rounded-lg p-2 border border-gray-800">
                               <div className="grid grid-cols-4 gap-2">
                                   {characterList.map(c => (
                                       <CharButton 
                                          key={c.id} 
                                          style={c.id} 
                                          label={c.name} 
                                          color="bg-blue-600" 
                                          selected={selectedP1 === c.id} 
                                          onClick={() => selectCharacter(c.id)} 
                                          borderColor="blue-400"
                                       />
                                   ))}
                               </div>
                           </div>
                           
                           {/* Confirm P1 Button */}
                           {selectedP1 && (
                               <button 
                                   onClick={confirmP1}
                                   className="mt-4 w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-black py-3 rounded-xl uppercase tracking-wider shadow-lg transform transition-transform hover:scale-[1.02]"
                               >
                                   NEXT: OPPONENT
                               </button>
                           )}
                      </div>
                  </div>
              </div>

              {/* PLAYER 2 SELECTION (RIGHT) */}
              <div className={`absolute top-0 bottom-0 right-0 w-[350px] md:w-[420px] flex flex-col justify-end p-4 md:p-6 z-20 items-end transition-all duration-500 ease-out ${selectionPhase === 'P2' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full pointer-events-none'}`}>
                  {/* P2 Badge */}
                  <div className="absolute top-24 right-6 bg-gradient-to-l from-red-600 to-transparent px-4 py-1 border-r-4 border-red-400 rounded-l-lg">
                       <span className="text-2xl font-black text-white italic tracking-widest block">PLAYER 2 (CPU)</span>
                  </div>

                  {/* Character Info Card */}
                  <div className="bg-gray-900/92 border-2 border-gray-700 rounded-2xl p-4 md:p-6 relative w-full flex flex-col max-h-[75vh] shadow-[0_0_40px_rgba(0,0,0,0.8)]">
                      <div className="text-right flex flex-col h-full">
                           <h2 className="text-4xl md:text-5xl font-black text-white italic uppercase leading-none mb-1 drop-shadow-md truncate">
                               {selectedP2 || "SELECT"}
                           </h2>
                           <div className="text-red-400 font-bold tracking-widest text-sm mb-4">
                               {selectedP2 ? "SUPER WARRIOR" : "WAITING FOR INPUT"}
                           </div>

                           {/* P2 Stats */}
                           <div className="mb-4 opacity-90">
                               <ScouterStat label="ATK" value={selectedP2 ? 7 : 0} color="bg-red-500" />
                               <ScouterStat label="SPD" value={selectedP2 ? 9 : 0} color="bg-green-500" />
                               <ScouterStat label="KI" value={selectedP2 ? 6 : 0} color="bg-yellow-500" />
                           </div>

                           {/* P2 Scrollable Grid */}
                           <div className="flex-1 overflow-y-auto pl-2 custom-scrollbar min-h-0 bg-black/40 rounded-lg p-2 border border-gray-800" style={{direction: 'rtl'}}>
                               <div className="grid grid-cols-4 gap-2" style={{direction: 'ltr'}}>
                                   {characterList.map(c => (
                                       <CharButton 
                                          key={c.id} 
                                          style={c.id} 
                                          label={c.name} 
                                          color="bg-red-600" 
                                          selected={selectedP2 === c.id} 
                                          onClick={() => selectCharacter(c.id)} 
                                          borderColor="red-400"
                                       />
                                   ))}
                               </div>
                           </div>

                           {/* Navigation Buttons for P2 Phase */}
                           <div className="flex gap-2 mt-4">
                               <button 
                                   onClick={() => setSelectionPhase('P1')}
                                   className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl uppercase tracking-wider"
                               >
                                   BACK
                               </button>
                               {selectedP2 && (
                                   <button 
                                       onClick={() => setGameState('MAP_SELECT')}
                                       className="flex-[2] bg-gradient-to-r from-yellow-500 to-yellow-400 hover:from-yellow-400 hover:to-yellow-300 text-black font-black py-3 rounded-xl uppercase tracking-wider shadow-lg transform transition-transform hover:scale-[1.02]"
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
          <div className="absolute inset-0 flex flex-col items-center justify-center z-50 pointer-events-auto bg-black/60">
              <h2 className="text-5xl text-white font-black italic mb-12 tracking-widest text-center">SELECT ARENA</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full max-w-6xl px-4 mb-12 max-h-[60vh] overflow-y-auto custom-scrollbar p-4 bg-black/20 rounded-2xl border border-white/10">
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

              <div className="flex gap-4">
                  <button 
                      onClick={() => setGameState('CHAR_SELECT')}
                      className="text-2xl bg-gray-700 hover:bg-gray-600 text-white font-bold px-12 py-4 rounded-lg transform transition-transform hover:scale-105"
                  >
                      BACK
                  </button>
                  <button 
                      onClick={handleStartGame}
                      className="text-4xl bg-yellow-500 hover:bg-yellow-400 text-black font-black px-20 py-5 rounded-lg shadow-[0_0_30px_#eab308] animate-pulse transform transition-transform hover:scale-105"
                  >
                      BATTLE START!
                  </button>
              </div>
          </div>
      )}

      {/* --- HUD --- */}
      {gameState === 'GAME' && engineRef.current && engineRef.current.player && engineRef.current.enemy && (
          <HUD engine={engineRef.current} onBackToMenu={handleBackToMenu} />
      )}

      {/* --- K.O. OVERLAY --- */}
      {gameState === 'GAME' && isGameOver && (
           <div className="absolute inset-0 flex flex-col items-center justify-center z-[100] pointer-events-auto bg-black/80">
                <div className="relative mb-12">
                    {engineRef.current?.player && engineRef.current.player.health > 0 ? (
                        <>
                            <h1 className="text-[120px] md:text-[180px] font-black text-transparent bg-clip-text bg-gradient-to-t from-yellow-600 to-yellow-300 italic tracking-tighter drop-shadow-[0_0_30px_rgba(255,215,0,0.8)] animate-pulse transform -rotate-6">
                                K.O.
                            </h1>
                            <div className="text-4xl md:text-6xl text-white font-bold text-center mt-4 tracking-widest uppercase drop-shadow-lg">
                                {engineRef.current.player.style} WINS
                            </div>
                        </>
                    ) : (
                        <>
                            <h1 className="text-[100px] md:text-[150px] font-black text-gray-400 italic tracking-tighter drop-shadow-[0_0_30px_rgba(255,0,0,0.5)] transform rotate-6">
                                LOSE...
                            </h1>
                            <div className="text-4xl md:text-6xl text-red-500 font-bold text-center mt-4 tracking-widest uppercase">
                                DEFEATED
                            </div>
                        </>
                    )}
                </div>
                
                <div className="flex gap-8">
                    <button 
                       className="bg-white text-black text-xl md:text-2xl px-8 py-3 font-black rounded hover:scale-110 transition-transform shadow-xl border-4 border-transparent hover:border-yellow-400"
                       onClick={handleRestart}
                    >
                        PLAY AGAIN
                    </button>
                    <button 
                       className="bg-gray-800 text-white text-xl md:text-2xl px-8 py-3 font-black rounded hover:scale-110 transition-transform shadow-xl border-4 border-gray-600 hover:border-white"
                       onClick={handleBackToMenu}
                    >
                        CHARACTER SELECT
                    </button>
                </div>
           </div>
      )}
    </div>
  );
};
