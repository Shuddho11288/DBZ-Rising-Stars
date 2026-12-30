import * as THREE from 'three';
import {
  getSkinMuscleTexture,
  getClothTorsoTexture,
  getPantsTexture,
  getBeltTexture,
  getBootTexture,
  getRibbedLimbTexture,
  getCellSpotTexture,
  getMechaPanelTexture,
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

/** Builds a jagged electric bolt line around a limb/torso for Super Perfect Cell & GT Vegeta SSJ2. */
function makeLightningBolt(colorHex: number, radius: number, height: number, phase: number): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const segs = 6;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const angle = phase + f * 1.9 + (i % 2 === 0 ? 0.35 : -0.35);
    const jitter = i === 0 || i === segs ? 0 : 0.08 * (i % 2 === 0 ? 1 : -1);
    pts.push(new THREE.Vector3(
      Math.cos(angle) * (radius + jitter),
      (f - 0.5) * height,
      Math.sin(angle) * (radius + jitter)
    ));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geo, mat);
  line.userData.__isLightningArc = true;
  line.userData.__arcPhase = phase;
  line.userData.__arcBaseY = 0;
  return line;
}

function addLightningAura(
  chest: THREE.Group,
  lArm: THREE.Group,
  rArm: THREE.Group,
  lLeg: THREE.Group,
  rLeg: THREE.Group,
  colorHex: number
) {
  const placements: [THREE.Group, number, number, number, number][] = [
    [chest, 0.36, 0.62, 0.22, 0.4],
    [chest, 0.38, 0.58, 0.20, 2.3],
    [lArm, 0.14, 0.42, -0.18, 1.1],
    [rArm, 0.14, 0.42, -0.18, 3.8],
    [lLeg, 0.16, 0.62, -0.34, 0.9],
    [rLeg, 0.16, 0.62, -0.34, 4.4],
    [chest, 0.46, 0.72, 0.16, 5.2],
    [chest, 0.44, 0.68, 0.16, 3.1],
  ];
  placements.forEach(([parent, rad, h, yOff, phase], idx) => {
    const col = idx % 3 === 0 ? 0xffffff : colorHex;
    const bolt = makeLightningBolt(col, rad, h, phase);
    bolt.position.y = yOff;
    bolt.userData.__arcBaseY = yOff;
    tagAdd(parent, bolt);
  });
}

