import * as THREE from 'three';
import {
  getFaceTexture,
  getSkinMuscleTexture,
  getClothTorsoTexture,
  getPantsTexture,
  getBeltTexture,
  getBootTexture,
  getHairTexture,
  getChestEmblemTexture,
  getBeerusCollarTexture,
  getBuuBeltTexture,
  FaceTextureOptions,
} from './CharacterTextures';
import { attachSpeciesExtras } from './CharacterSpeciesExtras';
import { buildExtendedCharacterHair } from './CharacterHairLibrary';

export interface LoftRing {
  y: number;
  rx: number;
  rz: number;
  ox?: number;
  oz?: number;
  /** Optional custom radial modulation: receives phi in [-PI, PI] (0 = +Z front) */
  mod?: (phi: number, rX: number, rZ: number) => [number, number];
}

// --- RETRO LOW-POLY FACETED CEL-SHADING (MATCHING REFERENCE MODEL) ---
let cachedToonGradient: THREE.DataTexture | null = null;
function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;
  // Crisp premium 3-band sunlit anime cel-shading ramp for bold shadow separation
  const bands = new Uint8Array([140, 212, 255]);
  const tex = new THREE.DataTexture(bands, bands.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

/**
 * Injects a crisp Kakarot-style anime Fresnel rim highlight onto any MeshToonMaterial
 * so fighters vividly pop against both sunlit ocean horizons and blazing aura interiors.
 */
function applyAnimeRimLight(mat: THREE.MeshToonMaterial, rimStrength = 0.28, tint = 0xe8f4ff): THREE.MeshToonMaterial {
  const c = new THREE.Color(tint);
  mat.customProgramCacheKey = () => `kakarot_rim_${rimStrength.toFixed(2)}_${tint}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: c };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.vertexShader =
      `varying vec3 vAnimeRimN;\n` +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>\nvAnimeRimN = normalize(normalMatrix * objectNormal);`
      );
    shader.fragmentShader =
      `uniform vec3 uRimColor;\nuniform float uRimStrength;\nvarying vec3 vAnimeRimN;\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float aRim = 1.0 - max(0.0, dot(normalize(vAnimeRimN), normalize(vViewPosition)));
        float aRimBand = smoothstep(0.56, 0.84, aRim);
        gl_FragColor.rgb += uRimColor * aRimBand * uRimStrength;
        #include <dithering_fragment>
        `
      );
  };
  return mat;
}

const outlineMatCache = new Map<string, THREE.ShaderMaterial>();
function getInkOutlineMaterial(thickness = 0.011, colorHex = 0x100c16): THREE.ShaderMaterial {
  const key = `${thickness.toFixed(4)}_${colorHex}`;
  const cached = outlineMatCache.get(key);
  if (cached) return cached;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 n = length(normal) > 0.0001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
        vec3 extruded = position + n * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });
  outlineMatCache.set(key, mat);
  return mat;
}

function attachAnimeOutline(mesh: THREE.Mesh, thickness = 0.0085, colorHex = 0x140e18) {
  // Subtle crisp inverted-hull anime ink outline for premium cel-shaded silhouettes
  if (!mesh.geometry || mesh.userData.hasOutline) return;
  const mat = getInkOutlineMaterial(Math.min(thickness, 0.0105), colorHex);
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.userData.isOutline = true;
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.renderOrder = -1;
  mesh.userData.hasOutline = true;
  mesh.add(outline);
}

/**
 * Generates an outward-wound, UV-mapped sculpted loft geometry matching PS2 Tenkaichi topology.
 * U = 0.5 points straight forward (+Z). V = 1 at ring[0] (top), V = 0 at ring[last] (bottom).
 * Assumes rings are ordered from highest Y to lowest Y.
 */
export function createLoftedGeometry(
  rings: LoftRing[],
  radialSegments = 8,
  capTop = true,
  capBottom = true,
  frontFaceUV = false
): THREE.BufferGeometry {
  const numRings = rings.length;
  const stride = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const yTop = rings[0].y;
  const yBot = rings[numRings - 1].y;
  const ySpan = Math.max(0.0001, yTop - yBot);

  for (let i = 0; i < numRings; i++) {
    const ring = rings[i];
    const v = (ring.y - yBot) / ySpan; // 1 at top, 0 at bottom
    const ox = ring.ox ?? 0;
    const oz = ring.oz ?? 0;

    for (let j = 0; j <= radialSegments; j++) {
      const uRaw = j / radialSegments;
      const phi = (uRaw - 0.5) * Math.PI * 2; // 0 = +Z front
      let x = Math.sin(phi) * ring.rx;
      let z = Math.cos(phi) * ring.rz;

      if (ring.mod) {
        const res = ring.mod(phi, ring.rx, ring.rz);
        x = res[0];
        z = res[1];
      }

      positions.push(x + ox, ring.y, z + oz);

      if (frontFaceUV) {
        // PS2-style UV unwrap: map front hemisphere cleanly across [0.05, 0.95]
        // Back of head maps to edge skin pixels [0.02] so eyes never appear behind head
        if (Math.abs(phi) < Math.PI * 0.52) {
          const fu = 0.5 + (phi / (Math.PI * 0.52)) * 0.48;
          uvs.push(Math.max(0.02, Math.min(0.98, fu)), v);
        } else {
          uvs.push(phi > 0 ? 0.98 : 0.02, v);
        }
      } else {
        uvs.push(uRaw, v);
      }
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      // Verified outward winding for +Y top -> -Y bottom, phi around +Y
      indices.push(a, b, c, a, c, d);
    }
  }

  if (capTop) {
    const topCenterIdx = positions.length / 3;
    positions.push(rings[0].ox ?? 0, rings[0].y, rings[0].oz ?? 0);
    uvs.push(0.5, frontFaceUV ? 0.98 : 0.95);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(topCenterIdx, j, j + 1);
    }
  }

  if (capBottom) {
    const botStart = (numRings - 1) * stride;
    const botCenterIdx = positions.length / 3;
    positions.push(rings[numRings - 1].ox ?? 0, rings[numRings - 1].y, rings[numRings - 1].oz ?? 0);
    uvs.push(0.5, frontFaceUV ? 0.02 : 0.05);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(botCenterIdx, botStart + j + 1, botStart + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a bold, chunky, flat-shaded anime hair spike blade matching the reference silhouette!
 * Origin is at the root base (0,0,0), growing along +Y and curving smoothly in X and Z.
 */
export function createCurvedSpikeGeometry(
  length: number,
  widthX: number,
  depthZ: number,
  curveX = 0,
  curveZ = 0,
  segments = 4,
  twist = 0
): THREE.BufferGeometry {
  const uvs: number[] = [];
  const positions: number[] = [];
  const indices: number[] = [];
  const sides = 5; // Bold chunky 5-sided faceted anime hair blade (thick & crisp, never scrawny!)
  const stride = sides + 1;
  const segCount = Math.min(Math.max(segments, 3), 5);

  for (let i = 0; i <= segCount; i++) {
    const t = i / segCount; // 0 = base, 1 = razor tip
    // Strong broad base flare tapering crisply into sharp anime wedge point
    const profile = t < 0.18
      ? 1.05 + t * 0.65
      : Math.pow(Math.max(0, 1 - (t - 0.18) / 0.82), 0.78) * 1.18;
    const w = Math.max(0.002, widthX * profile);
    const d = Math.max(0.002, depthZ * profile);

    const cx = curveX * t * t;
    const cz = curveZ * t * t;
    const cy = length * t;

    const ang = twist * t;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    for (let j = 0; j <= sides; j++) {
      const u = j / sides;
      const phi = (u - 0.5) * Math.PI * 2;
      const lx0 = Math.sin(phi) * w * 1.28;
      const lz0 = Math.cos(phi) * d * (Math.cos(phi) > 0 ? 1.18 : 0.96);
      const lx = lx0 * ca - lz0 * sa;
      const lz = lx0 * sa + lz0 * ca;
      positions.push(cx + lx, cy, cz + lz);
      uvs.push(u, 1 - t);
    }
  }

  for (let i = 0; i < segCount; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const flatGeo = geo.toNonIndexed();
  geo.dispose();
  flatGeo.computeVertexNormals();
  return flatGeo;
}

/**
 * Generates the chunky low-poly anime fist palm geometry (kept exported for compatibility).
 */
export function createFistGeometry(size = 0.122): THREE.BufferGeometry {
  return new THREE.BoxGeometry(size * 1.25, size * 1.15, size * 0.85);
}

/**
 * Sculpted low-poly anime fighting hand with unmistakable palm, 4 individual curled fingers,
 * visible dark knuckle/finger separation creases, and a distinct angled protruding thumb!
 */
export function createFingeredHandGroup(
  side: -1 | 1,
  scale = 1.0,
  handMat: THREE.Material,
  creaseColor = 0x9b664b
): THREE.Group {
  const hand = new THREE.Group();
  const s = 0.105 * scale;
  const innerSign = -side; // thumb sits on inner chest-facing side of each hand!
  const creaseMat = new THREE.MeshToonMaterial({ color: creaseColor, flatShading: true });

  // 1. Broad chunky flat palm block (metacarpals)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(s * 1.24, s * 1.04, s * 0.64), handMat);
  palm.position.set(0, -s * 0.44, s * 0.04);
  palm.castShadow = true;
  hand.add(palm);

  // Subtle knuckle ridge bar across top of curled fingers
  const knuckleRidge = new THREE.Mesh(new THREE.BoxGeometry(s * 1.28, s * 0.24, s * 0.34), handMat);
  knuckleRidge.position.set(0, -s * 0.90, s * 0.20);
  hand.add(knuckleRidge);

  // 2. Four DISTINCT individually sculpted curled fingers (index, middle, ring, pinky)
  const fingerWidths = [0.24, 0.26, 0.24, 0.21];
  const fingerLengths = [0.68, 0.78, 0.71, 0.56];
  // Ordered inner (index) -> outer (pinky) relative to hand's side
  const offsets = [0.43, 0.14, -0.15, -0.43];

  for (let i = 0; i < 4; i++) {
    const fw = s * fingerWidths[i];
    const fl = s * fingerLengths[i];
    const fx = innerSign * s * offsets[i];

    const fGroup = new THREE.Group();
    fGroup.position.set(fx, -s * 0.94, s * 0.26);

    // Proximal phalanx pointing forward-down
    const ph1 = new THREE.Mesh(new THREE.BoxGeometry(fw, fl * 0.58, s * 0.28), handMat);
    ph1.position.set(0, -fl * 0.24, 0.008 * scale);
    ph1.rotation.x = 0.28;
    ph1.castShadow = true;
    fGroup.add(ph1);

    // Distal phalanx curled tightly inward into palm
    const ph2 = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.96, fl * 0.52, s * 0.27), handMat);
    ph2.position.set(0, -fl * 0.44, -s * 0.16);
    ph2.rotation.x = 1.48;
    fGroup.add(ph2);

    hand.add(fGroup);

    // Crisp dark vertical shadow crease between each adjacent finger so fingers pop sharply!
    if (i < 3) {
      const gapX = innerSign * s * ((offsets[i] + offsets[i + 1]) * 0.5);
      const gap = new THREE.Mesh(new THREE.BoxGeometry(s * 0.042, fl * 0.56, s * 0.06), creaseMat);
      gap.position.set(gapX, -s * 1.09, s * 0.39);
      gap.rotation.x = 0.28;
      hand.add(gap);
    }
  }

  // 3. Distinct angled thumb wrapping across the lower front/side of the clenched fist!
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(innerSign * s * 0.58, -s * 0.48, s * 0.18);
  thumbGroup.rotation.set(0.32, innerSign * -0.42, innerSign * 0.38);

  const thumbBase = new THREE.Mesh(new THREE.BoxGeometry(s * 0.30, s * 0.54, s * 0.32), handMat);
  thumbBase.position.set(0, -s * 0.18, s * 0.10);
  thumbBase.castShadow = true;
  thumbGroup.add(thumbBase);

  const thumbTip = new THREE.Mesh(new THREE.BoxGeometry(s * 0.28, s * 0.42, s * 0.29), handMat);
  thumbTip.position.set(innerSign * -s * 0.14, -s * 0.42, s * 0.22);
  thumbTip.rotation.z = innerSign * -0.82;
  thumbGroup.add(thumbTip);

  hand.add(thumbGroup);

  return hand;
}

/**
 * Generates the chunky boxy retro martial-arts boot foot wedge sitting flush at y = -0.50.
 */
export function createBootFootGeometry(bootYBottom = -0.50): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const slices = [
    { y: bootYBottom + 0.125, rx: 0.088, rzBack: 0.084, rzFront: 0.105 },
    { y: bootYBottom + 0.064, rx: 0.102, rzBack: 0.094, rzFront: 0.215 },
    { y: bootYBottom + 0.020, rx: 0.112, rzBack: 0.098, rzFront: 0.242 },
    { y: bootYBottom, rx: 0.112, rzBack: 0.098, rzFront: 0.242 },
  ];
  const segs = 8;
  const stride = segs + 1;

  for (let i = 0; i < slices.length; i++) {
    const s = slices[i];
    const v = 1 - i / (slices.length - 1);
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const phi = (u - 0.5) * Math.PI * 2;
      const sx = Math.sin(phi);
      const cz = Math.cos(phi);
      const rz = cz >= 0 ? s.rzFront : s.rzBack;
      // Slightly square the sole & toe box like the reference boots
      const bx = Math.sign(sx) * Math.pow(Math.abs(sx), 0.78) * s.rx;
      const bz = Math.sign(cz) * Math.pow(Math.abs(cz), 0.82) * rz;
      positions.push(bx, s.y, bz);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < slices.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Cap top & flat bottom sole
  const topC = positions.length / 3;
  positions.push(0, slices[0].y, 0.02);
  uvs.push(0.5, 1);
  for (let j = 0; j < segs; j++) indices.push(topC, j, j + 1);

  const botStart = (slices.length - 1) * stride;
  const botC = positions.length / 3;
  positions.push(0, bootYBottom, 0.06);
  uvs.push(0.5, 0);
  for (let j = 0; j < segs; j++) indices.push(botC, botStart + j + 1, botStart + j);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates the iconic flared sleeveless Gi shoulder cap flap extending over the deltoid.
 */
function createGiShoulderFlap(side: -1 | 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Cross-section from neck side down to outer pointed flap
  shape.moveTo(0, 0.08);
  shape.lineTo(0.20, 0.01);
  shape.lineTo(0.24, -0.10);
  shape.lineTo(0.14, -0.12);
  shape.lineTo(0.0, -0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.125);
  if (side < 0) {
    geo.scale(-1, 1, 1);
    // Flip normals/winding after negative scale
    const idx = geo.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const tmp = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, tmp);
      }
      idx.needsUpdate = true;
    } else {
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, x1, y1, z1);
        if (uv) {
          const u1 = uv.getX(i + 1), v1 = uv.getY(i + 1);
          uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2));
          uv.setXY(i + 2, u1, v1);
        }
      }
      pos.needsUpdate = true;
      if (uv) uv.needsUpdate = true;
    }
    geo.computeVertexNormals();
  }
  return geo;
}

/**
 * Generates the sculpted PS2 anime head with sharp angular chin, cheekbones, & clean front-UV unwrap.
 */
export function createAnimeHeadGeometry(isFat = false): THREE.BufferGeometry {
  // Slightly wider boxy-cute retro low-poly head matching the reference model proportions!
  const sx = isFat ? 1.32 : 1.12;
  const sz = isFat ? 1.24 : 1.04;
  const rings: LoftRing[] = [
    { y: 0.178, rx: 0.092 * sx, rz: 0.102 * sz, oz: -0.008 },
    { y: 0.132, rx: 0.138 * sx, rz: 0.144 * sz, oz: -0.005 },
    { y: 0.068, rx: 0.148 * sx, rz: 0.150 * sz, oz: 0.008 },
    {
      y: -0.008,
      rx: 0.146 * sx,
      rz: 0.146 * sz,
      oz: 0.016,
      mod: (phi, rx, rz) => {
        const s = Math.sin(phi);
        const c = Math.cos(phi);
        // Clean flat retro face plane in front so pixel-art eyes sit straight & crisp!
        const flatZ = c > 0.2 ? Math.pow(c, 0.52) * rz * 0.94 : c * rz;
        return [s * rx, flatZ];
      },
    },
    {
      y: -0.082,
      rx: 0.118 * sx,
      rz: 0.126 * sz,
      oz: 0.020,
      mod: (phi, rx, rz) => {
        const s = Math.sin(phi);
        const c = Math.cos(phi);
        return [s * rx * 0.94, c > 0 ? Math.pow(c, 0.65) * rz : c * rz * 0.85];
      },
    },
    { y: -0.128, rx: 0.066 * sx, rz: 0.082 * sz, oz: 0.028 },
    { y: -0.146, rx: 0.032 * sx, rz: 0.036 * sz, oz: 0.032 },
  ];
  return createLoftedGeometry(rings, 10, true, true, true);
}

/**
 * Generates a small sculpted angular nose pyramid for authentic anime side profile!
 */
