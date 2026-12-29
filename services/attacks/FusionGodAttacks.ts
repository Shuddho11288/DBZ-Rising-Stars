import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildWeaponMesh, buildSlashRibbon, buildBoltMesh } from './AttackVFXKit';

/**
 * Every single Gogeta, Vegito, Goku Black, Zamasu, Fused Zamasu, Beerus, and Whis
 * attack written separately with distinct celestial/blade/rainbow/divine VFX and poses.
 */
export const FUSION_GOD_ATTACKS: Record<string, UniqueAttackDef> = {
  // --- GOGETA ---
  'Big Bang Kamehameha': {
    id: 'Big Bang Kamehameha', tag: 'BEAM', chargeMs: 660, durationMs: 2150, signature: 'Signature forward straight-palm fusion sphere exploding into wide cyan cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.1); lerpRot(r.spine, 0.14, 0, 0, 0.36); lerpRot(r.lArm, -1.56, 0.25, 0.22, 0.38); lerpRot(r.rArm, -1.56, -0.25, -0.22, 0.38); }
      else { upright(0.28); r.hips.position.z = 0.28; lerpRot(r.spine, 0.34, 0, 0, 0.5); lerpRot(r.lArm, -1.58, 0.16, 0.16, 0.54); lerpRot(r.rArm, -1.58, -0.16, -0.16, 0.54); }
      straightArms(); stance(0.24, 0.48, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(52);
      const orb = buildCustomSphere({ colorMain: 0x00e5ff, colorCore: 0xffffff, radius: 0.56, style: 'PLASMA_ATOM' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 1.32, 0.85), ctx.chargeMs / 1000, 0.95);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.7); ctx.fov(72);
        const beam = buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: ctx.special.colorCore, scale: ctx.special.scale, widthMult: 1.65, helixCount: 2, ringShape: 'HEX', sparkCount: 24 });
        ctx.attachBeam(beam, 1.3, 1440);
      }, ctx.chargeMs);
    },
  },

  'Full-Force Kamehameha': {
    id: 'Full-Force Kamehameha', tag: 'BEAM', chargeMs: 580, durationMs: 2150, signature: 'Gogeta Blue skyward roar -> earth-shattering rainbow-cyan laser',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.spine, -0.16, -0.78, 0, 0.38); lerpRot(r.lArm, -0.5, 0.78, 0.95, 0.38); lerpRot(r.rArm, -0.5, -0.78, -0.95, 0.38); }
      else { upright(0.32); r.hips.position.z = 0.34; lerpRot(r.lArm, -1.6, 0.45, 0.42, 0.54); lerpRot(r.rArm, -1.6, -0.45, -0.42, 0.54); straightArms(); }
      stance(0.24, 0.54, 0.34);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(50);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.95); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.85, helixCount: 3, helixTurns: 11, ringShape: 'HEX', hasForks: true, sparkCount: 32 });
        ctx.attachBeam(beam, 1.32, 1520);
      }, ctx.chargeMs);
    },
  },

  'Stardust Breaker': {
    id: 'Stardust Breaker', tag: 'SPHERE', chargeMs: 880, durationMs: 1480, signature: 'Graceful high-raised palm balancing shimmering rainbow prism crystal',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.06); lerpRot(r.spine, -0.1, -0.25, 0, 0.3); lerpRot(r.rArm, -2.4, 0.15, 0.42, 0.34); lerpRot(r.lArm, 0.2, 0, -0.35, 0.28); }
      else { upright(0.22); lerpRot(r.spine, 0.25, 0.5, 0, 0.46); lerpRot(r.rArm, -1.52, -0.18, 0, 0.5); straightArms(); }
      stance(0.18, 0.32, 0.22);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xf0abfc, colorCore: 0xffffff, radius: 0.62, style: 'PRISM_STARDUST', orbitCount: 8 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.55, 2.35, 0.22), ctx.chargeMs / 1000, ctx.special.scale * 0.9);
      ctx.schedule(() => {
        ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35);
        ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.55, 2.35, 0.22)), vel: ctx.aimDir().multiplyScalar(38), damage: ctx.special.damage, life: 3.0, radius: 2.1, isSphere: true, homing: 3.2, colorMain: 0xf0abfc });
      }, ctx.chargeMs);
    },
  },

  'Meteor Explosion': {
    id: 'Meteor Explosion', tag: 'BURST', chargeMs: 600, durationMs: 1320, signature: 'Gogeta Blue skyward-palm pillar erupting into giant prismatic dome',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.lArm, -1.8, 0, -0.8, 0.35); lerpRot(r.rArm, -1.8, 0, 0.8, 0.35); }
      else { upright(-0.24); lerpRot(r.lArm, -2.95, 0, -0.35, 0.5); lerpRot(r.rArm, -2.95, 0, 0.35, 0.5); straightArms(); }
      stance(0.24, 0.34, 0.28);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.soundHeavy(); ctx.shake(2.4);
        ctx.explosion(ctx.char.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xf0abfc);
        ctx.sonicRing(ctx.char.position.clone().add(new THREE.Vector3(0, 1.2, 0)), new THREE.Vector3(0, 1, 0), 0x38bdf8, 2.8);
        if (ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 22) {
          ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(62).add(new THREE.Vector3(0, 10, 0)), 72);
        }
      }, ctx.chargeMs);
    },
  },

  'Punisher Drive': {
    id: 'Punisher Drive', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Backflip dodge -> soaring bicycle-kick-to-elbow combo',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      if (p < 0.4) r.hips.rotation.x = -p * Math.PI * 3.5;
      else { upright(0.28); lerpRot(r.rArm, -1.65, -0.6, 0.7, 0.58); lerpRot(r.rLeg, -2.0, 0, -0.25, 0.55); }
      stance(0.18, 0.34, 0.24);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.3, i * 1.1, 0xe2e8f0);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.48);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 60 : 34);
      }, 85 + i * 155));
    },
  },

  'Punisher Rush': {
    id: 'Punisher Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Super Gogeta dazzling knee-kick-backfist blink dance',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 160) % 4; upright(0.18);
      r.hips.rotation.y = b * 1.5; lerpRot(r.rLeg, b % 2 === 0 ? -2.0 : 0.2, 0, -0.25, 0.58); lerpRot(r.rArm, b % 2 === 1 ? -1.6 : 0.2, 0, 0.35, 0.58); stance(0.18, 0.34, 0.24);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.2, i * 1.4, 0xffd700);
        const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.75 : 0.5);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 6.5, 0)) : new THREE.Vector3(0, 0.7, 0), fin ? 62 : 34);
      }, 85 + i * 150));
    },
  },

  'Stardust Fall': {
    id: 'Stardust Fall', tag: 'VOLLEY', chargeMs: 120, durationMs: 920, signature: 'Gogeta Blue skyward somersault raining 7 homing rainbow shards',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      r.hips.rotation.x = p * Math.PI * 2; upright(0.1);
      lerpRot(r.lArm, -1.6, -0.4, -0.8, 0.48); lerpRot(r.rArm, -1.6, 0.4, 0.8, 0.48); stance(0.16, 0.28, 0.22);
    },
    execute: (ctx) => {
      const colors = [0x38bdf8, 0xf0abfc, 0xfde047, 0x4ade80, 0xfb7185, 0xc084fc, 0xffffff];
      colors.forEach((col, i) => ctx.schedule(() => {
        ctx.soundLight();
        const shard = buildBoltMesh(col, 0xffffff, 'NEEDLE');
        const off = new THREE.Vector3((i - 3) * 0.9, 2.8 + Math.sin(i) * 0.6, -0.5);
        const spawn = ctx.char.position.clone().add(off);
        ctx.spawnProjectile({ mesh: shard, pos: spawn, vel: ctx.aimDir(spawn).multiplyScalar(46), damage: ctx.special.damage / 7, life: 1.7, radius: 1.25, homing: 4.8, colorMain: col });
      }, 80 + i * 85));
    },
  },

  'Soul Punisher': {
    id: 'Soul Punisher', tag: 'DRAGON', chargeMs: 100, durationMs: 780, signature: 'High-spin rainbow phoenix surge straight through opponent',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.7, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(72);
      const p = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xf0abfc, variant: 'PHOENIX', scale: 1.25 });
      ctx.registerFX(p, 0.78, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.1); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xf0abfc); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 7, 0)), 64); } }, 30, 720);
    },
  },

  'Golden Soul Strike': {
    id: 'Golden Soul Strike', tag: 'DRAGON', chargeMs: 100, durationMs: 780, signature: 'Golden rainbow stardust serpent pierce',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.12; r.hips.rotation.z = 0; lerpRot(r.lArm, -1.7, 0, 0, 0.55); lerpRot(r.rArm, 1.25, 0, 0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam();
      const s = buildAuraAvatar({ colorMain: 0xffd700, colorCore: 0xf0abfc, variant: 'SERPENT', scale: 1.28 });
      ctx.registerFX(s, 0.78, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 11); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.1); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(62).add(new THREE.Vector3(0, 7, 0)), 64); } }, 30, 740);
    },
  },

  'God Punisher Dragon': {
    id: 'God Punisher Dragon', tag: 'DRAGON', chargeMs: 90, durationMs: 800, signature: 'Gogeta Blue colossal cyan-prism eastern dragon strike',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.08; r.hips.rotation.z = 0; lerpRot(r.rArm, -Math.PI / 2 - 0.1, 0, 0, 0.56); lerpRot(r.lArm, 1.28, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.slowMo(0.45, 0.35); ctx.soundBeam(); ctx.fov(74);
      const d = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xffffff, variant: 'EASTERN_DRAGON', scale: 1.38 });
      ctx.registerFX(d, 0.8, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 12); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(50));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.hitstop(0.15); ctx.shake(2.4); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x00e5ff); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(68).add(new THREE.Vector3(0, 8, 0)), 68); } }, 30, 760);
    },
  },

  // --- VEGITO ---
  'Spirit Kamehameha': {
    id: 'Spirit Kamehameha', tag: 'BEAM', chargeMs: 660, durationMs: 2050, signature: 'Cocky cross-hip pull -> razor-sharp cyan energy spear beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.08); lerpRot(r.spine, 0.1, -0.78, 0, 0.36); lerpRot(r.lArm, -0.5, 0.7, 0.88, 0.36); lerpRot(r.rArm, -0.5, -0.7, -0.88, 0.36); }
      else { upright(0.26); lerpRot(r.lArm, -1.58, 0.4, 0.4, 0.5); lerpRot(r.rArm, -1.58, -0.4, -0.4, 0.5); straightArms(); }
      stance(0.22, 0.46, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.4); ctx.attachBeam(buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffffff, scale: ctx.special.scale, helixCount: 1, ringShape: 'DIAMOND', ringCount: 11 }), 1.28, 1380); }, ctx.chargeMs);
    },
  },

  'Final Kamehameha': {
    id: 'Final Kamehameha', tag: 'BEAM', chargeMs: 620, durationMs: 2250, signature: 'Vegito Blue T-pose Final Flash transitioning into hip Kamehameha -> titanic gold-cyan beam',
    pose: ({ r, phase, p, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') {
        if (p < 0.5) { upright(0.04); lerpRot(r.lArm, -0.4, 0, -1.65, 0.36); lerpRot(r.rArm, -0.4, 0, 1.65, 0.36); }
        else { upright(0.16); lerpRot(r.spine, 0.2, -0.7, 0, 0.4); lerpRot(r.lArm, -0.45, 0.7, 0.9, 0.4); lerpRot(r.rArm, -0.45, -0.7, -0.9, 0.4); }
      } else { upright(0.32); r.hips.position.z = 0.34; lerpRot(r.lArm, -1.6, 0.45, 0.45, 0.52); lerpRot(r.rArm, -1.6, -0.45, -0.45, 0.52); straightArms(); }
      stance(0.26, 0.54, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(49);
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(2.0); ctx.fov(74);
        const beam = buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffe033, scale: ctx.special.scale, widthMult: 1.9, helixCount: 3, helixTurns: 11, sparkCount: 32, hasForks: true });
        ctx.attachBeam(beam, 1.32, 1560);
      }, ctx.chargeMs);
    },
  },

  'Spirit Sword Rush': {
    id: 'Spirit Sword Rush', tag: 'BLADE', chargeMs: 80, durationMs: 840, signature: 'Vegito golden Spirit Sword horizontal/rising/pierce combo',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.16); straightArms();
      if (p < 0.35) lerpRot(r.rArm, -1.45, THREE.MathUtils.lerp(-1.2, 1.2, p / 0.35), 0.3, 0.58);
      else if (p < 0.7) lerpRot(r.rArm, THREE.MathUtils.lerp(-0.4, -2.7, (p - 0.35) / 0.35), 0.2, 0.6, 0.58);
      else lerpRot(r.rArm, -1.6, 0, 0.1, 0.62);
      stance(0.2, 0.42, 0.28);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.9, 0, 0, 0xfacc15);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0xfacc15, 0xffffff, 'SWORD'));
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; const arc = buildSlashRibbon(0xfacc15, fin ? 1.5 : 1.1);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([0.4, -0.7, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.6);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 60 : 34);
      }, 100 + i * 195));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'Banshee Blast Rush': {
    id: 'Banshee Blast Rush', tag: 'VOLLEY', chargeMs: 90, durationMs: 880, signature: 'Super Vegito cocky one-hand snap firing 5-finger golden blasts',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); straightArms();
      lerpRot(r.rArm, -1.58, Math.sin(elapsedMs * 0.025) * 0.35, 0.1, 0.48); lerpRot(r.lArm, 0.35, 0, -0.45, 0.35); stance(0.18, 0.3, 0.22);
    },
    execute: (ctx) => {
      [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => {
        ctx.soundLight(); const b = buildBoltMesh(0xffd700, 0xffffff, 'SPEAR');
        const off = new THREE.Vector3((i - 2) * 0.5, 1.4, 0.8);
        const sp = ctx.char.position.clone().add(off);
        ctx.spawnProjectile({ mesh: b, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(48), damage: ctx.special.damage / 5, life: 1.5, radius: 1.2, homing: 3.5, colorMain: 0xffd700 });
      }, 80 + i * 95));
    },
  },

  'Savage Sword Rush': {
    id: 'Savage Sword Rush', tag: 'BLADE', chargeMs: 80, durationMs: 860, signature: 'Vegito Blue twin-blade cross blitz cutting from behind',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      const b = Math.floor(elapsedMs / 170) % 3; upright(0.18); straightArms();
      lerpRot(r.rArm, -1.5, b === 0 ? 1.1 : -1.1, 0.3, 0.6); lerpRot(r.lArm, -1.5, b === 1 ? -1.1 : 1.1, -0.3, 0.6);
      stance(0.2, 0.4, 0.28);
    },
    execute: (ctx) => {
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0x00e5ff, 0xffffff, 'TWIN_BLADE'));
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.8, 0.2, i * 1.4, 0x00e5ff);
        const fin = i === 2; const arc = buildSlashRibbon(0x00e5ff, fin ? 1.6 : 1.15);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([1.2, -1.2, 0.0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.65);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6.5, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 62 : 36);
      }, 95 + i * 200));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 840);
    },
  },

  'Spirit Excalibur': {
    id: 'Spirit Excalibur', tag: 'BLADE', chargeMs: 90, durationMs: 800, signature: 'Towering golden Excalibur beam-sword skewer thrust',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => {
      upright(0.28); straightArms(); lerpRot(r.spine, 0.26, -0.45, 0, 0.52); lerpRot(r.rArm, -1.62, 0, 0, 0.58); lerpRot(r.lArm, 0.55, 0, -0.5, 0.45); stance(0.24, 0.5, 0.34);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.4, 0, 0, 0xfacc15);
      const blade = buildWeaponMesh(0xfacc15, 0xffffff, 'LANCE'); blade.scale.setScalar(1.35);
      ctx.char.attachEnergyWeapon(blade);
      ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfacc15); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 6.5, 0)), 64); }, 260);
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 780);
    },
  },

  'Golden Spirit Sword': {
    id: 'Golden Spirit Sword', tag: 'BLADE', chargeMs: 90, durationMs: 840, signature: 'Super Vegito giant golden energy blade upward bisect slash',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.14); straightArms();
      lerpRot(r.rArm, THREE.MathUtils.lerp(-0.4, -2.9, p), 0.1, 0.25, 0.56);
      lerpRot(r.spine, -0.25 * p, -0.45 + p * 0.9, 0, 0.52); stance(0.22, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.0, 0, 0, 0xffd700);
      const blade = buildWeaponMesh(0xffd700, 0xffffff, 'SWORD'); blade.scale.setScalar(1.42);
      ctx.char.attachEnergyWeapon(blade);
      ctx.schedule(() => {
        ctx.soundHit(true); ctx.shake(2.15);
        const arc = buildSlashRibbon(0xffd700, 1.9);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.3, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ(Math.PI * 0.5); ctx.particles.add(arc); }
        ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 10, 0)), 66);
      }, 280);
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'Omega Final Strike': {
    id: 'Omega Final Strike', tag: 'BLADE', chargeMs: 90, durationMs: 840, signature: 'Vegito Blue cyan-gold spirit blade crossed inside eastern dragon',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.78, 0, 0, 0.56); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam(); ctx.fov(74);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0x00e5ff, 0xffe033, 'SWORD'));
      const d = buildAuraAvatar({ colorMain: 0x00e5ff, colorCore: 0xffe033, variant: 'EASTERN_DRAGON', scale: 1.3 });
      ctx.registerFX(d, 0.82, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 11); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(48));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.hitstop(0.15); ctx.shake(2.4); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x00e5ff); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(68).add(new THREE.Vector3(0, 8, 0)), 68); } }, 30, 780);
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'Super Big Bang': {
    id: 'Super Big Bang', tag: 'SPHERE', chargeMs: 860, durationMs: 1450, signature: 'Super Vegito glowing golden ringed orb toss',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); lerpRot(r.rArm, -1.58, 0.08, 0.1, 0.44); lerpRot(r.lArm, 0.3, 0, -0.4, 0.35); straightArms(); stance(0.18, 0.34, 0.24);
      if (phase !== 'PREP') lerpRot(r.spine, 0.28, 0.42, 0, 0.48);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xffe033, colorCore: 0xffffff, radius: 0.72, style: 'SATURN_RINGS' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.35, 1.4, 1.0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.35, 1.4, 1.0)), vel: ctx.aimDir().multiplyScalar(38), damage: ctx.special.damage, life: 3.0, radius: 2.2, isSphere: true, homing: 2.8, colorMain: 0xffe033 }); }, ctx.chargeMs);
    },
  },

  'God Final Orb': {
    id: 'God Final Orb', tag: 'SPHERE', chargeMs: 880, durationMs: 1480, signature: 'Vegito Blue twin-ringed cyan-gold cosmic orb',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.1 : 0.3); lerpRot(r.lArm, phase === 'PREP' ? -2.8 : -1.5, 0.2, -0.35, 0.35); lerpRot(r.rArm, phase === 'PREP' ? -2.8 : -1.5, -0.2, 0.35, 0.35); straightArms(); stance(0.22, 0.36, 0.26);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x00d9ff, colorCore: 0xffe033, radius: 0.8, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.2, 0.2), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.55); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.2, 0.2)), vel: ctx.aimDir().multiplyScalar(38), damage: ctx.special.damage, life: 3.1, radius: 2.4, isSphere: true, homing: 3.2, colorMain: 0x00d9ff }); }, ctx.chargeMs);
    },
  },

  // --- GOKU BLACK / ZAMASU / FUSED ZAMASU ---
  'Black Kamehameha': {
    id: 'Black Kamehameha', tag: 'BEAM', chargeMs: 700, durationMs: 2050, signature: 'Elegant mocking side-draw -> void-black violet helix beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.04); lerpRot(r.spine, 0.08, -0.78, 0.08, 0.34); lerpRot(r.lArm, -0.5, 0.7, 0.88, 0.34); lerpRot(r.rArm, -0.5, -0.7, -0.88, 0.34); }
      else { upright(0.22); lerpRot(r.lArm, -1.58, 0.4, 0.4, 0.48); lerpRot(r.rArm, -1.58, -0.4, -0.4, 0.48); straightArms(); }
      stance(0.18, 0.38, 0.24);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.3); ctx.attachBeam(buildCustomBeam({ colorMain: 0x9333ea, colorCore: 0x111118, scale: ctx.special.scale, helixCount: 2, hasForks: true, sparkCount: 18 }), 1.28, 1380); }, ctx.chargeMs);
    },
  },

  'Rosé Kamehameha': {
    id: 'Rosé Kamehameha', tag: 'BEAM', chargeMs: 620, durationMs: 2100, signature: 'Divine pink-crimson graceful pullback -> radiant Rosé wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.06); lerpRot(r.spine, -0.06, -0.68, 0.06, 0.32); lerpRot(r.lArm, -0.6, 0.72, 0.9, 0.34); lerpRot(r.rArm, -0.6, -0.72, -0.9, 0.34); }
      else { upright(0.2); lerpRot(r.lArm, -1.58, 0.44, 0.4, 0.48); lerpRot(r.rArm, -1.58, -0.44, -0.4, 0.48); straightArms(); }
      stance(0.16, 0.36, 0.22);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.55); ctx.attachBeam(buildCustomBeam({ colorMain: 0xec4899, colorCore: 0x581c87, scale: ctx.special.scale, widthMult: 1.55, helixCount: 2, ringShape: 'DIAMOND', sparkCount: 24 }), 1.3, 1420); }, ctx.chargeMs);
    },
  },

  'God Split Rush': {
    id: 'God Split Rush', tag: 'BLADE', chargeMs: 90, durationMs: 800, signature: 'Violet hand-blade sweeping slashes ending in overhead cleave',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.12); straightArms();
      if (p < 0.5) lerpRot(r.rArm, -1.5, THREE.MathUtils.lerp(-1.2, 1.2, p / 0.5), 0.3, 0.56);
      else lerpRot(r.rArm, THREE.MathUtils.lerp(-2.8, -0.7, (p - 0.5) / 0.5), 0, 0.1, 0.58);
      stance(0.18, 0.36, 0.24);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.8, 0, 0, 0xa855f7);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0xa855f7, 0xffffff, 'SWORD'));
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; const arc = buildSlashRibbon(0xa855f7, fin ? 1.45 : 1.05);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([0.6, -0.6, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.55 : 0.55);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.4, 0), fin ? 58 : 34);
      }, 95 + i * 195));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 780);
    },
  },

  'Divine Lasso': {
    id: 'Divine Lasso', tag: 'VOLLEY', chargeMs: 140, durationMs: 980, signature: 'Graceful sweeping summon arc -> 7 homing Rosé energy needles detonating on target',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); straightArms();
      if (p < 0.65) { lerpRot(r.spine, -0.06, Math.sin(p * Math.PI * 3) * 0.45, 0, 0.42); lerpRot(r.rArm, -1.55, -0.8 + p * 1.8, 0.65, 0.45); }
      else { lerpRot(r.spine, 0.08, -0.35, 0, 0.45); lerpRot(r.rArm, -1.62, 0.15, 0.18, 0.5); }
      stance(0.16, 0.28, 0.2);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      for (let i = 0; i < 7; i++) {
        ctx.schedule(() => {
          ctx.soundLight();
          const n = buildBoltMesh(0xf472b6, 0xffffff, 'NEEDLE');
          const off = new THREE.Vector3((i - 3) * 0.8, 2.0 + Math.sin((i / 6) * Math.PI) * 0.9, -0.6).applyQuaternion(ctx.char.mesh.quaternion);
          const sp = ctx.char.position.clone().add(off);
          ctx.spawnProjectile({ mesh: n, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(44), damage: ctx.special.damage / 7, life: 1.7, radius: 1.15, homing: 4.8, colorMain: 0xf472b6 });
        }, 180 + i * 85);
      }
    },
  },

  'Dark Energy Ball': {
    id: 'Dark Energy Ball', tag: 'SPHERE', chargeMs: 920, durationMs: 1500, signature: 'Single raised gloved hand summoning black-hole death orb',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.08 : 0.24);
      lerpRot(r.rArm, phase === 'PREP' ? -2.9 : -1.52, 0, 0.16, 0.32); lerpRot(r.lArm, 0.28, 0, -0.42, 0.28); straightArms(); stance(0.16, 0.26, 0.2);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x581c87, colorCore: 0xe879f9, radius: 0.72, style: 'VOID_DEATH' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.4, 3.2, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.4, 3.2, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.2, radius: 2.2, isSphere: true, homing: 2.6, colorMain: 0x581c87 }); }, ctx.chargeMs);
    },
  },

  'Crimson Supernova': {
    id: 'Crimson Supernova', tag: 'SPHERE', chargeMs: 900, durationMs: 1500, signature: 'Rosé crescent-ringed crimson black sun tossed arrogantly',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.1 : 0.26);
      lerpRot(r.rArm, phase === 'PREP' ? -2.98 : -1.5, 0, 0.18, 0.32); lerpRot(r.lArm, 0.3, 0, -0.4, 0.28); straightArms(); stance(0.16, 0.26, 0.2);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xbe185d, colorCore: 0xf9a8d4, radius: 0.8, style: 'SATURN_RINGS', accentColor: 0xec4899 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.4, 3.4, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.6); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.4, 3.4, 0)), vel: ctx.aimDir().multiplyScalar(31), damage: ctx.special.damage, life: 3.2, radius: 2.4, isSphere: true, homing: 2.8, colorMain: 0xbe185d }); }, ctx.chargeMs);
    },
  },

  'Azure Scythe': {
    id: 'Azure Scythe', tag: 'BLADE', chargeMs: 90, durationMs: 840, signature: 'Long curved violet-azure energy Scythe 3-arc harvest sweep',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.14); straightArms();
      if (p < 0.35) lerpRot(r.rArm, -1.4, THREE.MathUtils.lerp(-1.3, 1.3, p / 0.35), 0.35, 0.56);
      else if (p < 0.7) lerpRot(r.rArm, THREE.MathUtils.lerp(-0.4, -2.7, (p - 0.35) / 0.35), 0.2, 0.7, 0.56);
      else lerpRot(r.rArm, THREE.MathUtils.lerp(-2.85, -0.7, (p - 0.7) / 0.3), 0, 0.1, 0.58);
      stance(0.2, 0.4, 0.28);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.2, 0, 0, 0x9333ea);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0x9333ea, 0xffffff, 'SCYTHE'));
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; const arc = buildSlashRibbon(0x9333ea, fin ? 1.7 : 1.2);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.2, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([0.4, -0.9, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.65);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 6.2, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 62 : 34);
      }, 100 + i * 200));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'Rosé Scythe Dragon': {
    id: 'Rosé Scythe Dragon', tag: 'BLADE', chargeMs: 90, durationMs: 880, signature: 'Goku Black Rosé crimson Scythe reaping through pink rift serpent',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.14); straightArms();
      lerpRot(r.spine, 0.1, THREE.MathUtils.lerp(-1.4, 1.4, p), 0.12, 0.54);
      lerpRot(r.rArm, -1.5, THREE.MathUtils.lerp(-1.5, 1.5, p), 0.35, 0.58);
      stance(0.22, 0.44, 0.3);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.2, 0, 0, 0xec4899);
      const scythe = buildWeaponMesh(0xec4899, 0xffffff, 'SCYTHE'); scythe.scale.setScalar(1.25);
      ctx.char.attachEnergyWeapon(scythe);
      const s = buildAuraAvatar({ colorMain: 0xec4899, colorCore: 0xffffff, variant: 'SERPENT', scale: 1.2 });
      ctx.registerFX(s, 0.85, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 9); });
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        const fin = i === 2; const arc = buildSlashRibbon(0xec4899, fin ? 1.85 : 1.3);
        if (ctx.target) { arc.position.copy(ctx.target.position).add(new THREE.Vector3(0, 1.25, 0)); arc.quaternion.copy(ctx.char.mesh.quaternion); arc.rotateZ([0.6, -0.7, 0][i]); ctx.particles.add(arc); }
        ctx.soundHit(fin); ctx.shake(fin ? 2.1 : 0.7);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(60).add(new THREE.Vector3(0, 7, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 66 : 36);
      }, 105 + i * 210));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 860);
    },
  },

  // --- ZAMASU / FUSED ZAMASU / BEERUS / WHIS ---
  'ZAMASU Rush': {
    id: 'ZAMASU Rush', tag: 'BLADE', chargeMs: 80, durationMs: 800, signature: 'Immortal emerald ki-blade graceful thrust sequence',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.12); straightArms(); lerpRot(r.rArm, -1.55, THREE.MathUtils.lerp(-1.0, 1.0, p), 0.25, 0.54); stance(0.16, 0.34, 0.22);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.8, 0, 0, 0x4ade80);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0x4ade80, 0xffffff, 'GLAIVE'));
      [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.55); ctx.dealDamage(ctx.special.damage * (fin ? 0.46 : 0.27), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 95 + i * 195));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 780);
    },
  },

  'FUSED ZAMASU Rush': {
    id: 'FUSED ZAMASU Rush', tag: 'BLADE', chargeMs: 80, durationMs: 840, signature: 'Haloed god sweeping violet-emerald judgment scythe arc',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); straightArms(); lerpRot(r.spine, 0, Math.sin(p * Math.PI * 2) * 0.9, 0, 0.48); lerpRot(r.rArm, -1.6, 0.2, 0.45, 0.54); stance(0.16, 0.3, 0.2);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-3.0, 0.4, 0, 0xa855f7);
      ctx.char.attachEnergyWeapon(buildWeaponMesh(0xa855f7, 0x4ade80, 'GLAIVE'));
      [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.85 : 0.65); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 7, 0)) : new THREE.Vector3(0, 0.7, 0), fin ? 62 : 34); }, 100 + i * 200));
      ctx.schedule(() => ctx.char.attachEnergyWeapon(null), 820);
    },
  },

  'BEERUS Rush': {
    id: 'BEERUS Rush', tag: 'RUSH', chargeMs: 90, durationMs: 800, signature: 'Effortless yawning-cool Destroyer flick -> devastating forehead chop',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.04); straightArms();
      if (p < 0.6) { lerpRot(r.rArm, -1.58, 0, 0.1, 0.48); lerpRot(r.lArm, 0.35, 0, -0.35, 0.36); }
      else { lerpRot(r.rArm, THREE.MathUtils.lerp(-2.5, -0.8, (p - 0.6) / 0.4), 0, 0.08, 0.6); }
      stance(0.14, 0.26, 0.18);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.4, 0, 0, 0xa855f7);
      ctx.schedule(() => { ctx.soundHit(false); ctx.shake(0.5); ctx.dealDamage(ctx.special.damage * 0.35, new THREE.Vector3(0, 0.2, 0), 38); }, 140);
      ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xa855f7); ctx.dealDamage(ctx.special.damage * 0.65, ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, -10, 0)), 66); }, 420);
    },
  },

  'WHIS Rush': {
    id: 'WHIS Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Graceful angelic pirouette dodging around target with pinpoint taps',
    pose: ({ r, p, lerpRot, upright, stance }) => {
      r.hips.rotation.y = p * Math.PI * 4; upright(0.02);
      lerpRot(r.rArm, -1.55, 0.1, 0.2, 0.42); lerpRot(r.lArm, 0.25, 0, -0.42, 0.42); stance(0.10, 0.18, 0.12);
    },
    execute: (ctx) => {
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.snapToTarget(-2.2, 0.2, i * 2.1, 0x38bdf8);
        const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.5 : 0.35);
        ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.2, 0), fin ? 58 : 34);
      }, 95 + i * 200));
    },
  },
};
