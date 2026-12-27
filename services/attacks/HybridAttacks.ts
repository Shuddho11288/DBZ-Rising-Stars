import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildWeaponMesh, buildSlashRibbon, buildPillarDome } from './AttackVFXKit';

/**
 * Every single Gohan (Base..Beast), Trunks (Base..SS Rage), Goten, Kid Trunks,
 * and Gotenks attack written separately with bespoke poses, timing, and 3D VFX.
 */
export const HYBRID_ATTACKS: Record<string, UniqueAttackDef> = {
  'Masenko': {
    id: 'Masenko', tag: 'BEAM', chargeMs: 700, durationMs: 2000, signature: 'Crossed flat palms raised above forehead -> crisp golden flash wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.08); lerpRot(r.spine, -0.16, 0, 0, 0.36);
        lerpRot(r.lArm, -2.58, 0.38, 0.28, 0.38); lerpRot(r.rArm, -2.58, -0.38, -0.28, 0.38);
        lerpRot(r.lForearm, -0.92, 0, 0, 0.38); lerpRot(r.rForearm, -0.92, 0, 0, 0.38);
      } else {
        upright(0.28); lerpRot(r.spine, 0.34, 0, 0, 0.5);
        lerpRot(r.lArm, -1.58, 0.34, 0.32, 0.52); lerpRot(r.rArm, -1.58, -0.34, -0.32, 0.52); straightArms();
      }
      stance(0.2, 0.42, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0xffffff, radius: 0.38, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.92, 0.24), ctx.chargeMs / 1000, 0.8);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.1);
        const beam = buildCustomBeam({ colorMain: 0xfacc15, colorCore: 0xffffff, scale: ctx.special.scale, coreShape: 'STAR', ringShape: 'HEX', ringCount: 8 });
        ctx.attachBeam(beam, 1.32, 1280);
      }, ctx.chargeMs);
    },
  },

  'Super Masenko': {
    id: 'Super Masenko', tag: 'BEAM', chargeMs: 660, durationMs: 2050, signature: 'Tilted wide forehead palm seal -> thick crackling golden-white shaft',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.spine, -0.24, 0.2, 0, 0.36); lerpRot(r.lArm, -2.72, 0.44, 0.34, 0.4); lerpRot(r.rArm, -2.72, -0.44, -0.34, 0.4); }
      else { upright(0.32); lerpRot(r.lArm, -1.56, 0.4, 0.3, 0.54); lerpRot(r.rArm, -1.56, -0.4, -0.3, 0.54); straightArms(); }
      stance(0.24, 0.5, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.35);
        const beam = buildCustomBeam({ colorMain: 0xffe033, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.42, helixCount: 1, hasForks: true, sparkCount: 18 });
        ctx.attachBeam(beam, 1.3, 1340);
      }, ctx.chargeMs);
    },
  },

  'Hyper Masenko': {
    id: 'Hyper Masenko', tag: 'SPHERE', chargeMs: 900, durationMs: 1480, signature: 'Overhead crossed-palm giant golden sun thrown straight downward',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.14); lerpRot(r.lArm, -2.85, 0.28, -0.2, 0.32); lerpRot(r.rArm, -2.85, -0.28, 0.2, 0.32); }
      else { upright(0.42); lerpRot(r.lArm, -1.35, 0.2, 0.2, 0.5); lerpRot(r.rArm, -1.35, -0.2, -0.2, 0.5); }
      straightArms(); stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0xffffff, radius: 0.72, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.8, 0.3), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.4);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.8, 0.3)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.1, radius: 2.2, isSphere: true, homing: 2.5, colorMain: 0xfacc15 });
      }, ctx.chargeMs);
    },
  },

  'Father-Son Kamehameha': {
    id: 'Father-Son Kamehameha', tag: 'BEAM', chargeMs: 780, durationMs: 2450, signature: 'Iconic injured-stance one-arm golden-cyan heroic surge beam',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const sh = Math.sin(elapsedMs * 0.08) * 0.04;
      if (phase === 'PREP') { upright(0.12); r.hips.position.x = sh; lerpRot(r.spine, 0.22, -0.68, 0.14, 0.34); lerpRot(r.rArm, -0.42, -0.58, 0.78, 0.36); lerpRot(r.lArm, 0.65, 0.2, -0.28, 0.32); }
      else { upright(0.32); r.hips.position.z = 0.32; lerpRot(r.spine, 0.34, -0.22, 0.08, 0.5); lerpRot(r.rArm, -1.60, 0.04, 0.04, 0.54); lerpRot(r.lArm, 0.72, 0.18, -0.35, 0.44); straightArms(); }
      stance(0.24, 0.56, 0.38);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(49);
      const ghost = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xffe033, variant: 'PHOENIX', scale: 1.5 });
      ctx.registerFX(ghost, 2.2, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(-0.7, 1.5, -0.9)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(2.0); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffe033, scale: ctx.special.scale, widthMult: 1.85, helixCount: 3, helixTurns: 9, sparkCount: 30, hasForks: true });
        ctx.attachBeam(beam, 1.32, 1600);
      }, ctx.chargeMs);
    },
  },

  'Ultimate Kamehameha': {
    id: 'Ultimate Kamehameha', tag: 'BEAM', chargeMs: 580, durationMs: 2050, signature: 'Stoic Mystic low stance -> razor-clean sapphire burst wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.14); lerpRot(r.spine, 0.2, -0.7, 0, 0.38); lerpRot(r.lArm, -0.5, 0.65, 0.85, 0.38); lerpRot(r.rArm, -0.5, -0.65, -0.85, 0.38); }
      else { upright(0.26); lerpRot(r.lArm, -1.58, 0.42, 0.42, 0.5); lerpRot(r.rArm, -1.58, -0.42, -0.42, 0.5); straightArms(); }
      stance(0.2, 0.48, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.45);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.48, ringShape: 'HEX', ringCount: 12 });
        ctx.attachBeam(beam, 1.28, 1380);
      }, ctx.chargeMs);
    },
  },

  'Beast Special Beam': {
    id: 'Beast Special Beam', tag: 'BEAM', chargeMs: 620, durationMs: 2150, signature: 'Gohan Beast two-finger temple charge -> crimson-violet mega drill',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.06); lerpRot(r.spine, 0.08, -0.26, 0, 0.34);
        lerpRot(r.rArm, -2.22, 0.18, 0.16, 0.4); lerpRot(r.rForearm, -1.80, -0.32, 0, 0.4);
        lerpRot(r.lArm, -0.56, -0.24, -0.68, 0.32);
      } else {
        upright(0.22); r.hips.position.z = 0.28;
        lerpRot(r.spine, 0.2, -0.38, 0, 0.52); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.56);
        lerpRot(r.lArm, 0.68, 0, -0.68, 0.46); straightArms();
      }
      stance(0.22, 0.44, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(50);
      const orb = buildCustomSphere({ colorMain: 0xa855f7, colorCore: 0xff3b5c, radius: 0.34, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.32, 1.56, 0.28), ctx.chargeMs / 1000, 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.95); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0xa855f7, colorCore: 0xff3b5c, scale: ctx.special.scale * 1.15, widthMult: 1.15, helixCount: 2, helixTurns: 15, helixRadius: 0.85, ringShape: 'HEX', hasForks: true, sparkCount: 28 });
        ctx.attachBeam(beam, 1.46, 1480);
      }, ctx.chargeMs);
    },
  },

  'Silent Rush': {
    id: 'Silent Rush', tag: 'RUSH', chargeMs: 80, durationMs: 760, signature: 'Low silent dash -> snap palm -> rising elbow -> sweep kick',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 190) % 3; upright(0.22);
      if (b === 0) lerpRot(r.lArm, -1.6, 0, -0.15, 0.58);
      else if (b === 1) { lerpRot(r.rArm, -2.0, -0.4, 0.7, 0.58); lerpRot(r.rForearm, -1.7, 0, 0, 0.58); }
      else lerpRot(r.rLeg, -1.9, 0.3, -0.3, 0.58);
      stance(0.18, 0.38, 0.28);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xfde047);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.4 : 0.45);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 4.5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 56 : 32);
      }, 95 + i * 185));
    },
  },

  'Soaring Kick Rush': {
    id: 'Soaring Kick Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Jumping SSJ bicycle kick volley -> diving roundhouse',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 160) % 2; upright(-0.18);
      lerpRot(r.rLeg, b === 0 ? -2.2 : 0.4, 0, -0.2, 0.6); lerpRot(r.lLeg, b === 1 ? -2.2 : 0.4, 0, 0.2, 0.6);
      stance(0.16, 0.3, 0.2);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.4, 0.6, 0, 0xffd700);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.45);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, -6, 0)) : new THREE.Vector3(0, 1.5, 0), fin ? 58 : 34);
      }, 85 + i * 155));
    },
  },

  'Electric Rush': {
    id: 'Electric Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'SSJ2 lightning blink -> palm slam -> soaring upper kick',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      upright(0.2);
      if (p < 0.5) { lerpRot(r.rArm, -1.62, 0, 0.1, 0.6); lerpRot(r.spine, 0.25, -0.75, 0, 0.6); }
      else { lerpRot(r.rLeg, -2.35, 0, -0.25, 0.62); lerpRot(r.rShin, 0.08, 0, 0, 0.62); }
      stance(0.2, 0.4, 0.28);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.2, i * 1.1, 0xffe033);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.48);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 8, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 60 : 34);
      }, 80 + i * 150));
    },
  },

  'Burst Rush': {
    id: 'Burst Rush', tag: 'RUSH', chargeMs: 70, durationMs: 800, signature: 'Mystic ferocious one-hand gut smash -> vanish shockwave kick',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.28);
      if (p < 0.55) { lerpRot(r.lArm, -1.58, 0, -0.1, 0.6); lerpRot(r.rArm, -1.58, 0, 0.1, 0.6); straightArms(); }
      else { lerpRot(r.spine, -0.2, -0.8, -0.3, 0.55); lerpRot(r.rLeg, -2.25, 0.15, -0.2, 0.6); }
      stance(0.2, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xffffff);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        if (i === 2) { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.4, Math.PI, 0xffe033); }
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.75 : 0.5);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 62 : 34);
      }, 80 + i * 155));
    },
  },

  'Beast Rampage': {
    id: 'Beast Rampage', tag: 'RUSH', chargeMs: 80, durationMs: 860, signature: 'Feral Gohan Beast soaring knee -> cross-claw blitz -> ground spike kick',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 150) % 4; upright(0.32);
      if (b === 0) lerpRot(r.rLeg, -2.15, 0, 0, 0.62);
      else if (b === 1 || b === 2) { lerpRot(r.spine, 0.35, b === 1 ? 0.85 : -0.85, 0, 0.6); lerpRot(r.rArm, -1.6, 0.3, 0.5, 0.62); lerpRot(r.lArm, -1.6, -0.3, -0.5, 0.62); }
      else { upright(0.5); lerpRot(r.rLeg, -2.4, 0, -0.25, 0.65); }
      stance(0.24, 0.48, 0.38);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, i === 3 ? 2.6 : 0.3, i * 1.15, 0xff2a4b);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 2.1 : 0.55);
        if (ctx.target && fin) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xff2a4b);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.44 : 0.18), fin ? ctx.aimDir().multiplyScalar(42).add(new THREE.Vector3(0, -13, 0)) : new THREE.Vector3(0, 1.2, 0), fin ? 64 : 36);
      }, 80 + i * 165));
    },
  },

  'Super Burst Orb': {
    id: 'Super Burst Orb', tag: 'SPHERE', chargeMs: 920, durationMs: 1480, signature: 'Two-hand chest-cradled sapphire energy orb thrust',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? 0.08 : 0.3);
      lerpRot(r.lArm, phase === 'PREP' ? -1.1 : -1.55, 0.5, 0.4, 0.36); lerpRot(r.rArm, phase === 'PREP' ? -1.1 : -1.55, -0.5, -0.4, 0.36);
      straightArms(); stance(0.2, 0.34, 0.25);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x60a5fa, colorCore: 0xffffff, radius: 0.58, style: 'SPIRIT' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.45, 0.72), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam();
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 1.45, 0.72)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.0, radius: 1.9, isSphere: true, homing: 2.3, colorMain: 0x60a5fa });
      }, ctx.chargeMs);
    },
  },

  'Explosive Wave': {
    id: 'Explosive Wave', tag: 'BURST', chargeMs: 520, durationMs: 1120, signature: 'Sharp radial yellow ki repulsion wave exploding outward',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.22); lerpRot(r.lArm, -1.2, 0.5, 0.5, 0.4); lerpRot(r.rArm, -1.2, -0.5, -0.5, 0.4); }
      else { upright(-0.2); lerpRot(r.lArm, 0.35, 0, -1.65, 0.52); lerpRot(r.rArm, 0.35, 0, 1.65, 0.52); straightArms(); }
      stance(0.24, 0.3, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundHeavy(); ctx.shake(2.0);
        ctx.explosion(ctx.char.position.clone().add(new THREE.Vector3(0, 1.1, 0)), ctx.special.colorMain);
        if (ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 18) {
          ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 7.5, 0)), 66);
        }
      }, ctx.chargeMs);
    },
  },

  'Gekiretsu Orb': {
    id: 'Gekiretsu Orb', tag: 'SPHERE', chargeMs: 860, durationMs: 1420, signature: 'Twin-ring golden Mystic plasma sphere flicked with both palms',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.06 : 0.28);
      lerpRot(r.lArm, phase === 'PREP' ? -1.8 : -1.55, 0.4, 0.2, 0.38); lerpRot(r.rArm, phase === 'PREP' ? -1.8 : -1.55, -0.4, -0.2, 0.38);
      straightArms(); stance(0.2, 0.36, 0.24);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0xffffff, radius: 0.66, style: 'SATURN_RINGS' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.0, 0.5), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam();
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.0, 0.5)), vel: ctx.aimDir().multiplyScalar(36), damage: ctx.special.damage, life: 3.0, radius: 2.1, isSphere: true, homing: 2.8, colorMain: 0xfacc15 });
      }, ctx.chargeMs);
    },
  },

  'Crimson Sphere': {
    id: 'Crimson Sphere', tag: 'SPHERE', chargeMs: 920, durationMs: 1480, signature: 'Gohan Beast dark-magenta spiked annihilation sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.14 : 0.32);
      lerpRot(r.rArm, phase === 'PREP' ? -2.95 : -1.52, 0, 0.16, 0.36); lerpRot(r.lArm, 0.28, 0, -0.45, 0.32);
      straightArms(); stance(0.22, 0.34, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xd946ef, colorCore: 0xff2a4b, radius: 0.74, style: 'SPIKE_MINE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 3.2, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.2, 0)), vel: ctx.aimDir().multiplyScalar(33), damage: ctx.special.damage, life: 3.1, radius: 2.3, isSphere: true, homing: 3.1, colorMain: 0xd946ef });
      }, ctx.chargeMs);
    },
  },

  'Potential Dragon': {
    id: 'Potential Dragon', tag: 'DRAGON', chargeMs: 100, durationMs: 740, signature: 'White-cyan ascending Mystic phoenix surge',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.3; lerpRot(r.rArm, -1.9, 0, 0, 0.55); lerpRot(r.lArm, 1.4, 0, -0.35, 0.5); },
    execute: (ctx) => {
      ctx.soundBeam();
      const d = buildAuraAvatar({ colorMain: 0xe2e8f0, colorCore: 0x00e5ff, variant: 'PHOENIX', scale: 1.2 });
      ctx.registerFX(d, 0.74, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.9) {
          hit = true; ctx.soundHit(true); ctx.shake(1.9);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(56).add(new THREE.Vector3(0, 7, 0)), 62);
        }
      }, 30, 700);
    },
  },

  'Special Beast Fang': {
    id: 'Special Beast Fang', tag: 'DRAGON', chargeMs: 100, durationMs: 780, signature: 'Gohan Beast crimson-violet giant claw lunge piercing target',
    pose: ({ r, p, lerpRot, upright, straightArms, stance }) => {
      upright(0.48); straightArms(0.55);
      lerpRot(r.spine, 0.35, Math.sin(p * 10) * 0.4, 0, 0.55);
      lerpRot(r.rArm, -1.7, 0.3, 0.45, 0.58); lerpRot(r.lArm, -1.7, -0.3, -0.45, 0.58);
      stance(0.24, 0.46, 0.34);
    },
    execute: (ctx) => {
      ctx.soundHeavy(); ctx.fov(74);
      const claw = buildAuraAvatar({ colorMain: 0xc026d3, colorCore: 0xff4d6d, variant: 'BEAST_CLAW', scale: 1.5 });
      ctx.registerFX(claw, 0.78, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(48));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.14); ctx.shake(2.4);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xc026d3);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(66).add(new THREE.Vector3(0, 8, 0)), 68);
        }
      }, 30, 740);
    },
  },

  // --- TRUNKS ATTACKS ---
  'Burning Attack': {
    id: 'Burning Attack', tag: 'BEAM', chargeMs: 680, durationMs: 2020, signature: 'Signature rapid anime hand-sign weave -> twin-diamond fire lance',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        const flick = Math.sin(elapsedMs * 0.045);
        upright(0.1); lerpRot(r.spine, 0.14, flick * 0.25, 0, 0.48);
        lerpRot(r.lArm, -1.45 + flick * 0.38, 0.44, 0.48, 0.52); lerpRot(r.rArm, -1.45 - flick * 0.38, -0.44, -0.48, 0.52);
        lerpRot(r.lForearm, -1.25, 0, 0, 0.5); lerpRot(r.rForearm, -1.25, 0, 0, 0.5);
      } else {
        upright(0.26); lerpRot(r.lArm, -1.58, 0.4, 0.38, 0.52); lerpRot(r.rArm, -1.58, -0.4, -0.38, 0.52); straightArms();
      }
      stance(0.2, 0.4, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0xffffff, radius: 0.35, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.35, 0.52), ctx.chargeMs / 1000, 0.85);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.25);
        const beam = buildCustomBeam({ colorMain: 0xfacc15, colorCore: 0xffffff, scale: ctx.special.scale, ringShape: 'DIAMOND', sparkCount: 18, hasForks: true });
        ctx.attachBeam(beam, 1.28, 1300);
      }, ctx.chargeMs);
    },
  },

  'Burning Storm': {
    id: 'Burning Storm', tag: 'BEAM', chargeMs: 700, durationMs: 2100, signature: 'Sweeping flaming diamond cross-beam storm',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.1); lerpRot(r.lArm, -1.5, 0.3, -1.1, 0.38); lerpRot(r.rArm, -1.5, -0.3, 1.1, 0.38); }
      else { upright(0.28); lerpRot(r.spine, 0.25, Math.sin(p * Math.PI * 2) * 0.4, 0, 0.45); lerpRot(r.lArm, -1.56, 0.3, 0.25, 0.5); lerpRot(r.rArm, -1.56, -0.3, -0.25, 0.5); straightArms(); }
      stance(0.24, 0.46, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.45);
        const beam = buildCustomBeam({ colorMain: 0xffd700, colorCore: 0xf97316, scale: ctx.special.scale, widthMult: 1.48, twinOffsetX: 0.4, helixCount: 2, sparkCount: 22 });
        ctx.attachBeam(beam, 1.3, 1360);
      }, ctx.chargeMs);
    },
  },

  'Buster Cannon': {
    id: 'Buster Cannon', tag: 'BEAM', chargeMs: 700, durationMs: 2050, signature: 'One-hand hip-cocked palm brace -> wide azure-gold laser',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.1); lerpRot(r.spine, 0.14, -0.58, 0, 0.34); lerpRot(r.rArm, -0.6, -0.5, 0.65, 0.34); lerpRot(r.lArm, -0.6, 0.5, -0.65, 0.34); }
      else { upright(0.26); lerpRot(r.lArm, -1.6, 0.3, 0.3, 0.5); lerpRot(r.rArm, -1.6, -0.3, -0.3, 0.5); straightArms(); }
      stance(0.2, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.25);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, ringShape: 'SQUARE', ringCount: 10 });
        ctx.attachBeam(beam, 1.28, 1320);
      }, ctx.chargeMs);
    },
  },

  'Finish Buster': {
    id: 'Finish Buster', tag: 'SPHERE', chargeMs: 880, durationMs: 1460, signature: 'Arms raised high overhead condensing blazing sun-sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.14); lerpRot(r.lArm, -2.85, 0.1, -0.35, 0.3); lerpRot(r.rArm, -2.85, -0.1, 0.35, 0.3); }
      else { upright(0.32); lerpRot(r.lArm, -1.48, 0.2, 0.2, 0.5); lerpRot(r.rArm, -1.48, -0.2, -0.2, 0.5); }
      straightArms(); stance(0.2, 0.38, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.68, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.0, 0.2), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.3);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.0, 0.2)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.1, radius: 2.1, isSphere: true, homing: 2.3, colorMain: 0xffe033 });
      }, ctx.chargeMs);
    },
  },

  'Heat Dome': {
    id: 'Heat Dome', tag: 'BURST', chargeMs: 640, durationMs: 1260, signature: 'Arms thrust straight upward creating towering golden sky-pillar dome',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.22); lerpRot(r.lArm, -0.8, 0, -1.0, 0.35); lerpRot(r.rArm, -0.8, 0, 1.0, 0.35); }
      else { upright(-0.26); lerpRot(r.lArm, -2.95, 0, -0.2, 0.52); lerpRot(r.rArm, -2.95, 0, 0.2, 0.52); straightArms(); }
      stance(0.26, 0.36, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(2.1);
        const pillar = buildPillarDome(ctx.char.position.clone(), 0xf97316, 0xffe033, 3.8, 22);
        ctx.registerFX(pillar, 0.72, (o, _dt, a, l) => { o.scale.set(1 + a * 3.0, 1, 1 + a * 3.0); o.children.forEach(c => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - a / l) * 0.75); });
        if (ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 20) {
          ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 11, 0)), 68);
        }
      }, ctx.chargeMs);
    },
  },

  'Solar Buster': {
    id: 'Solar Buster', tag: 'SPHERE', chargeMs: 950, durationMs: 1520, signature: 'Super Trunks colossal amber ringed supernova sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.18); lerpRot(r.lArm, -2.95, 0.2, -0.6, 0.26); lerpRot(r.rArm, -2.95, -0.2, 0.6, 0.26); }
      else { upright(0.38); lerpRot(r.lArm, -1.45, 0.2, 0.2, 0.5); lerpRot(r.rArm, -1.45, -0.2, -0.2, 0.5); }
      straightArms(); stance(0.28, 0.42, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xffa500, colorCore: 0xffffff, radius: 0.78, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.55);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.2, radius: 2.3, isSphere: true, homing: 2.2, colorMain: 0xffa500 });
      }, ctx.chargeMs);
    },
  },

  'Shining Slash': {
    id: 'Shining Slash', tag: 'BLADE', chargeMs: 80, durationMs: 820, signature: 'Twin-hand glowing energy sword cleave -> upward cross slash',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.16); straightArms();
      if (p < 0.5) { lerpRot(r.spine, 0.2, THREE.MathUtils.lerp(-1.1, 1.1, p / 0.5), 0, 0.58); lerpRot(r.rArm, -1.45, THREE.MathUtils.lerp(-1.2, 1.2, p / 0.5), 0.3, 0.58); }
      else { const u = (p - 0.5) / 0.5; lerpRot(r.spine, -0.25 + u * 1.1, 0, 0, 0.58); lerpRot(r.rArm, THREE.MathUtils.lerp(-2.85, -0.8, u), 0, 0.1, 0.6); }
      stance(0.2, 0.4, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.8, 0, 0, 0x38bdf8);
      const w = buildWeaponMesh(0x38bdf8, 0xffffff, 'SWORD'); ctx.char.attachEnergyWeapon(w);
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2;
        const arc = buildSlashRibbon(0x38bdf8, fin ? 1.4 : 1.05);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([0.6, -0.8, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.6);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.45 : 0.28), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34);
      }, 100 + i * 195));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 780);
    },
  },

  'Shining Sword Rush': {
    id: 'Shining Sword Rush', tag: 'BLADE', chargeMs: 80, durationMs: 860, signature: 'Golden rapid 3-angle energy blade flurry',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const b = Math.floor(elapsedMs / 190) % 3; upright(0.18); straightArms();
      lerpRot(r.spine, b === 2 ? 0.5 : 0.1, b === 0 ? -0.9 : b === 1 ? 0.9 : 0, 0, 0.58);
      lerpRot(r.rArm, b === 2 ? -1.0 : -1.55, b === 0 ? 1.1 : -1.1, 0.2, 0.6);
      stance(0.2, 0.42, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.8, 0, 0, 0xffd700);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0xffd700, 0xffffff, 'SWORD'));
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); const fin = i === 2;
        const arc = buildSlashRibbon(0xffd700, fin ? 1.5 : 1.1);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([1.1, -1.1, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.65);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 6.2, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 60 : 34);
      }, 95 + i * 200));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'Sword of Hope Rush': {
    id: 'Sword of Hope Rush', tag: 'BLADE', chargeMs: 80, durationMs: 900, signature: 'SS Rage towering blue-gold Spirit Sword overhead cleave',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.14); straightArms();
      if (p < 0.45) { lerpRot(r.spine, -0.35, 0, 0, 0.4); lerpRot(r.rArm, -2.95, 0, 0.1, 0.45); lerpRot(r.lArm, -2.95, 0, -0.1, 0.45); }
      else { const u = (p - 0.45) / 0.55; lerpRot(r.spine, -0.35 + u * 1.25, 0, 0, 0.58); lerpRot(r.rArm, THREE.MathUtils.lerp(-2.95, -0.7, u), 0, 0.1, 0.6); lerpRot(r.lArm, THREE.MathUtils.lerp(-2.95, -0.7, u), 0, -0.1, 0.6); }
      stance(0.24, 0.48, 0.34);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.2, 0, 0, 0x38bdf8);
      const blade = buildWeaponMesh(0x38bdf8, 0xffe033, 'SWORD'); blade.scale.setScalar(1.38);
      ctx.char.attachEnergyWeapon(blade);
      ctx.schedule(() => {
        ctx.soundHeavy(); ctx.soundHit(true); ctx.shake(2.2);
        const arc = buildSlashRibbon(0x38bdf8, 2.0);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.3, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ(Math.PI * 0.5); ctx.particles.add(arc); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x38bdf8); }
        ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, -10, 0)), 66);
      }, 390);
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 860);
    },
  },

  'Power Breaker': {
    id: 'Power Breaker', tag: 'RUSH', chargeMs: 100, durationMs: 820, signature: 'Super Trunks slow colossal uppercut -> crushing double-fist drop',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.5) { upright(-0.18); lerpRot(r.rArm, -2.5, 0, 0.15, 0.5); }
      else { upright(0.6); lerpRot(r.rArm, -0.5, 0, 0.25, 0.56); lerpRot(r.lArm, -0.5, 0, -0.25, 0.56); }
      stance(0.28, 0.46, 0.36);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.4, 0, 0, 0xffd700);
      ctx.schedule(() => { ctx.soundHit(false); ctx.shake(0.9); ctx.dealDamage(ctx.special.damage * 0.4, new THREE.Vector3(0, 5.5, 0), 42); }, 130);
      ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage * 0.6, ctx.aimDir().multiplyScalar(42).add(new THREE.Vector3(0, -11, 0)), 62); }, 450);
    },
  },

  'Spirit Orb Slash': {
    id: 'Spirit Orb Slash', tag: 'SPHERE', chargeMs: 900, durationMs: 1480, signature: 'Azure spirit orb slashed forward with energy blade',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.1 : 0.28);
      lerpRot(r.rArm, phase === 'PREP' ? -2.7 : -1.2, 0.2, 0.3, 0.42); lerpRot(r.lArm, phase === 'PREP' ? -2.7 : 0.2, -0.2, -0.3, 0.38);
      straightArms(); stance(0.22, 0.38, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x00e5ff, colorCore: 0xffffff, radius: 0.72, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.2, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.4);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.2, 0)), vel: ctx.aimDir().multiplyScalar(36), damage: ctx.special.damage, life: 3.0, radius: 2.2, isSphere: true, homing: 2.8, colorMain: 0x00e5ff });
      }, ctx.chargeMs);
    },
  },

  'Crusher Fang': {
    id: 'Crusher Fang', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Amber heavy horned beast ram dive',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; lerpRot(r.rArm, -1.65, 0, 0.2, 0.52); lerpRot(r.lArm, -1.65, 0, -0.2, 0.52); },
    execute: (ctx) => {
      ctx.soundHeavy();
      const b = buildAuraAvatar({ colorMain: 0xffe033, colorCore: 0xf97316, variant: 'WOLF_FANG', scale: 1.3 });
      ctx.registerFX(b, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(43));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) {
          hit = true; ctx.soundHit(true); ctx.shake(2.0);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6.5, 0)), 62);
        }
      }, 30, 720);
    },
  },

  'Hope Dragon Slash': {
    id: 'Hope Dragon Slash', tag: 'BLADE', chargeMs: 100, durationMs: 820, signature: 'Giant Spirit Sword mounted inside golden-blue dragon spiral',
    pose: ({ r, p, lerpRot, straightArms }) => {
      straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.14; r.hips.rotation.z = p * Math.PI * 3;
      lerpRot(r.rArm, -1.8, 0, 0, 0.55); lerpRot(r.lArm, 1.3, 0, -0.35, 0.45);
    },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(74);
      const blade = buildWeaponMesh(0x00bfff, 0xffe033, 'SWORD'); blade.scale.setScalar(1.3);
      ctx.char.attachEnergyWeapon(blade);
      const d = buildAuraAvatar({ colorMain: 0x00bfff, colorCore: 0xffe033, variant: 'EASTERN_DRAGON', scale: 1.25 });
      ctx.registerFX(d, 0.8, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 9); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46));
      let hit = false;
      ctx.scheduleInterval(() => {
        if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) {
          hit = true; ctx.soundHit(true); ctx.hitstop(0.14); ctx.shake(2.2);
          ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x00bfff);
          ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 8, 0)), 66);
        }
      }, 30, 760);
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 800);
    },
  },

  // --- GOTEN / KID TRUNKS / GOTENKS SHARED FORM MOVES ---
  'GOTEN Rush': {
    id: 'GOTEN Rush', tag: 'RUSH', chargeMs: 80, durationMs: 740, signature: 'Playful tumbling somersault -> double palm bump',
    pose: ({ r, p, lerpRot, upright, stance }) => { r.hips.rotation.x = p < 0.55 ? p * Math.PI * 4 : 0.25; upright(0.15); lerpRot(r.lArm, -1.55, 0, -0.2, 0.5); lerpRot(r.rArm, -1.55, 0, 0.2, 0.5); stance(0.16, 0.34, 0.26); },
    execute: (ctx) => {
      ctx.snapToTarget(-2.2, 0, 0, 0xffd700);
      [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(44).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 54 : 30); }, 90 + i * 175));
    },
  },

  'KID TRUNKS Rush': {
    id: 'KID TRUNKS Rush', tag: 'RUSH', chargeMs: 80, durationMs: 760, signature: 'Cheeky cartwheel kick -> downward chop finish',
    pose: ({ r, p, lerpRot, upright, stance }) => { r.hips.rotation.z = p < 0.6 ? p * Math.PI * 4 : 0; upright(0.16); lerpRot(r.rLeg, -2.0, 0, -0.25, 0.55); stance(0.16, 0.3, 0.24); },
    execute: (ctx) => {
      ctx.snapToTarget(-2.2, 0.3, 0, 0x38bdf8);
      [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(46).add(new THREE.Vector3(0, -6, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 56 : 32); }, 90 + i * 180));
    },
  },

  'GOTENKS Rush': {
    id: 'GOTENKS Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Flashy spinning volleyball spike combo across opponent',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 160) % 4; upright(0.18);
      r.hips.rotation.y = b * 1.4; lerpRot(r.rArm, b === 3 ? -2.6 : -1.5, 0, 0.35, 0.58); stance(0.18, 0.34, 0.26);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, i === 3 ? 2.5 : 0.4, i * 1.5, 0xffe033); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.45); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(44).add(new THREE.Vector3(0, -11, 0)) : new THREE.Vector3(0, 1.5, 0), fin ? 58 : 34); }, 85 + i * 155));
    },
  },

  'Super Energy Wave': {
    id: 'Super Energy Wave', tag: 'BEAM', chargeMs: 620, durationMs: 1980, signature: 'Bouncy wide-hip twin-palm golden wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.12); lerpRot(r.lArm, -0.5, 0.6, 0.8, 0.35); lerpRot(r.rArm, -0.5, -0.6, -0.8, 0.35); }
      else { upright(0.26); lerpRot(r.lArm, -1.58, 0.36, 0.36, 0.5); lerpRot(r.rArm, -1.58, -0.36, -0.36, 0.5); straightArms(); }
      stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.25); ctx.attachBeam(buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, scale: ctx.special.scale, ringShape: 'HEX', sparkCount: 16 }), 1.24, 1320); }, ctx.chargeMs);
    },
  },

  'Full-Power Rush': {
    id: 'Full-Power Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'High-tempo golden windmill punch barrage',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const s = elapsedMs * 0.024; upright(0.28); straightArms();
      lerpRot(r.rArm, -Math.PI / 2 + Math.sin(s) * 1.4, 0, 0.25, 0.58); lerpRot(r.lArm, -Math.PI / 2 - Math.sin(s) * 1.4, 0, -0.25, 0.58); stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, ctx.special.colorMain);
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => { const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.45); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 58 : 34); }, 85 + i * 155));
    },
  },

  'Gigantic Blast': {
    id: 'Gigantic Blast', tag: 'SPHERE', chargeMs: 880, durationMs: 1460, signature: 'Chest-expanded twin-hand spiked meteor sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.14); lerpRot(r.lArm, -2.5, 0.1, -0.5, 0.3); lerpRot(r.rArm, -2.5, -0.1, 0.5, 0.3); }
      else { upright(0.32); lerpRot(r.lArm, -1.5, 0.2, 0.2, 0.5); lerpRot(r.rArm, -1.5, -0.2, -0.2, 0.5); }
      straightArms(); stance(0.24, 0.4, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, radius: 0.72, style: 'SPIKE_MINE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.8, 0.25), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.8, 0.25)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.1, radius: 2.2, isSphere: true, homing: 2.3, colorMain: ctx.special.colorMain }); }, ctx.chargeMs);
    },
  },

  'Super Strike': {
    id: 'Super Strike', tag: 'DRAGON', chargeMs: 100, durationMs: 740, signature: 'Golden meteor fist spear surge',
    pose: ({ r, p, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.14; r.hips.rotation.z = p * Math.PI * 3; lerpRot(r.rArm, -1.7, 0, 0, 0.55); },
    execute: (ctx) => {
      ctx.soundHeavy();
      const f = buildAuraAvatar({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, variant: 'GOLDEN_FIST', scale: 1.2 });
      ctx.registerFX(f, 0.74, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(1.9); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(56).add(new THREE.Vector3(0, 6.2, 0)), 62); } }, 30, 700);
    },
  },
};
