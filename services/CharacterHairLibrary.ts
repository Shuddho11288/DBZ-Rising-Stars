import * as THREE from 'three';

export interface HairBuilderAPI {
  hairGroup: THREE.Group;
  hairMat: THREE.MeshToonMaterial;
  addHairCap: (scale?: number, yOff?: number) => void;
  addSpike: (
    x: number, y: number, z: number,
    rx: number, ry: number, rz: number,
    len: number, w: number, d: number,
    curveX?: number, curveZ?: number
  ) => void;
  addBackSpikes: (scale?: number) => void;
}

/**
 * Tailored, reference-accurate anime hairstyles for ALL newly added fighters
 * plus iconic SSJ4 GT Goku wild lion mane!
 * Returns true if a dedicated hairstyle was built (preventing generic fallback).
 */
export function buildExtendedCharacterHair(
  style: string,
  styleIndex: number,
  api: HairBuilderAPI
): boolean {
  const { hairGroup, hairMat, addHairCap, addSpike, addBackSpikes } = api;

  switch (style) {
    // --- GT GOKU (Kid Base / SSJ / ICONIC SSJ4 WILD LION MANE!) ---
    case 'GT_GOKU': {
      addHairCap(1.03, -0.024);
      if (styleIndex >= 2) {
        // === ICONIC SSJ4: Massive layered wild black lion mane draping over shoulders & sweeping cheek tufts! ===
        // Swept tall sharp crown spikes
        addSpike(0.0, 0.155, 0.0, -0.18, 0, 0, 0.34, 0.11, 0.072, 0, -0.1);
        [-1, 1].forEach((side) => {
          // Sharp outward upper wings
          addSpike(side * 0.095, 0.125, -0.01, -0.22, 0, side * -0.82, 0.38, 0.105, 0.068, side * 0.06, -0.08);
          addSpike(side * 0.12, 0.055, -0.02, -0.26, 0, side * -1.26, 0.36, 0.098, 0.064, side * 0.05, -0.1);
          addSpike(side * 0.125, -0.015, -0.02, -0.35, 0, side * -1.52, 0.34, 0.092, 0.058, side * 0.04, -0.12);
          // Iconic SSJ4 face-framing sharp wild cheek bangs draping past shoulders!
          addSpike(side * 0.085, 0.138, 0.092, 2.38, side * 0.16, side * -0.2, 0.25, 0.056, 0.036, side * 0.03, 0.05);
          addSpike(side * 0.132, 0.065, 0.055, 2.2, side * 0.28, side * -0.52, 0.44, 0.082, 0.052, side * 0.04, -0.08);
          // Long massive back lion mane cascading past shoulder blades
          addSpike(side * 0.095, 0.04, -0.085, -1.96, side * 0.22, side * -0.24, 0.68, 0.135, 0.072, side * 0.06, -0.18);
        });
        // Bold center front SSJ4 bang + massive central back mane!
        addSpike(-0.024, 0.152, 0.102, 2.52, -0.12, 0.16, 0.19, 0.048, 0.03);
        addSpike(0.0, 0.08, -0.095, -1.86, 0, 0, 0.74, 0.165, 0.085, 0, -0.22);
        addSpike(0.0, -0.06, -0.105, -2.06, 0, 0, 0.56, 0.145, 0.07, 0, -0.16);
      } else {
        // Classic Kid Goku wild double-wing spikes (tighter & cuter, upright on SSJ!)
        const m = styleIndex === 1 ? 1.16 : 1.0;
        addSpike(0.0, 0.145, -0.01, -0.22, 0, 0, 0.28 * m, 0.095, 0.062);
        [-1, 1].forEach((side) => {
          addSpike(side * 0.095, 0.12, -0.01, -0.18, 0, side * -0.92, 0.34 * m, 0.092, 0.06);
          addSpike(side * 0.118, 0.045, -0.02, -0.22, 0, side * -1.35, 0.29 * m, 0.082, 0.052);
          addSpike(side * 0.072, 0.145, 0.092, 2.52, side * 0.2, side * -0.2, 0.14, 0.042, 0.026);
        });
        addBackSpikes(0.88);
      }
      return true;
    }

    // --- SSJ4 GOGETA: Wild crimson-red SSJ4 lion mane with bold forehead bangs! ---
    case 'SSJ4_GOGETA': {
      addHairCap(1.04, -0.024);
      // Swept soaring center spikes
      addSpike(0.0, 0.16, -0.01, -0.24, 0, 0, 0.38, 0.118, 0.076, 0, -0.1);
      [-1, 1].forEach((side) => {
        // Wide fierce wild wing spikes radiating outward
        addSpike(side * 0.10, 0.13, -0.01, -0.2, 0, side * -0.82, 0.44, 0.112, 0.072, side * 0.06, -0.08);
        addSpike(side * 0.128, 0.06, -0.02, -0.26, 0, side * -1.24, 0.40, 0.102, 0.066, side * 0.05, -0.1);
        addSpike(side * 0.13, -0.01, -0.02, -0.34, 0, side * -1.5, 0.36, 0.095, 0.06, side * 0.04, -0.12);
        // Iconic sharp forehead bangs + cheek framing tufts!
        addSpike(side * 0.068, 0.145, 0.098, 2.42, side * 0.16, side * -0.18, 0.24, 0.056, 0.036, side * 0.02, 0.045);
        addSpike(side * 0.134, 0.068, 0.056, 2.18, side * 0.28, side * -0.5, 0.46, 0.086, 0.054, side * 0.04, -0.08);
        // Heavy crimson back lion mane cascading past shoulders
        addSpike(side * 0.098, 0.042, -0.086, -1.94, side * 0.22, side * -0.24, 0.72, 0.14, 0.076, side * 0.06, -0.18);
      });
      addSpike(0.0, 0.082, -0.096, -1.86, 0, 0, 0.78, 0.17, 0.088, 0, -0.22);
      addSpike(0.0, -0.055, -0.105, -2.06, 0, 0, 0.58, 0.15, 0.072, 0, -0.16);
      return true;
    }

    // --- GT VEGETA: Short spiky GT base hair / SSJ & SSJ2 crown / Huge dark-brown SSJ4 mane! ---
    case 'GT_VEGETA': {
      addHairCap(1.02, -0.022);
      if (styleIndex >= 2) {
        // Huge wild dark brown-black SSJ4 Vegeta lion mane!
        addSpike(0.0, 0.155, -0.01, -0.18, 0, 0, 0.36, 0.115, 0.074, 0, -0.1);
        [-1, 1].forEach((side) => {
          addSpike(side * 0.096, 0.125, -0.01, -0.2, 0, side * -0.8, 0.4, 0.108, 0.07, side * 0.05, -0.08);
          addSpike(side * 0.122, 0.055, -0.02, -0.26, 0, side * -1.24, 0.38, 0.1, 0.065, side * 0.05, -0.1);
          addSpike(side * 0.126, -0.018, -0.02, -0.34, 0, side * -1.5, 0.34, 0.09, 0.058, side * 0.04, -0.12);
          addSpike(side * 0.086, 0.138, 0.094, 2.38, side * 0.16, side * -0.2, 0.23, 0.052, 0.034, side * 0.02, 0.045);
          addSpike(side * 0.132, 0.064, 0.054, 2.2, side * 0.26, side * -0.52, 0.42, 0.082, 0.052, side * 0.04, -0.08);
          addSpike(side * 0.095, 0.042, -0.085, -1.96, side * 0.22, side * -0.24, 0.68, 0.135, 0.072, side * 0.06, -0.18);
        });
        addSpike(0.0, 0.08, -0.095, -1.86, 0, 0, 0.72, 0.165, 0.085, 0, -0.22);
        addSpike(0.0, -0.06, -0.105, -2.06, 0, 0, 0.54, 0.145, 0.07, 0, -0.16);
      } else {
        // Distinct shorter, tighter GT Vegeta flat-swept spikes (taller/sharper on SSJ/SSJ2)
        const hMul = styleIndex === 1 ? 1.24 : 0.88;
        addSpike(0.0, 0.145, -0.01, -0.12, 0, 0, 0.28 * hMul, 0.105, 0.072, 0, -0.04);
        [-1, 1].forEach((side) => {
          addSpike(side * 0.078, 0.13, -0.01, -0.16, 0, side * -0.34, 0.26 * hMul, 0.086, 0.062, side * 0.02, -0.04);
          addSpike(side * 0.112, 0.065, -0.02, -0.22, 0, side * -0.78, 0.22 * hMul, 0.075, 0.054);
        });
        if (styleIndex === 1) {
          // Sharp golden forehead bang for SSJ/SSJ2
          addSpike(0.02, 0.15, 0.098, 2.52, 0.1, -0.14, 0.15, 0.04, 0.026);
        }
        addBackSpikes(styleIndex === 1 ? 0.94 : 0.76);
      }
      return true;
    }

    // --- YAMCHA: Wild shaggy mid-length sweeping Z hairstyle! ---
    case 'YAMCHA': {
      addHairCap(1.02, -0.026);
      addSpike(0.0, 0.145, -0.01, -0.24, 0, 0, 0.28, 0.10, 0.065);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.105, 0.115, -0.01, -0.32, 0, side * -0.95, 0.32, 0.088, 0.056, side * 0.04, -0.08);
        addSpike(side * 0.125, 0.035, -0.03, -0.58, 0, side * -1.25, 0.36, 0.086, 0.056, side * 0.05, -0.12);
        addSpike(side * 0.082, 0.145, 0.095, 2.48, side * 0.15, side * -0.18, 0.18, 0.048, 0.028);
      });
      // Shaggy neck mane hanging over collar
      addSpike(0.0, 0.05, -0.095, -2.02, 0, 0, 0.42, 0.145, 0.068, 0, -0.1);
      addSpike(0.09, 0.02, -0.085, -2.08, 0.2, -0.25, 0.36, 0.098, 0.055);
      addSpike(-0.09, 0.02, -0.085, -2.08, -0.2, 0.25, 0.36, 0.098, 0.055);
      return true;
    }

    // --- TURLES: Sharp dark evil-Goku devil crown with outward flared double bangs ---
    case 'TURLES': {
      addHairCap(1.02, -0.024);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.085, 0.135, -0.01, -0.18, 0, side * -0.78, 0.38, 0.096, 0.062, side * 0.04, -0.06);
        addSpike(side * 0.118, 0.055, -0.02, -0.24, 0, side * -1.22, 0.33, 0.086, 0.056);
        addSpike(side * 0.11, -0.02, -0.03, -0.32, 0, side * -1.48, 0.26, 0.072, 0.048);
        addSpike(side * 0.06, 0.15, 0.096, 2.52, side * 0.18, side * -0.22, 0.17, 0.046, 0.028);
      });
      addBackSpikes(1.02);
      return true;
    }

    // --- KING VEGETA: Tall royal swept-back widow's-peak crown! ---
    case 'KING_VEGETA': {
      addHairCap(1.0, -0.02);
      addSpike(0.0, 0.145, -0.01, -0.18, 0, 0, 0.44, 0.135, 0.095, 0, -0.12);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.092, 0.125, -0.02, -0.22, 0, side * -0.45, 0.36, 0.095, 0.075, side * 0.02, -0.08);
        addSpike(side * 0.115, 0.05, -0.04, -0.3, 0, side * -0.68, 0.26, 0.078, 0.062);
      });
      addBackSpikes(0.92);
      return true;
    }

    // --- BABY VEGETA / SUPER BABY 2 ---
    case 'BABY_VEGETA': {
      addHairCap(1.0, -0.022);
      const is2 = styleIndex >= 1;
      // Massive sharp silver-white crest soaring backwards!
      addSpike(0.0, 0.15, -0.01, is2 ? -0.58 : -0.36, 0, 0, is2 ? 0.62 : 0.38, is2 ? 0.125 : 0.105, 0.082, 0, -0.16);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.088, 0.135, -0.01, is2 ? -0.52 : -0.32, 0, side * -0.48, is2 ? 0.50 : 0.32, 0.092, 0.065, side * 0.04, -0.14);
        addSpike(side * 0.11, 0.055, -0.03, -0.45, 0, side * -0.92, is2 ? 0.36 : 0.24, 0.075, 0.055);
      });
      addBackSpikes(is2 ? 1.1 : 0.85);
      return true;
    }

    // --- SUPER 17: Sleek parted jet-black hair draping to waist! ---
    case 'SUPER_17': {
      addHairCap(1.03, -0.024);
      [-1, 1].forEach((side) => {
        // Center-parted face-framing curtains
        addSpike(side * 0.072, 0.142, 0.088, 2.38, side * 0.16, side * -0.22, 0.28, 0.058, 0.036);
        addSpike(side * 0.125, 0.075, 0.04, 2.15, side * 0.25, side * -0.38, 0.44, 0.072, 0.044);
      });
      // Long straight black back curtain
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.09), hairMat);
      back.position.set(0, -0.22, -0.14);
      back.rotation.x = 0.08;
      hairGroup.add(back);
      return true;
    }

    // --- GRANOLAH: Wavy mint-green curls swept to one side + sniper visor! ---
    case 'GRANOLAH': {
      addHairCap(1.03, -0.024);
      addSpike(-0.04, 0.145, 0.05, 1.55, -0.35, 0.48, 0.24, 0.092, 0.055, -0.05, 0.05);
      addSpike(0.06, 0.145, 0.02, -0.42, 0.28, -0.62, 0.26, 0.092, 0.058);
      addSpike(0.0, 0.06, -0.09, -1.9, 0, 0, 0.3, 0.135, 0.065);
      return true;
    }

    // --- MORO: Massive curving ribbed ivory ram horns sweeping past cheeks + shaggy white beard! ---
    case 'MORO': {
      const hornMat = new THREE.MeshToonMaterial({ color: 0xe6dcc2, flatShading: true });
      const furMat = new THREE.MeshToonMaterial({ color: 0xecf0f6, flatShading: true });
      [-1, 1].forEach((side) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.10, 0.125, 0.02),
          new THREE.Vector3(side * 0.24, 0.255, -0.02),
          new THREE.Vector3(side * 0.34, 0.19, -0.15),
          new THREE.Vector3(side * 0.31, 0.02, -0.20),
          new THREE.Vector3(side * 0.24, -0.08, -0.08),
          new THREE.Vector3(side * 0.20, -0.06, 0.06),
        ]);
        const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.048, 8, false), hornMat);
        hairGroup.add(horn);
        // Side cheek goat fur tufts
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 5), furMat);
        tuft.position.set(side * 0.13, -0.08, 0.07);
        tuft.rotation.set(Math.PI, 0, side * 0.32);
        hairGroup.add(tuft);
      });
      // Thick shaggy white wizard goat beard
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.30, 7), furMat);
      beard.position.set(0, -0.19, 0.125);
      beard.rotation.x = Math.PI - 0.12;
      hairGroup.add(beard);
      const subBeard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 6), furMat);
      subBeard.position.set(0, -0.26, 0.11);
      subBeard.rotation.x = Math.PI;
      hairGroup.add(subBeard);
      return true;
    }

    // --- MERUS: Short swept Galactic Patrol silver-blue hair ---
    case 'MERUS': {
      addHairCap(1.03, -0.024);
      addSpike(0.0, 0.15, 0.01, -0.42, 0, -0.25, 0.22, 0.095, 0.068);
      addSpike(-0.08, 0.13, 0.05, 1.95, -0.2, 0.35, 0.18, 0.06, 0.036);
      addSpike(0.08, 0.13, 0.04, 1.95, 0.2, -0.35, 0.16, 0.055, 0.034);
      return true;
    }

    // --- GAS: Canon long flowing vibrant violet-purple dreadlocks (wilder & longer when Awakened!) ---
    case 'GAS': {
      const dreadMat = new THREE.MeshToonMaterial({ color: styleIndex >= 1 ? 0x8b46d4 : 0x7a34b8, flatShading: true });
      const dreadCap = new THREE.Mesh(new THREE.SphereGeometry(0.158, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), dreadMat);
      dreadCap.position.set(0, 0.052, -0.014);
      dreadCap.scale.set(1.0, 0.92, 1.04);
      hairGroup.add(dreadCap);
      const isAwak = styleIndex >= 1;
      const lenMul = isAwak ? 1.32 : 1.0;
      const locs = 9;
      for (let i = 0; i < locs; i++) {
        const frac = (i / (locs - 1)) - 0.5; // -0.5..+0.5 across back & sides
        const ang = frac * Math.PI * 1.18;
        const x0 = Math.sin(ang) * 0.138;
        const z0 = -Math.cos(ang) * 0.122 - 0.02;
        const sway = (i % 2 === 0 ? 1 : -1) * 0.045;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x0, 0.10, z0),
          new THREE.Vector3(x0 * 1.28, -0.04, z0 - 0.09 * lenMul),
          new THREE.Vector3(x0 * 1.36 + sway, -0.24 * lenMul, z0 - 0.16 * lenMul),
          new THREE.Vector3(x0 * 1.18 + sway * 1.4, -0.44 * lenMul, z0 - 0.21 * lenMul),
        ]);
        const loc = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, isAwak ? 0.032 : 0.027, 6, false), dreadMat);
        hairGroup.add(loc);
      }
      // Side framing shorter dreadlocks flanking cheeks
      [-1, 1].forEach((side) => {
        const sideCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.14, 0.095, 0.05),
          new THREE.Vector3(side * 0.165, -0.04, 0.04),
          new THREE.Vector3(side * 0.155, -0.20 * lenMul, 0.02),
        ]);
        hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 8, 0.022, 6, false), dreadMat));
      });
      return true;
    }

    // --- TAPION: Tall fiery orange-red swept mohawk crest! ---
    case 'TAPION': {
      addHairCap(0.98, -0.018);
      for (let i = 0; i < 4; i++) {
        addSpike(0, 0.16 - i * 0.025, 0.05 - i * 0.06, -0.18 - i * 0.26, 0, 0, 0.36 - i * 0.03, 0.072, 0.078, 0, -0.08);
      }
      return true;
    }

    // --- BOJACK: Massive flowing fiery orange space-pirate mane! ---
    case 'BOJACK': {
      addHairCap(1.03, -0.022);
      const isFP = styleIndex >= 1;
      const len = isFP ? 0.58 : 0.48;
      [-1, 1].forEach((side) => {
        addSpike(side * 0.115, 0.115, -0.03, isFP ? -0.45 : -1.55, 0, side * -0.58, len, 0.105, 0.068);
        addSpike(side * 0.13, 0.02, -0.06, -1.9, side * 0.2, side * -0.35, 0.54, 0.115, 0.065);
      });
      addSpike(0.0, 0.145, -0.06, isFP ? -0.35 : -1.68, 0, 0, len + 0.14, 0.155, 0.085);
      return true;
    }

    // --- ZANGYA: Flowing long layered fiery-orange anime hair! ---
    case 'ZANGYA': {
      addHairCap(1.03, -0.024);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.095, 0.13, 0.06, 2.32, side * 0.2, side * -0.32, 0.3, 0.062, 0.038);
        addSpike(side * 0.125, 0.06, -0.03, -1.95, side * 0.25, side * -0.36, 0.52, 0.095, 0.056);
      });
      addSpike(0, 0.08, -0.095, -1.96, 0, 0, 0.6, 0.155, 0.078);
      return true;
    }

    // --- ANDROID 13: Long blond mullet (Super 13 = towering spiky fiery orange!) ---
    case 'ANDROID_13': {
      if (styleIndex >= 1) {
        addHairCap(1.02, -0.022);
        addSpike(0.0, 0.155, 0, -0.15, 0, 0, 0.42, 0.115, 0.078);
        [-1, 1].forEach((side) => {
          addSpike(side * 0.095, 0.13, -0.01, -0.18, 0, side * -0.68, 0.38, 0.098, 0.068);
          addSpike(side * 0.12, 0.05, -0.02, -0.25, 0, side * -1.18, 0.34, 0.088, 0.06);
        });
        addBackSpikes(1.05);
      } else {
        // Hanging blond mullet under green trucker cap
        const mullet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.08), hairMat);
        mullet.position.set(0, -0.08, -0.13);
        hairGroup.add(mullet);
      }
      return true;
    }

    // --- BULMA: Clean rounded aqua-teal bob framing cheeks! ---
    case 'BULMA': {
      addHairCap(1.05, -0.02);
      const sideBob = new THREE.BoxGeometry(0.09, 0.24, 0.22);
      [-1, 1].forEach((side) => {
        const b = new THREE.Mesh(sideBob, hairMat);
        b.position.set(side * 0.145, -0.01, -0.01);
        b.rotation.z = side * -0.12;
        hairGroup.add(b);
      });
      const backBob = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.12), hairMat);
      backBob.position.set(0, 0.0, -0.11);
      hairGroup.add(backBob);
      return true;
    }

    // --- VIDEL: Crisp sporty black bob ---
    case 'VIDEL': {
      addHairCap(1.04, -0.02);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.095, 0.13, 0.065, 2.38, side * 0.18, side * -0.26, 0.2, 0.054, 0.032);
      });
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.11), hairMat);
      back.position.set(0, 0.02, -0.11);
      hairGroup.add(back);
      return true;
    }

    // --- MR. SATAN: Iconic wavy dark-brown afro-mullet sides! ---
    case 'MR_SATAN': {
      [-1, 1].forEach((side) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), hairMat);
        puff.position.set(side * 0.14, 0.06, -0.02);
        hairGroup.add(puff);
      });
      const backPuff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), hairMat);
      backPuff.position.set(0, 0.06, -0.1);
      hairGroup.add(backPuff);
      return true;
    }

    // --- UUB: Iconic sharp black center mohawk fin! ---
    case 'UUB': {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.24, 0.28), hairMat);
      fin.position.set(0, 0.185, 0.02);
      fin.rotation.x = 0.28;
      hairGroup.add(fin);
      addSpike(0, 0.16, 0.08, 0.48, 0, 0, 0.22, 0.055, 0.065);
      return true;
    }

    // --- PAN: Short flared dark bob under orange bandana ---
    case 'PAN': {
      [-1, 1].forEach((side) => {
        addSpike(side * 0.135, 0.04, -0.02, -0.25, 0, side * -1.42, 0.16, 0.058, 0.042);
      });
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.09), hairMat);
      back.position.set(0, 0.02, -0.11);
      hairGroup.add(back);
      return true;
    }

    // --- CHI-CHI: Classic flat parted black fringe (back bun mounted in extras) ---
    case 'CHI_CHI': {
      addHairCap(1.04, -0.02);
      addSpike(-0.045, 0.145, 0.095, 2.52, -0.12, 0.18, 0.11, 0.055, 0.026);
      addSpike(0.045, 0.145, 0.095, 2.52, 0.12, -0.18, 0.11, 0.055, 0.026);
      return true;
    }

    // --- TAO: Shaved front + small crown topknot (braid mounted in extras) ---
    case 'TAO': {
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), hairMat);
      knot.position.set(0, 0.155, -0.04);
      hairGroup.add(knot);
      return true;
    }

    // --- YAJIROBE: Heavy shaggy black samurai mop ---
    case 'YAJIROBE': {
      addHairCap(1.08, -0.024);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.13, 0.06, -0.02, -1.65, 0, side * -0.45, 0.34, 0.095, 0.058);
      });
      const mop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), hairMat);
      mop.position.set(0, -0.04, -0.12);
      hairGroup.add(mop);
      return true;
    }

    // --- ZARBON: Sleek dark-green hair with braided ponytail (tiara & cape in extras) ---
    case 'ZARBON': {
      addHairCap(1.04, -0.02);
      addSpike(-0.06, 0.145, 0.095, 2.48, -0.15, 0.18, 0.13, 0.046, 0.028);
      addSpike(0.06, 0.145, 0.095, 2.48, 0.15, -0.18, 0.13, 0.046, 0.028);
      // Long sleek flowing ponytail sweeping down back
      addSpike(0.0, 0.08, -0.12, -2.02, 0, 0, 0.62, 0.095, 0.072, 0, -0.1);
      addSpike(0.0, -0.14, -0.18, -2.65, 0, 0, 0.34, 0.068, 0.056, 0, -0.08);
      return true;
    }

    // --- RECOOME: Iconic tall spiky orange-red punk mohawk crest ---
    case 'RECOOME': {
      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.24, 0.28), hairMat);
      baseBlock.position.set(0, 0.185, 0.0);
      baseBlock.rotation.x = 0.08;
      hairGroup.add(baseBlock);
      addSpike(0.0, 0.24, 0.05, 0.18, 0, 0, 0.26, 0.088, 0.078, 0, -0.05);
      addSpike(0.0, 0.22, -0.05, -0.25, 0, 0, 0.24, 0.085, 0.072, 0, -0.06);
      addSpike(0.0, 0.12, -0.11, -1.65, 0, 0, 0.22, 0.092, 0.065);
      return true;
    }

    // --- JEICE: Iconic wild long flowing white-silver hair mane ---
    case 'JEICE': {
      addHairCap(1.06, -0.024);
      addSpike(0.0, 0.16, -0.01, -0.18, 0, 0, 0.30, 0.115, 0.072, 0, -0.06);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.11, 0.12, -0.02, -0.25, 0, side * -0.78, 0.34, 0.096, 0.064, side * 0.05, -0.08);
        addSpike(side * 0.13, 0.04, -0.03, -0.35, 0, side * -1.32, 0.32, 0.088, 0.058, side * 0.04, -0.1);
        addSpike(side * 0.1, 0.0, -0.10, -2.02, side * 0.2, side * -0.22, 0.62, 0.122, 0.068, side * 0.05, -0.14);
        addSpike(side * 0.08, 0.14, 0.092, 2.45, side * 0.16, side * -0.2, 0.18, 0.048, 0.032);
      });
      addSpike(0.0, 0.02, -0.12, -2.08, 0, 0, 0.72, 0.165, 0.084, 0, -0.16);
      return true;
    }

    // --- RADITZ / NAPPA: ensure Raditz keeps his iconic hair cleanly ---
    default:
      return false;
  }
}
