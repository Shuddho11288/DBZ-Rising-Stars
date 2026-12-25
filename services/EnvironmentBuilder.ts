import * as THREE from 'three';
import { MapType } from '../types';

export interface BuiltEnvironment {
  ground: THREE.Mesh;
  mountains: { position: THREE.Vector3; radius: number }[];
  animatedObjects: { obj: THREE.Object3D; kind: 'cloud' | 'water' | 'floatSlab' | 'aurora' | 'fire'; baseY: number; speed: number; phase: number }[];
  oceanShader?: THREE.ShaderMaterial;
}

const terrainTexCache = new Map<string, THREE.CanvasTexture>();

function makeRepeatingTexture(key: string, size: number, repeat: number, drawFn: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const fullKey = `${key}_${repeat}`;
  const cached = terrainTexCache.get(fullKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  terrainTexCache.set(fullKey, tex);
  return tex;
}

function getTerrainTexture(type: MapType): THREE.CanvasTexture {
  switch (type) {
    case 'PLAINS':
    case 'VALLEY':
    case 'KORIN':
      return makeRepeatingTexture('grass_anime', 256, 36, (ctx, s) => {
        ctx.fillStyle = type === 'KORIN' ? '#2c6b34' : '#4fa346';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#3f8a38' : i % 3 === 1 ? '#64ba56' : '#85c46a';
          const x = Math.random() * s;
          const y = Math.random() * s;
          ctx.fillRect(x, y, 4 + Math.random() * 14, 2 + Math.random() * 8);
        }
        // Subtle dirt flecks
        for (let i = 0; i < 45; i++) {
          ctx.fillStyle = 'rgba(130,104,68,0.28)';
          ctx.beginPath();
          ctx.ellipse(Math.random() * s, Math.random() * s, 6 + Math.random() * 14, 3 + Math.random() * 7, Math.random(), 0, Math.PI * 2);
          ctx.fill();
        }
      });
    case 'NAMEK':
      return makeRepeatingTexture('namek_grass', 256, 36, (ctx, s) => {
        ctx.fillStyle = '#42a896';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 360; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#338c7e' : '#65c9b3';
          ctx.fillRect(Math.random() * s, Math.random() * s, 8 + Math.random() * 18, 4 + Math.random() * 10);
        }
        for (let i = 0; i < 20; i++) {
          ctx.fillStyle = 'rgba(160, 240, 220, 0.25)';
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 12, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    case 'CANYON':
      return makeRepeatingTexture('canyon_rock', 256, 28, (ctx, s) => {
        ctx.fillStyle = '#b5724c';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 16) {
          ctx.fillStyle = y % 32 === 0 ? 'rgba(120,58,34,0.34)' : 'rgba(225,168,120,0.26)';
          ctx.fillRect(0, y, s, 8 + Math.random() * 8);
        }
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#8c4c2c' : '#cf8d62';
          ctx.fillRect(Math.random() * s, Math.random() * s, 10 + Math.random() * 20, 3 + Math.random() * 6);
        }
      });
    case 'WASTELAND':
    case 'RUINS':
      return makeRepeatingTexture('wasteland_cracked', 256, 28, (ctx, s) => {
        ctx.fillStyle = type === 'RUINS' ? '#363b45' : '#584136';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = type === 'RUINS' ? '#20242c' : '#33221a';
        ctx.lineWidth = 3;
        for (let i = 0; i < 36; i++) {
          ctx.beginPath();
          const x = Math.random() * s;
          const y = Math.random() * s;
          ctx.moveTo(x, y);
          ctx.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60);
          ctx.stroke();
        }
        for (let i = 0; i < 120; i++) {
          ctx.fillStyle = type === 'RUINS' ? 'rgba(120,126,138,0.22)' : 'rgba(145,98,74,0.22)';
          ctx.fillRect(Math.random() * s, Math.random() * s, 8, 8);
        }
      });
    case 'TIME_CHAMBER':
      return makeRepeatingTexture('chamber_tile', 256, 48, (ctx, s) => {
        ctx.fillStyle = '#f5f6fa';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#d4d9e6';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, s - 4, s - 4);
        ctx.beginPath();
        ctx.moveTo(s / 2, 0);
        ctx.lineTo(s / 2, s);
        ctx.moveTo(0, s / 2);
        ctx.lineTo(s, s / 2);
        ctx.stroke();
      });
    case 'NULL_REALM':
      return makeRepeatingTexture('null_hex', 256, 30, (ctx, s) => {
        ctx.fillStyle = '#141520';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#2d3358';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, s / 2 - 8, s / 2 - 8);
        ctx.strokeRect(s / 2 + 4, 4, s / 2 - 8, s / 2 - 8);
        ctx.strokeRect(4, s / 2 + 4, s / 2 - 8, s / 2 - 8);
        ctx.strokeRect(s / 2 + 4, s / 2 + 4, s / 2 - 8, s / 2 - 8);
        ctx.strokeStyle = 'rgba(140, 100, 255, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, s, s);
      });
    case 'BEERUS_PLANET':
      return makeRepeatingTexture('beerus_sand', 256, 30, (ctx, s) => {
        ctx.fillStyle = '#cfaf7a';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 250; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#b8945e' : '#e0c696';
          ctx.fillRect(Math.random() * s, Math.random() * s, 10 + Math.random() * 14, 4 + Math.random() * 8);
        }
      });
    case 'KAME_HOUSE':
      return makeRepeatingTexture('kame_sand', 256, 30, (ctx, s) => {
        ctx.fillStyle = '#f2dca0';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 320; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#e6c982' : i % 3 === 1 ? '#fae9b8' : 'rgba(204,168,104,0.35)';
          ctx.fillRect(Math.random() * s, Math.random() * s, 6 + Math.random() * 14, 3 + Math.random() * 6);
        }
        // Subtle wind-swept sand ripples
        ctx.strokeStyle = 'rgba(210,178,112,0.28)';
        ctx.lineWidth = 3;
        for (let y = 16; y < s; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(s * 0.33, y + 6, s * 0.66, y - 6, s, y);
          ctx.stroke();
        }
      });
    case 'SUPREME_KAI':
      return makeRepeatingTexture('kai_meadow', 256, 36, (ctx, s) => {
        ctx.fillStyle = '#ead9d2';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 260; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#d8bfd0' : '#f7ebde';
          ctx.fillRect(Math.random() * s, Math.random() * s, 12, 8);
        }
      });
    default: // CELL_ARENA / TOURNAMENT grass outside ring
      return makeRepeatingTexture('arena_grass', 256, 36, (ctx, s) => {
        ctx.fillStyle = '#53a649';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 300; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#428e3a' : '#6dc060';
          ctx.fillRect(Math.random() * s, Math.random() * s, 10, 6);
        }
      });
  }
}

