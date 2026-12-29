import * as THREE from 'three';
import { getBeerusCollarTexture, getChestEmblemTexture } from './CharacterTextures';

export interface ExtraAttachmentCtx {
  style: string;
  hips: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  lArm: THREE.Group;
  rArm: THREE.Group;
  toonGrad: THREE.DataTexture;
  skinPlainMat: THREE.MeshToonMaterial;
  hairMat: THREE.MeshToonMaterial;
  wide: number;
  fat: number;
  attachOutline: (mesh: THREE.Mesh, thickness?: number) => void;
}

function toonMat(color: number, grad: THREE.DataTexture, flat = false): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: grad, flatShading: flat });
}

function addCurvedTail(
  hips: THREE.Group,
  color: number,
  grad: THREE.DataTexture,
  lengthMul = 1.0,
  radius = 0.028,
  tipSpike = false
) {
  const mat = toonMat(color, grad, false);
  const g = new THREE.Group();
  g.userData.isBaseTail = true;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.12),
    new THREE.Vector3(0.02, -0.05, -0.34 * lengthMul),
    new THREE.Vector3(0.11, -0.06, -0.56 * lengthMul),
    new THREE.Vector3(0.17, 0.14, -0.70 * lengthMul),
    new THREE.Vector3(0.12, 0.34 * lengthMul, -0.76 * lengthMul),
  ]);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 8, false), mat);
  mesh.castShadow = true;
  g.add(mesh);
  if (tipSpike) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.55, 0.16, 6), mat);
    tip.position.set(0.12, 0.39 * lengthMul, -0.76 * lengthMul);
    tip.rotation.x = -0.3;
    g.add(tip);
  }
  hips.add(g);
}

function addDragonWings(chest: THREE.Group, color: number, trimColor: number, grad: THREE.DataTexture, span = 1.0) {
  const wingMat = toonMat(color, grad, true);
  const trimMat = toonMat(trimColor, grad, true);
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.12, 0.3, -0.16);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5 * span, 0.068, 0.048), trimMat);
    arm.position.set(side * 0.24 * span, 0.16, -0.04);
    arm.rotation.z = side * 0.52;
    wing.add(arm);

    const tipBone = new THREE.Mesh(new THREE.BoxGeometry(0.32 * span, 0.05, 0.04), trimMat);
    tipBone.position.set(side * 0.48 * span, 0.06, -0.06);
    tipBone.rotation.z = side * -0.58;
    wing.add(tipBone);

    const bladeGeo = new THREE.ConeGeometry(0.38 * span, 0.92 * span, 4);
    bladeGeo.scale(1.0, 1.0, 0.16);
    const mem = new THREE.Mesh(bladeGeo, wingMat);
    mem.position.set(side * 0.36 * span, -0.14, -0.08);
    mem.rotation.set(0.12, side * 0.22, side * -0.68);
    mem.castShadow = true;
    wing.add(mem);
    chest.add(wing);
  });
}

function addRoyalCape(chest: THREE.Group, color: number, wide: number, grad: THREE.DataTexture, length = 1.18) {
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: grad, side: THREE.DoubleSide });
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.6 * wide, length, 0.036), mat);
  cape.position.set(0, 0.33 - length * 0.48, -0.18);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  chest.add(cape);
}

function addShoulderPauldrons(chest: THREE.Group, color: number, trimColor: number, wide: number, grad: THREE.DataTexture) {
  const mat = toonMat(color, grad, true);
  const trim = toonMat(trimColor, grad, true);
  [-1, 1].forEach((side) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.072, 0.25), mat);
    p.position.set(side * 0.275 * wide, 0.335, 0);
    p.rotation.z = side * -0.22;
    p.castShadow = true;
    chest.add(p);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.26), trim);
    t.position.set(side * 0.275 * wide, 0.37, 0);
    t.rotation.z = side * -0.22;
    chest.add(t);
  });
}

function addNamekianAntennae(head: THREE.Group, mat: THREE.MeshToonMaterial) {
  [-1, 1].forEach((side) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.016, 0.18, 6), mat);
    ant.position.set(side * 0.052, 0.115, 0.128);
    ant.rotation.set(1.06, 0, side * -0.22);
    head.add(ant);
  });
}

