import * as THREE from 'three';

// ---------------------------------------------------------------------------
// DBZ: KAKAROT-STYLE RAZOR-SHARP LAYERED FLAME CROWN AURA SHADERS
// ---------------------------------------------------------------------------

// 1. Razor-sharp flame blade shader (sharp serrated alpha, saturated outer edge, hot core)
const BLADE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSpeed;
  attribute float aSeed;
  varying vec2 vUv;
  varying float vSeed;
  varying vec3 vViewPos;
  varying vec3 vBodyCenter;

  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec3 pos = position;

    float h = uv.y;
    float flutter = sin(uTime * (15.0 * uSpeed) + aSeed * 19.3 + h * 4.5);
    float whip = cos(uTime * (11.5 * uSpeed) + aSeed * 13.7 + h * 3.0);

    pos.x += flutter * (0.04 + 0.13 * h * h) * max(0.35, uIntensity);
    pos.z += whip * (0.04 + 0.11 * h * h) * max(0.35, uIntensity);
    pos.y += (0.05 + 0.16 * h) * sin(uTime * (18.0 * uSpeed) + aSeed * 27.1) * max(0.25, uIntensity);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = mvPos.xyz;
    // Track fighter torso center at matching vertical height in view space so we never obscure the character!
    vBodyCenter = (modelViewMatrix * vec4(0.0, clamp(pos.y, 0.25, 2.05), 0.0, 1.0)).xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BLADE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSpeed;
  uniform vec3 uColorEdge;
  uniform vec3 uColorMid;
  uniform vec3 uColorCore;
  uniform float uEdgeMode;
  varying vec2 vUv;
  varying float vSeed;
  varying vec3 vViewPos;
  varying vec3 vBodyCenter;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uIntensity <= 0.008) discard;

    float x = abs(vUv.x * 2.0 - 1.0);
    float y = vUv.y;

    float n1 = noise(vec2(vUv.x * 6.0 + vSeed * 11.0, y * 4.5 - uTime * (4.2 * uSpeed)));
    float n2 = noise(vec2(vUv.x * 12.0 + vSeed * 5.0, y * 8.0 - uTime * (6.8 * uSpeed)));
    float streak = n1 * 0.6 + n2 * 0.4;

    float teeth = (n2 - 0.5) * 0.34 * (1.0 - y * 0.4);
    float halfWidth = pow(max(0.0, 1.0 - y), 0.72) + teeth;
    float shape = 1.0 - smoothstep(halfWidth - 0.10, halfWidth + 0.02, x);

    float botFade = smoothstep(0.0, 0.12, y);
    float tipFade = smoothstep(1.0, 0.85, y);

    // Kakarot Character Visibility Window:
    // Carve a crisp transparent halo right over the fighter's sightline so back, hair & baggy gi stay 100% readable!
    float distSpine = length(vViewPos.xy - vBodyCenter.xy);
    float inFront = smoothstep(-0.12, 0.25, vViewPos.z - vBodyCenter.z);
    float frontCutout = mix(0.05, 1.0, smoothstep(0.42, 1.02, distSpine));
    float backSoften  = mix(0.32, 1.0, smoothstep(0.38, 0.96, distSpine));
    float bodyWindow  = mix(backSoften, frontCutout, inFront);

    float mask = shape * botFade * tipFade * bodyWindow;
    if (mask < 0.03) discard;

    float edgeBand = clamp(x / max(0.08, halfWidth), 0.0, 1.0);
    float rim = smoothstep(0.52, 0.90, edgeBand + (1.0 - y) * -0.18 + (streak - 0.5) * 0.25);
    float core = (1.0 - smoothstep(0.0, 0.58, edgeBand)) * (1.0 - y * 0.65);

    vec3 col;
    float alpha;
    if (uEdgeMode > 0.5) {
      col = mix(uColorMid, uColorEdge, rim);
      col = mix(col, uColorCore, core * 0.40);
      float razorRim = smoothstep(0.76, 0.95, edgeBand);
      col = mix(col, uColorEdge * 0.92, razorRim * 0.72);
      alpha = mask * (0.36 + streak * 0.30 + rim * 0.30) * clamp(uIntensity, 0.0, 0.92);
    } else {
      col = mix(uColorMid, uColorCore, clamp(core * 0.80 + streak * 0.42 + (1.0 - y) * 0.20, 0.0, 1.0));
      alpha = mask * (0.28 + core * 0.32 + streak * 0.20) * clamp(uIntensity, 0.0, 0.92);
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
  }
`;

// 2. Cupped U-Bowl Energy Cradle hugging underneath the hovering fighter's knees & boots
const BOWL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float swell = 1.0 + sin(uTime * 16.0 + uv.y * 8.0) * 0.03 * max(0.25, uIntensity);
    pos.xz *= swell;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOWL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorEdge;
  uniform vec3 uColorCore;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uIntensity <= 0.01) discard;
    float ang = vUv.x * 6.2831853;
    float h = vUv.y; // 0 bottom pole -> 1 upper cupped rim

    // Swirling vortex streaks wrapping tightly under the fighter's boots!
    float swirl = noise(vec2(cos(ang) * 2.8 + h * 3.5 + uTime * 3.2, h * 6.0 - uTime * 4.5));
    float streaks = noise(vec2(sin(ang) * 4.0 - uTime * 4.0, h * 8.0 - uTime * 6.2));
    float wave = swirl * 0.55 + streaks * 0.45;

    // Bright cupped silhouette edge + soft hole right behind the fighter's center
    float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
    float rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 1.35);

    // Keep the bowl cradle hugging beneath the boots & knees without blocking the torso/gi!
    float bottomFill = smoothstep(0.46, 0.04, h);
    float topFade = smoothstep(0.95, 0.48, h);
    float centerSeeThrough = smoothstep(0.18, 0.72, 1.0 - ndv);

    vec3 col = mix(uColorEdge, uColorCore, clamp(bottomFill * 0.72 + wave * 0.42 + rim * 0.25, 0.0, 1.0));
    float alpha = (rim * 0.68 + bottomFill * 0.48 + wave * 0.26) * topFade * (0.28 + centerSeeThrough * 0.72) * clamp(uIntensity, 0.0, 0.85);
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.74));
  }
`;

