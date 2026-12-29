import * as THREE from 'three';
import {
  getSkinMuscleTexture,
  getClothTorsoTexture,
  getPantsTexture,
  getBeltTexture,
  getBootTexture,
} from './CharacterTextures';

export interface FormOverlayTargets {
  style: string;
  formName: string;
  chest: THREE.Group;
  head: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  lArm: THREE.Group;
  lForearm: THREE.Group;
  rArm: THREE.Group;
  rForearm: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
  hairGroup: THREE.Group;
  skinMat: THREE.MeshToonMaterial;
  skinPlainMat: THREE.MeshToonMaterial;
  skinNeckMat: THREE.MeshToonMaterial;
  skinTorsoMat: THREE.MeshToonMaterial;
  clothTorsoMat: THREE.MeshToonMaterial;
  abMat: THREE.MeshToonMaterial;
  pantsMat: THREE.MeshToonMaterial;
  pelvisMat: THREE.MeshToonMaterial;
  beltMat: THREE.MeshToonMaterial;
  wristMat: THREE.MeshToonMaterial;
  bootMat: THREE.MeshToonMaterial;
  bootFootMat: THREE.MeshToonMaterial;
  secMat: THREE.MeshToonMaterial;
  baseBootStripeColor: number | null;
  baseBootTrimColor: number | null;
  isArmorOutfit: boolean;
}

const OVERLAY_TAG = '__formOverlay';
const ORIG_KEY = '__origMatState';

interface OrigMatState {
  map: THREE.Texture | null;
  color: number;
  emissive: number;
  emissiveIntensity: number;
}

function saveOrig(mat: THREE.MeshToonMaterial): OrigMatState {
  if (!mat.userData[ORIG_KEY]) {
    mat.userData[ORIG_KEY] = {
      map: mat.map,
      color: mat.color.getHex(),
      emissive: mat.emissive.getHex(),
      emissiveIntensity: mat.emissiveIntensity,
    } as OrigMatState;
  }
  return mat.userData[ORIG_KEY] as OrigMatState;
}

function restoreMat(mat: THREE.MeshToonMaterial) {
  const o = saveOrig(mat);
  mat.map = o.map;
  mat.color.setHex(o.color);
  mat.emissive.setHex(o.emissive);
  mat.emissiveIntensity = o.emissiveIntensity;
  mat.needsUpdate = true;
}

function overrideMatSolid(
  mat: THREE.MeshToonMaterial,
  colorHex: number,
  emissiveHex = 0x000000,
  emissiveIntensity = 0
) {
  saveOrig(mat);
  mat.map = null;
  mat.color.setHex(colorHex);
  mat.emissive.setHex(emissiveHex);
  mat.emissiveIntensity = emissiveIntensity;
  mat.needsUpdate = true;
}

function overrideMatMap(
  mat: THREE.MeshToonMaterial,
  tex: THREE.Texture,
  tintHex = 0xffffff,
  emissiveHex = 0x000000,
  emissiveIntensity = 0
) {
  saveOrig(mat);
  mat.map = tex;
  mat.color.setHex(tintHex);
  mat.emissive.setHex(emissiveHex);
  mat.emissiveIntensity = emissiveIntensity;
  mat.needsUpdate = true;
}

function clearOverlays(groups: THREE.Group[]) {
  for (const g of groups) {
    for (let i = g.children.length - 1; i >= 0; i--) {
      if (g.children[i].userData[OVERLAY_TAG]) {
        g.remove(g.children[i]);
      }
    }
  }
}

function tagAdd(parent: THREE.Group, obj: THREE.Object3D) {
  obj.userData[OVERLAY_TAG] = true;
  parent.add(obj);
}

