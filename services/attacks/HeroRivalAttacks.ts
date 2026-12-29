import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildBoltMesh, buildPillarDome } from './AttackVFXKit';

/**
 * Every single Piccolo, Krillin, Jiren, Hit, Toppo, Dyspo, Android 16/17/18,
 * Granolah, Kale, Caulifla, Kefla, and remaining shared roster attack written separately.
 */
export const HERO_RIVAL_ATTACKS: Record<string, UniqueAttackDef> = {
  // --- PICCOLO ---
  'Special Beam Cannon': {
    id: 'Special Beam Cannon', tag: 'BEAM', chargeMs: 720, durationMs: 2150, signature: 'Iconic two-finger forehead Makankosappo charge -> razor corkscrew laser drill',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        upright(0.06); lerpRot(r.spine, 0.08, -0.24, 0, 0.32);
        lerpRot(r.rArm, -2.18, 0.18, 0.16, 0.38); lerpRot(r.rForearm, -1.78, -0.32, 0, 0.38);
        lerpRot(r.lArm, -0.58, -0.24, -0.68, 0.32); lerpRot(r.lForearm, -1.15, 0, 0, 0.32);
      } else {
        upright(0.2); r.hips.position.z = 0.25; lerpRot(r.spine, 0.18, -0.35, 0, 0.5);
        lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.56); lerpRot(r.lArm, 0.65, 0, -0.65, 0.45); straightArms();
      }
      stance(0.2, 0.42, 0.32);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(53);
      const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, radius: 0.26, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.3, 1.56, 0.28), ctx.chargeMs / 1000, 0.72);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35); ctx.fov(68);
        const beam = buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, scale: ctx.special.scale, widthMult: 0.75, helixCount: 1, helixTurns: 16, helixRadius: 0.65, ringCount: 11 });
        ctx.attachBeam(beam, 1.46, 1450);
      }, ctx.chargeMs);
    },
  },

  'Apocalyptic Burst': {
    id: 'Apocalyptic Burst', tag: 'BEAM', chargeMs: 680, durationMs: 2150, signature: 'Orange Piccolo giant crossed-arm solar flare cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.lArm, -1.3, 0.5, 0.5, 0.35); lerpRot(r.rArm, -1.3, -0.5, -0.5, 0.35); }
      else { upright(0.34); lerpRot(r.lArm, -1.58, 0.28, 0.22, 0.52); lerpRot(r.rArm, -1.58, -0.28, -0.22, 0.52); straightArms(); }
      stance(0.28, 0.48, 0.36);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.85); ctx.attachBeam(buildCustomBeam({ colorMain: 0xff5a00, colorCore: 0xfacc15, scale: ctx.special.scale, widthMult: 1.75, helixCount: 2, hasForks: true, sparkCount: 26 }), 1.4, 1450); }, ctx.chargeMs); },
  },

  'Hellzone Grenade': {
    id: 'Hellzone Grenade', tag: 'VOLLEY', chargeMs: 620, durationMs: 1220, signature: 'Arms spread commanding 6 hovering ki orbs encircling target -> simultaneous inward snap!',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); straightArms();
      if (phase === 'PREP') { lerpRot(r.spine, -0.06, Math.sin(elapsedMs * 0.01) * 0.25, 0, 0.34); lerpRot(r.lArm, -0.95, -0.35, -1.2, 0.34); lerpRot(r.rArm, -0.95, 0.35, 1.2, 0.34); }
      else { lerpRot(r.lArm, -1.5, 0.6, 0.4, 0.52); lerpRot(r.rArm, -1.5, -0.6, -0.4, 0.52); }
      stance(0.22, 0.34, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      if (!ctx.target) return;
      const orbs: THREE.Group[] = [];
      for (let i = 0; i < 6; i++) {
        const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, radius: 0.44, style: 'SPIRIT' });
        const a = (i / 6) * Math.PI * 2;
        orb.position.copy(ctx.target.position).add(new THREE.Vector3(Math.cos(a) * 7.2, 1.4 + (i % 2) * 1.1, Math.sin(a) * 7.2));
        ctx.fxGroup.add(orb); orbs.push(orb);
        ctx.vanishBurst(orb.position.clone(), new THREE.Vector3(0, 1, 0), ctx.special.colorMain);
      }
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.2);
        orbs.forEach(orb => {
          ctx.fxGroup.remove(orb);
          const dir = ctx.target ? ctx.target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(orb.position).normalize() : ctx.aimDir();
          ctx.spawnProjectile({ mesh: orb, pos: orb.position.clone(), vel: dir.multiplyScalar(30), damage: ctx.special.damage / 6, life: 1.6, radius: 1.45, homing: 5.5, colorMain: ctx.special.colorMain });
        });
      }, ctx.chargeMs);
    },
  },

  'Light Grenade': {
    id: 'Light Grenade', tag: 'SPHERE', chargeMs: 900, durationMs: 1500, signature: 'Crossed thumbs flat over chest erupting blinding yellow sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.08); lerpRot(r.lArm, -1.3, 0.52, 0.45, 0.34); lerpRot(r.rArm, -1.3, -0.52, -0.45, 0.34); }
      else { upright(0.32); lerpRot(r.lArm, -1.55, 0.2, 0.2, 0.52); lerpRot(r.rArm, -1.55, -0.2, -0.2, 0.52); straightArms(); }
      stance(0.24, 0.42, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0xffffff, radius: 0.78, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.45, 0.78), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.55); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 1.45, 0.78)), vel: ctx.aimDir().multiplyScalar(33), damage: ctx.special.damage, life: 3.1, radius: 2.3, isSphere: true, homing: 2.4, colorMain: 0xfacc15 }); }, ctx.chargeMs);
    },
  },

  'Orange Core Sphere': {
    id: 'Orange Core Sphere', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Orange Piccolo blazing Dragon-Ball solar core hurled forward',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.14 : 0.34); lerpRot(r.lArm, phase === 'PREP' ? -2.7 : -1.5, 0.2, -0.4, 0.32); lerpRot(r.rArm, phase === 'PREP' ? -2.7 : -1.5, -0.2, 0.4, 0.32); straightArms(); stance(0.3, 0.44, 0.34); },
    execute: (ctx) => {
      ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: 0xff5a00, colorCore: 0xffe033, radius: 0.85, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.7); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.2, radius: 2.5, isSphere: true, homing: 2.6, colorMain: 0xff5a00 }); }, ctx.chargeMs);
    },
  },

  'Mystic Combination': { id: 'Mystic Combination', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Namekian chop -> stretchy clothesline -> chest laser snap', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.18); lerpRot(r.rArm, p < 0.5 ? -1.6 : -2.4, 0, 0.35, 0.55); stance(0.22, 0.4, 0.28); }, execute: (ctx) => { ctx.snapToTarget(-2.5, 0, 0, 0x84cc16); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.5); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 95 + i * 190)); } },
  'Namekian Blitz': { id: 'Namekian Blitz', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Golden Namekian instant vanish elbow-to-heel combo', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.22); lerpRot(r.rLeg, p > 0.5 ? -2.2 : 0.2, 0, 0, 0.58); lerpRot(r.rArm, p <= 0.5 ? -1.8 : 0.3, -0.5, 0.6, 0.55); stance(0.22, 0.4, 0.28); }, execute: (ctx) => { [0, 1, 2].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.2, i * 1.4, 0xfacc15); const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.5); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, -8, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 60 : 34); }, 90 + i * 185)); } },
  'Giant Titan Rush': { id: 'Giant Titan Rush', tag: 'RUSH', chargeMs: 90, durationMs: 840, signature: 'Orange Piccolo towering haymaker -> two-hand ground crater spike', pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? 0.22 : 0.6); lerpRot(r.rArm, p < 0.5 ? -1.6 : -0.5, 0, 0.5, 0.55); lerpRot(r.lArm, p >= 0.5 ? -0.5 : 0.3, 0, -0.5, 0.55); stance(0.32, 0.48, 0.36); }, execute: (ctx) => { ctx.snapToTarget(-2.6, 0, 0, 0xff8c00); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 2.2 : 0.8); if (ctx.target && fin) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xff5a00); ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, -12, 0)) : new THREE.Vector3(0, 2.0, 0), fin ? 64 : 38); }, 105 + i * 205)); } },

  'Fierce Demon Cannon': {
    id: 'Fierce Demon Cannon', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Golden-violet demon skull spear lunge',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; lerpRot(r.rArm, -1.65, 0, 0, 0.55); },
    execute: (ctx) => { ctx.soundBeam(); const s = buildAuraAvatar({ colorMain: 0xfacc15, colorCore: 0xa855f7, variant: 'DEMON_SKULL', scale: 1.25 }); ctx.registerFX(s, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6.2, 0)), 62); } }, 30, 720); },
  },

  'Dragon Shenron Fist': {
    id: 'Dragon Shenron Fist', tag: 'DRAGON', chargeMs: 100, durationMs: 780, signature: 'Orange Piccolo blazing amber Shenron dragon fist punch',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.12; r.hips.rotation.z = 0; lerpRot(r.rArm, -Math.PI / 2 - 0.1, 0, 0, 0.56); lerpRot(r.lArm, 1.28, 0, -0.32, 0.45); },
    execute: (ctx) => { ctx.soundBeam(); ctx.fov(74); const d = buildAuraAvatar({ colorMain: 0xff7b00, colorCore: 0xffe033, variant: 'EASTERN_DRAGON', scale: 1.4 }); ctx.registerFX(d, 0.78, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 9); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.hitstop(0.14); ctx.shake(2.35); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff7b00); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 7.5, 0)), 66); } }, 30, 740); },
  },

  // --- JIREN ---
  'Power Impact': {
    id: 'Power Impact', tag: 'BEAM', chargeMs: 680, durationMs: 2080, signature: 'Stoic single-palm glare pushing colossal scarlet shock-wave pillar',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? 0.04 : 0.22); straightArms(); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.48); lerpRot(r.lArm, 0.35, 0, -0.45, 0.35); stance(0.26, 0.42, 0.3); },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.65); ctx.attachBeam(buildCustomBeam({ colorMain: 0xff4500, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.55, ringShape: 'HEX', sparkCount: 24, hasForks: true }), 1.32, 1380); }, ctx.chargeMs); },
  },

  'Omega Magnetron': {
    id: 'Omega Magnetron', tag: 'BEAM', chargeMs: 620, durationMs: 2150, signature: 'Full Power Jiren blazing crossed-arm crimson-obsidian cataclysm wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.lArm, -1.2, 0.4, 0.4, 0.36); lerpRot(r.rArm, -1.2, -0.4, -0.4, 0.36); }
      else { upright(0.32); lerpRot(r.lArm, -1.6, 0.25, 0.22, 0.52); lerpRot(r.rArm, -1.6, -0.25, -0.22, 0.52); straightArms(); }
      stance(0.32, 0.5, 0.38);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.fov(49); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(2.15); ctx.fov(74); ctx.attachBeam(buildCustomBeam({ colorMain: 0xff4500, colorCore: 0x111111, scale: ctx.special.scale, widthMult: 1.9, helixCount: 3, hasForks: true, sparkCount: 32 }), 1.38, 1500); }, ctx.chargeMs); },
  },

  'Glare Combination': {
    id: 'Glare Combination', tag: 'RUSH', chargeMs: 80, durationMs: 840, signature: 'Silent folded-arms invisible eye-glare barrage exploding on turn-away',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      upright(0.06);
      if (p < 0.72) { lerpRot(r.lArm, -0.95, 0.45, -0.35, 0.36); lerpRot(r.rArm, -0.95, -0.45, 0.35, 0.36); }
      else { lerpRot(r.spine, 0.08, -1.2, 0, 0.45); }
      stance(0.24, 0.34, 0.26);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 2.0 : 0.55);
        if (ctx.target) ctx.impact(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff2a2a, fin);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.44 : 0.18), fin ? ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.3, 0), fin ? 64 : 36);
      }, 100 + i * 165));
    },
  },

  'Full-Power Barrage': { id: 'Full-Power Barrage', tag: 'RUSH', chargeMs: 80, durationMs: 860, signature: 'Relentless Pride Trooper crimson shock-fist storm', pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => { const s = Math.sin(elapsedMs * 0.06); upright(0.32); straightArms(); lerpRot(r.lArm, -1.62, 0, s > 0 ? -0.1 : -0.4, 0.62); lerpRot(r.rArm, -1.62, 0, s < 0 ? 0.1 : 0.4, 0.62); stance(0.3, 0.5, 0.38); }, execute: (ctx) => { ctx.snapToTarget(-2.5, 0, 0, 0xff2a2a); [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => { const fin = i === 4; ctx.soundHit(fin); ctx.shake(fin ? 2.0 : 0.48); ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.16), fin ? ctx.aimDir().multiplyScalar(60).add(new THREE.Vector3(0, 6.2, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 64 : 34); }, 80 + i * 125)); } },

  'Heat Magnetron': {
    id: 'Heat Magnetron', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Blazing black-core magma orb raised stoically over shoulder',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.06 : 0.28); lerpRot(r.rArm, phase === 'PREP' ? -2.95 : -1.52, 0, 0.16, 0.32); straightArms(); stance(0.28, 0.4, 0.3); },
    execute: (ctx) => { ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: 0xff4500, colorCore: 0x1a0000, radius: 0.82, style: 'VOID_DEATH', ringCount: 3 }); ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale); ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.3, radius: 2.4, isSphere: true, homing: 2.8, colorMain: 0xff4500 }); }, ctx.chargeMs); },
  },

  'Blazing Sun Sphere': {
    id: 'Blazing Sun Sphere', tag: 'SPHERE', chargeMs: 940, durationMs: 1580, signature: 'Full Power Jiren miniature red-gold sun shattering horizon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.14 : 0.34); lerpRot(r.lArm, phase === 'PREP' ? -2.85 : -1.48, 0.2, -0.5, 0.3); lerpRot(r.rArm, phase === 'PREP' ? -2.85 : -1.48, -0.2, 0.5, 0.3); straightArms(); stance(0.32, 0.48, 0.36); },
    execute: (ctx) => { ctx.soundCharge(); ctx.fov(74); const orb = buildCustomSphere({ colorMain: 0xff4500, colorCore: 0xffe033, radius: 0.94, style: 'SOLAR_FLARE', accentColor: 0xffe033 }); ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.1, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1); ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(2.0); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.1, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.5, radius: 2.8, isSphere: true, homing: 2.8, colorMain: 0xff4500 }); }, ctx.chargeMs); },
  },

  'Overheat Strike': { id: 'Overheat Strike', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Crimson comet single-fist powerhouse charge', pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.08; lerpRot(r.rArm, -1.68, 0, 0, 0.55); }, execute: (ctx) => { ctx.soundHeavy(); const f = buildAuraAvatar({ colorMain: 0xff3b00, colorCore: 0xffffff, variant: 'GOLDEN_FIST', scale: 1.4 }); ctx.registerFX(f, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(47)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.2); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 7, 0)), 66); } }, 30, 720); } },
  'Absolute Pride Fist': { id: 'Absolute Pride Fist', tag: 'DRAGON', chargeMs: 90, durationMs: 800, signature: 'Blazing magma phoenix-fist bursting through defense', pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.06; lerpRot(r.rArm, -1.7, 0, 0, 0.56); }, execute: (ctx) => { ctx.slowMo(0.45, 0.32); ctx.soundBeam(); const p = buildAuraAvatar({ colorMain: 0xff3b00, colorCore: 0xffe033, variant: 'PHOENIX', scale: 1.45 }); ctx.registerFX(p, 0.8, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(50)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.3) { hit = true; ctx.soundHit(true); ctx.hitstop(0.16); ctx.shake(2.5); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff4500); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(68).add(new THREE.Vector3(0, 8, 0)), 68); } }, 30, 760); } },

  // --- HIT / TOPPO / DYSPO / GRANOLAH ---
  'HIT Rush': {
    id: 'HIT Rush', tag: 'RUSH', chargeMs: 80, durationMs: 860, signature: 'Iconic Time-Skip frozen world 4-corner phantom assassin strikes + cool turn-away',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const b = Math.floor(elapsedMs / 150) % 3; upright(0.12); straightArms();
      if (b < 2) { lerpRot(r.spine, 0.14, b === 0 ? 0.55 : -0.55, 0, 0.56); lerpRot(r.rArm, b === 0 ? -1.62 : 0.25, 0.1, 0.18, 0.58); lerpRot(r.lArm, b === 1 ? -1.62 : 0.25, -0.1, -0.18, 0.58); }
      else { lerpRot(r.spine, -0.06, -1.0, 0, 0.45); lerpRot(r.lArm, 0.25, 0, -0.3, 0.4); lerpRot(r.rArm, 0.25, 0, 0.3, 0.4); }
      stance(0.16, 0.28, 0.18);
    },
    execute: (ctx) => {
      ctx.slowMo(0.22, 0.65); ctx.soundVanish(); ctx.callout('TIME-SKIP!', '#c084fc', 0.95);
      const ring = buildPillarDome(ctx.char.position.clone(), 0xa855f7, 0xffffff, 2.0, 6);
      ctx.registerFX(ring, 0.55, (o, _dt, a, l) => { o.scale.setScalar(1 + a * 6); o.children.forEach(c => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - a / l) * 0.55); });
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.5, 0, i * Math.PI * 0.5, 0xa855f7);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.4);
        if (ctx.target) ctx.impact(ctx.target.position.clone().add(new THREE.Vector3(0, 1.15, 0)), 0xa855f7, fin);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.2, 0), fin ? 62 : 36);
      }, 110 + i * 135));
    },
  },

  'Justice Flash': { id: 'Justice Flash', tag: 'VOLLEY', chargeMs: 260, durationMs: 1020, signature: 'Toppo rapid-fire Pride Trooper fingertip crimson blast stream', pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => { upright(0.14); straightArms(); lerpRot(r.rArm, -1.6 + Math.sin(elapsedMs * 0.04) * 0.16, 0, 0.15, 0.5); stance(0.28, 0.42, 0.3); }, execute: (ctx) => { for (let i = 0; i < 6; i++) ctx.schedule(() => { ctx.soundLight(); const b = buildBoltMesh(0xef4444, 0xffffff, 'LASER'); const sp = ctx.char.position.clone().add(new THREE.Vector3((i % 2 === 0 ? -0.4 : 0.4), 1.4, 1.0)); ctx.spawnProjectile({ mesh: b, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(54), damage: ctx.special.damage / 6, life: 1.5, radius: 1.2, homing: 2.5, colorMain: 0xef4444 }); }, 200 + i * 110); } },
  'Justice Crusher': { id: 'Justice Crusher', tag: 'BEAM', chargeMs: 560, durationMs: 1920, signature: 'Dyspo supersonic magenta streak beam', pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? 0.14 : 0.28); straightArms(); lerpRot(r.rArm, -1.62, 0, 0.08, 0.54); stance(0.18, 0.34, 0.24); }, execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.3); ctx.attachBeam(buildCustomBeam({ colorMain: 0xa855f7, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 0.9, helixCount: 1, sparkCount: 22 }), 1.28, 1280); }, ctx.chargeMs); } },
  'Circle Flash': { id: 'Circle Flash', tag: 'VOLLEY', chargeMs: 180, durationMs: 920, signature: 'Dyspo throwing 4 spinning purple ring-blades', pose: ({ r, p, lerpRot, upright, stance }) => { r.hips.rotation.y = p * Math.PI * 3; upright(0.16); lerpRot(r.rArm, -1.55, 0.2, 0.5, 0.54); stance(0.18, 0.32, 0.22); }, execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.soundLight(); const d = buildBoltMesh(0xc026d3, 0xffffff, 'RING_DISK'); const sp = ctx.char.position.clone().add(new THREE.Vector3(0, 1.35, 1.0)); ctx.spawnProjectile({ mesh: d, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(58), damage: ctx.special.damage / 4, life: 1.5, radius: 1.4, homing: 4.0, colorMain: 0xc026d3 }); }, 140 + i * 140)); } },
  'Hakai Surge': { id: 'Hakai Surge', tag: 'DRAGON', chargeMs: 110, durationMs: 780, signature: 'Toppo Destroyer cloak enveloping purple Hakai ram', pose: ({ r, lerpRot, straightArms, upright, stance }) => { upright(0.38); straightArms(); lerpRot(r.lArm, -1.55, 0, -0.35, 0.5); lerpRot(r.rArm, -1.55, 0, 0.35, 0.5); stance(0.3, 0.46, 0.36); }, execute: (ctx) => { const s = buildCustomSphere({ colorMain: 0xa855f7, colorCore: 0x090012, radius: 1.65, style: 'HAKAI_CUBES' }); ctx.registerFX(s, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.rotation.y += 0.2; }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(42)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.2); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 6.5, 0)), 64); } }, 30, 740); } },
  'Hakai Beam': { id: 'Hakai Beam', tag: 'BEAM', chargeMs: 620, durationMs: 2100, signature: 'God of Destruction Toppo outstretched-palm void cube laser', pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? 0.04 : 0.28); straightArms(); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.48); stance(0.3, 0.46, 0.34); }, execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.85); ctx.attachBeam(buildCustomBeam({ colorMain: 0xa855f7, colorCore: 0x090012, scale: ctx.special.scale, widthMult: 1.65, ringShape: 'SQUARE', helixCount: 2, hasForks: true }), 1.38, 1420); }, ctx.chargeMs); } },
  'Snipe Shot': { id: 'Snipe Shot', tag: 'SNIPE', chargeMs: 360, durationMs: 1120, signature: 'Granolah crouched red-eye sniper lock firing razor emerald needle', pose: ({ r, lerpRot, upright, stance, straightArms }) => { upright(0.18); straightArms(); lerpRot(r.spine, 0.2, -0.45, 0, 0.45); lerpRot(r.rArm, -1.62, 0, 0.04, 0.56); lerpRot(r.lArm, -1.62, 0.25, -0.1, 0.5); stance(0.22, 0.52, 0.4); }, execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.1); const bolt = buildBoltMesh(0x10b981, 0xffffff, 'SPEAR'); const sp = ctx.char.position.clone().add(new THREE.Vector3(0, 1.4, 1.0)); ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(78), damage: ctx.special.damage, life: 1.5, radius: 1.35, homing: 4.5, colorMain: 0x10b981 }); }, ctx.chargeMs); } },

  // --- REMAINING ROSTER RUSHES & FALLBACK FORM MOVES ---
  'KRILLIN Rush': { id: 'KRILLIN Rush', tag: 'VOLLEY', chargeMs: 160, durationMs: 920, signature: 'Twin golden Destructo Disc spinning overhead throw', pose: ({ r, p, lerpRot, upright, stance, straightArms }) => { upright(p < 0.5 ? -0.1 : 0.28); straightArms(); lerpRot(r.rArm, p < 0.5 ? -2.95 : -1.4, 0, 0.25, 0.5); stance(0.16, 0.3, 0.22); }, execute: (ctx) => { [0, 1].forEach(i => ctx.schedule(() => { ctx.soundLight(); const d = buildBoltMesh(0xfacc15, 0xffffff, 'RING_DISK'); const sp = ctx.char.position.clone().add(new THREE.Vector3(0, 2.2, 0.8)); ctx.spawnProjectile({ mesh: d, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(48), damage: ctx.special.damage / 2, life: 1.8, radius: 1.5, homing: 4.2, colorMain: 0xfacc15 }); }, 160 + i * 240)); } },
  'ANDROID 16 Rush': { id: 'ANDROID 16 Rush', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'Rocket-fist straight launch -> bearhug suplex slam', pose: ({ r, lerpRot, straightArms, upright, stance }) => { upright(0.28); straightArms(); lerpRot(r.lArm, -1.62, 0, -0.15, 0.52); lerpRot(r.rArm, -1.62, 0, 0.15, 0.52); stance(0.3, 0.44, 0.32); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0x22c55e); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(1.9); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, -10, 0)), 62); }, 250); } },
  'ANDROID 17 Rush': { id: 'ANDROID 17 Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Emerald barrier-dash straight into acrobatic flip-kick', pose: ({ r, p, lerpRot, upright, stance }) => { if (p > 0.55) r.hips.rotation.x = -(p - 0.55) * Math.PI * 4; upright(0.18); lerpRot(r.rArm, -1.6, 0, 0.2, 0.54); stance(0.18, 0.34, 0.24); }, execute: (ctx) => { const sh = buildCustomSphere({ colorMain: 0x22c55e, colorCore: 0xffffff, radius: 1.35, style: 'PLASMA_ATOM' }); ctx.registerFX(sh, 0.42, (o) => o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0))); ctx.snapToTarget(-2.4, 0, 0, 0x22c55e); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 6.5, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 58 : 34); }, 100 + i * 190)); } },
  'ANDROID 18 Rush': { id: 'ANDROID 18 Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Crisp high-heel roundhouse -> double-palm blue blast', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.16); if (p < 0.55) lerpRot(r.rLeg, -2.2, 0, -0.35, 0.58); else { lerpRot(r.lArm, -1.6, 0, -0.15, 0.56); lerpRot(r.rArm, -1.6, 0, 0.15, 0.56); } stance(0.16, 0.32, 0.22); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0x38bdf8); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 58 : 34); }, 95 + i * 185)); } },
  'TOPPO Rush': { id: 'TOPPO Rush', tag: 'RUSH', chargeMs: 90, durationMs: 840, signature: 'Justice Tornado lariat spin slam', pose: ({ r, p, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.y = p * Math.PI * 6; lerpRot(r.lArm, -1.55, 0, -1.35, 0.55); lerpRot(r.rArm, -1.55, 0, 1.35, 0.55); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xef4444); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.9 : 0.6); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 1.0, 0), fin ? 62 : 36); }, 100 + i * 195)); } },
  'DYSPO Rush': { id: 'DYSPO Rush', tag: 'RUSH', chargeMs: 60, durationMs: 780, signature: 'Supersonic magenta streak zig-zag kick blitz', pose: ({ r, elapsedMs, lerpRot, upright, stance }) => { const b = Math.floor(elapsedMs / 120) % 4; upright(0.28); lerpRot(r.rLeg, b % 2 === 0 ? -2.2 : 0.3, 0, -0.3, 0.62); lerpRot(r.lLeg, b % 2 === 1 ? -2.2 : 0.3, 0, 0.3, 0.62); stance(0.16, 0.3, 0.2); }, execute: (ctx) => { [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.2, i * 1.5, 0xa855f7); const fin = i === 4; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.16), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 58 : 32); }, 70 + i * 115)); } },
  'GRANOLAH Rush': { id: 'GRANOLAH Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Pressure-point palm strike -> point-blank emerald snipe shot', pose: ({ r, p, lerpRot, upright, stance, straightArms }) => { upright(0.16); straightArms(); lerpRot(r.rArm, -1.62, p < 0.6 ? -0.3 : 0.04, 0.08, 0.56); stance(0.18, 0.36, 0.26); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0x10b981); ctx.schedule(() => { ctx.soundHit(false); ctx.dealDamage(ctx.special.damage * 0.4, new THREE.Vector3(0, 0.4, 0), 40); }, 120); ctx.schedule(() => { ctx.soundBeam(); ctx.soundHit(true); ctx.shake(1.7); ctx.dealDamage(ctx.special.damage * 0.6, ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 5, 0)), 60); }, 420); } },
  'KALE Rush': { id: 'KALE Rush', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'Berserk emerald double-hammer smash', pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? -0.15 : 0.55); lerpRot(r.lArm, p < 0.5 ? -2.7 : -0.5, 0, -0.4, 0.55); lerpRot(r.rArm, p < 0.5 ? -2.7 : -0.5, 0, 0.4, 0.55); stance(0.28, 0.44, 0.36); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0x22c55e); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, -10, 0)), 62); }, 250); } },
  'CAULIFLA Rush': { id: 'CAULIFLA Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Rebellious tomboy jab-cross-roundhouse flurry', pose: ({ r, elapsedMs, lerpRot, upright, stance }) => { const b = Math.floor(elapsedMs / 170) % 3; upright(0.2); lerpRot(r.rArm, b === 0 ? -1.62 : 0.3, 0, 0.25, 0.56); lerpRot(r.lArm, b === 1 ? -1.62 : 0.3, 0, -0.25, 0.56); lerpRot(r.rLeg, b === 2 ? -2.1 : 0.2, 0, -0.3, 0.58); stance(0.2, 0.38, 0.28); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0xff69b4); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 90 + i * 185)); } },
  'KEFLA Rush': { id: 'KEFLA Rush', tag: 'RUSH', chargeMs: 80, durationMs: 840, signature: 'Agile green-pink spinning crescent energy blitz', pose: ({ r, p, lerpRot, upright, stance }) => { r.hips.rotation.y = p * Math.PI * 5; upright(0.18); lerpRot(r.rLeg, -2.15, 0, -0.3, 0.58); lerpRot(r.lArm, -1.6, 0, -0.3, 0.5); stance(0.18, 0.34, 0.26); }, execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.3, i * 1.4, 0x22c55e); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.5); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6.5, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 62 : 34); }, 80 + i * 150)); } },

  // Shared default-roster finishers
  'Super Energy Orb': { id: 'Super Energy Orb', tag: 'SPHERE', chargeMs: 920, durationMs: 1480, signature: 'Dual-palm elevated plasma atom sphere throw', pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.08 : 0.3); lerpRot(r.lArm, phase === 'PREP' ? -2.6 : -1.5, 0.2, -0.3, 0.34); lerpRot(r.rArm, phase === 'PREP' ? -2.6 : -1.5, -0.2, 0.3, 0.34); straightArms(); stance(0.2, 0.34, 0.24); }, execute: (ctx) => { ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, radius: 0.68, style: 'PLASMA_ATOM' }); ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.9, 0.2), ctx.chargeMs / 1000, ctx.special.scale); ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.9, 0.2)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.1, radius: 2.1, isSphere: true, homing: 2.4, colorMain: ctx.special.colorMain }); }, ctx.chargeMs); } },
  'Ultimate Impact': { id: 'Ultimate Impact', tag: 'DRAGON', chargeMs: 100, durationMs: 740, signature: 'Heavy sonic comet punch smashing through center', pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; lerpRot(r.rArm, -1.68, 0, 0, 0.55); }, execute: (ctx) => { ctx.soundHeavy(); const f = buildAuraAvatar({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, variant: 'METEOR_COMET', scale: 1.2 }); ctx.registerFX(f, 0.74, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(1.95); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6.2, 0)), 62); } }, 30, 700); } },
  'Full-Power Wave': { id: 'Full-Power Wave', tag: 'BEAM', chargeMs: 620, durationMs: 2050, signature: 'Wide braced double-palm full-power blast wave', pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.06 : 0.3); lerpRot(r.lArm, -1.56, 0.3, 0.25, 0.48); lerpRot(r.rArm, -1.56, -0.3, -0.25, 0.48); straightArms(); stance(0.24, 0.46, 0.32); }, execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.6); ctx.attachBeam(buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.62, ringShape: 'HEX', sparkCount: 22 }), 1.3, 1400); }, ctx.chargeMs); } },
  'Hyper Blitz': { id: 'Hyper Blitz', tag: 'RUSH', chargeMs: 70, durationMs: 800, signature: '4-angle supersonic blink-punch blitz', pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => { const b = Math.floor(elapsedMs / 150) % 4; upright(0.25); straightArms(); lerpRot(r.rArm, b % 2 === 0 ? -1.62 : 0.3, 0, 0.2, 0.6); lerpRot(r.lArm, b % 2 === 1 ? -1.62 : 0.3, 0, -0.2, 0.6); stance(0.2, 0.38, 0.28); }, execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.2, i * 1.4, ctx.special.colorMain); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.8 : 0.48); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6.2, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 62 : 34); }, 80 + i * 150)); } },
  'Cataclysm Orb': { id: 'Cataclysm Orb', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Dark-core orbiting prism cataclysm sphere', pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.1 : 0.32); lerpRot(r.lArm, phase === 'PREP' ? -2.8 : -1.5, 0.2, -0.4, 0.32); lerpRot(r.rArm, phase === 'PREP' ? -2.8 : -1.5, -0.2, 0.4, 0.32); straightArms(); stance(0.24, 0.38, 0.28); }, execute: (ctx) => { ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: ctx.special.colorMain, colorCore: 0x111111, radius: 0.82, style: 'VOID_DEATH', ringCount: 3 }); ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale); ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.3, radius: 2.4, isSphere: true, homing: 2.8, colorMain: ctx.special.colorMain }); }, ctx.chargeMs); } },
  'Apex Dragon': { id: 'Apex Dragon', tag: 'DRAGON', chargeMs: 90, durationMs: 780, signature: 'Apex eastern dragon spiraling straight through arena', pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -Math.PI / 2 - 0.1, 0, 0, 0.56); lerpRot(r.lArm, 1.28, 0, -0.32, 0.45); }, execute: (ctx) => { ctx.soundBeam(); ctx.fov(74); const d = buildAuraAvatar({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, variant: 'EASTERN_DRAGON', scale: 1.32 }); ctx.registerFX(d, 0.78, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 10); }); const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(47)); let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.2); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), ctx.special.colorMain); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 7.2, 0)), 66); } }, 30, 740); } },
};
