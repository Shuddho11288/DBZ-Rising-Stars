import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildBoltMesh, buildPillarDome } from './AttackVFXKit';

/**
 * Every single Vegeta (Base..Ultra Ego), Bardock, and Cabba attack written separately
 * with distinct Saiyan prince/destroyer body mechanics and custom 3D VFX.
 */
export const VEGETA_ATTACKS: Record<string, UniqueAttackDef> = {
  'God Galick Gun': {
    id: 'God Galick Gun', tag: 'BEAM', chargeMs: 620, durationMs: 2050, signature: 'Crimson God aura diagonal pullback -> fiery red-gold spiraling Galick cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.08);
        lerpRot(r.hips, 0.08, -0.82, 0.14, 0.36); lerpRot(r.spine, -0.22, -0.7, 0.18, 0.36);
        lerpRot(r.lArm, -1.9, 0.54, 0.58, 0.36); lerpRot(r.rArm, -1.66, -0.44, 0.4, 0.36);
        lerpRot(r.lForearm, -1.14, 0, 0, 0.36); lerpRot(r.rForearm, -0.96, 0, 0, 0.36);
        stance(0.22, 0.46, 0.44);
      } else {
        upright(0.28); r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.36, 0, 0, 0.5);
        lerpRot(r.lArm, -1.58, 0.4, 0.42, 0.52); lerpRot(r.rArm, -1.58, -0.4, -0.42, 0.52);
        straightArms(0.5); stance(0.22, 0.52, 0.34);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(53);
      const orb = buildCustomSphere({ colorMain: 0xff3b52, colorCore: 0xffe0b2, radius: 0.48, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.44, 1.56, -0.18), ctx.chargeMs / 1000, 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.45); ctx.fov(70);
        const beam = buildCustomBeam({ colorMain: 0xff3b52, colorCore: 0xfff0d6, scale: ctx.special.scale, widthMult: 1.45, helixCount: 2, helixTurns: 9, ringShape: 'DIAMOND', hasForks: true, sparkCount: 20 });
        ctx.attachBeam(beam, 1.28, 1400);
      }, ctx.chargeMs);
    },
  },

  'Prominence Flash': {
    id: 'Prominence Flash', tag: 'BEAM', chargeMs: 840, durationMs: 2280, signature: 'Crossed palms flare outward -> roaring crimson-gold Super Saiyan God Final Flash',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const sh = Math.sin(elapsedMs * 0.085) * 0.04;
      if (phase === 'PREP') {
        upright(0.02); r.hips.position.x = sh;
        lerpRot(r.spine, -0.14, 0, 0, 0.32);
        lerpRot(r.lArm, -0.42, 0, -1.62, 0.34); lerpRot(r.rArm, -0.42, 0, 1.62, 0.34);
        lerpRot(r.lForearm, -0.22, 0, 0, 0.34); lerpRot(r.rForearm, -0.22, 0, 0, 0.34);
        stance(0.28, 0.34, 0.38);
      } else {
        upright(0.32); r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.36, 0, 0, 0.52);
        lerpRot(r.lArm, -1.56, 0.22, 0.14, 0.56); lerpRot(r.rArm, -1.56, -0.22, -0.14, 0.56);
        straightArms(0.56); stance(0.28, 0.56, 0.34);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(51);
      const oL = buildCustomSphere({ colorMain: 0xff4526, colorCore: 0xfff0c2, radius: 0.42, style: 'SOLAR_FLARE' });
      const oR = buildCustomSphere({ colorMain: 0xff4526, colorCore: 0xfff0c2, radius: 0.42, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(oL, new THREE.Vector3(-1.14, 1.24, 0.18), ctx.chargeMs / 1000, 0.9);
      ctx.registerChargingSphere(oR, new THREE.Vector3(1.14, 1.24, 0.18), ctx.chargeMs / 1000, 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(oL); ctx.removeChargingSphere(oR);
        ctx.soundBeam(); ctx.shake(1.8); ctx.fov(73);
        const beam = buildCustomBeam({ colorMain: 0xff4526, colorCore: 0xfff5d6, scale: ctx.special.scale, widthMult: 1.72, helixCount: 2, sparkCount: 26, hasForks: true, ringCount: 11 });
        ctx.attachBeam(beam, 1.32, 1480);
      }, ctx.chargeMs);
    },
  },

  'Prominence Rush': {
    id: 'Prominence Rush', tag: 'RUSH', chargeMs: 85, durationMs: 820, signature: 'Blazing SSG swift palm-and-knee volley ending in a fiery uppercut launch',
    pose: ({ r, elapsedMs, p, lerpRot, upright, stance, straightArms }) => {
      if (p < 0.72) {
        const s = Math.sin(elapsedMs * 0.058);
        upright(0.26); lerpRot(r.spine, 0.28, s * 0.56, 0, 0.6);
        lerpRot(r.lArm, -1.62, 0, -0.18, 0.62); lerpRot(r.rArm, -1.62, 0, 0.18, 0.62); straightArms(0.6);
      } else {
        upright(-0.24); lerpRot(r.rArm, -2.15, 0, 0.18, 0.62); straightArms(0.6);
      }
      stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.2, 0, 0, 0xff4526);
      [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => {
        const fin = i === 4; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.36);
        if (ctx.target && fin) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff4526);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.16), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 10, 0)) : new THREE.Vector3(0, 0.3, 0), fin ? 60 : 32);
      }, 75 + i * 125));
    },
  },

  'Galick Gun': {
    id: 'Galick Gun', tag: 'BEAM', chargeMs: 760, durationMs: 2100, signature: 'Diagonal over-shoulder curled wrists -> violet lunge beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.08);
        lerpRot(r.hips, 0.08, -0.84, 0.14, 0.34); lerpRot(r.spine, -0.22, -0.72, 0.20, 0.34);
        lerpRot(r.lArm, -1.94, 0.56, 0.60, 0.34); lerpRot(r.rArm, -1.68, -0.45, 0.42, 0.34);
        lerpRot(r.lForearm, -1.16, 0, 0, 0.34); lerpRot(r.rForearm, -0.96, 0, 0, 0.34);
        stance(0.22, 0.46, 0.44);
      } else {
        upright(0.28); r.hips.position.z = 0.26;
        lerpRot(r.spine, 0.36, 0, 0, 0.48);
        lerpRot(r.lArm, -1.58, 0.44, 0.44, 0.5); lerpRot(r.rArm, -1.58, -0.44, -0.44, 0.5);
        straightArms(0.48); stance(0.22, 0.52, 0.34);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(54);
      const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, radius: 0.36, style: 'VOID_DEATH' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.44, 1.56, -0.18), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.1); ctx.fov(68);
        const beam = buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, scale: ctx.special.scale, helixCount: 2, helixTurns: 8, ringShape: 'DIAMOND', hasForks: true, sparkCount: 16 });
        ctx.attachBeam(beam, 1.28, 1380);
      }, ctx.chargeMs);
    },
  },

  'Final Flash': {
    id: 'Final Flash', tag: 'BEAM', chargeMs: 920, durationMs: 2400, signature: 'Giant wide T-pose twin-palm lightning gather -> colossal yellow cannon',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const sh = Math.sin(elapsedMs * 0.09) * 0.05;
      if (phase === 'PREP') {
        upright(0.02); r.hips.position.x = sh;
        lerpRot(r.spine, -0.12, 0, 0, 0.3);
        lerpRot(r.lArm, -0.35, 0, -1.70, 0.32); lerpRot(r.rArm, -0.35, 0, 1.70, 0.32);
        lerpRot(r.lForearm, -0.18, 0, 0, 0.32); lerpRot(r.rForearm, -0.18, 0, 0, 0.32);
        stance(0.28, 0.34, 0.38);
      } else {
        upright(0.3); r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.34, 0, 0, 0.5);
        lerpRot(r.lArm, -1.56, 0.22, 0.14, 0.55); lerpRot(r.rArm, -1.56, -0.22, -0.14, 0.55);
        straightArms(0.55); stance(0.28, 0.56, 0.34);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(51);
      const oL = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.34, style: 'SOLAR_FLARE' });
      const oR = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.34, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(oL, new THREE.Vector3(-1.18, 1.24, 0.18), ctx.chargeMs / 1000, 0.85);
      ctx.registerChargingSphere(oR, new THREE.Vector3(1.18, 1.24, 0.18), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(oL); ctx.removeChargingSphere(oR);
        ctx.soundBeam(); ctx.shake(1.85); ctx.fov(73);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.75, sparkCount: 30, hasForks: true, ringCount: 12 });
        ctx.attachBeam(beam, 1.32, 1520);
      }, ctx.chargeMs);
    },
  },

  'Pride Final Flash': {
    id: 'Pride Final Flash', tag: 'BEAM', chargeMs: 780, durationMs: 2250, signature: 'Tilted ferocious SSJ2 T-pose -> braided twin-lightning beam',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.08); r.hips.position.x = Math.sin(elapsedMs * 0.11) * 0.06;
        lerpRot(r.spine, -0.22, 0.12, 0, 0.34);
        lerpRot(r.lArm, -0.5, 0, -1.8, 0.34); lerpRot(r.rArm, -0.5, 0, 1.8, 0.34);
      } else {
        upright(0.32); lerpRot(r.lArm, -1.58, 0.25, 0.15, 0.55); lerpRot(r.rArm, -1.58, -0.25, -0.15, 0.55); straightArms();
      }
      stance(0.28, 0.5, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.75); ctx.fov(72);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.72, twinOffsetX: 0.42, helixCount: 2, sparkCount: 26, hasForks: true });
        ctx.attachBeam(beam, 1.3, 1450);
      }, ctx.chargeMs);
    },
  },

  'Final Crash': {
    id: 'Final Crash', tag: 'BEAM', chargeMs: 820, durationMs: 2150, signature: 'Saiyan saga chest-open spread -> roaring twin-palm barrage beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.18); lerpRot(r.lArm, 0.32, 0, -1.42, 0.3); lerpRot(r.rArm, 0.32, 0, 1.42, 0.3); lerpRot(r.head, -0.35, 0, 0, 0.3); }
      else { upright(0.3); lerpRot(r.lArm, -1.62, 0.2, 0.2, 0.5); lerpRot(r.rArm, -1.62, -0.2, -0.2, 0.5); straightArms(); }
      stance(0.26, 0.46, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.4);
        const beam = buildCustomBeam({ colorMain: 0xfacc15, colorCore: 0xffffff, scale: ctx.special.scale, coreShape: 'FLAT', widthMult: 1.45, ringShape: 'SQUARE', ringCount: 10 });
        ctx.attachBeam(beam, 1.28, 1340);
      }, ctx.chargeMs);
    },
  },

  'Atomic Blast': {
    id: 'Atomic Blast', tag: 'BEAM', chargeMs: 640, durationMs: 1980, signature: 'Single outstretched Majin-style fist -> piercing gold cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.06); lerpRot(r.rArm, -1.58, 0.08, 0.06, 0.38); lerpRot(r.lArm, 0.55, 0, -0.58, 0.34); }
      else { upright(0.2); lerpRot(r.rArm, -1.62, 0.02, 0.02, 0.52); lerpRot(r.lArm, 0.72, 0, -0.78, 0.45); }
      straightArms(0.48); stance(0.2, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.38, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.32, 1.38, 0.9), ctx.chargeMs / 1000, 0.8);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.25);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.18, helixCount: 1, helixTurns: 12, sparkCount: 18 });
        ctx.attachBeam(beam, 1.34, 1320);
      }, ctx.chargeMs);
    },
  },

  'Gamma Burst': {
    id: 'Gamma Burst', tag: 'BEAM', chargeMs: 640, durationMs: 2050, signature: 'SSB crossed X-arms erupting outward -> huge cyan burst flash',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.18); lerpRot(r.lArm, -1.35, 0.58, 0.55, 0.38); lerpRot(r.rArm, -1.35, -0.58, -0.55, 0.38); }
      else { upright(0.28); lerpRot(r.lArm, -1.55, 0.25, 0.28, 0.52); lerpRot(r.rArm, -1.55, -0.25, -0.28, 0.52); straightArms(); }
      stance(0.26, 0.5, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.65); ctx.fov(72);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.7, ringShape: 'HEX', sparkCount: 24, hasForks: true });
        ctx.attachBeam(beam, 1.28, 1400);
      }, ctx.chargeMs);
    },
  },

  'Destruction Beam': {
    id: 'Destruction Beam', tag: 'BEAM', chargeMs: 600, durationMs: 2000, signature: 'Ultra Ego feral pointing palm -> dark purple Hakai drill beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.18); lerpRot(r.spine, 0.25, -0.42, -0.08, 0.36); lerpRot(r.rArm, -1.6, 0.08, 0.14, 0.42); lerpRot(r.lArm, 0.35, 0, -0.45, 0.35); }
      else { upright(0.32); lerpRot(r.spine, 0.38, -0.22, 0, 0.5); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.55); lerpRot(r.lArm, 0.72, 0, -0.78, 0.45); }
      straightArms(); stance(0.24, 0.46, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xa855f7, colorCore: 0xff66ff, radius: 0.44, style: 'HAKAI_CUBES' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.34, 1.38, 0.85), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65); ctx.fov(71);
        const beam = buildCustomBeam({ colorMain: 0xa855f7, colorCore: 0xff66ff, scale: ctx.special.scale, widthMult: 1.5, helixCount: 3, helixTurns: 12, ringShape: 'SQUARE', hasForks: true });
        ctx.attachBeam(beam, 1.32, 1380);
      }, ctx.chargeMs);
    },
  },

  'Big Bang Attack': {
    id: 'Big Bang Attack', tag: 'SPHERE', chargeMs: 860, durationMs: 1420, signature: 'Signature one-handed open-palm smirk toss',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.06);
      lerpRot(r.spine, phase === 'PREP' ? 0.08 : 0.28, phase === 'PREP' ? -0.45 : 0.45, 0, 0.36);
      lerpRot(r.rArm, -1.58, 0.08, 0.1, 0.44); lerpRot(r.lArm, 0.4, 0, -0.45, 0.35);
      straightArms(); stance(0.18, 0.36, 0.24);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, radius: 0.56, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.3, 1.36, 1.05), ctx.chargeMs / 1000, 0.88);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.0);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.3, 1.36, 1.05)), vel: ctx.aimDir().multiplyScalar(38), damage: ctx.special.damage, life: 2.8, radius: 1.9 + ctx.special.scale * 0.45, isSphere: true, homing: 2.2, colorMain: ctx.special.colorMain });
      }, ctx.chargeMs);
    },
  },

  'Maximum Big Bang': {
    id: 'Maximum Big Bang', tag: 'SPHERE', chargeMs: 860, durationMs: 1450, signature: 'Super Vegeta dual-braced palm launch with orbiting lightning rings',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.08); lerpRot(r.rArm, -1.62, 0.1, 0.14, 0.36); lerpRot(r.lArm, -1.35, -0.2, -0.2, 0.34); }
      else { upright(0.32); lerpRot(r.rArm, -1.52, -0.15, -0.1, 0.5); lerpRot(r.lArm, 0.55, 0, -0.5, 0.45); }
      straightArms(); stance(0.24, 0.42, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x38bdf8, colorCore: 0xffe033, radius: 0.68, style: 'SOLAR_FLARE', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.28, 1.4, 1.15), ctx.chargeMs / 1000, 0.96);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.3);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.28, 1.4, 1.15)), vel: ctx.aimDir().multiplyScalar(36), damage: ctx.special.damage, life: 3.0, radius: 2.1 + ctx.special.scale * 0.5, isSphere: true, homing: 2.5, colorMain: 0x38bdf8 });
      }, ctx.chargeMs);
    },
  },

  'God Big Bang': {
    id: 'God Big Bang', tag: 'SPHERE', chargeMs: 860, durationMs: 1450, signature: 'SSB royal sapphire ringed sphere flicked calmly forward',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.06);
      lerpRot(r.spine, phase === 'PREP' ? 0.04 : 0.24, phase === 'PREP' ? -0.35 : 0.48, 0, 0.38);
      lerpRot(r.rArm, -1.62, 0.05, 0.05, 0.45); lerpRot(r.lArm, 0.28, 0, -0.35, 0.36); straightArms();
      stance(0.18, 0.34, 0.24);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x38bdf8, colorCore: 0xffffff, radius: 0.72, style: 'SATURN_RINGS' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.32, 1.4, 1.0), ctx.chargeMs / 1000, 0.92);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.32, 1.4, 1.0)), vel: ctx.aimDir().multiplyScalar(40), damage: ctx.special.damage, life: 3.0, radius: 2.2 + ctx.special.scale * 0.5, isSphere: true, homing: 2.8, colorMain: 0x38bdf8 });
      }, ctx.chargeMs);
    },
  },

  'Final Explosion': {
    id: 'Final Explosion', tag: 'BURST', chargeMs: 650, durationMs: 1220, signature: 'Arms crossed tight to chest -> blinding sacrificial energy dome',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.18); r.hips.position.x = Math.sin(elapsedMs * 0.14) * 0.08;
        lerpRot(r.spine, 0.4, 0, 0, 0.35); lerpRot(r.head, 0.52, 0, 0, 0.35);
        lerpRot(r.lArm, -1.25, 0.55, 0.55, 0.38); lerpRot(r.rArm, -1.25, -0.55, -0.55, 0.38);
        lerpRot(r.lForearm, -1.65, 0, 0, 0.38); lerpRot(r.rForearm, -1.65, 0, 0, 0.38);
      } else {
        upright(-0.18); lerpRot(r.spine, -0.34, 0, 0, 0.5); lerpRot(r.head, -0.62, 0, 0, 0.5);
        lerpRot(r.lArm, 0.45, 0, -1.65, 0.5); lerpRot(r.rArm, 0.45, 0, 1.65, 0.5); straightArms();
      }
      stance(0.28, 0.3, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1, 0)), new THREE.Vector3(0, 1, 0), 0xf59e0b, 2.1);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.soundHeavy(); ctx.shake(2.6);
        const pillar = buildPillarDome(ctx.char.position.clone(), 0xf59e0b, 0xffffff, 4.2, 24);
        ctx.registerFX(pillar, 0.72, (o, _dt, a, l) => { o.scale.set(1 + a * 3.8, 1, 1 + a * 3.8); o.children.forEach(c => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - a / l) * 0.72); });
        ctx.explosion(ctx.char.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf59e0b);
        if (ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 22) {
          ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(64).add(new THREE.Vector3(0, 9.5, 0)), 74);
        }
      }, ctx.chargeMs);
    },
  },

  'Hakai Sphere': {
    id: 'Hakai Sphere', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Destroyer single-palm raised void sphere with orbiting purple cubes',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.06);
      lerpRot(r.spine, phase === 'PREP' ? -0.1 : 0.25, -0.32, 0, 0.3);
      lerpRot(r.rArm, phase === 'PREP' ? -2.1 : -1.55, 0.1, 0.15, 0.4);
      lerpRot(r.lArm, 0.25, 0, -0.35, 0.3); straightArms(); stance(0.2, 0.32, 0.25);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x7e22ce, colorCore: 0xe879f9, radius: 0.74, style: 'HAKAI_CUBES', orbitCount: 12 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 2.25, 0.45), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 2.25, 0.45)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.2, radius: 2.3 + ctx.special.scale * 0.55, isSphere: true, homing: 3.4, colorMain: 0x7e22ce });
      }, ctx.chargeMs);
    },
  },

  // --- VEGETA RUSH / DRAGON SPECIALS ---
  'Savage Strike': {
    id: 'Savage Strike', tag: 'RUSH', chargeMs: 90, durationMs: 760, signature: 'Low knee-slide -> double gut jab -> ferocious spinning backfist',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 170) % 3;
      upright(0.24);
      if (b === 0) { lerpRot(r.spine, 0.3, 0.75, 0, 0.58); lerpRot(r.lArm, -1.6, 0, -0.15, 0.6); }
      else if (b === 1) { lerpRot(r.spine, 0.25, -0.75, 0, 0.58); lerpRot(r.rArm, -1.6, 0, 0.15, 0.6); }
      else { r.hips.rotation.y = (elapsedMs * 0.02); lerpRot(r.rArm, -1.5, 0, 1.35, 0.58); }
      stance(0.2, 0.42, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xc77dff);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.45);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.3, 0), fin ? 58 : 34);
      }, 95 + i * 180));
    },
  },

  'Cosmic Rush': {
    id: 'Cosmic Rush', tag: 'RUSH', chargeMs: 90, durationMs: 800, signature: 'SSJ ruthless uppercut volley -> aerial double-foot stomp',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.6) { upright(-0.18); lerpRot(r.rArm, -2.5, 0, 0.15, 0.55); lerpRot(r.lArm, -1.8, 0, -0.15, 0.5); }
      else { upright(0.45); lerpRot(r.lLeg, -1.9, 0, -0.15, 0.58); lerpRot(r.rLeg, -1.9, 0, 0.15, 0.58); lerpRot(r.lShin, 0.2, 0, 0, 0.58); lerpRot(r.rShin, 0.2, 0, 0, 0.58); }
      stance(0.18, 0.36, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xffe033);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        if (i === 2) { ctx.afterimage(ctx.char); ctx.snapToTarget(-0.6, 3.2, Math.PI, 0xffe033); }
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.6 : 0.5);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(32).add(new THREE.Vector3(0, -12, 0)) : new THREE.Vector3(0, 2.2, 0), fin ? 58 : 34);
      }, 90 + i * 185));
    },
  },

  'Saiyan Pride Rush': {
    id: 'Saiyan Pride Rush', tag: 'RUSH', chargeMs: 100, durationMs: 820, signature: 'Heavy armored straight -> crushing forearm sledgehammer',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      upright(0.28);
      if (p < 0.5) { lerpRot(r.spine, 0.22, -0.85, 0, 0.52); lerpRot(r.rArm, -1.62, 0.2, 0.2, 0.55); }
      else { lerpRot(r.spine, 0.55, 0.55, 0, 0.52); lerpRot(r.lArm, -0.5, 0, -0.35, 0.55); lerpRot(r.rArm, -0.5, 0, 0.35, 0.55); }
      stance(0.26, 0.48, 0.36);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.5, 0, 0, 0xffd700);
      ctx.schedule(() => { ctx.soundHit(false); ctx.dealDamage(ctx.special.damage * 0.4, new THREE.Vector3(0, 1.5, 0), 36); }, 120);
      ctx.schedule(() => { ctx.soundHit(true); ctx.shake(1.8); ctx.dealDamage(ctx.special.damage * 0.6, ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 4.5, 0)), 62); }, 400);
    },
  },

  'Meteor Blitz': {
    id: 'Meteor Blitz', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'High-speed yellow electric zigzag knee & fist darts',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 120) % 4;
      upright(0.25);
      lerpRot(r.spine, 0.22, b % 2 === 0 ? 0.65 : -0.65, 0, 0.6);
      lerpRot(r.rLeg, b === 0 ? -1.8 : 0.2, 0, 0, 0.58); lerpRot(r.lLeg, b === 2 ? -1.8 : -0.2, 0, 0, 0.58);
      lerpRot(r.rArm, b === 1 ? -1.6 : 0.3, 0, 0.2, 0.6); lerpRot(r.lArm, b === 3 ? -1.6 : 0.3, 0, -0.2, 0.6);
      stance(0.18, 0.34, 0.25);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0, (i % 2 === 0 ? 1 : -1) * 0.85, 0xffe033);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.4);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 58 : 32);
      }, 80 + i * 145));
    },
  },

  'Royal Blue Rush': {
    id: 'Royal Blue Rush', tag: 'RUSH', chargeMs: 80, durationMs: 840, signature: 'SSB ruthless rapid gut punches -> explosive blue knee launch',
    pose: ({ r, elapsedMs, p, lerpRot, upright, stance, straightArms }) => {
      if (p < 0.7) {
        const s = Math.sin(elapsedMs * 0.06);
        upright(0.28); lerpRot(r.spine, 0.3, s * 0.58, 0, 0.6);
        lerpRot(r.lArm, -1.62, 0, -0.15, 0.62); lerpRot(r.rArm, -1.62, 0, 0.15, 0.62); straightArms(0.6);
      } else { upright(-0.22); lerpRot(r.rLeg, -2.05, 0, 0, 0.6); lerpRot(r.rShin, 1.95, 0, 0, 0.6); }
      stance(0.2, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0x00b4d8);
      [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => {
        const fin = i === 4; ctx.soundHit(fin); ctx.shake(fin ? 1.75 : 0.38);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.16), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 9.5, 0)) : new THREE.Vector3(0, 0.3, 0), fin ? 62 : 32);
      }, 75 + i * 125));
    },
  },

  'Ego Savage Rush': {
    id: 'Ego Savage Rush', tag: 'RUSH', chargeMs: 90, durationMs: 840, signature: 'Ultra Ego wild headbutt slam -> berserk purple claw strikes',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.35) { upright(0.62); lerpRot(r.head, 0.45, 0, 0, 0.6); lerpRot(r.lArm, 0.7, 0, -0.9, 0.55); lerpRot(r.rArm, 0.7, 0, 0.9, 0.55); }
      else { upright(0.22); lerpRot(r.spine, 0.3, Math.sin(p * 18) * 0.85, 0, 0.58); lerpRot(r.lArm, -1.6, 0.2, -0.5, 0.6); lerpRot(r.rArm, -1.6, -0.2, 0.5, 0.6); }
      stance(0.26, 0.46, 0.38);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.0, 0, 0, 0xa855f7);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 2.0 : 0.65);
        if (ctx.target && fin) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xa855f7);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 5.8, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 64 : 36);
      }, 90 + i * 165));
    },
  },

  'Super Galick Cannon': {
    id: 'Super Galick Cannon', tag: 'DRAGON', chargeMs: 120, durationMs: 760, signature: 'Violet-gold horned energy beast dive straight through opponent',
    pose: ({ r, elapsedMs, lerpRot, straightArms }) => {
      straightArms(0.5); r.hips.rotation.x = Math.PI / 2 - 0.14; r.hips.rotation.z = 0;
      lerpRot(r.lArm, -1.6, 0, -0.2, 0.5); lerpRot(r.rArm, -1.6, 0, 0.2, 0.5);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(72);
      const b = buildAuraAvatar({ colorMain: 0xffd700, colorCore: 0x9d4edd, variant: 'WOLF_FANG', scale: 1.25 });
      ctx.registerFX(b, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.shake(2.0);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x9d4edd);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6.5, 0)), 62);
        }
      }, 30, 720);
    },
  },

  'Final God Flash': {
    id: 'Final God Flash', tag: 'DRAGON', chargeMs: 110, durationMs: 780, signature: 'Electric cyan-gold comet spear dive through target',
    pose: ({ r, p, lerpRot, straightArms }) => {
      straightArms(0.55); r.hips.rotation.x = Math.PI / 2 - 0.08; r.hips.rotation.z = 0;
      lerpRot(r.rArm, -1.65, 0, 0, 0.55); lerpRot(r.lArm, 1.5, 0, -0.35, 0.48);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(73);
      const c = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xffe033, variant: 'METEOR_COMET', scale: 1.3 });
      ctx.registerFX(c, 0.78, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(47));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) {
          hit = true; ctx.soundHit(true); ctx.shake(2.2);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x00e5ff);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(62).add(new THREE.Vector3(0, 7, 0)), 64);
        }
      }, 30, 740);
    },
  },

  'Destroyer Surge': {
    id: 'Destroyer Surge', tag: 'DRAGON', chargeMs: 110, durationMs: 780, signature: 'Ultra Ego roaring purple claw avatar lunge',
    pose: ({ r, p, lerpRot, upright, straightArms, stance }) => {
      upright(0.52); straightArms(0.55);
      lerpRot(r.spine, 0.4, Math.sin(p * 12) * 0.35, 0, 0.52);
      lerpRot(r.rArm, -1.75, 0.35, 0.45, 0.55); lerpRot(r.lArm, -1.75, -0.35, -0.45, 0.55);
      stance(0.24, 0.46, 0.35);
    },
    execute: (ctx) => {
      ctx.soundHeavy(); ctx.fov(74);
      const claw = buildAuraAvatar({ colorMain: 0xa855f7, colorCore: 0xff00ff, variant: 'BEAST_CLAW', scale: 1.45 });
      ctx.registerFX(claw, 0.78, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(48));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) {
          hit = true; ctx.soundHit(true); ctx.shake(2.4);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xa855f7);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(66).add(new THREE.Vector3(0, 6.8, 0)), 66);
        }
      }, 30, 740);
    },
  },

  // --- CABBA ATTACKS ---
  'Galick Cannon': {
    id: 'Galick Cannon', tag: 'BEAM', chargeMs: 720, durationMs: 2050, signature: 'Low sharp U6 hip pull -> narrow pulsing violet cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.14); lerpRot(r.spine, 0.16, -0.78, 0.14, 0.36); lerpRot(r.lArm, -1.78, 0.5, 0.5, 0.36); lerpRot(r.rArm, -1.52, -0.4, 0.35, 0.36); }
      else { upright(0.24); lerpRot(r.lArm, -1.58, 0.38, 0.38, 0.48); lerpRot(r.rArm, -1.58, -0.38, -0.38, 0.48); straightArms(); }
      stance(0.2, 0.44, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.1);
        const beam = buildCustomBeam({ colorMain: 0x9333ea, colorCore: 0xffffff, scale: ctx.special.scale, helixCount: 1, helixTurns: 10 });
        ctx.attachBeam(beam, 1.24, 1340);
      }, ctx.chargeMs);
    },
  },

  'U6 Combo': {
    id: 'U6 Combo', tag: 'RUSH', chargeMs: 90, durationMs: 780, signature: 'Agile triple kick-to-palm combo',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 190) % 3;
      upright(0.18);
      if (b === 0) lerpRot(r.lLeg, -1.9, 0, 0.15, 0.55);
      else if (b === 1) lerpRot(r.rLeg, -2.0, 0, -0.15, 0.55);
      else { lerpRot(r.rArm, -1.58, 0, 0.1, 0.58); lerpRot(r.lArm, -1.58, 0, -0.1, 0.58); }
      stance(0.18, 0.38, 0.25);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xc084fc);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.3 : 0.4);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(44).add(new THREE.Vector3(0, 4.5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 54 : 32);
      }, 95 + i * 185));
    },
  },

  'Galick Orb': {
    id: 'Galick Orb', tag: 'SPHERE', chargeMs: 900, durationMs: 1450, signature: 'Dual-wrist raised amethyst sphere throw',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.06); lerpRot(r.lArm, -2.4, 0.3, 0.2, 0.3); lerpRot(r.rArm, -2.4, -0.3, -0.2, 0.3); }
      else { upright(0.28); lerpRot(r.lArm, -1.45, 0.2, 0.2, 0.48); lerpRot(r.rArm, -1.45, -0.2, -0.2, 0.48); }
      straightArms(); stance(0.18, 0.32, 0.24);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x9333ea, colorCore: 0xffffff, radius: 0.56, style: 'VOID_DEATH' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.55, 0.3), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam();
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.55, 0.3)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.0, radius: 1.9, isSphere: true, homing: 2.2, colorMain: 0x9333ea });
      }, ctx.chargeMs);
    },
  },

  'Impulse Burst': {
    id: 'Impulse Burst', tag: 'DRAGON', chargeMs: 100, durationMs: 740, signature: 'Corkscrew amethyst lance lunge',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.16; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.65, 0, 0, 0.52); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundHeavy();
      const m = buildAuraAvatar({ colorMain: 0xa855f7, colorCore: 0xffffff, variant: 'METEOR_COMET', scale: 1.05 });
      ctx.registerFX(m, 0.72, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(42));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.8) {
          hit = true; ctx.soundHit(true); ctx.shake(1.7);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(52).add(new THREE.Vector3(0, 5.5, 0)), 58);
        }
      }, 30, 700);
    },
  },

  'Impulse Slash': {
    id: 'Impulse Slash', tag: 'BEAM', chargeMs: 660, durationMs: 1980, signature: 'Horizontal flat blade-shaped golden energy wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.2);
      lerpRot(r.spine, 0.14, phase === 'PREP' ? -0.9 : 0.85, 0, 0.45);
      lerpRot(r.rArm, -1.55, phase === 'PREP' ? -1.1 : 1.0, 0.25, 0.5);
      straightArms(); stance(0.2, 0.36, 0.28);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.2);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, coreShape: 'FLAT', ringShape: 'DIAMOND' });
        ctx.attachBeam(beam, 1.3, 1300);
      }, ctx.chargeMs);
    },
  },

  'Golden Rush': {
    id: 'Golden Rush', tag: 'RUSH', chargeMs: 80, durationMs: 760, signature: 'Rapid golden criss-cross uppercuts',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const s = Math.sin(elapsedMs * 0.045);
      upright(0.16); lerpRot(r.spine, -0.1, s * 0.72, 0, 0.55);
      lerpRot(r.rArm, s > 0 ? -2.4 : 0.3, 0, 0.2, 0.58); lerpRot(r.lArm, s <= 0 ? -2.4 : 0.3, 0, -0.2, 0.58);
      stance(0.2, 0.38, 0.28);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xffd700);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.4);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 7, 0)) : new THREE.Vector3(0, 1.2, 0), fin ? 58 : 32);
      }, 90 + i * 145));
    },
  },

  'Final Stream Orb': {
    id: 'Final Stream Orb', tag: 'SPHERE', chargeMs: 900, durationMs: 1450, signature: 'Gold-purple orbiting atom sphere flicked forward',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.08);
      lerpRot(r.lArm, phase === 'PREP' ? -2.0 : -1.5, 0.35, 0.35, 0.38);
      lerpRot(r.rArm, phase === 'PREP' ? -2.0 : -1.5, -0.35, -0.35, 0.38);
      straightArms(); stance(0.2, 0.34, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0x9333ea, radius: 0.62, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.35, 0.4), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam();
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.35, 0.4)), vel: ctx.aimDir().multiplyScalar(34), damage: ctx.special.damage, life: 3.0, radius: 2.0, isSphere: true, homing: 2.5, colorMain: 0xfacc15 });
      }, ctx.chargeMs);
    },
  },

  'Saiyan Resolve': {
    id: 'Saiyan Resolve', tag: 'DRAGON', chargeMs: 100, durationMs: 720, signature: 'Golden fist comet upper-diagonal surge',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.35; lerpRot(r.rArm, -1.9, 0, 0, 0.55); },
    execute: (ctx) => {
      ctx.soundHeavy();
      const f = buildAuraAvatar({ colorMain: 0xffd700, colorCore: 0xffffff, variant: 'GOLDEN_FIST', scale: 1.1 });
      ctx.registerFX(f, 0.72, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(43));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.9) {
          hit = true; ctx.soundHit(true); ctx.shake(1.8);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(54).add(new THREE.Vector3(0, 6.2, 0)), 60);
        }
      }, 30, 700);
    },
  },

  'Final Stream': {
    id: 'Final Stream', tag: 'BEAM', chargeMs: 620, durationMs: 2050, signature: 'U6 tribute wide twin-helix golden-purple Galick-Flash wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.05); lerpRot(r.lArm, -0.45, 0, -1.55, 0.35); lerpRot(r.rArm, -0.45, 0, 1.55, 0.35); }
      else { upright(0.28); lerpRot(r.lArm, -1.58, 0.28, 0.22, 0.5); lerpRot(r.rArm, -1.58, -0.28, -0.22, 0.5); }
      straightArms(); stance(0.24, 0.48, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.55);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0x9333ea, scale: ctx.special.scale, widthMult: 1.5, helixCount: 2, ringShape: 'HEX', sparkCount: 20 });
        ctx.attachBeam(beam, 1.3, 1380);
      }, ctx.chargeMs);
    },
  },

  'U6 Super Rush': {
    id: 'U6 Super Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'SSJ2 high-speed crescent teleport kick chain',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      r.hips.rotation.y = p * Math.PI * 4; upright(0.14); lerpRot(r.rLeg, -2.05, 0, -0.28, 0.58); lerpRot(r.rShin, 0.08, 0, 0, 0.58); stance(0.16, 0.28, 0.2);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.5, 0.2, i * 1.4, 0xffe033);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.48);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 58 : 34);
      }, 85 + i * 150));
    },
  },

  'Super Galick Orb': {
    id: 'Super Galick Orb', tag: 'SPHERE', chargeMs: 880, durationMs: 1460, signature: 'Twin-ring amethyst-gold supernova sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.1 : 0.3);
      lerpRot(r.lArm, phase === 'PREP' ? -2.8 : -1.5, 0.2, -0.35, 0.36); lerpRot(r.rArm, phase === 'PREP' ? -2.8 : -1.5, -0.2, 0.35, 0.36);
      straightArms(); stance(0.2, 0.34, 0.25);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xa855f7, colorCore: 0xffe033, radius: 0.72, style: 'VOID_DEATH', ringCount: 3 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.0, 0.2), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.3);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.0, 0.2)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.1, radius: 2.2, isSphere: true, homing: 2.6, colorMain: 0xa855f7 });
      }, ctx.chargeMs);
    },
  },

  'Dragon Stream': {
    id: 'Dragon Stream', tag: 'DRAGON', chargeMs: 100, durationMs: 740, signature: 'Golden eastern serpent straight spiral pierce',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.65, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam();
      const s = buildAuraAvatar({ colorMain: 0xffe033, colorCore: 0xffffff, variant: 'SERPENT', scale: 1.15 });
      ctx.registerFX(s, 0.74, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 10); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.shake(1.9);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(56).add(new THREE.Vector3(0, 6.5, 0)), 62);
        }
      }, 30, 700);
    },
  },

  // --- BARDOCK ATTACKS ---
  'Final Spirit Cannon': {
    id: 'Final Spirit Cannon', tag: 'BEAM', chargeMs: 700, durationMs: 2050, signature: 'One-hand hip-cocked cyan rebellion sphere -> blasting cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.14); lerpRot(r.spine, 0.15, -0.7, 0, 0.36); lerpRot(r.rArm, 0.25, -0.5, 0.65, 0.36); lerpRot(r.lArm, -1.45, 0.2, -0.25, 0.32); }
      else { upright(0.28); lerpRot(r.rArm, -1.6, 0.04, 0.04, 0.54); lerpRot(r.lArm, 0.5, 0, -0.55, 0.44); }
      straightArms(); stance(0.22, 0.46, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x00bfff, colorCore: 0xffffff, radius: 0.42, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.55, 1.02, -0.2), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35);
        const beam = buildCustomBeam({ colorMain: 0x00bfff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.32, sparkCount: 16 });
        ctx.attachBeam(beam, 1.26, 1340);
      }, ctx.chargeMs);
    },
  },

  'Riot Rush': {
    id: 'Riot Rush', tag: 'RUSH', chargeMs: 90, durationMs: 780, signature: 'Brawler haymaker -> low sweep -> brutal diving forearm',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 190) % 3;
      upright(0.28);
      if (b === 0) { lerpRot(r.rArm, -1.55, -0.5, 0.65, 0.56); lerpRot(r.spine, 0.28, -0.82, 0, 0.56); }
      else if (b === 1) { lerpRot(r.rLeg, -1.7, 0.35, -0.45, 0.58); lerpRot(r.spine, 0.42, 0.5, 0, 0.52); }
      else { lerpRot(r.spine, 0.58, 0.4, 0, 0.55); lerpRot(r.rArm, -0.75, 0, 0.3, 0.58); }
      stance(0.24, 0.46, 0.36);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0x38bdf8);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.5);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 4, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 58 : 34);
      }, 95 + i * 190));
    },
  },

  'Riot Javelin': {
    id: 'Riot Javelin', tag: 'SPHERE', chargeMs: 880, durationMs: 1450, signature: 'Coiled javelin pullback -> blistering azure energy spear throw',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.spine, -0.18, -0.82, 0, 0.32); lerpRot(r.rArm, -2.25, -0.35, 0.85, 0.36); lerpRot(r.lArm, -1.2, 0.25, -0.45, 0.32); }
      else { upright(0.32); lerpRot(r.spine, 0.4, 0.65, 0, 0.52); lerpRot(r.rArm, -1.5, -0.2, 0, 0.55); lerpRot(r.lArm, 0.65, 0, -0.55, 0.45); }
      straightArms(); stance(0.24, 0.46, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x0ea5e9, colorCore: 0xffffff, radius: 0.62, style: 'SPIKE_MINE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.75, 2.25, -0.35), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.25);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.75, 2.25, -0.35)), vel: ctx.aimDir().multiplyScalar(39), damage: ctx.special.damage, life: 2.9, radius: 2.0, isSphere: true, homing: 2.2, colorMain: 0x0ea5e9 });
      }, ctx.chargeMs);
    },
  },

  'Tyrant Lancer': {
    id: 'Tyrant Lancer', tag: 'DRAGON', chargeMs: 110, durationMs: 760, signature: 'Fierce blue-white shoulder spear dive',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.14; lerpRot(r.rArm, -1.75, 0, 0.08, 0.55); lerpRot(r.lArm, 1.45, 0, -0.3, 0.48); },
    execute: (ctx) => {
      ctx.soundHeavy();
      const f = buildAuraAvatar({ colorMain: 0x38bdf8, colorCore: 0xffffff, variant: 'METEOR_COMET', scale: 1.15 });
      ctx.registerFX(f, 0.74, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.9) {
          hit = true; ctx.soundHit(true); ctx.shake(1.9);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(56).add(new THREE.Vector3(0, 6, 0)), 60);
        }
      }, 30, 720);
    },
  },

  'Rebellion Trigger': {
    id: 'Rebellion Trigger', tag: 'BEAM', chargeMs: 620, durationMs: 2000, signature: 'SSJ clenched-fist golden-blue shockwave beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.rArm, 0.35, -0.4, 0.85, 0.36); lerpRot(r.lArm, -1.5, 0.25, -0.25, 0.36); }
      else { upright(0.32); lerpRot(r.rArm, -1.62, 0.02, 0.02, 0.55); lerpRot(r.lArm, 0.75, 0, -0.75, 0.48); }
      straightArms(); stance(0.24, 0.48, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.5);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0x00bfff, scale: ctx.special.scale, widthMult: 1.48, hasForks: true, sparkCount: 22 });
        ctx.attachBeam(beam, 1.32, 1360);
      }, ctx.chargeMs);
    },
  },

  'Rebellion Rush': {
    id: 'Rebellion Rush', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'Feral golden head-first blitz -> axe kick finish',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.65) { upright(0.36); lerpRot(r.rArm, -1.6, 0, 0.25, 0.58); lerpRot(r.lArm, -1.6, 0, -0.25, 0.58); }
      else { upright(-0.22); lerpRot(r.rLeg, -2.55, 0, 0, 0.62); lerpRot(r.rShin, 0.1, 0, 0, 0.62); }
      stance(0.24, 0.48, 0.36);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xffd700);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.45);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(36).add(new THREE.Vector3(0, -10, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 60 : 34);
      }, 85 + i * 155));
    },
  },

  'Super Spirit Javelin': {
    id: 'Super Spirit Javelin', tag: 'SPHERE', chargeMs: 860, durationMs: 1450, signature: 'Radiant skyward javelin throw with twin trailing rings',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.14); lerpRot(r.spine, -0.24, -0.88, 0, 0.34); lerpRot(r.rArm, -2.45, -0.3, 0.92, 0.38); }
      else { upright(0.38); lerpRot(r.spine, 0.46, 0.72, 0, 0.52); lerpRot(r.rArm, -1.48, -0.2, 0, 0.55); }
      straightArms(); stance(0.24, 0.48, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x00bfff, colorCore: 0xffe033, radius: 0.72, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.75, 2.35, -0.35), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.4);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.75, 2.35, -0.35)), vel: ctx.aimDir().multiplyScalar(42), damage: ctx.special.damage, life: 2.9, radius: 2.2, isSphere: true, homing: 2.5, colorMain: 0x00bfff });
      }, ctx.chargeMs);
    },
  },

  'Brave Dragon Fist': {
    id: 'Brave Dragon Fist', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Golden-cyan winged phoenix dragon strike',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -Math.PI / 2 - 0.1, 0, 0, 0.55); lerpRot(r.lArm, 1.28, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(72);
      const p = buildAuraAvatar({ colorMain: 0xffd700, colorCore: 0x00bfff, variant: 'PHOENIX', scale: 1.25 });
      ctx.registerFX(p, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.shake(2.0);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 7, 0)), 62);
        }
      }, 30, 720);
    },
  },
};
