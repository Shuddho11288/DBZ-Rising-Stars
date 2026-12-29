import React, { useState } from 'react';

interface TutorialSection {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  summary: string;
  stepIndex?: number;
  ctaLabel?: string;
  desktopControls: { key: string; action: string }[];
  mobileControls: { key: string; action: string }[];
  mechanics: string[];
  tips: string[];
  accentClass: string;
}

const TUTORIAL_SECTIONS: TutorialSection[] = [
  {
    id: 'movement',
    number: '01',
    title: 'Movement & Flight',
    shortTitle: 'Movement',
    summary: 'Fight freely across full 3D sky arenas. Control horizontal movement and altitude together so you can flank above or below your opponent.',
    stepIndex: 0,
    ctaLabel: 'Practice movement',
    desktopControls: [
      { key: 'WASD / Arrows', action: 'Move horizontally' },
      { key: 'SPACE', action: 'Fly upward' },
      { key: 'C', action: 'Descend' },
    ],
    mobileControls: [
      { key: 'Left Stick', action: 'Analog movement' },
      { key: 'UP', action: 'Rise in the air' },
      { key: 'DN', action: 'Descend downward' },
    ],
    mechanics: [
      'Your fighter always keeps an upright facing toward your opponent so attacks stay properly aligned in 3D.',
      'Vertical positioning lets you dodge flat ground rushes and open up angled Ki blasts and beams.',
    ],
    tips: [
      'Stay slightly above or below aggressive fighters to force them to reposition before firing specials.',
      'Use terrain landmarks and ring height to maintain clear camera sightlines.',
    ],
    accentClass: 'text-sky-300',
  },
  {
    id: 'dash',
    number: '02',
    title: 'Super Dash',
    shortTitle: 'Super Dash',
    summary: 'Close huge distances in an instant with a sustained high-speed aura dash that tracks your rival across the arena.',
    stepIndex: 1,
    ctaLabel: 'Practice super dash',
    desktopControls: [
      { key: 'Hold SHIFT', action: 'Boost-dash forward' },
      { key: 'SHIFT + Direction', action: 'Curve around arena' },
    ],
    mobileControls: [
      { key: 'Hold R', action: 'Continuous chase dash' },
      { key: 'R + Stick', action: 'Steer dash angle' },
    ],
    mechanics: [
      'Holding Dash continuously locks toward your opponent even without pushing the movement stick.',
      'Super Dashing consumes a small amount of movement momentum and automatically levels you with airborne targets.',
    ],
    tips: [
      'Hold R on mobile right after knocking an enemy back to stay in melee range.',
      'Release dash right as you arrive and transition straight into a rush combo.',
    ],
    accentClass: 'text-cyan-300',
  },
  {
    id: 'ki-charge',
    number: '03',
    title: 'Ki Charge & Gauges',
    shortTitle: 'Ki Charge',
    summary: 'Build your Ki reserve to unleash Ki blasts, vanishing steps, transformations, and signature special attacks.',
    stepIndex: 2,
    ctaLabel: 'Practice ki charge',
    desktopControls: [
      { key: 'Hold L', action: 'Charge Ki aura' },
      { key: 'Release L', action: 'Stop charging safely' },
    ],
    mobileControls: [
      { key: 'Hold CHG', action: 'Charge Ki (next to L)' },
      { key: 'Release CHG', action: 'Instant action ready' },
    ],
    mechanics: [
      'Your Ki bar powers every ranged blast, defensive vanish, transformation, and special move.',
      'The Surge bar fills as you deal and take damage, unlocking stronger rush follow-ups and pressure.',
    ],
    tips: [
      'Charge in short bursts after a knockback instead of staying stationary when the opponent is close.',
      'Keep at least 20 Ki ready so you can always vanish or guard-escape under pressure.',
    ],
    accentClass: 'text-amber-300',
  },
  {
    id: 'melee',
    number: '04',
    title: 'Melee & Heavy Combos',
    shortTitle: 'Melee & Heavy',
    summary: 'Chain fast strikes with heavy launching blows, then teleport after knocked-back opponents for dramatic vanish follow-ups.',
    stepIndex: 3,
    ctaLabel: 'Practice combos',
    desktopControls: [
      { key: 'J', action: 'Light rush / vanish chain' },
      { key: 'K', action: 'Heavy launch blow' },
    ],
    mobileControls: [
      { key: '□ Square', action: 'Melee / vanish follow-up' },
      { key: 'HVY', action: 'Heavy launch (above diamond)' },
    ],
    mechanics: [
      'Repeatedly tapping Melee chains strikes smoothly toward your opponent without snapping you backward.',
      'Heavy blows break rhythm and launch rivals far across the arena, setting up instant follow-up strikes.',
    ],
    tips: [
      'Wait for the brief hit flash after a knockback and tap Melee again to teleport behind the rival.',
      'Finish a short rush with a Heavy blow when your Ki is low to buy time to charge.',
    ],
    accentClass: 'text-orange-300',
  },
  {
    id: 'ki-blasts',
    number: '05',
    title: 'Ki Blasts & 3D Aiming',
    shortTitle: 'Ki Blasts',
    summary: 'Fire fast energy projectiles that automatically aim across elevation and gently track your opponent in 3D space.',
    stepIndex: 4,
    ctaLabel: 'Practice ki blasts',
    desktopControls: [
      { key: 'U', action: 'Fire aimed Ki blast' },
      { key: 'Tap U repeatedly', action: 'Rapid Ki volley' },
    ],
    mobileControls: [
      { key: '△ Triangle', action: 'Fire 3D Ki blast' },
      { key: 'Tap △ rapidly', action: 'Pressure barrage' },
    ],
    mechanics: [
      'Ki blasts travel in true 3D toward your opponent even when you are high above or below them.',
      'A gentle homing curve helps hit moving targets without turning blasts into unavoidable auto-aim.',
    ],
    tips: [
      'Use Ki blasts to interrupt an opponent trying to charge their aura from across the map.',
      'Fire a quick volley before rushing in so your opponent has to guard or vanish.',
    ],
    accentClass: 'text-yellow-300',
  },
  {
    id: 'defense',
    number: '06',
    title: 'Guard & Vanishing Step',
    shortTitle: 'Defense',
    summary: 'Mitigate incoming beam knockback with a timely Guard, or blink out of danger with a crisp, low-cost Vanishing Step.',
    stepIndex: 5,
    ctaLabel: 'Practice defense',
    desktopControls: [
      { key: 'Hold G', action: 'Raise Guard barrier' },
      { key: 'X', action: 'Vanishing Step dodge' },
    ],
    mobileControls: [
      { key: 'Hold ○ Circle', action: 'Hold Guard barrier' },
      { key: '× Cross', action: 'Vanishing Step dodge' },
    ],
    mechanics: [
      'Raising Guard before a special attack reduces knockback to a tiny controlled push while keeping your guard stance up.',
      'Vanishing Step performs a clean short-range teleport without blinding aura clutter, letting you slip past strikes.',
    ],
    tips: [
      'Watch for special charge-ups and hold Guard early if you cannot vanish behind the attacker.',
      'Tap Vanishing Step sideways while an opponent swings to steal the counter opening.',
    ],
    accentClass: 'text-emerald-300',
  },
  {
    id: 'specials',
    number: '07',
    title: 'Transformations & Specials',
    shortTitle: 'Specials',
    summary: 'Power up through iconic fighter forms to boost your aura and unlock unique special attacks across every character.',
    stepIndex: 6,
    ctaLabel: 'Practice specials',
    desktopControls: [
      { key: 'T', action: 'Transform to next form' },
      { key: 'CTRL + 1–4', action: 'Fire unique Special 1–4' },
    ],
    mobileControls: [
      { key: 'FORM', action: 'Transform fighter' },
      { key: 'Hold L + Face', action: 'Special attack wheel' },
    ],
    mechanics: [
      'Beams, spheres, rushes, and energy blades automatically aim in full 3D toward your opponent.',
      'Unguarded direct hits from special attacks deliver heavy damage and launch opponents flying back.',
    ],
    tips: [
      'Use View Characters from Home or Settings to preview every form and signature special animation.',
      'Time a beam attack right after a Heavy launch while your opponent cannot raise Guard.',
    ],
    accentClass: 'text-violet-300',
  },
  {
    id: 'beam-clash',
    number: '08',
    title: 'Beam Clash Struggle',
    shortTitle: 'Beam Clash',
    summary: 'When two opposing beam attacks collide head-on, both beams lock into a 4.5-second tug-of-war struggle to decide the winner.',
    stepIndex: 7,
    ctaLabel: 'Launch live beam clash',
    desktopControls: [
      { key: 'Mash SPACE / J', action: 'Push your beam forward' },
      { key: 'Rapid Left Click', action: 'Alternative rapid tap' },
    ],
    mobileControls: [
      { key: 'Tap Anywhere', action: 'Push your beam forward' },
      { key: 'Rapid Multi-Tap', action: 'Hold above 50% at 0.0s' },
    ],
    mechanics: [
      'Both energy beams stay active throughout the full 4.5-second countdown around a glowing clash sphere.',
      'Whoever holds the higher percentage when the timer hits 0.0s wins, expanding their beam dramatically to engulf and blast back the loser.',
    ],
    tips: [
      'Keep a steady fast rhythm all the way to 0.0s—even if you are ahead early, the rival pushes back continuously.',
      'Click the button below to jump straight into a live 3D Beam Clash drill right now.',
    ],
    accentClass: 'text-sky-300',
  },
  {
    id: 'controls-ref',
    number: '09',
    title: 'Full Control Reference',
    shortTitle: 'Controls',
    summary: 'Quick side-by-side layout for both Desktop keyboard players and Mobile touch players using the PS4/PPSSPP control pad.',
    desktopControls: [
      { key: 'WASD / Arrows', action: 'Move' },
      { key: 'SPACE / C', action: 'Fly up / down' },
      { key: 'SHIFT', action: 'Super Dash' },
      { key: 'L', action: 'Ki Charge' },
      { key: 'J / K', action: 'Melee / Heavy' },
      { key: 'U', action: 'Ki Blast' },
      { key: 'G / X', action: 'Guard / Vanish' },
      { key: 'T / CTRL+1–4', action: 'Transform / Specials' },
    ],
    mobileControls: [
      { key: 'Virtual Stick', action: '360° Movement' },
      { key: 'UP / DN', action: 'Fly up / down' },
      { key: 'Hold R', action: 'Continuous Dash' },
      { key: 'Hold CHG', action: 'Ki Charge' },
      { key: '□ / HVY', action: 'Melee / Heavy' },
      { key: '△', action: 'Ki Blast' },
      { key: '○ / ×', action: 'Guard / Vanish' },
      { key: 'FORM / Hold L', action: 'Transform / Specials' },
    ],
    mechanics: [
      'Mobile buttons automatically release if your finger slides off the button boundary.',
      'You can force Touch Controls On or Off at any time from the Settings page.',
    ],
    tips: [
      'For true fullscreen play on iPhone, use Safari Share → Add to Home Screen and launch from your home icon.',
      'If a battle feels too easy or tough, adjust AI Difficulty in Settings (Standard, Z-Warrior, or God).',
    ],
    accentClass: 'text-zinc-200',
  },
];