function setAllSkin(
  t: FormOverlayTargets,
  hex: number,
  emissiveHex = 0x000000,
  emissiveIntensity = 0
) {
  overrideMatMap(t.skinMat, getSkinMuscleTexture(hex, 'ARM'), 0xffffff, emissiveHex, emissiveIntensity);
  overrideMatMap(t.skinNeckMat, getSkinMuscleTexture(hex, 'NECK'), 0xffffff, emissiveHex, emissiveIntensity);
  overrideMatMap(t.skinTorsoMat, getSkinMuscleTexture(hex, 'TORSO'), 0xffffff, emissiveHex, emissiveIntensity);
  overrideMatSolid(t.skinPlainMat, hex, emissiveHex, emissiveIntensity);
}

function setAllPants(t: FormOverlayTargets, hex: number, emissiveHex = 0x000000, emissiveIntensity = 0) {
  const tex = getPantsTexture(hex);
  overrideMatMap(t.pantsMat, tex, 0xffffff, emissiveHex, emissiveIntensity);
  overrideMatMap(t.pelvisMat, tex, 0xffffff, emissiveHex, emissiveIntensity);
}

function setAllTorso(t: FormOverlayTargets, hex: number, isArmor: boolean, emissiveHex = 0x000000, emissiveIntensity = 0) {
  const tex = getClothTorsoTexture(hex, isArmor);
  overrideMatMap(t.clothTorsoMat, tex, 0xffffff, emissiveHex, emissiveIntensity);
  overrideMatMap(t.abMat, tex, 0xffffff, emissiveHex, emissiveIntensity);
}

function setAllBoots(t: FormOverlayTargets, hex: number) {
  overrideMatMap(t.bootMat, getBootTexture(hex, t.baseBootStripeColor, t.baseBootTrimColor), 0xffffff);
  overrideMatSolid(t.bootFootMat, hex);
}

/**
 * Dynamically swaps 3D form overlays, fur/armor plates, horns, masks, caps,
 * and crisp cel-shaded canvas textures (zero muddy color multiplies!) so
 * EVERY transformation looks dramatically distinct!
 */