/** Animates live crackling lightning aura bolts with zero per-frame allocations. */
export function updateFormLightning(root: THREE.Object3D, timeSec: number) {
  root.traverse((obj) => {
    if (!obj.userData.__isLightningArc) return;
    const phase = (obj.userData.__arcPhase as number) || 0;
    const wave = Math.sin(timeSec * 28.0 + phase * 3.7);
    const flicker = Math.sin(timeSec * 41.0 + phase * 7.1);
    obj.visible = wave > -0.32 || flicker > 0.65;
    if (obj.visible) {
      obj.rotation.y = phase + Math.floor(timeSec * 14.0 + phase) * 1.15;
      obj.scale.setScalar(0.86 + Math.abs(wave) * 0.28);
      obj.position.y = ((obj.userData.__arcBaseY as number) || 0) + Math.sin(timeSec * 22.0 + phase) * 0.04;
    }
  });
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

  // === 2. COOLER -> BASE (vivid royal purple + crisp white plating) / FINAL (4 white horns + faceplate + blades) / METAL (gleaming chrome cyan!) ===
  if (style === 'COOLER') {
    const sapphireGemMat = new THREE.MeshBasicMaterial({ color: 0x22a8ff });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf6f6fc, emissive: 0x221438, emissiveIntensity: 0.06 });
    const brightPurple = new THREE.MeshToonMaterial({ color: 0x7e32c8, emissive: 0x3b1270, emissiveIntensity: 0.16 });
    const addCoolerTail = (hex: number) => {
      hips.traverse((o) => { if (o.userData.isBaseTail) o.visible = false; });
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.04, -0.12),
        new THREE.Vector3(0, -0.06, -0.40),
        new THREE.Vector3(0.09, -0.08, -0.68),
        new THREE.Vector3(0.18, 0.12, -0.92),
        new THREE.Vector3(0.14, 0.34, -1.04),
      ]);
      tagAdd(hips, new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.042, 8, false), new THREE.MeshToonMaterial({ color: hex })));
    };
    const addArmorPlates = (colMat: THREE.MeshToonMaterial, blades = false) => {
      // Sheet-accurate white chestplate, forearm bracers & wide shin guards!
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.07), colMat);
      plate.position.set(0, 0.22, 0.135);
      tagAdd(chest, plate);
      [-1, 1].forEach((side) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(blades ? 0.34 : 0.22, blades ? 0.12 : 0.09, 0.24), colMat);
        sh.position.set(side * (blades ? 0.34 : 0.25), blades ? 0.37 : 0.33, 0);
        sh.rotation.z = side * (blades ? -0.36 : -0.18);
        tagAdd(chest, sh);
        if (blades) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 4), colMat);
          sp.position.set(side * 0.44, 0.44, 0);
          sp.rotation.z = side * -0.58;
          tagAdd(chest, sp);
          const fBlade = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 4), colMat);
          fBlade.position.set(side * 0.075, -0.06, -0.04);
          fBlade.rotation.x = -0.3;
          tagAdd(side < 0 ? lForearm : rForearm, fBlade);
        }
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.115, 0.34, 8), colMat);
        shin.position.set(0, -0.52, 0.02);
        tagAdd(side < 0 ? lLeg : rLeg, shin);
      });
    };

    if (fn.includes('final')) {
      head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.098), whiteMat);
      mask.position.set(0, -0.052, 0.138);
      tagAdd(head, mask);
      const maskRidge = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.09, 0.032), whiteMat);
      maskRidge.position.set(0, 0.02, 0.172);
      tagAdd(head, maskRidge);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.20), whiteMat);
      crest.position.set(0, 0.175, -0.02);
      tagAdd(head, crest);
      const innerCrown = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.16), brightPurple);
      innerCrown.position.set(0, 0.18, -0.005);
      tagAdd(head, innerCrown);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), sapphireGemMat);
      gem.scale.set(0.9, 1.2, 0.55);
      gem.position.set(0, 0.16, 0.096);
      tagAdd(head, gem);
      [-1, 1].forEach((side) => {
        const bigHorn = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.46, 5), whiteMat);
        bigHorn.position.set(side * 0.15, 0.26, -0.04);
        bigHorn.rotation.set(-0.34, 0, side * -0.44);
        tagAdd(head, bigHorn);
        const lowHorn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.30, 5), whiteMat);
        lowHorn.position.set(side * 0.18, 0.09, -0.02);
        lowHorn.rotation.set(-0.2, 0, side * -0.84);
        tagAdd(head, lowHorn);
      });
      addArmorPlates(whiteMat, true);
      addCoolerTail(0x7e32c8);
      setAllTorso(t, 0x7e32c8, true, 0x3b1270, 0.18);
      setAllPants(t, 0x7e32c8, 0x3b1270, 0.16);
      setAllSkin(t, 0x7e32c8, 0x3b1270, 0.14);
      setAllBoots(t, 0xf6f6fc);
      overrideMatSolid(t.wristMat, 0xf6f6fc);
      overrideMatSolid(t.secMat, 0x521c8a);
      t.chest.scale.set(1.26, 1.1, 1.22);
      t.head.scale.set(1 / 1.26, 1 / 1.1, 1 / 1.22);
      return { overrideEyeStyle: 'FRIEZA', overrideSkinHex: 0x9b54e0 };
    } else if (fn.includes('metal')) {
      head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
      const chromeMat = new THREE.MeshToonMaterial({ color: 0xcce0f2, emissive: 0x38bdf8, emissiveIntensity: 0.24 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), chromeMat);
      dome.scale.set(0.98, 0.68, 1.15);
      dome.position.set(0, 0.105, -0.01);
      tagAdd(head, dome);
      addCoolerTail(0xb0cae2);
      overrideMatMap(t.clothTorsoMat, getRibbedLimbTexture(0xc6daee, 0x5e7894), 0xffffff, 0x38bdf8, 0.22);
      overrideMatMap(t.abMat, getRibbedLimbTexture(0xb8d0e8, 0x526a84), 0xffffff, 0x38bdf8, 0.22);
      setAllSkin(t, 0xd8e8f6, 0x38bdf8, 0.26);
      setAllPants(t, 0xb8cee4, 0x38bdf8, 0.22);
      setAllBoots(t, 0x9ab4cc);
      overrideMatSolid(t.wristMat, 0x7088a4);
      overrideMatSolid(t.secMat, 0x4c6884);
      return { overrideSkinHex: 0xd8e8f6, overrideEyeStyle: 'FRIEZA' };
    } else {
      // Sheet-accurate 4th Form Base Cooler: vivid purple + crisp white chest/shoulder/forearm/shin plates!
      addArmorPlates(whiteMat, false);
      addCoolerTail(0x7e32c8);
      setAllSkin(t, 0xf6f6fc, 0x3b1270, 0.08);
      setAllTorso(t, 0x7e32c8, true, 0x3b1270, 0.20);
      setAllPants(t, 0x7e32c8, 0x3b1270, 0.18);
      setAllBoots(t, 0x7e32c8);
      overrideMatSolid(t.wristMat, 0xf6f6fc);
      overrideMatSolid(t.secMat, 0x521c8a);
      return { overrideSkinHex: 0xf6f6fc, overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 3. FRIEZA -> ALL 8 SHEET-ACCURATE FORMS (1st / 2nd / 3rd / Final / Full Power / Mecha / Golden / Black) ===
  if (style === 'FRIEZA') {
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf6f6fc });
    const blackMat = new THREE.MeshToonMaterial({ color: 0x181820 });
    const armorBrown = new THREE.MeshToonMaterial({ color: 0xa47448 });
    const purpleGem = new THREE.MeshToonMaterial({ color: 0x8028a8, emissive: 0x3b1058, emissiveIntensity: 0.18 });
    const pinkSkin = 0xf4a4c8;

    const addFriezaTail = (hex: number, ribbed = false) => {
      hips.traverse((o) => { if (o.userData.isBaseTail) o.visible = false; });
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.03, -0.11),
        new THREE.Vector3(0, -0.08, -0.36),
        new THREE.Vector3(-0.08, -0.12, -0.64),
        new THREE.Vector3(-0.18, 0.06, -0.90),
        new THREE.Vector3(-0.12, 0.26, -1.04),
      ]);
      const tMat = ribbed
        ? new THREE.MeshToonMaterial({ map: getRibbedLimbTexture(hex, 0xb85880) })
        : new THREE.MeshToonMaterial({ color: hex });
      tagAdd(hips, new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.042, 7, false), tMat));
    };

    const addBattleArmor = (scaleW = 1.0, shoulderMat = armorBrown, orbColor = 0x8028a8, briefHex = 0x181820) => {
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      [-1, 1].forEach((side) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scaleW, 0.085, 0.25), shoulderMat);
        pad.position.set(side * 0.26 * scaleW, 0.34, 0);
        pad.rotation.z = side * -0.22;
        tagAdd(chest, pad);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.26, 0.042), shoulderMat);
        strap.position.set(side * 0.12 * scaleW, 0.24, 0.158 * scaleW);
        tagAdd(chest, strap);
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scaleW, 0.23, 0.065), whiteMat);
      plate.position.set(0, 0.20, 0.135 * scaleW);
      tagAdd(chest, plate);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), new THREE.MeshBasicMaterial({ color: orbColor }));
      orb.scale.set(1.2, 0.9, 0.52);
      orb.position.set(0, 0.21, 0.17 * scaleW);
      tagAdd(chest, orb);
      overrideMatSolid(t.pelvisMat, briefHex);
    };

    const addOvalGems = (mat: THREE.MeshToonMaterial) => {
      // Forearm & shin oval bio-gems matching Final / Full Power / Golden / Black Frieza!
      [-1, 1].forEach((side) => {
        const fGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mat);
        fGem.scale.set(0.65, 1.5, 0.7);
        fGem.position.set(side * 0.04, -0.09, 0.045);
        tagAdd(side < 0 ? lForearm : rForearm, fGem);
        const sGem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mat);
        sGem.scale.set(0.7, 1.6, 0.65);
        sGem.position.set(0, -0.49, 0.088);
        tagAdd(side < 0 ? lLeg : rLeg, sGem);
      });
    };

    if (fn.includes('1st') || fn.includes('first')) {
      setAllSkin(t, pinkSkin);
      overrideMatMap(t.skinMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllTorso(t, 0xf4f4f8, true);
      overrideMatMap(t.pantsMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllBoots(t, 0xf4f4f8);
      overrideMatSolid(t.secMat, 0x8028a8);
      addBattleArmor(0.95);
      addFriezaTail(pinkSkin, true);
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 5), blackMat);
        h.position.set(side * 0.145, 0.125, 0);
        h.rotation.z = side * -0.82;
        tagAdd(head, h);
      });
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('2nd') || fn.includes('second')) {
      setAllSkin(t, pinkSkin);
      overrideMatMap(t.skinMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllTorso(t, 0xf6f6fc, true);
      overrideMatMap(t.pantsMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllBoots(t, 0xf6f6fc);
      overrideMatSolid(t.secMat, 0x8028a8);
      addBattleArmor(1.06);
      addFriezaTail(pinkSkin, true);
      [-1, 1].forEach((side) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.44, 5), blackMat);
        h.position.set(side * 0.145, 0.25, 0);
        h.rotation.z = side * -0.3;
        tagAdd(head, h);
      });
      t.chest.scale.set(1.26, 1.14, 1.22);
      t.head.scale.set(1 / 1.26, 1 / 1.14, 1 / 1.22);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('3rd') || fn.includes('third')) {
      setAllSkin(t, pinkSkin);
      overrideMatMap(t.skinMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllTorso(t, 0xf6f6fc, true);
      overrideMatMap(t.pantsMat, getRibbedLimbTexture(pinkSkin, 0xb85880));
      setAllBoots(t, 0xf6f6fc);
      addBattleArmor(1.08, whiteMat);
      addFriezaTail(pinkSkin, true);
      // Iconic elongated Xenomorph white skull ridge + 4 rear spikes + flared spiky shoulders!
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), whiteMat);
      dome.scale.set(1.02, 1.08, 2.55);
      dome.position.set(0, 0.145, -0.26);
      tagAdd(head, dome);
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 2; i++) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), whiteMat);
          sp.position.set(side * 0.13, 0.21 + i * 0.04, -0.18 - i * 0.14);
          sp.rotation.set(-0.65, 0, side * -0.5);
          tagAdd(head, sp);
        }
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.24), whiteMat);
        spike.position.set(side * 0.34, 0.38, 0);
        spike.rotation.z = side * -0.32;
        tagAdd(chest, spike);
      });
      t.chest.scale.set(1.28, 1.12, 1.26);
      t.head.scale.set(1 / 1.28, 1 / 1.12, 1 / 1.26);
      return { overrideSkinHex: pinkSkin, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('full power')) {
      addOvalGems(purpleGem);
      t.chest.scale.set(1.38, 1.16, 1.32);
      t.head.scale.set(1 / 1.38, 1 / 1.16, 1 / 1.32);
      t.lArm.scale.set(1.38, 1.06, 1.38);
      t.rArm.scale.set(1.38, 1.06, 1.38);
      t.lLeg.scale.set(1.16, 1.04, 1.16);
      t.rLeg.scale.set(1.16, 1.04, 1.16);
      return { overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('mecha')) {
      // Sheet-accurate Mecha Frieza: steel skull plate + teal bionic lens + orange ribbed abdomen panels!
      const metal = new THREE.MeshToonMaterial({ color: 0xb0bccb });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.255, 0.275), metal);
      plate.position.set(-0.085, 0.085, 0.02);
      tagAdd(head, plate);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
      lens.position.set(-0.06, 0.03, 0.16);
      tagAdd(head, lens);
      const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), metal);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(-0.175, 0.02, 0.0);
      tagAdd(head, earPod);
      const shPad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.24), metal);
      shPad.position.set(-0.24, 0.32, 0);
      tagAdd(chest, shPad);
      overrideMatMap(t.clothTorsoMat, getMechaPanelTexture(0xa8b4c4, 0xe07828));
      overrideMatMap(t.abMat, getMechaPanelTexture(0xa8b4c4, 0xe07828));
      setAllPants(t, 0x9aa8b8);
      setAllBoots(t, 0x8a98a8);
      addFriezaTail(0x9aa8b8, false);
      return { overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('golden')) {
      setAllSkin(t, 0xf2c228, 0xd97706, 0.18);
      setAllTorso(t, 0xf4c62a, false, 0xd97706, 0.18);
      setAllPants(t, 0x9c7218, 0xd97706, 0.12);
      setAllBoots(t, 0x7e22ce);
      overrideMatSolid(t.secMat, 0x7e22ce);
      addOvalGems(purpleGem);
      return { overrideSkinHex: 0xf2c228, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('black')) {
      // Sheet-accurate Black Frieza: matte charcoal torso/arms/legs + crisp silver-white shoulders/chest/forearms/shins!
      setAllSkin(t, 0xe8ecf4);
      setAllTorso(t, 0x202028, false, 0x452068, 0.16);
      setAllPants(t, 0x1a1a22);
      setAllBoots(t, 0x262632);
      overrideMatSolid(t.secMat, 0x9333ea);
      [-1, 1].forEach((side) => {
        const silverSh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.22), whiteMat);
        silverSh.position.set(side * 0.22, 0.31, 0);
        tagAdd(chest, silverSh);
        const silverFore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.22, 8), whiteMat);
        silverFore.position.set(0, -0.09, 0);
        tagAdd(side < 0 ? lForearm : rForearm, silverFore);
        const silverShin = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.28, 8), whiteMat);
        silverShin.position.set(0, -0.49, 0);
        tagAdd(side < 0 ? lLeg : rLeg, silverShin);
      });
      const silverChest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.055), whiteMat);
      silverChest.position.set(0, 0.25, 0.132);
      tagAdd(chest, silverChest);
      addOvalGems(purpleGem);
      return { overrideSkinHex: 0xf4f6fc, overrideEyeStyle: 'FRIEZA' };
    } else {
      // Final Form
      addOvalGems(purpleGem);
      return { overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 4. CELL -> ALL 4 SHEET-ACCURATE FORMS (Imperfect / Semi-Perfect / Perfect / Super Perfect + LIVE LIGHTNING!) ===
  if (style === 'CELL') {
    const spotGreen = getCellSpotTexture(0x64b838, 0x141b10);
    const darkGreenSpot = getCellSpotTexture(0x4e9430, 0x141a10);
    const tanRib = getRibbedLimbTexture(0xc87c32, 0x6c3810);
    const orangeRib = getRibbedLimbTexture(0xe26820, 0x7c2a0c);
    const darkShell = new THREE.MeshToonMaterial({ color: 0x181c28 });
    const addCellTail = (colHex: number, striped = false) => {
      hips.traverse((o) => { if (o.userData.isBaseTail) o.visible = false; });
      const tc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.04, -0.11),
        new THREE.Vector3(0.02, -0.08, -0.40),
        new THREE.Vector3(0.08, -0.12, -0.72),
        new THREE.Vector3(0.06, 0.12, -0.92),
      ]);
      const tMat = striped
        ? new THREE.MeshToonMaterial({ map: getRibbedLimbTexture(colHex, 0x1c1c1e) })
        : new THREE.MeshToonMaterial({ map: getCellSpotTexture(colHex, 0x141b10) });
      tagAdd(hips, new THREE.Mesh(new THREE.TubeGeometry(tc, 14, 0.052, 8, false), tMat));
      const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 5), new THREE.MeshToonMaterial({ color: 0xe6e0c8 }));
      stinger.position.set(0.06, 0.20, -0.98);
      stinger.rotation.x = -0.82;
      tagAdd(hips, stinger);
    };

    if (fn.includes('imperfect')) {
      head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      // Slender crouched green spotted carapace + tan ribbed chest/belly/thighs + beak jaw + black crown horns!
      overrideMatMap(t.skinMat, darkGreenSpot);
      overrideMatMap(t.clothTorsoMat, tanRib);
      overrideMatMap(t.abMat, tanRib);
      overrideMatMap(t.pantsMat, darkGreenSpot);
      overrideMatSolid(t.pelvisMat, 0x181c1a);
      setAllBoots(t, 0x4e9430);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.11), new THREE.MeshToonMaterial({ color: 0xc87c32 }));
      jaw.position.set(0, -0.055, 0.135);
      tagAdd(head, jaw);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 4), darkShell);
        horn.position.set(side * 0.092, 0.19, -0.02);
        horn.rotation.set(-0.35, 0, side * -0.4);
        tagAdd(head, horn);
        const wStub = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.032), darkShell);
        wStub.position.set(side * 0.15, 0.16, -0.15);
        wStub.rotation.set(0.14, side * 0.22, side * -0.22);
        tagAdd(chest, wStub);
      });
      addCellTail(0x4e9430, false);
      t.chest.scale.set(0.92, 1.0, 0.94);
      t.head.scale.set(1 / 0.92, 1.0, 1 / 0.94);
      return { overrideSkinHex: 0x4e9430, overrideEyeStyle: 'CELL' };
    } else if (fn.includes('semi')) {
      head.traverse((o) => { if (o.userData.isCapOrHat) o.visible = false; });
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      // Broad muscular spotted green carapace + bright orange ribbed belly/chest + tan snout + orange-banded tail!
      overrideMatMap(t.skinMat, darkGreenSpot);
      overrideMatMap(t.clothTorsoMat, orangeRib);
      overrideMatMap(t.abMat, orangeRib);
      overrideMatMap(t.pantsMat, darkGreenSpot);
      overrideMatSolid(t.pelvisMat, 0x181c1a);
      setAllBoots(t, 0xe26820);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.085), new THREE.MeshToonMaterial({ color: 0xe6c8a8 }));
      snout.position.set(0, -0.055, 0.145);
      tagAdd(head, snout);
      [-1, 1].forEach((side) => {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.30, 4), darkShell);
        crown.position.set(side * 0.092, 0.21, -0.01);
        crown.rotation.set(-0.2, 0, side * -0.28);
        tagAdd(head, crown);
        const wWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.036), darkShell);
        wWing.position.set(side * 0.16, 0.22, -0.17);
        wWing.rotation.set(0.18, side * 0.25, side * -0.26);
        tagAdd(chest, wWing);
      });
      addCellTail(0xe26820, true);
      t.chest.scale.set(1.24, 1.1, 1.2);
      t.head.scale.set(1 / 1.24, 1 / 1.1, 1 / 1.2);
      return { overrideSkinHex: 0x5ca438, overrideEyeStyle: 'CELL' };
    } else if (fn.includes('super')) {
      // Super Perfect Cell: Perfect silhouette + LIVE CRACKLING CYAN-BLUE LIGHTNING ARCS!
      overrideMatMap(t.skinMat, spotGreen);
      overrideMatMap(t.clothTorsoMat, spotGreen, 0xffffff, 0x38bdf8, 0.12);
      overrideMatMap(t.abMat, spotGreen, 0xffffff, 0x38bdf8, 0.10);
      overrideMatMap(t.pantsMat, spotGreen);
      overrideMatSolid(t.pelvisMat, 0x181c28);
      setAllBoots(t, 0xd8c428);
      t.chest.scale.set(1.14, 1.08, 1.12);
      t.head.scale.set(1 / 1.14, 1 / 1.08, 1 / 1.12);
      addLightningAura(chest, lArm, rArm, lLeg, rLeg, 0x38d8ff);
      return { overrideSkinHex: 0xe6e0ee, overrideEyeStyle: 'CELL' };
    } else {
      // Perfect Cell: sleek green spotted carapace, pale white-lavender human face, dark indigo shells, yellow boot toes!
      overrideMatMap(t.skinMat, spotGreen);
      overrideMatMap(t.clothTorsoMat, spotGreen);
      overrideMatMap(t.abMat, spotGreen);
      overrideMatMap(t.pantsMat, spotGreen);
      overrideMatSolid(t.pelvisMat, 0x181c28);
      setAllBoots(t, 0xd8c428);
      return { overrideSkinHex: 0xe6e0ee, overrideEyeStyle: 'CELL' };
    }
  }

  // === 4b. CELL JR. (Sheet-accurate bright cyan-blue spotted carapace!) ===
  if (style === 'CELL_JR') {
    const cyanSpot = getCellSpotTexture(0x2098dc, 0x0a1c2e);
    overrideMatMap(t.skinMat, cyanSpot);
    overrideMatMap(t.clothTorsoMat, cyanSpot);
    overrideMatMap(t.abMat, cyanSpot);
    overrideMatMap(t.pantsMat, cyanSpot);
    overrideMatSolid(t.pelvisMat, 0x141c2c);
    setAllBoots(t, 0xd9b828);
    return { overrideSkinHex: 0xe6e0ee, overrideEyeStyle: 'CELL' };
  }

  // === 4c. SSJ4 GOGETA (elbow-tracked crimson forearm fur + crisp cyan sash & golden SSJ4 eyes!) ===
  if (style === 'SSJ4_GOGETA') {
    const redFur = new THREE.MeshToonMaterial({ color: 0xa81c28 });
    [-1, 1].forEach((side) => {
      const foreFur = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.062, 0.18, 10), redFur);
      foreFur.position.set(0, -0.08, 0);
      tagAdd(side < 0 ? lForearm : rForearm, foreFur);
    });
    return { overrideEyeStyle: 'SSJ4', overrideSkinHex: 0xf2c6a6 };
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
  // === 13b. FROST -> ALL 4 SHEET-ACCURATE FORMS (1st / Assault / Final dark-legged / Full Power) ===
  if (style === 'FROST') {
    const paleIce = 0xd8ecfa;
    const navyArmor = new THREE.MeshToonMaterial({ color: 0x223860 });
    const royalBlue = new THREE.MeshToonMaterial({ color: 0x2d5da8 });
    const blackMat = new THREE.MeshToonMaterial({ color: 0x181a22 });
    const cobaltGem = new THREE.MeshToonMaterial({ color: 0x2854a8, emissive: 0x162d68, emissiveIntensity: 0.18 });
    const addFrostArmor = (scaleW = 1.0, hornH = 0.24, hornRot = -0.82) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scaleW, 0.23, 0.068), navyArmor);
      plate.position.set(0, 0.20, 0.135 * scaleW);
      tagAdd(chest, plate);
      [-1, 1].forEach((side) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scaleW, 0.088, 0.24), royalBlue);
        pad.position.set(side * 0.26 * scaleW, 0.34, 0);
        pad.rotation.z = side * -0.22;
        tagAdd(chest, pad);
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.044, hornH, 5), blackMat);
        h.position.set(side * 0.145, hornH > 0.3 ? 0.24 : 0.125, 0);
        h.rotation.z = side * hornRot;
        tagAdd(head, h);
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      orb.scale.set(1.2, 0.9, 0.5);
      orb.position.set(0, 0.21, 0.17 * scaleW);
      tagAdd(chest, orb);
    };
    if (fn.includes('assault')) {
      setAllSkin(t, paleIce);
      setAllTorso(t, 0x223860, true);
      setAllPants(t, 0x4878b4);
      overrideMatSolid(t.pelvisMat, 0x181a22);
      setAllBoots(t, 0xedf2f8);
      addFrostArmor(1.08, 0.42, -0.34);
      t.chest.scale.set(1.24, 1.12, 1.22);
      t.head.scale.set(1 / 1.24, 1 / 1.12, 1 / 1.22);
      return { overrideSkinHex: paleIce, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('final')) {
      // Sheet-accurate Final Form Frost: sleek pale ice-blue torso + cobalt gems + DARK CHARCOAL-BLACK lower legs/torso!
      setAllSkin(t, paleIce);
      setAllTorso(t, 0xd8ecfa, false);
      setAllPants(t, 0x282c36);
      overrideMatSolid(t.pelvisMat, 0x242832);
      setAllBoots(t, 0x2854a8);
      const cGem = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), cobaltGem);
      cGem.scale.set(1.2, 0.9, 0.42);
      cGem.position.set(0, 0.22, 0.138);
      tagAdd(chest, cGem);
      return { overrideSkinHex: paleIce, overrideEyeStyle: 'FRIEZA' };
    } else if (fn.includes('full')) {
      setAllSkin(t, paleIce, 0x38bdf8, 0.12);
      setAllTorso(t, 0x5688c8, false, 0x0ea5e9, 0.14);
      setAllPants(t, 0x4678b8);
      setAllBoots(t, 0x2854a8);
      const cGem = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cobaltGem);
      cGem.scale.set(1.2, 0.9, 0.42);
      cGem.position.set(0, 0.22, 0.145);
      tagAdd(chest, cGem);
      t.chest.scale.set(1.26, 1.12, 1.22);
      t.head.scale.set(1 / 1.26, 1 / 1.12, 1 / 1.22);
      t.lArm.scale.set(1.28, 1.06, 1.28);
      t.rArm.scale.set(1.28, 1.06, 1.28);
      return { overrideSkinHex: paleIce, overrideEyeStyle: 'FRIEZA' };
    } else {
      // 1st Form Base Frost: dark navy ribbed armor + blue pads + black shorts + black horns!
      setAllSkin(t, paleIce);
      setAllTorso(t, 0x223860, true);
      setAllPants(t, 0x1e222e);
      overrideMatSolid(t.pelvisMat, 0x181a22);
      setAllBoots(t, 0xedf2f8);
      addFrostArmor(0.95, 0.22, -0.82);
      return { overrideSkinHex: paleIce, overrideEyeStyle: 'FRIEZA' };
    }
  }

  // === 13c. GT VEGETA -> Base / SSJ / SSJ2 (LIVE YELLOW LIGHTNING!) / SSJ4 (CRIMSON FUR + DARK PURPLE PANTS!) ===
  if (style === 'GT_VEGETA') {
    if (fn.includes('ssj4')) {
      const redFurHex = 0xb81e2c;
      const bareTanHex = 0xf2caa8;
      const purplePantsHex = 0x382b4a;
      const redFur = new THREE.MeshToonMaterial({ color: redFurHex });
      const bareTan = new THREE.MeshToonMaterial({ color: bareTanHex });
      chest.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      hips.traverse((o) => { if (o.userData.isBaseChestExtra) o.visible = false; });
      overrideMatSolid(t.clothTorsoMat, redFurHex);
      overrideMatSolid(t.abMat, redFurHex);
      overrideMatSolid(t.wristMat, 0x48445c);
      setAllSkin(t, bareTanHex);
      setAllPants(t, purplePantsHex);
      overrideMatMap(t.beltMat, getBeltTexture(0x201c28));
      setAllBoots(t, 0x767288);
      const bareChest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.08), bareTan);
      bareChest.position.set(0, 0.19, 0.145);
      tagAdd(chest, bareChest);
      const bareAbs = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.07), bareTan);
      bareAbs.position.set(0, 0.11, 0.118);
      tagAdd(spine, bareAbs);
      [-1, 1].forEach((side) => {
        const pecFur = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), redFur);
        pecFur.scale.set(0.85, 1.32, 0.9);
        pecFur.position.set(side * 0.165, 0.21, 0.07);
        tagAdd(chest, pecFur);
        const shFur = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), redFur);
        shFur.position.set(side * 0.255, 0.30, 0);
        tagAdd(chest, shFur);
        const armFur = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.076, 0.28, 10), redFur);
        armFur.position.set(0, -0.14, 0);
        tagAdd(side < 0 ? lArm : rArm, armFur);
        const foreFur = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.064, 0.16, 10), redFur);
        foreFur.position.set(0, -0.075, 0);
        tagAdd(side < 0 ? lForearm : rForearm, foreFur);
      });
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.05, -0.12),
        new THREE.Vector3(0.04, -0.06, -0.36),
        new THREE.Vector3(0.14, -0.05, -0.62),
        new THREE.Vector3(0.2, 0.18, -0.78),
        new THREE.Vector3(0.12, 0.38, -0.82),
      ]);
      tagAdd(hips, new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.036, 8, false), redFur));
      t.chest.scale.set(1.14, 1.08, 1.12);
      t.head.scale.set(1 / 1.14, 1 / 1.08, 1 / 1.12);
      return { overrideEyeStyle: 'SSJ4', overrideSkinHex: bareTanHex };
    } else {
      // Sheet-accurate GT Vegeta dark navy-blue denim pants across Base / SSJ / SSJ2!
      setAllPants(t, 0x263e5e);
      if (fn.includes('ssj2')) {
        addLightningAura(chest, lArm, rArm, lLeg, rLeg, 0xffe033);
      }
      return {};
    }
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
