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

  // Restore any base extras previously hidden (e.g., Android 13 cap, tails, gi flaps, Gas coat tails, Buu tentacle)
  head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = true; if (o.userData.isBaseBuuTentacle) o.visible = true; });
  chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = true; });
  hips.traverse((o) => { if (o.userData.isBaseTail || o.userData.isBaseChestExtra) o.visible = true; });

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

  // === 2. COOLER -> BASE (vivid royal purple) / FINAL FORM (white faceplate + 4 royal horns + sapphire gem) / METAL COOLER (bright chrome silver-cyan!) ===
  if (style === 'COOLER') {
    const sapphireGemMat = new THREE.MeshBasicMaterial({ color: 0x22a8ff });
    if (fn.includes('final')) {
      const whiteArmor = new THREE.MeshToonMaterial({ color: 0xf8f8ff, emissive: 0x281840, emissiveIntensity: 0.08 });
      const brightPurple = new THREE.MeshToonMaterial({ color: 0x8238c8, emissive: 0x421478, emissiveIntensity: 0.18 });
      // Sleek white faceplate mask covering jaw/mouth
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.125, 0.095), whiteArmor);
      mask.position.set(0, -0.052, 0.138);
      tagAdd(head, mask);
      const maskRidge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.03), whiteArmor);
      maskRidge.position.set(0, 0.02, 0.17);
      tagAdd(head, maskRidge);
      // Iconic 4 sweeping white royal horns + wide shoulder blades
      [-1, 1].forEach((side) => {
        const bigHorn = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.46, 5), whiteArmor);
        bigHorn.position.set(side * 0.145, 0.24, -0.04);
        bigHorn.rotation.set(-0.35, 0, side * -0.45);
        tagAdd(head, bigHorn);
        const lowHorn = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.30, 5), whiteArmor);
        lowHorn.position.set(side * 0.175, 0.09, -0.02);
        lowHorn.rotation.set(-0.2, 0, side * -0.85);
        tagAdd(head, lowHorn);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.25), whiteArmor);
        blade.position.set(side * 0.35, 0.36, 0);
        blade.rotation.z = side * -0.35;
        tagAdd(chest, blade);
      });
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.175, 0.195), brightPurple);
      crest.position.set(0, 0.165, -0.02);
      tagAdd(head, crest);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), sapphireGemMat);
      gem.scale.set(0.9, 1.2, 0.55);
      gem.position.set(0, 0.155, 0.092);
      tagAdd(head, gem);
      setAllTorso(t, 0x8238c8, true, 0x421478, 0.18);
      setAllPants(t, 0x8238c8, 0x421478, 0.16);
      setAllSkin(t, 0x9b54e0, 0x421478, 0.16);
      setAllBoots(t, 0xf6f6fc);
      overrideMatSolid(t.wristMat, 0xf6f6fc);
      overrideMatSolid(t.secMat, 0x521c8a);
      t.chest.scale.set(1.22, 1.09, 1.2);
      t.head.scale.set(1 / 1.22, 1 / 1.09, 1 / 1.2);
      return { overrideEyeStyle: 'FRIEZA', overrideSkinHex: 0x9b54e0 };
    } else if (fn.includes('metal')) {
      // Gleaming liquid-chrome silver-cyan Metal Cooler with dark violet joints!
      setAllSkin(t, 0xdce8f8, 0x38bdf8, 0.28);
      setAllTorso(t, 0xc8daf0, true, 0x38bdf8, 0.24);
      setAllPants(t, 0xc0d4ec, 0x38bdf8, 0.22);
      setAllBoots(t, 0x9cb4d0);
      overrideMatSolid(t.wristMat, 0x4c5c78);
      overrideMatSolid(t.secMat, 0x2e1e48);
      return { overrideSkinHex: 0xdce8f8, overrideEyeStyle: 'FRIEZA' };
    } else {
      // Vivid bright high-contrast Base 4th Form Cooler!
      setAllSkin(t, 0xf8f8ff, 0x421478, 0.08);
      setAllTorso(t, 0x8238c8, true, 0x421478, 0.22);
      setAllPants(t, 0x8238c8, 0x421478, 0.20);
      setAllBoots(t, 0x8238c8);
      overrideMatSolid(t.wristMat, 0x8238c8);
      overrideMatSolid(t.secMat, 0x521c8a);
      return { overrideSkinHex: 0xf8f8ff, overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 3. FRIEZA -> 1st / 2nd / 3rd / Final / Full Power / Mecha / Golden / Black ===
  if (style === 'FRIEZA') {
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf6f6fc });
    const blackMat = new THREE.MeshToonMaterial({ color: 0x18181e });
    const armorBrown = new THREE.MeshToonMaterial({ color: 0xa47448 });
    const pinkSkin = 0xf4a4c8;
    const addBattleArmor = (scaleW = 1.0) => {
      // Iconic white & tan/gold Frieza Force chestplate + hip guards on 1st-3rd forms!
      [-1, 1].forEach((side) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scaleW, 0.08, 0.24), armorBrown);
        pad.position.set(side * 0.26 * scaleW, 0.34, 0);
        pad.rotation.z = side * -0.22;
        tagAdd(chest, pad);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.26, 0.042), armorBrown);
        strap.position.set(side * 0.12 * scaleW, 0.24, 0.155 * scaleW);
        tagAdd(chest, strap);
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scaleW, 0.22, 0.06), whiteMat);
      plate.position.set(0, 0.20, 0.135 * scaleW);
      tagAdd(chest, plate);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8a38b8 }));
      orb.scale.set(1.2, 0.9, 0.5);
      orb.position.set(0, 0.21, 0.168 * scaleW);
      tagAdd(chest, orb);
    };
    if (fn.includes('1st') || fn.includes('first')) {
      setAllSkin(t, pinkSkin);
      setAllTorso(t, 0xf4f4f8, true);
      setAllPants(t, pinkSkin);
      setAllBoots(t, 0xf4f4f8);
      overrideMatSolid(t.secMat, 0x8a38b8);
      addBattleArmor(0.95);
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 5), blackMat);
        h.position.set(side * 0.145, 0.125, 0);
        h.rotation.z = side * -0.82;
        tagAdd(head, h);
      });
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('2nd') || fn.includes('second')) {
      setAllSkin(t, pinkSkin);
      setAllTorso(t, 0xf6f6fc, true);
      setAllPants(t, pinkSkin);
      setAllBoots(t, 0xf6f6fc);
      overrideMatSolid(t.secMat, 0x8a38b8);
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.42, 5), blackMat);
        h.position.set(side * 0.145, 0.24, 0);
        h.rotation.z = side * -0.32;
        tagAdd(head, h);
      });
      t.chest.scale.set(1.24, 1.14, 1.22);
      t.head.scale.set(1 / 1.24, 1 / 1.14, 1 / 1.22);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('3rd') || fn.includes('third')) {
      setAllSkin(t, pinkSkin);
      setAllTorso(t, 0xf6f6fc, true);
      setAllPants(t, pinkSkin);
      setAllBoots(t, 0xf6f6fc);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), whiteMat);
      dome.scale.set(1.02, 1.08, 2.55);
      dome.position.set(0, 0.145, -0.25);
      tagAdd(head, dome);
      [-1, 1].forEach((side) => {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), whiteMat);
        spike.position.set(side * 0.30, 0.36, 0);
        spike.rotation.z = side * -0.28;
        tagAdd(chest, spike);
      });
      t.chest.scale.set(1.28, 1.12, 1.26);
      t.head.scale.set(1 / 1.28, 1 / 1.12, 1 / 1.26);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('full power')) {
      // Buffed 100% Frieza physique!
      t.chest.scale.set(1.36, 1.16, 1.32);
      t.head.scale.set(1 / 1.36, 1 / 1.16, 1 / 1.32);
      t.lArm.scale.set(1.38, 1.06, 1.38);
      t.rArm.scale.set(1.38, 1.06, 1.38);
      t.lLeg.scale.set(1.16, 1.04, 1.16);
      t.rLeg.scale.set(1.16, 1.04, 1.16);
      return { overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('mecha')) {
      const metal = new THREE.MeshToonMaterial({ color: 0xb8c4d2 });
      const orangeJoint = new THREE.MeshToonMaterial({ color: 0xd97706 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.25, 0.27), metal);
      plate.position.set(-0.085, 0.085, 0.02);
      tagAdd(head, plate);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
      lens.position.set(-0.06, 0.03, 0.16);
      tagAdd(head, lens);
      // Orange-gold cybernetic waist & shoulder seams
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 6, 14), orangeJoint);
      seam.rotation.x = Math.PI / 2;
      seam.position.set(0, 0.16, 0);
      tagAdd(hips, seam);
      setAllTorso(t, 0x9aa8b8, true);
      setAllPants(t, 0x9aa8b8);
      return { overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('golden')) {
      setAllSkin(t, 0xf2c62a, 0xf59e0b, 0.2);
      setAllTorso(t, 0xf5c420, false, 0xf59e0b, 0.18);
      setAllPants(t, 0xe6b41c, 0xf59e0b, 0.14);
      overrideMatSolid(t.secMat, 0x7e22ce);
      return { overrideSkinHex: 0xf2c62a, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('black')) {
      setAllSkin(t, 0x26262e, 0x80389c, 0.18);
      setAllTorso(t, 0x1e1e26, false, 0x452068, 0.18);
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

  // === 6. SUPER BUU ABSORPTIONS -> Buuccolo / Buutenks / Buuhan / Kid Buu ===
  if (style === 'BUU') {
    const pinkSkin = 0xf472a8;
    const addLongTentacle = () => {
      head.traverse((o) => { if (o.userData.isBaseBuuTentacle) o.visible = false; });
      const tentCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.15, -0.02),
        new THREE.Vector3(0, 0.24, -0.22),
        new THREE.Vector3(0, 0.08, -0.44),
        new THREE.Vector3(0, -0.24, -0.52),
      ]);
      const extraTent = new THREE.Mesh(
        new THREE.TubeGeometry(tentCurve, 12, 0.056, 8, false),
        new THREE.MeshToonMaterial({ color: pinkSkin })
      );
      tagAdd(head, extraTent);
    };
    if (fn.includes('buuccolo')) {
      // Piccolo's iconic white weighted shoulder mantle + flowing white cape over bare pink Super Buu!
      const mantleMat = new THREE.MeshToonMaterial({ color: 0xf6f6fc });
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.34), mantleMat);
      mantle.position.set(0, 0.34, -0.02);
      tagAdd(chest, mantle);
      const capeGeo = new THREE.BoxGeometry(0.58, 0.80, 0.044);
      capeGeo.translate(0, -0.40, 0);
      const cape = new THREE.Mesh(capeGeo, mantleMat);
      cape.position.set(0, 0.31, -0.18);
      cape.rotation.x = 0.22;
      tagAdd(chest, cape);
      setAllSkin(t, pinkSkin);
      setAllPants(t, 0xf6f6fc);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'SMIRK_EVIL' };
    } else if (fn.includes('buutenks')) {
      // Gotenks' cropped black & golden-yellow Metamoran Fusion vest + puffy shoulder bolsters + EXTRA long tentacle!
      const vestMat = new THREE.MeshToonMaterial({ color: 0x1a1c24 });
      const goldMat = new THREE.MeshToonMaterial({ color: 0xf5c41c });
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 0.085), vestMat);
      back.position.set(0, 0.225, -0.125);
      tagAdd(chest, back);
      [-1, 1].forEach((side) => {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.23, 0.295), vestMat);
        sp.position.set(side * 0.205, 0.225, -0.002);
        sp.rotation.y = side * 0.14;
        tagAdd(chest, sp);
        const ft = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.068), vestMat);
        ft.position.set(side * 0.132, 0.22, 0.138);
        ft.rotation.y = side * 0.24;
        tagAdd(chest, ft);
        const rollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.095, 0.11, 0.158),
          new THREE.Vector3(side * 0.128, 0.27, 0.155),
          new THREE.Vector3(side * 0.165, 0.365, 0.04),
          new THREE.Vector3(side * 0.162, 0.35, -0.10),
          new THREE.Vector3(side * 0.122, 0.22, -0.168),
        ]);
        tagAdd(chest, new THREE.Mesh(new THREE.TubeGeometry(rollCurve, 14, 0.046, 8, false), goldMat));
      });
      addLongTentacle();
      setAllSkin(t, pinkSkin);
      setAllPants(t, 0xf6f6fc);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'SMIRK_EVIL' };
    } else if (fn.includes('buuhan')) {
      // Ultimate Gohan's bright orange gi top + navy V-neck undershirt & lapels + long head tentacle!
      const giOrange = 0xf07818;
      const navyMat = new THREE.MeshToonMaterial({ color: 0x1e3a8a });
      const orangeMat = new THREE.MeshToonMaterial({ color: giOrange });
      setAllSkin(t, pinkSkin);
      setAllTorso(t, giOrange, false);
      setAllPants(t, 0xf6f6fc);
      const vNeckShape = new THREE.Shape();
      vNeckShape.moveTo(-0.125, 0.34);
      vNeckShape.lineTo(0.125, 0.34);
      vNeckShape.lineTo(0, 0.055);
      vNeckShape.closePath();
      const vNeck = new THREE.Mesh(new THREE.ExtrudeGeometry(vNeckShape, { depth: 0.04, bevelEnabled: false }), navyMat);
      vNeck.position.set(0, 0, 0.125);
      tagAdd(chest, vNeck);
      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.30, 0.036), orangeMat);
        lapel.position.set(side * 0.074, 0.205, 0.164);
        lapel.rotation.z = side * -0.4;
        tagAdd(chest, lapel);
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.22), orangeMat);
        flap.position.set(side * 0.24, 0.33, 0);
        flap.rotation.z = side * -0.25;
        tagAdd(chest, flap);
      });
      addLongTentacle();
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'SMIRK_EVIL' };
    } else if (fn.includes('kid')) {
      const kidPink = 0xff76b8;
      setAllSkin(t, kidPink);
      setAllPants(t, 0xf4f4f8);
      overrideMatSolid(t.wristMat, 0x1e2028);
      t.chest.scale.set(0.9, 0.92, 0.9);
      t.head.scale.set(1 / 0.9, 1 / 0.92, 1 / 0.9);
      return { overrideSkinHex: kidPink, overrideEyeStyle: 'SMIRK_EVIL' };
    }
  }

  // === 6b. KALE -> LSSJ BERSERK (massive towering hulk + white eyes!) & LSSJ CONTROLLED (sleek emerald!) ===
  if (style === 'KALE') {
    if (fn.includes('berserk')) {
      t.spine.scale.set(1.14, 1.06, 1.12);
      t.chest.scale.set(1.38, 1.14, 1.32);
      t.head.scale.set(1 / 1.38, 1 / 1.14, 1 / 1.32);
      t.lArm.scale.set(1.42, 1.06, 1.42);
      t.rArm.scale.set(1.42, 1.06, 1.42);
      t.lLeg.scale.set(1.16, 1.02, 1.16);
      t.rLeg.scale.set(1.16, 1.02, 1.16);
      return { overrideEyeStyle: 'SMIRK_EVIL' };
    } else if (fn.includes('controlled')) {
      t.chest.scale.set(1.06, 1.04, 1.06);
      t.head.scale.set(1 / 1.06, 1 / 1.04, 1 / 1.06);
      t.lArm.scale.set(1.06, 1.02, 1.06);
      t.rArm.scale.set(1.06, 1.02, 1.06);
      return {};
    }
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
    // Awakened / Strongest Mortal Gas: headband shattered off, twin downward-curving temple horns, knee-length red coat tails!
    head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
    hips.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
    const hornMat = new THREE.MeshToonMaterial({ color: 0x202634, flatShading: true });
    [-1, 1].forEach((side) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.135, 0.085, 0.06),
        new THREE.Vector3(side * 0.195, 0.065, 0.095),
        new THREE.Vector3(side * 0.215, -0.02, 0.115),
      ]);
      tagAdd(head, new THREE.Mesh(new THREE.TubeGeometry(hCurve, 8, 0.028, 6, false), hornMat));
      // Extended crimson Heeter jacket tails past knees
      const longTail = new THREE.Mesh(
        new THREE.BoxGeometry(0.165, 0.56, 0.048),
        new THREE.MeshToonMaterial({ color: 0xb8242c, emissive: 0x4c0d14, emissiveIntensity: 0.14 })
      );
      longTail.position.set(side * 0.115, -0.22, -0.128);
      longTail.rotation.x = 0.16;
      tagAdd(hips, longTail);
    });
    setAllSkin(t, 0x86c8d8, 0x7dd3fc, 0.22);
    t.chest.scale.set(1.18, 1.09, 1.16);
    t.head.scale.set(1 / 1.18, 1 / 1.09, 1 / 1.16);
    t.lArm.scale.set(1.18, 1.04, 1.18);
    t.rArm.scale.set(1.18, 1.04, 1.18);
    return { overrideSkinHex: 0x86c8d8, overrideEyeStyle: 'SMIRK_EVIL' };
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
