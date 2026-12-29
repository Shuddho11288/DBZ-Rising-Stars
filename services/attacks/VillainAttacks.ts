import * as THREE from 'three';
import { UniqueAttackDef } from './AttackAnimTypes';
import { buildCustomBeam, buildCustomSphere, buildAuraAvatar, buildBoltMesh, buildPillarDome } from './AttackVFXKit';

/**
 * Every single Villain attack across Frieza, Cooler, Metal Cooler, Cell, Buu, Fat Buu,
 * Broly, Moro, Dr. Gero, Raditz, Nappa, Ginyu Force, Zarbon, and Dodoria written separately.
 */
export const VILLAIN_ATTACKS: Record<string, UniqueAttackDef> = {
  // --- FRIEZA ---
  'Death Beam': {
    id: 'Death Beam', tag: 'VOLLEY', chargeMs: 260, durationMs: 980, signature: 'Arrogant upright single-finger laser firing 3 razor piercing bolts',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => {
      upright(0.02); straightArms(); lerpRot(r.spine, -0.04, -0.36, 0, 0.42);
      lerpRot(r.rArm, -1.62, 0.06, 0.08, 0.52); lerpRot(r.lArm, 0.34, -0.3, -0.4, 0.35); stance(0.14, 0.24, 0.16);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      [0, 1, 2].forEach(i => ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(0.35);
        const bolt = buildBoltMesh(ctx.special.colorMain, ctx.special.colorCore, 'LASER');
        const sp = ctx.char.position.clone().add(new THREE.Vector3(0, 1.38, 0)).addScaledVector(ctx.aimDir(), 1.2);
        ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(62), damage: ctx.special.damage / 3, life: 1.4, radius: 1.15, homing: 2.0, colorMain: ctx.special.colorMain });
      }, 220 + i * 175));
    },
  },

  'Dual Death Beam': {
    id: 'Dual Death Beam', tag: 'VOLLEY', chargeMs: 260, durationMs: 1020, signature: 'Both arms raised firing twin parallel magenta laser salvos',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => {
      upright(0.08); straightArms(); lerpRot(r.lArm, -1.62, 0.18, 0.12, 0.52); lerpRot(r.rArm, -1.62, -0.18, -0.12, 0.52); stance(0.18, 0.3, 0.2);
    },
    execute: (ctx) => {
      [0, 1].forEach(v => ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(0.5);
        [-0.55, 0.55].forEach(ox => {
          const bolt = buildBoltMesh(0xc026d3, 0xffffff, 'LASER');
          const off = new THREE.Vector3(ox, 1.4, 1.0).applyQuaternion(ctx.char.mesh.quaternion);
          const sp = ctx.char.position.clone().add(off);
          ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(60), damage: ctx.special.damage / 4, life: 1.4, radius: 1.2, homing: 2.2, colorMain: 0xc026d3 });
        });
      }, 240 + v * 220));
    },
  },

  'Emperor Beam': {
    id: 'Emperor Beam', tag: 'BEAM', chargeMs: 520, durationMs: 1920, signature: 'Golden Frieza mocking finger-point -> blazing golden twin-helix beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.02 : 0.12); straightArms();
      lerpRot(r.spine, 0.04, -0.34, 0, 0.42); lerpRot(r.rArm, -1.62, 0.04, 0.06, 0.52); lerpRot(r.lArm, 0.32, 0, -0.45, 0.35); stance(0.16, 0.26, 0.18);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => {
        ctx.soundBeam(); ctx.shake(1.4);
        ctx.attachBeam(buildCustomBeam({ colorMain: 0xffd700, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.25, helixCount: 2, helixTurns: 12, ringShape: 'HEX' }), 1.36, 1340);
      }, ctx.chargeMs);
    },
  },

  'Emperor Barrage': {
    id: 'Emperor Barrage', tag: 'VOLLEY', chargeMs: 240, durationMs: 1120, signature: 'Rapid-fire 6-finger crazy beam barrage arcing across sky',
    pose: ({ r, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      upright(0.06); straightArms();
      lerpRot(r.rArm, -1.6 + Math.sin(elapsedMs * 0.04) * 0.2, Math.cos(elapsedMs * 0.04) * 0.3, 0.2, 0.5);
      lerpRot(r.lArm, -1.6 - Math.sin(elapsedMs * 0.04) * 0.2, -Math.cos(elapsedMs * 0.04) * 0.3, -0.2, 0.5); stance(0.16, 0.28, 0.2);
    },
    execute: (ctx) => {
      for (let i = 0; i < 6; i++) {
        ctx.schedule(() => {
          ctx.soundLight(); const bolt = buildBoltMesh(0xd946ef, 0xffffff, 'LASER');
          const off = new THREE.Vector3((i % 2 === 0 ? -0.6 : 0.6), 1.3 + (i % 3) * 0.3, 1.0).applyQuaternion(ctx.char.mesh.quaternion);
          const sp = ctx.char.position.clone().add(off);
          ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(58), damage: ctx.special.damage / 6, life: 1.4, radius: 1.15, homing: 2.6, colorMain: 0xd946ef });
        }, 180 + i * 115);
      }
    },
  },

  'Black Death Beam': {
    id: 'Black Death Beam', tag: 'VOLLEY', chargeMs: 240, durationMs: 1020, signature: 'Black Frieza effortless obsidian-violet piercing quartet',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => {
      upright(0.0); straightArms(); lerpRot(r.spine, -0.06, -0.4, 0, 0.45); lerpRot(r.rArm, -1.62, 0, 0.04, 0.56); lerpRot(r.lArm, 0.4, -0.4, -0.45, 0.4); stance(0.12, 0.22, 0.14);
    },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => {
        ctx.afterimage(ctx.char); ctx.soundBeam(); ctx.shake(0.5);
        const bolt = buildBoltMesh(0x9333ea, 0x111118, 'SPEAR');
        const sp = ctx.char.position.clone().add(new THREE.Vector3(0, 1.4, 0)).addScaledVector(ctx.aimDir(), 1.2);
        ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(68), damage: ctx.special.damage / 4, life: 1.5, radius: 1.25, homing: 3.4, colorMain: 0x9333ea });
      }, 180 + i * 135));
    },
  },

  'Death Ball': {
    id: 'Death Ball', tag: 'SPHERE', chargeMs: 1020, durationMs: 1620, signature: 'Arrogant single fingertip raised skyward growing dark-void planet buster',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.08); lerpRot(r.rArm, -3.0, 0, 0.16, 0.3); lerpRot(r.lArm, 0.28, -0.3, -0.45, 0.28); }
      else { upright(0.24); lerpRot(r.rArm, -1.52, -0.14, -0.1, 0.48); lerpRot(r.lArm, 0.5, 0, -0.4, 0.4); }
      straightArms(); stance(0.16, 0.26, 0.18);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(69);
      const orb = buildCustomSphere({ colorMain: 0x9333ea, colorCore: 0x180028, radius: 0.78, style: 'VOID_DEATH', ringCount: 3 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 3.4, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.35); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.4, 0)), vel: ctx.aimDir().multiplyScalar(27), damage: ctx.special.damage, life: 3.4, radius: 2.3, isSphere: true, homing: 2.2, colorMain: 0x9333ea }); }, ctx.chargeMs);
    },
  },

  'Supernova': {
    id: 'Supernova', tag: 'SPHERE', chargeMs: 1080, durationMs: 1680, signature: 'Colossal orange miniature sun spun atop one fingertip',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.14); lerpRot(r.rArm, -3.02, 0, 0.18, 0.28); lerpRot(r.lArm, 0.35, -0.35, -0.45, 0.26); }
      else { upright(0.28); lerpRot(r.rArm, -1.48, -0.16, -0.1, 0.5); }
      straightArms(); stance(0.18, 0.28, 0.2);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0xf97316, colorCore: 0xffd700, radius: 0.9, style: 'SOLAR_FLARE', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 4.0, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 4.0, 0)), vel: ctx.aimDir().multiplyScalar(26), damage: ctx.special.damage, life: 3.5, radius: 2.6, isSphere: true, homing: 2.2, colorMain: 0xf97316 }); }, ctx.chargeMs);
    },
  },

  'Golden Death Ball': {
    id: 'Golden Death Ball', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Golden-ringed imperial dark star orb',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.1 : 0.25); lerpRot(r.rArm, phase === 'PREP' ? -2.98 : -1.5, 0, 0.16, 0.34); straightArms(); stance(0.16, 0.28, 0.2);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0xfacc15, colorCore: 0x7e22ce, radius: 0.8, style: 'SATURN_RINGS', accentColor: 0x7e22ce });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.6); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.3, radius: 2.4, isSphere: true, homing: 2.8, colorMain: 0xfacc15 }); }, ctx.chargeMs);
    },
  },

  'Black Supernova': {
    id: 'Black Supernova', tag: 'SPHERE', chargeMs: 900, durationMs: 1540, signature: 'Eclipse black-violet void sun with orbiting obsidian cubes',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.12 : 0.26); lerpRot(r.rArm, phase === 'PREP' ? -3.02 : -1.52, 0, 0.18, 0.36); straightArms(); stance(0.16, 0.26, 0.18);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0x3b0764, colorCore: 0xd946ef, radius: 0.92, style: 'HAKAI_CUBES', orbitCount: 14, accentColor: 0xd946ef });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.45, 4.1, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.9); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.45, 4.1, 0)), vel: ctx.aimDir().multiplyScalar(31), damage: ctx.special.damage, life: 3.4, radius: 2.7, isSphere: true, homing: 3.2, colorMain: 0x3b0764 }); }, ctx.chargeMs);
    },
  },

  'Nova Strike': {
    id: 'Nova Strike', tag: 'RUSH', chargeMs: 100, durationMs: 760, signature: 'Energy-ball encased torpedo ram charge straight through enemy',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.05; lerpRot(r.rArm, -1.65, 0, 0.05, 0.52); lerpRot(r.lArm, 1.5, 0, -0.2, 0.45); },
    execute: (ctx) => {
      const shell = buildCustomSphere({ colorMain: 0xa855f7, colorCore: 0xffffff, radius: 1.45, style: 'SATURN_RINGS' });
      ctx.registerFX(shell, 0.72, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.1, 0)); o.rotation.y += 0.25; });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(44));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 4.9) { hit = true; ctx.soundHit(true); ctx.shake(1.8); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)), 60); } }, 30, 700);
    },
  },

  'Tyrant Rush': {
    id: 'Tyrant Rush', tag: 'RUSH', chargeMs: 90, durationMs: 800, signature: 'Full Power Frieza brutal knee-lariat-tail-whip barrage',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => {
      const b = Math.floor(elapsedMs / 180) % 3; upright(0.32);
      lerpRot(r.spine, 0.3, b === 1 ? -0.9 : 0.9, 0, 0.55); lerpRot(r.rArm, -1.55, 0, 0.65, 0.56); stance(0.24, 0.44, 0.32);
    },
    execute: (ctx) => {
      ctx.snapToTarget(-2.3, 0, 0, 0xa855f7);
      [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.55); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 60 : 34); }, 95 + i * 195));
    },
  },

  'Golden Rush': {
    id: 'Golden Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Golden Frieza lightning tail-lash and palm flurry',
    pose: ({ r, p, lerpRot, upright, stance }) => { r.hips.rotation.y = p * Math.PI * 5; upright(0.18); lerpRot(r.rArm, -1.6, 0, 0.4, 0.55); stance(0.18, 0.3, 0.22); },
    execute: (ctx) => {
      [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.2, i * 1.4, 0xffd700); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.48); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 60 : 34); }, 85 + i * 155));
    },
  },

  'Eclipse Rush': {
    id: 'Eclipse Rush', tag: 'RUSH', chargeMs: 70, durationMs: 800, signature: 'Black Frieza single one-inch obsidian gut punch after 3 instant blinks',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => {
      upright(0.2); straightArms(); lerpRot(r.spine, 0.16, p < 0.7 ? -0.4 : 0.65, 0, 0.58); lerpRot(r.rArm, -1.62, 0, 0.06, 0.62); stance(0.16, 0.28, 0.2);
    },
    execute: (ctx) => {
      [0, 1, 2].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0, i * 2.0, 0x7e22ce); ctx.soundVanish(); }, 70 + i * 120));
      ctx.schedule(() => { ctx.soundHit(true); ctx.hitstop(0.14); ctx.shake(2.2); if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.15, 0)), 0x7e22ce); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(64).add(new THREE.Vector3(0, 6, 0)), 68); }, 440);
    },
  },

  'Nova Strike Dragon': {
    id: 'Nova Strike Dragon', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Purple plasma skull-comet spiral slam',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.65, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam();
      const s = buildAuraAvatar({ colorMain: 0xc026d3, colorCore: 0xffffff, variant: 'DEMON_SKULL', scale: 1.25 });
      ctx.registerFX(s, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(58).add(new THREE.Vector3(0, 6, 0)), 62); } }, 30, 720);
    },
  },

  'Imperial Strike': {
    id: 'Imperial Strike', tag: 'DRAGON', chargeMs: 90, durationMs: 780, signature: 'Golden Frieza spinning ringed-serpent impale rush',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.7, 0, 0, 0.56); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam();
      const s = buildAuraAvatar({ colorMain: 0xffd700, colorCore: 0xc026d3, variant: 'SERPENT', scale: 1.28 });
      ctx.registerFX(s, 0.78, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 12); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(47));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.2); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(62).add(new THREE.Vector3(0, 6.5, 0)), 64); } }, 30, 740);
    },
  },

  'Void Emperor': {
    id: 'Void Emperor', tag: 'DRAGON', chargeMs: 90, durationMs: 800, signature: 'Black Frieza obsidian-violet clawed void lunge',
    pose: ({ r, lerpRot, straightArms, upright, stance }) => { upright(0.45); straightArms(); lerpRot(r.rArm, -1.68, 0.2, 0.35, 0.58); lerpRot(r.lArm, -1.68, -0.2, -0.35, 0.58); stance(0.22, 0.44, 0.3); },
    execute: (ctx) => {
      ctx.slowMo(0.42, 0.35); ctx.soundHeavy(); ctx.fov(74);
      const c = buildAuraAvatar({ colorMain: 0x9333ea, colorCore: 0x000000, variant: 'BEAST_CLAW', scale: 1.55 });
      ctx.registerFX(c, 0.8, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(50));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.3) { hit = true; ctx.soundHit(true); ctx.hitstop(0.16); ctx.shake(2.5); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x9333ea); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(68).add(new THREE.Vector3(0, 7.5, 0)), 68); } }, 30, 760);
    },
  },

  'COOLER Rush': {
    id: 'COOLER Rush', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'Heavy armored knee slam -> overhead plunging guillotine',
    pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? 0.22 : 0.58); lerpRot(r.rLeg, p < 0.5 ? -2.0 : 0.2, 0, 0, 0.55); lerpRot(r.rArm, p >= 0.5 ? -0.6 : -1.4, 0, 0.3, 0.55); stance(0.24, 0.44, 0.34); },
    execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xa855f7); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.7 : 0.55); ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, -10, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 60 : 34); }, 100 + i * 200)); },
  },

  'METAL COOLER Rush': {
    id: 'METAL COOLER Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Chrome-fast instant-transmission choke-grab -> throw',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => { upright(0.18); straightArms(); lerpRot(r.rArm, -1.62, 0, 0.1, 0.56); lerpRot(r.lArm, p > 0.5 ? -1.62 : 0.2, 0, -0.2, 0.54); stance(0.18, 0.34, 0.24); },
    execute: (ctx) => { [0, 1, 2].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.2, 0, i * 2.1, 0x38bdf8); const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.65 : 0.45); ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.3, 0), fin ? 58 : 34); }, 90 + i * 185)); },
  },

  // --- CELL ---
  'Special Beam': {
    id: 'Special Beam', tag: 'BEAM', chargeMs: 680, durationMs: 2050, signature: 'Cell mocking two-finger forehead Makankosappo drill',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.06); lerpRot(r.rArm, -2.2, 0.18, 0.16, 0.38); lerpRot(r.rForearm, -1.78, -0.32, 0, 0.38); lerpRot(r.lArm, -0.5, -0.2, -0.6, 0.32); }
      else { upright(0.2); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.54); lerpRot(r.lArm, 0.65, 0, -0.65, 0.44); straightArms(); }
      stance(0.2, 0.4, 0.3);
    },
    execute: (ctx) => {
      ctx.soundCharge();
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.35); ctx.attachBeam(buildCustomBeam({ colorMain: 0xa855f7, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 0.72, helixCount: 1, helixTurns: 15, helixRadius: 0.62 }), 1.46, 1380); }, ctx.chargeMs);
    },
  },

  'Solar Kamehameha': {
    id: 'Solar Kamehameha', tag: 'BEAM', chargeMs: 680, durationMs: 2220, signature: 'Super Perfect Cell colossal earth-shaking yellow-cyan galaxy wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.1); lerpRot(r.spine, 0.16, -0.84, 0, 0.36); lerpRot(r.lArm, -0.45, 0.78, 0.96, 0.36); lerpRot(r.rArm, -0.45, -0.78, -0.96, 0.36); }
      else { upright(0.32); lerpRot(r.lArm, -1.6, 0.45, 0.45, 0.52); lerpRot(r.rArm, -1.6, -0.45, -0.45, 0.52); straightArms(); }
      stance(0.24, 0.52, 0.36);
    },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(49);
      ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.95); ctx.fov(74); ctx.attachBeam(buildCustomBeam({ colorMain: 0x00e5ff, colorCore: 0xffe033, scale: ctx.special.scale, widthMult: 1.82, helixCount: 3, sparkCount: 30, hasForks: true }), 1.32, 1520); }, ctx.chargeMs);
    },
  },

  'Perfect Rush': {
    id: 'Perfect Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Poised wing-open palm chop -> ruthless spinning back-kick',
    pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.14); if (p < 0.55) lerpRot(r.rArm, -1.6, 0.15, 0.25, 0.54); else { r.hips.rotation.y = (p - 0.55) * Math.PI * 5; lerpRot(r.rLeg, -2.05, 0, -0.25, 0.58); } stance(0.2, 0.38, 0.26); },
    execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xfacc15); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 1.6 : 0.5); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 95 + i * 190)); },
  },

  'Bio-Android Rush': {
    id: 'Bio-Android Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Instant-transmission back-break -> golden knee launch',
    pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.24); lerpRot(r.spine, p < 0.5 ? 0.35 : -0.2, 0, 0, 0.55); lerpRot(r.rLeg, p >= 0.5 ? -2.0 : 0.2, 0, 0, 0.58); stance(0.22, 0.42, 0.3); },
    execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.3, i * 1.4, 0xffe033); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.75 : 0.48); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 8, 0)) : new THREE.Vector3(0, 0.6, 0), fin ? 60 : 34); }, 85 + i * 155)); },
  },

  'Perfect Death Orb': {
    id: 'Perfect Death Orb', tag: 'SPHERE', chargeMs: 960, durationMs: 1560, signature: 'Emerald-gold spiked bio-core orb hurled overhead',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.1 : 0.3); lerpRot(r.rArm, phase === 'PREP' ? -2.95 : -1.5, 0, 0.16, 0.32); straightArms(); stance(0.2, 0.32, 0.24); },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x22c55e, colorCore: 0xfacc15, radius: 0.72, style: 'SPIKE_MINE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.4, 3.3, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.4); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.4, 3.3, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.2, radius: 2.2, isSphere: true, homing: 2.4, colorMain: 0x22c55e }); }, ctx.chargeMs);
    },
  },

  'Cell Planet Burst': {
    id: 'Cell Planet Burst', tag: 'SPHERE', chargeMs: 980, durationMs: 1580, signature: 'Super Perfect emerald-gold solar system sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.14 : 0.34); lerpRot(r.lArm, phase === 'PREP' ? -2.9 : -1.48, 0.2, -0.45, 0.3); lerpRot(r.rArm, phase === 'PREP' ? -2.9 : -1.48, -0.2, 0.45, 0.3); straightArms(); stance(0.22, 0.36, 0.26); },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0x16a34a, colorCore: 0xffe033, radius: 0.85, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 3.9, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.7); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 3.9, 0)), vel: ctx.aimDir().multiplyScalar(29), damage: ctx.special.damage, life: 3.4, radius: 2.5, isSphere: true, homing: 2.6, colorMain: 0x16a34a }); }, ctx.chargeMs);
    },
  },

  'Solar Dragon Surge': {
    id: 'Solar Dragon Surge', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Golden-cyan bio-electric eastern serpent strike',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.7, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundBeam();
      const s = buildAuraAvatar({ colorMain: 0xffe033, colorCore: 0x00e5ff, variant: 'SERPENT', scale: 1.28 });
      ctx.registerFX(s, 0.76, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 11); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.1); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 6.8, 0)), 64); } }, 30, 720);
    },
  },

  // --- BUU & FAT BUU ---
  'Super Ghost Beam': {
    id: 'Super Ghost Beam', tag: 'BEAM', chargeMs: 680, durationMs: 2050, signature: 'Goofy tilted bounce -> explosive bubblegum pink beam',
    pose: ({ r, phase, elapsedMs, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? 0.14 : 0.3); r.hips.rotation.z = Math.sin(elapsedMs * 0.015) * 0.14;
      lerpRot(r.lArm, -1.55, 0.4, 0.4, 0.42); lerpRot(r.rArm, -1.55, -0.4, -0.4, 0.42); straightArms(); stance(0.24, 0.42, 0.44);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.3); ctx.attachBeam(buildCustomBeam({ colorMain: 0xff69b4, colorCore: 0xffffff, scale: ctx.special.scale, helixCount: 1, ringShape: 'TORUS', sparkCount: 14 }), 1.28, 1340); }, ctx.chargeMs); },
  },

  'Vice Shout': {
    id: 'Vice Shout', tag: 'BEAM', chargeMs: 720, durationMs: 2150, signature: 'Super Buu back-arch dimensional scream tearing open pink shock-wave',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.22); lerpRot(r.spine, -0.42, 0, 0, 0.34); lerpRot(r.head, -0.68, 0, 0, 0.38); lerpRot(r.lArm, 0.35, 0, -1.35, 0.34); lerpRot(r.rArm, 0.35, 0, 1.35, 0.34); }
      else { upright(0.38); lerpRot(r.spine, 0.5, 0, 0, 0.48); lerpRot(r.head, -0.2, 0, 0, 0.48); lerpRot(r.lArm, 0.5, 0, -1.2, 0.45); lerpRot(r.rArm, 0.5, 0, 1.2, 0.45); }
      straightArms(); stance(0.28, 0.42, 0.42);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.7); ctx.attachBeam(buildCustomBeam({ colorMain: 0xec4899, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.72, ringShape: 'HEX', hasForks: true, sparkCount: 24 }), 1.5, 1400); }, ctx.chargeMs); },
  },

  'Illusion Rush': {
    id: 'Illusion Rush', tag: 'RUSH', chargeMs: 80, durationMs: 820, signature: 'Rubber-elastic cartwheel stretch-kick barrage',
    pose: ({ r, lerpRot, upright, stance }) => { r.hips.rotation.z = 0; upright(0.18); lerpRot(r.rLeg, -2.0, 0, -0.35, 0.55); lerpRot(r.lArm, -1.6, 0, -0.6, 0.5); stance(0.2, 0.32, 0.28); },
    execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.4, 0.3, i * 1.6, 0xff1493); const fin = i === 3; ctx.soundHit(fin); ctx.shake(fin ? 1.6 : 0.45); ctx.dealDamage(ctx.special.damage * (fin ? 0.42 : 0.19), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 58 : 34); }, 85 + i * 155)); },
  },

  'Savage Buu Rush': {
    id: 'Savage Buu Rush', tag: 'RUSH', chargeMs: 80, durationMs: 840, signature: 'Kid Buu feral bouncing cannonball spin attack',
    pose: ({ r, p, lerpRot }) => { r.hips.rotation.x = p * Math.PI * 8; lerpRot(r.lLeg, -1.6, 0, 0, 0.5); lerpRot(r.rLeg, -1.6, 0, 0, 0.5); lerpRot(r.lArm, -1.3, 0.4, 0.4, 0.5); lerpRot(r.rArm, -1.3, -0.4, -0.4, 0.5); },
    execute: (ctx) => { [0, 1, 2, 3, 4].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.2, i % 2 === 0 ? 1.4 : 0.2, i * 1.3, 0xff1493); const fin = i === 4; ctx.soundHit(fin); ctx.shake(fin ? 1.8 : 0.5); ctx.dealDamage(ctx.special.damage * (fin ? 0.36 : 0.16), fin ? ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 6.5, 0)) : new THREE.Vector3(0, 1.0, 0), fin ? 62 : 34); }, 80 + i * 130)); },
  },

  'Human Extinction': {
    id: 'Human Extinction', tag: 'VOLLEY', chargeMs: 360, durationMs: 1200, signature: 'Super Buu open-palm skyward salute raining 8 homing pink meteors',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => { upright(-0.14); straightArms(); lerpRot(r.lArm, -2.6, 0, -0.7, 0.35); lerpRot(r.rArm, -2.6, 0, 0.7, 0.35); stance(0.24, 0.34, 0.3); },
    execute: (ctx) => {
      ctx.soundCharge();
      for (let i = 0; i < 8; i++) {
        ctx.schedule(() => {
          ctx.soundLight(); const bolt = buildBoltMesh(0xff69b4, 0xffffff, 'NEEDLE');
          const off = new THREE.Vector3((i - 3.5) * 1.1, 4.4 + (i % 2) * 1.1, 0);
          const sp = ctx.char.position.clone().add(off);
          ctx.spawnProjectile({ mesh: bolt, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(38), damage: ctx.special.damage / 8, life: 1.9, radius: 1.3, homing: 5.2, colorMain: 0xff69b4 });
        }, 280 + i * 85);
      }
    },
  },

  'Planet Burst': {
    id: 'Planet Burst', tag: 'SPHERE', chargeMs: 980, durationMs: 1580, signature: 'Kid Buu howling two-hand giant dark-magenta vanishing ball',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.18 : 0.42); lerpRot(r.lArm, phase === 'PREP' ? -3.0 : -1.4, 0.15, -0.45, 0.3); lerpRot(r.rArm, phase === 'PREP' ? -3.0 : -1.4, -0.15, 0.45, 0.3); straightArms(); stance(0.26, 0.42, 0.4); },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0xff1493, colorCore: 0x1a0014, radius: 0.9, style: 'VOID_DEATH', ringCount: 3 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.2, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.85); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.2, 0)), vel: ctx.aimDir().multiplyScalar(27), damage: ctx.special.damage, life: 3.5, radius: 2.7, isSphere: true, homing: 2.6, colorMain: 0xff1493 }); }, ctx.chargeMs);
    },
  },

  'Mystic Vanish Strike': {
    id: 'Mystic Vanish Strike', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Wild pink skull-comet corkscrew vanish dive',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.65, 0, 0, 0.55); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.soundVanish();
      const s = buildAuraAvatar({ colorMain: 0xff69b4, colorCore: 0xffffff, variant: 'DEMON_SKULL', scale: 1.25 });
      ctx.registerFX(s, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.15, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46));
      let hit = false;
      ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.0) { hit = true; ctx.soundHit(true); ctx.shake(2.1); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(60).add(new THREE.Vector3(0, 7, 0)), 64); } }, 30, 720);
    },
  },

  'Angry Explosion': {
    id: 'Angry Explosion', tag: 'BURST', chargeMs: 560, durationMs: 1180, signature: 'Fat Buu cheeks puffed -> massive bubblegum dome blast',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.18); lerpRot(r.lArm, -1.1, 0.5, 0.5, 0.36); lerpRot(r.rArm, -1.1, -0.5, -0.5, 0.36); }
      else { upright(-0.2); lerpRot(r.lArm, 0.4, 0, -1.65, 0.52); lerpRot(r.rArm, 0.4, 0, 1.65, 0.52); straightArms(); }
      stance(0.28, 0.34, 0.36);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundHeavy(); ctx.shake(2.3); ctx.explosion(ctx.char.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xff69b4); if (ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 20) ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(58).add(new THREE.Vector3(0, 8.5, 0)), 70); }, ctx.chargeMs); },
  },

  'FAT BUU Rush': {
    id: 'FAT BUU Rush', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'Joyful belly-bump bounce -> giant clumsy haymaker',
    pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? -0.18 : 0.35); lerpRot(r.rArm, p < 0.5 ? 0.4 : -1.55, 0, 0.65, 0.5); stance(0.3, 0.4, 0.4); },
    execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0xff69b4); [0, 1].forEach(i => ctx.schedule(() => { const fin = i === 1; ctx.soundHit(fin); ctx.shake(fin ? 1.8 : 0.7); ctx.dealDamage(ctx.special.damage * (fin ? 0.6 : 0.4), fin ? ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 2.0, 0), fin ? 60 : 38); }, 110 + i * 250)); },
  },

  // --- BROLY ---
  'Eraser Cannon': {
    id: 'Eraser Cannon', tag: 'BEAM', chargeMs: 720, durationMs: 2100, signature: 'Brutal green palm-cradled meteor smasher beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.14); lerpRot(r.spine, 0.2, -0.7, 0, 0.34); lerpRot(r.rArm, -0.5, -0.4, 0.9, 0.36); lerpRot(r.lArm, 0.25, 0, -0.5, 0.3); }
      else { upright(0.32); lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.54); lerpRot(r.lArm, 0.6, 0, -0.65, 0.44); straightArms(); }
      stance(0.28, 0.5, 0.36);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.6); ctx.attachBeam(buildCustomBeam({ colorMain: 0x22c55e, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.55, sparkCount: 22, hasForks: true }), 1.32, 1400); }, ctx.chargeMs); },
  },

  'Mouth Energy Wave': {
    id: 'Mouth Energy Wave', tag: 'BEAM', chargeMs: 650, durationMs: 2100, signature: 'Wrathful roaring chest-wide mouth cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.18); lerpRot(r.spine, -0.38, 0, 0, 0.34); lerpRot(r.head, -0.68, 0, 0, 0.38); lerpRot(r.lArm, 0.35, 0, -1.32, 0.34); lerpRot(r.rArm, 0.35, 0, 1.32, 0.34); }
      else { upright(0.34); lerpRot(r.spine, 0.48, 0, 0, 0.48); lerpRot(r.head, -0.18, 0, 0, 0.48); lerpRot(r.lArm, 0.52, 0, -1.2, 0.44); lerpRot(r.rArm, 0.52, 0, 1.2, 0.44); }
      straightArms(); stance(0.3, 0.46, 0.38);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.75); ctx.attachBeam(buildCustomBeam({ colorMain: 0x84cc16, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 1.65, helixCount: 1, ringShape: 'HEX', sparkCount: 24 }), 1.52, 1420); }, ctx.chargeMs); },
  },

  'Gigantic Roar': {
    id: 'Gigantic Roar', tag: 'BEAM', chargeMs: 660, durationMs: 2200, signature: 'SSJ Broly titanic green-gold apocalyptic roar beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.2); lerpRot(r.spine, -0.45, 0, 0, 0.34); lerpRot(r.head, -0.72, 0, 0, 0.38); lerpRot(r.lArm, 0.4, 0, -1.45, 0.34); lerpRot(r.rArm, 0.4, 0, 1.45, 0.34); }
      else { upright(0.38); lerpRot(r.spine, 0.52, 0, 0, 0.48); lerpRot(r.lArm, 0.55, 0, -1.3, 0.44); lerpRot(r.rArm, 0.55, 0, 1.3, 0.44); }
      straightArms(); stance(0.32, 0.5, 0.4);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.fov(49); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(2.0); ctx.fov(74); ctx.attachBeam(buildCustomBeam({ colorMain: 0x22c55e, colorCore: 0xffe033, scale: ctx.special.scale, widthMult: 1.85, helixCount: 2, hasForks: true, sparkCount: 30 }), 1.56, 1500); }, ctx.chargeMs); },
  },

  'Full Gigantic Roar': {
    id: 'Full Gigantic Roar', tag: 'BEAM', chargeMs: 660, durationMs: 2280, signature: 'Full Power Legendary green colossal shockwave cannon',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(-0.24); lerpRot(r.spine, -0.48, 0, 0, 0.34); lerpRot(r.head, -0.75, 0, 0, 0.38); lerpRot(r.lArm, 0.45, 0, -1.55, 0.34); lerpRot(r.rArm, 0.45, 0, 1.55, 0.34); }
      else { upright(0.4); lerpRot(r.spine, 0.56, 0, 0, 0.5); lerpRot(r.lArm, 0.58, 0, -1.35, 0.45); lerpRot(r.rArm, 0.58, 0, 1.35, 0.45); }
      straightArms(); stance(0.34, 0.54, 0.42);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.fov(48); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(2.35); ctx.fov(75); ctx.attachBeam(buildCustomBeam({ colorMain: 0x22c55e, colorCore: 0xffffff, scale: ctx.special.scale, widthMult: 2.05, helixCount: 3, hasForks: true, sparkCount: 36 }), 1.62, 1560); }, ctx.chargeMs); },
  },

  'Gigantic Slam': {
    id: 'Gigantic Slam', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'Colossal two-hand bear-hug slam into dirt crater',
    pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? -0.15 : 0.6); lerpRot(r.lArm, p < 0.5 ? -2.7 : -0.5, 0.2, -0.45, 0.55); lerpRot(r.rArm, p < 0.5 ? -2.7 : -0.5, -0.2, 0.45, 0.55); stance(0.3, 0.46, 0.36); },
    execute: (ctx) => { ctx.snapToTarget(-2.5, 0, 0, 0x4ade80); ctx.schedule(() => { ctx.soundHit(false); ctx.dealDamage(ctx.special.damage * 0.35, new THREE.Vector3(0, 4.5, 0), 38); }, 110); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.1); if (ctx.target) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x22c55e); ctx.dealDamage(ctx.special.damage * 0.65, ctx.aimDir().multiplyScalar(42).add(new THREE.Vector3(0, -14, 0)), 66); }, 420); },
  },

  'Savage Lariat': {
    id: 'Savage Lariat', tag: 'RUSH', chargeMs: 90, durationMs: 780, signature: 'Wide-arm berserker green clothesline lariat',
    pose: ({ r, p, lerpRot, upright, stance, straightArms }) => { upright(0.32); straightArms(); lerpRot(r.spine, 0.22, THREE.MathUtils.lerp(-1.2, 1.2, p), 0, 0.55); lerpRot(r.rArm, -1.52, THREE.MathUtils.lerp(-1.1, 1.1, p), 0.35, 0.58); stance(0.3, 0.48, 0.36); },
    execute: (ctx) => { ctx.snapToTarget(-2.5, 0, 0, 0x84cc16); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(62).add(new THREE.Vector3(0, 6.2, 0)), 64); }, 200); },
  },

  'Blaster Meteor': {
    id: 'Blaster Meteor', tag: 'VOLLEY', chargeMs: 160, durationMs: 1050, signature: 'Broly chest-burst firing 8 raging emerald meteors in all directions',
    pose: ({ r, lerpRot, upright, stance, straightArms }) => { upright(-0.18); straightArms(); lerpRot(r.lArm, -0.3, 0, -1.55, 0.4); lerpRot(r.rArm, -0.3, 0, 1.55, 0.4); stance(0.3, 0.4, 0.36); },
    execute: (ctx) => {
      for (let i = 0; i < 8; i++) {
        ctx.schedule(() => {
          ctx.soundLight(); const orb = buildCustomSphere({ colorMain: 0x4ade80, colorCore: 0xffe033, radius: 0.38, style: 'SOLAR_FLARE' });
          const a = (i / 8) * Math.PI * 2; const sp = ctx.char.position.clone().add(new THREE.Vector3(Math.cos(a) * 1.8, 1.9, Math.sin(a) * 1.8));
          ctx.spawnProjectile({ mesh: orb, pos: sp, vel: ctx.aimDir(sp).multiplyScalar(36), damage: ctx.special.damage / 8, life: 1.9, radius: 1.4, homing: 4.5, colorMain: 0x4ade80 });
        }, 120 + i * 85);
      }
    },
  },

  'Cataclysm Rush': {
    id: 'Cataclysm Rush', tag: 'RUSH', chargeMs: 80, durationMs: 880, signature: 'Full Power Broly titanic earth-quaking triple slam',
    pose: ({ r, elapsedMs, lerpRot, upright, stance }) => { const b = Math.floor(elapsedMs / 200) % 3; upright(b === 2 ? 0.6 : 0.25); lerpRot(r.rArm, b === 1 ? -2.6 : -0.6, 0, 0.5, 0.56); lerpRot(r.lArm, b === 0 ? -2.6 : -0.6, 0, -0.5, 0.56); stance(0.32, 0.5, 0.38); },
    execute: (ctx) => { ctx.snapToTarget(-2.5, 0, 0, 0x84cc16); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.shake(fin ? 2.4 : 0.85); if (ctx.target && fin) ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0x22c55e); ctx.dealDamage(ctx.special.damage * (fin ? 0.5 : 0.25), fin ? ctx.aimDir().multiplyScalar(64).add(new THREE.Vector3(0, -14, 0)) : new THREE.Vector3(0, 3.0, 0), fin ? 68 : 40); }, 100 + i * 210)); },
  },

  'Omega Blaster': {
    id: 'Omega Blaster', tag: 'SPHERE', chargeMs: 940, durationMs: 1560, signature: 'One-hand palm emerald star compressed then hurled',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.1 : 0.32); lerpRot(r.rArm, phase === 'PREP' ? -2.2 : -1.52, 0, 0.2, 0.34); straightArms(); stance(0.28, 0.44, 0.34); },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x16a34a, colorCore: 0xd9f99d, radius: 0.78, style: 'SOLAR_FLARE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.5, 2.5, 0.5), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.65); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.5, 2.5, 0.5)), vel: ctx.aimDir().multiplyScalar(32), damage: ctx.special.damage, life: 3.3, radius: 2.4, isSphere: true, homing: 2.4, colorMain: 0x16a34a }); }, ctx.chargeMs);
    },
  },

  'Super Omega Blaster': {
    id: 'Super Omega Blaster', tag: 'SPHERE', chargeMs: 980, durationMs: 1620, signature: 'Legendary giant emerald spiked star crushing arena',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.16 : 0.38); lerpRot(r.lArm, phase === 'PREP' ? -2.85 : -1.45, 0.2, -0.5, 0.28); lerpRot(r.rArm, phase === 'PREP' ? -2.85 : -1.45, -0.2, 0.5, 0.28); straightArms(); stance(0.34, 0.5, 0.4); },
    execute: (ctx) => {
      ctx.soundCharge(); ctx.fov(74);
      const orb = buildCustomSphere({ colorMain: 0x4ade80, colorCore: 0xd9f99d, radius: 0.94, style: 'SPIKE_MINE' });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 4.2, 0), ctx.chargeMs / 1000, ctx.special.scale * 1.1);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(2.0); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 4.2, 0)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.5, radius: 2.8, isSphere: true, homing: 2.5, colorMain: 0x4ade80 }); }, ctx.chargeMs);
    },
  },

  'Planet Crusher': {
    id: 'Planet Crusher', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Broly green-gold Saturn ringed world-ender sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.14 : 0.35); lerpRot(r.rArm, phase === 'PREP' ? -2.95 : -1.5, 0, 0.18, 0.32); straightArms(); stance(0.3, 0.44, 0.34); },
    execute: (ctx) => {
      ctx.soundCharge();
      const orb = buildCustomSphere({ colorMain: 0x22c55e, colorCore: 0xffe033, radius: 0.82, style: 'SATURN_RINGS', accentColor: 0xffe033 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0.4, 3.6, 0), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.75); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0.4, 3.6, 0)), vel: ctx.aimDir().multiplyScalar(31), damage: ctx.special.damage, life: 3.4, radius: 2.5, isSphere: true, homing: 2.4, colorMain: 0x22c55e }); }, ctx.chargeMs);
    },
  },

  'Rampage Charge': {
    id: 'Rampage Charge', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Broly emerald roaring wolf-jaw battering ram',
    pose: ({ r, lerpRot, straightArms, upright, stance }) => { upright(0.55); straightArms(); lerpRot(r.rArm, -1.55, 0.2, 0.45, 0.55); lerpRot(r.lArm, -1.55, -0.2, -0.45, 0.55); stance(0.32, 0.5, 0.38); },
    execute: (ctx) => {
      ctx.soundHeavy(); const w = buildAuraAvatar({ colorMain: 0x22c55e, colorCore: 0xffffff, variant: 'WOLF_FANG', scale: 1.4 });
      ctx.registerFX(w, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(45));
      let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.1); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(62).add(new THREE.Vector3(0, 6.5, 0)), 64); } }, 30, 720);
    },
  },

  'Wrathful Crash': {
    id: 'Wrathful Crash', tag: 'DRAGON', chargeMs: 100, durationMs: 760, signature: 'Lime-green comet claw dive',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; lerpRot(r.rArm, -1.7, 0.2, 0.35, 0.55); lerpRot(r.lArm, -1.7, -0.2, -0.35, 0.55); },
    execute: (ctx) => {
      ctx.soundHeavy(); const c = buildAuraAvatar({ colorMain: 0x84cc16, colorCore: 0xffffff, variant: 'BEAST_CLAW', scale: 1.4 });
      ctx.registerFX(c, 0.76, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(46));
      let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.2) { hit = true; ctx.soundHit(true); ctx.shake(2.2); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(64).add(new THREE.Vector3(0, 7, 0)), 66); } }, 30, 720);
    },
  },

  'Legendary Charge': {
    id: 'Legendary Charge', tag: 'DRAGON', chargeMs: 90, durationMs: 780, signature: 'Towering golden-green juggernaut fist blitz',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2; lerpRot(r.rArm, -1.65, 0, 0, 0.56); lerpRot(r.lArm, 1.4, 0, -0.4, 0.48); },
    execute: (ctx) => {
      ctx.soundBeam(); const f = buildAuraAvatar({ colorMain: 0x4ade80, colorCore: 0xffffff, variant: 'GOLDEN_FIST', scale: 1.5 });
      ctx.registerFX(f, 0.78, (o) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(48));
      let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.3) { hit = true; ctx.soundHit(true); ctx.shake(2.4); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(66).add(new THREE.Vector3(0, 8, 0)), 68); } }, 30, 740);
    },
  },

  'Berserk Dragon': {
    id: 'Berserk Dragon', tag: 'DRAGON', chargeMs: 90, durationMs: 800, signature: 'Colossal lime-emerald berserk dragon shredding target',
    pose: ({ r, lerpRot, straightArms }) => { straightArms(); r.hips.rotation.x = Math.PI / 2 - 0.1; r.hips.rotation.z = 0; lerpRot(r.rArm, -1.7, 0, 0, 0.56); lerpRot(r.lArm, 1.25, 0, -0.32, 0.45); },
    execute: (ctx) => {
      ctx.slowMo(0.45, 0.35); ctx.soundBeam(); ctx.fov(74);
      const d = buildAuraAvatar({ colorMain: 0x84cc16, colorCore: 0xffffff, variant: 'EASTERN_DRAGON', scale: 1.45 });
      ctx.registerFX(d, 0.8, (o, _dt, a) => { o.position.copy(ctx.char.position).add(new THREE.Vector3(0, 1.2, 0)); o.quaternion.copy(ctx.char.mesh.quaternion); o.rotateZ(a * 9); });
      const dir = ctx.aimDir(); ctx.char.velocity.copy(dir.clone().multiplyScalar(50));
      let hit = false; ctx.scheduleInterval(() => { if (!hit && ctx.target && ctx.char.position.distanceTo(ctx.target.position) < 5.4) { hit = true; ctx.soundHit(true); ctx.hitstop(0.16); ctx.shake(2.5); ctx.explosion(ctx.target.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x22c55e); ctx.dealDamage(ctx.special.damage, dir.clone().multiplyScalar(70).add(new THREE.Vector3(0, 8.5, 0)), 70); } }, 30, 760);
    },
  },

  // --- RADITZ / NAPPA / MORO / DR GERO / GINYU FORCE / ZARBON / DODORIA ---
  'Double Sunday': {
    id: 'Double Sunday', tag: 'BEAM', chargeMs: 680, durationMs: 2050, signature: 'Signature twin parallel beams fired from both outstretched hands',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      if (phase === 'PREP') { upright(0.06); lerpRot(r.lArm, -0.35, 0, -1.55, 0.36); lerpRot(r.rArm, -0.35, 0, 1.55, 0.36); }
      else { upright(0.24); lerpRot(r.lArm, -1.58, 0.14, 0.1, 0.52); lerpRot(r.rArm, -1.58, -0.14, -0.1, 0.52); straightArms(); }
      stance(0.22, 0.44, 0.32);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.35); ctx.attachBeam(buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, scale: ctx.special.scale, twinOffsetX: 0.72, ringCount: 6 }), 1.28, 1340); }, ctx.chargeMs); },
  },

  'DX Bomber': {
    id: 'DX Bomber', tag: 'BEAM', chargeMs: 680, durationMs: 2050, signature: 'Nappa two-finger flick erupting giant flat golden sky-beam',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => {
      upright(phase === 'PREP' ? -0.14 : 0.24); straightArms(); lerpRot(r.rArm, phase === 'PREP' ? -2.75 : -1.58, 0, 0.15, 0.48); stance(0.28, 0.46, 0.34);
    },
    execute: (ctx) => { ctx.soundCharge(); ctx.schedule(() => { ctx.soundBeam(); ctx.shake(1.55); ctx.attachBeam(buildCustomBeam({ colorMain: ctx.special.colorMain, colorCore: 0xffffff, scale: ctx.special.scale, coreShape: 'FLAT', widthMult: 1.7, ringShape: 'SQUARE' }), 1.32, 1340); }, ctx.chargeMs); },
  },

  'Life Absorb': {
    id: 'Life Absorb', tag: 'SPHERE', chargeMs: 920, durationMs: 1520, signature: 'Moro raised clawed palm pulling dark-azure vortex planet sphere',
    pose: ({ r, phase, lerpRot, upright, stance, straightArms }) => { upright(phase === 'PREP' ? -0.06 : 0.28); lerpRot(r.lArm, -1.6, 0.3, -0.5, 0.34); lerpRot(r.rArm, -1.6, -0.3, 0.5, 0.34); straightArms(); stance(0.2, 0.32, 0.24); },
    execute: (ctx) => {
      ctx.soundCharge(); const orb = buildCustomSphere({ colorMain: 0x1e3a8a, colorCore: 0x38bdf8, radius: 0.78, style: 'VOID_DEATH', ringCount: 3 });
      ctx.registerChargingSphere(orb, new THREE.Vector3(0, 2.7, 0.4), ctx.chargeMs / 1000, ctx.special.scale);
      ctx.schedule(() => { ctx.removeChargingSphere(orb); ctx.soundBeam(); ctx.shake(1.55); ctx.spawnProjectile({ mesh: orb, pos: ctx.char.position.clone().add(new THREE.Vector3(0, 2.7, 0.4)), vel: ctx.aimDir().multiplyScalar(30), damage: ctx.special.damage, life: 3.3, radius: 2.3, isSphere: true, homing: 3.6, colorMain: 0x1e3a8a }); }, ctx.chargeMs);
    },
  },

  'MORO Rush': { id: 'MORO Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Ancient wizard horn-ram & dark energy palm slam', pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? 0.5 : 0.2); lerpRot(r.rArm, -1.55, 0, 0.3, 0.54); stance(0.22, 0.4, 0.3); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0x38bdf8); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 5.5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 95 + i * 190)); } },
  'DR GERO Rush': { id: 'DR GERO Rush', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'Cybernetic grab-palm drain -> ruthless toss', pose: ({ r, lerpRot, upright, stance, straightArms }) => { upright(0.22); straightArms(); lerpRot(r.rArm, -1.62, 0, 0.1, 0.54); lerpRot(r.lArm, -1.62, 0, -0.1, 0.54); stance(0.2, 0.36, 0.28); }, execute: (ctx) => { ctx.snapToTarget(-2.1, 0, 0, 0xef4444); ctx.schedule(() => { ctx.soundHit(true); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 4.5, 0)), 58); }, 260); } },
  'RADITZ Rush': { id: 'RADITZ Rush', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'Hair-whipping brutal knee-to-back-elbow ambush', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.22); lerpRot(r.rLeg, p < 0.5 ? -1.9 : 0.2, 0, 0, 0.55); lerpRot(r.rArm, p >= 0.5 ? -1.8 : 0.2, -0.5, 0.7, 0.55); stance(0.2, 0.4, 0.3); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0xa855f7); [0, 1].forEach(i => ctx.schedule(() => { const fin = i === 1; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.55 : 0.45), fin ? ctx.aimDir().multiplyScalar(48).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 1.5, 0), fin ? 56 : 36); }, 110 + i * 230)); } },
  'NAPPA Rush': { id: 'NAPPA Rush', tag: 'RUSH', chargeMs: 90, durationMs: 820, signature: 'Giant earth-shaking stomp -> brute overhead club slam', pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? -0.1 : 0.58); lerpRot(r.lArm, p < 0.5 ? -2.7 : -0.5, 0, -0.35, 0.52); lerpRot(r.rArm, p < 0.5 ? -2.7 : -0.5, 0, 0.35, 0.52); stance(0.32, 0.48, 0.36); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xfacc15); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, -12, 0)), 62); }, 280); } },
  'GINYU Rush': { id: 'GINYU Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Theatrical Ginyu Force pose-blink into Milky Cannon elbow', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.14); lerpRot(r.spine, 0.1, p < 0.4 ? -0.9 : 0.85, 0.25, 0.55); lerpRot(r.rArm, -1.65, 0, 0.5, 0.55); stance(0.22, 0.38, 0.28); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xa855f7); [0, 1, 2].forEach(i => ctx.schedule(() => { const fin = i === 2; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.48 : 0.26), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 5, 0)) : new THREE.Vector3(0, 0.5, 0), fin ? 58 : 34); }, 100 + i * 185)); } },
  'JEICE Rush': { id: 'JEICE Rush', tag: 'RUSH', chargeMs: 80, durationMs: 780, signature: 'Crimson Crusher Ball windup pitch -> blazing spiral slap', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.18); lerpRot(r.spine, 0.15, THREE.MathUtils.lerp(-1.1, 1.1, p), 0, 0.55); lerpRot(r.rArm, -2.0, -0.3, 0.6, 0.56); stance(0.2, 0.38, 0.26); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xef4444); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(1.6); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(52).add(new THREE.Vector3(0, 5.5, 0)), 58); }, 230); } },
  'BURTER Rush': { id: 'BURTER Rush', tag: 'RUSH', chargeMs: 70, durationMs: 820, signature: 'Blue Hurricane tornado spin darting 4 times around target', pose: ({ r, p, lerpRot }) => { r.hips.rotation.y = p * Math.PI * 10; lerpRot(r.lArm, -1.5, 0, -1.5, 0.5); lerpRot(r.rArm, -1.5, 0, 1.5, 0.5); }, execute: (ctx) => { [0, 1, 2, 3].forEach(i => ctx.schedule(() => { ctx.afterimage(ctx.char); ctx.snapToTarget(-2.3, 0.3, i * 1.6, 0x38bdf8); const fin = i === 3; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.4 : 0.2), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, 6, 0)) : new THREE.Vector3(0, 0.8, 0), fin ? 56 : 32); }, 75 + i * 135)); } },
  'RECOOME Rush': { id: 'RECOOME Rush', tag: 'RUSH', chargeMs: 90, durationMs: 840, signature: 'Giant pro-wrestling elbow drop & booming clothesline', pose: ({ r, p, lerpRot, upright, stance }) => { upright(p < 0.5 ? -0.15 : 0.5); lerpRot(r.rArm, -1.55, 0, 0.85, 0.55); stance(0.3, 0.46, 0.36); }, execute: (ctx) => { ctx.snapToTarget(-2.4, 0, 0, 0xf97316); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(2.0); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(56).add(new THREE.Vector3(0, 6, 0)), 62); }, 280); } },
  'ZARBON Rush': { id: 'ZARBON Rush', tag: 'RUSH', chargeMs: 80, durationMs: 800, signature: 'Elegant soaring swallow-kick -> ruthless choke slam', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.16); lerpRot(r.rLeg, p < 0.55 ? -2.2 : 0.2, 0, -0.35, 0.55); lerpRot(r.lArm, p >= 0.55 ? -1.55 : 0.3, 0, -0.25, 0.5); stance(0.18, 0.34, 0.24); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0.3, 0, 0x22c55e); [0, 1].forEach(i => ctx.schedule(() => { const fin = i === 1; ctx.soundHit(fin); ctx.dealDamage(ctx.special.damage * (fin ? 0.55 : 0.45), fin ? ctx.aimDir().multiplyScalar(50).add(new THREE.Vector3(0, -8, 0)) : new THREE.Vector3(0, 2.2, 0), fin ? 58 : 36); }, 100 + i * 220)); } },
  'DODORIA Rush': { id: 'DODORIA Rush', tag: 'RUSH', chargeMs: 90, durationMs: 800, signature: 'Heavy pink bull-headbutt charge into blasting palm', pose: ({ r, p, lerpRot, upright, stance }) => { upright(0.55); lerpRot(r.head, 0.4, 0, 0, 0.55); lerpRot(r.rArm, p > 0.5 ? -1.6 : 0.5, 0, 0.4, 0.55); stance(0.3, 0.46, 0.36); }, execute: (ctx) => { ctx.snapToTarget(-2.3, 0, 0, 0xf472b6); ctx.schedule(() => { ctx.soundHit(true); ctx.shake(1.85); ctx.dealDamage(ctx.special.damage, ctx.aimDir().multiplyScalar(54).add(new THREE.Vector3(0, 5.5, 0)), 60); }, 220); } },
};
