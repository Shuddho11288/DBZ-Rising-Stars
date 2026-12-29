import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildBoltMesh, buildPillarDome } from './AttackVFXKit';
import { buildDragonMesh } from '../SpecialFXFactory';

/**
 * Every single Goku attack across ALL 10 forms (Base, Kaioken, SSJ, SSJ2, SSJ3,
 * SSG, SSB, SSB KKx20, UI Omen, MUI) written separately with distinct body mechanics,
 * hand placements, dash/teleport rhythms, and unique 3D VFX silhouettes.
 */
export const GOKU_ATTACKS: Record<string, UniqueAttackDef> = {
  'Kamehameha': {
    id: 'Kamehameha', tag: 'BEAM', chargeMs: 760, durationMs: 2150, signature: 'Classic right-hip cupped pull -> forward twin-palm push',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.14);
        lerpRot(r.hips, 0.08, -0.58 * p, 0, 0.34);
        lerpRot(r.spine, 0.16, -0.52 * p, 0.06, 0.34);
        // Both hands swept together cupping the energy orb at the right hip (-X)!
        lerpRot(r.lArm, -0.06, -0.18, -0.12, 0.38);
        lerpRot(r.lForearm, -1.35, 0.25, 0.0, 0.38);
        lerpRot(r.rArm, -0.68, 0.0, -0.78, 0.38);
        lerpRot(r.rForearm, -0.95, 0.0, -0.42, 0.38);
        stance(0.18, 0.48, 0.56);
      } else {
        upright(0.24);
        r.hips.position.z = 0.24;
        lerpRot(r.hips, 0.14, 0, 0, 0.46);
        lerpRot(r.spine, 0.24, 0, 0, 0.46);
        // Twin palms thrust straight forward meeting cleanly at the center beam mouth!
        lerpRot(r.lArm, -1.55, 0.0, 0.44, 0.52);
        lerpRot(r.rArm, -1.55, 0.0, -0.44, 0.52);
        straightArms(0.55);
        stance(0.18, 0.54, 0.32);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(55);
      const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, radius: 0.36 * ctx.special.scale, style: 'SPIRIT' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(-0.34, 1.04, 0.12), ctx.chargeMs / 1000, 0.75);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb);
        ctx.soundBeam(); ctx.shake(0.95); ctx.fov(66);
        const beam = buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, scale: ctx.special.scale, ringCount: 9, sparkCount: 10 });
        ctx.attachBeam(beam, 1.26, 1380);
        ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1.26, 0)), ctx.aimDir(), ctx.special.colorMain, 1.6);
      }, ctx.chargeMs);
    },
  },

  'x3 Kamehameha': {
    id: 'x3 Kamehameha', tag: 'BEAM', chargeMs: 700, durationMs: 2100, signature: 'Shaking crimson Kaioken crouch -> roaring lunging push',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const vib = Math.sin(elapsedMs * 0.08) * 0.06;
      if (phase === 'PREP') {
        upright(0.22);
        r.hips.position.x = vib;
        lerpRot(r.hips, 0.18, -0.68, -0.06, 0.4);
        lerpRot(r.spine, 0.26, -0.58, 0.1, 0.4);
        lerpRot(r.lArm, -0.08, -0.22, -0.14, 0.44);
        lerpRot(r.lForearm, -1.42, 0.28, 0.0, 0.44);
        lerpRot(r.rArm, -0.72, 0.0, -0.82, 0.44);
        lerpRot(r.rForearm, -1.0, 0.0, -0.45, 0.44);
        stance(0.24, 0.58, 0.72);
      } else {
        upright(0.32);
        r.hips.position.set(vib * 0.6, 0.84, 0.32);
        lerpRot(r.spine, 0.36, 0, 0, 0.48);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.52);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.52);
        straightArms(0.55);
        stance(0.22, 0.62, 0.42);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52); ctx.shake(0.45);
      const orb = buildCustomSphere({ colorMain: 0xff2222, colorCore: 0xffffff, radius: 0.42 * ctx.special.scale, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(-0.36, 0.98, 0.14), ctx.chargeMs / 1000, 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb);
        ctx.soundBeam(); ctx.shake(1.35); ctx.fov(69);
        const beam = buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, scale: ctx.special.scale, widthMult: 1.25, helixCount: 1, helixTurns: 7, sparkCount: 18, hasForks: true });
        ctx.attachBeam(beam, 1.24, 1400);
        ctx.explosion(ctx.char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xff2222);
      }, ctx.chargeMs);
    },
  },

  'x4 Kamehameha': {
    id: 'x4 Kamehameha', tag: 'BEAM', chargeMs: 650, durationMs: 2150, signature: 'Back-arched screaming overdrive -> recoil skyward slide',
    pose: ({ r, phase, p, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const jit = Math.sin(elapsedMs * 0.12) * 0.09;
      if (phase === 'PREP') {
        upright(-0.18);
        r.hips.position.set(jit, 0.92, -0.15);
        lerpRot(r.spine, -0.26, -0.58, 0, 0.42);
        lerpRot(r.head, -0.42, 0, 0, 0.42);
        lerpRot(r.lArm, -0.04, -0.18, -0.12, 0.44);
        lerpRot(r.lForearm, -1.38, 0.26, 0.0, 0.44);
        lerpRot(r.rArm, -0.70, 0.0, -0.80, 0.44);
        lerpRot(r.rForearm, -0.98, 0.0, -0.42, 0.44);
        stance(0.26, 0.56, 0.65);
      } else {
        upright(0.36);
        r.hips.position.set(jit * 0.4, 0.98 + Math.sin(p * Math.PI) * 0.35, 0.42);
        lerpRot(r.spine, 0.42, 0, 0, 0.5);
        lerpRot(r.lArm, -1.54, 0.0, 0.44, 0.55);
        lerpRot(r.rArm, -1.54, 0.0, -0.44, 0.55);
        straightArms(0.58);
        stance(0.28, 0.66, 0.28);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(49);
      ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1.2, 0)), new THREE.Vector3(0, 1, 0), 0xff2222, 1.9);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.85); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xff6666, scale: ctx.special.scale, widthMult: 1.55, helixCount: 2, helixTurns: 9, ringShape: 'HEX', hasForks: true, sparkCount: 26 });
        ctx.attachBeam(beam, 1.32, 1500);
        const dome = buildPillarDome(ctx.char.position.clone(), 0xff2222, 0xffffff, 2.8, 14);
        ctx.registerFX(dome, 0.55, (o, _dt, a, l) => { o.scale.set(1 + a * 3, 1, 1 + a * 3); o.children.forEach(c => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - a / l) * 0.65); });
      }, ctx.chargeMs);
    },
  },

  'Angry Kamehameha': {
    id: 'Angry Kamehameha', tag: 'BEAM', chargeMs: 680, durationMs: 2050, signature: 'One-handed Namek fury glare -> single-palm backhand blast',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.08);
        lerpRot(r.hips, 0.08, -0.45, 0, 0.36);
        lerpRot(r.spine, 0.14, -0.58, 0.08, 0.36);
        lerpRot(r.rArm, -0.82, -0.45, 0.72, 0.4);
        lerpRot(r.rForearm, -1.25, 0, 0, 0.4);
        lerpRot(r.lArm, 0.42, 0, -0.35, 0.35);
        stance(0.2, 0.38, 0.34);
      } else {
        upright(0.28);
        r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.24, -0.38, 0, 0.52);
        lerpRot(r.rArm, -1.62, 0.06, 0.04, 0.56);
        lerpRot(r.lArm, 0.72, 0, -0.78, 0.45);
        straightArms(0.5);
        stance(0.22, 0.5, 0.32);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(54);
      const orb = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.4 * ctx.special.scale, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.58, 1.38, -0.18), ctx.chargeMs / 1000, 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb);
        ctx.soundBeam(); ctx.shake(1.3); ctx.fov(68);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.4, flareScale: 1.45, ringCount: 6, coreShape: 'STAR' });
        ctx.attachBeam(beam, 1.35, 1320);
      }, ctx.chargeMs);
    },
  },

  'Instant Kamehameha': {
    id: 'Instant Kamehameha', tag: 'BEAM', chargeMs: 420, durationMs: 1850, signature: 'Low crouched charge -> blindside teleport point-blank blast',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.32);
        r.hips.position.y = 0.74;
        lerpRot(r.spine, 0.42, -0.62, 0, 0.45);
        lerpRot(r.lArm, -0.06, -0.2, -0.12, 0.46);
        lerpRot(r.lForearm, -1.36, 0.24, 0.0, 0.46);
        lerpRot(r.rArm, -0.66, 0.0, -0.78, 0.46);
        lerpRot(r.rForearm, -0.95, 0.0, -0.42, 0.46);
        stance(0.28, 0.65, 0.88);
      } else {
        upright(0.18);
        r.hips.position.y = 0.88;
        lerpRot(r.spine, 0.14, 0, 0, 0.58);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.6);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.6);
        straightArms(0.6);
        stance(0.18, 0.44, 0.38);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(50);
      ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        ctx.snapToTarget(-5.4, 0, 0, 0x00e5ff);
        ctx.soundVanish(); ctx.soundBeam(); ctx.shake(1.55); ctx.fov(71);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.48, sparkCount: 22, hasForks: true });
        ctx.attachBeam(beam, 1.24, 1300);
      }, ctx.chargeMs);
    },
  },

  'Warp Kamehameha': {
    id: 'Warp Kamehameha', tag: 'BEAM', chargeMs: 400, durationMs: 1850, signature: 'High airborne somersault charge -> diagonal overhead warp fire',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        r.hips.rotation.x = p * Math.PI * 0.45;
        lerpRot(r.spine, 0.1, -0.85, 0.25, 0.45);
        lerpRot(r.lArm, -0.8, 0.65, 0.9, 0.45);
        lerpRot(r.rArm, -0.8, -0.65, -0.9, 0.45);
        stance(0.14, 0.35, 0.62);
      } else {
        upright(0.55);
        lerpRot(r.spine, 0.35, 0, 0, 0.52);
        lerpRot(r.lArm, -1.35, 0.45, 0.42, 0.55);
        lerpRot(r.rArm, -1.35, -0.45, -0.42, 0.55);
        straightArms(0.55);
        stance(0.12, 0.25, 0.2);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.char.velocity.y = 8.5;
      ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        ctx.snapToTarget(-5.2, 2.2, Math.PI * 0.18, 0xffe033);
        ctx.soundVanish(); ctx.soundBeam(); ctx.shake(1.65); ctx.fov(70);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0x00e5ff, scale: ctx.special.scale, widthMult: 1.5, helixCount: 2, helixTurns: 6, ringShape: 'DIAMOND' });
        ctx.attachBeam(beam, 1.38, 1320);
      }, ctx.chargeMs);
    },
  },

  'Super Kamehameha': {
    id: 'Super Kamehameha', tag: 'BEAM', chargeMs: 650, durationMs: 2100, signature: 'SSJ2 electric wide-leg stance -> crackling golden-cyan wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.16);
        lerpRot(r.hips, 0.12, -0.72, 0, 0.38);
        lerpRot(r.spine, 0.2, -0.62, 0.08, 0.38);
        lerpRot(r.lArm, -0.06, -0.2, -0.14, 0.42);
        lerpRot(r.lForearm, -1.38, 0.26, 0.0, 0.42);
        lerpRot(r.rArm, -0.7, 0.0, -0.8, 0.42);
        lerpRot(r.rForearm, -0.96, 0.0, -0.44, 0.42);
        stance(0.30, 0.56, 0.60);
      } else {
        upright(0.28);
        r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.32, 0, 0, 0.48);
        lerpRot(r.lArm, -1.55, 0.0, 0.44, 0.54);
        lerpRot(r.rArm, -1.55, 0.0, -0.44, 0.54);
        straightArms(0.55);
        stance(0.28, 0.62, 0.36);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(53);
      ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), 0xffe033, 1.4);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.35); ctx.fov(69);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.4, ringCount: 11, ringShape: 'HEX', hasForks: true, sparkCount: 24 });
        ctx.attachBeam(beam, 1.28, 1380);
      }, ctx.chargeMs);
    },
  },

  'True Kamehameha': {
    id: 'True Kamehameha', tag: 'BEAM', chargeMs: 640, durationMs: 2150, signature: 'SSJ3 hovering dragon stance -> triple-helix golden-blue beam',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.06);
        r.hips.position.y = 1.05 + Math.sin(elapsedMs * 0.02) * 0.05;
        lerpRot(r.spine, 0.14, -0.72, 0.12, 0.36);
        lerpRot(r.lArm, -0.06, -0.2, -0.14, 0.42);
        lerpRot(r.lForearm, -1.38, 0.26, 0.0, 0.42);
        lerpRot(r.rArm, -0.7, 0.0, -0.8, 0.42);
        lerpRot(r.rForearm, -0.96, 0.0, -0.44, 0.42);
        stance(0.22, 0.42, 0.48);
      } else {
        upright(0.3);
        r.hips.position.y = 0.96;
        lerpRot(r.spine, 0.38, 0, 0, 0.46);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.52);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.52);
        straightArms(0.55);
        stance(0.26, 0.58, 0.28);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.5); ctx.fov(70);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffe033, scale: ctx.special.scale, widthMult: 1.5, helixCount: 3, helixTurns: 8, sparkCount: 22 });
        ctx.attachBeam(beam, 1.32, 1450);
      }, ctx.chargeMs);
    },
  },

  'God Kamehameha': {
    id: 'God Kamehameha', tag: 'BEAM', chargeMs: 600, durationMs: 2050, signature: 'Serene crimson vertical-palm lotus gather -> graceful spear beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.02);
        lerpRot(r.hips, 0.02, -0.35, 0, 0.3);
        lerpRot(r.spine, 0.06, -0.25, 0, 0.3);
        lerpRot(r.lArm, -1.25, 0.58, 0.35, 0.34);
        lerpRot(r.rArm, -0.95, -0.58, -0.35, 0.34);
        lerpRot(r.lForearm, -1.35, 0, 0, 0.34);
        lerpRot(r.rForearm, -1.35, 0, 0, 0.34);
        stance(0.14, 0.24, 0.22);
      } else {
        upright(0.18);
        lerpRot(r.spine, 0.22, 0, 0, 0.44);
        lerpRot(r.lArm, -1.55, 0.0, 0.44, 0.52);
        lerpRot(r.rArm, -1.55, 0.0, -0.44, 0.52);
        straightArms(0.55);
        stance(0.16, 0.42, 0.24);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(55);
      const orb = buildCustomSphere({ colorMain: 0xff3b5c, colorCore: 0xffffff, radius: 0.4 * ctx.special.scale, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.35, 0.52), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb);
        ctx.soundBeam(); ctx.shake(1.2); ctx.fov(68);
        const beam = buildCustomBeam({ colorMain: 0xff3b5c, colorCore: 0xffffff, scale: ctx.special.scale, coreShape: 'STAR', helixCount: 2, helixTurns: 11, ringShape: 'DIAMOND', ringCount: 10 });
        ctx.attachBeam(beam, 1.32, 1380);
      }, ctx.chargeMs);
    },
  },

  '10x God Kamehameha': {
    id: '10x God Kamehameha', tag: 'BEAM', chargeMs: 620, durationMs: 2150, signature: 'Cross-step crimson-blue vortex draw -> massive double-core wave',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.14);
        lerpRot(r.hips, 0.1, -0.72 + Math.sin(p * Math.PI) * 0.2, 0.08, 0.36);
        lerpRot(r.spine, 0.18, -0.62, 0.1, 0.36);
        lerpRot(r.lArm, -0.06, -0.2, -0.14, 0.42);
        lerpRot(r.lForearm, -1.38, 0.26, 0.0, 0.42);
        lerpRot(r.rArm, -0.7, 0.0, -0.8, 0.42);
        lerpRot(r.rForearm, -0.96, 0.0, -0.44, 0.42);
        stance(0.24, 0.54, 0.58);
      } else {
        upright(0.32);
        r.hips.position.z = 0.34;
        lerpRot(r.spine, 0.34, 0, 0, 0.5);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.54);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.54);
        straightArms(0.56);
        stance(0.28, 0.64, 0.34);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(51);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.6); ctx.fov(72);
        const beam = buildCustomBeam({ colorMain: 0x00d9ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.52, twinOffsetX: 0.48, helixCount: 2, helixTurns: 9, sparkCount: 20 });
        ctx.attachBeam(beam, 1.30, 1450);
      }, ctx.chargeMs);
    },
  },

  'KKx20 Kamehameha': {
    id: 'KKx20 Kamehameha', tag: 'BEAM', chargeMs: 580, durationMs: 2150, signature: 'Violent crimson tremor crouch -> roaring dual-aura overdrive wave',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const sh = Math.sin(elapsedMs * 0.14) * 0.1;
      if (phase === 'PREP') {
        upright(0.28);
        r.hips.position.set(sh, 0.78, -0.1);
        lerpRot(r.spine, 0.36, -0.66, -0.1, 0.45);
        lerpRot(r.lArm, -0.06, -0.22, -0.14, 0.46);
        lerpRot(r.lForearm, -1.42, 0.28, 0.0, 0.46);
        lerpRot(r.rArm, -0.72, 0.0, -0.82, 0.46);
        lerpRot(r.rForearm, -0.98, 0.0, -0.44, 0.46);
        stance(0.32, 0.62, 0.78);
      } else {
        upright(0.36);
        r.hips.position.set(sh * 0.5, 0.88, 0.36);
        lerpRot(r.spine, 0.42, 0, 0, 0.52);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.56);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.56);
        straightArms(0.58);
        stance(0.32, 0.68, 0.4);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(48); ctx.shake(0.7);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.9); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0xff2a4b, colorCore: 0x00e5ff, scale: ctx.special.scale, widthMult: 1.65, helixCount: 3, helixTurns: 10, ringShape: 'HEX', hasForks: true, sparkCount: 32 });
        ctx.attachBeam(beam, 1.28, 1480);
      }, ctx.chargeMs);
    },
  },

  'Unpolished Kamehameha': {
    id: 'Unpolished Kamehameha', tag: 'BEAM', chargeMs: 520, durationMs: 2050, signature: 'UI Omen calm sideways slide-glide -> effortless surfing beam',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.0);
        r.hips.position.y = 0.98;
        lerpRot(r.hips, 0, -0.45, 0.08 * Math.sin(p * Math.PI), 0.28);
        lerpRot(r.spine, -0.04, -0.35, 0.06, 0.28);
        lerpRot(r.lArm, -0.06, -0.18, -0.12, 0.34);
        lerpRot(r.lForearm, -1.32, 0.24, 0.0, 0.34);
        lerpRot(r.rArm, -0.66, 0.0, -0.78, 0.34);
        lerpRot(r.rForearm, -0.92, 0.0, -0.42, 0.34);
        stance(0.10, 0.20, 0.16);
      } else {
        upright(0.12);
        r.hips.position.y = 0.96;
        lerpRot(r.spine, 0.12, -0.10, 0.0, 0.42);
        lerpRot(r.lArm, -1.56, 0.0, 0.44, 0.48);
        lerpRot(r.rArm, -1.56, 0.0, -0.44, 0.48);
        straightArms(0.52);
        stance(0.12, 0.28, 0.14);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(56); ctx.afterimage(ctx.char);
      ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        ctx.snapToTarget(-5.6, 0.8, 0.45, 0xc8d8ff);
        ctx.soundBeam(); ctx.shake(1.3); ctx.fov(69);
        const beam = buildCustomBeam({ colorMain: 0xc8d8ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.4, helixCount: 2, helixTurns: 12, sparkCount: 16 });
        ctx.attachBeam(beam, 1.35, 1380);
      }, ctx.chargeMs);
    },
  },

  'Supreme Kamehameha': {
    id: 'Supreme Kamehameha', tag: 'BEAM', chargeMs: 520, durationMs: 2150, signature: 'MUI transcendent levitation halo -> blinding silver divine pillar',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.04);
        r.hips.position.y = 1.15 + Math.sin(elapsedMs * 0.008) * 0.06;
        lerpRot(r.spine, -0.06, -0.42, 0, 0.32);
        lerpRot(r.head, 0.12, 0, 0, 0.28);
        lerpRot(r.lArm, -0.06, -0.18, -0.12, 0.34);
        lerpRot(r.lForearm, -1.32, 0.24, 0.0, 0.34);
        lerpRot(r.rArm, -0.66, 0.0, -0.78, 0.34);
        lerpRot(r.rForearm, -0.92, 0.0, -0.42, 0.34);
        stance(0.08, 0.18, 0.18);
      } else {
        upright(0.16);
        r.hips.position.y = 1.06;
        lerpRot(r.spine, 0.20, 0, 0, 0.44);
        lerpRot(r.lArm, -1.55, 0.0, 0.44, 0.5);
        lerpRot(r.rArm, -1.55, 0.0, -0.44, 0.5);
        straightArms(0.55);
        stance(0.10, 0.22, 0.16);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52);
      ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1.3, 0)), new THREE.Vector3(0, 1, 0), 0xdbeafe, 2.2);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.7); ctx.fov(73);
        const beam = buildCustomBeam({ colorMain: 0xdbeafe, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.65, coreShape: 'STAR', helixCount: 3, helixTurns: 12, ringShape: 'HEX', ringCount: 12, sparkCount: 28 });
        ctx.attachBeam(beam, 1.35, 1480);
      }, ctx.chargeMs);
    },
  },

  // --- GOKU RUSH SPECIALS (each one unique!) ---
  'Meteor Smash': {
    id: 'Meteor Smash', tag: 'RUSH', chargeMs: 120, durationMs: 820, signature: 'Low gut hook -> rising chin uppercut -> vanish overhead axe-slam',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const beat = Math.floor(elapsedMs / 170) % 4;
      upright(0.2);
      if (beat === 0) { lerpRot(r.spine, 0.26, 0.72, 0, 0.55); lerpRot(r.lArm, -1.55, -0.1, -0.1, 0.58); lerpRot(r.rArm, -0.9, 0.2, 0.4, 0.5); }
      else if (beat === 1) { lerpRot(r.spine, -0.22, -0.68, 0, 0.55); lerpRot(r.rArm, -2.45, 0.1, 0.1, 0.58); lerpRot(r.lArm, 0.3, 0, -0.35, 0.45); }
      else if (beat === 2) { lerpRot(r.hips, -0.12, 1.25, 0, 0.5); lerpRot(r.rLeg, -2.05, 0.2, -0.3, 0.58); lerpRot(r.rShin, 0.1, 0, 0, 0.58); }
      else { lerpRot(r.spine, 0.72, 0, 0, 0.55); lerpRot(r.lArm, -0.62, 0.2, 0.22, 0.55); lerpRot(r.rArm, -0.62, -0.2, -0.22, 0.55); straightArms(); }
      stance(0.2, 0.36, 0.32);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.5, 0, 0, ctx.special.colorMain); ctx.soundVanish();
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        if (i === 2) { ctx.afterimage(ctx.char); ctx.snapToTarget(-0.6, 3.0, Math.PI, ctx.special.colorMain); ctx.soundVanish(); }
        const fin = i === 3;
        ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.5);
        if (ctx.target) ctx.impact(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), ctx.special.colorMain, fin);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.21), fin ? ctx.aimDir().multiplyScalar(36).add(new THREE.Vector3(0, -10, 0)) : new THREE.Vector3(0, i === 1 ? 2.6 : 0.3, 0), fin ? 56 : 32);
      }, 100 + i * 165));
    },
  },

  'Kaioken Assault': {
    id: 'Kaioken Assault', tag: 'RUSH', chargeMs: 140, durationMs: 880, signature: '5-point red star teleport blitz from all sides',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const b = Math.floor(elapsedMs / 130) % 5;
      upright(0.32);
      lerpRot(r.spine, 0.36, b % 2 === 0 ? 0.9 : -0.9, 0.2 * (b % 2 === 0 ? 1 : -1), 0.6);
      lerpRot(r.lArm, b % 2 === 0 ? -1.62 : 0.55, 0, -0.35, 0.62);
      lerpRot(r.rArm, b % 2 === 1 ? -1.62 : 0.55, 0, 0.35, 0.62);
      straightArms(0.6);
      stance(0.24, 0.5, 0.45);
    },
    execute: (ctx) => {
      ctx.soundHeavy(); ctx.fov(69);
      [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        ctx.snapToTarget(-2.6, i === 3 ? 2.4 : 0.2, i * 1.35, 0xff2222);
        const fin = i === 4;
        ctx.soundVanish(); ctx.soundHit(fin); ctx.shake(fin ? 1.8 : 0.55);
        if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff2222);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.32 : 0.17), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 60 : 34);
      }, 90 + i * 140));
    },
  },

  'Kaioken Rush': {
    id: 'Kaioken Rush', tag: 'RUSH', chargeMs: 100, durationMs: 740, signature: 'Shoulder ram lunge -> spinning heel drop',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.55) {
        upright(0.5);
        lerpRot(r.spine, 0.42, -0.95, 0, 0.55);
        lerpRot(r.rArm, -0.35, 0.6, 0.65, 0.55);
        lerpRot(r.lArm, 0.72, 0, -0.5, 0.5);
      } else {
        r.hips.rotation.x = -(p - 0.55) * 4.5;
        lerpRot(r.rLeg, -2.2, 0, 0, 0.58);
        lerpRot(r.rShin, 0.08, 0, 0, 0.58);
      }
      stance(0.18, 0.42, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.8, 0, 0, 0xff2222); ctx.soundVanish();
      [0, 1].forEach(i => ctx.schedule(() => {
        const fin = i === 1;
        ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.8);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.6 : 0.4), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, -8, 0)) : new THREE.Vector3(0, 3.2, 0), fin ? 58 : 34);
      }, 110 + i * 260));
    },
  },

  'Meteor Combination': {
    id: 'Meteor Combination', tag: 'RUSH', chargeMs: 120, durationMs: 920, signature: 'Iconic SSJ gut kick -> flurry palms -> soaring point-blank finish',
    pose: ({ r, p, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (p < 0.3) { upright(0.15); lerpRot(r.rLeg, -2.0, 0, 0.1, 0.58); lerpRot(r.rShin, 0.1, 0, 0, 0.58); }
      else if (p < 0.72) {
        const s = Math.sin(elapsedMs * 0.05);
        upright(0.28); lerpRot(r.spine, 0.28, s * 0.65, 0, 0.6);
        lerpRot(r.lArm, -1.62, 0, s > 0 ? -0.1 : -0.5, 0.6); lerpRot(r.rArm, -1.62, 0, s < 0 ? 0.1 : 0.5, 0.6);
        straightArms(0.55);
      } else { upright(0.32); lerpRot(r.lArm, -1.58, 0.38, 0.38, 0.55); lerpRot(r.rArm, -1.58, -0.38, -0.38, 0.55); straightArms(); }
      stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.4, 0, 0, 0xffd700);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3;
        ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.42);
        if (fin) {
          const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: 0.95, length: 18, ringCount: 4 });
          ctx.attachBeam(beam, 1.28, 360);
        }
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 62 : 34);
      }, 100 + i * 170));
    },
  },

  'Full-Power Meteor': {
    id: 'Full-Power Meteor', tag: 'RUSH', chargeMs: 100, durationMs: 800, signature: 'High-voltage elbow dive -> spinning tornado lariat',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.45) { upright(0.45); lerpRot(r.rArm, -1.65, -0.8, 0.9, 0.58); lerpRot(r.rForearm, -1.8, 0, 0, 0.58); }
      else { r.hips.rotation.y = (p - 0.45) * Math.PI * 6; lerpRot(r.lArm, -1.45, 0, -1.5, 0.55); lerpRot(r.rArm, -1.45, 0, 1.5, 0.55); }
      stance(0.24, 0.46, 0.35);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.5, 1.0, 0, 0xffe033); ctx.soundVanish();
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.6 : 0.6);
        if (ctx.target) ctx.sonicRing(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), new THREE.Vector3(0, 1, 0), 0xffe033, fin ? 1.9 : 1.0);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 4, 0)) : new THREE.Vector3(0, 1.2, 0), fin ? 58 : 34);
      }, 100 + i * 195));
    },
  },

  'Super Meteor Smash': {
    id: 'Super Meteor Smash', tag: 'RUSH', chargeMs: 100, durationMs: 850, signature: 'SSJ3 heavy knee lift -> ground-shattering fist meteor',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      if (p < 0.35) { upright(-0.22); lerpRot(r.rLeg, -1.9, 0, 0, 0.58); lerpRot(r.rShin, 2.0, 0, 0, 0.58); }
      else if (p < 0.68) { upright(-0.35); lerpRot(r.rArm, -2.85, 0, 0.15, 0.58); lerpRot(r.lArm, -2.85, 0, -0.15, 0.58); straightArms(); }
      else { upright(0.65); lerpRot(r.rArm, -0.45, 0, 0.15, 0.6); lerpRot(r.lArm, -0.45, 0, -0.15, 0.6); straightArms(); }
      stance(0.24, 0.45, 0.35);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.2, 0, 0, 0xffbe0b);
      ctx.schedule(() => { ctx.soundHit(false); ctx.dealDamage(ctx.special.damage * 0.35, new THREE.Vector3(0, 6.2, 0), 40); }, 110);
      ctx.schedule(() => { ctx.snapToTarget(-0.8, 3.6, Math.PI, 0xffbe0b); ctx.soundVanish(); }, 340);
      ctx.schedule(() => {
        ctx.soundHit(true); ctx.shake(2.0);
        if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xffbe0b);
        ctx.dealDamage(ctx.special.damage * 0.65, ctx.aimDir().multiplyScalar(32).add(new THREE.Vector3(0, -14, 0)), 64);
      }, 540);
    },
  },

  'God Smash': {
    id: 'God Smash', tag: 'RUSH', chargeMs: 90, durationMs: 740, signature: 'SSG pinpoint palm thrust -> crimson shock-wave snap',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.16);
      lerpRot(r.hips, 0.12, p < 0.5 ? -0.58 : 0.72, 0, 0.55);
      lerpRot(r.spine, 0.16, p < 0.5 ? -0.68 : 0.85, 0, 0.55);
      lerpRot(r.rArm, p < 0.5 ? -1.62 : -0.4, 0, 0.12, 0.58);
      lerpRot(r.lArm, p >= 0.5 ? -1.62 : -0.4, 0, -0.12, 0.58);
      straightArms(0.55);
      stance(0.18, 0.38, 0.25);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xff3b5c); ctx.afterimage(ctx.char);
      ctx.schedule(() => {
        const w = buildBoltMesh(0xff3b5c, 0xffffff, 'FIST_WAVE');
        ctx.spawnProjectile({ mesh: w, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 1.25, 0)), vel: ctx.aimDir().multiplyScalar(42), damage: ctx.special.damage * 0.45, life: 0.7, radius: 1.6, colorMain: 0xff3b5c });
        ctx.soundHit(false); ctx.dealDamage(ctx.special.damage * 0.3, new THREE.Vector3(0, 0.5, 0), 34);
      }, 110);
      ctx.schedule(() => {
        ctx.soundHit(true); ctx.shake(1.55);
        ctx.dealDamage(ctx.special.damage * 0.5, ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 4.5, 0)), 58);
      }, 360);
    },
  },

  'God Meteor Rush': {
    id: 'God Meteor Rush', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'SSB cyan blitz diagonal cross-slashes -> upward dragon uppercut',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 150) % 4;
      upright(0.26);
      lerpRot(r.spine, b === 3 ? -0.35 : 0.28, (b % 2 === 0 ? 1 : -1) * 0.85, 0.22 * (b % 2 === 0 ? 1 : -1), 0.58);
      lerpRot(r.rArm, b === 3 ? -2.75 : -1.55, 0.2, 0.4, 0.6);
      lerpRot(r.lArm, b === 1 ? -1.55 : 0.4, -0.2, -0.4, 0.55);
      stance(0.22, 0.48, 0.34);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, i === 3 ? 0.5 : 0.2, i * 0.9, 0x00e5ff);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.48);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 8.5, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 60 : 34);
      }, 80 + i * 155));
    },
  },

  'Overdrive Rush': {
    id: 'Overdrive Rush', tag: 'RUSH', chargeMs: 80, durationMs: 860, signature: 'KKx20 ferocious crimson-cyan whirlwind barrage',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const s = Math.sin(elapsedMs * 0.065);
      upright(0.38);
      lerpRot(r.hips, 0.22, s * 0.65, 0, 0.62);
      lerpRot(r.spine, 0.35, -s * 0.85, s * 0.2, 0.62);
      lerpRot(r.lArm, -1.62, 0, -0.2 - Math.abs(s) * 0.3, 0.65);
      lerpRot(r.rArm, -1.62, 0, 0.2 + Math.abs(s) * 0.3, 0.65);
      straightArms(0.65);
      stance(0.28, 0.52, 0.42);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xff2a4b);
      [0, 1, 2, 3, 4, 5].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        const fin = i === 5; ctx.soundHit(fin); ctx.shake(fin ? 1.9 : 0.35);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.32 : 0.14), fin ? ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 5.2, 0)) : new THREE.Vector3(0, 0.2, 0), fin ? 62 : 30);
      }, 70 + i * 105));
    },
  },

  'Soaring Fist': {
    id: 'Soaring Fist', tag: 'RUSH', chargeMs: 80, durationMs: 860, signature: 'UI Omen calm upright invisible air-fist shockwaves',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const beat = Math.floor(elapsedMs / 190) % 2;
      const ext = Math.sin(((elapsedMs % 190) / 190) * Math.PI);
      upright(0.06);
      lerpRot(r.spine, 0.06, beat === 0 ? 0.32 * ext : -0.32 * ext, 0, 0.45);
      lerpRot(r.lArm, beat === 0 ? -1.58 : 0.2, 0, beat === 0 ? -0.05 : -0.26, 0.52);
      lerpRot(r.rArm, beat === 1 ? -1.58 : 0.2, 0, beat === 1 ? 0.05 : 0.26, 0.52);
      lerpRot(r.lForearm, beat === 0 ? -0.04 : -0.32, 0, 0, 0.5);
      lerpRot(r.rForearm, beat === 1 ? -0.04 : -0.32, 0, 0, 0.5);
      stance(0.10, 0.18, 0.14);
    },
    execute: (ctx) => {
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.soundHeavy(); ctx.shake(0.5);
        const fist = buildBoltMesh(ctx.special.colorMain, ctx.special.colorCore, 'FIST_WAVE');
        const dir = ctx.aimDir();
        ctx.spawnProjectile({ mesh: fist, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, 1.2), vel: dir.multiplyScalar(48), damage: ctx.special.damage / 3, life: 1.5, radius: 1.6, homing: 2.8, colorMain: ctx.special.colorMain });
      }, 90 + i * 200));
    },
  },

  'Divine Assault': {
    id: 'Divine Assault', tag: 'RUSH', chargeMs: 80, durationMs: 920, signature: 'MUI silent blink-step 4-corner silver counter flurry',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 170) % 4;
      upright(0.08);
      lerpRot(r.spine, 0.08, b % 2 === 0 ? 0.35 : -0.35, (b === 2 ? 0.25 : -0.15), 0.48);
      lerpRot(r.rArm, b === 0 || b === 3 ? -1.62 : 0.25, 0, 0.18, 0.52);
      lerpRot(r.lArm, b === 1 || b === 2 ? -1.62 : 0.25, 0, -0.18, 0.52);
      lerpRot(r.rForearm, -0.12, 0, 0, 0.5);
      lerpRot(r.lForearm, -0.12, 0, 0, 0.5);
      stance(0.10, 0.16, 0.12);
    },
    execute: (ctx) => {
      ctx.slowMo(0.42, 0.55); ctx.fov(69);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char);
        ctx.snapToTarget(-2.5, 0.2, i * Math.PI * 0.5, 0xffffff);
        const fin = i === 3; ctx.soundVanish(); ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.45);
        if (ctx.target) ctx.sonicRing(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), ctx.aimDir(), 0xdbeafe, fin ? 2.2 : 1.0);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.38 : 0.21), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.2, 0), fin ? 64 : 36);
      }, 90 + i * 165));
    },
  },

  // --- GOKU SPHERE SPECIALS ---
  'Spirit Bomb': {
    id: 'Spirit Bomb', tag: 'SPHERE', chargeMs: 1250, durationMs: 1850, signature: 'High skyward arms-open gather -> massive descending toss',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.12); r.hips.position.y = 1.08;
        lerpRot(r.spine, -0.22, 0, 0, 0.24); lerpRot(r.head, -0.52, 0, 0, 0.24);
        lerpRot(r.lArm, -2.95, 0.1, -0.45, 0.24); lerpRot(r.rArm, -2.95, -0.1, 0.45, 0.24);
        straightArms(0.24); stance(0.18, 0.18, 0.24);
      } else {
        upright(0.32); lerpRot(r.spine, 0.46, 0, 0, 0.45);
        lerpRot(r.lArm, -1.42, 0.24, 0.22, 0.48); lerpRot(r.rArm, -1.42, -0.24, -0.22, 0.48);
        straightArms(); stance(0.22, 0.46, 0.32);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(69); ctx.char.velocity.y = 3.2;
      const orb = buildCustomSphere({ colorMain: 0x38bdf8, colorCore: 0xffffff, radius: 0.72, style: 'SPIRIT' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.15);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb);
        ctx.soundBeam(); ctx.shake(1.1);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.8, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0, 3.8, 0))).multiplyScalar(25), damage: ctx.special.damage, life: 3.4, radius: 2.0 + ctx.special.scale * 0.65, isSphere: true, homing: 2.0, colorMain: 0x38bdf8 });
      }, ctx.chargeMs);
    },
  },

  'Super Spirit Bomb': {
    id: 'Super Spirit Bomb', tag: 'SPHERE', chargeMs: 1100, durationMs: 1700, signature: 'Rising heroic arms-spread planetary energy draw -> two-hand slam throw',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.16); r.hips.position.y = 1.16 + Math.sin(elapsedMs * 0.015) * 0.06;
        lerpRot(r.spine, -0.30, 0, 0, 0.25); lerpRot(r.head, -0.60, 0, 0, 0.25);
        lerpRot(r.lArm, -3.0, 0.14, -0.62, 0.25); lerpRot(r.rArm, -3.0, -0.14, 0.62, 0.25);
        straightArms(0.25); stance(0.22, 0.16, 0.22);
      } else {
        upright(0.36); lerpRot(r.spine, 0.52, 0, 0, 0.5);
        lerpRot(r.lArm, -1.38, 0.28, 0.18, 0.5); lerpRot(r.rArm, -1.38, -0.28, -0.18, 0.5);
        straightArms(); stance(0.26, 0.52, 0.36);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(72); ctx.char.velocity.y = 3.8;
      const orb = buildCustomSphere({ colorMain: 0x38bdf8, colorCore: 0xe0f2fe, radius: 0.78, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.1, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.18);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.3);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.1, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0, 4.1, 0))).multiplyScalar(27), damage: ctx.special.damage, life: 3.4, radius: 2.2 + ctx.special.scale * 0.65, isSphere: true, homing: 2.4, colorMain: 0x38bdf8 });
      }, ctx.chargeMs);
    },
  },

  'Gravity Bomb': {
    id: 'Gravity Bomb', tag: 'SPHERE', chargeMs: 980, durationMs: 1550, signature: 'SSG ringed crimson planetoid formed between prayer palms',
    pose: ({ r, phase, lerpRot, upright, stance }) => {
      if (phase === 'PREP') {
        upright(0.0); lerpRot(r.lArm, -1.95, 0.4, 0.35, 0.3); lerpRot(r.rArm, -1.95, -0.4, -0.35, 0.3);
        lerpRot(r.lForearm, -0.7, 0, 0, 0.3); lerpRot(r.rForearm, -0.7, 0, 0, 0.3);
        stance(0.14, 0.22, 0.2);
      } else {
        upright(0.2); lerpRot(r.rArm, -1.56, 0, 0.1, 0.5); lerpRot(r.lArm, 0.35, 0, -0.45, 0.45);
        stance(0.18, 0.38, 0.24);
      }
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xff3b5c, colorCore: 0xffccd5, radius: 0.7, style: 'SATURN_RINGS', accentColor: 0xffd166 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.35, 0.45), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.1);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.35, 0.45)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.0, radius: 2.0 + ctx.special.scale * 0.5, isSphere: true, homing: 3.2, colorMain: 0xff3b5c });
      }, ctx.chargeMs);
    },
  },

  'Universal Spirit Bomb': {
    id: 'Universal Spirit Bomb', tag: 'SPHERE', chargeMs: 1020, durationMs: 1620, signature: 'SSB ringed cyan galaxy bomb tossed overhead',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(-0.18); r.hips.position.y = 1.24;
        lerpRot(r.lArm, -2.9, 0.2, -0.5, 0.25); lerpRot(r.rArm, -2.9, -0.2, 0.5, 0.25); straightArms();
      } else {
        upright(0.35); lerpRot(r.lArm, -1.45, 0.25, 0.2, 0.48); lerpRot(r.rArm, -1.45, -0.25, -0.2, 0.48); straightArms();
      }
      stance(0.2, 0.26, 0.25);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(72);
      const orb = buildCustomSphere({ colorMain: 0x00b4d8, colorCore: 0xe0fbfc, radius: 0.82, style: 'SATURN_RINGS', accentColor: 0xffffff });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.2, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.5);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.2, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0, 4.2, 0))).multiplyScalar(28), damage: ctx.special.damage, life: 3.4, radius: 2.3 + ctx.special.scale * 0.65, isSphere: true, homing: 2.8, colorMain: 0x00b4d8 });
      }, ctx.chargeMs);
    },
  },

  'Final Spirit Bomb': {
    id: 'Final Spirit Bomb', tag: 'SPHERE', chargeMs: 950, durationMs: 1550, signature: 'KKx20 crimson supernova star orb pushed forward',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const sh = Math.sin(elapsedMs * 0.1) * 0.08;
      if (phase === 'PREP') { r.hips.position.set(sh, 1.18, 0); lerpRot(r.lArm, -3.0, 0, -0.68, 0.3); lerpRot(r.rArm, -3.0, 0, 0.68, 0.3); straightArms(); }
      else { upright(0.4); lerpRot(r.lArm, -1.5, 0.3, 0.25, 0.5); lerpRot(r.rArm, -1.5, -0.3, -0.25, 0.5); straightArms(); }
      stance(0.24, 0.4, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(72);
      const orb = buildCustomSphere({ colorMain: 0xff2a4b, colorCore: 0xffffff, radius: 0.8, style: 'SOLAR_FLARE', accentColor: 0x00e5ff });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.0, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.0, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0, 4.0, 0))).multiplyScalar(29), damage: ctx.special.damage, life: 3.3, radius: 2.3 + ctx.special.scale * 0.6, isSphere: true, homing: 2.4, colorMain: 0xff2a4b });
      }, ctx.chargeMs);
    },
  },

  'Heat Spirit Bomb': {
    id: 'Heat Spirit Bomb', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'UI Omen floating radiant core held effortlessly above right palm',
    pose: ({ r, phase, lerpRot, upright, stance }) => {
      if (phase === 'PREP') { upright(-0.04); r.hips.position.y = 1.1; lerpRot(r.rArm, -2.75, 0, 0.32, 0.26); lerpRot(r.lArm, 0.2, 0, -0.35, 0.26); }
      else { upright(0.18); lerpRot(r.rArm, -1.52, -0.1, 0.1, 0.44); lerpRot(r.lArm, 0.3, 0, -0.35, 0.4); }
      stance(0.1, 0.2, 0.18);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x60a5fa, colorCore: 0xffffff, radius: 0.78, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.05);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.3);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.6, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.6, 0))).multiplyScalar(31), damage: ctx.special.damage, life: 3.3, radius: 2.2 + ctx.special.scale * 0.6, isSphere: true, homing: 3.0, colorMain: 0x60a5fa });
      }, ctx.chargeMs);
    },
  },

  'Galaxy Spirit Bomb': {
    id: 'Galaxy Spirit Bomb', tag: 'SPHERE', chargeMs: 900, durationMs: 1500, signature: 'MUI silver galaxy orb spinning inside dual halo rings',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); r.hips.position.y = 1.25 + Math.sin(elapsedMs * 0.008) * 0.08; lerpRot(r.lArm, -2.65, 0, -0.55, 0.25); lerpRot(r.rArm, -2.65, 0, 0.55, 0.25); straightArms(); }
      else { upright(0.18); lerpRot(r.rArm, -1.55, 0, 0.1, 0.45); lerpRot(r.lArm, -1.55, 0, -0.1, 0.45); straightArms(); }
      stance(0.08, 0.18, 0.15);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0x93c5fd, colorCore: 0xffffff, radius: 0.85, style: 'SATURN_RINGS', accentColor: 0xe0f2fe });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.3, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.15);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.75);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.3, 0)), vel: ctx.aimDir(ctx.char.position.clone().add(new THREE.Vector3(0, 4.3, 0))).multiplyScalar(32), damage: ctx.special.damage, life: 3.4, radius: 2.5 + ctx.special.scale * 0.6, isSphere: true, homing: 3.5, colorMain: 0x93c5fd });
      }, ctx.chargeMs);
    },
  },

  // --- GOKU DRAGON FIST VARIANTS (distinct creatures, spins & slams!) ---
  'Dragon Fist': {
    id: 'Dragon Fist', tag: 'DRAGON', chargeMs: 120, durationMs: 760, signature: 'SSJ3 golden eastern horned dragon corkscrew pierce',
    pose: ({ r, elapsedMs, lerpRot, straightArms }) => {
      straightArms(0.5);
      r.hips.rotation.x = Math.PI / 2 - 0.12; r.hips.rotation.z = 0;
      lerpRot(r.head, -Math.PI / 2 + 0.2, 0, 0, 0.45);
      lerpRot(r.rArm, -Math.PI / 2 - 0.12, 0, 0, 0.52);
      lerpRot(r.lArm, 1.48, 0, -0.35, 0.48);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.soundHeavy(); ctx.fov(72); ctx.shake(1.4);
      const dragon = buildDragonMesh(ctx.special);
      dragon.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0));
      dragon.quaternion.copy(ctx.char.mesh.quaternion);
      ctx.registerFX(dragon, 0.78, (o) => {
        o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0));
        o.quaternion.copy(ctx.char.mesh.quaternion);
      });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(42));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.8) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.13); ctx.shake(2.1);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffc300);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6.5, 0)), 62);
        }
      }, 30, 720);
    },
  },

  'God Bind Dragon': {
    id: 'God Bind Dragon', tag: 'DRAGON', chargeMs: 120, durationMs: 740, signature: 'Crimson serpent coiling upright -> freezing ring explosion',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      upright(0.28); straightArms(0.5);
      r.hips.rotation.y = elapsedMs * 0.012;
      lerpRot(r.rArm, -1.62, 0.06, 0.06, 0.52); lerpRot(r.lArm, -1.62, -0.06, -0.06, 0.52);
      stance(0.2, 0.35, 0.3);
    },
    execute: (ctx) => {
      ctx.soundHeavy(); ctx.fov(70);
      const serpent = buildAuraAvatar({ colorMain: 0xff3b5c, colorCore: 0xffd166, variant: 'SERPENT', scale: 1.0 });
      ctx.registerFX(serpent, 0.72, (o, _dt, age) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(-age * 11); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(40));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.9) {
          hit = true; ctx.soundHit(true); ctx.shake(1.85);
          ctx.sonicRing(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), new THREE.Vector3(0, 1, 0), 0xff3b5c, 2.2);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)), 62);
        }
      }, 30, 700);
    },
  },

  'Blue Dragon Fist': {
    id: 'Blue Dragon Fist', tag: 'DRAGON', chargeMs: 110, durationMs: 740, signature: 'SSB cobalt soaring phoenix-dragon upward launch',
    pose: ({ r, p, lerpRot, straightArms }) => {
      straightArms(0.5);
      r.hips.rotation.x = Math.PI / 2 - 0.18; r.hips.rotation.z = 0;
      lerpRot(r.rArm, -2.15, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.35, 0.45);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(72);
      const d = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xffffff, variant: 'PHOENIX', scale: 1.2 });
      ctx.registerFX(d, 0.74, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44).add(new THREE.Vector3(0, 4, 0)));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.12); ctx.shake(2.1);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x00e5ff);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 9, 0)), 64);
        }
      }, 30, 720);
    },
  },

  'Crimson Dragon Fist': {
    id: 'Crimson Dragon Fist', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'KKx20 roaring demon-crimson dragon spiral slam',
    pose: ({ r, elapsedMs, lerpRot, straightArms }) => {
      straightArms(0.55);
      r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0;
      lerpRot(r.rArm, -1.65, 0, 0, 0.55); lerpRot(r.lArm, -1.65, 0, 0, 0.55);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(74); ctx.shake(1.6);
      const d = buildAuraAvatar({ colorMain: 0xff2a4b, colorCore: 0x00e5ff, variant: 'EASTERN_DRAGON', scale: 1.25 });
      ctx.registerFX(d, 0.76, (o, _dt, age) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(age * 14); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(48));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.14); ctx.shake(2.3);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff2a4b);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 7, 0)), 66);
        }
      }, 30, 740);
    },
  },

  'Silver Dragon': {
    id: 'Silver Dragon', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'UI Omen silent graceful silver serpent sweep',
    pose: ({ r, p, lerpRot, upright, straightArms, stance }) => {
      upright(0.28); straightArms(0.45);
      lerpRot(r.hips, 0.25, p * 0.4, 0.14, 0.35);
      lerpRot(r.rArm, -1.55, 0, 0.1, 0.48); lerpRot(r.lArm, 0.45, 0, -0.35, 0.42);
      stance(0.1, 0.2, 0.18);
    },
    execute: (ctx) => {
      ctx.afterimage(ctx.char); ctx.soundVanish();
      const s = buildAuraAvatar({ colorMain: 0xc8d8ff, colorCore: 0xffffff, variant: 'SERPENT', scale: 1.18 });
      ctx.registerFX(s, 0.76, (o, _dt, age) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(age * 9); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.shake(2.0);
          ctx.sonicRing(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), dir, 0xc8d8ff, 2.4);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 6.2, 0)), 64);
        }
      }, 30, 720);
    },
  },

  'Ultra Dragon Fist': {
    id: 'Ultra Dragon Fist', tag: 'DRAGON', chargeMs: 90, durationMs: 800, signature: 'MUI transcendent radiant white dragon meteor punch',
    pose: ({ r, p, lerpRot, straightArms }) => {
      straightArms(0.5);
      r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0;
      lerpRot(r.rArm, -Math.PI / 2 - 0.1, 0, 0, 0.55); lerpRot(r.lArm, 1.6, 0, -0.3, 0.5);
    },
    execute: (ctx) => {
      ctx.slowMo(0.45, 0.35); ctx.soundBeam(); ctx.fov(74);
      const d = buildAuraAvatar({ colorMain: 0xe0f2fe, colorCore: 0xffffff, variant: 'EASTERN_DRAGON', scale: 1.38 });
      ctx.registerFX(d, 0.8, (o, _dt, age) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(age * 10); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(50));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.16); ctx.shake(2.4);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xe0f2fe);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(68).add(new THREE.Vector3(0, 8, 0)), 68);
        }
      }, 30, 760);
    },
  },
};
