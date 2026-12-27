import * as THREE from 'three';
import type { SpecialAttack } from '../../types';
import type { CharacterController } from '../CharacterController';

export interface RigJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  lArm: THREE.Group;
  lForearm: THREE.Group;
  rArm: THREE.Group;
  rForearm: THREE.Group;
  lLeg: THREE.Group;
  lShin: THREE.Group;
  rLeg: THREE.Group;
  rShin: THREE.Group;
}

export type AttackPhase = 'PREP' | 'EXEC' | 'HOLD';

export interface PoseContext {
  r: RigJoints;
  /** Elapsed ms since special started */
  elapsedMs: number;
  /** Progress inside current phase [0..1] */
  p: number;
  /** Overall normalized progress [0..1] */
  totalP: number;
  phase: AttackPhase;
  /** Smooth bone rotation helper */
  lerpRot: (obj: THREE.Object3D, x: number, y: number, z: number, k?: number) => void;
  /** Upright hip helper */
  upright: (lean?: number, k?: number) => void;
  /** Reset lower stance legs */
  stance: (width?: number, depth?: number, crouch?: number) => void;
  /** Reset elbows straight */
  straightArms: (k?: number) => void;
  /** Ease helpers */
  easeOutBack: (u: number) => number;
  easeInOut: (u: number) => number;
}

export interface ExecContext {
  char: CharacterController;
  target: CharacterController | null;
  special: SpecialAttack;
  /** Damage multiplier (includes form + AI difficulty scaling) */
  dmgScale: number;
  /** Whether actor is player */
  isPlayer: boolean;
  /** Charge duration scaled for Surge */
  chargeMs: number;
  /** Schedule timeout cleared automatically on reset */
  schedule: (fn: () => void, ms: number) => void;
  /** Register an interval automatically cleared when durationMs finishes */
  scheduleInterval: (fn: () => void, everyMs: number, stopAfterMs: number) => void;
  /** Scene groups */
  fxGroup: THREE.Group;
  projectileGroup: THREE.Group;
  particles: THREE.Group;
  /** Push a moving projectile */
  spawnProjectile: (opts: {
    mesh: THREE.Object3D;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    damage: number;
    life?: number;
    radius?: number;
    isSphere?: boolean;
    homing?: number;
    colorMain?: number;
  }) => void;
  /** Register a charging sphere attached above character during prep */
  registerChargingSphere: (group: THREE.Group, offset: THREE.Vector3, durationSec: number, growScale: number) => void;
  /** Clear a charging sphere early */
  removeChargingSphere: (group: THREE.Group) => void;
  /** Attach a beam mesh to character */
  attachBeam: (group: THREE.Group, yOffset: number, durationMs: number, zOffset?: number) => void;
  /** Register a temporary animated FX group */
  registerFX: (obj: THREE.Object3D, lifeSec: number, updateFn: (obj: THREE.Object3D, dt: number, age: number, life: number) => void) => void;
  /** Engine visual & audio helpers */
  callout: (text: string, colorHex: string, scale?: number) => void;
  soundCharge: () => void;
  soundBeam: () => void;
  soundHeavy: () => void;
  soundLight: () => void;
  soundHit: (heavy?: boolean) => void;
  soundVanish: () => void;
  shake: (amount: number) => void;
  fov: (val: number) => void;
  hitstop: (sec: number) => void;
  slowMo: (factor: number, sec: number) => void;
  afterimage: (c: CharacterController) => void;
  vanishBurst: (pos: THREE.Vector3, dir: THREE.Vector3, colorHex: number) => void;
  sonicRing: (pos: THREE.Vector3, dir: THREE.Vector3, colorHex: number, scale?: number) => void;
  impact: (pos: THREE.Vector3, colorHex?: number, heavy?: boolean) => void;
  explosion: (pos: THREE.Vector3, colorHex: number) => void;
  /** Compute unit direction from char to target (or char facing forward) */
  aimDir: (from?: THREE.Vector3) => THREE.Vector3;
  /** Snap char cleanly near target relative to target's facing or attacker dir */
  snapToTarget: (distBack: number, heightOffset?: number, angleOffsetRad?: number, trailColor?: number) => void;
  /** Apply damage directly with knockback */
  dealDamage: (rawDamage: number, kbVec: THREE.Vector3, hitStunFrames: number, addCombo?: boolean, addSurge?: number) => void;
}

export type AttackKindTag = 'BEAM' | 'RUSH' | 'SPHERE' | 'DRAGON' | 'BLADE' | 'VOLLEY' | 'BURST' | 'SNIPE';

export interface UniqueAttackDef {
  id: string;
  tag: AttackKindTag;
  chargeMs: number;
  durationMs: number;
  /** Short flavor signature tag for maintainability */
  signature: string;
  pose: (ctx: PoseContext) => void;
  execute: (ctx: ExecContext) => void;
}