interface TutorialPageProps {
  isCompact: boolean;
  onBack: () => void;
  onLaunchPractice: (stepIndex: number) => void;
  onOpenSettings: () => void;
}

export const TutorialPage: React.FC<TutorialPageProps> = ({
  isCompact,
  onBack,
  onLaunchPractice,
  onOpenSettings,
}) => {
  const [activeId, setActiveId] = useState<string>(TUTORIAL_SECTIONS[0].id);
  const currentIdx = Math.max(
    0,
    TUTORIAL_SECTIONS.findIndex((s) => s.id === activeId)
  );
  const section = TUTORIAL_SECTIONS[currentIdx];
  const prevSection = currentIdx > 0 ? TUTORIAL_SECTIONS[currentIdx - 1] : null;
  const nextSection = currentIdx < TUTORIAL_SECTIONS.length - 1 ? TUTORIAL_SECTIONS[currentIdx + 1] : null;

  return (
    <div className="fixed inset-0 z-[10000] pointer-events-auto liquid-crystal-backdrop text-zinc-100 flex flex-col overflow-hidden safe-left safe-right safe-bottom">
      {/* Subtle drifting refractive orbs */}
      <div
        className="liquid-crystal-orb w-72 h-72 bg-sky-500/20 -top-20 -left-16"
        aria-hidden="true"
      />
      <div
        className="liquid-crystal-orb w-80 h-80 bg-indigo-500/18 top-1/3 -right-24"
        style={{ animationDelay: '-6s' }}
        aria-hidden="true"
      />
      <div
        className="liquid-crystal-orb w-64 h-64 bg-amber-400/12 bottom-[-80px] left-1/3"
        style={{ animationDelay: '-11s' }}
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header
        className={`relative z-10 flex items-center justify-between gap-4 border-b border-white/10 shrink-0 ${
          isCompact ? 'px-4 py-2' : 'px-8 lg:px-12 py-4'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-semibold text-zinc-200 hover:text-white bg-white/6 hover:bg-white/12 border border-white/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            ← Back
          </button>
          <h1
            className={`${
              isCompact ? 'text-base' : 'text-2xl'
            } font-black italic tracking-wide text-white truncate whitespace-nowrap`}
          >
            Tutorial
          </h1>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
          <button
            type="button"
            onClick={onOpenSettings}
            className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Settings
          </button>
        </nav>

        <button
          type="button"
          onClick={() => onLaunchPractice(0)}
          className={`${
            isCompact ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2 text-sm'
          } rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black italic tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_22px_rgba(245,158,11,0.3)]`}
        >
          Live Training
        </button>
      </header>

      {/* Main Multi-Section Layout */}
      <div
        className={`relative z-10 flex-1 min-h-0 flex flex-col md:flex-row w-full max-w-6xl mx-auto ${
          isCompact ? 'px-3 py-2.5 gap-2.5' : 'px-6 lg:px-10 py-6 gap-6'
        }`}
      >
        {/* Section Navigation (Horizontal strip on compact/mobile, clean vertical rail on desktop) */}
        <aside className="md:w-64 lg:w-72 shrink-0 flex flex-col min-h-0">
          <div className="hidden md:block text-xs font-medium text-zinc-400 px-3 mb-2.5">
            Lessons · {TUTORIAL_SECTIONS.length} sections
          </div>
          <div className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-x-visible md:overflow-y-auto custom-scrollbar pb-1 md:pb-0 md:pr-1">
            {TUTORIAL_SECTIONS.map((item) => {
              const active = item.id === section.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 md:py-2.5 rounded-lg text-left transition-all cursor-pointer whitespace-nowrap shrink-0 md:w-full border ${
                    active
                      ? 'bg-white/14 border-white/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'bg-white/[0.03] border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400 shrink-0">
                    {item.number}
                  </span>
                  <span className="text-xs md:text-sm font-semibold truncate">
                    {isCompact ? item.shortTitle : item.title}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Lesson Content Panel */}
        <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1">
          <div className={`liquid-crystal-panel rounded-2xl ${isCompact ? 'p-4' : 'p-6 lg:p-8'}`}>
            <div className="relative z-10 flex flex-col gap-5 lg:gap-6">
              {/* Lesson Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="max-w-2xl">
                  <div className={`text-xs font-medium tracking-wide ${section.accentClass} mb-1`}>
                    Section {section.number} of {String(TUTORIAL_SECTIONS.length).padStart(2, '0')}
                  </div>
                  <h2
                    className={`${
                      isCompact ? 'text-xl' : 'text-3xl'
                    } font-black italic text-white leading-tight text-balance`}
                  >
                    {section.title}
                  </h2>
                  <p className={`${isCompact ? 'text-xs mt-1.5' : 'text-sm md:text-[15px] mt-2.5'} text-zinc-300 leading-relaxed`}>
                    {section.summary}
                  </p>
                </div>

                {section.stepIndex !== undefined && (
                  <button
                    type="button"
                    onClick={() => onLaunchPractice(section.stepIndex!)}
                    className="px-4 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-zinc-950 text-xs md:text-sm font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start shadow-[0_6px_22px_rgba(56,189,248,0.28)]"
                  >
                    {section.ctaLabel || 'Practice live'}
                  </button>
                )}
              </div>

              {/* Desktop & Mobile Controls Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                <div className="bg-black/28 border border-white/10 rounded-xl p-4">
                  <h3 className="text-xs font-semibold text-zinc-400 mb-3">
                    Desktop controls
                  </h3>
                  <div className="space-y-2">
                    {section.desktopControls.map((ctrl) => (
                      <div
                        key={`${section.id}-dk-${ctrl.key}`}
                        className="flex items-center justify-between gap-3 py-1 border-b border-white/[0.06] last:border-b-0"
                      >
                        <kbd className="px-2 py-0.5 rounded-md bg-white/10 border border-white/18 text-[11px] font-mono text-white whitespace-nowrap shrink-0">
                          {ctrl.key}
                        </kbd>
                        <span className="text-xs text-zinc-300 text-right">{ctrl.action}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-black/28 border border-white/10 rounded-xl p-4">
                  <h3 className="text-xs font-semibold text-zinc-400 mb-3">
                    Mobile touch controls
                  </h3>
                  <div className="space-y-2">
                    {section.mobileControls.map((ctrl) => (
                      <div
                        key={`${section.id}-mb-${ctrl.key}`}
                        className="flex items-center justify-between gap-3 py-1 border-b border-white/[0.06] last:border-b-0"
                      >
                        <span className="px-2 py-0.5 rounded-md bg-amber-400/16 border border-amber-300/30 text-[11px] font-semibold text-amber-200 whitespace-nowrap shrink-0">
                          {ctrl.key}
                        </span>
                        <span className="text-xs text-zinc-300 text-right">{ctrl.action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Mechanics & Pro Tips */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 pt-1">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2">How it works</h3>
                  <ul className="space-y-2 text-xs md:text-sm text-zinc-300 leading-relaxed">
                    {section.mechanics.map((line, i) => (
                      <li key={`${section.id}-mech-${i}`} className="flex items-start gap-2">
                        <span className="text-sky-300 font-bold shrink-0 mt-0.5">·</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white mb-2">Combat tips</h3>
                  <ul className="space-y-2 text-xs md:text-sm text-zinc-300 leading-relaxed">
                    {section.tips.map((line, i) => (
                      <li key={`${section.id}-tip-${i}`} className="flex items-start gap-2">
                        <span className="text-amber-300 font-bold shrink-0 mt-0.5">·</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Footer Prev / Next Section Controls */}
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  disabled={!prevSection}
                  onClick={() => prevSection && setActiveId(prevSection.id)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-white/14 bg-white/[0.05] text-zinc-200 hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {prevSection ? `← ${prevSection.shortTitle}` : '← Previous'}
                </button>

                <span className="text-xs font-mono tabular-nums text-zinc-400">
                  {section.number} / {String(TUTORIAL_SECTIONS.length).padStart(2, '0')}
                </span>

                <button
                  type="button"
                  disabled={!nextSection}
                  onClick={() => nextSection && setActiveId(nextSection.id)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-white/14 bg-white/[0.05] text-zinc-200 hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {nextSection ? `${nextSection.shortTitle} →` : 'Done'}
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
