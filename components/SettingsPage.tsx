import React from 'react';
import {
  DEFAULT_SETTINGS,
  DifficultyLevel,
  GameSettings,
  GraphicsQuality,
  MobileControlsMode,
} from '../services/settings';

interface SettingsPageProps {
  settings: GameSettings;
  isCompact: boolean;
  onUpdateSetting: <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => void;
  onResetDefaults: () => void;
  onClose: () => void;
  onOpenViewCharacters: () => void;
  onOpenTutorial: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  isCompact,
  onUpdateSetting,
  onResetDefaults,
  onClose,
  onOpenViewCharacters,
  onOpenTutorial,
}) => {
  return (
    <div className="fixed inset-0 z-[10000] pointer-events-auto liquid-crystal-backdrop text-zinc-100 flex flex-col overflow-hidden safe-left safe-right safe-bottom">
      {/* Subtle drifting ambient refraction orbs */}
      <div
        className="liquid-crystal-orb w-80 h-80 bg-cyan-400/18 -top-24 -right-12"
        aria-hidden="true"
      />
      <div
        className="liquid-crystal-orb w-72 h-72 bg-indigo-500/20 bottom-[-60px] -left-20"
        style={{ animationDelay: '-7s' }}
        aria-hidden="true"
      />
      <div
        className="liquid-crystal-orb w-56 h-56 bg-amber-300/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ animationDelay: '-12s' }}
        aria-hidden="true"
      />

      {/* Fullscreen Top Bar */}
      <header
        className={`relative z-10 flex items-center justify-between gap-4 border-b border-white/10 shrink-0 ${
          isCompact ? 'px-4 py-2' : 'px-8 lg:px-12 py-4'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-semibold text-zinc-200 hover:text-white bg-white/6 hover:bg-white/12 border border-white/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            ← Home
          </button>
          <h1
            className={`${
              isCompact ? 'text-base' : 'text-2xl'
            } font-black italic tracking-wide text-white whitespace-nowrap truncate`}
          >
            Settings
          </h1>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="text-xs md:text-sm font-medium text-zinc-300 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Reset defaults
        </button>
      </header>

      {/* Scrollable Fullscreen Crystal Grid */}
      <main
        className={`relative z-10 flex-1 min-h-0 overflow-y-auto custom-scrollbar w-full max-w-5xl mx-auto ${
          isCompact ? 'px-3 py-3' : 'px-6 lg:px-10 py-8'
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
          {/* Audio Crystal Panel */}
          <section className={`liquid-crystal-panel rounded-2xl ${isCompact ? 'p-4' : 'p-6'}`}>
            <div className="relative z-10 flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-bold text-white">Audio</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Control battle impacts, ki blasts, and energy wave volume
                </p>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="settings-volume" className="text-sm font-semibold text-zinc-100">
                    Sound effects
                  </label>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono tabular-nums text-zinc-200 w-9 text-right">
                      {settings.muted ? '0%' : `${settings.volume}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateSetting('muted', !settings.muted)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.muted
                          ? 'bg-red-500/22 border-red-400/60 text-red-200'
                          : 'bg-white/10 border-white/18 text-zinc-200 hover:bg-white/18'
                      }`}
                    >
                      {settings.muted ? 'Muted' : 'Mute'}
                    </button>
                  </div>
                </div>
                <input
                  id="settings-volume"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    onUpdateSetting('volume', v);
                    if (settings.muted && v > 0) onUpdateSetting('muted', false);
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>
          </section>

          {/* Gameplay Crystal Panel */}
          <section className={`liquid-crystal-panel rounded-2xl ${isCompact ? 'p-4' : 'p-6'}`}>
            <div className="relative z-10 flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-bold text-white">Gameplay</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Opponent aggression, beam clash pressure, and camera feel
                </p>
              </div>

              <div className="divide-y divide-white/10">
                <div className="pb-3.5 flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-sm font-semibold text-zinc-100">AI difficulty</span>
                  <div className="flex items-center gap-1 p-1 bg-black/35 border border-white/10 rounded-lg">
                    {([
                      { id: 'EASY', label: 'Standard' },
                      { id: 'NORMAL', label: 'Z-Warrior' },
                      { id: 'HARD', label: 'God' },
                    ] as { id: DifficultyLevel; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSetting('difficulty', opt.id)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          settings.difficulty === opt.id
                            ? 'bg-amber-400 text-zinc-950'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3.5 flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-zinc-100">Camera shake</span>
                  <button
                    type="button"
                    onClick={() => onUpdateSetting('cameraShake', !settings.cameraShake)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.cameraShake
                        ? 'bg-amber-400 border-amber-300 text-zinc-950'
                        : 'bg-white/8 border-white/15 text-zinc-300 hover:text-white hover:bg-white/14'
                    }`}
                  >
                    {settings.cameraShake ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Visuals & Performance Crystal Panel */}
          <section className={`liquid-crystal-panel rounded-2xl ${isCompact ? 'p-4' : 'p-6'}`}>
            <div className="relative z-10 flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-bold text-white">Graphics & Display</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Balance sharp resolution and shadows against mobile frame rate
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <span className="text-sm font-semibold text-zinc-100">Quality preset</span>
                <div className="flex items-center gap-1 p-1 bg-black/35 border border-white/10 rounded-lg">
                  {([
                    { id: 'PERFORMANCE', label: 'Fast' },
                    { id: 'BALANCED', label: 'Balanced' },
                    { id: 'HIGH', label: 'High' },
                  ] as { id: GraphicsQuality; label: string }[]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSetting('graphics', opt.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.graphics === opt.id
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Controls Crystal Panel */}
          <section className={`liquid-crystal-panel rounded-2xl ${isCompact ? 'p-4' : 'p-6'}`}>
            <div className="relative z-10 flex flex-col gap-4">
              <div>
                <h2 className="text-base md:text-lg font-bold text-white">Controls</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Configure on-screen touch gamepad visibility for any device
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <span className="text-sm font-semibold text-zinc-100">Touch controls</span>
                <div className="flex items-center gap-1 p-1 bg-black/35 border border-white/10 rounded-lg">
                  {([
                    { id: 'AUTO', label: 'Auto' },
                    { id: 'ON', label: 'On' },
                    { id: 'OFF', label: 'Off' },
                  ] as { id: MobileControlsMode; label: string }[]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSetting('mobileControls', opt.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        settings.mobileControls === opt.id
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Full-width Extras Crystal Panel */}
          <section
            className={`liquid-crystal-panel rounded-2xl md:col-span-2 ${
              isCompact ? 'p-4' : 'p-6'
            }`}
          >
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm md:text-base font-bold text-white">View characters</div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Preview forms, melee, ki charge, and specials in 3D
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenViewCharacters}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-400/18 border border-amber-300/50 text-amber-200 hover:bg-amber-400 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Open viewer
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 sm:border-l sm:border-white/10 sm:pl-6">
                <div className="min-w-0">
                  <div className="text-sm md:text-base font-bold text-white">Battle tutorial</div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    Multi-section guide with live combat & beam clash drills
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenTutorial}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-sky-400/18 border border-sky-300/50 text-sky-200 hover:bg-sky-300 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Open guide
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer
        className={`relative z-10 flex items-center justify-between gap-4 border-t border-white/10 shrink-0 ${
          isCompact ? 'px-4 py-2' : 'px-8 lg:px-12 py-4'
        }`}
      >
        <div className="text-xs text-zinc-400 truncate">
          Changes save automatically · {DEFAULT_SETTINGS.difficulty === settings.difficulty && DEFAULT_SETTINGS.graphics === settings.graphics && settings.volume === DEFAULT_SETTINGS.volume && !settings.muted && settings.cameraShake === DEFAULT_SETTINGS.cameraShake && settings.mobileControls === DEFAULT_SETTINGS.mobileControls ? 'Using default settings' : 'Custom settings active'}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs md:text-sm font-black italic rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_22px_rgba(245,158,11,0.3)]"
        >
          Done
        </button>
      </footer>
    </div>
  );
};
