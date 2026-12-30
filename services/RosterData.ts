import { SpecialAttackKind } from '../types';

export type SagaId = 'ALL' | 'CLASSIC' | 'DBZ' | 'SUPER' | 'GT' | 'MOVIES';
export type FighterSaga = Exclude<SagaId, 'ALL'>;

export interface CanonMoveSpec {
  b: string;               // Primary beam/signature move
  r: string;               // Rush combo move
  s: string;               // Sphere/orb/explosive move
  u: string;               // Ultimate move
  bk?: SpecialAttackKind;  // Primary kind (default BEAM)
  uk?: SpecialAttackKind;  // Ultimate kind (default BEAM)
  aura: number;            // Primary energy/aura hex
  cCore?: number;          // Beam/energy core hex
}

export interface RosterFormSpec {
  name: string;
  kiCost: number;
  damageMult: number;
  speedMult: number;
  hairColor: number;
  auraColor: number;
  hairStyleIndex: number;
  modelScale?: number;
  eyeColor?: number;
  moves?: Partial<Pick<CanonMoveSpec, 'b' | 'r' | 's' | 'u' | 'bk' | 'uk'>>;
}

export interface RosterEntry {
  id: CharacterStyle;
  name: string;
  saga: FighterSaga;
  colorClass: string;
  hex: number;
  baseScale: number;
  baseHairColor: number;
  stats: { atk: number; spd: number; ki: number }; // 1-10
  canonMoves: CanonMoveSpec;
  extraForms?: RosterFormSpec[];
}

export type CharacterStyle =
  // --- CLASSIC (11) ---
  | 'ROSHI' | 'TAO' | 'KING_PICCOLO' | 'CHI_CHI' | 'OX_KING' | 'ANDROID_8'
  | 'YAMCHA' | 'TIEN' | 'CHIAOTZU' | 'YAJIROBE' | 'BULMA'
  // --- DBZ (39) ---
  | 'GOKU' | 'VEGETA' | 'GOHAN' | 'PICCOLO' | 'KRILLIN' | 'TRUNKS' | 'GOTEN'
  | 'KID_TRUNKS' | 'GOTENKS' | 'VEGITO' | 'GOGETA' | 'VIDEL' | 'MR_SATAN'
  | 'UUB' | 'PAN' | 'RADITZ' | 'NAPPA' | 'GREAT_APE' | 'BARDOCK' | 'KING_VEGETA'
  | 'KING_KAI' | 'ZARBON' | 'DODORIA' | 'GINYU' | 'RECOOME' | 'BURTER' | 'JEICE'
  | 'GULDO' | 'FRIEZA' | 'KING_COLD' | 'ANDROID_16' | 'ANDROID_17' | 'ANDROID_18'
  | 'ANDROID_19' | 'DR_GERO' | 'CELL' | 'CELL_JR' | 'FAT_BUU' | 'EVIL_BUU' | 'BUU'
  // --- SUPER (32) ---
  | 'BEERUS' | 'WHIS' | 'CHAMPA' | 'VADOS' | 'GRAND_PRIEST' | 'JIREN' | 'TOPPO'
  | 'DYSPO' | 'HIT' | 'CABBA' | 'CAULIFLA' | 'KALE' | 'KEFLA' | 'FROST' | 'BOTAMO'
  | 'MAGETTA' | 'SAONEL' | 'PILINA' | 'RIBRIANNE' | 'KAKUNSA' | 'ROASIE'
  | 'BERGAMO' | 'LAVENDER' | 'BASIL' | 'GOKU_BLACK' | 'ZAMASU' | 'FUSED_ZAMASU'
  | 'MORO' | 'GRANOLAH' | 'GAS' | 'MERUS' | 'BROLY'
  // --- GT (10) ---
  | 'GT_GOKU' | 'GT_VEGETA' | 'SSJ4_GOGETA' | 'OMEGA_SHENRON' | 'NUOVA_SHENRON' | 'EIS_SHENRON' | 'BABY_VEGETA'
  | 'SUPER_17' | 'GENERAL_RILLDO' | 'LEDGIC'
  // --- MOVIES (10) ---
  | 'COOLER' | 'JANEMBA' | 'TURLES' | 'LORD_SLUG' | 'GARLIC_JR' | 'TAPION'
  | 'PIKKON' | 'BOJACK' | 'ZANGYA' | 'ANDROID_13';

export const SAGA_TABS: { id: SagaId; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'CLASSIC', label: 'Classic' },
  { id: 'DBZ', label: 'DBZ' },
  { id: 'SUPER', label: 'Super' },
  { id: 'GT', label: 'GT' },
  { id: 'MOVIES', label: 'Movies' },
];

/**
 * Single source of truth for all 100 unique playable fighters,
 * mapped faithfully to both reference sheets with researched canon movesets.
 */
