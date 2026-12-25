import * as THREE from 'three';
import {
  getFaceTexture,
  getSkinMuscleTexture,
  getClothTorsoTexture,
  getPantsTexture,
  getBeltTexture,
  getBootTexture,
  getHairTexture,
  FaceTextureOptions,
} from './CharacterTextures';

export interface LoftRing {
  y: number;
  rx: number;
  rz: number;
  ox?: number;
  oz?: number;
  /** Optional custom radial modulation: receives phi in [-PI, PI] (0 = +Z front) */
  mod?: (phi: number, rX: number, rZ: number) => [number, number];
}

// --- DBZ: KAKAROT / SPARKING! ZERO ANIME CEL-SHADING & INVERTED-HULL INK OUTLINES ---
let cachedToonGradient: THREE.DataTexture | null = null;
function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient) return cachedToonGradient;
  // Crisp 4-band sunlit anime ramp (clean cool shadow -> mid-tone -> bright base -> sharp highlight)
  const bands = new Uint8Array([122, 186, 238, 255]);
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

function attachAnimeOutline(mesh: THREE.Mesh, thickness = 0.011, colorHex = 0x100c16) {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMaterial(thickness, colorHex));
  outline.name = 'anime_outline';
  outline.castShadow = false;
  outline.receiveShadow = false;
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
 * Generates an iconic PS2/Tenkaichi curved diamond-section anime hair spike blade!
 * Origin is at the root base (0,0,0), growing along +Y and curving smoothly in X and Z.
 */