function getStageTileTexture(tileColor: string, lineColor: string, tilesPerSide = 4): THREE.CanvasTexture {
  return makeRepeatingTexture(`stage_${tileColor}_${lineColor}_${tilesPerSide}`, 256, tilesPerSide, (ctx, s) => {
    ctx.fillStyle = tileColor;
    ctx.fillRect(0, 0, s, s);
    // Subtle weathering noise
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 14, 14);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, s - 6, s - 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeRect(8, 8, s - 16, s - 16);
  });
}

function createSkyDome(
  topHex: number,
  midHex: number,
  horizonHex: number,
  sunDir: THREE.Vector3,
  sunHex: number,
  addStars = false
): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTopColor: { value: new THREE.Color(topHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunColor: { value: new THREE.Color(sunHex) },
      uHasStars: { value: addStars ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHasStars;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

        // Crisp sun disc + warm atmospheric halo
        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        float halo = pow(sunDot, 10.0) * 0.38;
        float glow = pow(sunDot, 90.0) * 0.72;
        float disc = smoothstep(0.9965, 0.9985, sunDot);
        col += uSunColor * (halo + glow) + vec3(1.0, 0.98, 0.92) * disc * (1.0 - uHasStars * 0.5);

        // Soft painted anime sunlit clouds drifting along upper-horizon sky band (non-cosmic maps)
        if (uHasStars < 0.5 && h > 0.03 && h < 0.72) {
          vec2 cUv = vWorldDir.xz / max(0.18, vWorldDir.y + 0.16);
          float c1 = sin(cUv.x * 1.45 + 0.4) * cos(cUv.y * 1.15 - 0.3);
          float c2 = sin(cUv.x * 3.1 - cUv.y * 1.9 + 1.2) * 0.5;
          float cloudMask = smoothstep(0.28, 0.74, c1 + c2) * smoothstep(0.03, 0.14, h) * smoothstep(0.68, 0.24, h);
          vec3 cloudCol = mix(uHorizonColor, vec3(0.99, 0.995, 1.0), 0.78);
          col = mix(col, cloudCol, cloudMask * 0.58);
        }

        // Starfield for cosmic realms (Null Realm / Beerus Planet)
        if (uHasStars > 0.5 && h > 0.04) {
          vec2 starUv = floor(vec2(atan(vWorldDir.z, vWorldDir.x) * 90.0, vWorldDir.y * 120.0));
          float s = hash(starUv);
          if (s > 0.992) {
            col += vec3(0.85, 0.9, 1.0) * (0.4 + 0.6 * smoothstep(0.992, 1.0, s));
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(860, 28, 18), mat);
  dome.renderOrder = -10;
  return dome;
}

/**
 * Custom GLSL anime ocean shader inspired by DBZ: Kakarot's sunlit coastal battles:
 * bright turquoise-to-misty-aqua horizon gradient, crisp horizontal shimmering wave streaks,
 * optional island shoreline foam, and live cobalt shadow + white wake ripples under hovering fighters!
 */
function createAnimeOceanMaterial(
  deepHex: number,
  midHex: number,
  horizonHex: number,
  islandRadius = 0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uPlayerPos: { value: new THREE.Vector3(0, 0, 20) },
      uEnemyPos: { value: new THREE.Vector3(0, 0, -20) },
      uPlayerWake: { value: 0.45 },
      uEnemyWake: { value: 0.35 },
      uIslandRadius: { value: islandRadius },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.08 + uTime * 1.4) * 0.12 + cos(wp.z * 0.11 - uTime * 1.1) * 0.10;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uPlayerPos;
      uniform vec3 uEnemyPos;
      uniform float uPlayerWake;
      uniform float uEnemyWake;
      uniform float uIslandRadius;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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
        float distCam = length(vWorldPos.xz - cameraPosition.xz);
        float horizonBlend = smoothstep(55.0, 390.0, distCam);
        float nearBlend = smoothstep(10.0, 95.0, distCam);

        vec3 col = mix(uDeepColor, uMidColor, nearBlend);

        // Iconic Kakarot crisp horizontal anime wave-glint bands
        float w1 = noise(vec2(vWorldPos.x * 0.09 + uTime * 0.18, vWorldPos.z * 0.52 - uTime * 0.35));
        float w2 = noise(vec2(vWorldPos.x * 0.16 - uTime * 0.22, vWorldPos.z * 0.85 + uTime * 0.28));
        float waveLine = smoothstep(0.62, 0.78, w1 * 0.6 + w2 * 0.4);
        float broadBand = smoothstep(0.45, 0.75, sin(vWorldPos.z * 0.24 + w1 * 2.5 - uTime * 0.75));
        col = mix(col, mix(uMidColor, vec3(0.92, 0.99, 1.0), 0.72), waveLine * 0.34 * (1.0 - horizonBlend * 0.65));
        col += vec3(0.04, 0.08, 0.11) * broadBand * (1.0 - horizonBlend * 0.7);

        // Pale turquoise shallows + animated white foam ring hugging Kame Island beach
        if (uIslandRadius > 0.5) {
          float rIsl = length(vWorldPos.xz);
          float shallow = smoothstep(uIslandRadius + 24.0, uIslandRadius - 2.0, rIsl);
          col = mix(col, vec3(0.24, 0.84, 0.90), shallow * 0.55);
          float foamBand = smoothstep(1.8, 0.0, abs(rIsl - (uIslandRadius + 2.8 + sin(uTime * 1.9 + atan(vWorldPos.z, vWorldPos.x) * 4.0) * 1.3)));
          col = mix(col, vec3(0.95, 0.99, 1.0), foamBand * 0.72);
        }

        // Dynamic dark-cobalt pressure depression + white concentric wake ring under hovering fighters!
        vec2 dp = vWorldPos.xz - uPlayerPos.xz;
        float rP = length(dp);
        float shadowP = smoothstep(9.5, 1.5, rP) * (0.28 + uPlayerWake * 0.26);
        float wakeP = smoothstep(0.95, 0.0, abs(fract(rP * 0.22 - uTime * 1.15) - 0.5)) * smoothstep(13.0, 2.2, rP) * smoothstep(0.6, 2.4, rP) * uPlayerWake;

        vec2 de = vWorldPos.xz - uEnemyPos.xz;
        float rE = length(de);
        float shadowE = smoothstep(7.5, 1.5, rE) * (0.22 + uEnemyWake * 0.22);
        float wakeE = smoothstep(0.85, 0.0, abs(fract(rE * 0.25 - uTime * 1.1) - 0.5)) * smoothstep(10.0, 2.0, rE) * smoothstep(0.6, 2.2, rE) * uEnemyWake;

        col = mix(col, vec3(0.03, 0.14, 0.36), clamp(shadowP + shadowE, 0.0, 0.58));
        col = mix(col, vec3(0.96, 0.995, 1.0), clamp((wakeP + wakeE) * 0.85, 0.0, 0.90));

        // Seamless misty aquamarine horizon atmospheric fade!
        col = mix(col, uHorizonColor, horizonBlend);

        gl_FragColor = vec4(col, 0.96);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

function createFluffyCloud(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  const puffs = [
    [0, 0, 0, 14, 7, 10],
    [-11, -1.5, 2, 10, 5.5, 8],
    [12, -1, -2, 11, 6, 8.5],
    [4, 4, 1, 9, 5, 7],
    [-5, 3, -1, 8, 4.5, 7],
  ];
  for (const [x, y, z, sx, sy, sz] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

/**
 * Generates a natural sculpted anime cliff/mesa formation (stacked beveled rock tiers, never a plain 5-sided cone!).
 */
function createRockMesa(colorHex: number, height: number, radius: number): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88, flatShading: true });
  const lighter = new THREE.Color(colorHex).offsetHSL(0, -0.04, 0.10);
  const topMat = new THREE.MeshStandardMaterial({ color: lighter, roughness: 0.85, flatShading: true });

  // Lower wide buttress
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 1.15, height * 0.52, 7), baseMat);
  lower.position.y = height * 0.24;
  lower.rotation.y = Math.random() * Math.PI;
  g.add(lower);

  // Mid striated rock shelf
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.82, height * 0.34, 7), topMat);
  mid.position.set((Math.random() - 0.5) * radius * 0.2, height * 0.58, (Math.random() - 0.5) * radius * 0.2);
  mid.rotation.y = Math.random() * Math.PI;
  g.add(mid);

  // Flat mesa plateau or spire cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.38, radius * 0.56, height * 0.22, 6), baseMat);
  cap.position.y = height * 0.82;
  g.add(cap);

  return g;
}