// 3. Swirling Wind / Water Wake Ring flat underneath the hovering fighter
const WAKE_RING_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uIntensity <= 0.01) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float ang = atan(p.y, p.x);

    // Sweeping white crescent wind arcs orbiting underneath!
    float arc1 = smoothstep(0.11, 0.02, abs(r - (0.58 + sin(ang * 2.0 + uTime * 3.8) * 0.05)));
    float arc2 = smoothstep(0.08, 0.015, abs(r - (0.78 + cos(ang * 3.0 - uTime * 4.2) * 0.04)));
    float ripple = smoothstep(0.14, 0.0, abs(fract(r * 2.4 - uTime * 1.9) - 0.5));
    float breakMask1 = smoothstep(0.25, 0.72, noise(vec2(ang * 1.8 - uTime * 2.6, r * 4.0)));
    float breakMask2 = smoothstep(0.32, 0.78, noise(vec2(ang * 2.4 + uTime * 3.1, r * 3.5 + 3.0)));

    float edgeFade = smoothstep(1.0, 0.72, r) * smoothstep(0.08, 0.25, r);
    float windAlpha = (arc1 * breakMask1 * 0.88 + arc2 * breakMask2 * 0.70 + ripple * 0.34) * edgeFade;

    // Subtle dark blue air-pressure depression right underneath center!
    float centerShadow = smoothstep(0.50, 0.08, r) * 0.28 * uIntensity;
    vec3 col = mix(vec3(0.04, 0.16, 0.38), mix(uColor, vec3(1.0), 0.78), clamp(windAlpha * 1.6, 0.0, 1.0));
    float alpha = clamp(max(windAlpha * uIntensity, centerShadow), 0.0, 0.90);
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

// 4. Supersonic Dragon Dash Mach Cone shader
const DASH_CONE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorOuter;
  uniform vec3 uColorCore;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(41.1, 289.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uIntensity <= 0.01) discard;
    float ang = vUv.x * 6.2831853;
    float n = noise(vec2(cos(ang) * 5.0 + sin(ang) * 3.0, vUv.y * 5.5 + uTime * 16.0));
    float tip = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 1.2);
    float streak = smoothstep(0.32, 0.85, n + rim * 0.55);
    float alpha = clamp(streak * tip * uIntensity * 0.9, 0.0, 0.92);
    if (alpha < 0.02) discard;
    vec3 col = mix(uColorOuter, uColorCore, rim * 0.55 + n * 0.45);
    gl_FragColor = vec4(col * 1.4, alpha);
  }