function addPointedEars(head: THREE.Group, mat: THREE.MeshToonMaterial, size = 1.0) {
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.038 * size, 0.155 * size, 4), mat);
    ear.position.set(side * 0.175, 0.01, -0.01);
    ear.rotation.z = side * -1.32;
    head.add(ear);
  });
}

function addHaloRing(head: THREE.Group, color = 0x88dcff, radius = 0.32, yOff = -0.14, vertical = false) {
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.021, 8, 24),
    new THREE.MeshBasicMaterial({ color })
  );
  if (vertical) {
    halo.position.set(0, yOff, -0.22);
  } else {
    halo.rotation.x = Math.PI / 2;
    halo.position.y = yOff;
  }
  head.add(halo);
}

function addAngelStaff(rArm: THREE.Group, grad: THREE.DataTexture, orbColor = 0x38bdf8) {
  const staff = new THREE.Group();
  staff.position.set(0.06, -0.34, 0.08);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.52, 8), toonMat(0x283244, grad));
  shaft.position.y = 0.38;
  staff.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 6, 18), toonMat(0xf0c438, grad));
  ring.position.y = 1.15;
  staff.add(ring);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), new THREE.MeshBasicMaterial({ color: orbColor }));
  orb.position.y = 1.15;
  staff.add(orb);
  rArm.add(staff);
}

function addWolfHeadExtras(
  head: THREE.Group,
  furHex: number,
  earHex: number,
  grad: THREE.DataTexture,
  attachOutline: ExtraAttachmentCtx['attachOutline'],
  whiteBelly = false
) {
  const fur = toonMat(whiteBelly ? 0xf2f0ea : furHex, grad, true);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.072, 0.16), fur);
  snout.position.set(0, -0.04, 0.148);
  attachOutline(snout, 0.007);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.036, 0.034), toonMat(0x16141a, grad));
  nose.position.set(0, -0.016, 0.232);
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 4), toonMat(earHex, grad, true));
    ear.position.set(side * 0.115, 0.17, 0.01);
    ear.rotation.z = side * -0.26;
    attachOutline(ear, 0.006);
    head.add(ear);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 3), fur);
    tuft.position.set(side * 0.148, -0.038, 0.02);
    tuft.rotation.z = side * -1.45;
    head.add(tuft);
  });
}

function addWolfTail(hips: THREE.Group, color: number, grad: THREE.DataTexture, whiteTip = false) {
  const mat = toonMat(color, grad, true);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.62, 6), mat);
  tail.position.set(0, 0.02, -0.34);
  tail.rotation.x = -1.18;
  hips.add(tail);
  if (whiteTip) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), toonMat(0xf4f2ee, grad));
    tip.position.set(0, 0.16, -0.62);
    tip.rotation.x = -1.18;
    hips.add(tip);
  }
}

function addBackSword(chest: THREE.Group, hiltColor: number, grad: THREE.DataTexture) {
  const sword = new THREE.Group();
  sword.position.set(0.04, 0.24, -0.18);
  sword.rotation.z = 0.62;
  const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.96, 0.042), toonMat(0x28365a, grad));
  sheath.position.y = -0.08;
  sword.add(sheath);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.062), toonMat(0xf0c438, grad));
  guard.position.y = 0.4;
  sword.add(guard);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), toonMat(hiltColor, grad));
  hilt.position.y = 0.53;
  sword.add(hilt);
  chest.add(sword);
}

/**
 * Adds bespoke, reference-accurate species, armor, weapon, cape, wing, horn, and classic character accessories
 * so every single one of the 100 fighters matches the attached character sheets!
 */