export function buildArenaEnvironment(
  envGroup: THREE.Group,
  scene: THREE.Scene,
  type: MapType,
  calcHeight: (x: number, z: number) => number
): BuiltEnvironment {
  envGroup.clear();
  const mountains: { position: THREE.Vector3; radius: number }[] = [];
  const animatedObjects: BuiltEnvironment['animatedObjects'] = [];
  let oceanShader: THREE.ShaderMaterial | undefined;

  // Default sunny anime palette (Plains / Valley / Cell Arena / Tournament)
  let topHex = 0x1b64c8;
  let midHex = 0x4ba0ee;
  let horizonHex = 0xcde9ff;
  let sunHex = 0xfff0c2;
  let sunDir = new THREE.Vector3(0.45, 0.42, -0.78);
  let fogNear = 110;
  let fogFar = 480;
  let addStars = false;
  let addClouds = true;

  if (type === 'CANYON') {
    topHex = 0x6b2f68;
    midHex = 0xe87338;
    horizonHex = 0xffcf88;
    sunHex = 0xffb347;
    sunDir = new THREE.Vector3(0.55, 0.26, -0.78);
  } else if (type === 'WASTELAND') {
    topHex = 0x161224;
    midHex = 0x4b242c;
    horizonHex = 0x8f4e32;
    sunHex = 0xff7043;
    fogNear = 85;
    fogFar = 380;
  } else if (type === 'NAMEK') {
    topHex = 0x2a8868;
    midHex = 0x5ccaa0;
    horizonHex = 0xc8f7d6;
    sunHex = 0xffe484;
  } else if (type === 'TIME_CHAMBER') {
    topHex = 0xeef3ff;
    midHex = 0xfafcff;
    horizonHex = 0xffffff;
    fogNear = 140;
    fogFar = 580;
    addClouds = false;
  } else if (type === 'NULL_REALM') {
    topHex = 0x050312;
    midHex = 0x1c1238;
    horizonHex = 0x4a2068;
    sunHex = 0xff88ff;
    fogNear = 85;
    fogFar = 380;
    addStars = true;
    addClouds = false;
  } else if (type === 'BEERUS_PLANET') {
    topHex = 0x161844;
    midHex = 0x483c8c;
    horizonHex = 0xd696b8;
    sunHex = 0xffd2a0;
    addStars = true;
    addClouds = false;
  } else if (type === 'RUINS') {
    topHex = 0x0e1218;
    midHex = 0x2c222a;
    horizonHex = 0x6b3a2e;
    sunHex = 0xff5a36;
    fogNear = 65;
    fogFar = 300;
    addClouds = false;
  } else if (type === 'KORIN') {
    topHex = 0x2072b8;
    midHex = 0x72c4e8;
    horizonHex = 0xe2f6ee;
  } else if (type === 'SUPREME_KAI') {
    topHex = 0x7e64c4;
    midHex = 0xc8a4ee;
    horizonHex = 0xfce0ee;
    sunHex = 0xfff0f5;
  } else if (type === 'KAME_HOUSE') {
    // Bright sunlit coastal anime sky matching DBZ: Kakarot ocean battles!
    topHex = 0x2688db;
    midHex = 0x70caf2;
    horizonHex = 0xd2eef4;
    sunHex = 0xfff8d6;
    sunDir = new THREE.Vector3(0.55, 0.48, -0.68);
    fogNear = 155;
    fogFar = 580;
  }

  scene.background = new THREE.Color(horizonHex);
  scene.fog = new THREE.Fog(horizonHex, fogNear, fogFar);

  // 1. Procedural GLSL Sky Dome
  const skyDome = createSkyDome(topHex, midHex, horizonHex, sunDir, sunHex, addStars);
  envGroup.add(skyDome);

  // Namek twin green-gold sun!
  if (type === 'NAMEK') {
    const sun2 = new THREE.Mesh(
      new THREE.SphereGeometry(18, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe484, fog: false })
    );
    sun2.position.set(-220, 260, -280);
    envGroup.add(sun2);
  }

  // 2. Fluffy Anime Cloud Ring
  if (addClouds) {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 230 + Math.random() * 190;
      const cloud = createFluffyCloud();
      const baseY = 65 + Math.random() * 65;
      cloud.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      cloud.rotation.y = Math.random() * Math.PI * 2;
      cloud.scale.setScalar(0.9 + Math.random() * 0.9);
      envGroup.add(cloud);
      animatedObjects.push({ obj: cloud, kind: 'cloud', baseY, speed: 0.01 + Math.random() * 0.012, phase: ang });
    }
  }

  // 3. Textured Sculpted Terrain
  const mapSize = 860;
  const segs = 96;
  const groundGeo = new THREE.PlaneGeometry(mapSize, mapSize, segs, segs);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, calcHeight(x, y));
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: getTerrainTexture(type),
    roughness: type === 'TIME_CHAMBER' ? 0.45 : type === 'NULL_REALM' ? 0.35 : 0.88,
    metalness: type === 'NULL_REALM' ? 0.28 : 0.02,
    flatShading: type !== 'TIME_CHAMBER' && type !== 'CELL_ARENA' && type !== 'TOURNAMENT',
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Subtle decorative ground rock ring / natural cliff perimeter helper
  const placeMesaRing = (count: number, distMin: number, distMax: number, rockColor: number) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const dist = distMin + Math.random() * (distMax - distMin);
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const h = 42 + Math.random() * 88;
      const r = 18 + Math.random() * 24;
      const mesa = createRockMesa(rockColor, h, r);
      mesa.position.set(x, -4, z);
      envGroup.add(mesa);
      mountains.push({ position: new THREE.Vector3(x, 0, z), radius: r * 0.92 });
    }
  };

  // Small scattered arena boulders (instanced for fast performance!)
  const addScatterRocks = (count: number, colorHex: number, minDist: number, maxDist: number) => {
    const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9, flatShading: true });
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const d = minDist + Math.random() * (maxDist - minDist);
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      const y = calcHeight(x, z);
      const s = 0.65 + Math.random() * 2.1;
      dummy.position.set(x, y + s * 0.45, z);
      dummy.rotation.set(Math.random() * 2, Math.random() * 6, Math.random() * 2);
      dummy.scale.set(s * 1.25, s * 0.72, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    envGroup.add(inst);
  };

  // 4. Arena-Specific Landmarks & Set Dressing
  if (type === 'PLAINS' || type === 'VALLEY' || type === 'NAMEK') {
    const rockCol = type === 'NAMEK' ? 0x3b7a78 : 0x5c7d48;
    placeMesaRing(26, 175, 295, rockCol);
    placeMesaRing(16, 300, 390, type === 'NAMEK' ? 0x2f6062 : 0x455e3c);
    addScatterRocks(36, type === 'NAMEK' ? 0x3e6b6b : 0x766c5c, 28, 155);

    if (type === 'VALLEY' || type === 'NAMEK') {
      oceanShader = createAnimeOceanMaterial(
        type === 'NAMEK' ? 0x0e6e5f : 0x0b5ea0,
        type === 'NAMEK' ? 0x22ab8f : 0x1e90c9,
        horizonHex,
        0
      );
      const water = new THREE.Mesh(new THREE.PlaneGeometry(72, mapSize, 16, 48), oceanShader);
      water.rotation.x = -Math.PI / 2;
      water.position.set(40, -1.2, 0);
      envGroup.add(water);
    }

    // Iconic Dragon Ball rounded trees (Namek blue-green bulbous trees or Earth anime pines/oaks)
    const trunkMat = new THREE.MeshStandardMaterial({ color: type === 'NAMEK' ? 0x8d6e4c : 0x6b4423, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: type === 'NAMEK' ? 0x3cb38a : 0x2e853c, roughness: 0.78, flatShading: true });
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 42 + Math.random() * 120;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (type !== 'PLAINS' && Math.abs(x - 40) < 38) continue;
      const y = calcHeight(x, z);
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      const h = type === 'NAMEK' ? 11 + Math.random() * 7 : 6 + Math.random() * 4;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, h, 7), trunkMat);
      trunk.position.y = h / 2;
      tree.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(type === 'NAMEK' ? 3.2 : 3.8, 1), leafMat);
      crown.scale.set(1.15, type === 'NAMEK' ? 0.9 : 1.15, 1.15);
      crown.position.y = h + 1.4;
      tree.add(crown);
      envGroup.add(tree);
    }
  } else if (type === 'CANYON') {
    placeMesaRing(30, 145, 260, 0x9c5534);
    placeMesaRing(18, 260, 360, 0x733a24);
    addScatterRocks(44, 0x8f4e30, 26, 130);
  } else if (type === 'WASTELAND') {
    placeMesaRing(28, 140, 250, 0x3b2a26);
    addScatterRocks(50, 0x453028, 22, 130);
  } else if (type === 'CELL_ARENA') {
    // Iconic raised beveled Cell Games fighting ring!
    const stageMat = new THREE.MeshStandardMaterial({
      map: getStageTileTexture('#eae8df', '#595852', 6),
      roughness: 0.62,
      metalness: 0.04,
    });
    const stage = new THREE.Mesh(new THREE.BoxGeometry(44, 1.6, 44), stageMat);
    stage.position.y = -0.78;
    stage.receiveShadow = true;
    envGroup.add(stage);

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x383a3f, roughness: 0.55 });
    [-22, 22].forEach((cx) => {
      [-22, 22].forEach((cz) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 3.2), rimMat);
        pillar.position.set(cx, 0.2, cz);
        envGroup.add(pillar);
      });
    });
    placeMesaRing(24, 165, 290, 0x7c7462);
    addScatterRocks(30, 0x6f6858, 42, 150);
  } else if (type === 'TOURNAMENT') {
    // Iconic Tenkaichi Budokai World Martial Arts Tournament Ring!
    const ringMat = new THREE.MeshStandardMaterial({
      map: getStageTileTexture('#efe8d6', '#7d7564', 8),
      roughness: 0.66,
    });
    const ring = new THREE.Mesh(new THREE.BoxGeometry(42, 2.0, 42), ringMat);
    ring.position.y = -0.98;
    ring.receiveShadow = true;
    envGroup.add(ring);

    // Ornate pagoda temple wall & terracotta roof behind the arena
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb83428, roughness: 0.62 });
    const temple = new THREE.Group();
    temple.position.set(0, 0, -56);
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(64, 18, 16), wallMat);
    tBody.position.y = 9;
    temple.add(tBody);
    const tRoof = new THREE.Mesh(new THREE.ConeGeometry(46, 12, 4), roofMat);
    tRoof.position.y = 24;
    tRoof.rotation.y = Math.PI / 4;
    tRoof.scale.set(1.25, 1, 0.55);
    temple.add(tRoof);
    envGroup.add(temple);

    // Corner golden banners
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xd4a428, metalness: 0.5, roughness: 0.35 });
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xc82a2a, side: THREE.DoubleSide });
    [-21.5, 21.5].forEach((x) => {
      [-21.5, 21.5].forEach((z) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 10, 8), poleMat);
        pole.position.set(x, 5, z);
        envGroup.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.0), flagMat);
        flag.position.set(x + (x > 0 ? 1.7 : -1.7), 8.2, z);
        envGroup.add(flag);
      });
    });

    // Amphitheater perimeter stadium walls
    const stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(84, 78, 14, 32, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x9aa2ab, side: THREE.DoubleSide, roughness: 0.85 })
    );
    stadium.position.y = 6;
    envGroup.add(stadium);
    placeMesaRing(18, 175, 280, 0x5c7d48);
  } else if (type === 'TIME_CHAMBER') {
    // Iconic White Lookout Palace & Dark Archway
    const palaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });
    const palace = new THREE.Group();
    palace.position.set(0, 0, -92);
    const body = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 28), palaceMat);
    body.position.y = 9;
    palace.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), palaceMat);
    dome.position.y = 18;
    palace.add(dome);
    const door = new THREE.Mesh(new THREE.BoxGeometry(7, 10, 1), new THREE.MeshStandardMaterial({ color: 0x222634 }));
    door.position.set(0, 5, 14.2);
    palace.add(door);
    [-20, 20].forEach((tx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 28, 12), palaceMat);
      tower.position.set(tx, 14, 10);
      palace.add(tower);
      const tCap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7, 12), palaceMat);
      tCap.position.set(tx, 31.5, 10);
      palace.add(tCap);
    });
    envGroup.add(palace);
  } else if (type === 'NULL_REALM') {
    // Iconic Tournament of Power Central Glowing Pillar + Floating Slabs + Aurora!
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 5.5, 90, 12),
      new THREE.MeshStandardMaterial({
        color: 0x3b2c68,
        emissive: 0x8038e0,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    pillar.position.set(0, 32, -85);
    envGroup.add(pillar);

    const aurora = new THREE.Mesh(
      new THREE.TorusGeometry(240, 28, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xaa44ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    aurora.rotation.x = Math.PI * 0.42;
    aurora.position.y = 110;
    envGroup.add(aurora);
    animatedObjects.push({ obj: aurora, kind: 'aurora', baseY: 110, speed: 0.15, phase: 0 });

    // Floating fractured arena monoliths
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x26283e, roughness: 0.72, flatShading: true });
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 70 + Math.random() * 140;
      const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + Math.random() * 8, 0), slabMat);
      slab.scale.set(1.6, 0.45 + Math.random() * 0.8, 1.3);
      const baseY = 12 + Math.random() * 55;
      slab.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      slab.rotation.set(Math.random() * 0.4, Math.random() * 3, Math.random() * 0.4);
      envGroup.add(slab);
      animatedObjects.push({ obj: slab, kind: 'floatSlab', baseY, speed: 0.6 + Math.random() * 0.8, phase: i });
    }
  } else if (type === 'BEERUS_PLANET') {
    const stump = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 36, 48, 12),
      new THREE.MeshStandardMaterial({ color: 0x7b5230, roughness: 0.9, flatShading: true })
    );
    stump.position.set(0, 22, -135);
    envGroup.add(stump);
    const ringMoon = new THREE.Mesh(
      new THREE.TorusGeometry(45, 2.5, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xf4c8ff, transparent: true, opacity: 0.42 })
    );
    ringMoon.position.set(-140, 145, -240);
    ringMoon.rotation.set(1.2, 0.4, 0.2);
    envGroup.add(ringMoon);
    placeMesaRing(14, 150, 250, 0xc29e68);
  } else if (type === 'RUINS') {
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x4b515e, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const dist = 55 + Math.random() * 165;
      const h = 14 + Math.random() * 44;
      const b = new THREE.Mesh(new THREE.BoxGeometry(8 + Math.random() * 10, h, 8 + Math.random() * 10), debrisMat);
      b.position.set(Math.cos(ang) * dist, h * 0.42, Math.sin(ang) * dist);
      b.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * 3, (Math.random() - 0.5) * 0.22);
      envGroup.add(b);
    }
  } else if (type === 'KORIN') {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 4.0, 180, 14),
      new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.52 })
    );
    tower.position.set(0, 88, -110);
    envGroup.add(tower);
    placeMesaRing(22, 165, 290, 0x3b6e3c);
  } else if (type === 'SUPREME_KAI') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xff80c0,
      emissive: 0x802050,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.15,
      flatShading: true,
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = 85 + Math.random() * 140;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(8 + Math.random() * 7), crystalMat);
      c.scale.set(0.7, 2.1, 0.7);
      c.position.set(Math.cos(ang) * dist, 14, Math.sin(ang) * dist);
      envGroup.add(c);
    }
    placeMesaRing(16, 175, 295, 0xd8c8ca);
  } else if (type === 'KAME_HOUSE') {
    // 1. Custom GLSL sunlit anime ocean with horizontal wave glints, shoreline foam & live fighter aura wakes!
    oceanShader = createAnimeOceanMaterial(0x0c5ea8, 0x2d94c8, 0xcbeaf0, 35.0);
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(mapSize * 1.45, mapSize * 1.45, 72, 72), oceanShader);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.22;
    envGroup.add(ocean);

    // Lush emerald grassy patch right under Kame House
    const grassPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 22, 0.35, 24),
      new THREE.MeshStandardMaterial({ color: 0x4fb348, roughness: 0.9 })
    );
    grassPatch.position.set(0, 0.08, -22);
    grassPatch.receiveShadow = true;
    envGroup.add(grassPatch);

    // 2. Iconic Two-Story Pink KAME HOUSE!
    const house = new THREE.Group();
    house.position.set(0, 0.25, -24);
    const pinkWallMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.65 });
    const redRoofMat = new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.58 });
    const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.52 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x81d4fa, roughness: 0.16, metalness: 0.45 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.78 });

    // Foundation slab
    const found = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.8, 11.4), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.8 }));
    found.position.y = 0.4;
    house.add(found);

    // Ground & second story pink stucco body
    const body = new THREE.Mesh(new THREE.BoxGeometry(12.8, 8.2, 8.8), pinkWallMat);
    body.position.set(0, 4.9, -0.5);
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // Corner white trim beams
    [-6.4, 6.4].forEach((cx) => {
      [-4.9, 3.9].forEach((cz) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.3, 0.35), whiteTrimMat);
        trim.position.set(cx, 4.9, cz);
        house.add(trim);
      });
    });

    // Classic pitched dark-red gable roof (triangular prism via rotated 4-sided cone/cylinder)
    const roofGeo = new THREE.CylinderGeometry(0.1, 8.6, 14.4, 3);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.scale(1, 0.58, 1.0);
    const roof = new THREE.Mesh(roofGeo, redRoofMat);
    roof.position.set(0, 10.7, -0.5);
    roof.rotation.x = Math.PI / 2;
    roof.castShadow = true;
    house.add(roof);

    // Chimney pipe
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.0, 1.1), whiteTrimMat);
    chimney.position.set(4.2, 11.8, -1.8);
    house.add(chimney);

    // Front covered porch roof & white porch railing columns
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.4, 3.2), redRoofMat);
    porchRoof.position.set(0, 4.3, 5.1);
    porchRoof.rotation.x = 0.14;
    house.add(porchRoof);
    [-6.0, -2.5, 2.5, 6.0].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 0.3), whiteTrimMat);
      col.position.set(px, 2.6, 6.3);
      house.add(col);
    });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 0.2), whiteTrimMat);
    railL.position.set(-4.2, 1.8, 6.3);
    house.add(railL);
    const railR = railL.clone();
    railR.position.x = 4.2;
    house.add(railR);

    // Front door & windows (1st and 2nd floor)
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.3, 0.2), woodMat);
    door.position.set(0, 2.45, 3.95);
    house.add(door);

    const addWindow = (wx: number, wy: number, wz: number, w = 2.0, h = 1.65) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.2), whiteTrimMat);
      frame.position.set(wx, wy, wz);
      house.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), glassMat);
      pane.position.set(wx, wy, wz);
      house.add(pane);
    };
    addWindow(-3.9, 2.8, 3.95);
    addWindow(3.9, 2.8, 3.95);
    addWindow(-3.6, 6.8, 3.95);
    addWindow(0, 6.8, 3.95);
    addWindow(3.6, 6.8, 3.95);

    // Painted "KAME HOUSE" wooden signboard mounted above porch!
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#fff8e1';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.strokeStyle = '#b71c1c';
    sCtx.lineWidth = 10;
    sCtx.strokeRect(5, 5, 502, 118);
    sCtx.fillStyle = '#d32f2f';
    sCtx.font = '900 58px sans-serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('KAME HOUSE', 256, 66);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.45),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 4.95, 6.52);
    house.add(sign);

    envGroup.add(house);
    mountains.push({ position: new THREE.Vector3(0, 0, -24), radius: 8.5 });

    // 3. Curved Tropical Palm Trees framing the island!
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8d6338, roughness: 0.9 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x35a83c, roughness: 0.65, side: THREE.DoubleSide });
    const palmSpots: [number, number, number][] = [
      [-15, -20, 0.4], [-22, -10, 1.9], [-18, 12, 2.7], [16, -22, -0.6],
      [23, -12, -1.7], [19, 10, -2.5], [-10, -31, 0.9], [11, -30, -1.1],
    ];
    for (const [px, pz, yaw] of palmSpots) {
      const py = calcHeight(px, pz);
      const palm = new THREE.Group();
      palm.position.set(px, py, pz);
      palm.rotation.y = yaw;
      let cx = 0;
      let cy = 0;
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.025, 0.38 - i * 0.025, 1.8, 7), palmTrunkMat);
        cx += 0.28;
        cy += 1.55;
        seg.position.set(cx, cy, 0);
        seg.rotation.z = -0.18;
        seg.castShadow = true;
        palm.add(seg);
      }
      // Crown of arched tropical palm fronds
      for (let f = 0; f < 7; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.2, 4), palmLeafMat);
        frond.scale.set(0.85, 1, 0.18);
        const a = (f / 7) * Math.PI * 2;
        frond.position.set(cx + Math.cos(a) * 2.1, cy + 0.55, Math.sin(a) * 2.1);
        frond.rotation.set(0, -a, -1.18);
        palm.add(frond);
      }
      envGroup.add(palm);
    }

    // 4. Scattered beach rocks & shells
    addScatterRocks(16, 0xcab898, 22, 34);

    // 5. Distant tropical misty turquoise islets & soft layered coastal mountain ridges along the horizon!
    const mistRidgeMat = new THREE.MeshBasicMaterial({
      color: 0x8cc2d8,
      transparent: true,
      opacity: 0.62,
      fog: true,
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.18;
      const d = 310 + Math.random() * 110;
      const w = 68 + Math.random() * 82;
      const h = 18 + Math.random() * 24;
      const ridgeGeo = new THREE.ConeGeometry(w, h, 7);
      ridgeGeo.scale(1.8, 1.0, 0.55);
      const ridge = new THREE.Mesh(ridgeGeo, mistRidgeMat);
      ridge.position.set(Math.cos(ang) * d, h * 0.25 - 2.0, Math.sin(ang) * d);
      ridge.rotation.y = -ang + Math.PI / 2;
      envGroup.add(ridge);
    }

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.35;
      const d = 140 + Math.random() * 130;
      const islet = createRockMesa(0x889992, 16 + Math.random() * 20, 14 + Math.random() * 15);
      islet.position.set(Math.cos(ang) * d, -4, Math.sin(ang) * d);
      const topGrass = new THREE.Mesh(
        new THREE.CylinderGeometry(10, 12, 2.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x4ba86a, roughness: 0.9 })
      );
      topGrass.position.y = 12;
      islet.add(topGrass);
      envGroup.add(islet);
    }
  }

  return { ground, mountains, animatedObjects, oceanShader };
}

/**
 * Generates a soft radial contact shadow disc sitting flush beneath each fighter so they feel grounded.
 */
export function createContactShadowMesh(): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2.3, 2.3);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return new THREE.Mesh(geo, mat);
}