export function createAnimeNoseGeometry(): THREE.BufferGeometry {
  const verts = new Float32Array([
    // Tip
    0, -0.032, 0.040,
    // Top bridge
    0, 0.024, 0.004,
    // Right cheek base
    -0.018, -0.026, 0.0,
    // Left cheek base
    0.018, -0.026, 0.0,
    // Under base
    0, -0.040, 0.002,
  ]);
  const indices = [
    1, 2, 0, // right side
    1, 0, 3, // left side
    0, 2, 4, // under right
    0, 4, 3, // under left
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the exact sculpted Goku / Tenkaichi character style config for every fighter.
 */
export interface OutfitConfig {
  style: string;
  skinColor: number;
  clothColor: number;
  secColor: number;
  beltColor: number;
  wristColor: number;
  bootColor: number;
  bootStripeColor: number | null;
  bootTrimColor: number | null;
  bootRopeColor: number | null;
  gloveColor: number | null; // null = bare skin fists
  sleeveColor: number | null; // short undershirt sleeve peeking under gi flap
  outfitType: 'GI' | 'ARMOR' | 'BIO' | 'CASUAL' | 'ROBE' | 'FUSION';
  isBareChest?: boolean;
  isLongSleeve?: boolean;
  isWideBody?: boolean;
  isFatBody?: boolean;
  isFemale?: boolean;
  eyeStyle?: FaceTextureOptions['eyeStyle'];
  defaultIrisHex?: number;
  cheekMark?: boolean;
}

export function getOutfitConfig(style: string): OutfitConfig {
  const cfg: OutfitConfig = {
    style,
    skinColor: 0xefc0a0,
    clothColor: 0xe86410,
    secColor: 0x1b3668,
    beltColor: 0x1b3668,
    wristColor: 0x1b3668,
    bootColor: 0x1a305c,
    bootStripeColor: 0xc22b4d,
    bootTrimColor: 0xc22b4d,
    bootRopeColor: 0xcab99a,
    gloveColor: null,
    sleeveColor: 0x1b3668,
    outfitType: 'GI',
    defaultIrisHex: 0x141418,
  };

  switch (style) {
    case 'GOKU':
    case 'GOTEN':
    case 'KRILLIN':
      cfg.skinColor = 0xf7d5ba;   // Clean warm cream-peach skin matching reference
      cfg.clothColor = 0xffa024;  // Bright golden-orange gi matching reference
      cfg.secColor = 0x1b52c2;    // Cobalt royal-blue undershirt
      cfg.beltColor = 0x1b52c2;   // Cobalt blue sash belt
      cfg.wristColor = 0x1b52c2;  // Cobalt blue wristbands
      cfg.bootColor = 0x194db8;   // Cobalt blue boots
      cfg.bootStripeColor = 0xf7d620; // Bright gold-yellow vertical stripe!
      cfg.bootTrimColor = 0xf7d620;   // Bright gold-yellow collar & sole trim!
      cfg.bootRopeColor = null;
      cfg.sleeveColor = 0x1b52c2;
      cfg.outfitType = 'GI';
      break;
    case 'VEGITO':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0x1848aa; // Blue Gi
      cfg.secColor = 0xec6610;   // Orange Undershirt
      cfg.beltColor = 0x1848aa;
      cfg.wristColor = 0xffffff;
      cfg.gloveColor = 0xffffff;
      cfg.bootColor = 0xeeeeee;
      cfg.bootStripeColor = 0xdaa520;
      cfg.bootTrimColor = 0xdaa520;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = 0xec6610;
      cfg.outfitType = 'GI';
      break;
    case 'GOHAN':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0x4b1d7a;
      cfg.secColor = 0xe23020;
      cfg.beltColor = 0xe23020;
      cfg.wristColor = 0xe23020;
      cfg.bootColor = 0x4b2f24;
      cfg.bootStripeColor = 0xd9a05b;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'GI';
      break;
    case 'PICCOLO':
      cfg.skinColor = 0x6cb828;
      cfg.clothColor = 0x482278;
      cfg.secColor = 0xc42026;
      cfg.beltColor = 0xc42026;
      cfg.wristColor = 0x482278;
      cfg.bootColor = 0x704224;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x8d5b34;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'GI';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'VEGETA':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0x1c3890;
      cfg.secColor = 0xf2f2f4;
      cfg.beltColor = 0x1c3890;
      cfg.wristColor = 0xf2f2f4;
      cfg.gloveColor = 0xf2f2f4;
      cfg.bootColor = 0xf2f2f4;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0xdaa520;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isLongSleeve = true;
      cfg.outfitType = 'ARMOR';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'BARDOCK':
      cfg.skinColor = 0xe6b494;
      cfg.clothColor = 0x1e6b32;
      cfg.secColor = 0x1b1e24;
      cfg.beltColor = 0x1b1e24;
      cfg.wristColor = 0xc42026;
      cfg.bootColor = 0x1e6b32;
      cfg.bootStripeColor = 0x1b1e24;
      cfg.bootTrimColor = 0xc42026;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.cheekMark = true;
      cfg.outfitType = 'ARMOR';
      break;
    case 'RADITZ':
    case 'NAPPA':
      cfg.skinColor = 0xe8b999;
      cfg.clothColor = 0x26282e;
      cfg.secColor = 0x6b4423;
      cfg.beltColor = 0x6b4423;
      cfg.wristColor = 0x6b4423;
      cfg.bootColor = 0x22242a;
      cfg.bootStripeColor = 0x8a5a32;
      cfg.bootTrimColor = 0x8a5a32;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isWideBody = style === 'NAPPA';
      cfg.outfitType = 'ARMOR';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'CABBA':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0x386ba8;
      cfg.secColor = 0xd8a820;
      cfg.beltColor = 0x22252e;
      cfg.wristColor = 0x22252e;
      cfg.bootColor = 0x22252e;
      cfg.bootStripeColor = 0xd8a820;
      cfg.bootTrimColor = 0xd8a820;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'ARMOR';
      break;
    case 'ANDROID_16':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0x22682e;
      cfg.secColor = 0x181a1f;
      cfg.beltColor = 0x181a1f;
      cfg.wristColor = 0x22682e;
      cfg.bootColor = 0x22682e;
      cfg.bootStripeColor = 0x181a1f;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isWideBody = true;
      cfg.outfitType = 'ARMOR';
      cfg.defaultIrisHex = 0x3596d4;
      break;
    case 'TRUNKS':
      cfg.skinColor = 0xf0c8ae;
      cfg.clothColor = 0x1c1f28;
      cfg.secColor = 0x4b5568;
      cfg.beltColor = 0x6b4423;
      cfg.wristColor = 0x2b303c;
      cfg.bootColor = 0xd8a428;
      cfg.bootStripeColor = 0x2b303c;
      cfg.bootTrimColor = 0x6b4423;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'CASUAL';
      cfg.defaultIrisHex = 0x3b82f6;
      break;
    case 'BROLY':
      cfg.skinColor = 0xe9bc9c;
      cfg.clothColor = 0x261e34; // Dark purple-black Saiyan fitted pants
      cfg.secColor = 0x3ea624;   // Vibrant lime-green Ba fur pelt!
      cfg.beltColor = 0xb82228;  // Iconic red sash accent
      cfg.wristColor = 0x1e1d26;
      cfg.bootColor = 0x24222c;
      cfg.bootStripeColor = 0xd8a828;
      cfg.bootTrimColor = 0xd8a828;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.isWideBody = true;
      cfg.outfitType = 'ARMOR';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'FRIEZA':
      cfg.skinColor = 0xf2f0f6;
      cfg.clothColor = 0xf2f0f6;
      cfg.secColor = 0x7b1fa2;
      cfg.beltColor = 0x7b1fa2;
      cfg.wristColor = 0x7b1fa2;
      cfg.bootColor = 0xf2f0f6;
      cfg.bootStripeColor = 0x7b1fa2;
      cfg.bootTrimColor = 0x7b1fa2;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'BIO';
      cfg.eyeStyle = 'FRIEZA';
      cfg.defaultIrisHex = 0xc81838;
      break;
    case 'CELL':
      cfg.skinColor = 0x78c662;
      cfg.clothColor = 0x2a7624;
      cfg.secColor = 0x16181a;
      cfg.beltColor = 0x16181a;
      cfg.wristColor = 0x16181a;
      cfg.bootColor = 0x205820;
      cfg.bootStripeColor = 0x16181a;
      cfg.bootTrimColor = 0x16181a;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'BIO';
      cfg.eyeStyle = 'CELL';
      cfg.defaultIrisHex = 0xdc387a;
      break;
    case 'BUU':
    case 'FAT_BUU':
    case 'EVIL_BUU':
      cfg.skinColor = style === 'EVIL_BUU' ? 0x8d8298 : 0xf48fb1;
      cfg.clothColor = style === 'EVIL_BUU' ? 0x282430 : 0xf4f4f6;
      cfg.secColor = style === 'EVIL_BUU' ? 0x282430 : 0x1c1c22;
      cfg.beltColor = style === 'EVIL_BUU' ? 0x201c26 : 0x1c1c22;
      cfg.wristColor = style === 'EVIL_BUU' ? 0x282430 : 0x1c1c22;
      cfg.gloveColor = style === 'FAT_BUU' ? 0xf5d020 : style === 'EVIL_BUU' ? 0x282430 : null;
      cfg.bootColor = style === 'FAT_BUU' ? 0xf5d020 : 0x201c26;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x1c1c22;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = style === 'BUU';
      cfg.isFatBody = style === 'FAT_BUU';
      cfg.eyeStyle = style === 'FAT_BUU' ? 'SLIT' : 'SMIRK_EVIL';
      cfg.outfitType = 'GI';
      break;
    case 'JIREN':
    case 'TOPPO':
    case 'DYSPO':
      cfg.skinColor = style === 'DYSPO' ? 0xc89ec4 : style === 'TOPPO' ? 0xd8b498 : 0xdad6e8;
      cfg.clothColor = 0xd32f2f;
      cfg.secColor = 0x18181c;
      cfg.beltColor = 0x18181c;
      cfg.wristColor = 0xf2f2f4;
      cfg.gloveColor = 0xf2f2f4;
      cfg.bootColor = 0xf2f2f4;
      cfg.bootStripeColor = 0xd32f2f;
      cfg.bootTrimColor = 0x18181c;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isLongSleeve = true;
      cfg.isWideBody = style === 'JIREN' || style === 'TOPPO';
      cfg.outfitType = 'BIO';
      cfg.eyeStyle = style === 'JIREN' ? 'JIREN' : 'DEFAULT';
      break;
    case 'BEERUS':
      cfg.skinColor = 0x906cc8;   // Iconic Sphinx-cat lavender-purple
      cfg.clothColor = 0x1c6e98;  // Iconic baggy Egyptian teal-blue hakama pants!
      cfg.secColor = 0x2492b8;    // Teal collar accent
      cfg.beltColor = 0xe2b228;   // Ornate Egyptian gold belt
      cfg.wristColor = 0xe2b228;  // Gold bicep/wrist rings
      cfg.bootColor = 0x1b2638;   // Dark slate sandals/boots
      cfg.bootStripeColor = 0xe2b228;
      cfg.bootTrimColor = 0xe2b228;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'GI';      // Baggy billowing hakama pants!
      cfg.eyeStyle = 'BEERUS';
      cfg.defaultIrisHex = 0xf2cc1e;
      break;
    case 'WHIS':
      cfg.skinColor = 0xb4dae6;
      cfg.clothColor = 0x6e1a28;
      cfg.secColor = 0x262632;
      cfg.beltColor = 0x2299b0;
      cfg.wristColor = 0x262632;
      cfg.bootColor = 0x1a1a22;
      cfg.bootStripeColor = 0x2299b0;
      cfg.bootTrimColor = 0xd4a428;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'ROBE';
      cfg.defaultIrisHex = 0x6a3c9a;
      break;
    case 'GOTENKS':
    case 'GOGETA':
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0xf4f4f6; // White fusion pants
      cfg.secColor = 0x1b1d24;   // Black vest
      cfg.beltColor = 0x2b7cb3;
      cfg.wristColor = 0x1b1d24;
      cfg.bootColor = 0x1b1d24;
      cfg.bootStripeColor = 0x2b7cb3;
      cfg.bootTrimColor = 0x2b7cb3;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'FUSION';
      break;
    case 'SSJ4_GOGETA':
      cfg.skinColor = 0xf2c6a6;
      cfg.clothColor = 0xf6f6fa; // Baggy white Metamoran pants
      cfg.secColor = 0x1a1c24;   // Black vest
      cfg.beltColor = 0x38a8e8;  // Iconic light cyan-blue waist sash!
      cfg.wristColor = 0x1a1c24;
      cfg.bootColor = 0x1a1c24;
      cfg.bootStripeColor = 0x38a8e8;
      cfg.bootTrimColor = 0xf2f2f6;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'FUSION';
      cfg.eyeStyle = 'SSJ4';
      cfg.defaultIrisHex = 0xf0a818;
      break;
    case 'GT_VEGETA':
      cfg.skinColor = 0xf0c8a8;
      cfg.clothColor = 0x5c2c24; // Tight maroon-brown sleeveless shirt under leather vest
      cfg.secColor = 0x283e5e;   // Dark navy-blue denim pants
      cfg.beltColor = 0x1c1e24;
      cfg.wristColor = 0x383c48; // Dark slate fingerless gloves/bracers
      cfg.bootColor = 0x262834;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x4b5563;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'CASUAL';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'GOKU_BLACK':
      cfg.skinColor = 0xebd0bd;
      cfg.clothColor = 0x2e3138;
      cfg.secColor = 0x1b1d22;
      cfg.beltColor = 0xa82028;
      cfg.wristColor = 0x1b1d22;
      cfg.bootColor = 0xf0f0f2;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x2e3138;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = 0x1b1d22;
      cfg.isLongSleeve = true;
      cfg.outfitType = 'GI';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'ZAMASU':
    case 'FUSED_ZAMASU':
      cfg.skinColor = 0x86c888;
      cfg.clothColor = 0x2c303a;
      cfg.secColor = 0x6a288a;
      cfg.beltColor = 0xd8a828;
      cfg.wristColor = 0x2c303a;
      cfg.bootColor = 0xeeeef2;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x2c303a;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'ROBE';
      cfg.eyeStyle = 'SMIRK_EVIL';
      break;
    case 'HIT':
      cfg.skinColor = 0xa89bc4;
      cfg.clothColor = 0x3b2a6e;
      cfg.secColor = 0x22202c;
      cfg.beltColor = 0x5c2b80;
      cfg.wristColor = 0x22202c;
      cfg.bootColor = 0x22202c;
      cfg.bootStripeColor = 0x7c4aa0;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'ROBE';
      cfg.defaultIrisHex = 0xc22040;
      break;
    case 'ANDROID_17':
      cfg.skinColor = 0xf0c8ae;
      cfg.clothColor = 0x1d2026;
      cfg.secColor = 0xd94b1e;
      cfg.beltColor = 0x6b4423;
      cfg.wristColor = 0x1d2026;
      cfg.bootColor = 0x22242a;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isLongSleeve = true;
      cfg.outfitType = 'CASUAL';
      cfg.defaultIrisHex = 0x2575d0;
      break;
    case 'ANDROID_18':
      cfg.skinColor = 0xf2d0ba;
      cfg.clothColor = 0x2c569c;
      cfg.secColor = 0x1c1e24;
      cfg.beltColor = 0x6b4423;
      cfg.wristColor = 0x1c1e24;
      cfg.bootColor = 0x4b3220;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isFemale = true;
      cfg.eyeStyle = 'FEMALE';
      cfg.defaultIrisHex = 0x2575d0;
      cfg.outfitType = 'CASUAL';
      break;
    case 'CAULIFLA':
    case 'KALE':
    case 'KEFLA':
      cfg.skinColor = 0xf0c4aa;
      cfg.clothColor = style === 'KALE' ? 0x8e1e24 : style === 'KEFLA' ? 0xd92868 : 0xe23874;
      cfg.secColor = style === 'CAULIFLA' ? 0x2b2d38 : 0xd8a820;
      cfg.beltColor = style === 'CAULIFLA' ? 0x2b2d38 : 0x8e1e24;
      cfg.wristColor = 0x22242e;
      cfg.bootColor = 0x22242e;
      cfg.bootStripeColor = 0xd8a820;
      cfg.bootTrimColor = 0xd8a820;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isFemale = true;
      cfg.eyeStyle = 'FEMALE';
      cfg.outfitType = 'GI';
      break;
    case 'KID_TRUNKS':
      cfg.skinColor = 0xf0c8ae;
      cfg.clothColor = 0x1f6434;
      cfg.secColor = 0xe86410;
      cfg.beltColor = 0xe86410;
      cfg.wristColor = 0xe86410;
      cfg.bootColor = 0xd8a428;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = 0x6b4423;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.outfitType = 'GI';
      cfg.defaultIrisHex = 0x3b82f6;
      break;
    case 'GRANOLAH':
      cfg.skinColor = 0xf0c8ae;
      cfg.clothColor = 0x2b7d54;
      cfg.secColor = 0x2e323c;
      cfg.beltColor = 0x6b4423;
      cfg.wristColor = 0x2e323c;
      cfg.bootColor = 0x2e323c;
      cfg.bootStripeColor = 0x2b7d54;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isLongSleeve = true;
      cfg.outfitType = 'CASUAL';
      cfg.defaultIrisHex = 0xc82028;
      break;
    case 'MORO':
      // Canon Moro: steel-blue humanoid goat skin, dark navy-black tattered sorcerer robe, white shoulder fur trim, golden eyes
      cfg.skinColor = 0x3c68a8;
      cfg.clothColor = 0x1e2436;
      cfg.secColor = 0xe8eef6;
      cfg.beltColor = 0xe8eef6;
      cfg.wristColor = 0x1e2436;
      cfg.bootColor = 0x1a1d28;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isWideBody = true;
      cfg.outfitType = 'ROBE';
      cfg.defaultIrisHex = 0xfacc15;
      break;
    case 'DR_GERO':
      cfg.skinColor = 0xebd0bd;
      cfg.clothColor = 0xd96820;
      cfg.secColor = 0x1c1e24;
      cfg.beltColor = 0x1c1e24;
      cfg.wristColor = 0x1c1e24;
      cfg.bootColor = 0x1c1e24;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isLongSleeve = true;
      cfg.outfitType = 'CASUAL';
      break;
    // === CLASSIC DRAGON BALL (11) ===
    case 'ROSHI':
      cfg.skinColor = 0xf0ccb0; cfg.clothColor = 0xe89c30; cfg.secColor = 0x7c3898; cfg.beltColor = 0x222026;
      cfg.wristColor = 0x222026; cfg.bootColor = 0x26242c; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'CASUAL'; break;
    case 'TAO':
      cfg.skinColor = 0xf2ccb0; cfg.clothColor = 0xd85888; cfg.secColor = 0x202028; cfg.beltColor = 0x202028;
      cfg.wristColor = 0x202028; cfg.bootColor = 0x202028; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.outfitType = 'GI'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'KING_PICCOLO':
      cfg.skinColor = 0x3b8e42; cfg.clothColor = 0x2c1b42; cfg.secColor = 0xf2f0e6; cfg.beltColor = 0x8a1e2e;
      cfg.wristColor = 0x3b8e42; cfg.bootColor = 0x483226; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ROBE'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'CHI_CHI':
      cfg.skinColor = 0xf8d8c2; cfg.clothColor = 0x2248a8; cfg.secColor = 0xdc2638; cfg.beltColor = 0xdc2638;
      cfg.wristColor = 0xdc2638; cfg.bootColor = 0x1e2028; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf4f4f6;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'ROBE'; break;
    case 'OX_KING':
      cfg.skinColor = 0xf0ccb0; cfg.clothColor = 0x8a5a32; cfg.secColor = 0xf4f0e6; cfg.beltColor = 0x482c18;
      cfg.wristColor = 0x482c18; cfg.bootColor = 0x422814; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.isFatBody = true; cfg.outfitType = 'CASUAL'; break;
    case 'ANDROID_8':
      cfg.skinColor = 0x8ca09c; cfg.clothColor = 0x283244; cfg.secColor = 0xe86420; cfg.beltColor = 0x1e2028;
      cfg.wristColor = 0x283244; cfg.bootColor = 0x1a1a1f; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.isWideBody = true; cfg.outfitType = 'CASUAL'; break;
    case 'YAMCHA':
      cfg.skinColor = 0xf2ccb0; cfg.clothColor = 0xe87818; cfg.secColor = 0x1b42a8; cfg.beltColor = 0x1b42a8;
      cfg.wristColor = 0x1b42a8; cfg.bootColor = 0x1b42a8; cfg.bootStripeColor = 0xf0c438; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = 0x1b42a8; cfg.cheekMark = true; cfg.outfitType = 'GI'; break;
    case 'TIEN':
      cfg.skinColor = 0xf4d0b6; cfg.clothColor = 0x28844c; cfg.secColor = 0xdc2626; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0xdc2626; cfg.bootColor = 0x1e2028; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf4f4f6;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'GI'; break;
    case 'CHIAOTZU':
      cfg.skinColor = 0xf4f4f8; cfg.clothColor = 0x22684c; cfg.secColor = 0xd8ecf4; cfg.beltColor = 0xe63838;
      cfg.wristColor = 0xd8ecf4; cfg.bootColor = 0x222026; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ROBE'; break;
    case 'YAJIROBE':
      cfg.skinColor = 0xf0c8a8; cfg.clothColor = 0xa05a28; cfg.secColor = 0x1e1c20; cfg.beltColor = 0x1e1c20;
      cfg.wristColor = 0x1e1c20; cfg.bootColor = 0x5c3820; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.outfitType = 'ROBE'; break;
    case 'BULMA':
      cfg.skinColor = 0xf8d8c8; cfg.clothColor = 0xe63858; cfg.secColor = 0xf2c828; cfg.beltColor = 0x2068c8;
      cfg.wristColor = 0xe63858; cfg.bootColor = 0xf2c828; cfg.bootStripeColor = 0xe63858; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.defaultIrisHex = 0x2090b8; cfg.outfitType = 'CASUAL'; break;
    // === DBZ ADDITIONS ===
    case 'VIDEL':
      cfg.skinColor = 0xf8d8c8; cfg.clothColor = 0xf2f2f6; cfg.secColor = 0x6b2888; cfg.beltColor = 0x202028;
      cfg.wristColor = 0x202028; cfg.bootColor = 0x202028; cfg.bootStripeColor = 0xf2c828; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'CASUAL'; break;
    case 'MR_SATAN':
      cfg.skinColor = 0xe8bc9c; cfg.clothColor = 0x7c3430; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0xf0c438;
      cfg.wristColor = 0x422020; cfg.bootColor = 0x241e20; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf0c438;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'GI'; break;
    case 'UUB':
      cfg.skinColor = 0x9c6c4e; cfg.clothColor = 0xf29030; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0x2248a8;
      cfg.wristColor = 0x2248a8; cfg.bootColor = 0x222028; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'GI'; break;
    case 'PAN':
      cfg.skinColor = 0xf8d8c4; cfg.clothColor = 0xdc2638; cfg.secColor = 0x3b60a8; cfg.beltColor = 0x202028;
      cfg.wristColor = 0x202028; cfg.bootColor = 0x5c3820; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'CASUAL'; break;
    case 'GREAT_APE':
      cfg.skinColor = 0x886248; cfg.clothColor = 0x4c301e; cfg.secColor = 0x3a2414; cfg.beltColor = 0x3a2414;
      cfg.wristColor = 0x4c301e; cfg.bootColor = 0x4c301e; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.isLongSleeve = true; cfg.outfitType = 'BIO'; cfg.defaultIrisHex = 0xff2020; break;
    case 'KING_VEGETA':
      cfg.skinColor = 0xf0c8a8; cfg.clothColor = 0x203468; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0xe6b628;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xe6b628;
      cfg.bootRopeColor = null; cfg.gloveColor = 0xf2f2f6; cfg.sleeveColor = null; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'KING_KAI':
      cfg.skinColor = 0x5ea8c8; cfg.clothColor = 0x262632; cfg.secColor = 0xdc2626; cfg.beltColor = 0xe6b628;
      cfg.wristColor = 0xe6b628; cfg.bootColor = 0x202028; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.isLongSleeve = true; cfg.outfitType = 'ROBE'; break;
    case 'GULDO':
      cfg.skinColor = 0x628c40; cfg.clothColor = 0xf2f2f6; cfg.secColor = 0x1e2028; cfg.beltColor = 0x1e2028;
      cfg.wristColor = 0x1e2028; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.outfitType = 'ARMOR'; break;
    case 'KING_COLD':
      cfg.skinColor = 0xead4ec; cfg.clothColor = 0x5a2b7a; cfg.secColor = 0x991b2c; cfg.beltColor = 0xf2f2f6;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'FRIEZA'; cfg.defaultIrisHex = 0xdc2626; break;
    case 'ANDROID_19':
      cfg.skinColor = 0xf4f4f6; cfg.clothColor = 0x1e2028; cfg.secColor = 0xe8a820; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0xdc2626; cfg.bootColor = 0xf4f4f6; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xe8a820;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.isLongSleeve = true; cfg.outfitType = 'CASUAL'; break;
    case 'CELL_JR':
      cfg.skinColor = 0x2098dc; cfg.clothColor = 0x1c7ec0; cfg.secColor = 0x161c28; cfg.beltColor = 0x161c28;
      cfg.wristColor = 0x161c28; cfg.bootColor = 0xd9b828; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x161c28;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isBareChest = true; cfg.outfitType = 'BIO'; cfg.eyeStyle = 'CELL'; cfg.defaultIrisHex = 0xe64878; break;
    // === SUPER ADDITIONS ===
    case 'CHAMPA':
      cfg.skinColor = 0x9b50b8; cfg.clothColor = 0x991b2c; cfg.secColor = 0xf0c438; cfg.beltColor = 0xf0c438;
      cfg.wristColor = 0xf0c438; cfg.bootColor = 0x202028; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf0c438;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.eyeStyle = 'BEERUS'; cfg.outfitType = 'ROBE'; break;
    case 'VADOS':
      cfg.skinColor = 0xa8dce8; cfg.clothColor = 0x22684c; cfg.secColor = 0x991b2c; cfg.beltColor = 0x38bdf8;
      cfg.wristColor = 0xf0c438; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.isLongSleeve = true; cfg.outfitType = 'ROBE'; break;
    case 'GRAND_PRIEST':
      cfg.skinColor = 0x98d8ec; cfg.clothColor = 0x1e88c4; cfg.secColor = 0xe86820; cfg.beltColor = 0x1e4e8c;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0x1e4e8c; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.outfitType = 'ROBE'; break;
    case 'FROST':
      cfg.skinColor = 0xd8ecfa; cfg.clothColor = 0x223860; cfg.secColor = 0x4878b4; cfg.beltColor = 0x1e2028;
      cfg.wristColor = 0x223860; cfg.bootColor = 0xedf2f8; cfg.bootStripeColor = 0x285496; cfg.bootTrimColor = 0x285496;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'BIO'; cfg.eyeStyle = 'FRIEZA'; cfg.defaultIrisHex = 0x1e3a8a; break;
    case 'BOTAMO':
      cfg.skinColor = 0xf0c028; cfg.clothColor = 0xdc2626; cfg.secColor = 0xdc2626; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0xdc2626; cfg.bootColor = 0xdc2626; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFatBody = true; cfg.isWideBody = true; cfg.outfitType = 'BIO'; break;
    case 'MAGETTA':
      cfg.skinColor = 0x888d96; cfg.clothColor = 0x6b7280; cfg.secColor = 0xd99b26; cfg.beltColor = 0x374151;
      cfg.wristColor = 0xd99b26; cfg.bootColor = 0x4b5563; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xd99b26;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.isFatBody = true; cfg.outfitType = 'ARMOR'; break;
    case 'SAONEL':
      cfg.skinColor = 0x28786e; cfg.clothColor = 0x203858; cfg.secColor = 0xd97706; cfg.beltColor = 0xd97706;
      cfg.wristColor = 0x28786e; cfg.bootColor = 0x202028; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'GI'; break;
    case 'PILINA':
      cfg.skinColor = 0x3e9658; cfg.clothColor = 0xf2f2f6; cfg.secColor = 0x5c2d91; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0x3e9658; cfg.bootColor = 0x483226; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'GI'; break;
    case 'RIBRIANNE':
      cfg.skinColor = 0x72c8c8; cfg.clothColor = 0xe11d74; cfg.secColor = 0x65a30d; cfg.beltColor = 0xfacc15;
      cfg.wristColor = 0xfacc15; cfg.bootColor = 0xe11d74; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xfacc15;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.isFatBody = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'ROBE'; break;
    case 'KAKUNSA':
      cfg.skinColor = 0x389c94; cfg.clothColor = 0x1e6b54; cfg.secColor = 0xdc4a26; cfg.beltColor = 0xfacc15;
      cfg.wristColor = 0xdc4a26; cfg.bootColor = 0x1d4ed8; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'CASUAL'; break;
    case 'ROASIE':
      cfg.skinColor = 0xf8d8c2; cfg.clothColor = 0xfacc15; cfg.secColor = 0x991b2c; cfg.beltColor = 0x6d28d9;
      cfg.wristColor = 0x6d28d9; cfg.bootColor = 0x991b2c; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'ROBE'; break;
    case 'BERGAMO':
      cfg.skinColor = 0x4b74b4; cfg.clothColor = 0x2c3448; cfg.secColor = 0xb92238; cfg.beltColor = 0x5c3820;
      cfg.wristColor = 0x2c3448; cfg.bootColor = 0x3a2418; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'CASUAL'; break;
    case 'LAVENDER':
      cfg.skinColor = 0xd4a430; cfg.clothColor = 0x226840; cfg.secColor = 0x5c3820; cfg.beltColor = 0x5c3820;
      cfg.wristColor = 0x226840; cfg.bootColor = 0x3a2418; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'CASUAL'; break;
    case 'BASIL':
      cfg.skinColor = 0xc83a2e; cfg.clothColor = 0x6b2024; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0x202028;
      cfg.wristColor = 0x6b2024; cfg.bootColor = 0x281e1e; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'CASUAL'; break;
    case 'GAS':
      // Canon Heeter Force Gas: turquoise-teal skin, crimson-red jacket/tunic over white bodysuit, blue boots w/ gold trim!
      cfg.skinColor = 0x5ca8a8; cfg.clothColor = 0xb8242c; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0x1e2028;
      cfg.wristColor = 0xf0c438; cfg.bootColor = 0x264878; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf0c438;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.outfitType = 'ROBE'; cfg.defaultIrisHex = 0xef4444; break;
    case 'MERUS':
      cfg.skinColor = 0xa8d4e8; cfg.clothColor = 0x1e3a8a; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.outfitType = 'ARMOR'; break;
    // === GT ADDITIONS ===
    case 'GT_GOKU':
      cfg.skinColor = 0xf7d5ba; cfg.clothColor = 0x3888d4; cfg.secColor = 0xf0c438; cfg.beltColor = 0xf2f2f6;
      cfg.wristColor = 0xf04880; cfg.bootColor = 0x1e2028; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf2f2f6;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'GI'; break;
    case 'OMEGA_SHENRON':
      cfg.skinColor = 0xe8eaef; cfg.clothColor = 0x283244; cfg.secColor = 0x16141a; cfg.beltColor = 0x16141a;
      cfg.wristColor = 0x283244; cfg.bootColor = 0xe8eaef; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x16141a;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'BIO'; cfg.defaultIrisHex = 0xdc2626; break;
    case 'NUOVA_SHENRON':
      cfg.skinColor = 0xd99b26; cfg.clothColor = 0xb45309; cfg.secColor = 0xfde047; cfg.beltColor = 0x78350f;
      cfg.wristColor = 0x92400e; cfg.bootColor = 0xd99b26; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'BIO'; cfg.defaultIrisHex = 0x181416; break;
    case 'EIS_SHENRON':
      cfg.skinColor = 0x62b0d0; cfg.clothColor = 0x1e4e6e; cfg.secColor = 0xbae6fd; cfg.beltColor = 0x163850;
      cfg.wristColor = 0x1e4e6e; cfg.bootColor = 0x62b0d0; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'BIO'; cfg.defaultIrisHex = 0xdc2626; break;
    case 'BABY_VEGETA':
      cfg.skinColor = 0x8a8c96; cfg.clothColor = 0x1e2028; cfg.secColor = 0xf0c438; cfg.beltColor = 0xf0c438;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xdc2626;
      cfg.bootRopeColor = null; cfg.gloveColor = 0xf2f2f6; cfg.sleeveColor = null; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'SMIRK_EVIL'; cfg.defaultIrisHex = 0x38bdf8; break;
    case 'SUPER_17':
      cfg.skinColor = 0xf0c8b0; cfg.clothColor = 0x1e2028; cfg.secColor = 0xdc5820; cfg.beltColor = 0xf0c438;
      cfg.wristColor = 0x1e2028; cfg.bootColor = 0x203468; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isLongSleeve = true; cfg.outfitType = 'CASUAL'; break;
    case 'GENERAL_RILLDO':
      cfg.skinColor = 0x62b4d0; cfg.clothColor = 0xd99b26; cfg.secColor = 0x1e2028; cfg.beltColor = 0x1e2028;
      cfg.wristColor = 0xd99b26; cfg.bootColor = 0x62b4d0; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xd99b26;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; break;
    case 'LEDGIC':
      cfg.skinColor = 0x289080; cfg.clothColor = 0x991b2c; cfg.secColor = 0x1e2028; cfg.beltColor = 0xf0c438;
      cfg.wristColor = 0x1e2028; cfg.bootColor = 0x281e24; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'BIO'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    // === MOVIES & SPECIALS ===
    case 'COOLER':
    case 'METAL_COOLER':
      // Vivid high-contrast royal violet-purple + bright pearl-white bio-armor + sharp red eyes!
      cfg.skinColor = style === 'METAL_COOLER' ? 0xdce8f8 : 0xf6f6fc;
      cfg.clothColor = style === 'METAL_COOLER' ? 0xa8bcd4 : 0x8238c8;
      cfg.secColor = style === 'METAL_COOLER' ? 0x2e1e48 : 0x521c8a;
      cfg.beltColor = style === 'METAL_COOLER' ? 0x94a3b8 : 0x8238c8;
      cfg.wristColor = style === 'METAL_COOLER' ? 0x64748b : 0x8238c8;
      cfg.bootColor = style === 'METAL_COOLER' ? 0xb4c6dc : 0x8238c8;
      cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'BIO'; cfg.eyeStyle = 'FRIEZA'; cfg.defaultIrisHex = 0xef4444; break;
    case 'JANEMBA':
      cfg.skinColor = 0xc83e54; cfg.clothColor = 0x80389c; cfg.secColor = 0x3b184c; cfg.beltColor = 0x80389c;
      cfg.wristColor = 0x80389c; cfg.bootColor = 0xc83e54; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'BIO'; cfg.eyeStyle = 'SMIRK_EVIL'; cfg.defaultIrisHex = 0xfacc15; break;
    case 'TURLES':
      cfg.skinColor = 0xe8bc9e; cfg.clothColor = 0x2b3044; cfg.secColor = 0x1e2028; cfg.beltColor = 0x2b3044;
      cfg.wristColor = 0x2b3044; cfg.bootColor = 0x2b3044; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf2f2f6;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'LORD_SLUG':
      cfg.skinColor = 0x3d8030; cfg.clothColor = 0xc89a24; cfg.secColor = 0x991b2c; cfg.beltColor = 0x991b2c;
      cfg.wristColor = 0x3d8030; cfg.bootColor = 0x483226; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'GARLIC_JR':
      cfg.skinColor = 0x4ca496; cfg.clothColor = 0x202028; cfg.secColor = 0x991b2c; cfg.beltColor = 0x991b2c;
      cfg.wristColor = 0x4ca496; cfg.bootColor = 0x202028; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ROBE'; cfg.eyeStyle = 'SMIRK_EVIL'; cfg.defaultIrisHex = 0xdc2626; break;
    case 'TAPION':
      cfg.skinColor = 0xf0c8a8; cfg.clothColor = 0xb86828; cfg.secColor = 0x22689c; cfg.beltColor = 0x22689c;
      cfg.wristColor = 0x5c3820; cfg.bootColor = 0x5c3820; cfg.bootStripeColor = null; cfg.bootTrimColor = 0xf0c438;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ROBE'; break;
    case 'PIKKON':
      cfg.skinColor = 0x5da030; cfg.clothColor = 0xf2f2f6; cfg.secColor = 0x4b2c7a; cfg.beltColor = 0x4b2c7a;
      cfg.wristColor = 0x5da030; cfg.bootColor = 0x483226; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ROBE'; break;
    case 'BOJACK':
      cfg.skinColor = 0x2c8a7a; cfg.clothColor = 0x204a8c; cfg.secColor = 0x991b2c; cfg.beltColor = 0xdc2626;
      cfg.wristColor = 0xf0c438; cfg.bootColor = 0x3a2418; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ROBE'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'ZANGYA':
      cfg.skinColor = 0x4cb0b0; cfg.clothColor = 0xe87028; cfg.secColor = 0xf2f2f6; cfg.beltColor = 0x6b2888;
      cfg.wristColor = 0x6b2888; cfg.bootColor = 0x283244; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.isFemale = true; cfg.eyeStyle = 'FEMALE'; cfg.outfitType = 'CASUAL'; break;
    case 'ANDROID_13':
      cfg.skinColor = 0xf2ccb0; cfg.clothColor = 0x227848; cfg.secColor = 0xe6c838; cfg.beltColor = 0x3a2418;
      cfg.wristColor = 0x227848; cfg.bootColor = 0x222026; cfg.bootStripeColor = null; cfg.bootTrimColor = null;
      cfg.bootRopeColor = null; cfg.sleeveColor = null; cfg.outfitType = 'CASUAL'; break;
    // === FRIEZA FORCE & GINYU FORCE (Canon + Reference Image 1, Row 3) ===
    case 'ZARBON':
      cfg.skinColor = 0x3a9a90; cfg.clothColor = 0xf0f4f8; cfg.secColor = 0x1e2038; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0x1e2038; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = null; cfg.sleeveColor = null; cfg.outfitType = 'ARMOR'; cfg.defaultIrisHex = 0xdc9820; break;
    case 'DODORIA':
      // Canon DBZ Dodoria: pink skin + blue-tinted Frieza Force armor + brown shoulder pads + bare pink limbs!
      cfg.skinColor = 0xe86ca4; cfg.clothColor = 0x3a6cb8; cfg.secColor = 0x1a1e2a; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0xf2f2f6; cfg.bootColor = 0xf2f2f6; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.isFatBody = true; cfg.outfitType = 'ARMOR'; cfg.eyeStyle = 'SMIRK_EVIL'; break;
    case 'GINYU':
      // Canon Captain Ginyu: purple skin + white armor + brown shoulder pads/flaps + black briefs + bare purple limbs!
      cfg.skinColor = 0x8244a4; cfg.clothColor = 0xf4f4f8; cfg.secColor = 0x18181e; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0xf4f4f8; cfg.bootColor = 0xf4f4f8; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; break;
    case 'RECOOME':
      // Canon Recoome: tan skin + white armor + brown pads/flaps + black short-sleeve undersuit & shorts!
      cfg.skinColor = 0xefc2a2; cfg.clothColor = 0xf4f4f8; cfg.secColor = 0x18181e; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0xf4f4f8; cfg.bootColor = 0xf4f4f8; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = 0xf4f4f8; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; break;
    case 'BURTER':
      // Canon Burter: cobalt blue skin + white armor + brown pads + FULL jet-black bodysuit + dark wristbands!
      cfg.skinColor = 0x3878c8; cfg.clothColor = 0xf4f4f8; cfg.secColor = 0x16161c; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0x16161c; cfg.bootColor = 0xf4f4f8; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = null; cfg.sleeveColor = null; cfg.isWideBody = true; cfg.outfitType = 'ARMOR'; cfg.defaultIrisHex = 0xdc2626; break;
    case 'JEICE':
      // Canon Jeice: vermilion-red skin + white armor + brown pads/flaps + black undersuit top + bare red legs!
      cfg.skinColor = 0xd83232; cfg.clothColor = 0xf4f4f8; cfg.secColor = 0x18181e; cfg.beltColor = 0x8b5a2b;
      cfg.wristColor = 0xf4f4f8; cfg.bootColor = 0xf4f4f8; cfg.bootStripeColor = null; cfg.bootTrimColor = 0x8b5a2b;
      cfg.bootRopeColor = null; cfg.gloveColor = 0xf4f4f8; cfg.sleeveColor = null; cfg.outfitType = 'ARMOR'; break;
    default:
      break;
  }
  return cfg;
}

export interface BuiltRigParts {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  lArm: THREE.Group;
  lForearm: THREE.Group;
  rArm: THREE.Group;
  rForearm: THREE.Group;
  lLeg: THREE.Group;
  lShin: THREE.Group;
  rLeg: THREE.Group;
  rShin: THREE.Group;
  hairMat: THREE.MeshToonMaterial;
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
  faceMat: THREE.MeshToonMaterial;
  eyebrows: THREE.Mesh[];
  config: OutfitConfig;
}

/**
 * Helper to create a crisp PS2/Tenkaichi sculpted character rig.
 * Standing height: feet rest flush on y = 0.00!
 */
export function buildCharacterRig(style: string, baseHairColor: number): BuiltRigParts {
  const cfg = getOutfitConfig(style);
  const root = new THREE.Group();

  // --- TEXTURED PBR MATERIALS (smooth anime shading with hand-painted AO textures!) ---
  const skinArmTex = getSkinMuscleTexture(cfg.skinColor, 'ARM');
  const skinNeckTex = getSkinMuscleTexture(cfg.skinColor, 'NECK');
  const skinTorsoTex = getSkinMuscleTexture(cfg.skinColor, 'TORSO');
  const torsoClothTex = getClothTorsoTexture(cfg.clothColor, cfg.outfitType === 'ARMOR');
  const pantsClothTex = getPantsTexture(cfg.clothColor);
  const beltTex = getBeltTexture(cfg.beltColor);
  const bootTex = getBootTexture(cfg.bootColor, cfg.bootStripeColor, cfg.bootTrimColor);
  const hairTex = getHairTexture(baseHairColor);

  const toonGrad = getToonGradientMap();

  const skinMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: skinArmTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xfff3e0);

  const skinPlainMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.skinColor,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.12, 0xfff3e0);

  const skinNeckMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: skinNeckTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.12, 0xfff3e0);

  const skinTorsoMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: skinTorsoTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xfff3e0);

  const faceMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: getFaceTexture({
      skinHex: cfg.skinColor,
      browHex: baseHairColor,
      irisHex: cfg.defaultIrisHex ?? 0x1a1414,
      eyeStyle: cfg.eyeStyle ?? 'DEFAULT',
      cheekMark: cfg.cheekMark,
    }),
    gradientMap: toonGrad,
  }), 0.08, 0xfff6ea);

  const clothTorsoMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: torsoClothTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.16, 0xf8f0dc);

  const pantsMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: pantsClothTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.16, 0xf8f0dc);

  const secMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.secColor,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xe8f4ff);

  const beltMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: beltTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xeef6ff);

  const wristMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.wristColor,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xeef6ff);

  const bootMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: bootTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.14, 0xe8f4ff);

  const bootFootMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.bootColor,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.12, 0xe8f4ff);

  const hairMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: hairTex,
    gradientMap: toonGrad,
    flatShading: true,
  }), 0.22, 0xf5f5ff);

  const wide = style === 'BROLY' ? 1.38 : cfg.isWideBody ? 1.24 : cfg.isFemale ? 0.86 : 1.0;
  const fat = cfg.isFatBody ? 1.48 : 1.0;

  // --- 1. HIPS / PELVIS (world Y = 0.94 so boot soles touch Y = 0.00!) ---
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvisRings: LoftRing[] = [
    { y: 0.16, rx: 0.168 * wide * fat, rz: 0.118 * wide * fat },
    { y: 0.08, rx: 0.188 * wide * fat, rz: 0.130 * wide * fat },
    { y: -0.02, rx: 0.214 * wide * fat, rz: 0.138 * wide * fat },
    { y: -0.09, rx: 0.180 * wide * fat, rz: 0.112 * wide * fat },
  ];
  const pelvisGeo = createLoftedGeometry(pelvisRings, 14, true, true);
  const pelvisMat = cfg.outfitType === 'FUSION'
    ? new THREE.MeshToonMaterial({ color: 0xffffff, map: getPantsTexture(0xf2f2f6), gradientMap: toonGrad })
    : (cfg.outfitType === 'BIO' && ['JIREN', 'TOPPO', 'DYSPO'].includes(style))
      ? new THREE.MeshToonMaterial({ color: 0xffffff, map: getPantsTexture(0x18181d), gradientMap: toonGrad })
      : (style === 'BUU' || style === 'FAT_BUU' || style === 'EVIL_BUU')
        ? new THREE.MeshToonMaterial({ color: 0xffffff, map: getPantsTexture(0xf4f4f6), gradientMap: toonGrad })
        : (cfg.outfitType === 'ARMOR' && !['VEGETA', 'BROLY'].includes(style))
          ? secMat
          : pantsMat;

  const pelvisMesh = new THREE.Mesh(pelvisGeo, pelvisMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  attachAnimeOutline(pelvisMesh, 0.011);
  hips.add(pelvisMesh);

  // Iconic cinched Obi Sash Belt around waist!
  const beltRings: LoftRing[] = [
    { y: 0.205, rx: 0.172 * wide * fat, rz: 0.124 * wide * fat },
    { y: 0.155, rx: 0.178 * wide * fat, rz: 0.128 * wide * fat },
    { y: 0.105, rx: 0.174 * wide * fat, rz: 0.122 * wide * fat },
  ];
  const beltMesh = new THREE.Mesh(createLoftedGeometry(beltRings, 14, true, true), beltMat);
  beltMesh.castShadow = true;
  attachAnimeOutline(beltMesh, 0.009);
  hips.add(beltMesh);

  // Optional knot + dynamic hanging obi sash tails visible from both front & over-the-shoulder rear!
  if ((cfg.outfitType === 'GI' && style !== 'FAT_BUU' && style !== 'BUU' && style !== 'EVIL_BUU' && style !== 'BEERUS') || cfg.outfitType === 'FUSION') {
    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.058, 0.044), beltMat);
    tieKnot.position.set(0, 0.152, 0.130 * wide * fat);
    tieKnot.rotation.z = 0.18;
    attachAnimeOutline(tieKnot, 0.006);
    hips.add(tieKnot);

    [-1, 1].forEach((s) => {
      const tailLen = cfg.outfitType === 'FUSION' ? -0.34 : -0.22;
      const tailShape = new THREE.Shape();
      tailShape.moveTo(-0.024, 0);
      tailShape.lineTo(0.024, 0);
      tailShape.lineTo(0.042 * s + 0.014, tailLen);
      tailShape.lineTo(0.042 * s - 0.020, tailLen + 0.02);
      tailShape.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.016, bevelEnabled: false });
      const tail = new THREE.Mesh(tailGeo, beltMat);
      tail.position.set(s * 0.040, 0.14, 0.134 * wide * fat);
      tail.rotation.set(0.24, s * 0.24, s * 0.20);
      attachAnimeOutline(tail, 0.005);
      hips.add(tail);
    });
  }

  // Iconic Majin Buu bold gold/black 'M' belt buckle!
  if (style === 'BUU' || style === 'FAT_BUU' || style === 'EVIL_BUU') {
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.115 * wide * fat, 0.095, 0.045),
      new THREE.MeshBasicMaterial({ map: getBuuBeltTexture() })
    );
    buckle.position.set(0, 0.155, 0.135 * wide * fat);
    hips.add(buckle);
  }

  // --- BESPOKE WAIST & TAIL ACCESSORIES ---
  if (style === 'BEERUS') {
    // Iconic hanging teal Egyptian loin apron with gold border trim!
    const apronMat = new THREE.MeshToonMaterial({ color: 0x1c6e98, gradientMap: toonGrad, flatShading: true });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xe6b628, gradientMap: toonGrad, flatShading: true });
    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.44, 0.028), apronMat);
    frontApron.position.set(0, -0.09, 0.142);
    frontApron.rotation.x = -0.08;
    hips.add(frontApron);
    const apronTrim = new THREE.Mesh(new THREE.BoxGeometry(0.158, 0.048, 0.034), goldMat);
    apronTrim.position.set(0, -0.295, 0.16);
    hips.add(apronTrim);
    // Gold diamond waist medallion
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat);
    gem.position.set(0, 0.15, 0.148);
    gem.scale.set(1.2, 1.0, 0.55);
    hips.add(gem);
    // Long slender curving purple Sphinx cat tail!
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.11),
      new THREE.Vector3(0, -0.04, -0.34),
      new THREE.Vector3(0.08, -0.08, -0.58),
      new THREE.Vector3(0.16, 0.12, -0.78),
      new THREE.Vector3(0.14, 0.34, -0.84),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.026, 6, false), skinPlainMat);
    tailMesh.castShadow = true;
    hips.add(tailMesh);
  } else if (style === 'BROLY') {
    // Iconic fluffy lime-green Ba ear pelt waist wrap (jagged layered fur flaps!)
    const furMat = new THREE.MeshToonMaterial({ color: 0x3ea624, gradientMap: toonGrad, flatShading: true });
    const furDarkMat = new THREE.MeshToonMaterial({ color: 0x267414, gradientMap: toonGrad, flatShading: true });
    const numFlaps = 10;
    for (let i = 0; i < numFlaps; i++) {
      const ang = (i / numFlaps) * Math.PI * 2;
      const fx = Math.sin(ang) * 0.215 * wide;
      const fz = Math.cos(ang) * 0.148 * wide;
      const flapLen = i % 2 === 0 ? 0.38 : 0.30;
      const flap = new THREE.Mesh(
        new THREE.ConeGeometry(0.095 * (wide * 0.85), flapLen, 4),
        i % 2 === 0 ? furMat : furDarkMat
      );
      flap.position.set(fx, 0.04 - flapLen * 0.22, fz);
      flap.rotation.set(Math.PI + Math.cos(ang) * 0.22, ang, -Math.sin(ang) * 0.22);
      flap.castShadow = true;
      hips.add(flap);
    }
    const furBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.185 * wide, 0.056, 6, 12),
      furMat
    );
    furBand.rotation.x = Math.PI / 2;
    furBand.position.y = 0.12;
    furBand.scale.set(1.0, 0.72, 1.0);
    hips.add(furBand);
  } else if (style === 'FRIEZA') {
    // Iconic long curving white & purple Frieza tail!
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, -0.11),
      new THREE.Vector3(0, -0.08, -0.36),
      new THREE.Vector3(-0.08, -0.12, -0.64),
      new THREE.Vector3(-0.18, 0.06, -0.90),
      new THREE.Vector3(-0.12, 0.26, -1.04),
    ]);
    const fTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.042, 7, false), skinPlainMat);
    fTail.castShadow = true;
    fTail.userData.isBaseTail = true;
    hips.add(fTail);
  } else if (style === 'CELL') {
    // Iconic segmented bio-tail stinger!
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.11),
      new THREE.Vector3(0, -0.08, -0.38),
      new THREE.Vector3(0.06, -0.14, -0.68),
      new THREE.Vector3(0.04, 0.10, -0.88),
    ]);
    const cTail = new THREE.Mesh(
      new THREE.TubeGeometry(tailCurve, 12, 0.048, 6, false),
      new THREE.MeshToonMaterial({ color: 0x26292c, gradientMap: toonGrad, flatShading: true })
    );
    cTail.userData.isBaseTail = true;
    hips.add(cTail);
    const stinger = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.22, 5),
      new THREE.MeshToonMaterial({ color: 0xdadcc8, flatShading: true })
    );
    stinger.position.set(0.04, 0.18, -0.94);
    stinger.rotation.x = -0.85;
    stinger.userData.isBaseTail = true;
    hips.add(stinger);
  }

  // --- 2. SPINE / LOWER TORSO (blouson tuck into obi sash with subtle cloth pleat bulge) ---
  const spine = new THREE.Group();
  spine.position.y = 0.15;
  hips.add(spine);

  const giFoldMod = (amp: number, phase = 0) => (phi: number, rx: number, rz: number): [number, number] => {
    const f = 1.0 + Math.sin(phi * 4.0 + phase) * amp + Math.cos(phi * 6.0 - phase) * (amp * 0.45);
    return [Math.sin(phi) * rx * f, Math.cos(phi) * rz * f];
  };

  const abdomenRings: LoftRing[] = [
    { y: 0.22, rx: 0.206 * wide * fat, rz: 0.132 * wide * fat },
    { y: 0.11, rx: 0.194 * wide * fat, rz: 0.128 * wide * fat, mod: cfg.outfitType === 'GI' ? giFoldMod(0.045, 0.3) : undefined },
    { y: 0.04, rx: 0.208 * wide * fat, rz: 0.138 * wide * fat, mod: cfg.outfitType === 'GI' ? giFoldMod(0.06, 0.9) : undefined }, // Rich blouson puff over belt!
    { y: 0.00, rx: 0.172 * wide * fat, rz: 0.120 * wide * fat },
  ];
  const abMat = cfg.isBareChest
    ? skinTorsoMat
    : (cfg.outfitType === 'BIO' && ['JIREN', 'TOPPO', 'DYSPO'].includes(style))
      ? applyAnimeRimLight(new THREE.MeshToonMaterial({ color: 0xffffff, map: getClothTorsoTexture(0x18181d, false), gradientMap: toonGrad }), 0.28)
      : clothTorsoMat;
  const abdomen = new THREE.Mesh(createLoftedGeometry(abdomenRings, 16, true, true), abMat);
  abdomen.castShadow = true;
  abdomen.receiveShadow = true;
  attachAnimeOutline(abdomen, 0.011);
  spine.add(abdomen);

  // --- 3. CHEST / UPPER TORSO (Heroic Kakarot V-taper lats & deltoids!) ---
  const chest = new THREE.Group();
  chest.position.y = 0.19;
  spine.add(chest);

  const chestRings: LoftRing[] = [
    { y: 0.34, rx: 0.258 * wide * fat, rz: 0.138 * wide * fat }, // Heroic broad shoulders!
    { y: 0.24, rx: 0.268 * wide * fat, rz: 0.158 * wide * fat, oz: 0.012 }, // Pectoral/lat fullness
    { y: 0.12, rx: 0.228 * wide * fat, rz: 0.144 * wide * fat, oz: 0.006 },
    { y: 0.00, rx: 0.188 * wide * fat, rz: 0.126 * wide * fat },
  ];

  const chestBaseMat = cfg.isBareChest ? skinTorsoMat : clothTorsoMat;
  const chestMesh = new THREE.Mesh(createLoftedGeometry(chestRings, 16, true, true), chestBaseMat);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  attachAnimeOutline(chestMesh, 0.011);
  chest.add(chestMesh);

  if (cfg.outfitType === 'GI') {
    // Deep navy-blue V-neck undershirt chest triangle right inside the orange gi lapels!
    if (!cfg.isBareChest && style !== 'FAT_BUU' && style !== 'EVIL_BUU') {
      const vNeckShape = new THREE.Shape();
      vNeckShape.moveTo(-0.125 * wide, 0.34);
      vNeckShape.lineTo(0.125 * wide, 0.34);
      vNeckShape.lineTo(0.0, 0.055);
      vNeckShape.closePath();

      const vNeckGeo = new THREE.ExtrudeGeometry(vNeckShape, {
        depth: 0.038,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
      });
      const vNeckMesh = new THREE.Mesh(vNeckGeo, secMat);
      vNeckMesh.position.set(0, 0, 0.122 * wide * fat);
      vNeckMesh.rotation.x = -0.05;
      vNeckMesh.userData.isBaseChestExtra = true;
      chest.add(vNeckMesh);

      // Raised orange lapel collar trim edges framing the V-opening (classic retro read!)
      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.30, 0.036), clothTorsoMat);
        lapel.position.set(side * 0.074 * wide, 0.205, 0.162 * wide * fat);
        lapel.rotation.z = side * -0.40;
        lapel.rotation.x = -0.06;
        lapel.userData.isBaseChestExtra = true;
        chest.add(lapel);
      });

      // Signature white circular chest kanji emblem ('悟' for Goku, '亀' for Krillin) matching reference!
      if (style === 'GOKU' || style === 'KRILLIN') {
        const sym = style === 'GOKU' ? '悟' : '亀';
        const emblemTex = getChestEmblemTexture(sym, '#ffffff', '#1a1516');
        const emblemMat = new THREE.MeshBasicMaterial({ map: emblemTex, transparent: true });
        const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.058, 16), emblemMat);
        emblem.position.set(0.095 * wide, 0.205, 0.172 * wide * fat);
        emblem.rotation.y = 0.20;
        emblem.userData.isBaseChestExtra = true;
        chest.add(emblem);
      }
    }

    // Iconic stiff flared sleeveless orange Gi shoulder flaps (wing silhouette from reference!)
    if (style !== 'FAT_BUU' && style !== 'BUU' && style !== 'EVIL_BUU' && style !== 'BEERUS' && !cfg.isLongSleeve) {
      const lFlap = new THREE.Mesh(createGiShoulderFlap(-1), clothTorsoMat);
      lFlap.position.set(-0.168 * wide, 0.285, 0);
      lFlap.castShadow = true;
      lFlap.userData.isBaseChestExtra = true;
      attachAnimeOutline(lFlap, 0.008);
      chest.add(lFlap);

      const rFlap = new THREE.Mesh(createGiShoulderFlap(1), clothTorsoMat);
      rFlap.position.set(0.168 * wide, 0.285, 0);
      rFlap.castShadow = true;
      rFlap.userData.isBaseChestExtra = true;
      attachAnimeOutline(rFlap, 0.008);
      chest.add(rFlap);
    }

    // Piccolo iconic white weighted shoulder mantle!
    if (style === 'PICCOLO') {
      const mantleMat = new THREE.MeshToonMaterial({ color: 0xf4f4f6, gradientMap: toonGrad, flatShading: true });
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.34), mantleMat);
      mantle.position.set(0, 0.34, -0.02);
      chest.add(mantle);
      const capeGeo = new THREE.BoxGeometry(0.58, 0.78, 0.042);
      capeGeo.translate(0, -0.39, 0);
      const cape = new THREE.Mesh(capeGeo, mantleMat);
      cape.position.set(0, 0.31, -0.18);
      cape.rotation.x = 0.22;
      chest.add(cape);
    }

    // Beerus iconic ornate Egyptian Usekh collar (gold/cyan/white striped!)
    if (style === 'BEERUS') {
      const collarMat = new THREE.MeshToonMaterial({
        color: 0xffffff,
        map: getBeerusCollarTexture(),
        gradientMap: toonGrad,
        flatShading: true,
      });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.265, 0.10, 12), collarMat);
      collar.position.set(0, 0.315, 0.005);
      collar.scale.set(1.06, 1.0, 0.80);
      collar.castShadow = true;
      chest.add(collar);
    }

    // Fat Buu vest + purple cape
    if (style === 'FAT_BUU') {
      const vest = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.11, 8, 14), secMat);
      vest.rotation.x = Math.PI / 2;
      vest.position.y = 0.24;
      chest.add(vest);
      const capeGeo = new THREE.BoxGeometry(0.56, 0.72, 0.045);
      capeGeo.translate(0, -0.36, 0);
      const cape = new THREE.Mesh(capeGeo, new THREE.MeshStandardMaterial({ color: 0x7a1ca0, roughness: 0.75 }));
      cape.position.set(0, 0.30, -0.26);
      cape.rotation.x = 0.35;
      chest.add(cape);
    }
  } else if (cfg.outfitType === 'FUSION') {
    // Canon Metamoran cropped black vest with OPEN BARE CHEST V-GAP & puffy croissant shoulder bolsters!
    // (Gogeta = vivid orange-gold #ff8c1a, Gotenks = bright golden-yellow #f5c41c)
    const vestMat = applyAnimeRimLight(new THREE.MeshToonMaterial({ color: 0x1a1c24, gradientMap: toonGrad, flatShading: true }), 0.14);
    const padColor = style === 'GOTENKS' ? 0xf5c41c : 0xff8c1a;
    const rollMat = applyAnimeRimLight(new THREE.MeshToonMaterial({ color: padColor, gradientMap: toonGrad, flatShading: true }), 0.18);

    // Solid black back panel (covers upper back & shoulder blades cleanly)
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46 * wide, 0.25, 0.085), vestMat);
    backPanel.position.set(0, 0.225, -0.125 * wide);
    backPanel.castShadow = true;
    attachAnimeOutline(backPanel, 0.008);
    chest.add(backPanel);

    // Left & right cropped black front vest halves leaving WIDE BARE MUSCULAR CHEST down the center!
    [-1, 1].forEach((side) => {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.115 * wide, 0.23, 0.295 * wide), vestMat);
      sidePanel.position.set(side * 0.205 * wide, 0.225, -0.002);
      sidePanel.rotation.y = side * 0.14;
      sidePanel.castShadow = true;
      attachAnimeOutline(sidePanel, 0.007);
      chest.add(sidePanel);

      const frontTab = new THREE.Mesh(new THREE.BoxGeometry(0.085 * wide, 0.22, 0.068), vestMat);
      frontTab.position.set(side * 0.132 * wide, 0.22, 0.138 * wide);
      frontTab.rotation.y = side * 0.24;
      frontTab.castShadow = true;
      attachAnimeOutline(frontTab, 0.007);
      chest.add(frontTab);

      // Iconic puffy curved croissant shoulder-roll bolster arching OVER each shoulder from front to back!
      const rollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.095 * wide, 0.11, 0.158 * wide),
        new THREE.Vector3(side * 0.128 * wide, 0.27, 0.155 * wide),
        new THREE.Vector3(side * 0.165 * wide, 0.365, 0.04),
        new THREE.Vector3(side * 0.162 * wide, 0.35, -0.10),
        new THREE.Vector3(side * 0.122 * wide, 0.22, -0.168 * wide),
      ]);
      const rollMesh = new THREE.Mesh(new THREE.TubeGeometry(rollCurve, 18, 0.046 * wide, 10, false), rollMat);
      rollMesh.castShadow = true;
      attachAnimeOutline(rollMesh, 0.006);
      chest.add(rollMesh);

      // Extra puffy outer croissant shoulder cap flanking the deltoid
      const capCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.215 * wide, 0.30, 0.12 * wide),
        new THREE.Vector3(side * 0.255 * wide, 0.345, 0.0),
        new THREE.Vector3(side * 0.215 * wide, 0.295, -0.12 * wide),
      ]);
      const capMesh = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 10, 0.042 * wide, 8, false), rollMat);
      capMesh.castShadow = true;
      attachAnimeOutline(capMesh, 0.006);
      chest.add(capMesh);
    });

    // Rear curved collar trim hugging the nape/sides of the neck (leaving front V wide open!)
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12 * wide, 0.345, 0.06),
      new THREE.Vector3(-0.115 * wide, 0.365, -0.09),
      new THREE.Vector3(0, 0.372, -0.135),
      new THREE.Vector3(0.115 * wide, 0.365, -0.09),
      new THREE.Vector3(0.12 * wide, 0.345, 0.06),
    ]);
    const collarTrim = new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 12, 0.032 * wide, 8, false), rollMat);
    collarTrim.castShadow = true;
    chest.add(collarTrim);
  } else if (cfg.outfitType === 'ARMOR') {
    // Saiyan / C-16 Battle Armor chestplate + gold/yellow shoulder straps!
    const armorColor = style === 'VEGETA' ? 0xf2f2f6 : style === 'CABBA' ? 0xd2d6dc : style === 'BROLY' ? 0x1b1d24 : cfg.clothColor;
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getClothTorsoTexture(armorColor, true),
      roughness: 0.34,
      metalness: 0.18,
    });
    if (!cfg.isBareChest) {
      const plateRings: LoftRing[] = [
        { y: 0.35, rx: 0.248 * wide, rz: 0.148 * wide },
        { y: 0.22, rx: 0.262 * wide, rz: 0.165 * wide, oz: 0.012 },
        { y: 0.04, rx: 0.206 * wide, rz: 0.136 * wide },
      ];
      chest.add(new THREE.Mesh(createLoftedGeometry(plateRings, 10, true, true), armorMat));

      const strapMat = new THREE.MeshStandardMaterial({ color: 0xe6a820, roughness: 0.40, metalness: 0.22 });
      [-1, 1].forEach((side) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.34), strapMat);
        strap.position.set(side * 0.125 * wide, 0.355, 0);
        chest.add(strap);
      });
    }
    if (style === 'BROLY') {
      // Iconic black & gold shock-collar neck restraint with glowing gem!
      const collarRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.115 * wide, 0.028, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x1c1d24, roughness: 0.32, metalness: 0.45 })
      );
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.set(0, 0.345, 0.008);
      chest.add(collarRing);
      const collarGem = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 0.044, 0.042),
        new THREE.MeshStandardMaterial({ color: 0xe2b228, roughness: 0.25, metalness: 0.6 })
      );
      collarGem.position.set(0, 0.345, 0.125 * wide);
      chest.add(collarGem);
      // Iconic diagonal Broly battle scar on chest!
      const scar = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.018, 0.015),
        new THREE.MeshBasicMaterial({ color: 0xa65a4c })
      );
      scar.position.set(0.06, 0.21, 0.165 * wide);
      scar.rotation.z = -0.42;
      chest.add(scar);
    }
    if (style === 'RADITZ' || style === 'NAPPA' || style === 'BARDOCK' || style === 'CABBA') {
      [-1, 1].forEach((side) => {
        const pauldron = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.055, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xe6a820, roughness: 0.38, metalness: 0.18 })
        );
        pauldron.position.set(side * 0.245 * wide, 0.34, 0);
        pauldron.rotation.z = side * -0.22;
        chest.add(pauldron);
      });
    }
  } else if (cfg.outfitType === 'BIO' && style === 'FRIEZA') {
    // Iconic glossy purple domed shoulder pads & chest bio-gem (tagged for 1st-3rd/Mecha/Black form swaps!)
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x7b1fa2, roughness: 0.14, metalness: 0.3 });
    const chestGem = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), domeMat);
    chestGem.scale.set(1.2, 0.9, 0.42);
    chestGem.position.set(0, 0.22, 0.138);
    chestGem.userData.isBaseChestExtra = true;
    chest.add(chestGem);
    [-1, 1].forEach((side) => {
      const shDome = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), domeMat);
      shDome.scale.set(1.15, 0.65, 1.0);
      shDome.position.set(side * 0.215, 0.31, 0);
      shDome.userData.isBaseChestExtra = true;
      chest.add(shDome);
    });
  } else if (cfg.outfitType === 'BIO' && style === 'CELL') {
    // Iconic twin black-framed beetle wings + chest armor ridge (tagged for Imperfect/Semi-Perfect/Perfect swaps!)
    const wingMat = new THREE.MeshToonMaterial({ color: 0x161c28, gradientMap: toonGrad, flatShading: true });
    [-1, 1].forEach((side) => {
      const wGeo = new THREE.BoxGeometry(0.24, 0.88, 0.036);
      wGeo.translate(side * 0.09, -0.34, 0);
      const wing = new THREE.Mesh(wGeo, wingMat);
      wing.position.set(side * 0.12, 0.30, -0.17);
      wing.rotation.set(0.18, side * 0.28, side * -0.32);
      wing.castShadow = true;
      wing.userData.isBaseChestExtra = true;
      chest.add(wing);
    });
    const chestCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.20, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x181c28, roughness: 0.28, metalness: 0.35 })
    );
    chestCore.position.set(0, 0.23, 0.135);
    chestCore.userData.isBaseChestExtra = true;
    chest.add(chestCore);
  } else if (cfg.outfitType === 'ROBE') {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.135 * wide, 0.032, 7, 14), secMat);
    collar.position.set(0, 0.34, 0);
    collar.rotation.x = Math.PI / 2;
    chest.add(collar);
  }

  // Sculpted muscular neck & collarbone base (visible inside Goku's V-neck!)
  const neckRings: LoftRing[] = [
    { y: 0.46, rx: 0.062 * wide, rz: 0.066 * wide },
    { y: 0.38, rx: 0.072 * wide, rz: 0.074 * wide },
    { y: 0.30, rx: 0.118 * wide, rz: 0.098 * wide, oz: 0.015 },
  ];
  const neck = new THREE.Mesh(createLoftedGeometry(neckRings, 12, true, true), skinNeckMat);
  neck.castShadow = true;
  attachAnimeOutline(neck, 0.008);
  chest.add(neck);

  // Subtle exposed upper chest / clavicle patch directly inside V-neck
  if (cfg.outfitType === 'GI' && !cfg.isBareChest && style !== 'FAT_BUU' && style !== 'EVIL_BUU') {
    const clav = new THREE.Mesh(
      createLoftedGeometry(
        [
          { y: 0.35, rx: 0.115 * wide, rz: 0.088 * wide, oz: 0.03 },
          { y: 0.28, rx: 0.082 * wide, rz: 0.062 * wide, oz: 0.055 },
        ],
        10,
        true,
        true
      ),
      skinNeckMat
    );
    chest.add(clav);
  }

  // --- 4. HEAD & SCULPTED ANIME FACE ---
  const head = new THREE.Group();
  head.position.set(0, 0.51, 0.01);
  chest.add(head);

  const headGeo = createAnimeHeadGeometry(cfg.isFatBody);
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.castShadow = true;
  attachAnimeOutline(headMesh, 0.009);
  head.add(headMesh);

  // Subtle retro low-poly nose hint (feline wedge for Beerus!)
  if (style === 'BEERUS') {
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.064, 0.095), skinPlainMat);
    snout.position.set(0, -0.042, 0.146);
    head.add(snout);
    const catNose = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.028, 3),
      new THREE.MeshBasicMaterial({ color: 0x321c44 })
    );
    catNose.rotation.x = Math.PI / 2;
    catNose.position.set(0, -0.022, 0.194);
    head.add(catNose);
  } else if (!cfg.isFatBody && style !== 'JIREN') {
    const nose = new THREE.Mesh(createAnimeNoseGeometry(), skinPlainMat);
    nose.scale.set(0.66, 0.62, 0.48);
    nose.position.set(0, -0.026, 0.142);
    head.add(nose);
  }

  // Prominent boxy retro low-poly ears (skip for fighters with custom cat ears / ear pods / smooth alien heads)
  if (!['BEERUS', 'DYSPO', 'FRIEZA', 'CELL', 'HIT'].includes(style)) {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.090, 0.056), skinPlainMat);
      ear.position.set(side * 0.156 * (cfg.isFatBody ? 1.25 : 1), -0.015, -0.008);
      ear.rotation.z = side * -0.24;
      ear.rotation.y = side * 0.32;
      head.add(ear);
    });
  }

  // Dynamic 3D eyebrow plates tinted on transformation (hugs brow ridge right over painted brows)
  const browMat = new THREE.MeshBasicMaterial({ color: baseHairColor });
  const browGeo = new THREE.BoxGeometry(0.068, 0.012, 0.012);
  const lBrow = new THREE.Mesh(browGeo, browMat);
  lBrow.position.set(0.052, 0.036, 0.136);
  lBrow.rotation.z = -0.28;
  lBrow.rotation.y = 0.24;
  const rBrow = new THREE.Mesh(browGeo, browMat);
  rBrow.position.set(-0.052, 0.036, 0.136);
  rBrow.rotation.z = 0.28;
  rBrow.rotation.y = -0.24;
  // Slightly hidden offset when base face texture already has painted fierce brows,
  // visible cleanly when transformed (golden/cyan/red/silver brows!)
  lBrow.visible = false;
  rBrow.visible = false;
  head.add(lBrow, rBrow);

  // Bardock iconic red headband
  if (style === 'BARDOCK') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.022, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xcc2020, roughness: 0.72 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.088;
    head.add(band);
  }

  // Hair group mounted at head center
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  // --- 5. MUSCULAR ARMS, WRISTBANDS & CHUNKY FISTS ---
  const createArm = (side: -1 | 1) => {
    const joint = new THREE.Group();
    joint.position.set(side * 0.258 * wide * fat, 0.26, 0);

    // Optional short dark navy undershirt sleeve peeking from under orange gi shoulder flap!
    if (cfg.sleeveColor !== null && !cfg.isLongSleeve) {
      const sleeveRings: LoftRing[] = [
        { y: 0.06, rx: 0.095 * wide, rz: 0.095 * wide },
        { y: -0.095, rx: 0.088 * wide, rz: 0.088 * wide },
      ];
      const sleeveMat = new THREE.MeshStandardMaterial({ color: cfg.sleeveColor, roughness: 0.78 });
      const sleeve = new THREE.Mesh(createLoftedGeometry(sleeveRings, 8, true, true), sleeveMat);
      sleeve.castShadow = true;
      joint.add(sleeve);
    }

    const upperArmMat = (style === 'BURTER' || style === 'RECOOME' || style === 'JEICE' || style === 'GAS')
      ? secMat
      : cfg.isLongSleeve
        ? clothTorsoMat
        : skinMat;
    const upperRings: LoftRing[] = [
      { y: 0.03, rx: 0.072 * wide * fat, rz: 0.072 * wide * fat },   // Deltoid tucked into shoulder
      { y: -0.07, rx: 0.088 * wide * fat, rz: 0.088 * wide * fat },  // Broad deltoid cap
      { y: -0.19, rx: 0.078 * wide * fat, rz: 0.080 * wide * fat },  // Swollen bicep/tricep belly
      { y: -0.295, rx: 0.062 * wide * fat, rz: 0.060 * wide * fat }, // Muscular elbow pinch
    ];
    const upperMesh = new THREE.Mesh(createLoftedGeometry(upperRings, 12, true, true), upperArmMat);
    upperMesh.castShadow = true;
    attachAnimeOutline(upperMesh, 0.009);
    joint.add(upperMesh);

    const lowerJoint = new THREE.Group();
    lowerJoint.position.y = -0.29;
    joint.add(lowerJoint);

    const foreMat = (style === 'RADITZ' || style === 'BARDOCK')
      ? wristMat
      : (style === 'BURTER' || style === 'GAS')
        ? secMat
        : cfg.isLongSleeve
          ? clothTorsoMat
          : skinMat;

    const foreRings: LoftRing[] = [
      { y: 0.015, rx: 0.064 * wide * fat, rz: 0.062 * wide * fat },
      { y: -0.09, rx: 0.076 * wide * fat, rz: 0.074 * wide * fat }, // Muscular brachioradialis swell
      { y: -0.21, rx: 0.056 * wide * fat, rz: 0.056 * wide * fat }, // Tapered wrist
      { y: -0.265, rx: 0.050 * wide * fat, rz: 0.050 * wide * fat },
    ];
    const foreMesh = new THREE.Mesh(createLoftedGeometry(foreRings, 12, true, true), foreMat);
    foreMesh.castShadow = true;
    attachAnimeOutline(foreMesh, 0.009);
    lowerJoint.add(foreMesh);

    // Iconic Beerus gold upper-arm bicep ring!
    if (style === 'BEERUS') {
      const bicepRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.018, 6, 12),
        new THREE.MeshToonMaterial({ color: 0xe6b628, gradientMap: toonGrad, flatShading: true })
      );
      bicepRing.rotation.x = Math.PI / 2;
      bicepRing.position.y = -0.14;
      joint.add(bicepRing);
    }

    // Iconic fabric wristband / gold bracer wrapping lower forearm!
    if (style !== 'VEGETA' && cfg.outfitType !== 'BIO') {
      const bandRings: LoftRing[] = [
        { y: -0.158, rx: 0.068 * wide * fat, rz: 0.068 * wide * fat },
        { y: -0.258, rx: 0.059 * wide * fat, rz: 0.059 * wide * fat },
      ];
      const band = new THREE.Mesh(createLoftedGeometry(bandRings, 12, true, true), wristMat);
      band.castShadow = true;
      attachAnimeOutline(band, 0.008);
      lowerJoint.add(band);
      if (style === 'BROLY') {
        // Gold edge trim on Broly's dark bracers
        const trim = new THREE.Mesh(
          new THREE.TorusGeometry(0.065 * wide, 0.012, 6, 12),
          new THREE.MeshStandardMaterial({ color: 0xe2b228, roughness: 0.32, metalness: 0.45 })
        );
        trim.rotation.x = Math.PI / 2;
        trim.position.y = -0.16;
        lowerJoint.add(trim);
      }
    } else if (style === 'VEGETA' || style === 'JIREN' || style === 'TOPPO' || style === 'DYSPO' || style === 'VEGITO') {
      const cuffRings: LoftRing[] = [
        { y: -0.12, rx: 0.074 * wide * fat, rz: 0.072 * wide * fat },
        { y: -0.265, rx: 0.058 * wide * fat, rz: 0.058 * wide * fat },
      ];
      const cuff = new THREE.Mesh(
        createLoftedGeometry(cuffRings, 12, true, true),
        new THREE.MeshToonMaterial({ color: cfg.gloveColor ?? 0xf2f2f4, gradientMap: toonGrad })
      );
      attachAnimeOutline(cuff, 0.008);
      lowerJoint.add(cuff);
    }

    // Distinct sculpted fingered hand with 4 curled fingers, knuckle creases & angled thumb!
    const handMat = cfg.gloveColor !== null
      ? new THREE.MeshToonMaterial({ color: cfg.gloveColor, gradientMap: toonGrad, flatShading: true })
      : skinPlainMat;
    const creaseCol = cfg.gloveColor !== null ? 0x6b6f78 : new THREE.Color(cfg.skinColor).multiplyScalar(0.62).getHex();
    const hand = createFingeredHandGroup(side, cfg.isWideBody ? 1.18 : 1.0, handMat, creaseCol);
    hand.position.y = -0.242;
    lowerJoint.add(hand);

    return { joint, lowerJoint };
  };

  const lArm = createArm(-1);
  const rArm = createArm(1);
  chest.add(lArm.joint, rArm.joint);

  // --- 6. BAGGY FLARED GI LEGS + STRIPED BOOTS WITH ROPE CUFFS ---
  const createLeg = (side: -1 | 1) => {
    const joint = new THREE.Group();
    joint.position.set(side * 0.118 * wide * fat, 0.0, 0);

    const isTight = cfg.outfitType === 'ARMOR' || cfg.outfitType === 'BIO';
    const flare = isTight ? 0.72 : 1.12;

    // Asymmetric Kakarot billowing cloth fold sculptor (deep curved creases in baggy martial-arts pants!)
    const pantFoldMod = (amp: number, phase: number) => (phi: number, rx: number, rz: number): [number, number] => {
      const f = 1.0 + Math.sin(phi * 3.0 + phase * side) * amp + Math.cos(phi * 5.0 - phase * 0.7) * (amp * 0.52);
      return [Math.sin(phi) * rx * f, Math.cos(phi) * rz * f];
    };

    // Upper Leg (thigh): crisp 8-sided flared retro gi segment tapering to knee pinch!
    const thighRings: LoftRing[] = [
      { y: 0.06, rx: 0.128 * wide * fat, rz: 0.122 * wide * fat },
      { y: -0.10, rx: 0.140 * wide * fat * flare, rz: 0.132 * wide * fat * flare, ox: side * 0.014 },
      { y: -0.29, rx: 0.152 * wide * fat * flare, rz: 0.140 * wide * fat * flare, ox: side * 0.026 },
      { y: -0.43, rx: 0.126 * wide * fat * flare, rz: 0.118 * wide * fat * flare, ox: side * 0.030 }, // Crisp pinched retro knee crease!
    ];
    const legMat = (['FRIEZA', 'CELL', 'GINYU', 'DODORIA', 'RECOOME', 'JEICE', 'ZARBON'].includes(style))
      ? skinPlainMat
      : style === 'BURTER'
        ? secMat
        : pelvisMat;

    const upperLeg = new THREE.Mesh(createLoftedGeometry(thighRings, 12, true, true), legMat);
    upperLeg.castShadow = true;
    upperLeg.receiveShadow = true;
    attachAnimeOutline(upperLeg, 0.009);
    joint.add(upperLeg);

    // Lower Leg / Shin (pivot at knee y = -0.44 -> world y = 0.50!)
    const lowerJoint = new THREE.Group();
    lowerJoint.position.set(side * 0.030, -0.44, 0);
    joint.add(lowerJoint);

    if (!isTight) {
      // Iconic segmented flared trapezoid gi pants bell matching the reference image!
      const calfRings: LoftRing[] = [
        { y: 0.02, rx: 0.128 * wide * fat, rz: 0.122 * wide * fat },
        { y: -0.11, rx: 0.168 * wide * fat, rz: 0.156 * wide * fat, oz: -0.008 }, // Bold trapezoid flare!
        { y: -0.21, rx: 0.174 * wide * fat, rz: 0.160 * wide * fat, oz: -0.010 }, // Sharp cuffed hem!
        { y: -0.25, rx: 0.102 * wide * fat, rz: 0.098 * wide * fat },               // Tuck into blue boot collar!
      ];
      const calfPants = new THREE.Mesh(createLoftedGeometry(calfRings, 12, true, true), legMat);
      calfPants.castShadow = true;
      calfPants.receiveShadow = true;
      attachAnimeOutline(calfPants, 0.009);
      lowerJoint.add(calfPants);
    } else {
      const tightRings: LoftRing[] = [
        { y: 0.02, rx: 0.102 * wide * fat, rz: 0.105 * wide * fat },
        { y: -0.245, rx: 0.082 * wide * fat, rz: 0.082 * wide * fat },
      ];
      const calf = new THREE.Mesh(createLoftedGeometry(tightRings, 12, true, true), legMat);
      calf.castShadow = true;
      attachAnimeOutline(calf, 0.0085);
      lowerJoint.add(calf);
    }

    // Boot shaft (y = -0.22 down to -0.40) with painted front red stripe & top red trim!
    const isBareFeet = cfg.outfitType === 'BIO' && ['FRIEZA', 'CELL'].includes(style);
    if (!isBareFeet) {
      const bootShaftRings: LoftRing[] = [
        { y: -0.22, rx: 0.094 * wide * fat, rz: 0.094 * wide * fat }, // Slightly flared cuff top
        { y: -0.26, rx: 0.086 * wide * fat, rz: 0.086 * wide * fat },
        { y: -0.35, rx: 0.076 * wide * fat, rz: 0.078 * wide * fat },
        { y: -0.41, rx: 0.074 * wide * fat, rz: 0.080 * wide * fat },
      ];
      const bootShaft = new THREE.Mesh(createLoftedGeometry(bootShaftRings, 14, true, true), bootMat);
      bootShaft.castShadow = true;
      attachAnimeOutline(bootShaft, 0.009);
      lowerJoint.add(bootShaft);

      // Iconic tied tan/beige ankle rope + front knot!
      if (cfg.bootRopeColor !== null) {
        const ropeMat = new THREE.MeshToonMaterial({ color: cfg.bootRopeColor, gradientMap: toonGrad });
        const rope = new THREE.Mesh(new THREE.TorusGeometry(0.076 * wide * fat, 0.015, 8, 16), ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.y = -0.39;
        lowerJoint.add(rope);
        const knot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.026), ropeMat);
        knot.position.set(0, -0.39, 0.082 * wide * fat);
        lowerJoint.add(knot);
      }

      // Sculpted wedge-shaped boot foot sitting FLUSH at local y = -0.50 (world y = 0.00!)
      const foot = new THREE.Mesh(createBootFootGeometry(-0.50), bootFootMat);
      foot.scale.x = wide * (cfg.isFatBody ? 1.2 : 1);
      foot.castShadow = true;
      foot.receiveShadow = true;
      attachAnimeOutline(foot, 0.009);
      lowerJoint.add(foot);

      // Crisp magenta/red sole piping + front stripe on toe box (matches reference!)
      if (cfg.bootTrimColor !== null) {
        const trimMat = new THREE.MeshStandardMaterial({ color: cfg.bootTrimColor, roughness: 0.5 });
        const soleRim = new THREE.Mesh(new THREE.BoxGeometry(0.194 * wide, 0.022, 0.312), trimMat);
        soleRim.position.set(0, -0.486, 0.062);
        lowerJoint.add(soleRim);
      }
      if (cfg.bootStripeColor !== null) {
        const stripeMat = new THREE.MeshStandardMaterial({ color: cfg.bootStripeColor, roughness: 0.5 });
        const toeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.152), stripeMat);
        toeStripe.position.set(0, -0.432, 0.132);
        toeStripe.rotation.x = 0.42;
        lowerJoint.add(toeStripe);
      }
      // Subtle tan rubber bottom sole
      const rubberSole = new THREE.Mesh(
        new THREE.BoxGeometry(0.184 * wide, 0.010, 0.304),
        new THREE.MeshStandardMaterial({ color: 0xb8a88e, roughness: 0.92 })
      );
      rubberSole.position.set(0, -0.495, 0.062);
      lowerJoint.add(rubberSole);
    } else {
      // Bio / alien foot (Frieza, Cell, Beerus)
      const bioFoot = new THREE.Mesh(createBootFootGeometry(-0.50), skinPlainMat);
      bioFoot.castShadow = true;
      lowerJoint.add(bioFoot);
    }

    return { joint, lowerJoint };
  };

  const lLeg = createLeg(-1);
  const rLeg = createLeg(1);
  hips.add(lLeg.joint, rLeg.joint);

  attachSpeciesExtras({
    style,
    hips,
    chest,
    head,
    hairGroup,
    lArm: lArm.joint,
    rArm: rArm.joint,
    toonGrad,
    skinPlainMat,
    hairMat,
    wide,
    fat,
    attachOutline: attachAnimeOutline,
  });

  return {
    root,
    hips,
    spine,
    chest,
    head,
    hairGroup,
    lArm: lArm.joint,
    lForearm: lArm.lowerJoint,
    rArm: rArm.joint,
    rForearm: rArm.lowerJoint,
    lLeg: lLeg.joint,
    lShin: lLeg.lowerJoint,
    rLeg: rLeg.joint,
    rShin: rLeg.lowerJoint,
    hairMat,
    skinMat,
    skinPlainMat,
    skinNeckMat,
    skinTorsoMat,
    clothTorsoMat,
    abMat,
    pantsMat,
    pelvisMat,
    beltMat,
    wristMat,
    bootMat,
    bootFootMat,
    secMat,
    faceMat,
    eyebrows: [lBrow, rBrow],
    config: cfg,
  };
}

