import * as THREE from 'three';

export enum CharacterState {
  IDLE,
  MOVE,
  DASH,
  GUARD,
  HIT_STUN,
  ATTACK_LIGHT_1,
  ATTACK_LIGHT_2,
  ATTACK_LIGHT_3,
  ATTACK_LIGHT_4,
  ATTACK_LIGHT_5,
  ATTACK_LIGHT_6,
  ATTACK_LIGHT_7,
  ATTACK_FINISHER,
  ATTACK_HEAVY,
  KI_CHARGE,
  KI_BLAST,
  BEAM_PREP,
  BEAM_FIRE,
  BEAM_CLASH,
  TRANSFORM,
  KNOCKBACK,
  FALL,
  RECOVER,
  DEFEATED,
  VICTORY,
  LANDING_POSE,
  SPECIAL_RUSH,
  SPECIAL_SPHERE_PREP,
  SPECIAL_SPHERE_FIRE,
  DRAGON_FIST
}

export type MapType = 'PLAINS' | 'CANYON' | 'VALLEY' | 'WASTELAND' | 'TIME_CHAMBER' | 'CELL_ARENA' | 'NAMEK' | 'NULL_REALM' | 'BEERUS_PLANET' | 'RUINS' | 'KORIN' | 'SUPREME_KAI' | 'TOURNAMENT' | 'KAME_HOUSE';

export interface FrameData {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  hitStun: number;
  knockbackForce: number;
  knockbackUp: number;
  hits?: number;
}

// Faster Xenoverse 2 rapid martial-arts string timing — snappy startup, crisp hitstop, cancellable recovery
export const ATTACK_DATA: Record<string, FrameData> = {
  // 1. Snappy Lead Jab
  LIGHT_1: { startup: 4, active: 8, recovery: 6, damage: 5, hitStun: 26, knockbackForce: 0.7, knockbackUp: 0.0, hits: 1 },
  // 2. Stepping Power Cross
  LIGHT_2: { startup: 4, active: 8, recovery: 6, damage: 5, hitStun: 26, knockbackForce: 0.7, knockbackUp: 0.0, hits: 1 },
  // 3. Snap Gut Knee
  LIGHT_3: { startup: 5, active: 8, recovery: 6, damage: 6, hitStun: 28, knockbackForce: 0.9, knockbackUp: 0.3, hits: 1 },
  // 4. Whipping Roundhouse Kick
  LIGHT_4: { startup: 6, active: 9, recovery: 7, damage: 7, hitStun: 28, knockbackForce: 1.2, knockbackUp: 0.4, hits: 1 },
  // 5. Rapid 3-Hit Chain-Punch Rush
  LIGHT_5: { startup: 4, active: 13, recovery: 7, damage: 4, hitStun: 32, knockbackForce: 0.9, knockbackUp: 0.2, hits: 3 },
  // 6. Spinning Backflip Kick / Elbow
  LIGHT_6: { startup: 6, active: 9, recovery: 7, damage: 8, hitStun: 30, knockbackForce: 1.6, knockbackUp: 0.5, hits: 1 },
  // 7. Overhead Double Axe Handle Spike
  LIGHT_7: { startup: 7, active: 9, recovery: 8, damage: 9, hitStun: 36, knockbackForce: 3.4, knockbackUp: -3.8, hits: 1 },
  // 8. SUPER FINISHER (Flying Super Side Kick — brutal sky-launch knockback!)
  FINISHER: { startup: 10, active: 9, recovery: 18, damage: 24, hitStun: 72, knockbackForce: 84.0, knockbackUp: 6.2, hits: 1 },

  // Smash Heavy Haymaker Launch (huge dramatic knockback for vanish follow-ups!)
  HEAVY:   { startup: 11, active: 9, recovery: 18, damage: 19, hitStun: 60, knockbackForce: 68.0, knockbackUp: 5.4, hits: 1 },
  KI_BLAST: { startup: 4, active: 7, recovery: 9, damage: 4, hitStun: 12, knockbackForce: 0.4, knockbackUp: 0, hits: 1 }
};

export type SpecialAttackKind = 'BEAM' | 'RUSH' | 'SPHERE' | 'DRAGON_FIST';

export type SpecialAnimStyle =
  | 'KAMEHAMEHA'
  | 'SPECIAL_BEAM_CANNON'
  | 'FINAL_FLASH'
  | 'GALICK_GUN'
  | 'DEATH_BEAM'
  | 'MASENKO'
  | 'BURNING_ATTACK'
  | 'MOUTH_WAVE'
  | 'SPIRIT_BOMB'
  | 'BIG_BANG'
  | 'DEATH_BALL'
  | 'STARDUST_BREAKER'
  | 'HELLZONE_GRENADE'
  | 'FINAL_EXPLOSION'
  | 'DRAGON_FIST'
  | 'SPIRIT_SWORD'
  | 'TIME_SKIP'
  | 'SOARING_FIST'
  | 'METEOR_BLOW'
  | 'HAKAI_DESTRUCTION'
  | 'SUPERNOVA_LANCE'
  | 'DIVINE_LASSO';

export interface SpecialAttack {
    name: string;
    kind: SpecialAttackKind;
    animStyle?: SpecialAnimStyle;
    kiCost: number;
    colorMain: number;
    colorCore: number;
    scale: number;
    damage: number;
    chargeTime: number; // visual charge time in ms
}

export interface CharacterForm {
    name: string;
    kiCost: number;
    damageMult: number;
    speedMult: number;
    hairColor: number;
    auraColor: number;
    eyeColor?: number;
    hairStyleIndex: number; // 0: Base, 1: SSJ, 2: SSJ3, etc.
    modelScale?: number; // Optional scale multiplier (default 1.0)
    special: SpecialAttack;
    specials: SpecialAttack[]; // 4-slot Ctrl+1/2/3/4 Super Attack Palette
}

export interface BeamClashState {
  active: boolean;
  phase: 'STRUGGLE' | 'FINISH';
  timeLeft: number;
  totalDuration: number;
  finishTimer: number;
  playerScore: number;
  enemyScore: number;
  winner: 'player' | 'enemy' | null;
}

export interface Projectile {
  mesh: THREE.Object3D;
  velocity: THREE.Vector3;
  owner: any; // CharacterController
  life: number;
  damage: number;
  radius?: number;
  isSphereSpecial?: boolean;
  homingStrength?: number;
  colorMain?: number;
}