export function applyFormVisualOverlays(
  t: FormOverlayTargets
): { overrideEyeStyle?: 'SSJ4' | 'FRIEZA' | 'CELL' | 'SMIRK_EVIL'; overrideSkinHex?: number } {
  const { style, formName, chest, head, hips, spine, lArm, lForearm, rArm, rForearm, lLeg, rLeg } = t;
  const fn = formName.toLowerCase();

  // 1. Clean any prior dynamic form attachments
  clearOverlays([chest, head, hips, spine, lArm, lForearm, rArm, rForearm, lLeg, rLeg]);

  // 2. Restore exact original materials (map + color + emissive) and scales
  [
    t.skinMat, t.skinPlainMat, t.skinNeckMat, t.skinTorsoMat,
    t.clothTorsoMat, t.abMat, t.pantsMat, t.pelvisMat,
    t.beltMat, t.wristMat, t.bootMat, t.bootFootMat, t.secMat,
  ].forEach(restoreMat);

  t.spine.scale.set(1, 1, 1);
  t.chest.scale.set(1, 1, 1);
  t.head.scale.set(1, 1, 1);
  t.lArm.scale.set(1, 1, 1);
  t.lForearm.scale.set(1, 1, 1);
  t.rArm.scale.set(1, 1, 1);
  t.rForearm.scale.set(1, 1, 1);
  t.lLeg.scale.set(1, 1, 1);
  t.rLeg.scale.set(1, 1, 1);

  // Restore any base extras previously hidden (e.g., Android 13 cap, tails, gi flaps)
  head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = true; });
  chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = true; });
  hips.traverse((o) => { if (o.userData.isBaseTail) o.visible = true; });

  // === 1. GT GOKU -> ICONIC SSJ4 TRANSFORMATION! ===
  if (style === 'GT_GOKU' && fn.includes('ssj4')) {
    const redFurHex = 0xc21e32;
    const bareTanHex = 0xf4cfa8;
    const goldSashHex = 0xf0c430;
    const navyPantsHex = 0x263c78;

    const redFur = new THREE.MeshToonMaterial({ color: redFurHex });
    const bareTan = new THREE.MeshToonMaterial({ color: bareTanHex });
    const goldSash = new THREE.MeshToonMaterial({ color: goldSashHex });

    // Hide kid blue gi lapels, shoulder flaps, and brown monkey tail
    chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
    hips.traverse((o) => { if (o.userData.isBaseTail) o.visible = false; });

    // Re-skin torso & abdomen directly to vivid crimson monkey fur! (ZERO blue shirt poking through!)
    overrideMatSolid(t.clothTorsoMat, redFurHex);
    overrideMatSolid(t.abMat, redFurHex);
    overrideMatSolid(t.wristMat, 0x263c78);
    setAllSkin(t, bareTanHex);
    setAllPants(t, navyPantsHex);
    overrideMatMap(t.beltMat, getBeltTexture(goldSashHex));
    setAllBoots(t, 0x1e2028);

    // Sculpted muscular bare tan center chest & abs peeking cleanly between fur sides!
    const bareChest = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.31, 0.08), bareTan);
    bareChest.position.set(0, 0.19, 0.145);
    tagAdd(chest, bareChest);
    const bareAbs = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.19, 0.07), bareTan);
    bareAbs.position.set(0, 0.11, 0.118);
    tagAdd(spine, bareAbs);

    // Thick crimson fur tufts wrapping chest edges, shoulders, upper arms & forearms!
    [-1, 1].forEach((side) => {
      const pecFur = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), redFur);
      pecFur.scale.set(0.85, 1.35, 0.9);
      pecFur.position.set(side * 0.17, 0.21, 0.07);
      tagAdd(chest, pecFur);

      const shFur = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), redFur);
      shFur.position.set(side * 0.26, 0.31, 0);
      tagAdd(chest, shFur);

      // Spiked fur ruff collar around traps
      const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 5), redFur);
      ruff.position.set(side * 0.22, 0.36, -0.02);
      ruff.rotation.z = side * -0.55;
      tagAdd(chest, ruff);

      const armFur = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.28, 10), redFur);
      armFur.position.set(0, -0.14, 0);
      tagAdd(side < 0 ? lArm : rArm, armFur);

      const foreFur = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.068, 0.17, 10), redFur);
      foreFur.position.set(0, -0.075, 0);
      tagAdd(side < 0 ? lForearm : rForearm, foreFur);
    });

    // Bright gold waist sash draped over hips!
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.115, 14), goldSash);
    sash.position.set(0, 0.15, 0);
    tagAdd(hips, sash);

    // Iconic crimson-red SSJ4 monkey tail!
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, -0.12),
      new THREE.Vector3(0.04, -0.06, -0.36),
      new THREE.Vector3(0.14, -0.05, -0.62),
      new THREE.Vector3(0.2, 0.18, -0.78),
      new THREE.Vector3(0.12, 0.38, -0.82),
    ]);
    tagAdd(hips, new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.036, 8, false), redFur));

    // Adult muscular heroic SSJ4 build!
    t.spine.scale.set(1.06, 1.04, 1.06);
    t.chest.scale.set(1.16, 1.08, 1.14);
    t.head.scale.set(1 / 1.16, 1 / 1.08, 1 / 1.14);
    t.lArm.scale.set(1.16, 1.04, 1.16);
    t.rArm.scale.set(1.16, 1.04, 1.16);
    return { overrideEyeStyle: 'SSJ4', overrideSkinHex: bareTanHex };
  }

  // === 2. COOLER -> FINAL FORM (White mask + 4 royal horns + shoulder blades) & METAL COOLER ===
  if (style === 'COOLER') {
    if (fn.includes('final')) {
      const whiteArmor = new THREE.MeshToonMaterial({ color: 0xf4f4f8 });
      const darkPurple = new THREE.MeshToonMaterial({ color: 0x452068 });
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.115, 0.085), whiteArmor);
      mask.position.set(0, -0.052, 0.135);
      tagAdd(head, mask);
      [-1, 1].forEach((side) => {
        const bigHorn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), whiteArmor);
        bigHorn.position.set(side * 0.14, 0.23, -0.04);
        bigHorn.rotation.set(-0.35, 0, side * -0.45);
        tagAdd(head, bigHorn);
        const lowHorn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 5), whiteArmor);
        lowHorn.position.set(side * 0.17, 0.09, -0.02);
        lowHorn.rotation.set(-0.2, 0, side * -0.85);
        tagAdd(head, lowHorn);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.095, 0.24), whiteArmor);
        blade.position.set(side * 0.34, 0.36, 0);
        blade.rotation.z = side * -0.35;
        tagAdd(chest, blade);
      });
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, 0.19), darkPurple);
      crest.position.set(0, 0.165, -0.02);
      tagAdd(head, crest);
      setAllTorso(t, 0x5c2e8a, true);
      setAllPants(t, 0x5c2e8a);
      setAllSkin(t, 0x6b3a9c);
      t.chest.scale.set(1.2, 1.08, 1.18);
      t.head.scale.set(1 / 1.2, 1 / 1.08, 1 / 1.18);
      return { overrideEyeStyle: 'FRIEZA', overrideSkinHex: 0x6b3a9c };
    } else if (fn.includes('metal')) {
      setAllSkin(t, 0xb8c8dc, 0x38bdf8, 0.14);
      setAllTorso(t, 0x94a3b8, true, 0x38bdf8, 0.12);
      setAllPants(t, 0x8ea0b8, 0x38bdf8, 0.1);
      setAllBoots(t, 0x64748b);
      overrideMatSolid(t.wristMat, 0x64748b);
      overrideMatSolid(t.secMat, 0x64748b);
      return { overrideSkinHex: 0xaab8cc, overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 3. FRIEZA -> 1st / 2nd / 3rd / Final / Full Power / Mecha / Golden / Black ===
  if (style === 'FRIEZA') {
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf4f4f8 });
    const blackMat = new THREE.MeshToonMaterial({ color: 0x18181e });
    if (fn.includes('1st') || fn.includes('first')) {
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.2, 5), blackMat);
        h.position.set(side * 0.14, 0.12, 0);
        h.rotation.z = side * -0.78;
        tagAdd(head, h);
      });
    } else if (fn.includes('2nd') || fn.includes('second')) {
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.34, 5), blackMat);
        h.position.set(side * 0.14, 0.2, 0);
        h.rotation.z = side * -0.35;
        tagAdd(head, h);
      });
      t.chest.scale.set(1.22, 1.12, 1.2);
      t.head.scale.set(1 / 1.22, 1 / 1.12, 1 / 1.2);
    } else if (fn.includes('3rd') || fn.includes('third')) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), whiteMat);
      dome.scale.set(1.0, 1.1, 2.2);
      dome.position.set(0, 0.14, -0.2);
      tagAdd(head, dome);
      t.chest.scale.set(1.26, 1.1, 1.24);
      t.head.scale.set(1 / 1.26, 1 / 1.1, 1 / 1.24);
    } else if (fn.includes('full power')) {
      // Buffed 100% Frieza physique!
      t.chest.scale.set(1.34, 1.14, 1.3);
      t.head.scale.set(1 / 1.34, 1 / 1.14, 1 / 1.3);
      t.lArm.scale.set(1.36, 1.06, 1.36);
      t.rArm.scale.set(1.36, 1.06, 1.36);
      t.lLeg.scale.set(1.16, 1.04, 1.16);
      t.rLeg.scale.set(1.16, 1.04, 1.16);
      return { overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('mecha')) {
      const metal = new THREE.MeshToonMaterial({ color: 0xb8c0cc });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.26), metal);
      plate.position.set(-0.08, 0.08, 0.02);
      tagAdd(head, plate);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
      lens.position.set(-0.06, 0.03, 0.155);
      tagAdd(head, lens);
      setAllTorso(t, 0x9aa4b2, true);
      setAllPants(t, 0x9aa4b2);
    } else if (fn.includes('golden')) {
      setAllSkin(t, 0xf2c62a, 0xf59e0b, 0.18);
      setAllTorso(t, 0xf5c420, false, 0xf59e0b, 0.16);
      setAllPants(t, 0xe6b41c, 0xf59e0b, 0.12);
      overrideMatSolid(t.secMat, 0x7e22ce);
      return { overrideSkinHex: 0xf2c62a, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('black')) {
      setAllSkin(t, 0x26262e, 0x80389c, 0.16);
      setAllTorso(t, 0x1e1e26, false, 0x452068, 0.16);
      setAllPants(t, 0x181820);
      overrideMatSolid(t.secMat, 0x9333ea);
      return { overrideSkinHex: 0x2c2c36, overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 4. CELL -> SUPER PERFECT (Glowing golden lightning aura + sculpted wings!) ===
  if (style === 'CELL' && fn.includes('super')) {
    setAllSkin(t, 0x62b84a, 0xfacc15, 0.14);
    t.chest.scale.set(1.12, 1.06, 1.1);
    t.head.scale.set(1 / 1.12, 1 / 1.06, 1 / 1.1);
    return { overrideSkinHex: 0x62b84a, overrideEyeStyle: 'CELL' };
  }

  // === 5. FAT BUU -> EVIL BUU (gaunt skinny grey) -> SUPER BUU (tall athletic bare pink!) ===
  if (style === 'FAT_BUU') {
    if (fn.includes('evil')) {
      const greySkin = 0x8a7e94;
      setAllSkin(t, greySkin);
      setAllTorso(t, 0x282430, false);
      setAllPants(t, 0xf2f2f6);
      overrideMatSolid(t.wristMat, 0x282430);
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      t.spine.scale.set(0.62, 1.08, 0.62);
      t.chest.scale.set(0.68, 1.04, 0.66);
      t.head.scale.set(1 / 0.68, 1 / 1.04, 1 / 0.66);
      t.lArm.scale.set(0.7, 1.05, 0.7);
      t.rArm.scale.set(0.7, 1.05, 0.7);
      return { overrideSkinHex: greySkin, overrideEyeStyle: 'SMIRK_EVIL' };
    } else if (fn.includes('super')) {
      const pinkSkin = 0xf472a8;
      setAllSkin(t, pinkSkin);
      overrideMatMap(t.clothTorsoMat, getSkinMuscleTexture(pinkSkin, 'TORSO'));
      overrideMatMap(t.abMat, getSkinMuscleTexture(pinkSkin, 'TORSO'));
      setAllPants(t, 0xf4f4f8);
      overrideMatSolid(t.wristMat, 0x1e2028);
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      t.spine.scale.set(0.74, 1.06, 0.72);
      t.chest.scale.set(0.96, 1.08, 0.88);
      t.head.scale.set(1 / 0.96, 1 / 1.08, 1 / 0.88);
      t.lArm.scale.set(0.98, 1.05, 0.98);
      t.rArm.scale.set(0.98, 1.05, 0.98);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'SMIRK_EVIL' };
    }
  }

  // === 6. BUU -> KID BUU (Sleeker feral frame + bright bubblegum pink!) ===
  if (style === 'BUU' && fn.includes('kid')) {
    const pinkSkin = 0xff76b8;
    setAllSkin(t, pinkSkin);
    setAllPants(t, 0xf4f4f8);
    overrideMatSolid(t.wristMat, 0x1e2028);
    t.chest.scale.set(0.9, 0.92, 0.9);
    t.head.scale.set(1 / 0.9, 1 / 0.92, 1 / 0.9);
    return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'SMIRK_EVIL' };
  }

  // === 7. TOPPO -> GOD OF DESTRUCTION (Bare plum-violet muscular chest + Hakai rune!) ===
  if (style === 'TOPPO' && fn.includes('destruction')) {
    const plumSkin = 0x623c84;
    setAllSkin(t, plumSkin, 0x9333ea, 0.14);
    overrideMatMap(t.clothTorsoMat, getSkinMuscleTexture(plumSkin, 'TORSO'), 0xffffff, 0x9333ea, 0.12);
    overrideMatMap(t.abMat, getSkinMuscleTexture(plumSkin, 'TORSO'), 0xffffff, 0x9333ea, 0.12);
    setAllPants(t, 0x201828);
    const rune = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.018, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xe879f9 })
    );
    rune.position.set(0, 0.22, 0.195);
    tagAdd(chest, rune);
    t.chest.scale.set(1.18, 1.08, 1.16);
    t.head.scale.set(1 / 1.18, 1 / 1.08, 1 / 1.16);
    return { overrideSkinHex: plumSkin };
  }

  // === 8. ANDROID 13 -> SUPER 13 (Removes cap, blue-teal skin, dark vest, huge bulk!) ===
  if (style === 'ANDROID_13' && fn.includes('super')) {
    head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
    setAllSkin(t, 0x4ba0c8);
    setAllTorso(t, 0x262632, false);
    setAllPants(t, 0x262632);
    t.chest.scale.set(1.26, 1.12, 1.24);
    t.head.scale.set(1 / 1.26, 1 / 1.12, 1 / 1.24);
    t.lArm.scale.set(1.26, 1.05, 1.26);
    t.rArm.scale.set(1.26, 1.05, 1.26);
    return { overrideSkinHex: 0x4ba0c8, overrideEyeStyle: 'SMIRK_EVIL' };
  }

  // === 9. MASTER ROSHI -> MAX POWER (Shirtless massive buff physique!) ===
  if (style === 'ROSHI' && fn.includes('max')) {
    const buffSkin = 0xf0ccb0;
    chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
    overrideMatMap(t.clothTorsoMat, getSkinMuscleTexture(buffSkin, 'TORSO'));
    overrideMatMap(t.abMat, getSkinMuscleTexture(buffSkin, 'TORSO'));
    t.chest.scale.set(1.38, 1.14, 1.32);
    t.head.scale.set(1 / 1.38, 1 / 1.14, 1 / 1.32);
    t.lArm.scale.set(1.4, 1.06, 1.4);
    t.rArm.scale.set(1.4, 1.06, 1.4);
    return { overrideSkinHex: buffSkin };
  }

  // === 10. TAO PAI PAI -> CYBORG (Metal chest + arm + glowing red cyber visor!) ===
  if (style === 'TAO' && fn.includes('cyborg')) {
    const steel = new THREE.MeshToonMaterial({ color: 0x9ca3af });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.08), steel);
    plate.position.set(0.06, 0.19, 0.145);
    tagAdd(chest, plate);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    visor.position.set(0.06, 0.03, 0.158);
    tagAdd(head, visor);
    const metalArm = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.34, 8), steel);
    metalArm.position.set(0, -0.15, 0);
    tagAdd(rArm, metalArm);
  }

  // === 11. BABY VEGETA -> SUPER BABY 2 (Huge golden royal pauldrons!) ===
  if (style === 'BABY_VEGETA' && fn.includes('2')) {
    const gold = new THREE.MeshToonMaterial({ color: 0xf0c430 });
    const red = new THREE.MeshToonMaterial({ color: 0xdc2626 });
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.26), gold);
      p.position.set(side * 0.29, 0.35, 0);
      p.rotation.z = side * -0.28;
      tagAdd(chest, p);
      const tRed = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.025, 0.27), red);
      tRed.position.set(side * 0.29, 0.385, 0);
      tRed.rotation.z = side * -0.28;
      tagAdd(chest, tRed);
    });
    t.chest.scale.set(1.12, 1.05, 1.1);
    t.head.scale.set(1 / 1.12, 1 / 1.05, 1 / 1.1);
  }

  // === 12. OMEGA SHENRON -> FULL OMEGA (Glowing 7 Dragon Balls!) ===
  if (style === 'OMEGA_SHENRON' && fn.includes('full')) {
    const dbMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    [[0, 0.28], [-0.09, 0.23], [0.09, 0.23], [-0.1, 0.14], [0.1, 0.14], [-0.045, 0.08], [0.045, 0.08]].forEach(([x, y]) => {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), dbMat);
      orb.position.set(x, y, 0.195);
      tagAdd(chest, orb);
    });
    t.chest.scale.set(1.16, 1.08, 1.14);
    t.head.scale.set(1 / 1.16, 1 / 1.08, 1 / 1.14);
  }

  // === 13. REMAINING DRAMATIC TRANSFORMS ===
  if (style === 'ZARBON' && fn.includes('monster')) {
    setAllSkin(t, 0x2c6e44);
    chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
    t.chest.scale.set(1.32, 1.12, 1.26);
    t.head.scale.set(1 / 1.32, 1 / 1.12, 1 / 1.26);
    t.lArm.scale.set(1.3, 1.04, 1.3);
    t.rArm.scale.set(1.3, 1.04, 1.3);
    return { overrideSkinHex: 0x2c6e44, overrideEyeStyle: 'SMIRK_EVIL' };
  }
  if (style === 'GARLIC_JR' && fn.includes('super')) {
    setAllSkin(t, 0x623c84);
    t.chest.scale.set(1.34, 1.14, 1.3);
    t.head.scale.set(1 / 1.34, 1 / 1.14, 1 / 1.3);
    t.lArm.scale.set(1.36, 1.06, 1.36);
    t.rArm.scale.set(1.36, 1.06, 1.36);
    return { overrideSkinHex: 0x623c84, overrideEyeStyle: 'SMIRK_EVIL' };
  }
  if (style === 'GENERAL_RILLDO' && fn.includes('hyper')) {
    setAllSkin(t, 0xcbd5e1, 0x38bdf8, 0.16);
    setAllTorso(t, 0x94a3b8, true, 0x38bdf8, 0.14);
    setAllPants(t, 0x94a3b8, 0x38bdf8, 0.12);
    return { overrideSkinHex: 0xcbd5e1 };
  }
  if (style === 'FROST' && fn.includes('full')) {
    setAllSkin(t, 0xd8ecff, 0x0ea5e9, 0.12);
    t.chest.scale.set(1.18, 1.06, 1.16);
    t.head.scale.set(1 / 1.18, 1 / 1.06, 1 / 1.16);
    return { overrideSkinHex: 0xd8ecff };
  }
  if (style === 'GAS' && fn.includes('awakened')) {
    setAllSkin(t, 0xc2d8e8, 0x7dd3fc, 0.18);
    t.chest.scale.set(1.14, 1.08, 1.12);
    t.head.scale.set(1 / 1.14, 1 / 1.08, 1 / 1.12);
    return { overrideSkinHex: 0xc2d8e8 };
  }
  if (style === 'BOJACK' && fn.includes('full')) {
    setAllSkin(t, 0x208860);
    t.chest.scale.set(1.28, 1.12, 1.24);
    t.head.scale.set(1 / 1.28, 1 / 1.12, 1 / 1.24);
    t.lArm.scale.set(1.26, 1.06, 1.26);
    t.rArm.scale.set(1.26, 1.06, 1.26);
    return { overrideSkinHex: 0x208860, overrideEyeStyle: 'SMIRK_EVIL' };
  }
  if (style === 'UUB' && fn.includes('majuub')) {
    setAllTorso(t, 0xdc2626, false);
    overrideMatMap(t.beltMat, getBeltTexture(0xf0c430));
    setAllPants(t, 0xf2f2f6);
    overrideMatSolid(t.wristMat, 0x202028);
  }
  if (style === 'TURLES' && fn.includes('fruit')) {
    t.chest.scale.set(1.16, 1.08, 1.14);
    t.head.scale.set(1 / 1.16, 1 / 1.08, 1 / 1.14);
    t.lArm.scale.set(1.14, 1.04, 1.14);
    t.rArm.scale.set(1.14, 1.04, 1.14);
  }
  if (style === 'LORD_SLUG' && fn.includes('giant')) {
    t.chest.scale.set(1.14, 1.06, 1.12);
    t.head.scale.set(1 / 1.14, 1 / 1.06, 1 / 1.12);
  }
  if (style === 'PICCOLO' && fn.includes('orange')) {
    const orangeHex = 0xf28518;
    setAllSkin(t, orangeHex);
    t.chest.scale.set(1.22, 1.1, 1.2);
    t.head.scale.set(1 / 1.22, 1 / 1.1, 1 / 1.2);
    t.lArm.scale.set(1.22, 1.04, 1.22);
    t.rArm.scale.set(1.22, 1.04, 1.22);
    return { overrideSkinHex: orangeHex };
  }
  if (style === 'FUSED_ZAMASU' && fn.includes('corrupted')) {
    const corruptHex = 0x7b3db8;
    overrideMatMap(t.skinMat, getSkinMuscleTexture(corruptHex, 'ARM'));
    overrideMatSolid(t.skinPlainMat, corruptHex);
    t.rArm.scale.set(1.42, 1.08, 1.42);
    t.chest.scale.set(1.14, 1.06, 1.12);
    t.head.scale.set(1 / 1.14, 1 / 1.06, 1 / 1.12);
    return { overrideSkinHex: 0x7b3db8, overrideEyeStyle: 'SMIRK_EVIL' };
  }

  if (style === 'JIREN' && fn.includes('full power')) {
    const jirenSkinHex = 0xc2bccf;
    // Upper Pride Trooper uniform shredded off -> bare ultra-muscular grey chest & abs with crimson heat sheen!
    setAllSkin(t, jirenSkinHex, 0xb91c1c, 0.14);
    overrideMatMap(t.clothTorsoMat, getSkinMuscleTexture(jirenSkinHex, 'TORSO'), 0xffffff, 0xb91c1c, 0.14);
    overrideMatMap(t.abMat, getSkinMuscleTexture(jirenSkinHex, 'TORSO'), 0xffffff, 0xb91c1c, 0.14);
    // Keep black lower Pride Trooper pants + crimson waist trim + white boots
    setAllPants(t, 0x18181d);
    overrideMatMap(t.beltMat, getBeltTexture(0xd32f2f));
    overrideMatSolid(t.wristMat, 0xf2f2f4);
    setAllBoots(t, 0xf2f2f4);
    // Hide base chest shirt extras if any
    chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
    // Sculpted glowing crimson energy rim veins / fiery battle-damaged belt edge
    const waistTear = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.022, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0x262028 })
    );
    waistTear.rotation.x = Math.PI / 2;
    waistTear.position.set(0, 0.185, 0);
    tagAdd(hips, waistTear);
    // Massive pumped Full Power physique!
    t.spine.scale.set(1.16, 1.06, 1.14);
    t.chest.scale.set(1.32, 1.12, 1.28);
    t.head.scale.set(1 / 1.32, 1 / 1.12, 1 / 1.28);
    t.lArm.scale.set(1.34, 1.06, 1.34);
    t.rArm.scale.set(1.34, 1.06, 1.34);
    t.lForearm.scale.set(1.14, 1.02, 1.14);
    t.rForearm.scale.set(1.14, 1.02, 1.14);
    t.lLeg.scale.set(1.14, 1.02, 1.14);
    t.rLeg.scale.set(1.14, 1.02, 1.14);
    return { overrideSkinHex: jirenSkinHex };
  }

  return {};
}