export function attachSpeciesExtras(ctx: ExtraAttachmentCtx) {
  const { style, hips, chest, head, lArm, rArm, toonGrad, skinPlainMat, hairMat, wide, fat, attachOutline } = ctx;

  switch (style) {
    // --- CLASSIC DB ---
    case 'ROSHI': {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 10), toonMat(0x6c4c8c, toonGrad, true));
      shell.scale.set(1.06, 1.16, 0.66);
      shell.position.set(0, 0.16, -0.2);
      attachOutline(shell, 0.008);
      chest.add(shell);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 6, 16), toonMat(0xf2efe6, toonGrad));
      rim.position.set(0, 0.16, -0.14);
      rim.scale.set(1.05, 1.12, 1);
      chest.add(rim);
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.056, 0.045), toonMat(0x16141a, toonGrad));
      glasses.position.set(0, 0.026, 0.148);
      head.add(glasses);
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 6), toonMat(0xf4f4f8, toonGrad, true));
      beard.position.set(0, -0.14, 0.115);
      beard.rotation.x = Math.PI;
      head.add(beard);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.048, 0.056), toonMat(0xf4f4f8, toonGrad, true));
      stache.position.set(0, -0.05, 0.148);
      head.add(stache);
      const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.36, 6), toonMat(0x7c4824, toonGrad));
      cane.position.set(0.06, -0.35, 0.09);
      rArm.add(cane);
      break;
    }
    case 'TAO': {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.66, 6), toonMat(0x161418, toonGrad));
      braid.position.set(0, -0.16, -0.16);
      braid.rotation.x = 0.24;
      head.add(braid);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.036), toonMat(0x161418, toonGrad));
      stache.position.set(0, -0.044, 0.146);
      head.add(stache);
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.082, 16),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('殺', '#f8f0dc', '#18141a'), transparent: true })
      );
      crest.position.set(0, 0.21, 0.165);
      chest.add(crest);
      break;
    }
    case 'KING_PICCOLO': {
      addNamekianAntennae(head, skinPlainMat);
      addPointedEars(head, skinPlainMat, 1.0);
      addRoyalCape(chest, 0x2c1b42, wide, toonGrad, 1.24);
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.092, 16),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('魔', '#f8f0dc', '#18141a'), transparent: true })
      );
      crest.position.set(0, 0.2, 0.165);
      chest.add(crest);
      break;
    }
    case 'CHI_CHI': {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), toonMat(0x18141a, toonGrad));
      bun.position.set(0, 0.125, -0.13);
      head.add(bun);
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 6, 12), toonMat(0xdc2638, toonGrad));
      ribbon.position.set(0, 0.125, -0.08);
      head.add(ribbon);
      const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.36, 10), toonMat(0x2248a8, toonGrad));
      dress.position.set(0, -0.16, 0);
      hips.add(dress);
      break;
    }
    case 'OX_KING': {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), toonMat(0xd99b26, toonGrad, true));
      helm.position.set(0, 0.08, 0);
      head.add(helm);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 6), toonMat(0xf4f0e4, toonGrad));
        horn.position.set(side * 0.195, 0.15, 0);
        horn.rotation.z = side * -1.1;
        head.add(horn);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.32 * fat * 0.72), toonMat(0x482c18, toonGrad));
        strap.position.set(side * 0.12 * fat * 0.72, 0.18, 0);
        chest.add(strap);
      });
      const beard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.13), toonMat(0x281c14, toonGrad, true));
      beard.position.set(0, -0.1, 0.11);
      head.add(beard);
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.048, 0.036), toonMat(0xf4f4f8, toonGrad));
      glasses.position.set(0, 0.025, 0.146);
      head.add(glasses);
      break;
    }
    case 'ANDROID_8': {
      const flattop = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.15, 0.29), toonMat(0x18181c, toonGrad, true));
      flattop.position.set(0, 0.165, 0);
      attachOutline(flattop, 0.008);
      head.add(flattop);
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.048, 0.036), toonMat(0x18181c, toonGrad));
      glasses.position.set(0, 0.02, 0.146);
      head.add(glasses);
      break;
    }
    case 'TIEN': {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), toonMat(0x141016, toonGrad));
      eye.scale.set(0.6, 1.38, 0.45);
      eye.position.set(0, 0.072, 0.142);
      head.add(eye);
      break;
    }
    case 'CHIAOTZU': {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.11, 12), toonMat(0x18181c, toonGrad));
      cap.position.set(0, 0.15, 0);
      head.add(cap);
      const topDot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), toonMat(0xe62020, toonGrad));
      topDot.position.set(0, 0.215, 0);
      head.add(topDot);
      [-1, 1].forEach((side) => {
        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), toonMat(0xee3b4e, toonGrad));
        blush.scale.set(1, 0.9, 0.28);
        blush.position.set(side * 0.088, -0.022, 0.128);
        head.add(blush);
      });
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.078, 12),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('鶴', '#f8fafc', '#18141a'), transparent: true })
      );
      crest.position.set(0, 0.2, 0.155);
      chest.add(crest);
      break;
    }
    case 'YAJIROBE': {
      addBackSword(chest, 0x7c4824, toonGrad);
      break;
    }
    case 'BULMA': {
      const goog = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.052, 0.052), toonMat(0xdc2626, toonGrad));
      goog.position.set(0, 0.115, 0.118);
      head.add(goog);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 10), toonMat(0xe63858, toonGrad));
      skirt.position.set(0, -0.11, 0);
      hips.add(skirt);
      break;
    }
    case 'VIDEL': {
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.078, 12),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('F', '#2248a8', '#f8fafc'), transparent: true })
      );
      crest.position.set(0, 0.22, 0.16);
      chest.add(crest);
      break;
    }
    case 'MR_SATAN': {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.06), toonMat(0xf0c438, toonGrad));
      belt.position.set(0, 0.15, 0.155);
      hips.add(belt);
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.058, 0.062), toonMat(0x181416, toonGrad, true));
      stache.position.set(0, -0.048, 0.148);
      head.add(stache);
      break;
    }
    case 'PAN': {
      const bandana = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.162, 0.095, 12), toonMat(0xf97316, toonGrad));
      bandana.position.set(0, 0.125, 0);
      head.add(bandana);
      break;
    }
    case 'GREAT_APE': {
      const furMat = toonMat(0x4c301e, toonGrad, true);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.18), toonMat(0x886248, toonGrad, true));
      snout.position.set(0, -0.045, 0.15);
      attachOutline(snout, 0.008);
      head.add(snout);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), toonMat(0x886248, toonGrad));
        ear.position.set(side * 0.175, 0.04, 0);
        head.add(ear);
        const hump = new THREE.Mesh(new THREE.SphereGeometry(0.21 * wide * 0.78, 8, 8), furMat);
        hump.position.set(side * 0.25 * wide, 0.31, -0.02);
        chest.add(hump);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.034, 0.022), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
        eye.position.set(side * 0.064, 0.036, 0.152);
        head.add(eye);
      });
      addCurvedTail(hips, 0x4c301e, toonGrad, 1.38, 0.044);
      break;
    }
    case 'KING_VEGETA': {
      addRoyalCape(chest, 0x991b2c, wide, toonGrad, 1.24);
      addShoulderPauldrons(chest, 0xf2f2f6, 0xe6b628, wide, toonGrad);
      const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.115, 5), toonMat(0x16141a, toonGrad));
      goatee.position.set(0, -0.11, 0.125);
      goatee.rotation.x = Math.PI;
      head.add(goatee);
      break;
    }
    case 'KING_KAI': {
      addNamekianAntennae(head, toonMat(0x283244, toonGrad));
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.045), toonMat(0x16141a, toonGrad));
      glasses.position.set(0, 0.022, 0.155 * fat * 0.85);
      head.add(glasses);
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.098, 16),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('界', '#e6b628', '#18141a'), transparent: true })
      );
      crest.position.set(0, 0.18, 0.18 * fat * 0.92);
      chest.add(crest);
      break;
    }
    case 'GULDO': {
      [-1, 1].forEach((side) => {
        const exEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf4f4f6 }));
        exEye.position.set(side * 0.12, 0.04, 0.11);
        head.add(exEye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111116 }));
        pupil.position.set(side * 0.124, 0.04, 0.135);
        head.add(pupil);
      });
      addShoulderPauldrons(chest, 0xf2f2f6, 0x282830, wide, toonGrad);
      break;
    }
    case 'KING_COLD': {
      addRoyalCape(chest, 0x991b2c, wide, toonGrad, 1.34);
      addShoulderPauldrons(chest, 0x5a2b7a, 0xf2f2f6, wide, toonGrad);
      addCurvedTail(hips, 0xead4ec, toonGrad, 1.32, 0.044);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.32, 6), toonMat(0x16141a, toonGrad));
        horn.position.set(side * 0.15, 0.16, 0.02);
        horn.rotation.set(-0.18, 0, side * -0.58);
        head.add(horn);
      });
      break;
    }
    case 'ANDROID_19': {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.168, 0.16, 12), toonMat(0xf4f4f6, toonGrad));
      cap.position.set(0, 0.18, 0);
      head.add(cap);
      const emblem = new THREE.Mesh(
        new THREE.CircleGeometry(0.072, 12),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('RR', '#e22828', '#f8fafc'), transparent: true })
      );
      emblem.position.set(0, 0.18, 0.162);
      head.add(emblem);
      break;
    }
    case 'CELL_JR': {
      addDragonWings(chest, 0x0a2848, 0x0e4472, toonGrad, 0.56);
      [-1, 1].forEach((side) => {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), toonMat(0x142238, toonGrad));
        crown.position.set(side * 0.088, 0.2, -0.01);
        crown.rotation.z = side * -0.26;
        head.add(crown);
      });
      break;
    }

    // --- SUPER ---
    case 'CHAMPA': {
      const collarMat = new THREE.MeshToonMaterial({ map: getBeerusCollarTexture(), gradientMap: toonGrad });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * fat, 0.34 * fat, 0.12, 16, 1, true), collarMat);
      collar.position.set(0, 0.31, 0);
      chest.add(collar);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.22 * fat, 0.44, 0.04), toonMat(0x991b2c, toonGrad));
      apron.position.set(0, -0.08, 0.19 * fat);
      hips.add(apron);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.35, 4), skinPlainMat);
        ear.position.set(side * 0.105, 0.21, 0);
        ear.rotation.z = side * -0.22;
        head.add(ear);
      });
      addCurvedTail(hips, 0x9b50b8, toonGrad, 1.0, 0.026);
      break;
    }
    case 'VADOS': {
      addHaloRing(head, 0x88dcff, 0.32, -0.14);
      addAngelStaff(rArm, toonGrad, 0x6ee7b7);
      const pony = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.46, 8), hairMat);
      pony.position.set(0, 0.28, -0.05);
      pony.rotation.x = -0.35;
      head.add(pony);
      const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.12, 14), toonMat(0x991b2c, toonGrad));
      mantle.position.set(0, 0.32, 0);
      chest.add(mantle);
      break;
    }
    case 'GRAND_PRIEST': {
      addHaloRing(head, 0xe0f2fe, 0.34, 0.14, true);
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.095, 16),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('全', '#e86820', '#18141a'), transparent: true })
      );
      crest.position.set(0, 0.21, 0.165);
      chest.add(crest);
      addRoyalCape(chest, 0x1e4e8c, wide, toonGrad, 0.96);
      break;
    }
    case 'MERUS': {
      addHaloRing(head, 0xe0f2fe, 0.28, -0.13);
      const crest = new THREE.Mesh(
        new THREE.CircleGeometry(0.088, 16),
        new THREE.MeshBasicMaterial({ map: getChestEmblemTexture('GP', '#f8fafc', '#1e3a8a'), transparent: true })
      );
      crest.position.set(0, 0.22, 0.16);
      chest.add(crest);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), toonMat(0xd4d4d8, toonGrad));
      ant.position.set(0.16, 0.14, 0);
      head.add(ant);
      break;
    }
    case 'FROST': {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10), toonMat(0x284e88, toonGrad));
      dome.scale.set(0.95, 0.65, 1.12);
      dome.position.set(0, 0.1, -0.01);
      head.add(dome);
      [-1, 1].forEach((side) => {
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), toonMat(0x284e88, toonGrad));
        pod.scale.set(0.45, 0.9, 0.9);
        pod.position.set(side * 0.145, 0.01, -0.01);
        head.add(pod);
      });
      addCurvedTail(hips, 0x5ca4d8, toonGrad, 1.08, 0.028);
      break;
    }
    case 'BOTAMO': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), toonMat(0xf0c028, toonGrad));
        ear.position.set(side * 0.14, 0.165, 0);
        head.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.095), toonMat(0xfde047, toonGrad));
      snout.position.set(0, -0.035, 0.155);
      head.add(snout);
      break;
    }
    case 'MAGETTA': {
      const metal = toonMat(0x888d96, toonGrad, true);
      const brass = toonMat(0xd99b26, toonGrad, true);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.21, 0.22 * fat);
      chest.add(core);
      [-1, 1].forEach((side) => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.28, 8), brass);
        vent.position.set(side * 0.36, 0.35, -0.04);
        chest.add(vent);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), toonMat(0x5c3c7e, toonGrad, true));
        plate.position.set(side * 0.02, -0.04, 0);
        (side < 0 ? lArm : rArm).add(plate);
      });
      const helm = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.3, 10), metal);
      helm.position.set(0, 0.23, 0);
      head.add(helm);
      break;
    }
    case 'SAONEL':
    case 'PILINA': {
      addNamekianAntennae(head, skinPlainMat);
      addPointedEars(head, skinPlainMat, 1.0);
      break;
    }
    case 'RIBRIANNE': {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 6, 16), toonMat(0xf472b6, toonGrad));
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0, 0.145, 0);
      head.add(crown);
      const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.38, 12), toonMat(0xe11d74, toonGrad));
      dress.position.set(0, -0.14, 0);
      hips.add(dress);
      const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 12), toonMat(0x65a30d, toonGrad));
      hem.position.set(0, -0.28, 0);
      hips.add(hem);
      break;
    }
    case 'KAKUNSA': {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.068, 0.042), toonMat(0x1f6b54, toonGrad));
      mask.position.set(0, 0.028, 0.145);
      head.add(mask);
      addCurvedTail(hips, 0x1e6b54, toonGrad, 0.9, 0.024);
      break;
    }
    case 'ROASIE': {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.052, 0.044), toonMat(0x6d28d9, toonGrad));
      visor.position.set(0, 0.03, 0.146);
      head.add(visor);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), toonMat(0x6d28d9, toonGrad));
      bun.position.set(0, 0.2, 0);
      head.add(bun);
      break;
    }
    case 'BERGAMO': {
      addWolfHeadExtras(head, 0x4b74b4, 0x3b609c, toonGrad, attachOutline, true);
      addWolfTail(hips, 0x4b74b4, toonGrad, true);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.195 * wide, 0.062, 8, 16), toonMat(0xb92238, toonGrad));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.33, 0.01);
      chest.add(scarf);
      break;
    }
    case 'LAVENDER': {
      addWolfHeadExtras(head, 0xd4a430, 0xb88920, toonGrad, attachOutline, true);
      addWolfTail(hips, 0xd4a430, toonGrad);
      break;
    }
    case 'BASIL': {
      addWolfHeadExtras(head, 0xc83a2e, 0x9c2820, toonGrad, attachOutline, true);
      addWolfTail(hips, 0xc83a2e, toonGrad, true);
      break;
    }
    case 'GRANOLAH': {
      // Iconic sniper eyepiece lens + flowing tan scarf!
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0.056, 0.025, 0.155);
      head.add(lens);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.046, 8, 14), toonMat(0xb8a070, toonGrad));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.34, 0);
      chest.add(scarf);
      break;
    }
    case 'GAS': {
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 6), toonMat(0x283244, toonGrad));
        horn.position.set(side * 0.115, 0.15, 0.03);
        horn.rotation.z = side * -0.4;
        head.add(horn);
      });
      break;
    }

    // --- GT ---
    case 'GT_GOKU': {
      addCurvedTail(hips, 0x6c4228, toonGrad, 1.0, 0.025);
      break;
    }
    case 'OMEGA_SHENRON': {
      const spikeMat = toonMat(0x16141a, toonGrad, true);
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 3; i++) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.36, 5), spikeMat);
          sp.position.set(side * (0.24 + i * 0.04), 0.38 - i * 0.08, -0.14);
          sp.rotation.set(-0.6, 0, side * -0.75);
          chest.add(sp);
        }
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 5), spikeMat);
        horn.position.set(side * 0.12, 0.17, 0);
        horn.rotation.z = side * -0.5;
        head.add(horn);
      });
      const dbMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      [[0, 0.28], [-0.08, 0.23], [0.08, 0.23], [-0.09, 0.14], [0.09, 0.14], [-0.04, 0.09], [0.04, 0.09]].forEach(([x, y]) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), dbMat);
        orb.position.set(x, y, 0.168 * wide * 0.85);
        chest.add(orb);
      });
      addCurvedTail(hips, 0xe8eaef, toonGrad, 1.28, 0.036, true);
      break;
    }
    case 'NUOVA_SHENRON': {
      addDragonWings(chest, 0xd99b26, 0x92400e, toonGrad, 1.12);
      addCurvedTail(hips, 0xd99b26, toonGrad, 1.18, 0.032, true);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 5), toonMat(0xfde047, toonGrad));
        horn.position.set(side * 0.11, 0.18, -0.02);
        horn.rotation.set(-0.3, 0, side * -0.45);
        head.add(horn);
      });
      break;
    }
    case 'EIS_SHENRON': {
      addDragonWings(chest, 0x5ea8c8, 0x1e4e6e, toonGrad, 1.12);
      addCurvedTail(hips, 0x5ea8c8, toonGrad, 1.18, 0.032, true);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 5), toonMat(0xbae6fd, toonGrad));
        horn.position.set(side * 0.11, 0.18, -0.02);
        horn.rotation.set(-0.3, 0, side * -0.45);
        head.add(horn);
      });
      break;
    }
    case 'BABY_VEGETA': {
      addShoulderPauldrons(chest, 0xf0c438, 0xb91c1c, wide, toonGrad);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.034, 0.03), toonMat(0x38bdf8, toonGrad));
      visor.position.set(0, 0.048, 0.146);
      head.add(visor);
      break;
    }
    case 'GENERAL_RILLDO': {
      addShoulderPauldrons(chest, 0xd99b26, 0x4ca8c4, wide, toonGrad);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.2, 0.28), toonMat(0xf0c438, toonGrad));
      crest.position.set(0, 0.21, 0);
      head.add(crest);
      break;
    }
    case 'LEDGIC': {
      [-1, 1].forEach((side) => {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.24, 4), toonMat(0xb91c1c, toonGrad));
        fin.position.set(side * 0.11, 0.19, -0.02);
        fin.rotation.z = side * -0.5;
        head.add(fin);
      });
      break;
    }

    // --- MOVIES & SPECIALS ---
    case 'COOLER':
    case 'METAL_COOLER': {
      const domeMat = toonMat(0x6b3a9c, toonGrad);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10), domeMat);
      dome.scale.set(0.95, 0.65, 1.12);
      dome.position.set(0, 0.1, -0.01);
      head.add(dome);
      [-1, 1].forEach((side) => {
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), domeMat);
        pod.scale.set(0.45, 0.9, 0.9);
        pod.position.set(side * 0.145, 0.01, -0.01);
        head.add(pod);
      });
      addCurvedTail(hips, 0x8b4cb8, toonGrad, 1.24, 0.036);
      break;
    }
    case 'JANEMBA': {
      const hornMat = toonMat(0x80389c, toonGrad, true);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.28, 5), hornMat);
        horn.position.set(side * 0.095, 0.18, 0);
        horn.rotation.set(-0.2, 0, side * -0.25);
        head.add(horn);
      });
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.08), hornMat);
      chestPlate.position.set(0, 0.22, 0.145);
      chest.add(chestPlate);
      addCurvedTail(hips, 0xc83e54, toonGrad, 1.28, 0.032, true);
      break;
    }
    case 'TURLES': {
      addShoulderPauldrons(chest, 0x2b3044, 0xf2f2f6, wide, toonGrad);
      addCurvedTail(hips, 0x5c3c28, toonGrad, 0.9, 0.022);
      break;
    }
    case 'LORD_SLUG': {
      addNamekianAntennae(head, skinPlainMat);
      addPointedEars(head, skinPlainMat, 1.0);
      addShoulderPauldrons(chest, 0xd99b26, 0x3d8030, wide, toonGrad);
      break;
    }
    case 'GARLIC_JR': {
      addPointedEars(head, skinPlainMat, 1.1);
      addRoyalCape(chest, 0x7c1c28, wide, toonGrad, 0.94);
      break;
    }
    case 'TAPION': {
      addPointedEars(head, skinPlainMat, 1.12);
      addBackSword(chest, 0xb86828, toonGrad);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 14), toonMat(0x22689c, toonGrad));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.34, 0);
      chest.add(scarf);
      break;
    }
    case 'PIKKON': {
      const turban = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.066, 8, 16), toonMat(0xf4f4f8, toonGrad));
      turban.rotation.x = Math.PI / 2;
      turban.position.set(0, 0.125, 0);
      head.add(turban);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.142, 10, 8), toonMat(0x7c5438, toonGrad));
      cap.position.set(0, 0.15, 0);
      head.add(cap);
      addRoyalCape(chest, 0xf2f2f6, wide, toonGrad, 1.14);
      break;
    }
    case 'BOJACK': {
      addRoyalCape(chest, 0x991b2c, wide, toonGrad, 1.24);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.026, 6, 16), toonMat(0xf2f2f6, toonGrad));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.095, 0);
      head.add(band);
      break;
    }
    case 'ZANGYA': {
      addPointedEars(head, skinPlainMat, 0.9);
      break;
    }
    case 'ANDROID_13': {
      const capGroup = new THREE.Group();
      capGroup.userData.isCapOrHat = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 12), toonMat(0x227848, toonGrad));
      cap.position.set(0, 0.15, 0);
      capGroup.add(cap);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.024, 0.13), toonMat(0x227848, toonGrad));
      brim.position.set(0, 0.11, 0.14);
      capGroup.add(brim);
      head.add(capGroup);
      break;
    }
    case 'ZARBON': {
      // Gold & black tiara headband + mint-green royal cape + Frieza Force shoulder pauldrons!
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.022, 6, 16), toonMat(0x1e2028, toonGrad));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.1, 0);
      head.add(band);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), toonMat(0xe6b628, toonGrad));
      gem.position.set(0, 0.1, 0.162);
      head.add(gem);
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide, toonGrad);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56 * wide, 1.08, 0.03), toonMat(0x9be2d8, toonGrad));
      cape.position.set(0, -0.2, -0.18);
      cape.rotation.x = 0.14;
      cape.userData.isBaseChestExtra = true;
      chest.add(cape);
      break;
    }
    case 'DODORIA': {
      // Iconic spiky pink head crown + wide Frieza Force armor + spiky arm plates!
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide * 1.04, toonGrad);
      const spikeMat = toonMat(0xe87ab0, toonGrad, true);
      const tipMat = toonMat(0xf8dce8, toonGrad, true);
      [
        [0, 0.19, 0.04, 0.35, 0],
        [0, 0.19, -0.05, -0.35, 0],
        [-0.1, 0.16, 0.0, 0, 0.65],
        [0.1, 0.16, 0.0, 0, -0.65],
        [-0.13, 0.08, -0.04, -0.25, 1.05],
        [0.13, 0.08, -0.04, -0.25, -1.05],
        [0, 0.10, -0.13, -1.1, 0],
      ].forEach(([sx, sy, sz, rx, rz]) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.11, 5), spikeMat);
        sp.position.set(sx, sy, sz);
        sp.rotation.set(rx, 0, rz);
        head.add(sp);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 5), tipMat);
        cap.position.set(sx, sy + 0.02, sz);
        cap.rotation.set(rx, 0, rz);
        head.add(cap);
      });
      [-1, 1].forEach((side) => {
        const aSp = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.085, 5), tipMat);
        aSp.position.set(side * 0.09, -0.16, 0);
        aSp.rotation.z = side * -1.45;
        (side < 0 ? lArm : rArm).add(aSp);
      });
      break;
    }
    case 'GINYU': {
      // Iconic veined purple dome head + twin black horns + green scouter + Ginyu Force armor!
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide * 1.02, toonGrad);
      const hornMat = toonMat(0x16161c, toonGrad, true);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 5), hornMat);
        horn.position.set(side * 0.11, 0.17, 0.02);
        horn.rotation.set(0.25, 0, side * -0.58);
        head.add(horn);
      });
      const scouter = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.068, 0.026),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 })
      );
      scouter.position.set(0.065, 0.028, 0.155);
      head.add(scouter);
      const earPod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.075), toonMat(0xe2e4e8, toonGrad));
      earPod.position.set(0.165, 0.028, 0.03);
      head.add(earPod);
      break;
    }
    case 'RECOOME': {
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide * 1.05, toonGrad);
      break;
    }
    case 'BURTER': {
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide * 1.04, toonGrad);
      // Sleek reptilian side head ridges & ruby eyes vibe
      [-1, 1].forEach((side) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.12), toonMat(0x285ea8, toonGrad));
        fin.position.set(side * 0.155, 0.04, -0.02);
        head.add(fin);
      });
      break;
    }
    case 'JEICE': {
      addShoulderPauldrons(chest, 0xf2f2f6, 0xd8a860, wide, toonGrad);
      const scouter = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.068, 0.026),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 })
      );
      scouter.position.set(0.065, 0.028, 0.155);
      head.add(scouter);
      const earPod = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.075), toonMat(0xe2e4e8, toonGrad));
      earPod.position.set(0.165, 0.028, 0.03);
      head.add(earPod);
      break;
    }
    default:
      break;
  }
}