export const ROSTER_DATA: RosterEntry[] = [
  // ===================== CLASSIC DRAGON BALL (11) =====================
  {
    id: 'ROSHI', name: 'M. ROSHI', saga: 'CLASSIC', colorClass: 'bg-amber-600', hex: 0xc27830,
    baseScale: 0.9, baseHairColor: 0xf0f2f5, stats: { atk: 6, spd: 5, ki: 8 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Max Kamehameha', r: 'Drunken Fist Rush', s: 'Thunder Shock Surprise', u: 'Mafuba Wave', uk: 'SPHERE' },
    extraForms: [{ name: 'Max Power', kiCost: 50, damageMult: 1.45, speedMult: 1.02, hairColor: 0xf0f2f5, auraColor: 0xffe066, hairStyleIndex: 0, modelScale: 1.24, moves: { b: 'Full-Power Kamehameha', u: 'Original Kamehameha' } }],
  },
  {
    id: 'TAO', name: 'TAO PAI PAI', saga: 'CLASSIC', colorClass: 'bg-pink-700', hex: 0xb83862,
    baseScale: 1.0, baseHairColor: 0x161418, stats: { atk: 6, spd: 7, ki: 6 },
    canonMoves: { aura: 0xf59e0b, cCore: 0xfef08a, b: 'Dodon Ray', r: 'Crane Assassin Blitz', s: 'Pillar Impact', u: 'Super Dodon Ray', uk: 'BEAM' },
    extraForms: [{ name: 'Cyborg', kiCost: 45, damageMult: 1.32, speedMult: 1.18, hairColor: 0x161418, auraColor: 0xef4444, hairStyleIndex: 0, moves: { b: 'Super Dodon Cannon', r: 'Blade Arm Rush' } }],
  },
  {
    id: 'KING_PICCOLO', name: 'K. PICCOLO', saga: 'CLASSIC', colorClass: 'bg-emerald-800', hex: 0x1f6b3a,
    baseScale: 1.18, baseHairColor: 0x2a7a3e, stats: { atk: 7, spd: 6, ki: 8 },
    canonMoves: { aura: 0xa855f7, cCore: 0xfacc15, b: 'Explosive Demon Wave', r: 'Demon Claw Rush', s: 'Explosive Wave Orb', u: 'Mouth Demon Cannon', uk: 'BEAM' },
    extraForms: [{ name: 'Eternal Youth', kiCost: 50, damageMult: 1.38, speedMult: 1.25, hairColor: 0x2a7a3e, auraColor: 0xf59e0b, hairStyleIndex: 0, modelScale: 1.08 }],
  },
  {
    id: 'CHI_CHI', name: 'CHI-CHI', saga: 'CLASSIC', colorClass: 'bg-blue-700', hex: 0x2248a8,
    baseScale: 0.86, baseHairColor: 0x18141a, stats: { atk: 5, spd: 7, ki: 5 },
    canonMoves: { aura: 0xf43f5e, cCore: 0xfecdd3, b: 'Bansho Gale', r: 'Martial Arts Combo', s: 'Helmet Boomerang', u: 'Dragon Flame Fan', uk: 'BEAM' },
  },
  {
    id: 'OX_KING', name: 'OX-KING', saga: 'CLASSIC', colorClass: 'bg-amber-800', hex: 0x8a5228,
    baseScale: 1.38, baseHairColor: 0x261a14, stats: { atk: 7, spd: 4, ki: 5 },
    canonMoves: { aura: 0xf59e0b, cCore: 0xfde68a, b: 'Axe Shockwave', r: 'Mountain Crusher', s: 'Earthquake Slam', u: 'Ox-King Cleave', uk: 'DRAGON_FIST' },
  },
  {
    id: 'ANDROID_8', name: 'EIGHTER', saga: 'CLASSIC', colorClass: 'bg-slate-700', hex: 0x454a54,
    baseScale: 1.28, baseHairColor: 0x1c1c20, stats: { atk: 7, spd: 4, ki: 5 },
    canonMoves: { aura: 0x94a3b8, cCore: 0xffffff, b: 'Eighter Shockwave', r: 'Superhuman Slam', s: 'Merciful Impact', u: 'Full-Power Eighter Smash', uk: 'DRAGON_FIST' },
  },
  {
    id: 'YAMCHA', name: 'YAMCHA', saga: 'CLASSIC', colorClass: 'bg-orange-500', hex: 0xe66820,
    baseScale: 1.0, baseHairColor: 0x161418, stats: { atk: 6, spd: 8, ki: 7 },
    canonMoves: { aura: 0xf59e0b, cCore: 0xffffff, b: 'Kamehameha', r: 'Wolf Fang Fist', s: 'Spirit Ball', u: 'Neo Wolf Fang Fist', uk: 'RUSH' },
  },
  {
    id: 'TIEN', name: 'TIEN', saga: 'CLASSIC', colorClass: 'bg-emerald-600', hex: 0x28844c,
    baseScale: 1.04, baseHairColor: 0x1a1a1f, stats: { atk: 7, spd: 7, ki: 8 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Tri-Beam', r: 'Volleyball Fist', s: 'Solar Flare Burst', u: 'Neo Tri-Beam', uk: 'BEAM' },
  },
  {
    id: 'CHIAOTZU', name: 'CHIAOTZU', saga: 'CLASSIC', colorClass: 'bg-sky-200', hex: 0xd8ecf4,
    baseScale: 0.68, baseHairColor: 0x18181c, stats: { atk: 4, spd: 7, ki: 7 },
    canonMoves: { aura: 0xfef08a, cCore: 0xffffff, b: 'Dodon Ray', r: 'Psychic Bind Rush', s: 'Telekinesis Blast', u: 'Farewell Burst', uk: 'SPHERE' },
  },
  {
    id: 'YAJIROBE', name: 'YAJIROBE', saga: 'CLASSIC', colorClass: 'bg-amber-700', hex: 0xa05a28,
    baseScale: 0.94, baseHairColor: 0x181418, stats: { atk: 6, spd: 5, ki: 4 },
    canonMoves: { aura: 0xfbbf24, cCore: 0xffffff, b: 'Katana Shockwave', r: 'Samurai Cleave', s: 'Giant Boulder Toss', u: 'Tail-Slicer Strike', bk: 'RUSH', uk: 'DRAGON_FIST' },
  },
  {
    id: 'BULMA', name: 'BULMA', saga: 'CLASSIC', colorClass: 'bg-rose-500', hex: 0xe64568,
    baseScale: 0.86, baseHairColor: 0x45b6c4, stats: { atk: 4, spd: 6, ki: 6 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xfef08a, b: 'Capsule Laser', r: 'Wrench Combo', s: 'Capsule Grenade', u: 'Gravity Cannon', uk: 'BEAM' },
  },

  // ===================== DRAGON BALL Z (39) =====================
  {
    id: 'GOKU', name: 'GOKU', saga: 'DBZ', colorClass: 'bg-orange-500', hex: 0xff4500,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 9, spd: 9, ki: 10 },
    canonMoves: { aura: 0x00e5ff, cCore: 0xffffff, b: 'Kamehameha', r: 'Meteor Smash', s: 'Spirit Bomb', u: 'Kaioken Assault', uk: 'RUSH' },
  },
  {
    id: 'VEGETA', name: 'VEGETA', saga: 'DBZ', colorClass: 'bg-blue-600', hex: 0x2244aa,
    baseScale: 0.98, baseHairColor: 0x111111, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0xa855f7, cCore: 0xffffff, b: 'Galick Gun', r: 'Saiyan Blitz', s: 'Big Bang Attack', u: 'Final Flash', uk: 'BEAM' },
  },
  {
    id: 'GOHAN', name: 'GOHAN', saga: 'DBZ', colorClass: 'bg-purple-600', hex: 0x4b0082,
    baseScale: 0.96, baseHairColor: 0x111111, stats: { atk: 9, spd: 8, ki: 10 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Masenko', r: 'Beast Rush', s: 'Explosive Wave', u: 'Father-Son Kamehameha', uk: 'BEAM' },
  },
  {
    id: 'PICCOLO', name: 'PICCOLO', saga: 'DBZ', colorClass: 'bg-green-600', hex: 0x76ba1b,
    baseScale: 1.12, baseHairColor: 0x76ba1b, stats: { atk: 8, spd: 7, ki: 9 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Special Beam Cannon', r: 'Demon Rush', s: 'Hellzone Grenade', u: 'Light Grenade', uk: 'SPHERE' },
  },
  {
    id: 'KRILLIN', name: 'KRILLIN', saga: 'DBZ', colorClass: 'bg-orange-400', hex: 0xff7020,
    baseScale: 0.75, baseHairColor: 0x111111, stats: { atk: 6, spd: 8, ki: 7 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Kamehameha', r: 'Solar Flare Rush', s: 'Destructo Disc', u: 'Scatter Kamehameha', uk: 'BEAM' },
  },
  {
    id: 'TRUNKS', name: 'TRUNKS', saga: 'DBZ', colorClass: 'bg-indigo-600', hex: 0x4048a8,
    baseScale: 0.98, baseHairColor: 0xcbc3e3, stats: { atk: 8, spd: 9, ki: 8 },
    canonMoves: { aura: 0xffe033, cCore: 0xffffff, b: 'Burning Attack', r: 'Shining Sword', s: 'Finish Buster', u: 'Heat Dome Attack', uk: 'BEAM' },
  },
  {
    id: 'GOTEN', name: 'GOTEN', saga: 'DBZ', colorClass: 'bg-orange-600', hex: 0xea580c,
    baseScale: 0.75, baseHairColor: 0x111111, stats: { atk: 6, spd: 8, ki: 7 },
    canonMoves: { aura: 0xffd700, cCore: 0xffffff, b: 'Kamekameha', r: 'Charge Rush', s: 'Super Energy Orb', u: 'Super Kamekameha', uk: 'BEAM' },
  },
  {
    id: 'KID_TRUNKS', name: 'KID TRUNKS', saga: 'DBZ', colorClass: 'bg-teal-600', hex: 0x0d9488,
    baseScale: 0.75, baseHairColor: 0xcbc3e3, stats: { atk: 6, spd: 8, ki: 7 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Double Buster', r: 'Rapid Blitz', s: 'Finish Buster', u: 'Victory Cannon', uk: 'BEAM' },
  },
  {
    id: 'GOTENKS', name: 'GOTENKS', saga: 'DBZ', colorClass: 'bg-yellow-300', hex: 0xffe055,
    baseScale: 0.85, baseHairColor: 0x4b0082, stats: { atk: 8, spd: 9, ki: 9 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Super Ghost Kamehameha', r: 'Die Die Missile', s: 'Galactic Donut', u: 'Ultra Volleyball', uk: 'SPHERE' },
  },
  {
    id: 'VEGITO', name: 'VEGITO', saga: 'DBZ', colorClass: 'bg-blue-800', hex: 0x1848aa,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0xffe033, cCore: 0xffffff, b: 'Final Kamehameha', r: 'Savage Strike', s: 'Banshee Blast', u: 'Spirit Sword', uk: 'DRAGON_FIST' },
  },
  {
    id: 'GOGETA', name: 'GOGETA', saga: 'DBZ', colorClass: 'bg-yellow-400', hex: 0xfacc15,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0x00d9ff, cCore: 0xffffff, b: 'Big Bang Kamehameha', r: 'Stardust Fall', s: 'Soul Punisher', u: 'Meteor Explosion', uk: 'SPHERE' },
  },
  {
    id: 'VIDEL', name: 'VIDEL', saga: 'DBZ', colorClass: 'bg-zinc-200', hex: 0xe2e4ec,
    baseScale: 0.85, baseHairColor: 0x1a181e, stats: { atk: 5, spd: 7, ki: 5 },
    canonMoves: { aura: 0xf472b6, cCore: 0xffffff, b: 'Hawk Arrow', r: 'Videl Rush', s: 'Satan Miracle Kick', u: 'Justice Combination', bk: 'RUSH', uk: 'RUSH' },
  },
  {
    id: 'MR_SATAN', name: 'MR. SATAN', saga: 'DBZ', colorClass: 'bg-amber-900', hex: 0x7c3430,
    baseScale: 1.06, baseHairColor: 0x181416, stats: { atk: 4, spd: 5, ki: 4 },
    canonMoves: { aura: 0xfbbf24, cCore: 0xfef08a, b: 'Present Bomb', r: 'Dynamite Kick', s: 'Megaton Impact', u: 'Rolling Hercule Punch', bk: 'SPHERE', uk: 'DRAGON_FIST' },
  },
  {
    id: 'UUB', name: 'UUB', saga: 'DBZ', colorClass: 'bg-orange-500', hex: 0xe89030,
    baseScale: 0.9, baseHairColor: 0x181418, stats: { atk: 8, spd: 8, ki: 8 },
    canonMoves: { aura: 0xf472b6, cCore: 0xffffff, b: 'Ki Cannon', r: 'Fierce Flurry', s: 'Chocolate Beam Orb', u: 'Lightning Arrow', uk: 'BEAM' },
    extraForms: [{ name: 'Majuub', kiCost: 60, damageMult: 1.42, speedMult: 1.24, hairColor: 0x181418, auraColor: 0xffd700, hairStyleIndex: 0, moves: { b: 'Super Kamehameha', u: 'Lightning Arrow Max' } }],
  },
  {
    id: 'PAN', name: 'PAN', saga: 'DBZ', colorClass: 'bg-red-500', hex: 0xdf3848,
    baseScale: 0.72, baseHairColor: 0x181418, stats: { atk: 6, spd: 9, ki: 7 },
    canonMoves: { aura: 0xf43f5e, cCore: 0xffffff, b: 'Maiden Blast', r: 'Giru Rush', s: 'Justice Sphere', u: 'Kamehameha', uk: 'BEAM' },
  },
  {
    id: 'RADITZ', name: 'RADITZ', saga: 'DBZ', colorClass: 'bg-gray-800', hex: 0x3b3d4a,
    baseScale: 1.08, baseHairColor: 0x111111, stats: { atk: 7, spd: 7, ki: 7 },
    canonMoves: { aura: 0xc084fc, cCore: 0xfef08a, b: 'Double Sunday', r: 'Saturday Crush', s: 'Shining Friday', u: 'Vacation Delete', uk: 'BEAM' },
  },
  {
    id: 'NAPPA', name: 'NAPPA', saga: 'DBZ', colorClass: 'bg-yellow-800', hex: 0x854d0e,
    baseScale: 1.28, baseHairColor: 0xffffff, stats: { atk: 8, spd: 5, ki: 7 },
    canonMoves: { aura: 0xfacc15, cCore: 0xf97316, b: 'DX Bomber', r: 'Giant Storm', s: 'Break Cannon', u: 'Blazing Storm', uk: 'BEAM' },
  },
  {
    id: 'GREAT_APE', name: 'GREAT APE', saga: 'DBZ', colorClass: 'bg-stone-700', hex: 0x5c3c28,
    baseScale: 1.56, baseHairColor: 0x4a2f1e, stats: { atk: 10, spd: 4, ki: 8 },
    canonMoves: { aura: 0xf97316, cCore: 0xfef08a, b: 'Chou Makouhou', r: 'Primal Rampage', s: 'Gigantic Boulder', u: 'Mouth Blast Storm', uk: 'BEAM' },
  },
  {
    id: 'BARDOCK', name: 'BARDOCK', saga: 'DBZ', colorClass: 'bg-green-800', hex: 0x1f6b3a,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 8, spd: 8, ki: 8 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Final Spirit Cannon', r: 'Tyrant Lancer', s: 'Rebellion Trigger', u: 'Riot Javelin', uk: 'SPHERE' },
  },
  {
    id: 'KING_VEGETA', name: 'K. VEGETA', saga: 'DBZ', colorClass: 'bg-red-800', hex: 0x881d2c,
    baseScale: 1.06, baseHairColor: 0x16141a, stats: { atk: 8, spd: 7, ki: 8 },
    canonMoves: { aura: 0xef4444, cCore: 0xfef08a, b: 'Execution Beam', r: 'Royal Pride Rush', s: 'Orga Blaster', u: 'Pride Galick Gun', uk: 'BEAM' },
  },
  {
    id: 'KING_KAI', name: 'KING KAI', saga: 'DBZ', colorClass: 'bg-sky-600', hex: 0x3892c4,
    baseScale: 0.96, baseHairColor: 0x222026, stats: { atk: 6, spd: 6, ki: 9 },
    canonMoves: { aura: 0xef4444, cCore: 0xffffff, b: 'Telepathy Wave', r: 'Kaio-ken Blitz', s: 'Spirit Orb', u: 'North Galaxy Shockwave', uk: 'SPHERE' },
  },
  {
    id: 'ZARBON', name: 'ZARBON', saga: 'DBZ', colorClass: 'bg-emerald-700', hex: 0x228060,
    baseScale: 1.08, baseHairColor: 0x208858, stats: { atk: 7, spd: 7, ki: 7 },
    canonMoves: { aura: 0x22c55e, cCore: 0xf5d0fe, b: 'Elegant Blaster', r: 'Monster Rush', s: 'Starlight Orb', u: 'Beauty Strike', uk: 'BEAM' },
    extraForms: [{ name: 'Monster Form', kiCost: 50, damageMult: 1.38, speedMult: 1.05, hairColor: 0x1e6048, auraColor: 0x16a34a, hairStyleIndex: 0, modelScale: 1.24 }],
  },
  {
    id: 'DODORIA', name: 'DODORIA', saga: 'DBZ', colorClass: 'bg-pink-600', hex: 0xd94890,
    baseScale: 1.24, baseHairColor: 0xd94890, stats: { atk: 7, spd: 5, ki: 6 },
    canonMoves: { aura: 0xec4899, cCore: 0xfef08a, b: 'Maximum Buster', r: 'Dodoria Headbutt', s: 'Buster Sphere', u: 'Brute Force Surge', uk: 'BEAM' },
  },
  {
    id: 'GINYU', name: 'GINYU', saga: 'DBZ', colorClass: 'bg-purple-700', hex: 0x7e22ce,
    baseScale: 1.1, baseHairColor: 0x7e22ce, stats: { atk: 8, spd: 7, ki: 8 },
    canonMoves: { aura: 0xc084fc, cCore: 0xfbcfe8, b: 'Milky Cannon', r: 'Ginyu Strike', s: 'Milky Energy Orb', u: 'Force Power Surge', uk: 'BEAM' },
  },
  {
    id: 'RECOOME', name: 'RECOOME', saga: 'DBZ', colorClass: 'bg-orange-600', hex: 0xd95018,
    baseScale: 1.26, baseHairColor: 0xd95018, stats: { atk: 8, spd: 5, ki: 7 },
    canonMoves: { aura: 0xfacc15, cCore: 0xfca5a5, b: 'Eraser Gun', r: 'Recoome Kick', s: 'Ultra Fighting Bomber', u: 'Boom Cannon', uk: 'BEAM' },
  },
  {
    id: 'BURTER', name: 'BURTER', saga: 'DBZ', colorClass: 'bg-blue-500', hex: 0x2563eb,
    baseScale: 1.24, baseHairColor: 0x2563eb, stats: { atk: 7, spd: 10, ki: 7 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Blue Hurricane', r: 'Mach Kick Rush', s: 'Mach Sphere', u: 'Purple Comet', uk: 'RUSH' },
  },
  {
    id: 'JEICE', name: 'JEICE', saga: 'DBZ', colorClass: 'bg-red-600', hex: 0xdc2626,
    baseScale: 0.88, baseHairColor: 0xf2f4f8, stats: { atk: 7, spd: 8, ki: 8 },
    canonMoves: { aura: 0xef4444, cCore: 0xfdba74, b: 'Crusher Beam', r: 'Red Magma Rush', s: 'Crusher Ball', u: 'Purple Comet', uk: 'SPHERE' },
  },
  {
    id: 'GULDO', name: 'GULDO', saga: 'DBZ', colorClass: 'bg-lime-700', hex: 0x5c8030,
    baseScale: 0.72, baseHairColor: 0x5c8030, stats: { atk: 4, spd: 5, ki: 8 },
    canonMoves: { aura: 0xa3e635, cCore: 0xffffff, b: 'Psycho Throw', r: 'Guldo Special', s: 'Paralysis Orb', u: 'Time Freeze Crush', uk: 'SPHERE' },
  },
  {
    id: 'FRIEZA', name: 'FRIEZA', saga: 'DBZ', colorClass: 'bg-purple-400', hex: 0xe8e0f5,
    baseScale: 0.85, baseHairColor: 0xffffff, stats: { atk: 9, spd: 9, ki: 10 },
    canonMoves: { aura: 0xd946ef, cCore: 0xffffff, b: 'Death Beam', r: 'Nova Strike', s: 'Death Ball', u: 'Supernova', uk: 'SPHERE' },
  },
  {
    id: 'KING_COLD', name: 'KING COLD', saga: 'DBZ', colorClass: 'bg-purple-800', hex: 0x6b2f8a,
    baseScale: 1.38, baseHairColor: 0x452068, stats: { atk: 8, spd: 5, ki: 9 },
    canonMoves: { aura: 0xd946ef, cCore: 0xffffff, b: 'Cold Death Beam', r: 'Royal Tyrant Slam', s: 'Supernova Cold', u: 'Imperial Eraser', uk: 'BEAM' },
  },
  {
    id: 'ANDROID_16', name: 'C-16', saga: 'DBZ', colorClass: 'bg-green-800', hex: 0x166534,
    baseScale: 1.28, baseHairColor: 0xd2691e, stats: { atk: 9, spd: 6, ki: 8 },
    canonMoves: { aura: 0xf59e0b, cCore: 0x4ade80, b: "Hell's Flash", r: 'Rocket Punch', s: 'Self-Destruct Wave', u: "Max Hell's Flash", uk: 'BEAM' },
  },
  {
    id: 'ANDROID_17', name: 'C-17', saga: 'DBZ', colorClass: 'bg-gray-800', hex: 0x26262a,
    baseScale: 0.96, baseHairColor: 0x111111, stats: { atk: 8, spd: 9, ki: 9 },
    canonMoves: { aura: 0x38bdf8, cCore: 0x86efac, b: 'Photon Flash', r: 'Super Electric Strike', s: 'Barrier Bomb', u: 'Endgame Rush', uk: 'RUSH' },
  },
  {
    id: 'ANDROID_18', name: 'C-18', saga: 'DBZ', colorClass: 'bg-blue-400', hex: 0x4169e1,
    baseScale: 0.86, baseHairColor: 0xf0e68c, stats: { atk: 8, spd: 9, ki: 8 },
    canonMoves: { aura: 0x60a5fa, cCore: 0xfef08a, b: 'Power Blitz', r: 'Sadistic 18', s: 'Energy Field', u: 'Accel Dance', uk: 'RUSH' },
  },
  {
    id: 'ANDROID_19', name: 'C-19', saga: 'DBZ', colorClass: 'bg-amber-400', hex: 0xe6c838,
    baseScale: 1.04, baseHairColor: 0x1a1a1f, stats: { atk: 6, spd: 5, ki: 8 },
    canonMoves: { aura: 0xef4444, cCore: 0xfef08a, b: 'Eye Laser Beam', r: 'Energy Drain Grab', s: 'Bionic Photon', u: 'Android Overcharge', uk: 'BEAM' },
  },
  {
    id: 'DR_GERO', name: 'DR. GERO', saga: 'DBZ', colorClass: 'bg-orange-700', hex: 0xc2410c,
    baseScale: 1.0, baseHairColor: 0xf4f4f6, stats: { atk: 6, spd: 6, ki: 8 },
    canonMoves: { aura: 0xef4444, cCore: 0xffffff, b: 'Eye Laser Beam', r: 'Energy Drain Rush', s: 'Bionic Punisher', u: 'Android Surge', uk: 'BEAM' },
  },
  {
    id: 'CELL', name: 'CELL', saga: 'DBZ', colorClass: 'bg-green-700', hex: 0x15803d,
    baseScale: 1.12, baseHairColor: 0x15803d, stats: { atk: 9, spd: 8, ki: 10 },
    canonMoves: { aura: 0x84cc16, cCore: 0xffffff, b: 'Solar Kamehameha', r: 'Perfect Combination', s: 'Barrier Bomb', u: 'Super Kamehameha', uk: 'BEAM' },
  },
  {
    id: 'CELL_JR', name: 'CELL JR.', saga: 'DBZ', colorClass: 'bg-cyan-500', hex: 0x06b6d4,
    baseScale: 0.68, baseHairColor: 0x0284c7, stats: { atk: 7, spd: 10, ki: 7 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Mini Kamehameha', r: 'Swift Barrage', s: 'Energy Volley', u: 'Innocence Swarm', uk: 'BEAM' },
  },
  {
    id: 'FAT_BUU', name: 'FAT BUU', saga: 'DBZ', colorClass: 'bg-pink-300', hex: 0xf9a8d4,
    baseScale: 1.24, baseHairColor: 0xf472b6, stats: { atk: 8, spd: 6, ki: 9 },
    canonMoves: { aura: 0xff69b4, cCore: 0xffffff, b: 'Innocence Cannon', r: 'Candy Rush', s: 'Angry Explosion', u: 'Super Breath', uk: 'BEAM' },
  },
  {
    id: 'EVIL_BUU', name: 'EVIL BUU', saga: 'DBZ', colorClass: 'bg-zinc-500', hex: 0x8d8298,
    baseScale: 1.12, baseHairColor: 0x766c82, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0xc084fc, cCore: 0xf5d0fe, b: 'Guilty Flash', r: 'Evil Rush', s: 'Evil Explosion', u: 'Super Breath', uk: 'BEAM' },
  },
  {
    id: 'BUU', name: 'SUPER BUU', saga: 'DBZ', colorClass: 'bg-pink-500', hex: 0xff69b4,
    baseScale: 1.12, baseHairColor: 0xff69b4, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0xff69b4, cCore: 0xffffff, b: 'Super Ghost Beam', r: 'Illusion Rush', s: 'Human Extinction', u: 'Vice Shout', uk: 'BEAM' },
    extraForms: [
      { name: 'Buuccolo', kiCost: 40, damageMult: 1.32, speedMult: 1.24, hairColor: 0xf472b6, auraColor: 0xa855f7, hairStyleIndex: 0, modelScale: 1.04 },
      { name: 'Buutenks', kiCost: 70, damageMult: 1.54, speedMult: 1.34, hairColor: 0xf472b6, auraColor: 0xfacc15, hairStyleIndex: 0, modelScale: 1.08, moves: { b: 'Super Ghost Kamehameha', u: 'Galactic Donut' } },
      { name: 'Buuhan', kiCost: 100, damageMult: 1.76, speedMult: 1.4, hairColor: 0xf472b6, auraColor: 0xef4444, hairStyleIndex: 0, modelScale: 1.1, moves: { b: 'Super Kamehameha', s: 'Super Ghost Kamikaze' } },
      { name: 'Kid Buu', kiCost: 120, damageMult: 1.88, speedMult: 1.52, hairColor: 0xff69b4, auraColor: 0xff1493, hairStyleIndex: 0, modelScale: 0.85, moves: { s: 'Planet Burst', u: 'Vanishing Ball' } },
    ],
  },

  // ===================== DRAGON BALL SUPER (32) =====================
  {
    id: 'BEERUS', name: 'BEERUS', saga: 'SUPER', colorClass: 'bg-violet-500', hex: 0x9370db,
    baseScale: 1.1, baseHairColor: 0x9370db, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0xa855f7, cCore: 0xffd1ff, b: 'Hakai Beam', r: 'Destroyer Rush', s: 'Sphere of Destruction', u: 'Wrath of Destruction', uk: 'BEAM' },
  },
  {
    id: 'WHIS', name: 'WHIS', saga: 'SUPER', colorClass: 'bg-teal-300', hex: 0x7dd3fc,
    baseScale: 1.14, baseHairColor: 0xf4f4f8, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xe0f2fe, b: 'Angelic Symphony', r: 'Temporal Dance', s: 'Divine Reset Orb', u: 'Strike of Revelation', uk: 'RUSH' },
  },
  {
    id: 'CHAMPA', name: 'CHAMPA', saga: 'SUPER', colorClass: 'bg-purple-600', hex: 0x9b50b8,
    baseScale: 1.24, baseHairColor: 0x9b50b8, stats: { atk: 9, spd: 7, ki: 10 },
    canonMoves: { aura: 0xa855f7, cCore: 0xf5d0fe, b: 'Destruction Roar', r: 'Champa Charge', s: 'Sphere of Destruction', u: 'Universe 6 Hakai', uk: 'SPHERE' },
  },
  {
    id: 'VADOS', name: 'VADOS', saga: 'SUPER', colorClass: 'bg-emerald-300', hex: 0x6ee7b7,
    baseScale: 1.1, baseHairColor: 0xf0f4f8, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0x6ee7b7, cCore: 0xffffff, b: 'Angelic Barrier Beam', r: 'Staff Strike Dance', s: 'Destruction Sphere', u: 'Celestial Requiem', uk: 'BEAM' },
  },
  {
    id: 'GRAND_PRIEST', name: 'G. PRIEST', saga: 'SUPER', colorClass: 'bg-sky-400', hex: 0x38bdf8,
    baseScale: 0.92, baseHairColor: 0xf4f8ff, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0xbae6fd, cCore: 0xffffff, b: 'Divine Authority', r: 'Sovereign Blink', s: 'Reality Nullification', u: 'Omni Decree', uk: 'SPHERE' },
  },
  {
    id: 'JIREN', name: 'JIREN', saga: 'SUPER', colorClass: 'bg-red-600', hex: 0xdc2626,
    baseScale: 1.28, baseHairColor: 0xe6e6fa, stats: { atk: 10, spd: 9, ki: 10 },
    canonMoves: { aura: 0xef4444, cCore: 0xffffff, b: 'Power Impact', r: 'Overheat Magnetron', s: 'Colossal Slash', u: 'Heatwave Storm', uk: 'BEAM' },
  },
  {
    id: 'TOPPO', name: 'TOPPO', saga: 'SUPER', colorClass: 'bg-red-700', hex: 0xb91c1c,
    baseScale: 1.32, baseHairColor: 0xf4f4f6, stats: { atk: 9, spd: 7, ki: 9 },
    canonMoves: { aura: 0xa855f7, cCore: 0xffffff, b: 'Justice Flash', r: 'Justice Tornado', s: 'Justice Sphere', u: 'Hakai Surge', uk: 'DRAGON_FIST' },
  },
  {
    id: 'DYSPO', name: 'DYSPO', saga: 'SUPER', colorClass: 'bg-purple-500', hex: 0xa855f7,
    baseScale: 0.9, baseHairColor: 0x9333ea, stats: { atk: 7, spd: 10, ki: 8 },
    canonMoves: { aura: 0xa855f7, cCore: 0xffffff, b: 'Justice Crusher', r: 'Light Speed Rush', s: 'Circle Flash Orb', u: 'Circle Flash', uk: 'DRAGON_FIST' },
  },
  {
    id: 'HIT', name: 'HIT', saga: 'SUPER', colorClass: 'bg-purple-800', hex: 0x5b21b6,
    baseScale: 1.08, baseHairColor: 0x6b21a8, stats: { atk: 9, spd: 10, ki: 9 },
    canonMoves: { aura: 0x8b5cf6, cCore: 0xede9fe, b: 'Time-Skip Flash', r: 'Vital Point Rush', s: 'Cage of Time', u: 'Time-Skip Molotov', uk: 'RUSH' },
  },
  {
    id: 'CABBA', name: 'CABBA', saga: 'SUPER', colorClass: 'bg-blue-500', hex: 0x4682b4,
    baseScale: 0.82, baseHairColor: 0x111111, stats: { atk: 7, spd: 8, ki: 7 },
    canonMoves: { aura: 0xa855f7, cCore: 0xffffff, b: 'Galick Cannon', r: 'Saiyan Drive', s: 'Impulse Orb', u: 'Super Galick Gun', uk: 'BEAM' },
  },
  {
    id: 'CAULIFLA', name: 'CAULIFLA', saga: 'SUPER', colorClass: 'bg-pink-600', hex: 0xdb2777,
    baseScale: 0.86, baseHairColor: 0x16141a, stats: { atk: 8, spd: 9, ki: 8 },
    canonMoves: { aura: 0xf43f5e, cCore: 0xfde047, b: 'Crush Cannon', r: 'Burst of Energy', s: 'Ray Blast', u: 'Saiyan Rampage', uk: 'BEAM' },
  },
  {
    id: 'KALE', name: 'KALE', saga: 'SUPER', colorClass: 'bg-green-700', hex: 0x15803d,
    baseScale: 0.86, baseHairColor: 0x16141a, stats: { atk: 9, spd: 8, ki: 9 },
    canonMoves: { aura: 0x22c55e, cCore: 0xd9f99d, b: 'Gigantic Impact', r: 'Rampage Rush', s: 'Blaster Meteor', u: 'Berserk Fury', uk: 'SPHERE' },
    extraForms: [
      { name: 'SSJ', kiCost: 35, damageMult: 1.3, speedMult: 1.24, hairColor: 0xfacc15, auraColor: 0xffe033, hairStyleIndex: 1 },
      { name: 'LSSJ Berserk', kiCost: 75, damageMult: 1.72, speedMult: 1.22, hairColor: 0x64d632, auraColor: 0x4ade80, hairStyleIndex: 1, modelScale: 1.34, eyeColor: 0xffffff },
      { name: 'LSSJ Controlled', kiCost: 110, damageMult: 1.88, speedMult: 1.44, hairColor: 0x4cd45c, auraColor: 0x84cc16, hairStyleIndex: 1, modelScale: 1.06, eyeColor: 0x22c55e },
    ],
  },
  {
    id: 'KEFLA', name: 'KEFLA', saga: 'SUPER', colorClass: 'bg-green-500', hex: 0x22c55e,
    baseScale: 0.88, baseHairColor: 0x16141a, stats: { atk: 9, spd: 10, ki: 10 },
    canonMoves: { aura: 0x4ade80, cCore: 0xfda4af, b: 'Gigantic Burst', r: 'Cannonball Rush', s: 'Fist of Fury', u: 'Gigantic Ray', uk: 'BEAM' },
  },
  {
    id: 'FROST', name: 'FROST', saga: 'SUPER', colorClass: 'bg-sky-500', hex: 0x5ca4d8,
    baseScale: 0.88, baseHairColor: 0x284e88, stats: { atk: 8, spd: 9, ki: 8 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xe0f2fe, b: 'Frost Death Beam', r: 'Poison Needle Rush', s: 'Chaos Ball', u: 'Emperor Poison Blast', uk: 'SPHERE' },
    extraForms: [
      { name: 'Assault Form', kiCost: 30, damageMult: 1.18, speedMult: 1.08, hairColor: 0x284e88, auraColor: 0x38bdf8, hairStyleIndex: 0, modelScale: 1.24, moves: { b: 'Frost Death Beam', r: 'Assault Ram' } },
      { name: 'Final Form', kiCost: 55, damageMult: 1.34, speedMult: 1.24, hairColor: 0x284e88, auraColor: 0x60a5fa, hairStyleIndex: 0, modelScale: 1.04, moves: { b: 'Frost Death Beam', r: 'Poison Needle Rush' } },
      { name: 'Full Power', kiCost: 85, damageMult: 1.54, speedMult: 1.26, hairColor: 0x1f3a70, auraColor: 0x0ea5e9, hairStyleIndex: 0, modelScale: 1.18, moves: { b: 'Frost Death Beam', s: 'Chaos Ball Max' } },
    ],
  },
  {
    id: 'BOTAMO', name: 'BOTAMO', saga: 'SUPER', colorClass: 'bg-yellow-500', hex: 0xeab308,
    baseScale: 1.32, baseHairColor: 0xeab308, stats: { atk: 6, spd: 4, ki: 6 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Botamo Beam', r: 'Botamo Rush', s: 'Heavy Body Slam', u: 'Nullification Crash', uk: 'DRAGON_FIST' },
  },
  {
    id: 'MAGETTA', name: 'MAGETTA', saga: 'SUPER', colorClass: 'bg-zinc-500', hex: 0x71717a,
    baseScale: 1.42, baseHairColor: 0xa1a1aa, stats: { atk: 9, spd: 4, ki: 8 },
    canonMoves: { aura: 0xf97316, cCore: 0xfef08a, b: 'Lava Spit', r: 'Rotating Steam Punch', s: 'Volcanic Heat Orb', u: 'Magma Meltdown', uk: 'BEAM' },
  },
  {
    id: 'SAONEL', name: 'SAONEL', saga: 'SUPER', colorClass: 'bg-teal-700', hex: 0x226862,
    baseScale: 1.12, baseHairColor: 0x226862, stats: { atk: 8, spd: 8, ki: 8 },
    canonMoves: { aura: 0x2dd4bf, cCore: 0xffffff, b: 'Spiral Hell Ray', r: 'Namekian Assault', s: 'Assimilated Energy', u: 'Joint Hyper Beam', uk: 'BEAM' },
  },
  {
    id: 'PILINA', name: 'PILINA', saga: 'SUPER', colorClass: 'bg-emerald-600', hex: 0x2e8854,
    baseScale: 1.18, baseHairColor: 0x2e8854, stats: { atk: 8, spd: 7, ki: 9 },
    canonMoves: { aura: 0x4ade80, cCore: 0xffffff, b: 'Namekian Mouth Wave', r: 'Regen Strike', s: 'Giant Energy Sphere', u: 'U6 Hyper Cannon', uk: 'BEAM' },
  },
  {
    id: 'RIBRIANNE', name: 'RIBRIANNE', saga: 'SUPER', colorClass: 'bg-pink-500', hex: 0xec4899,
    baseScale: 1.18, baseHairColor: 0xe11d74, stats: { atk: 8, spd: 6, ki: 9 },
    canonMoves: { aura: 0xf472b6, cCore: 0xfecdd3, b: 'Pretty Cannon', r: 'Big Love Straight', s: 'Light of Love', u: 'Max Love Arrow', uk: 'BEAM' },
  },
  {
    id: 'KAKUNSA', name: 'KAKUNSA', saga: 'SUPER', colorClass: 'bg-emerald-700', hex: 0x1e6b54,
    baseScale: 0.88, baseHairColor: 0x1d4ed8, stats: { atk: 7, spd: 9, ki: 7 },
    canonMoves: { aura: 0x2dd4bf, cCore: 0xfef08a, b: 'Wild Stream', r: 'Berserk Claw Slash', s: 'Feral Impact', u: 'Predator Maiden Dive', uk: 'RUSH' },
  },
  {
    id: 'ROASIE', name: 'ROASIE', saga: 'SUPER', colorClass: 'bg-amber-400', hex: 0xf0c028,
    baseScale: 0.84, baseHairColor: 0x6d28d9, stats: { atk: 7, spd: 8, ki: 8 },
    canonMoves: { aura: 0xfacc15, cCore: 0xffffff, b: 'Victory Cannon', r: 'Yacora Punch Flurry', s: 'Love Barrage', u: 'Yacora Hurricane', uk: 'BEAM' },
  },
  {
    id: 'BERGAMO', name: 'BERGAMO', saga: 'SUPER', colorClass: 'bg-blue-700', hex: 0x3b609c,
    baseScale: 1.18, baseHairColor: 0x4570b0, stats: { atk: 9, spd: 7, ki: 8 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Wolfgang Penetrator', r: 'Giant Wolf Crush', s: 'Absorption Surge', u: 'Triangle Danger Beam', uk: 'BEAM' },
    extraForms: [{ name: 'Giant Form', kiCost: 55, damageMult: 1.48, speedMult: 1.0, hairColor: 0x4570b0, auraColor: 0x60a5fa, hairStyleIndex: 0, modelScale: 1.38 }],
  },
  {
    id: 'LAVENDER', name: 'LAVENDER', saga: 'SUPER', colorClass: 'bg-yellow-600', hex: 0xc29228,
    baseScale: 0.96, baseHairColor: 0xd4a430, stats: { atk: 7, spd: 9, ki: 8 },
    canonMoves: { aura: 0xa855f7, cCore: 0xd8b4fe, b: 'Poison Blow', r: 'Feral Poison Slash', s: 'Toxic Mist Orb', u: 'Triangle Danger Breath', uk: 'BEAM' },
  },
  {
    id: 'BASIL', name: 'BASIL', saga: 'SUPER', colorClass: 'bg-red-600', hex: 0xb83028,
    baseScale: 0.94, baseHairColor: 0xc83a2e, stats: { atk: 7, spd: 10, ki: 7 },
    canonMoves: { aura: 0xef4444, cCore: 0xfdba74, b: 'Shining Blaster', r: 'Wolf Gang Crush', s: 'Danger Cyclone', u: 'Trio Danger Kick', uk: 'RUSH' },
  },
  {
    id: 'GOKU_BLACK', name: 'BLACK', saga: 'SUPER', colorClass: 'bg-gray-900', hex: 0x282830,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 9, spd: 9, ki: 10 },
    canonMoves: { aura: 0xec4899, cCore: 0xffffff, b: 'Black Kamehameha', r: 'God Split Cut', s: 'Black Power Ball', u: 'Divine Lasso', uk: 'RUSH' },
  },
  {
    id: 'ZAMASU', name: 'ZAMASU', saga: 'SUPER', colorClass: 'bg-green-800', hex: 0x3b8a5a,
    baseScale: 1.0, baseHairColor: 0xf2f4f8, stats: { atk: 8, spd: 8, ki: 9 },
    canonMoves: { aura: 0x4ade80, cCore: 0xffffff, b: 'Heavenly Arrow', r: 'God Split Cut', s: 'Holy Wrath', u: 'Blades of Judgment', uk: 'SPHERE' },
  },
  {
    id: 'FUSED_ZAMASU', name: 'F. ZAMASU', saga: 'SUPER', colorClass: 'bg-green-400', hex: 0x62cc82,
    baseScale: 1.06, baseHairColor: 0xf4f8ff, stats: { atk: 10, spd: 9, ki: 10 },
    canonMoves: { aura: 0xfacc15, cCore: 0xe9d5ff, b: 'Lightning of Absolution', r: 'Eternal Justice', s: 'Blades of Judgment', u: 'Wrath of God', uk: 'BEAM' },
  },
  {
    id: 'MORO', name: 'MORO', saga: 'SUPER', colorClass: 'bg-blue-900', hex: 0x2b507e,
    baseScale: 1.24, baseHairColor: 0x2b507e, stats: { atk: 9, spd: 8, ki: 10 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xbfdbfe, b: 'Planetary Rupture', r: 'Magic Drain Rush', s: 'Life Absorb', u: 'Shattering Tempest', uk: 'SPHERE' },
  },
  {
    id: 'GRANOLAH', name: 'GRANOLAH', saga: 'SUPER', colorClass: 'bg-emerald-600', hex: 0x2e8b57,
    baseScale: 0.98, baseHairColor: 0x2e8b57, stats: { atk: 9, spd: 10, ki: 9 },
    canonMoves: { aura: 0x22c55e, cCore: 0xfef08a, b: 'Snipe Shot', r: 'Vital Strike Rush', s: 'Avenge Orb', u: 'Deadly Precision', uk: 'BEAM' },
  },
  {
    id: 'GAS', name: 'GAS', saga: 'SUPER', colorClass: 'bg-sky-700', hex: 0x2a76a4,
    baseScale: 1.06, baseHairColor: 0x6c8ca4, stats: { atk: 10, spd: 9, ki: 10 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xf0f9ff, b: 'Ki Weapon Volley', r: 'Spatial Cleave', s: 'Heeter Impact Orb', u: 'Strongest Arsenal', uk: 'DRAGON_FIST' },
    extraForms: [{ name: 'Awakened', kiCost: 75, damageMult: 1.5, speedMult: 1.32, hairColor: 0xe2e8f0, auraColor: 0x7dd3fc, hairStyleIndex: 1, modelScale: 1.1 }],
  },
  {
    id: 'MERUS', name: 'MERUS', saga: 'SUPER', colorClass: 'bg-sky-300', hex: 0x7ec8e8,
    baseScale: 0.94, baseHairColor: 0x9bd2ea, stats: { atk: 9, spd: 10, ki: 9 },
    canonMoves: { aura: 0xe0f2fe, cCore: 0xffffff, b: 'Galactic Patrol Beam', r: 'UI Precision Strike', s: 'Angelic Pulse', u: 'Patrol Stun Baton', uk: 'RUSH' },
  },
  {
    id: 'BROLY', name: 'BROLY', saga: 'SUPER', colorClass: 'bg-green-500', hex: 0x228822,
    baseScale: 1.3, baseHairColor: 0x111111, stats: { atk: 10, spd: 8, ki: 10 },
    canonMoves: { aura: 0x22c55e, cCore: 0xd9f99d, b: 'Gigantic Roar', r: 'Omega Blaster Rush', s: 'Planet Crusher', u: 'Blaster Meteor', uk: 'SPHERE' },
  },

  // ===================== DRAGON BALL GT (10) =====================
  {
    id: 'GT_GOKU', name: 'GT GOKU', saga: 'GT', colorClass: 'bg-sky-500', hex: 0x3888d4,
    baseScale: 0.74, baseHairColor: 0x111111, stats: { atk: 8, spd: 9, ki: 9 },
    canonMoves: { aura: 0x00e5ff, cCore: 0xffffff, b: 'Kamehameha', r: 'Power Pole Rush', s: 'Universal Spirit Bomb', u: 'Super Dragon Fist', uk: 'DRAGON_FIST' },
    extraForms: [
      { name: 'SSJ', kiCost: 40, damageMult: 1.3, speedMult: 1.24, hairColor: 0xffd700, auraColor: 0xffe033, hairStyleIndex: 1 },
      { name: 'SSJ4', kiCost: 85, damageMult: 1.72, speedMult: 1.38, hairColor: 0x16141a, auraColor: 0xef4444, hairStyleIndex: 2, modelScale: 1.34, eyeColor: 0xfacc15, moves: { b: '10x Kamehameha', u: 'Dragon Fist' } },
    ],
  },
  {
    id: 'GT_VEGETA', name: 'GT VEGETA', saga: 'GT', colorClass: 'bg-amber-800', hex: 0x7a3428,
    baseScale: 0.96, baseHairColor: 0x261e1a, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xffffff, b: 'Final Shine Attack', r: 'Galick Rush', s: 'Big Bang Attack', u: 'Maximum Final Flash', uk: 'BEAM' },
    extraForms: [
      { name: 'SSJ', kiCost: 35, damageMult: 1.32, speedMult: 1.24, hairColor: 0xffd700, auraColor: 0xffe033, hairStyleIndex: 1, moves: { b: 'Galick Gun', u: 'Final Flash' } },
      { name: 'SSJ2', kiCost: 65, damageMult: 1.54, speedMult: 1.34, hairColor: 0xffdf30, auraColor: 0xffe033, hairStyleIndex: 1, moves: { b: 'Final Shine Attack', u: 'Super Final Flash' } },
      { name: 'SSJ4', kiCost: 95, damageMult: 1.82, speedMult: 1.44, hairColor: 0x201818, auraColor: 0xef4444, hairStyleIndex: 2, modelScale: 1.06, eyeColor: 0xfacc15, moves: { b: 'Final Shine Attack', s: 'Maximum Final Flash', u: 'Dragon Impact' } },
    ],
  },
  {
    id: 'SSJ4_GOGETA', name: 'SSJ4 GOGETA', saga: 'GT', colorClass: 'bg-red-600', hex: 0xc22020,
    baseScale: 1.04, baseHairColor: 0xc22020, stats: { atk: 10, spd: 10, ki: 10 },
    canonMoves: { aura: 0xef4444, cCore: 0x38bdf8, b: 'Big Bang Kamehameha', r: 'Ultra Big Bang Rush', s: 'Bluff Kamehameha', u: '100x Big Bang Kamehameha', uk: 'BEAM' },
  },
  {
    id: 'OMEGA_SHENRON', name: 'OMEGA', saga: 'GT', colorClass: 'bg-zinc-200', hex: 0xe2e4e8,
    baseScale: 1.28, baseHairColor: 0xe8eaef, stats: { atk: 10, spd: 8, ki: 10 },
    canonMoves: { aura: 0xef4444, cCore: 0xfef08a, b: 'Gigantic Blaze', r: 'Dragon Thunder', s: 'Whirlwind Spin', u: 'Minus Energy Power Ball', uk: 'SPHERE' },
    extraForms: [{ name: 'Full Omega', kiCost: 65, damageMult: 1.5, speedMult: 1.24, hairColor: 0xffffff, auraColor: 0xdc2626, hairStyleIndex: 0, modelScale: 1.12 }],
  },
  {
    id: 'NUOVA_SHENRON', name: 'NUOVA', saga: 'GT', colorClass: 'bg-amber-500', hex: 0xd99b26,
    baseScale: 1.18, baseHairColor: 0xfacc15, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0xf97316, cCore: 0xfef08a, b: 'Nova Death Ray', r: 'Solar Flare Strike', s: 'Nova Sphere', u: 'Burst Attack', uk: 'BEAM' },
  },
  {
    id: 'EIS_SHENRON', name: 'EIS', saga: 'GT', colorClass: 'bg-cyan-500', hex: 0x5ea8c8,
    baseScale: 1.18, baseHairColor: 0x9bd2e8, stats: { atk: 8, spd: 9, ki: 9 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xe0f2fe, b: 'Ice Ray', r: 'Frost Claw Rush', s: 'Absolute Zero', u: 'Ice Cannon', uk: 'BEAM' },
  },
  {
    id: 'BABY_VEGETA', name: 'BABY', saga: 'GT', colorClass: 'bg-zinc-300', hex: 0xd4d6de,
    baseScale: 1.0, baseHairColor: 0xf0f2f8, stats: { atk: 9, spd: 9, ki: 10 },
    canonMoves: { aura: 0xf97316, cCore: 0x111111, b: 'Super Galick Gun', r: 'Revenge Rush', s: 'Revenge Death Ball', u: 'Revenge Final Flash', uk: 'BEAM' },
    extraForms: [{ name: 'Super Baby 2', kiCost: 70, damageMult: 1.54, speedMult: 1.28, hairColor: 0xffffff, auraColor: 0xffe033, hairStyleIndex: 1, modelScale: 1.08, moves: { s: 'Revenge Death Ball Final' } }],
  },
  {
    id: 'SUPER_17', name: 'SUPER 17', saga: 'GT', colorClass: 'bg-amber-700', hex: 0xa86420,
    baseScale: 1.06, baseHairColor: 0x181418, stats: { atk: 9, spd: 9, ki: 10 },
    canonMoves: { aura: 0xef4444, cCore: 0x38bdf8, b: 'Flash Bomb', r: 'Hell’s Storm', s: 'Electro Eclipse Bomb', u: 'Shocking Death Ball', uk: 'SPHERE' },
  },
  {
    id: 'GENERAL_RILLDO', name: 'RILLDO', saga: 'GT', colorClass: 'bg-cyan-600', hex: 0x4ca8c4,
    baseScale: 1.24, baseHairColor: 0xfacc15, stats: { atk: 8, spd: 6, ki: 8 },
    canonMoves: { aura: 0xfacc15, cCore: 0x38bdf8, b: 'Metal Cannon', r: 'Drill Rocket Rush', s: 'Metal Beam Orb', u: 'Hyper Metal Cannon', uk: 'BEAM' },
    extraForms: [{ name: 'Hyper Meta', kiCost: 60, damageMult: 1.4, speedMult: 1.22, hairColor: 0xd4d4d8, auraColor: 0x38bdf8, hairStyleIndex: 0, modelScale: 1.08 }],
  },
  {
    id: 'LEDGIC', name: 'LEDGIC', saga: 'GT', colorClass: 'bg-teal-600', hex: 0x208a80,
    baseScale: 1.06, baseHairColor: 0x208a80, stats: { atk: 8, spd: 9, ki: 7 },
    canonMoves: { aura: 0xef4444, cCore: 0xfecaca, b: 'Energy Saber Wave', r: 'Ki Blade Flurry', s: 'Crimson Spear Orb', u: 'Twin Saber Rush', uk: 'RUSH' },
  },

  // ===================== MOVIES & SPECIALS (10) =====================
  {
    id: 'COOLER', name: 'COOLER', saga: 'MOVIES', colorClass: 'bg-purple-500', hex: 0x8b4cb8,
    baseScale: 1.18, baseHairColor: 0x5c3c7e, stats: { atk: 9, spd: 8, ki: 9 },
    canonMoves: { aura: 0xf97316, cCore: 0xe9d5ff, b: 'Death Beam', r: 'Sauzer Rush', s: 'Supernova Cooler', u: 'Chaotic Dead End', uk: 'SPHERE' },
    extraForms: [
      { name: 'Final Form', kiCost: 55, damageMult: 1.42, speedMult: 1.24, hairColor: 0x452068, auraColor: 0xc084fc, hairStyleIndex: 0, modelScale: 1.22, moves: { b: 'Super Death Beam', s: 'Supernova Max' } },
      { name: 'Metal Cooler', kiCost: 90, damageMult: 1.66, speedMult: 1.38, hairColor: 0x94a3b8, auraColor: 0x38bdf8, hairStyleIndex: 0, modelScale: 1.04, moves: { b: 'Lock-On Buster', r: 'Instant Rush', s: 'Supernova Core', u: 'Metal Surge' } },
    ],
  },
  {
    id: 'JANEMBA', name: 'JANEMBA', saga: 'MOVIES', colorClass: 'bg-rose-600', hex: 0xc83e54,
    baseScale: 1.16, baseHairColor: 0x80389c, stats: { atk: 10, spd: 9, ki: 10 },
    canonMoves: { aura: 0xec4899, cCore: 0xfef08a, b: 'Lightning Shower Rain', r: 'Bunkai Teleport', s: 'Dimension Hole Orb', u: 'Dimension Sword Slash', uk: 'DRAGON_FIST' },
  },
  {
    id: 'TURLES', name: 'TURLES', saga: 'MOVIES', colorClass: 'bg-slate-600', hex: 0x3c4054,
    baseScale: 1.0, baseHairColor: 0x111111, stats: { atk: 8, spd: 8, ki: 8 },
    canonMoves: { aura: 0xc084fc, cCore: 0xfef08a, b: 'Kill Driver', r: 'Sudden Storm', s: 'Meteor Burst', u: 'Calamity Blaster', uk: 'BEAM' },
    extraForms: [{ name: 'Fruit of Might', kiCost: 50, damageMult: 1.38, speedMult: 1.24, hairColor: 0x111111, auraColor: 0x9333ea, hairStyleIndex: 0 }],
  },
  {
    id: 'LORD_SLUG', name: 'LORD SLUG', saga: 'MOVIES', colorClass: 'bg-lime-700', hex: 0x3d8030,
    baseScale: 1.18, baseHairColor: 0x3d8030, stats: { atk: 8, spd: 7, ki: 8 },
    canonMoves: { aura: 0xa3e635, cCore: 0xfef08a, b: 'Darkness Eye Beam', r: 'Darkness Rush', s: 'Darkness Twin Star', u: 'Super Explosive Wave', uk: 'SPHERE' },
    extraForms: [{ name: 'Giant Form', kiCost: 65, damageMult: 1.48, speedMult: 1.0, hairColor: 0x3d8030, auraColor: 0x84cc16, hairStyleIndex: 0, modelScale: 1.42 }],
  },
  {
    id: 'GARLIC_JR', name: 'GARLIC JR.', saga: 'MOVIES', colorClass: 'bg-teal-600', hex: 0x3a9082,
    baseScale: 0.72, baseHairColor: 0x206050, stats: { atk: 7, spd: 7, ki: 8 },
    canonMoves: { aura: 0xa855f7, cCore: 0xf43f5e, b: 'Dark Impact Beam', r: 'Demon Blitz', s: 'Dead Zone', u: 'Dead Zone Vortex', uk: 'SPHERE' },
    extraForms: [{ name: 'Super Form', kiCost: 55, damageMult: 1.45, speedMult: 1.12, hairColor: 0x206050, auraColor: 0x9333ea, hairStyleIndex: 0, modelScale: 1.34 }],
  },
  {
    id: 'TAPION', name: 'TAPION', saga: 'MOVIES', colorClass: 'bg-amber-600', hex: 0xb86828,
    baseScale: 0.96, baseHairColor: 0xd94828, stats: { atk: 7, spd: 8, ki: 8 },
    canonMoves: { aura: 0x38bdf8, cCore: 0xfef08a, b: 'Brave Sword Beam', r: 'Brave Sword Attack', s: "Hero's Flute Barrier", u: 'Brave Slash Finisher', uk: 'DRAGON_FIST' },
  },
  {
    id: 'PIKKON', name: 'PIKKON', saga: 'MOVIES', colorClass: 'bg-lime-600', hex: 0x5da030,
    baseScale: 1.08, baseHairColor: 0x5da030, stats: { atk: 9, spd: 9, ki: 9 },
    canonMoves: { aura: 0xf97316, cCore: 0xfef08a, b: 'Thunder Flash', r: 'Hyper Tornado', s: 'Blazing Meteor', u: 'Burning Shoot', uk: 'BEAM' },
  },
  {
    id: 'BOJACK', name: 'BOJACK', saga: 'MOVIES', colorClass: 'bg-teal-700', hex: 0x207468,
    baseScale: 1.2, baseHairColor: 0xd94828, stats: { atk: 9, spd: 7, ki: 9 },
    canonMoves: { aura: 0x22c55e, cCore: 0xfef08a, b: 'Galactic Buster', r: 'Grand Smasher', s: 'Psycho Trap', u: 'Galactic Tyrant', uk: 'BEAM' },
    extraForms: [{ name: 'Full Power', kiCost: 60, damageMult: 1.44, speedMult: 1.18, hairColor: 0xf97316, auraColor: 0x16a34a, hairStyleIndex: 0, modelScale: 1.18 }],
  },
  {
    id: 'ZANGYA', name: 'ZANGYA', saga: 'MOVIES', colorClass: 'bg-cyan-500', hex: 0x3ea8a8,
    baseScale: 0.86, baseHairColor: 0xe67028, stats: { atk: 7, spd: 9, ki: 8 },
    canonMoves: { aura: 0x22d3ee, cCore: 0xffffff, b: 'Wave Breaker', r: 'Psycho Thread Rush', s: 'Shooting Star', u: 'Sky Zapper', uk: 'BEAM' },
  },
  {
    id: 'ANDROID_13', name: 'C-13', saga: 'MOVIES', colorClass: 'bg-emerald-700', hex: 0x227848,
    baseScale: 1.06, baseHairColor: 0xe8d8b0, stats: { atk: 8, spd: 7, ki: 9 },
    canonMoves: { aura: 0xef4444, cCore: 0xfef08a, b: 'Silent Assassin', r: 'Overcharged Punch', s: 'S.S. Deadly Bomber', u: 'Deadly Bomber Max', uk: 'SPHERE' },
    extraForms: [{ name: 'Super 13', kiCost: 65, damageMult: 1.5, speedMult: 1.16, hairColor: 0xf97316, auraColor: 0xef4444, hairStyleIndex: 1, modelScale: 1.24, moves: { s: 'Super S.S. Deadly Bomber' } }],
  },
];

export const ROSTER_BY_ID: Record<CharacterStyle, RosterEntry> = ROSTER_DATA.reduce(
  (acc, entry) => {
    acc[entry.id] = entry;
    return acc;
  },
  {} as Record<CharacterStyle, RosterEntry>
);

export function getRosterEntry(style: string): RosterEntry | undefined {
  return ROSTER_BY_ID[style as CharacterStyle];
}

export function getRosterColorHex(style: string): number {
  return getRosterEntry(style)?.hex ?? 0xffffff;
}

export function getRosterBaseScale(style: string): number {
  return getRosterEntry(style)?.baseScale ?? 1.0;
}

export function getRosterHairColor(style: string): number {
  return getRosterEntry(style)?.baseHairColor ?? 0x111111;
}