/**
 * Populates hairGroup with iconic sculpted curved anime hair blades (matches Goku reference!).
 */
export function buildCharacterHair(
  hairGroup: THREE.Group,
  hairMat: THREE.MeshToonMaterial,
  skinMat: THREE.MeshToonMaterial,
  style: string,
  styleIndex: number
) {
  hairGroup.clear();

  const addSpike = (
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    length: number,
    width: number,
    depth: number,
    curveX = 0,
    curveZ = 0,
    twist = 0
  ) => {
    const geo = createCurvedSpikeGeometry(length, width, depth, curveX, curveZ, 6, twist);
    const spike = new THREE.Mesh(geo, hairMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, ry, rz);
    spike.castShadow = true;
    attachAnimeOutline(spike, 0.0065);
    hairGroup.add(spike);
  };

  const addHairCap = (scaleY = 1.0, offsetZ = -0.022) => {
    const capGeo = createLoftedGeometry(
      [
        { y: 0.21 * scaleY, rx: 0.128, rz: 0.136, oz: offsetZ - 0.01 },
        { y: 0.14 * scaleY, rx: 0.164, rz: 0.168, oz: offsetZ - 0.012 },
        { y: 0.04, rx: 0.158, rz: 0.162, oz: offsetZ - 0.022 },
        { y: -0.07, rx: 0.132, rz: 0.128, oz: offsetZ - 0.056 },
      ],
      8,
      true,
      true
    );
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.castShadow = true;
    attachAnimeOutline(cap, 0.007);
    hairGroup.add(cap);
  };

  // Helper: sharp M-shaped widow's peak hairline plaque (Vegeta, Raditz, Vegito)
  const addWidowsPeak = (depth = 0.04, drop = 0.068) => {
    addSpike(0.0, 0.165, 0.118, 2.75, 0, 0, drop + 0.04, 0.044, depth, 0, 0.015);
    addSpike(-0.072, 0.158, 0.098, 2.55, -0.35, 0.42, 0.095, 0.042, depth, -0.01, 0.01);
    addSpike(0.072, 0.158, 0.098, 2.55, 0.35, -0.42, 0.095, 0.042, depth, 0.01, 0.01);
  };

  // Helper: full rear hair curtain so side/back views always look complete
  const addBackSpikes = (scaleLen = 1.0) => {
    addSpike(0.0, 0.09, -0.10, -1.18, 0.0, 0.0, 0.24 * scaleLen, 0.112, 0.066, 0.0, -0.06);
    addSpike(0.075, 0.06, -0.095, -1.32, 0.18, -0.22, 0.22 * scaleLen, 0.088, 0.056, 0.02, -0.05);
    addSpike(-0.075, 0.06, -0.095, -1.32, -0.18, 0.22, 0.22 * scaleLen, 0.088, 0.056, -0.02, -0.05);
    addSpike(0.0, 0.01, -0.11, -1.60, 0.0, 0.0, 0.19 * scaleLen, 0.098, 0.056, 0.0, -0.04);
    addSpike(0.0, -0.05, -0.09, -2.02, 0.0, 0.0, 0.15 * scaleLen, 0.084, 0.048, 0.0, -0.03);
  };

  // --- GOKU / GOTEN ---
  if (style === 'GOKU' || style === 'GOTEN') {
    addHairCap(1.04, -0.022);

    if (styleIndex === 0) {
      // EXACT REFERENCE SILHOUETTE (facing +Z, viewer's LEFT is -X, viewer's RIGHT is +X!):
      // Solid rounded dark-charcoal helmet crown
      addSpike(0.055, 0.145, -0.025, -0.18, 0.0, -0.12, 0.24, 0.138, 0.118, -0.01, -0.05);

      // VIEWER'S LEFT (-X): 4 MASSIVE bold thick chunky flat-shaded triangular blades fanning outward!
      addSpike(-0.045, 0.155, -0.005, -0.10, 0.0, 0.56, 0.44, 0.140, 0.088, -0.05, -0.04);  // Huge high-left crown blade
      addSpike(-0.095, 0.115, -0.010, -0.10, 0.0, 1.02, 0.42, 0.128, 0.082, -0.04, -0.04);  // Huge upper-mid sweeping blade
      addSpike(-0.112, 0.048, -0.018, -0.12, 0.0, 1.48, 0.34, 0.106, 0.072, -0.02, -0.04);  // Thick lower-mid left blade
      addSpike(-0.105, -0.022, -0.032, -0.16, 0.0, 1.88, 0.25, 0.084, 0.058, 0.0, -0.04);   // Lower jaw-level left blade

      // VIEWER'S RIGHT (+X): 2 crisp chunky horizontal spikes + nape fan tucked behind right ear!
      addSpike(0.112, 0.068, -0.015, -0.10, 0.0, -1.36, 0.30, 0.096, 0.068, 0.03, -0.03);
      addSpike(0.118, 0.006, -0.025, -0.12, 0.0, -1.72, 0.25, 0.084, 0.058, 0.02, -0.03);
      addSpike(0.095, -0.058, -0.045, -0.22, 0.15, -2.02, 0.20, 0.074, 0.052, 0.01, -0.04);
      addSpike(0.072, -0.095, -0.055, -0.30, 0.18, -2.25, 0.17, 0.064, 0.046, 0.0, -0.03);

      addBackSpikes(1.04);

      // 5 bold thick curved flat forehead bangs draping cleanly OVER brow line (never poking eyes!)
      addSpike(-0.106, 0.156, 0.082, 2.28, -0.22, 0.24, 0.158, 0.058, 0.038, -0.02, 0.02);
      addSpike(-0.048, 0.168, 0.106, 2.34, -0.10, 0.12, 0.122, 0.054, 0.036, -0.012, 0.018);
      addSpike(0.010, 0.172, 0.112, 2.38, 0.02, -0.05, 0.108, 0.052, 0.034, 0.01, 0.015);
      addSpike(0.066, 0.166, 0.104, 2.34, 0.14, -0.16, 0.124, 0.054, 0.036, 0.014, 0.018);
      addSpike(0.116, 0.148, 0.076, 2.24, 0.26, -0.26, 0.152, 0.058, 0.038, 0.02, 0.02);
    } else if (styleIndex === 1 || styleIndex === 3) {
      // SSJ / SSB (1) and extra-sharp spiky SSJ2 (3)
      const is2 = styleIndex === 3;
      const hMul = is2 ? 1.15 : 1.0;
      addSpike(0.0, 0.15, -0.02, -0.16, 0.0, 0.0, 0.44 * hMul, 0.118, 0.072, 0.0, -0.09);
      addSpike(0.082, 0.135, -0.025, -0.26, 0.0, -0.44, 0.39 * hMul, 0.100, 0.064, 0.04, -0.08);
      addSpike(-0.082, 0.135, -0.025, -0.26, 0.0, 0.44, 0.39 * hMul, 0.100, 0.064, -0.04, -0.08);
      addSpike(0.112, 0.075, -0.035, -0.34, 0.0, -0.90, 0.31 * hMul, 0.085, 0.055, 0.03, -0.06);
      addSpike(-0.112, 0.075, -0.035, -0.34, 0.0, 0.90, 0.31 * hMul, 0.085, 0.055, -0.03, -0.06);
      addBackSpikes(1.08);
      // Iconic sharp downward-forked golden front bangs (SSJ2 separates crisper!)
      addSpike(-0.085, 0.152, 0.09, 2.48, -0.24, 0.24, 0.175, 0.045, 0.030, -0.01, 0.02);
      addSpike(is2 ? -0.022 : 0.0, 0.158, 0.112, 2.55, 0.0, 0.06, is2 ? 0.15 : 0.168, 0.044, 0.030, 0.0, 0.03);
      if (is2) addSpike(0.036, 0.156, 0.108, 2.50, 0.10, -0.14, 0.152, 0.042, 0.028, 0.01, 0.02);
      addSpike(0.085, 0.152, 0.09, 2.48, 0.24, -0.24, 0.175, 0.045, 0.030, 0.01, 0.02);
    } else {
      // SSJ3: Massive cascading back mane + fierce forward brow locks!
      addSpike(0.0, 0.14, 0.02, 0.12, 0, 0, 0.32, 0.115, 0.07, 0, -0.16);
      addSpike(0.085, 0.13, -0.02, -0.35, 0, -0.38, 0.28, 0.09, 0.06, 0.03, -0.14);
      addSpike(-0.085, 0.13, -0.02, -0.35, 0, 0.38, 0.28, 0.09, 0.06, -0.03, -0.14);
      addSpike(0.0, 0.10, -0.08, -1.78, 0, 0, 0.96, 0.19, 0.095, 0, -0.30);
      addSpike(0.115, 0.06, -0.07, -1.86, 0.18, -0.16, 0.86, 0.135, 0.078, 0.05, -0.25);
      addSpike(-0.115, 0.06, -0.07, -1.86, -0.18, 0.16, 0.86, 0.135, 0.078, -0.05, -0.25);
      addSpike(0.0, 0.02, -0.10, -2.02, 0, 0, 0.72, 0.165, 0.08, 0, -0.22);
      addSpike(0.0, 0.155, 0.102, 2.58, 0, 0.06, 0.21, 0.048, 0.034, 0, 0.04);
    }

  // --- BARDOCK: Goku spikes + iconic red cloth headband with trailing tails! ---
  } else if (style === 'BARDOCK') {
    addHairCap(1.0, -0.024);
    addSpike(-0.02, 0.14, 0.0, -0.22, 0.08, -0.18, 0.34, 0.105, 0.065, 0.12, -0.08);
    addSpike(0.095, 0.12, -0.01, -0.12, 0, -0.82, 0.35, 0.10, 0.064, 0.05, -0.05);
    addSpike(0.11, 0.055, -0.03, -0.15, 0, -1.26, 0.30, 0.086, 0.054, 0.03, -0.05);
    addSpike(-0.095, 0.115, -0.02, -0.10, 0, 0.90, 0.31, 0.096, 0.060, -0.04, -0.04);
    addSpike(-0.11, 0.05, -0.03, -0.12, 0, 1.35, 0.27, 0.082, 0.050, -0.02, -0.05);
    addBackSpikes(1.0);
    // Signature red bandana headband + rear knot tails!
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xcc1818, roughness: 0.65 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.022, 8, 22), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.112, 0.01);
    band.scale.set(1.0, 1.07, 1.0);
    hairGroup.add(band);
    [-1, 1].forEach((side) => {
      const tail = new THREE.Mesh(createCurvedSpikeGeometry(0.28, 0.026, 0.012, side * 0.06, -0.12, 4), bandMat);
      tail.position.set(side * 0.02, 0.11, -0.145);
      tail.rotation.set(-2.0, side * 0.18, side * -0.22);
      hairGroup.add(tail);
    });
    // Sharp bangs peeking below headband
    addSpike(-0.08, 0.12, 0.105, 2.55, -0.22, 0.20, 0.105, 0.038, 0.024, 0, 0.02);
    addSpike(0.08, 0.12, 0.105, 2.55, 0.22, -0.20, 0.105, 0.038, 0.024, 0, 0.02);

  // --- GOGETA: Swept-up twin wing crown + iconic SINGLE curved forehead bang! ---
  } else if (style === 'GOGETA') {
    addHairCap(1.02, -0.024);
    const upMul = styleIndex > 0 ? 1.16 : 1.0;
    addWidowsPeak(0.038, 0.055);
    addSpike(0.0, 0.145, -0.02, -0.22, 0, 0, 0.39 * upMul, 0.118, 0.072, 0, -0.09);
    addSpike(0.085, 0.13, -0.025, -0.28, 0, -0.48, 0.35 * upMul, 0.098, 0.062, 0.03, -0.08);
    addSpike(-0.085, 0.13, -0.025, -0.28, 0, 0.48, 0.35 * upMul, 0.098, 0.062, -0.03, -0.08);
    addSpike(0.11, 0.07, -0.035, -0.36, 0, -0.92, 0.28 * upMul, 0.082, 0.052, 0.02, -0.06);
    addSpike(-0.11, 0.07, -0.035, -0.36, 0, 0.92, 0.28 * upMul, 0.082, 0.052, -0.02, -0.06);
    addBackSpikes(1.04);
    // Unmistakable SINGLE curved bang sweeping down Gogeta's forehead!
    addSpike(0.032, 0.158, 0.105, 2.52, 0.08, -0.18, 0.188, 0.048, 0.032, -0.035, 0.03);

  // --- VEGITO: Vegeta/Goku hybrid crown + TWO sharp iconic V-shaped bangs! ---
  } else if (style === 'VEGITO') {
    addHairCap(1.04, -0.025);
    const upMul = styleIndex > 0 ? 1.15 : 1.0;
    addWidowsPeak(0.040, 0.06);
    addSpike(0.0, 0.15, -0.02, -0.18, 0, 0, 0.42 * upMul, 0.122, 0.076, 0, -0.09);
    addSpike(0.082, 0.132, -0.03, -0.26, 0, -0.40, 0.37 * upMul, 0.098, 0.064, 0.03, -0.08);
    addSpike(-0.082, 0.132, -0.03, -0.26, 0, 0.40, 0.37 * upMul, 0.098, 0.064, -0.03, -0.08);
    addSpike(0.112, 0.078, -0.038, -0.38, 0, -0.82, 0.28 * upMul, 0.082, 0.054, 0.02, -0.05);
    addSpike(-0.112, 0.078, -0.038, -0.38, 0, 0.82, 0.28 * upMul, 0.082, 0.054, -0.02, -0.05);
    addBackSpikes(1.06);
    // Iconic Vegito twin V bangs framing center!
    addSpike(-0.042, 0.158, 0.105, 2.54, -0.14, 0.14, 0.185, 0.046, 0.030, -0.025, 0.028);
    addSpike(0.042, 0.158, 0.105, 2.54, 0.14, -0.14, 0.185, 0.046, 0.030, 0.025, 0.028);

  // --- GOKU BLACK: Asymmetric swept spikes + single razor bang over his left side! ---
  } else if (style === 'GOKU_BLACK') {
    addHairCap(1.0, -0.024);
    const upMul = styleIndex > 0 ? 1.15 : 1.0;
    addSpike(0.01, 0.145, -0.01, -0.22, 0.12, -0.26, 0.37 * upMul, 0.108, 0.066, 0.09, -0.09);
    addSpike(0.095, 0.125, -0.01, -0.15, 0, -0.78, 0.35 * upMul, 0.098, 0.062, 0.05, -0.06);
    addSpike(0.112, 0.055, -0.03, -0.18, 0, -1.28, 0.30 * upMul, 0.084, 0.054, 0.03, -0.05);
    addSpike(-0.088, 0.118, -0.02, -0.18, 0, 0.72, 0.32 * upMul, 0.095, 0.058, -0.02, -0.05);
    addSpike(-0.11, 0.05, -0.03, -0.15, 0, 1.30, 0.27 * upMul, 0.08, 0.05, -0.02, -0.05);
    addBackSpikes(1.02);
    // Sharp iconic asymmetric forehead bang + framing locks
    addSpike(0.055, 0.154, 0.104, 2.48, 0.14, -0.16, 0.18, 0.044, 0.028, 0.015, 0.02);
    addSpike(-0.068, 0.150, 0.095, 2.46, -0.22, 0.22, 0.135, 0.042, 0.028, -0.015, 0.02);
    addSpike(0.096, 0.140, 0.082, 2.38, 0.28, -0.28, 0.145, 0.042, 0.028, 0.02, 0.02);

  // --- CABBA: Compact, neat, upward-spiked Saiyan hair ---
  } else if (style === 'CABBA') {
    addHairCap(0.98, -0.022);
    const upMul = styleIndex > 0 ? 1.2 : 1.0;
    addSpike(0.0, 0.14, -0.01, -0.12, 0, 0, 0.26 * upMul, 0.095, 0.062, 0, -0.05);
    addSpike(0.075, 0.12, -0.02, -0.2, 0, -0.45, 0.23 * upMul, 0.082, 0.052, 0.02, -0.04);
    addSpike(-0.075, 0.12, -0.02, -0.2, 0, 0.45, 0.23 * upMul, 0.082, 0.052, -0.02, -0.04);
    addBackSpikes(0.75);
    addSpike(-0.055, 0.148, 0.096, 2.52, -0.15, 0.15, 0.115, 0.038, 0.026);
    addSpike(0.055, 0.148, 0.096, 2.52, 0.15, -0.15, 0.115, 0.038, 0.026);

  // --- VEGETA: Iconic M-shaped widow's peak + tall swept-back flame crown! ---
  } else if (style === 'VEGETA') {
    addHairCap(1.08, -0.028);
    const upMul = styleIndex > 0 ? 1.14 : 1.0;
    addWidowsPeak(0.045, 0.075);
    // Tall swept-up iconic flame cone tapering sharply up & back
    addSpike(0.0, 0.145, -0.025, -0.28, 0, 0, 0.48 * upMul, 0.132, 0.084, 0, -0.11);
    addSpike(0.076, 0.128, -0.032, -0.34, 0, -0.30, 0.39 * upMul, 0.098, 0.068, 0.03, -0.09);
    addSpike(-0.076, 0.128, -0.032, -0.34, 0, 0.30, 0.39 * upMul, 0.098, 0.068, -0.03, -0.09);
    addSpike(0.106, 0.085, -0.04, -0.46, 0, -0.66, 0.28 * upMul, 0.078, 0.054, 0.01, -0.07);
    addSpike(-0.106, 0.085, -0.04, -0.46, 0, 0.66, 0.28 * upMul, 0.078, 0.054, -0.01, -0.07);
    addSpike(0.118, 0.03, -0.05, -0.58, 0, -1.05, 0.20, 0.064, 0.044, 0, -0.04);
    addSpike(-0.118, 0.03, -0.05, -0.58, 0, 1.05, 0.20, 0.064, 0.044, 0, -0.04);
    addBackSpikes(0.95);

  // --- GOHAN: Ultimate/Base upright locks, SSJ/SSJ2 tall spikes + iconic forelock, Beast towering razor spikes! ---
  } else if (style === 'GOHAN') {
    addHairCap(1.02, -0.024);
    if (styleIndex === 3) {
      // Beast Gohan: towering colossal swept-back silver razor spikes + huge forelock!
      addSpike(0.0, 0.15, -0.03, -0.42, 0, 0, 0.78, 0.152, 0.092, 0, -0.18);
      addSpike(0.088, 0.13, -0.03, -0.36, 0, -0.46, 0.56, 0.108, 0.068, 0.04, -0.14);
      addSpike(-0.088, 0.13, -0.03, -0.36, 0, 0.46, 0.56, 0.108, 0.068, -0.04, -0.14);
      addSpike(0.11, 0.07, -0.04, -0.42, 0, -0.88, 0.36, 0.085, 0.054, 0.02, -0.08);
      addSpike(-0.11, 0.07, -0.04, -0.42, 0, 0.88, 0.36, 0.085, 0.054, -0.02, -0.08);
      addBackSpikes(1.18);
      addSpike(0.024, 0.158, 0.108, 2.58, 0.06, -0.12, 0.28, 0.052, 0.034, -0.025, 0.035);
    } else if (styleIndex === 1 || styleIndex === 2) {
      // SSJ / SSJ2 Teen/Adult Gohan: sharp tall spikes + signature hanging forelock!
      const s2 = styleIndex === 2 ? 1.2 : 1.0;
      addSpike(0.0, 0.15, -0.02, -0.16, 0, 0, 0.42 * s2, 0.115, 0.072, 0, -0.06);
      addSpike(0.08, 0.13, -0.03, -0.22, 0, -0.42, 0.36 * s2, 0.095, 0.06, 0.03, -0.06);
      addSpike(-0.08, 0.13, -0.03, -0.22, 0, 0.42, 0.36 * s2, 0.095, 0.06, -0.03, -0.06);
      addSpike(0.108, 0.07, -0.035, -0.28, 0, -0.84, 0.26 * s2, 0.08, 0.05, 0.02, -0.05);
      addSpike(-0.108, 0.07, -0.035, -0.28, 0, 0.84, 0.26 * s2, 0.08, 0.05, -0.02, -0.05);
      addBackSpikes(0.95);
      // Iconic Gohan hanging center forelock!
      addSpike(0.015, 0.155, 0.106, 2.55, 0.04, -0.12, styleIndex === 2 ? 0.22 : 0.17, 0.046, 0.030, -0.02, 0.03);
      addSpike(-0.082, 0.145, 0.088, 2.42, -0.22, 0.20, 0.13, 0.042, 0.026);
    } else {
      // Base / Ultimate Gohan: sleek spiked forward-tipped crown + single sharp bang
      addSpike(0.0, 0.145, -0.02, -0.16, 0, 0, 0.34, 0.106, 0.068, 0, -0.06);
      addSpike(0.082, 0.12, -0.03, -0.22, 0, -0.48, 0.30, 0.088, 0.056, 0.02, -0.06);
      addSpike(-0.082, 0.12, -0.03, -0.22, 0, 0.48, 0.30, 0.088, 0.056, -0.02, -0.06);
      addSpike(0.105, 0.06, -0.04, -0.28, 0, -0.92, 0.22, 0.074, 0.048);
      addSpike(-0.105, 0.06, -0.04, -0.28, 0, 0.92, 0.22, 0.074, 0.048);
      addBackSpikes(0.90);
      addSpike(0.016, 0.152, 0.106, 2.58, 0.02, -0.10, 0.195, 0.046, 0.030, -0.015, 0.02);
      addSpike(-0.08, 0.145, 0.086, 2.40, -0.20, 0.20, 0.14, 0.042, 0.028);
    }

  // --- RADITZ: M-shaped widow's peak + colossal waist-length spiky back mane! ---
  } else if (style === 'RADITZ') {
    addHairCap(1.04, -0.028);
    addWidowsPeak(0.044, 0.075);
    addSpike(0.0, 0.15, -0.02, -0.25, 0, 0, 0.38, 0.125, 0.08, 0, -0.12);
    addSpike(0.0, 0.13, -0.06, -1.75, 0, 0, 1.18, 0.24, 0.115, 0, -0.34);
    addSpike(0.125, 0.08, -0.06, -1.85, 0.16, -0.18, 0.96, 0.16, 0.085, 0.04, -0.26);
    addSpike(-0.125, 0.08, -0.06, -1.85, -0.16, 0.18, 0.96, 0.16, 0.085, -0.04, -0.26);
    addSpike(0.0, 0.02, -0.10, -2.05, 0, 0, 0.88, 0.20, 0.09, 0, -0.22);

  // --- TRUNKS / KID_TRUNKS / ANDROID_17 / ANDROID_18: Full parted curtain/bob hair! ---
  } else if (['TRUNKS', 'ANDROID_17', 'KID_TRUNKS', 'ANDROID_18'].includes(style)) {
    addHairCap(1.02, -0.02);
    if (styleIndex === 0) {
      if (style === 'ANDROID_18') {
        // Sleek chin-length blonde bob with side-swept bangs
        addSpike(-0.04, 0.145, 0.102, 2.52, -0.18, 0.35, 0.185, 0.072, 0.036, 0.045, 0.02);
        addSpike(0.085, 0.138, 0.09, 2.66, 0.22, -0.26, 0.24, 0.068, 0.036, 0.02, 0.01);
        addSpike(-0.125, 0.12, 0.02, 2.86, -0.25, 0.16, 0.30, 0.078, 0.046);
        addSpike(0.125, 0.12, 0.02, 2.86, 0.25, -0.16, 0.30, 0.078, 0.046);
        addSpike(0.0, 0.09, -0.10, -2.85, 0, 0, 0.28, 0.145, 0.068, 0, -0.04);
      } else if (style === 'ANDROID_17') {
        // Straight black center-parted shoulder-length curtain bob!
        [-1, 1].forEach((side) => {
          addSpike(side * 0.068, 0.148, 0.095, 2.65, side * 0.18, side * -0.18, 0.24, 0.068, 0.038, side * 0.015, 0.02);
          addSpike(side * 0.122, 0.115, 0.02, 2.88, side * 0.25, side * -0.16, 0.32, 0.076, 0.046);
          addSpike(side * 0.11, 0.075, -0.06, -2.65, side * 0.18, side * -0.14, 0.30, 0.082, 0.048);
        });
        addSpike(0.0, 0.08, -0.10, -2.78, 0, 0, 0.34, 0.142, 0.066, 0, -0.04);
      } else {
        // Future Trunks / Kid Trunks: Iconic center-parted lavender curtain bowl-cut!
        const len = style === 'KID_TRUNKS' ? 0.20 : 0.25;
        [-1, 1].forEach((side) => {
          addSpike(side * 0.062, 0.15, 0.095, 2.60, side * 0.22, side * -0.20, len, 0.068, 0.038, side * 0.018, 0.02);
          addSpike(side * 0.118, 0.115, 0.03, 2.80, side * 0.30, side * -0.20, len + 0.04, 0.072, 0.044);
          addSpike(side * 0.11, 0.075, -0.055, -2.35, side * 0.22, side * -0.20, len, 0.078, 0.046);
        });
        addSpike(0.0, 0.075, -0.10, -2.35, 0, 0, len + 0.02, 0.135, 0.062, 0, -0.03);
      }
    } else {
      // SSJ / Super Trunks / SS Rage: Sharp flared upright golden crown with parted bangs!
      addSpike(0.0, 0.152, -0.02, -0.16, 0, 0, 0.42, 0.115, 0.072, 0, -0.07);
      addSpike(0.085, 0.132, -0.025, -0.24, 0, -0.44, 0.36, 0.096, 0.062, 0.03, -0.06);
      addSpike(-0.085, 0.132, -0.025, -0.24, 0, 0.44, 0.36, 0.096, 0.062, -0.03, -0.06);
      addSpike(0.112, 0.075, -0.035, -0.32, 0, -0.88, 0.28, 0.082, 0.052);
      addSpike(-0.112, 0.075, -0.035, -0.32, 0, 0.88, 0.28, 0.082, 0.052);
      addBackSpikes(0.95);
      addSpike(-0.068, 0.152, 0.098, 2.54, -0.24, 0.22, 0.185, 0.046, 0.030, -0.02, 0.02);
      addSpike(0.068, 0.152, 0.098, 2.54, 0.24, -0.22, 0.185, 0.046, 0.030, 0.02, 0.02);
    }

  // --- BROLY: Wild layered Saiyan mane sweeping down/back, blazing flared crown in SSJ/LSSJ! ---
  } else if (style === 'BROLY') {
    addHairCap(1.04, -0.026);
    if (styleIndex === 0) {
      addSpike(0.0, 0.14, -0.02, -0.42, 0, 0, 0.38, 0.125, 0.075, 0, -0.14);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.095, 0.125, -0.02, -0.28, 0, side * -0.78, 0.36, 0.102, 0.064, side * 0.04, -0.08);
        addSpike(side * 0.115, 0.055, -0.03, -0.42, 0, side * -1.28, 0.34, 0.092, 0.058, side * 0.03, -0.08);
        addSpike(side * 0.075, 0.148, 0.095, 2.48, side * 0.24, side * -0.22, 0.185, 0.048, 0.032, side * 0.02, 0.02);
      });
      addBackSpikes(1.45);
    } else {
      // Wrathful / SSJ / LSSJ giant jagged crown!
      addSpike(0.0, 0.155, -0.02, -0.22, 0, 0, 0.50, 0.138, 0.082, 0, -0.10);
      [-1, 1].forEach((side) => {
        addSpike(side * 0.09, 0.135, -0.025, -0.26, 0, side * -0.48, 0.44, 0.112, 0.07, side * 0.04, -0.08);
        addSpike(side * 0.12, 0.075, -0.035, -0.35, 0, side * -0.96, 0.38, 0.095, 0.062, side * 0.03, -0.08);
        addSpike(side * 0.07, 0.155, 0.096, 2.50, side * 0.22, side * -0.20, 0.205, 0.048, 0.032, side * 0.02, 0.02);
      });
      addBackSpikes(1.38);
    }

  // --- KALE & KEFLA: High ponytail with hairband + side bangs! ---
  } else if (style === 'KALE' || style === 'KEFLA') {
    addHairCap(1.0, -0.022);
    const isKefla = style === 'KEFLA';
    const bandMat = new THREE.MeshStandardMaterial({ color: isKefla ? 0x222228 : 0xd62020, roughness: 0.55 });
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.018, 6, 12), bandMat);
    tie.position.set(0, 0.145, -0.125);
    tie.rotation.x = 0.7;
    hairGroup.add(tie);
    const tailLen = isKefla ? 0.52 : 0.46;
    const tailRot = isKefla ? -0.95 : -1.55;
    addSpike(0.0, 0.15, -0.13, tailRot, 0, 0, tailLen, 0.105, 0.072, 0, isKefla ? -0.22 : -0.18);
    if (styleIndex > 0 || isKefla) {
      addSpike(0.075, 0.14, -0.05, -0.45, 0, -0.52, 0.28, 0.082, 0.052, 0.02, -0.06);
      addSpike(-0.075, 0.14, -0.05, -0.45, 0, 0.52, 0.28, 0.082, 0.052, -0.02, -0.06);
    }
    addSpike(-0.085, 0.148, 0.09, 2.54, -0.22, 0.18, 0.165, 0.046, 0.030);
    addSpike(0.085, 0.148, 0.09, 2.54, 0.22, -0.18, 0.165, 0.046, 0.030);

  // --- CAULIFLA: Wild spiky starburst Saiyan crown in all directions! ---
  } else if (style === 'CAULIFLA') {
    addHairCap(1.0, -0.022);
    const upMul = styleIndex > 0 ? 1.15 : 1.0;
    addSpike(0.0, 0.15, -0.01, -0.18, 0, 0, 0.36 * upMul, 0.108, 0.068, 0, -0.08);
    [-1, 1].forEach((side) => {
      addSpike(side * 0.09, 0.125, -0.01, -0.18, 0, side * -0.78, 0.34 * upMul, 0.095, 0.058, side * 0.04, -0.05);
      addSpike(side * 0.115, 0.05, -0.03, -0.24, 0, side * -1.32, 0.30 * upMul, 0.084, 0.052, side * 0.03, -0.06);
      addSpike(side * 0.075, 0.148, 0.09, 2.52, side * 0.22, side * -0.22, 0.155, 0.044, 0.028);
    });
    addBackSpikes(1.08);

  // --- GOTENKS: Wide winged upturned crown + sharp twin front locks! ---
  } else if (style === 'GOTENKS') {
    addHairCap(1.02, -0.024);
    const upMul = styleIndex === 2 ? 1.0 : styleIndex > 0 ? 1.14 : 1.0;
    if (styleIndex === 2) {
      // SSJ3 Gotenks massive flowing golden mane!
      addSpike(0.0, 0.15, 0.01, 0.08, 0, 0, 0.34, 0.115, 0.07, 0, -0.15);
      addSpike(0.0, 0.10, -0.08, -1.76, 0, 0, 0.90, 0.18, 0.09, 0, -0.28);
      addSpike(0.11, 0.06, -0.07, -1.85, 0.18, -0.16, 0.78, 0.13, 0.075, 0.05, -0.24);
      addSpike(-0.11, 0.06, -0.07, -1.85, -0.18, 0.16, 0.78, 0.13, 0.075, -0.05, -0.24);
    } else {
      addSpike(0, 0.152, -0.01, -0.16, 0, 0, 0.38 * upMul, 0.112, 0.07, 0, -0.08);
      addSpike(0.095, 0.125, -0.02, -0.22, 0, -0.62, 0.34 * upMul, 0.092, 0.058, 0.03, -0.05);
      addSpike(-0.095, 0.125, -0.02, -0.22, 0, 0.62, 0.34 * upMul, 0.092, 0.058, -0.03, -0.05);
      addSpike(0.115, 0.07, -0.03, -0.28, 0, -1.04, 0.25 * upMul, 0.076, 0.048);
      addSpike(-0.115, 0.07, -0.03, -0.28, 0, 1.04, 0.25 * upMul, 0.076, 0.048);
      addBackSpikes(0.88);
    }
    addSpike(-0.062, 0.15, 0.095, 2.52, -0.20, 0.20, 0.15, 0.044, 0.028);
    addSpike(0.062, 0.15, 0.095, 2.52, 0.20, -0.20, 0.15, 0.044, 0.028);

  // --- ZAMASU & FUSED ZAMASU: Iconic white Kai mohawk crest + curved side bang! ---
  } else if (style === 'ZAMASU' || style === 'FUSED_ZAMASU') {
    addHairCap(1.0, -0.022);
    const isFused = style === 'FUSED_ZAMASU';
    addSpike(0.0, 0.155, 0.01, -0.28, 0, 0, isFused ? 0.44 : 0.34, 0.095, 0.088, 0, -0.14);
    addSpike(0.0, 0.105, -0.08, -0.78, 0, 0, 0.26, 0.085, 0.072, 0, -0.10);
    if (isFused) {
      addSpike(0.085, 0.13, -0.02, -0.26, 0, -0.45, 0.36, 0.092, 0.06, 0.03, -0.08);
      addSpike(-0.085, 0.13, -0.02, -0.26, 0, 0.45, 0.36, 0.092, 0.06, -0.03, -0.08);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.032, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      halo.position.set(0, 0.05, -0.32);
      hairGroup.add(halo);
    }
    // Signature curved side bang over Zamasu's right eye
    addSpike(-0.042, 0.155, 0.104, 2.52, -0.16, 0.18, 0.178, 0.044, 0.028, -0.025, 0.028);

  // --- WHIS: Tall signature curling soft-serve white swirl tower + cyan neck halo! ---
  } else if (style === 'WHIS') {
    addHairCap(1.0, -0.022);
    const swirlRings: LoftRing[] = [
      { y: 0.14, rx: 0.13, rz: 0.13, oz: -0.01 },
      { y: 0.26, rx: 0.105, rz: 0.105, oz: -0.02 },
      { y: 0.38, rx: 0.085, rz: 0.085, oz: -0.04 },
      { y: 0.49, rx: 0.048, rz: 0.048, oz: -0.06 },
      { y: 0.56, rx: 0.012, rz: 0.012, oz: -0.08 },
    ];
    const swirl = new THREE.Mesh(createLoftedGeometry(swirlRings, 12, true, true), hairMat);
    swirl.castShadow = true;
    hairGroup.add(swirl);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.02, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x88dcff })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.14;
    hairGroup.add(halo);

  // --- PICCOLO: Iconic white turban + two green Namekian antennae! ---
  } else if (style === 'PICCOLO') {
    const turbanMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.72 });
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.062, 8, 16), turbanMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 0.125;
    hairGroup.add(turban);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), turbanMat);
    cap.scale.set(1, 0.75, 1.05);
    cap.position.y = 0.145;
    hairGroup.add(cap);
    [-1, 1].forEach((side) => {
      const ant = new THREE.Mesh(createCurvedSpikeGeometry(0.16, 0.016, 0.016, side * 0.02, 0.06, 4), skinMat);
      ant.position.set(side * 0.048, 0.095, 0.132);
      ant.rotation.set(1.05, 0, side * -0.22);
      hairGroup.add(ant);
    });

  // --- FRIEZA: Glossy domed purple bio-plate + matching ear pods (tagged for 1st-3rd/Mecha form swaps!) ---
  } else if (style === 'FRIEZA') {
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x7b1fa2, roughness: 0.14, metalness: 0.25 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), domeMat);
    dome.position.set(0, 0.10, -0.01);
    dome.scale.set(0.95, 0.65, 1.12);
    dome.userData.isCapOrHat = true;
    hairGroup.add(dome);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), domeMat);
      ear.scale.set(0.45, 0.9, 0.9);
      ear.position.set(side * 0.145, 0.01, -0.01);
      ear.userData.isCapOrHat = true;
      hairGroup.add(ear);
    });

  // --- CELL: Split wing crown + glossy center crest (tagged for Imperfect/Semi-Perfect/Perfect swaps!) ---
  } else if (style === 'CELL') {
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.35, metalness: 0.25 });
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(createCurvedSpikeGeometry(0.32, 0.068, 0.046, side * 0.045, -0.04, 4), crownMat);
      wing.position.set(side * 0.088, 0.125, -0.01);
      wing.rotation.set(-0.22, 0, side * -0.28);
      wing.userData.isCapOrHat = true;
      hairGroup.add(wing);
    });
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.3, metalness: 0.3 })
    );
    crest.position.set(0, 0.145, 0.075);
    crest.userData.isCapOrHat = true;
    hairGroup.add(crest);

  // --- BUU / FAT_BUU / EVIL_BUU: Curved head tentacle ---
  } else if (style === 'BUU' || style === 'FAT_BUU' || style === 'EVIL_BUU') {
    const tLen = style === 'BUU' ? 0.50 : style === 'EVIL_BUU' ? 0.44 : 0.36;
    const tRad = style === 'EVIL_BUU' ? 0.044 : 0.056;
    const tentGeo = createCurvedSpikeGeometry(tLen, tRad, tRad, 0, style === 'BUU' ? -0.32 : -0.26, 6);
    const tent = new THREE.Mesh(tentGeo, skinMat);
    tent.position.set(0, 0.145, -0.02);
    tent.rotation.x = style === 'BUU' ? -0.45 : -0.38;
    tent.userData.isBaseBuuTentacle = true;
    hairGroup.add(tent);

  // --- BEERUS / DYSPO: Tall sculpted wide pointed cat/rabbit ears with pink inner triangles! ---
  } else if (style === 'BEERUS' || style === 'DYSPO') {
    const earH = style === 'DYSPO' ? 0.42 : 0.36;
    const innerMat = new THREE.MeshToonMaterial({ color: 0xe688b4, flatShading: true });
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(createCurvedSpikeGeometry(earH, 0.072, 0.042, side * 0.03, -0.03, 3), skinMat);
      ear.position.set(side * 0.095, 0.125, 0);
      ear.rotation.z = side * -0.24;
      hairGroup.add(ear);
      // Iconic pink inner ear facet visible from front!
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.038, earH * 0.72, 3), innerMat);
      inner.position.set(side * 0.126, 0.235, 0.032);
      inner.rotation.z = side * -0.26;
      inner.scale.set(1.0, 1.0, 0.32);
      hairGroup.add(inner);
      // Subtle gold ear ring on Beerus!
      if (style === 'BEERUS') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.024, 0.008, 6, 12),
          new THREE.MeshBasicMaterial({ color: 0xf2c428 })
        );
        ring.position.set(side * 0.145, 0.21, 0.01);
        ring.rotation.y = Math.PI / 2;
        hairGroup.add(ring);
      }
    });

  // --- HIT ---
  } else if (style === 'HIT') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x4527a0, roughness: 0.35 })
    );
    dome.scale.set(0.95, 1.15, 1.05);
    dome.position.set(0, 0.075, -0.01);
    hairGroup.add(dome);

  // --- TOPPO / NAPPA: Thick iconic mustaches! ---
  } else if (style === 'TOPPO') {
    [-1, 1].forEach((side) => {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.05), hairMat);
      stache.position.set(side * 0.085, -0.045, 0.145);
      stache.rotation.z = side * -0.25;
      hairGroup.add(stache);
    });
  } else if (style === 'NAPPA') {
    const stacheMat = new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.72 });
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.038), stacheMat);
    stache.position.set(0, -0.046, 0.148);
    hairGroup.add(stache);

  // --- KRILLIN: Bald + 6 classic monk incense dots proudly seated on forehead surface! ---
  } else if (style === 'KRILLIN') {
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x5c2f16 });
    [-0.036, 0, 0.036].forEach((dx) => {
      [0.056, 0.088].forEach((dy) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 8, 8), dotMat);
        // Forehead surface at y=0.068 is z ~ 0.164 (curved slightly back at outer columns)
        const zOff = dx === 0 ? 0.167 : 0.161;
        dot.position.set(dx, dy, zOff);
        dot.scale.set(1.0, 1.0, 0.55);
        hairGroup.add(dot);
      });
    });

  // --- ANDROID_16: Sculpted orange mohawk crest ---
  } else if (style === 'ANDROID_16') {
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.22, 0.25), hairMat);
    mohawk.position.set(0, 0.18, -0.01);
    hairGroup.add(mohawk);

  // --- DR_GERO: Orange Red Ribbon cap + flowing white mane ---
  } else if (style === 'DR_GERO') {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.165, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xd96820, roughness: 0.55 })
    );
    hat.position.set(0, 0.16, 0);
    hairGroup.add(hat);
    addSpike(0, 0.06, -0.09, -2.15, 0, 0, 0.36, 0.13, 0.06);

  // --- NEW FIGHTERS WITH CUSTOM HEADS / BALD / HELMETS / NON-HAIR SILHOUETTES ---
  } else if ([
    'JIREN', 'ROSHI', 'TIEN', 'KING_PICCOLO', 'OX_KING', 'ANDROID_8', 'CHIAOTZU',
    'KING_KAI', 'GREAT_APE', 'GULDO', 'KING_COLD', 'ANDROID_19', 'CELL_JR',
    'CHAMPA', 'VADOS', 'GRAND_PRIEST', 'FROST', 'BOTAMO', 'MAGETTA',
    'SAONEL', 'PILINA', 'RIBRIANNE', 'KAKUNSA', 'ROASIE', 'BERGAMO', 'LAVENDER',
    'BASIL', 'OMEGA_SHENRON', 'NUOVA_SHENRON', 'EIS_SHENRON', 'GENERAL_RILLDO',
    'LEDGIC', 'JANEMBA', 'LORD_SLUG', 'GARLIC_JR', 'PIKKON', 'COOLER', 'METAL_COOLER',
    'DODORIA', 'GINYU', 'BURTER'
  ].includes(style)) {
    // Head silhouette handled cleanly by attachSpeciesExtras!

  // --- TAILORED EXTENDED HAIRSTYLES (GT Goku SSJ4 lion mane, new roster, Ginyu Force, Zarbon, etc.) ---
  } else if (buildExtendedCharacterHair(style, styleIndex, { hairGroup, hairMat, addHairCap, addSpike, addBackSpikes })) {
    return;

  // --- FALLBACK ---
  } else {
    addHairCap(1.0, -0.024);
    addSpike(0.0, 0.15, -0.02, -0.22, 0, 0, 0.36, 0.108, 0.068, 0, -0.08);
    addSpike(0.09, 0.12, -0.02, -0.22, 0, -0.78, 0.32, 0.095, 0.06);
    addSpike(-0.09, 0.12, -0.02, -0.22, 0, 0.78, 0.32, 0.095, 0.06);
    addSpike(0.11, 0.05, -0.03, -0.28, 0, -1.25, 0.26, 0.08, 0.05);
    addSpike(-0.11, 0.05, -0.03, -0.28, 0, 1.25, 0.26, 0.08, 0.05);
    addBackSpikes(0.95);
    addSpike(-0.07, 0.15, 0.085, 2.48, -0.18, 0.18, 0.14, 0.044, 0.028);
    addSpike(0.07, 0.15, 0.085, 2.48, 0.18, -0.18, 0.14, 0.044, 0.028);
  }
}