export function createCurvedSpikeGeometry(
  length: number,
  widthX: number,
  depthZ: number,
  curveX = 0,
  curveZ = 0,
  segments = 6,
  twist = 0
): THREE.BufferGeometry {
  const rings: number[][] = [];
  const uvs: number[] = [];
  const positions: number[] = [];
  const indices: number[] = [];
  const sides = 7; // Smooth sculpted anime blade cross-section (sleek curved DBZ hair lock)
  const stride = sides + 1;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0 = base, 1 = sharp tip
    // Swells slightly near root then tapers aggressively to razor point
    const profile = t < 0.25 ? 1.0 + t * 0.25 : Math.pow(1 - (t - 0.25) / 0.75, 0.85) * 1.06;
    const w = Math.max(0.002, widthX * profile);
    const d = Math.max(0.002, depthZ * profile);

    const cx = curveX * t * t;
    const cz = curveZ * t * t;
    const cy = length * t;

    // Slight banking twist along curve
    const ang = twist * t;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    const ringPts: number[] = [];
    for (let j = 0; j <= sides; j++) {
      const u = j / sides;
      const phi = (u - 0.5) * Math.PI * 2;
      // Slightly pinched blade edges along X for sharp anime silhouette
      const lx0 = Math.sin(phi) * w;
      const lz0 = Math.cos(phi) * d * (Math.cos(phi) > 0 ? 1.15 : 0.78);
      const lx = lx0 * ca - lz0 * sa;
      const lz = lx0 * sa + lz0 * ca;
      positions.push(cx + lx, cy, cz + lz);
      uvs.push(u, 1 - t);
      ringPts.push(0);
    }
    rings.push(ringPts);
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      // Outward winding going UP (i -> i+1 is +Y)
      indices.push(a, c, b, a, d, c);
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
 * Generates the chunky low-poly anime fist matching the reference turnaround front/side profile.
 */
export function createFistGeometry(size = 0.088): THREE.BufferGeometry {
  const rings: LoftRing[] = [
    { y: 0.0, rx: size * 0.62, rz: size * 0.58 }, // Wrist join
    { y: -0.025, rx: size * 0.92, rz: size * 0.88, oz: size * 0.08 }, // Back of hand / thumb base
    {
      y: -0.078,
      rx: size * 1.14,
      rz: size * 1.04,
      oz: size * 0.14,
      mod: (phi, rx, rz) => {
        // Boxier flat knuckle front
        const sx = Math.sin(phi);
        const cz = Math.cos(phi);
        const sq = 0.86;
        return [
          Math.sign(sx) * Math.pow(Math.abs(sx), sq) * rx,
          Math.sign(cz) * Math.pow(Math.abs(cz), sq) * rz,
        ];
      },
    },
    { y: -0.132, rx: size * 0.82, rz: size * 0.78, oz: size * 0.04 }, // Curled finger ridge
    { y: -0.162, rx: size * 0.34, rz: size * 0.34, oz: -size * 0.04 }, // Iconic diamond lower fist tip
  ];
  return createLoftedGeometry(rings, 11, true, true);
}

/**
 * Generates the sculpted martial-arts boot foot wedge sitting flush at y = -0.50 (shin local).
 */
export function createBootFootGeometry(bootYBottom = -0.50): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 3 vertical slices (ankle cuff top -> mid instep -> flat sole) x 8 radial points
  const slices = [
    { y: bootYBottom + 0.115, rx: 0.074, rzBack: 0.072, rzFront: 0.092 },
    { y: bootYBottom + 0.056, rx: 0.086, rzBack: 0.086, rzFront: 0.185 },
    { y: bootYBottom + 0.018, rx: 0.094, rzBack: 0.092, rzFront: 0.215 },
    { y: bootYBottom, rx: 0.094, rzBack: 0.092, rzFront: 0.215 },
  ];
  const segs = 12;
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
  const sx = isFat ? 1.32 : 1.0;
  const sz = isFat ? 1.25 : 1.0;
  const rings: LoftRing[] = [
    { y: 0.165, rx: 0.075 * sx, rz: 0.088 * sz, oz: -0.01 }, // Crown top
    { y: 0.125, rx: 0.128 * sx, rz: 0.138 * sz, oz: -0.008 }, // Upper forehead
    { y: 0.068, rx: 0.138 * sx, rz: 0.148 * sz, oz: 0.005 }, // Brow line
    {
      y: 0.005,
      rx: 0.130 * sx,
      rz: 0.140 * sz,
      oz: 0.012,
      mod: (phi, rx, rz) => {
        const s = Math.sin(phi);
        const c = Math.cos(phi);
        // Subtle flattened anime cheek plane in front
        const flatZ = c > 0.3 ? Math.pow(c, 0.72) * rz * 0.96 : c * rz;
        return [s * rx, flatZ];
      },
    },
    {
      y: -0.065,
      rx: 0.104 * sx,
      rz: 0.122 * sz,
      oz: 0.018,
      mod: (phi, rx, rz) => {
        const s = Math.sin(phi);
        const c = Math.cos(phi);
        // Taper cheeks smoothly toward forward jaw
        const jawX = s * rx * (c > 0 ? 0.90 : 0.95);
        const jawZ = c > 0 ? c * rz * 1.05 : c * rz * 0.85;
        return [jawX, jawZ];
      },
    },
    {
      y: -0.118,
      rx: 0.056 * sx,
      rz: 0.082 * sz,
      oz: 0.036, // Pointed angular anime chin!
    },
    { y: -0.140, rx: 0.022 * sx, rz: 0.030 * sz, oz: 0.042 }, // Chin tip
  ];
  return createLoftedGeometry(rings, 12, true, true, true);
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
      cfg.skinColor = 0xecc0a2;
      cfg.clothColor = 0xec6610; // Vibrant Tenkaichi orange
      cfg.secColor = 0x1a376c;   // Deep navy-blue undershirt
      cfg.beltColor = 0x1a376c;
      cfg.wristColor = 0x1a376c;
      cfg.bootColor = 0x1c3464;
      cfg.bootStripeColor = 0xc52c52;
      cfg.bootTrimColor = 0xc52c52;
      cfg.bootRopeColor = 0xcab99a;
      cfg.sleeveColor = 0x1a376c;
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
      cfg.skinColor = 0xe8b999;
      cfg.clothColor = 0x202226;
      cfg.secColor = 0x388820;
      cfg.beltColor = 0x388820;
      cfg.wristColor = 0x222228;
      cfg.bootColor = 0x26262d;
      cfg.bootStripeColor = 0x55a830;
      cfg.bootTrimColor = 0x993030;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.isWideBody = true;
      cfg.outfitType = 'ARMOR';
      break;
    case 'FRIEZA':
      cfg.skinColor = 0xf0eef5;
      cfg.clothColor = 0xf0eef5;
      cfg.secColor = 0x7b1fa2;
      cfg.beltColor = 0x7b1fa2;
      cfg.wristColor = 0x7b1fa2;
      cfg.bootColor = 0xf0eef5;
      cfg.bootStripeColor = 0x7b1fa2;
      cfg.bootTrimColor = 0x7b1fa2;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'BIO';
      cfg.eyeStyle = 'SMIRK_EVIL';
      cfg.defaultIrisHex = 0xc81838;
      break;
    case 'CELL':
      cfg.skinColor = 0x7bc96f;
      cfg.clothColor = 0x246b24;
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
      cfg.eyeStyle = 'SMIRK_EVIL';
      cfg.defaultIrisHex = 0xdc4080;
      break;
    case 'BUU':
    case 'FAT_BUU':
      cfg.skinColor = 0xf48fb1;
      cfg.clothColor = 0xf4f4f6;
      cfg.secColor = 0x1c1c22;
      cfg.beltColor = 0x1c1c22;
      cfg.wristColor = 0x1c1c22;
      cfg.gloveColor = style === 'FAT_BUU' ? 0xf5d020 : null;
      cfg.bootColor = style === 'FAT_BUU' ? 0xf5d020 : 0x24242a;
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
      cfg.skinColor = 0x8e6ec8;
      cfg.clothColor = 0x1b1f2e;
      cfg.secColor = 0x3b82c4;
      cfg.beltColor = 0xd4a428;
      cfg.wristColor = 0xd4a428;
      cfg.bootColor = 0x1b1f2e;
      cfg.bootStripeColor = 0xd4a428;
      cfg.bootTrimColor = 0xd4a428;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isBareChest = true;
      cfg.outfitType = 'BIO';
      cfg.defaultIrisHex = 0xe8b820;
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
      cfg.skinColor = 0x2d4888;
      cfg.clothColor = 0x721c2c;
      cfg.secColor = 0xeeeef2;
      cfg.beltColor = 0xeeeef2;
      cfg.wristColor = 0x721c2c;
      cfg.bootColor = 0x222634;
      cfg.bootStripeColor = null;
      cfg.bootTrimColor = null;
      cfg.bootRopeColor = null;
      cfg.sleeveColor = null;
      cfg.isWideBody = true;
      cfg.outfitType = 'ROBE';
      cfg.defaultIrisHex = 0xf5d020;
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
  }), 0.24, 0xfff3e0);

  const skinPlainMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.skinColor,
    gradientMap: toonGrad,
  }), 0.22, 0xfff3e0);

  const skinNeckMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: skinNeckTex,
    gradientMap: toonGrad,
  }), 0.22, 0xfff3e0);

  const skinTorsoMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: skinTorsoTex,
    gradientMap: toonGrad,
  }), 0.24, 0xfff3e0);

  const faceMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: getFaceTexture({
      skinHex: cfg.skinColor,
      browHex: baseHairColor,
      irisHex: cfg.defaultIrisHex ?? 0x141418,
      eyeStyle: cfg.eyeStyle ?? 'DEFAULT',
      cheekMark: cfg.cheekMark,
    }),
    gradientMap: toonGrad,
  }), 0.14, 0xfff6ea);

  const clothTorsoMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: torsoClothTex,
    gradientMap: toonGrad,
  }), 0.30, 0xf0f8ff);

  const pantsMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: pantsClothTex,
    gradientMap: toonGrad,
  }), 0.32, 0xf4faff);

  const secMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.secColor,
    gradientMap: toonGrad,
  }), 0.26, 0xe8f4ff);

  const beltMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: beltTex,
    gradientMap: toonGrad,
  }), 0.26, 0xeef6ff);

  const wristMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.wristColor,
    gradientMap: toonGrad,
  }), 0.26, 0xeef6ff);

  const bootMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: bootTex,
    gradientMap: toonGrad,
  }), 0.24, 0xe8f4ff);

  const bootFootMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: cfg.bootColor,
    gradientMap: toonGrad,
  }), 0.22, 0xe8f4ff);

  const hairMat = applyAnimeRimLight(new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: hairTex,
    gradientMap: toonGrad,
  }), 0.36, 0xffffff);

  const wide = cfg.isWideBody ? 1.24 : cfg.isFemale ? 0.86 : 1.0;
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
      : (style === 'BUU' || style === 'FAT_BUU')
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
  if (cfg.outfitType === 'GI' && style !== 'FAT_BUU' && style !== 'BUU') {
    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.042), beltMat);
    tieKnot.position.set(0, 0.152, 0.128 * wide * fat);
    tieKnot.rotation.z = 0.22;
    attachAnimeOutline(tieKnot, 0.006);
    hips.add(tieKnot);

    [-1, 1].forEach((s) => {
      const tailShape = new THREE.Shape();
      tailShape.moveTo(-0.022, 0);
      tailShape.lineTo(0.022, 0);
      tailShape.lineTo(0.032 * s + 0.012, -0.22);
      tailShape.lineTo(0.032 * s - 0.018, -0.20);
      tailShape.closePath();
      const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.016, bevelEnabled: false });
      const tail = new THREE.Mesh(tailGeo, beltMat);
      tail.position.set(s * 0.038, 0.14, 0.132 * wide * fat);
      tail.rotation.set(0.22, s * 0.28, s * 0.18);
      attachAnimeOutline(tail, 0.005);
      hips.add(tail);
    });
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
    if (!cfg.isBareChest && style !== 'FAT_BUU') {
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
      chest.add(vNeckMesh);

      // Raised orange lapel collar trim edges framing the V-opening (classic Tenkaichi read!)
      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.30, 0.036), clothTorsoMat);
        lapel.position.set(side * 0.074 * wide, 0.205, 0.162 * wide * fat);
        lapel.rotation.z = side * -0.40;
        lapel.rotation.x = -0.06;
        chest.add(lapel);
      });
    }

    // Iconic stiff flared sleeveless orange Gi shoulder flaps (wing silhouette from reference!)
    if (style !== 'FAT_BUU' && style !== 'BUU' && !cfg.isLongSleeve) {
      const lFlap = new THREE.Mesh(createGiShoulderFlap(-1), clothTorsoMat);
      lFlap.position.set(-0.168 * wide, 0.285, 0);
      lFlap.castShadow = true;
      attachAnimeOutline(lFlap, 0.008);
      chest.add(lFlap);

      const rFlap = new THREE.Mesh(createGiShoulderFlap(1), clothTorsoMat);
      rFlap.position.set(0.168 * wide, 0.285, 0);
      rFlap.castShadow = true;
      attachAnimeOutline(rFlap, 0.008);
      chest.add(rFlap);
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
    // Metamoran cropped black vest with puffy gold/orange croissant shoulder rolls & neck collar!
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.65 });
    const rollMat = new THREE.MeshStandardMaterial({ color: 0xf4a018, roughness: 0.55 });
    const vestRings: LoftRing[] = [
      { y: 0.34, rx: 0.245 * wide, rz: 0.145 * wide },
      { y: 0.19, rx: 0.238 * wide, rz: 0.155 * wide },
    ];
    chest.add(new THREE.Mesh(createLoftedGeometry(vestRings, 10, false, true), vestMat));
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.056, 8, 14), rollMat);
      pad.position.set(side * 0.21 * wide, 0.28, 0.01);
      pad.rotation.y = Math.PI / 2;
      chest.add(pad);
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.036, 7, 14), rollMat);
    collar.position.set(0, 0.35, 0.01);
    collar.rotation.x = Math.PI / 2;
    chest.add(collar);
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
  if (cfg.outfitType === 'GI' && !cfg.isBareChest && style !== 'FAT_BUU') {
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

  // Sculpted pointed anime nose (matches crisp side-profile turnaround!)
  if (!cfg.isFatBody && style !== 'JIREN') {
    const nose = new THREE.Mesh(createAnimeNoseGeometry(), skinPlainMat);
    nose.position.set(0, -0.025, 0.128);
    head.add(nose);
  }

  // Sculpted low-poly Ears angled outward on both sides
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.078, 0.052), skinPlainMat);
    ear.position.set(side * 0.132 * (cfg.isFatBody ? 1.25 : 1), -0.012, -0.01);
    ear.rotation.z = side * -0.22;
    ear.rotation.y = side * 0.35;
    head.add(ear);
  });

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

    const upperArmMat = cfg.isLongSleeve ? clothTorsoMat : skinMat;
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

    // Iconic navy-blue fabric wristband wrapping lower forearm!
    if (style !== 'VEGETA' && cfg.outfitType !== 'BIO') {
      const bandRings: LoftRing[] = [
        { y: -0.158, rx: 0.068 * wide * fat, rz: 0.068 * wide * fat },
        { y: -0.258, rx: 0.059 * wide * fat, rz: 0.059 * wide * fat },
      ];
      const band = new THREE.Mesh(createLoftedGeometry(bandRings, 12, true, true), wristMat);
      band.castShadow = true;
      attachAnimeOutline(band, 0.008);
      lowerJoint.add(band);
    } else if (style === 'VEGETA' || style === 'JIREN' || style === 'TOPPO' || style === 'DYSPO' || style === 'VEGITO') {
      // Crisp gauntlet glove cuff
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

    // Chunky sculpted anime fist with crisp cel outline!
    const handMat = cfg.gloveColor !== null
      ? new THREE.MeshToonMaterial({ color: cfg.gloveColor, gradientMap: toonGrad })
      : skinPlainMat;
    const fist = new THREE.Mesh(createFistGeometry(0.088 * (cfg.isWideBody ? 1.15 : 1)), handMat);
    fist.position.y = -0.255;
    fist.castShadow = true;
    attachAnimeOutline(fist, 0.009);
    lowerJoint.add(fist);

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

    // Upper Leg (thigh): starts snug at hip skirt, billows wide outward with deep sculptural folds!
    const thighRings: LoftRing[] = [
      { y: 0.06, rx: 0.118 * wide * fat, rz: 0.120 * wide * fat },
      { y: -0.09, rx: 0.132 * wide * fat * flare, rz: 0.136 * wide * fat * flare, ox: side * 0.018, mod: !isTight ? pantFoldMod(0.085, 0.6) : undefined },
      { y: -0.26, rx: 0.158 * wide * fat * flare, rz: 0.160 * wide * fat * flare, ox: side * 0.036, mod: !isTight ? pantFoldMod(0.115, 1.35) : undefined },
      { y: -0.44, rx: 0.168 * wide * fat * flare, rz: 0.170 * wide * fat * flare, ox: side * 0.040, mod: !isTight ? pantFoldMod(0.105, 2.0) : undefined }, // Sculpted wide baggy knee!
    ];
    const legMat = (style === 'FRIEZA' || style === 'CELL' || style === 'BEERUS')
      ? skinPlainMat
      : pelvisMat;

    const upperLeg = new THREE.Mesh(createLoftedGeometry(thighRings, 18, true, true), legMat);
    upperLeg.castShadow = true;
    upperLeg.receiveShadow = true;
    attachAnimeOutline(upperLeg, 0.011);
    joint.add(upperLeg);

    // Lower Leg / Shin (pivot at knee y = -0.44 -> world y = 0.50!)
    const lowerJoint = new THREE.Group();
    lowerJoint.position.set(side * 0.040, -0.44, 0);
    joint.add(lowerJoint);

    if (!isTight) {
      // Iconic Kakarot billowing lower gi pants overhanging sharply above the tight boot cuff!
      const calfRings: LoftRing[] = [
        { y: 0.03, rx: 0.162 * wide * fat, rz: 0.166 * wide * fat, oz: -0.008, mod: pantFoldMod(0.10, 1.7) },
        { y: -0.09, rx: 0.176 * wide * fat, rz: 0.184 * wide * fat, oz: -0.026, mod: pantFoldMod(0.125, 0.9) }, // Dramatic pleated rear billow!
        { y: -0.185, rx: 0.162 * wide * fat, rz: 0.166 * wide * fat, oz: -0.020, mod: pantFoldMod(0.11, 2.4) }, // Crisp overhang cuff!
        { y: -0.245, rx: 0.088 * wide * fat, rz: 0.088 * wide * fat },                                         // Snug tuck inside boot top!
      ];
      const calfPants = new THREE.Mesh(createLoftedGeometry(calfRings, 18, true, true), legMat);
      calfPants.castShadow = true;
      calfPants.receiveShadow = true;
      attachAnimeOutline(calfPants, 0.011);
      lowerJoint.add(calfPants);
    } else {
      const tightRings: LoftRing[] = [
        { y: 0.02, rx: 0.102 * wide * fat, rz: 0.105 * wide * fat },
        { y: -0.245, rx: 0.082 * wide * fat, rz: 0.082 * wide * fat },
      ];
      const calf = new THREE.Mesh(createLoftedGeometry(tightRings, 12, true, true), legMat);
      calf.castShadow = true;
      attachAnimeOutline(calf, 0.010);
      lowerJoint.add(calf);
    }

    // Boot shaft (y = -0.22 down to -0.40) with painted front red stripe & top red trim!
    const isBareFeet = cfg.outfitType === 'BIO' && ['FRIEZA', 'CELL', 'BEERUS'].includes(style);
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
        { y: 0.19 * scaleY, rx: 0.112, rz: 0.125, oz: offsetZ - 0.01 },
        { y: 0.13 * scaleY, rx: 0.148, rz: 0.162, oz: offsetZ - 0.014 },
        { y: 0.04, rx: 0.144, rz: 0.156, oz: offsetZ - 0.024 },
        { y: -0.06, rx: 0.115, rz: 0.118, oz: offsetZ - 0.062 },
      ],
      14,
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
    addHairCap(1.0, -0.024);

    if (styleIndex === 0) {
      // Iconic Base Goku / Goten asymmetric sweeping crown!
      addSpike(-0.02, 0.14, 0.00, -0.22, 0.08, -0.18, 0.34, 0.105, 0.065, 0.13, -0.08);
      addSpike(0.03, 0.12, -0.05, -0.58, -0.12, -0.08, 0.30, 0.098, 0.062, 0.07, -0.10);

      // Left side (+X): 3 dramatic fan spikes
      addSpike(0.09, 0.12, -0.01, -0.12, 0.0, -0.82, 0.35, 0.102, 0.065, 0.05, -0.05);
      addSpike(0.11, 0.06, -0.03, -0.15, 0.0, -1.24, 0.31, 0.088, 0.056, 0.04, -0.06);
      addSpike(0.11, -0.005, -0.04, -0.10, 0.0, -1.62, 0.22, 0.068, 0.046, 0.0, -0.04);

      // Right side (-X): 3 sweeping jagged fan spikes
      addSpike(-0.09, 0.11, -0.02, -0.10, 0.0, 0.92, 0.30, 0.096, 0.062, -0.04, -0.04);
      addSpike(-0.11, 0.05, -0.03, -0.12, 0.0, 1.38, 0.28, 0.082, 0.052, -0.02, -0.05);
      addSpike(-0.10, -0.01, -0.04, -0.08, 0.0, 1.72, 0.20, 0.064, 0.044, 0.0, -0.04);

      addBackSpikes(1.0);

      // Iconic Goku forehead bangs framing eyebrows
      addSpike(-0.085, 0.145, 0.085, 2.38, -0.25, 0.22, 0.145, 0.046, 0.032, -0.02, 0.02);
      addSpike(-0.026, 0.152, 0.112, 2.52, -0.08, 0.08, 0.118, 0.044, 0.028, -0.01, 0.01);
      addSpike(0.038, 0.152, 0.110, 2.50, 0.12, -0.14, 0.126, 0.044, 0.028, 0.01, 0.01);
      addSpike(0.092, 0.142, 0.082, 2.34, 0.28, -0.26, 0.148, 0.046, 0.032, 0.02, 0.02);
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

  // --- FRIEZA: Glossy domed purple bio-plate + matching ear pods ---
  } else if (style === 'FRIEZA') {
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x7b1fa2, roughness: 0.14, metalness: 0.25 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), domeMat);
    dome.position.set(0, 0.10, -0.01);
    dome.scale.set(0.95, 0.65, 1.12);
    hairGroup.add(dome);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), domeMat);
      ear.scale.set(0.45, 0.9, 0.9);
      ear.position.set(side * 0.145, 0.01, -0.01);
      hairGroup.add(ear);
    });

  // --- CELL: Split wing crown + glossy center crest ---
  } else if (style === 'CELL') {
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.35, metalness: 0.25 });
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(createCurvedSpikeGeometry(0.32, 0.068, 0.046, side * 0.045, -0.04, 4), crownMat);
      wing.position.set(side * 0.088, 0.125, -0.01);
      wing.rotation.set(-0.22, 0, side * -0.28);
      hairGroup.add(wing);
    });
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.3, metalness: 0.3 })
    );
    crest.position.set(0, 0.145, 0.075);
    hairGroup.add(crest);

  // --- BUU / FAT_BUU: Curved pink head tentacle ---
  } else if (style === 'BUU' || style === 'FAT_BUU') {
    const tentGeo = createCurvedSpikeGeometry(0.38, 0.055, 0.055, 0, -0.24, 5);
    const tent = new THREE.Mesh(tentGeo, skinMat);
    tent.position.set(0, 0.15, -0.02);
    tent.rotation.x = -0.35;
    hairGroup.add(tent);

  // --- BEERUS / DYSPO: Long sculpted upright pointed ears ---
  } else if (style === 'BEERUS' || style === 'DYSPO') {
    const earH = style === 'DYSPO' ? 0.38 : 0.30;
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(createCurvedSpikeGeometry(earH, 0.055, 0.036, side * 0.03, -0.04, 3), skinMat);
      ear.position.set(side * 0.095, 0.14, 0);
      ear.rotation.z = side * -0.22;
      hairGroup.add(ear);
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

  // --- KRILLIN: Bald + 6 classic monk incense dots on forehead! ---
  } else if (style === 'KRILLIN') {
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x6b3a24 });
    [-0.034, 0, 0.034].forEach((dx) => {
      [0.058, 0.086].forEach((dy) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), dotMat);
        dot.position.set(dx, dy, 0.139);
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

  // --- FALLBACK (Granolah, Moro, etc.) ---
  } else if (!['JIREN'].includes(style)) {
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