`;

// ---------------------------------------------------------------------------
// GEOMETRY BUILDERS
// ---------------------------------------------------------------------------

/**
 * Builds a single razor-sharp curved flame blade extending from y=0 upward to height h,
 * curving gracefully outward around the fighter's waist then curling slightly inward to a needle tip!
 */
function createFlameCrownGeometry(
  count: number,
  baseRadius: number,
  bellyBulge: number,
  minHeight: number,
  maxHeight: number,
  bladeWidth: number,
  tiltOut: number
): THREE.BufferGeometry {
  const segsY = 6;
  const vertsPerBlade = (segsY + 1) * 2;
  const trisPerBlade = segsY * 2;
  const positions = new Float32Array(count * vertsPerBlade * 3);
  const uvs = new Float32Array(count * vertsPerBlade * 2);
  const seeds = new Float32Array(count * vertsPerBlade);
  const indices: number[] = [];

  for (let b = 0; b < count; b++) {
    const seed = (b * 0.6180339887) % 1;
    const baseAng = (b / count) * Math.PI * 2 + (Math.sin(b * 7.3) * 0.12);
    // Dramatic tall rear-center peak + flared side wings matching Kakarot silhouette!
    const rearBoost = Math.pow(Math.max(0, -Math.sin(baseAng)), 2.2) * 0.35;
    const h = minHeight + (maxHeight - minHeight) * (0.35 + 0.65 * Math.abs(Math.sin(b * 3.17 + 0.7))) + rearBoost;
    const w = bladeWidth * (0.76 + 0.52 * Math.abs(Math.cos(b * 2.41)));

    const cosA = Math.cos(baseAng);
    const sinA = Math.sin(baseAng);
    // Tangent vector around cylinder so each blade faces outward radially
    const tanX = -sinA;
    const tanZ = cosA;

    const vBase = b * vertsPerBlade;
    for (let s = 0; s <= segsY; s++) {
      const t = s / segsY;
      // Iconic Kakarot teardrop curve: snug at bottom U-bowl -> wide belly -> inward needle tip!
      const bulge = Math.sin(t * Math.PI * 0.85) * bellyBulge + t * tiltOut - t * t * (tiltOut * 0.85);
      const r = baseRadius + bulge;
      const y = t * h;
      // Taper blade width sharply toward the spike tip
      const curW = w * Math.pow(1.0 - t * 0.82, 0.85);

      const cx = cosA * r;
      const cz = sinA * r;

      const idxL = vBase + s * 2;
      const idxR = idxL + 1;

      positions[idxL * 3] = cx - tanX * curW * 0.5;
      positions[idxL * 3 + 1] = y;
      positions[idxL * 3 + 2] = cz - tanZ * curW * 0.5;

      positions[idxR * 3] = cx + tanX * curW * 0.5;
      positions[idxR * 3 + 1] = y;
      positions[idxR * 3 + 2] = cz + tanZ * curW * 0.5;

      uvs[idxL * 2] = 0;
      uvs[idxL * 2 + 1] = t;
      uvs[idxR * 2] = 1;
      uvs[idxR * 2 + 1] = t;

      seeds[idxL] = seed;
      seeds[idxR] = seed;
    }

    for (let s = 0; s < segsY; s++) {
      const i0 = vBase + s * 2;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      const i3 = i0 + 3;
      indices.push(i0, i1, i2, i1, i3, i2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cupped U-shaped energy cradle curving tightly under the fighter's bent legs & feet!
 */
function createUBowlGeometry(): THREE.LatheGeometry {
  // Compact cupped cradle sitting cleanly beneath knees & boots so the torso stays wide open
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.05, -0.32),
    new THREE.Vector2(0.58, -0.24),
    new THREE.Vector2(1.02, 0.02),
    new THREE.Vector2(1.24, 0.34),
    new THREE.Vector2(1.28, 0.66),
    new THREE.Vector2(1.18, 0.92),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

function createDashConeGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.04, 1.9),
    new THREE.Vector2(0.55, 1.25),
    new THREE.Vector2(0.95, 0.35),
    new THREE.Vector2(1.08, -0.75),
    new THREE.Vector2(0.92, -1.95),
    new THREE.Vector2(0.52, -3.25),
    new THREE.Vector2(0.05, -4.4),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateX(Math.PI / 2);
  return geo;
}

interface KakarotPalette {
  edge: number;
  mid: number;
  core: number;
  streak: number;
  showDiagonalStreaks: boolean;
  isDualBlueRed?: boolean;
}

const SSB_KK_OUTER_EDGE = new THREE.Color(0xff1026);
const SSB_KK_OUTER_MID = new THREE.Color(0xff3852);
const SSB_KK_OUTER_CORE = new THREE.Color(0xb818ff);
const SSB_KK_MIX_EDGE = new THREE.Color(0xa620ff);
const SSB_KK_MIX_MID = new THREE.Color(0xff288c);
const SSB_KK_MIX_CORE = new THREE.Color(0x38dcff);
const SSB_KK_INNER_EDGE = new THREE.Color(0x00b8ff);
const SSB_KK_INNER_MID = new THREE.Color(0x45e8ff);
const SSB_KK_INNER_CORE = new THREE.Color(0xf0feff);
const SSB_KK_RED_BLEND = new THREE.Color(0xff2244);
const SSB_KK_LIGHT_RED = new THREE.Color(0xff1e3c);

function resolveAuraPalette(baseHex: number, formName: string): KakarotPalette {
  const fn = formName.toUpperCase();
  if (fn.includes('SSG') || fn.includes('GOD') && !fn.includes('BLUE') && !fn.includes('SSB')) {
    // Panel 3: Iconic fiery orange-red jagged crown + pale pinkish-white core + crimson diagonal speed streaks!
    return { edge: 0xff6a00, mid: 0xff3b52, core: 0xfff0f2, streak: 0xc81e14, showDiagonalStreaks: true };
  }
  if ((fn.includes('SSB') || fn.includes('BLUE')) && (fn.includes('KK') || fn.includes('KAIOKEN'))) {
    // Super Saiyan Blue Kaioken: Outer crimson-red Kaioken + magenta/violet blend + inner electric cyan-blue SSB!
    return { edge: 0xff1128, mid: 0xb026ff, core: 0x3ce8ff, streak: 0xff1e42, showDiagonalStreaks: true, isDualBlueRed: true };
  }
  if (fn.includes('KAIOKEN')) {
    return { edge: 0xff2218, mid: 0xff5a4a, core: 0xfff0ee, streak: 0xd91820, showDiagonalStreaks: true };
  }
  if (fn.includes('SSB') || fn.includes('BLUE')) {
    // Panel 4: Electric razor-sharp cyan plumes + blinding white-aqua core!
    return { edge: 0x0ecbff, mid: 0x4de8ff, core: 0xf0feff, streak: 0x00b4ff, showDiagonalStreaks: true };
  }
  if (fn.includes('ROSÉ') || fn.includes('ROSE')) {
    return { edge: 0xff1e7a, mid: 0xff70b8, core: 0xfff0f8, streak: 0xcc0055, showDiagonalStreaks: true };
  }
  if (fn.includes('MUI') || fn.includes('UI ') || fn.includes('ULTRA INSTINCT')) {
    return { edge: 0x8cc8ff, mid: 0xdceeff, core: 0xffffff, streak: 0x7ab8ff, showDiagonalStreaks: true };
  }
  if (fn.includes('BEAST')) {
    return { edge: 0xc838ff, mid: 0xe6d6ff, core: 0xffffff, streak: 0xff2255, showDiagonalStreaks: true };
  }
  if (fn.includes('EGO')) {
    return { edge: 0x8b24ff, mid: 0xc65cff, core: 0xffe8ff, streak: 0x5c18cc, showDiagonalStreaks: true };
  }
  if (fn.includes('SSJ') || fn.includes('SUPER SAIYAN') || fn.includes('LSSJ') || baseHex === 0xffff00 || baseHex === 0xffd700 || baseHex === 0xffe600) {
    // Panel 2: Saturated golden-yellow serrated spikes + blazing lemon-white inner cradle!
    if (fn.includes('LSSJ') || fn.includes('FULL POWER') && baseHex === 0x44ff44) {
      return { edge: 0x22ee33, mid: 0x99ff66, core: 0xf4ffe8, streak: 0x11cc22, showDiagonalStreaks: true };
    }
    return { edge: 0xffe000, mid: 0xfff64d, core: 0xfffff2, streak: 0xffb800, showDiagonalStreaks: false };
  }
  // Panel 1: Crisp bright white wind-aura + cool pale silver-blue edge!
  const baseCol = new THREE.Color(baseHex);
  const sat = { h: 0, s: 0, l: 0 };
  baseCol.getHSL(sat);
  if (sat.s < 0.18 || baseHex === 0xffffff) {
    return { edge: 0xcde4fa, mid: 0xeef6ff, core: 0xffffff, streak: 0xffffff, showDiagonalStreaks: false };
  }
  // Fallback for colored villains (Frieza purple, Jiren crimson, Piccolo green, etc.)
  const midCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.35);
  const coreCol = baseCol.clone().lerp(new THREE.Color(0xffffff), 0.78);
  return {
    edge: baseHex,
    mid: midCol.getHex(),
    core: coreCol.getHex(),
    streak: baseHex,
    showDiagonalStreaks: true,
  };
}

// ---------------------------------------------------------------------------
// CHARACTER AURA SYSTEM
// ---------------------------------------------------------------------------

export class CharacterAuraSystem {
  public group: THREE.Group;

  // 1. Outer saturated razor-sharp serrated flame crown (NormalBlending so colors stay vivid!)
  private outerCrownMat: THREE.ShaderMaterial;
  private outerCrown: THREE.Mesh;

  // 2. Inner luminous white-hot surging flame crown (AdditiveBlending!)
  private innerCrownMat: THREE.ShaderMaterial;
  private innerCrown: THREE.Mesh;

  // 3. Secondary offset blade ring (adds dense 360° Kakarot spike volume from every angle)
  private midCrownMat: THREE.ShaderMaterial;
  private midCrown: THREE.Mesh;

  // 4. Cupped U-bowl wind/energy cradle underneath fighter's knees & boots
  private bowlMat: THREE.ShaderMaterial;
  private bowlMesh: THREE.Mesh;

  // 5. Tall vertical wispy plume streaks shooting high above crown tips
  private plumeGroup: THREE.Group;
  private plumes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; phase: number; baseX: number; baseZ: number }[] = [];

  // 6. Diagonal high-velocity speed streaks (signature SSG / God / Blue / Crimson look!)
  private streakGroup: THREE.Group;
  private streaks: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; phase: number; angle: number }[] = [];

  // 7. Swirling flat water-wake / wind displacement rings beneath hovering fighter
  private wakeRing: THREE.Mesh;
  private wakeRingMat: THREE.ShaderMaterial;

  // 8. Levitating debris rocks during charge/transform
  private debrisGroup: THREE.Group;
  private debrisRocks: { mesh: THREE.Mesh; angle: number; radius: number; speed: number; y: number }[] = [];

  // 9. Crackling jagged bio-lightning arcs
  private lightningGroup: THREE.Group;
  private lightningLines: { line: THREE.Line; mat: THREE.LineBasicMaterial; timer: number }[] = [];

  // 10. Sparking! ZERO Dragon Dash Mach Cone & sonic rings
  public dashGroup: THREE.Group;
  private dashConeMat: THREE.ShaderMaterial;
  private dashCone: THREE.Mesh;
  private machRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
  private dashSparks: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number }[] = [];

  // 11. Tiny crisp rising Ki flecks (no big soap bubbles!)
  private fleckGroup: THREE.Group;
  private flecks: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; phase: number }[] = [];

  // Dynamic bounce light casting Ki color onto fighter & terrain
  private auraLight: THREE.PointLight;

  // Reusable curved melee smear slash arc
  public smearGroup: THREE.Group;
  private smearMesh: THREE.Mesh;
  private smearMat: THREE.MeshBasicMaterial;
  private smearTimer = 0;
  private smearMaxTimer = 0.09;
  private smearPeakOpacity = 0.48;

  private intensity = 0;
  private dashIntensity = 0;
  private clockTime = Math.random() * 100;
  private colEdge = new THREE.Color(0xcde4fa);
  private colMid = new THREE.Color(0xeef6ff);
  private colCore = new THREE.Color(0xffffff);
  private colStreak = new THREE.Color(0xffffff);

  constructor(parent: THREE.Group) {
    this.group = new THREE.Group();
    parent.add(this.group);

    // 1. Outer Saturated Sharp Flame Crown (NormalBlending = vivid SSG orange / SSJ yellow / SSB cyan rim!)
    this.outerCrownMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uSpeed: { value: 1.0 },
        uColorEdge: { value: new THREE.Color(0xcde4fa) },
        uColorMid: { value: new THREE.Color(0xeef6ff) },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uEdgeMode: { value: 1.0 },
      },
      vertexShader: BLADE_VERTEX_SHADER,
      fragmentShader: BLADE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    this.outerCrown = new THREE.Mesh(
      createFlameCrownGeometry(32, 1.04, 0.86, 2.50, 4.45, 0.90, 0.56),
      this.outerCrownMat
    );
    this.outerCrown.position.y = -0.18;
    this.outerCrown.renderOrder = 4;
    this.group.add(this.outerCrown);

    // 2. Mid-Ring Staggered Flared Spike Crown (Additive for rich blazing volume!)
    this.midCrownMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.7 },
        uIntensity: { value: 0 },
        uSpeed: { value: 1.18 },
        uColorEdge: { value: new THREE.Color(0xcde4fa) },
        uColorMid: { value: new THREE.Color(0xeef6ff) },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uEdgeMode: { value: 0.0 },
      },
      vertexShader: BLADE_VERTEX_SHADER,
      fragmentShader: BLADE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.midCrown = new THREE.Mesh(
      createFlameCrownGeometry(26, 0.92, 0.64, 2.05, 3.85, 0.74, 0.38),
      this.midCrownMat
    );
    this.midCrown.rotation.y = Math.PI / 26;
    this.midCrown.position.y = -0.10;
    this.midCrown.renderOrder = 5;
    this.group.add(this.midCrown);

    // 3. Inner Tight White-Hot Crown framing shoulders & hair (hollow center!)
    this.innerCrownMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 3.4 },
        uIntensity: { value: 0 },
        uSpeed: { value: 1.38 },
        uColorEdge: { value: new THREE.Color(0xeef6ff) },
        uColorMid: { value: new THREE.Color(0xffffff) },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uEdgeMode: { value: 0.0 },
      },
      vertexShader: BLADE_VERTEX_SHADER,
      fragmentShader: BLADE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.innerCrown = new THREE.Mesh(
      createFlameCrownGeometry(20, 0.80, 0.46, 1.55, 2.90, 0.52, 0.22),
      this.innerCrownMat
    );
    this.innerCrown.position.y = -0.02;
    this.innerCrown.renderOrder = 6;
    this.group.add(this.innerCrown);

    // 4. Cupped U-Bowl Energy Cradle hugging underneath bent knees & boots
    this.bowlMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColorEdge: { value: new THREE.Color(0xcde4fa) },
        uColorCore: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: BOWL_VERTEX_SHADER,
      fragmentShader: BOWL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    this.bowlMesh = new THREE.Mesh(createUBowlGeometry(), this.bowlMat);
    this.bowlMesh.position.y = 0.04;
    this.bowlMesh.renderOrder = 3;
    this.group.add(this.bowlMesh);

    // 5. Tall vertical wispy plume streaks rising way above the jagged crown tips!
    this.plumeGroup = new THREE.Group();
    this.group.add(this.plumeGroup);
    const plumeGeo = new THREE.ConeGeometry(0.14, 3.2, 4);
    plumeGeo.scale(1.0, 1.0, 0.12);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(plumeGeo, mat);
      const ang = (i / 10) * Math.PI * 2 + 0.2;
      const r = 0.45 + Math.random() * 0.65;
      const bx = Math.cos(ang) * r;
      const bz = Math.sin(ang) * r;
      m.position.set(bx, 3.2 + Math.random() * 1.4, bz);
      m.rotation.y = ang;
      m.renderOrder = 5;
      this.plumeGroup.add(m);
      this.plumes.push({ mesh: m, mat, speed: 2.2 + Math.random() * 2.4, phase: Math.random() * 6.28, baseX: bx, baseZ: bz });
    }

    // 6. Diagonal High-Velocity Slash Streaks (iconic SSG / God / Blue / Crimson look!)
    this.streakGroup = new THREE.Group();
    this.group.add(this.streakGroup);
    const streakGeo = new THREE.PlaneGeometry(0.055, 2.15);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff4400,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = new THREE.Mesh(streakGeo, mat);
      const ang = (i / 18) * Math.PI * 2;
      const r = 0.85 + Math.random() * 0.85;
      m.position.set(Math.cos(ang) * r, 0.8 + Math.random() * 2.2, Math.sin(ang) * r);
      m.rotation.z = -0.38 - Math.random() * 0.24; // Slanted razor upward-right streaks
      m.renderOrder = 7;
      this.streakGroup.add(m);
      this.streaks.push({ mesh: m, mat, speed: 4.8 + Math.random() * 3.8, phase: Math.random() * 6.28, angle: ang });
    }

    // 7. Swirling flat water-wake / wind displacement rings underneath hovering fighter
    this.wakeRingMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColor: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: WAKE_RING_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.wakeRing = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), this.wakeRingMat);
    this.wakeRing.rotation.x = -Math.PI / 2;
    this.wakeRing.position.y = -0.15;
    this.wakeRing.renderOrder = 2;
    this.group.add(this.wakeRing);

    // 8. Floating levitating debris rocks during charge/transform
    this.debrisGroup = new THREE.Group();
    this.group.add(this.debrisGroup);
    const rockGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5d534a, roughness: 0.92, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(rockGeo, rockMat);
      const s = 0.55 + Math.random() * 1.1;
      m.scale.set(s * 1.2, s * 0.75, s);
      m.visible = false;
      this.debrisGroup.add(m);
      this.debrisRocks.push({
        mesh: m,
        angle: (i / 10) * Math.PI * 2,
        radius: 1.15 + Math.random() * 1.35,
        speed: 1.4 + Math.random() * 1.8,
        y: Math.random() * 2.5,
      });
    }

    // 9. Crackling jagged bio-lightning arcs
    this.lightningGroup = new THREE.Group();
    this.group.add(this.lightningGroup);
    for (let i = 0; i < 7; i++) {
      const pts = new Float32Array(7 * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 8;
      this.lightningGroup.add(line);
      this.lightningLines.push({ line, mat, timer: Math.random() * 0.1 });
    }

    // 10. Crisp tiny rising Ki flecks (razor slivers, zero soap bubbles!)
    this.fleckGroup = new THREE.Group();
    this.group.add(this.fleckGroup);
    const fleckGeo = new THREE.OctahedronGeometry(0.065, 0);
    fleckGeo.scale(0.45, 2.8, 0.45);
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = new THREE.Mesh(fleckGeo, mat);
      m.position.set((Math.random() - 0.5) * 2.2, Math.random() * 3.1, (Math.random() - 0.5) * 2.2);
      m.renderOrder = 7;
      this.fleckGroup.add(m);
      this.flecks.push({ mesh: m, mat, speed: 3.4 + Math.random() * 3.6, phase: Math.random() * 6 });
    }

    // 11. Sparking! ZERO Dragon Dash Mach Cone & Sonic Rings
    this.dashGroup = new THREE.Group();
    this.dashGroup.position.y = 0.95;
    parent.add(this.dashGroup);

    this.dashConeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
        uColorOuter: { value: new THREE.Color(0xffffff) },
        uColorCore: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: `varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewPos; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vViewPos=-mv.xyz; vNormal=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: DASH_CONE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.dashCone = new THREE.Mesh(createDashConeGeometry(), this.dashConeMat);
    this.dashCone.renderOrder = 6;
    this.dashGroup.add(this.dashCone);

    const ringGeo = new THREE.TorusGeometry(0.95, 0.045, 6, 28);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const r = new THREE.Mesh(ringGeo, mat);
      r.renderOrder = 6;
      this.dashGroup.add(r);
      this.machRings.push({ mesh: r, mat, phase: i / 3 });
    }

    const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 1.45);
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const s = new THREE.Mesh(sparkGeo, mat);
      s.position.set(0, 0, -200);
      this.dashGroup.add(s);
      this.dashSparks.push({ mesh: s, mat, speed: 14 + Math.random() * 14 });
    }

    // 12. Dynamic Ki Bounce Light
    this.auraLight = new THREE.PointLight(0xffffff, 0, 9.5, 2);
    this.auraLight.position.set(0, 1.25, 0.25);
    parent.add(this.auraLight);

    // 13. Reusable crisp anime melee smear slash arc
    this.smearGroup = new THREE.Group();
    this.smearGroup.position.set(0, 1.25, 0.58);
    parent.add(this.smearGroup);
    const smearGeo = new THREE.RingGeometry(0.84, 1.12, 20, 1, -Math.PI * 0.42, Math.PI * 0.84);
    this.smearMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.smearMesh = new THREE.Mesh(smearGeo, this.smearMat);
    this.smearMesh.renderOrder = 8;
    this.smearGroup.add(this.smearMesh);
  }

  public triggerSmear(angleZ: number, colorHex: number, scale = 1.0) {
    this.smearMaxTimer = 0.09;
    this.smearTimer = this.smearMaxTimer;
    this.smearPeakOpacity = 0.48;
    this.smearMesh.rotation.set(
      (Math.random() - 0.5) * 0.45,
      (Math.random() - 0.5) * 0.35,
      angleZ
    );
    this.smearMesh.scale.setScalar(scale);
    this.smearMat.color.setHex(colorHex);
    this.smearMat.opacity = this.smearPeakOpacity;
  }

  private regenerateLightningArc(line: THREE.Line) {
    const pos = line.geometry.attributes.position as THREE.BufferAttribute;
    const baseAngle = Math.random() * Math.PI * 2;
    const radius = 0.85 + Math.random() * 0.55;
    const startY = 0.25 + Math.random() * 0.65;
    const dirY = 0.20 + Math.random() * 0.25;
    let curAng = baseAngle;
    for (let i = 0; i < 7; i++) {
      const r = radius + (Math.random() - 0.5) * 0.44;
      curAng += (Math.random() - 0.5) * 0.62;
      const y = startY + i * dirY + (Math.random() - 0.5) * 0.14;
      pos.setXYZ(i, Math.cos(curAng) * r, y, Math.sin(curAng) * r);
    }
    pos.needsUpdate = true;
  }

  public update(
    dt: number,
    auraColorHex: number,
    opts: {
      isCharging: boolean;
      isTransforming: boolean;
      isDashing: boolean;
      isTransformed: boolean;
      isSparking: boolean;
      formName: string;
      localDashDir?: THREE.Vector3 | null;
    }
  ) {
    this.clockTime += dt;
    const pal = resolveAuraPalette(auraColorHex, opts.formName);
    this.colEdge.setHex(pal.edge);
    this.colMid.setHex(pal.mid);
    this.colCore.setHex(pal.core);
    this.colStreak.setHex(pal.streak);

    const isDualBR = !!pal.isDualBlueRed;
    const isActiveBurst = opts.isTransforming || opts.isCharging;
    // IMPORTANT: While dashing horizontally, turn OFF the vertical standing crown so it never pokes awkwardly through the flying fighter!
    const targetIntensity = opts.isDashing
      ? 0.0
      : opts.isTransforming
        ? 1.18
        : opts.isCharging
          ? (isDualBR ? 1.08 : 0.96)
          : opts.isTransformed
            ? (isDualBR ? 0.44 : 0.16)
            : opts.isSparking
              ? 0.12
              : 0.0;

    this.intensity = THREE.MathUtils.lerp(this.intensity, targetIntensity, Math.min(1, dt * (opts.isDashing ? 20 : 11)));
    const speed = opts.isTransforming ? 1.85 : opts.isCharging ? 1.35 : isDualBR ? 1.05 : 0.72;

    const showCrown = this.intensity > 0.02;
    this.outerCrown.visible = showCrown;
    this.midCrown.visible = showCrown;
    this.innerCrown.visible = showCrown;
    this.bowlMesh.visible = this.intensity > 0.06;

    if (showCrown) {
      const pulse = 1.0 + Math.sin(this.clockTime * 20.0) * 0.04;
      const spread = isActiveBurst ? 1.06 + this.intensity * 0.10 : isDualBR ? 0.96 : 0.86;
      const heightBoost = isActiveBurst ? 0.96 + this.intensity * 0.16 : isDualBR ? 0.86 : 0.74;

      // For SSB Kaioken, flare the outer crimson Kaioken shell wider around the crisp electric-blue inner SSB shell!
      this.outerCrown.scale.set(spread * (isDualBR ? 1.18 : 1.0) * pulse, heightBoost * (isDualBR ? 1.12 : 1.0), spread * (isDualBR ? 1.18 : 1.0) * pulse);
      this.midCrown.scale.set(spread * (isDualBR ? 1.04 : 0.96) * pulse, heightBoost * (isDualBR ? 1.02 : 0.96), spread * (isDualBR ? 1.04 : 0.96) * pulse);
      this.innerCrown.scale.set(spread * (isDualBR ? 0.88 : 0.92), heightBoost * 0.90, spread * (isDualBR ? 0.88 : 0.92));
      this.bowlMesh.scale.set(spread * 1.04 * pulse, isActiveBurst ? 0.96 : 0.76, spread * 1.04 * pulse);

      this.outerCrown.rotation.y += dt * (isActiveBurst ? 0.55 : isDualBR ? 0.34 : 0.18);
      this.midCrown.rotation.y -= dt * (isActiveBurst ? 0.72 : isDualBR ? 0.42 : 0.22);

      const syncBlade = (
        mat: THREE.ShaderMaterial,
        timeOff: number,
        spdMult: number,
        intMult: number,
        edgeC: THREE.Color,
        midC: THREE.Color,
        coreC: THREE.Color
      ) => {
        mat.uniforms.uTime.value = this.clockTime + timeOff;
        mat.uniforms.uIntensity.value = this.intensity * intMult;
        mat.uniforms.uSpeed.value = speed * spdMult;
        mat.uniforms.uColorEdge.value.copy(edgeC);
        mat.uniforms.uColorMid.value.copy(midC);
        mat.uniforms.uColorCore.value.copy(coreC);
      };
      if (isDualBR) {
        // Outer layer = blazing Crimson Kaioken | Mid layer = Blue+Red mixed Violet-Magenta glow | Inner layer = Electric Cyan SSB!
        syncBlade(this.outerCrownMat, 0.0, 1.18, 1.02, SSB_KK_OUTER_EDGE, SSB_KK_OUTER_MID, SSB_KK_OUTER_CORE);
        syncBlade(this.midCrownMat, 1.9, 1.28, 0.92, SSB_KK_MIX_EDGE, SSB_KK_MIX_MID, SSB_KK_MIX_CORE);
        syncBlade(this.innerCrownMat, 3.6, 1.4, 0.98, SSB_KK_INNER_EDGE, SSB_KK_INNER_MID, SSB_KK_INNER_CORE);
        this.bowlMat.uniforms.uColorEdge.value.setHex(0xff1838);
        this.bowlMat.uniforms.uColorCore.value.setHex(0x2ce4ff);
      } else {
        syncBlade(this.outerCrownMat, 0.0, 1.0, 0.96, this.colEdge, this.colMid, this.colCore);
        syncBlade(this.midCrownMat, 1.9, 1.16, 0.78, this.colEdge, this.colMid, this.colCore);
        syncBlade(this.innerCrownMat, 3.6, 1.32, 0.74, this.colEdge, this.colMid, this.colCore);
        this.bowlMat.uniforms.uColorEdge.value.copy(this.colEdge);
        this.bowlMat.uniforms.uColorCore.value.copy(this.colCore);
      }

      this.bowlMat.uniforms.uTime.value = this.clockTime;
      this.bowlMat.uniforms.uIntensity.value = isActiveBurst ? this.intensity * 0.85 : this.intensity * (isDualBR ? 0.56 : 0.30);
    }

    // Tall vertical wispy sky plumes soaring far above the jagged crown tips!
    const showPlumes = this.intensity > 0.12 && (isActiveBurst || isDualBR);
    this.plumes.forEach((p, idx) => {
      if (showPlumes) {
        p.mesh.visible = true;
        p.mesh.position.y += p.speed * speed * dt;
        if (p.mesh.position.y > 5.8) {
          p.mesh.position.y = 1.9 + Math.random() * 0.8;
        }
        const frac = Math.min(1, Math.max(0, (p.mesh.position.y - 1.9) / 3.9));
        if (isDualBR) {
          const mode = idx % 3;
          p.mat.color.setHex(mode === 0 ? 0x00d9ff : mode === 1 ? 0xff1e3c : 0xc028ff);
        } else {
          p.mat.color.copy(this.colCore).lerp(this.colEdge, frac * 0.4);
        }
        p.mat.opacity = Math.sin(frac * Math.PI) * Math.min(0.52, this.intensity * 0.46);
      } else {
        p.mesh.visible = false;
      }
    });

    // Diagonal God-form razor velocity streaks (prominent on SSG / Blue / Rosé / UI / Kaioken!)
    const showStreaks = (isActiveBurst || isDualBR) && this.intensity > 0.2 && (pal.showDiagonalStreaks || opts.isTransforming);
    this.streaks.forEach((st, idx) => {
      if (showStreaks) {
        st.mesh.visible = true;
        st.mesh.position.y += st.speed * dt;
        st.mesh.position.x += st.speed * 0.40 * dt;
        if (st.mesh.position.y > 4.2) {
          const r = 0.7 + Math.random() * 1.1;
          st.mesh.position.set(Math.cos(st.angle) * r - 0.55, 0.15 + Math.random() * 0.8, Math.sin(st.angle) * r);
        }
        const hFrac = Math.min(1, Math.max(0, st.mesh.position.y / 4.2));
        if (isDualBR) {
          st.mat.color.setHex(idx % 3 === 0 ? 0x00dcff : idx % 3 === 1 ? 0xff1e3c : 0xc428ff);
        } else {
          st.mat.color.copy(this.colStreak);
        }
        st.mat.opacity = Math.sin(hFrac * Math.PI) * Math.min(0.76, this.intensity * 0.68);
      } else {
        st.mesh.visible = false;
      }
    });

    // Swirling flat water-wake / wind displacement ring beneath hovering fighter
    const wakeTarget = opts.isTransforming ? 1.05 : opts.isCharging ? 0.92 : opts.isDashing ? 0.45 : opts.isTransformed ? (isDualBR ? 0.34 : 0.18) : 0.0;
    const wakeCur = THREE.MathUtils.lerp(this.wakeRingMat.uniforms.uIntensity.value, wakeTarget, Math.min(1, dt * 8));
    this.wakeRing.visible = wakeCur > 0.02;
    this.wakeRingMat.uniforms.uIntensity.value = wakeCur;
    this.wakeRingMat.uniforms.uTime.value = this.clockTime;
    if (isDualBR) {
      const mix = 0.5 + 0.5 * Math.sin(this.clockTime * 7.0);
      this.wakeRingMat.uniforms.uColor.value.setHex(0x00d9ff).lerp(SSB_KK_RED_BLEND, mix);
    } else {
      this.wakeRingMat.uniforms.uColor.value.copy(this.colCore);
    }

    // Floating levitating rock pebbles during power-up / transform
    const showDebris = opts.isCharging || opts.isTransforming;
    for (const r of this.debrisRocks) {
      if (showDebris) {
        r.mesh.visible = true;
        r.angle += r.speed * dt * (opts.isTransforming ? 1.8 : 1.0);
        r.y += (opts.isTransforming ? 2.8 : 1.45) * dt;
        if (r.y > 3.1) r.y = 0.05;
        r.mesh.position.set(Math.cos(r.angle) * r.radius, r.y, Math.sin(r.angle) * r.radius);
        r.mesh.rotation.x += dt * 4.5;
        r.mesh.rotation.y += dt * 3.8;
      } else {
        r.mesh.visible = false;
      }
    }

    // Crackling jagged bio-lightning arcs
    const hasLightning =
      opts.isTransforming ||
      (opts.isDashing && opts.isTransformed) ||
      (opts.isTransformed &&
        /SSJ2|SSJ3|SSB|UI|MUI|Ultra|Beast|Rosé|LSSJ|Full Power|Super Perfect|Orange|God/.test(opts.formName)) ||
      (opts.isCharging && opts.isSparking);

    this.lightningLines.forEach((l, idx) => {
      if (hasLightning) {
        l.timer -= dt;
        if (l.timer <= 0) {
          l.timer = 0.04 + Math.random() * 0.08;
          this.regenerateLightningArc(l.line);
          l.mat.opacity = 0.78 + Math.random() * 0.22;
          if (isDualBR) {
            l.mat.color.setHex(idx % 2 === 0 ? 0x3ce8ff : 0xff2858);
          } else {
            l.mat.color.copy(opts.formName.includes('SSJ') ? new THREE.Color(0x9be8ff) : this.colCore);
          }
        } else {
          l.mat.opacity *= 0.85;
        }
      } else {
        l.mat.opacity = 0;
      }
    });

    // Crisp tiny rising Ki flecks (razor energy slivers)
    const fleckVis = this.intensity > 0.08;
    this.flecks.forEach((f, idx) => {
      if (fleckVis) {
        f.mesh.position.y += f.speed * speed * dt;
        f.mesh.position.x += Math.sin(this.clockTime * 6 + f.phase) * 0.4 * dt;
        if (f.mesh.position.y > 3.6) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.65 + Math.random() * 1.15;
          f.mesh.position.set(Math.cos(ang) * rad, 0.05, Math.sin(ang) * rad);
        }
        const hFrac = f.mesh.position.y / 3.6;
        if (isDualBR) {
          const m = idx % 3;
          f.mat.color.setHex(m === 0 ? 0x00dcff : m === 1 ? 0xff1e3c : 0xc628ff);
        } else {
          f.mat.color.copy(this.colCore).lerp(this.colEdge, hFrac * 0.65);
        }
        f.mat.opacity = Math.min(0.88, this.intensity * (1 - hFrac) * (isActiveBurst || isDualBR ? 1.1 : 0.6));
        f.mesh.visible = true;
      } else {
        f.mesh.visible = false;
      }
    });

    // Sparking! ZERO Dragon Dash Mach Cone & Sonic Boom Rings — aligned precisely to actual velocity vector!
    const dashTarget = opts.isDashing ? 1.0 : 0.0;
    this.dashIntensity = THREE.MathUtils.lerp(this.dashIntensity, dashTarget, Math.min(1, dt * 16));
    this.dashGroup.visible = this.dashIntensity > 0.02;
    if (this.dashGroup.visible) {
      if (opts.localDashDir && opts.localDashDir.lengthSq() > 0.01) {
        const forward = new THREE.Vector3(0, 0, 1);
        const dirNorm = opts.localDashDir.clone().normalize();
        const targetQ = new THREE.Quaternion().setFromUnitVectors(forward, dirNorm);
        this.dashGroup.quaternion.slerp(targetQ, Math.min(1, dt * 18));
      } else {
        this.dashGroup.quaternion.slerp(new THREE.Quaternion(), Math.min(1, dt * 14));
      }

      this.dashConeMat.uniforms.uTime.value = this.clockTime;
      this.dashConeMat.uniforms.uIntensity.value = this.dashIntensity;
      this.dashConeMat.uniforms.uColorOuter.value.setHex(isDualBR ? 0xff1a3c : pal.edge);
      this.dashConeMat.uniforms.uColorCore.value.setHex(isDualBR ? 0x3ce8ff : pal.core);

      for (const mr of this.machRings) {
        mr.phase += dt * 3.8;
        if (mr.phase > 1.0) mr.phase -= 1.0;
        mr.mesh.position.set(0, 0, 1.6 - mr.phase * 5.2);
        mr.mesh.scale.setScalar(0.45 + mr.phase * 1.55);
        mr.mat.color.setHex(isDualBR ? (mr.phase < 0.5 ? 0x3ce8ff : 0xff2244) : pal.core);
        mr.mat.opacity = (1.0 - mr.phase) * this.dashIntensity * 0.78;
      }

      for (const sp of this.dashSparks) {
        sp.mesh.position.z -= sp.speed * dt;
        if (sp.mesh.position.z < -5.2 || sp.mat.opacity < 0.04) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.45 + Math.random() * 0.95;
          sp.mesh.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 1.4 + Math.random() * 0.8);
          sp.mat.color.setHex(isDualBR ? (Math.random() > 0.5 ? 0x3ce8ff : 0xff1e3c) : (Math.random() > 0.4 ? pal.core : pal.edge));
          sp.mat.opacity = 0.85 * this.dashIntensity;
        }
        sp.mat.opacity *= 0.92;
      }
    }

    // Dynamic Ki bounce light illuminating fighter back & surrounding ocean/ground
    if (isDualBR) {
      const wave = 0.5 + 0.5 * Math.sin(this.clockTime * 6.5);
      this.auraLight.color.setHex(0x00c8ff).lerp(SSB_KK_LIGHT_RED, wave);
    } else {
      this.auraLight.color.copy(this.colEdge);
    }
    this.auraLight.intensity = this.intensity > 0.04
      ? (isActiveBurst ? this.intensity * 4.5 : this.intensity * (isDualBR ? 2.6 : 1.05))
      : 0;

    // Fade melee smear slash arc
    if (this.smearTimer > 0) {
      this.smearTimer -= dt;
      const ratio = Math.max(0, this.smearTimer / this.smearMaxTimer);
      this.smearMat.opacity = ratio * this.smearPeakOpacity;
      this.smearMesh.visible = true;
    } else {
      this.smearMesh.visible = false;
    }
  }
}
