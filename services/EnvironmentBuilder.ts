import * as THREE from 'three';
import { MapType } from '../types';

export interface ArenaLightingProfile {
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  exposure: number;
  envIntensity: number;
}

export type ObstacleMaterialKind = 'WOOD' | 'ROCK' | 'CONCRETE' | 'CRYSTAL' | 'METAL';

export interface DestructibleObstacle {
  id: number;
  mesh: THREE.Object3D;
  extraMeshes?: THREE.Object3D[];
  position: THREE.Vector3;
  radius: number;
  height: number;
  material: ObstacleMaterialKind;
  color: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  indestructible?: boolean;
  shakeTimer: number;
  baseX: number;
  baseZ: number;
}

export interface BuiltEnvironment {
  ground: THREE.Mesh;
  mountains: { position: THREE.Vector3; radius: number }[];
  obstacles: DestructibleObstacle[];
  animatedObjects: {
    obj: THREE.Object3D;
    kind: 'cloud' | 'water' | 'floatSlab' | 'aurora' | 'fire' | 'motes' | 'orb';
    baseY: number;
    speed: number;
    phase: number;
  }[];
  oceanShader?: THREE.ShaderMaterial;
  skyShader?: THREE.ShaderMaterial;
  lighting: ArenaLightingProfile;
  ambientMotes?: THREE.Points;
}

const textureCache = new Map<string, THREE.CanvasTexture>();
let moteSpriteCache: THREE.CanvasTexture | null = null;

function makeRepeatingTexture(
  key: string,
  size: number,
  repeat: number,
  isLinear: boolean,
  drawFn: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const fullKey = `${key}_${repeat}_${isLinear ? 'lin' : 'srgb'}`;
  const cached = textureCache.get(fullKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(fullKey, tex);
  return tex;
}

function makeSingleTexture(
  key: string,
  w: number,
  h: number,
  isLinear: boolean,
  drawFn: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
): THREE.CanvasTexture {
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

function getSoftMoteTexture(): THREE.CanvasTexture {
  if (moteSpriteCache) return moteSpriteCache;
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  moteSpriteCache = tex;
  return tex;
}

function hashSeed(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function disposeObjectTree(root: THREE.Object3D) {
  const cachedSet = new Set<THREE.Texture>(textureCache.values());
  if (moteSpriteCache) cachedSet.add(moteSpriteCache);
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh | THREE.InstancedMesh | THREE.Points;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!seenMat.has(m)) {
          seenMat.add(m);
          const anyM = m as unknown as Partial<Record<'map' | 'bumpMap' | 'roughnessMap' | 'normalMap' | 'emissiveMap', THREE.Texture | null>>;
          for (const k of ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap'] as const) {
            const t = anyM[k];
            if (t instanceof THREE.Texture && !cachedSet.has(t)) {
              t.dispose();
            }
          }
          m.dispose();
        }
      }
    }
  });
}

// --- PROCEDURAL PBR TEXTURES (ALBEDO + BUMP RELIEF) ---

function getRockBumpTexture(repeat = 2): THREE.CanvasTexture {
  return makeRepeatingTexture('rock_bump', 256, repeat, true, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    // Horizontal limestone strata bands
    for (let y = 0; y < s; y += 6) {
      const v = Math.floor(85 + hashSeed(y * 1.7) * 115);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, s, 4 + Math.floor(hashSeed(y) * 5));
    }
    // Vertical fracture creases
    for (let i = 0; i < 65; i++) {
      const x = hashSeed(i * 3.1) * s;
      const y = hashSeed(i * 7.3) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(30,30,30,0.48)' : 'rgba(225,225,225,0.35)';
      ctx.lineWidth = 1.5 + hashSeed(i) * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (hashSeed(i + 9) - 0.5) * 14, y + 18 + hashSeed(i + 4) * 32);
      ctx.stroke();
    }
  });
}

function getLimestoneCliffTexture(key: string, baseHex: string, lightHex: string, darkHex: string): THREE.CanvasTexture {
  return makeRepeatingTexture(`cliff_${key}`, 256, 2, false, (ctx, s) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 10) {
      const r = hashSeed(y * 2.3);
      ctx.fillStyle = r < 0.35 ? darkHex : r < 0.72 ? lightHex : baseHex;
      ctx.globalAlpha = 0.28 + r * 0.28;
      ctx.fillRect(0, y, s, 6 + r * 12);
    }
    ctx.globalAlpha = 1;
    // Vertical sun-bleached ridges & dark fissures
    for (let i = 0; i < 120; i++) {
      const x = hashSeed(i * 5.7) * s;
      const y = hashSeed(i * 2.9) * s;
      const w = 3 + hashSeed(i * 1.1) * 12;
      const h = 16 + hashSeed(i * 4.3) * 44;
      ctx.fillStyle = i % 3 === 0 ? darkHex : lightHex;
      ctx.globalAlpha = 0.14 + hashSeed(i + 2) * 0.16;
      ctx.fillRect(x, y, w, h);
    }
    ctx.globalAlpha = 1;
  });
}

function getTerrainTextures(type: MapType): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const bump = makeRepeatingTexture(`tbump_${type}`, 256, 28, true, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    if (type === 'TIME_CHAMBER' || type === 'CELL_ARENA' || type === 'TOURNAMENT') {
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.beginPath();
      ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
      ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
      ctx.stroke();
      for (let i = 0; i < 200; i++) {
        const v = Math.floor(110 + hashSeed(i * 5.1) * 40);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(hashSeed(i * 2.2) * s, hashSeed(i * 8.1) * s, 5, 5);
      }
      return;
    }
    for (let i = 0; i < 600; i++) {
      const v = Math.floor(75 + hashSeed(i * 3.7) * 110);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hashSeed(i * 1.9) * s, hashSeed(i * 4.1) * s, 4 + hashSeed(i) * 14, 3 + hashSeed(i + 5) * 9);
    }
  });

  switch (type) {
    case 'NAMEK':
      return {
        map: makeRepeatingTexture('namek_ground_v2', 256, 36, false, (ctx, s) => {
          ctx.fillStyle = '#43a8c4';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 420; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#2e88a6' : i % 3 === 1 ? '#5ec6db' : '#85dce8';
            ctx.fillRect(hashSeed(i * 3.1) * s, hashSeed(i * 7.2) * s, 5 + hashSeed(i) * 14, 3 + hashSeed(i + 2) * 8);
          }
          // Subtle pale limestone patches peaking through the teal grass
          for (let i = 0; i < 36; i++) {
            ctx.fillStyle = 'rgba(235, 224, 198, 0.34)';
            ctx.beginPath();
            ctx.ellipse(hashSeed(i * 9.1) * s, hashSeed(i * 4.4) * s, 8 + hashSeed(i) * 16, 4 + hashSeed(i + 7) * 9, hashSeed(i), 0, Math.PI * 2);
            ctx.fill();
          }
        }),
        bumpMap: bump,
      };
    case 'PLAINS':
    case 'VALLEY':
    case 'KORIN':
      return {
        map: makeRepeatingTexture(`grass_v2_${type}`, 256, 38, false, (ctx, s) => {
          ctx.fillStyle = type === 'KORIN' ? '#2c6d36' : type === 'VALLEY' ? '#469e46' : '#4fa842';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 520; i++) {
            const p = i % 4;
            ctx.fillStyle = p === 0 ? '#367d30' : p === 1 ? '#5db94c' : p === 2 ? '#78c95b' : '#429039';
            ctx.fillRect(hashSeed(i * 3.3) * s, hashSeed(i * 5.7) * s, 4 + hashSeed(i) * 13, 2 + hashSeed(i + 3) * 7);
          }
          for (let i = 0; i < 36; i++) {
            ctx.fillStyle = 'rgba(136,108,68,0.22)';
            ctx.beginPath();
            ctx.ellipse(hashSeed(i * 6.2) * s, hashSeed(i * 2.8) * s, 8 + hashSeed(i) * 15, 4 + hashSeed(i + 1) * 7, hashSeed(i), 0, Math.PI * 2);
            ctx.fill();
          }
        }),
        bumpMap: bump,
      };
    case 'CANYON':
      return {
        map: makeRepeatingTexture('canyon_v2', 256, 28, false, (ctx, s) => {
          ctx.fillStyle = '#bd7044';
          ctx.fillRect(0, 0, s, s);
          for (let y = 0; y < s; y += 12) {
            ctx.fillStyle = y % 24 === 0 ? 'rgba(128,54,28,0.34)' : 'rgba(240,178,124,0.28)';
            ctx.fillRect(0, y, s, 6 + hashSeed(y) * 8);
          }
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#8d4826' : '#dc9160';
            ctx.fillRect(hashSeed(i * 4.1) * s, hashSeed(i * 8.3) * s, 10 + hashSeed(i) * 20, 3 + hashSeed(i) * 6);
          }
        }),
        bumpMap: bump,
      };
    case 'WASTELAND':
    case 'RUINS':
      return {
        map: makeRepeatingTexture('ruins_future_asphalt_v3', 256, 26, false, (ctx, s) => {
          ctx.fillStyle = '#4e5b54';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = i % 3 === 0 ? 'rgba(34,44,40,0.42)' : i % 3 === 1 ? 'rgba(116,134,122,0.28)' : 'rgba(72,88,78,0.34)';
            ctx.fillRect(hashSeed(i * 3.1) * s, hashSeed(i * 6.9) * s, 5 + hashSeed(i) * 14, 4 + hashSeed(i) * 10);
          }
          ctx.strokeStyle = '#1f2824';
          ctx.lineWidth = 2.6;
          for (let i = 0; i < 34; i++) {
            ctx.beginPath();
            const x = hashSeed(i * 2.1) * s;
            const y = hashSeed(i * 5.9) * s;
            ctx.moveTo(x, y);
            ctx.lineTo(x + (hashSeed(i + 1) - 0.5) * 62, y + (hashSeed(i + 3) - 0.5) * 62);
            ctx.stroke();
          }
        }),
        bumpMap: bump,
      };
    case 'TIME_CHAMBER':
      return {
        map: makeRepeatingTexture('chamber_white_v3', 256, 20, false, (ctx, s) => {
          ctx.fillStyle = '#f8f5f6';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 40; i++) {
            ctx.fillStyle = i % 2 === 0 ? 'rgba(238,228,238,0.18)' : 'rgba(255,255,255,0.45)';
            ctx.fillRect(hashSeed(i * 2.2) * s, hashSeed(i * 6.4) * s, 44, 44);
          }
        }),
        bumpMap: bump,
      };
    case 'NULL_REALM':
      return {
        map: makeRepeatingTexture('null_void_floor', 256, 30, false, (ctx, s) => {
          ctx.fillStyle = '#120e1c';
          ctx.fillRect(0, 0, s, s);
          ctx.strokeStyle = '#2d234a';
          ctx.lineWidth = 3;
          ctx.strokeRect(4, 4, s / 2 - 8, s / 2 - 8);
          ctx.strokeRect(s / 2 + 4, 4, s / 2 - 8, s / 2 - 8);
          ctx.strokeRect(4, s / 2 + 4, s / 2 - 8, s / 2 - 8);
          ctx.strokeRect(s / 2 + 4, s / 2 + 4, s / 2 - 8, s / 2 - 8);
        }),
        bumpMap: bump,
      };
    case 'BEERUS_PLANET':
      return {
        map: makeRepeatingTexture('beerus_v2', 256, 32, false, (ctx, s) => {
          ctx.fillStyle = '#caa76f';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 360; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#a98550' : i % 3 === 1 ? '#e2c590' : '#85a65c';
            ctx.globalAlpha = i % 3 === 2 ? 0.25 : 0.72;
            ctx.fillRect(hashSeed(i * 4.2) * s, hashSeed(i * 7.8) * s, 6 + hashSeed(i) * 16, 3 + hashSeed(i) * 8);
          }
          ctx.globalAlpha = 1;
        }),
        bumpMap: bump,
      };
    case 'KAME_HOUSE':
      return {
        map: makeRepeatingTexture('kame_sand_v2', 256, 32, false, (ctx, s) => {
          ctx.fillStyle = '#f3dea2';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 360; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#e3c47a' : i % 3 === 1 ? '#fcecc0' : 'rgba(196,158,92,0.34)';
            ctx.fillRect(hashSeed(i * 5.2) * s, hashSeed(i * 2.1) * s, 6 + hashSeed(i) * 14, 3 + hashSeed(i) * 6);
          }
          ctx.strokeStyle = 'rgba(205,172,102,0.28)';
          ctx.lineWidth = 3;
          for (let y = 16; y < s; y += 32) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(s * 0.33, y + 6, s * 0.66, y - 6, s, y);
            ctx.stroke();
          }
        }),
        bumpMap: bump,
      };
    case 'SUPREME_KAI':
      return {
        map: makeRepeatingTexture('kai_emerald_v3', 256, 36, false, (ctx, s) => {
          ctx.fillStyle = '#58c05a';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 420; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#42a44a' : i % 3 === 1 ? '#78dc6c' : '#328842';
            ctx.globalAlpha = i % 3 === 2 ? 0.45 : 0.72;
            ctx.fillRect(hashSeed(i * 2.9) * s, hashSeed(i * 8.4) * s, 6 + hashSeed(i) * 14, 3 + hashSeed(i) * 8);
          }
          ctx.globalAlpha = 1;
          // Crisp painted anime grass stroke tufts
          ctx.strokeStyle = '#2d7a3a';
          ctx.lineWidth = 2;
          for (let i = 0; i < 90; i++) {
            const gx = hashSeed(i * 4.3) * s;
            const gy = hashSeed(i * 7.1) * s;
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx - 3, gy - 7);
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx + 3, gy - 8);
            ctx.stroke();
          }
        }),
        bumpMap: bump,
      };
    default:
      return {
        map: makeRepeatingTexture('arena_grass_v2', 256, 36, false, (ctx, s) => {
          ctx.fillStyle = '#4da647';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 380; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#3c8a36' : i % 3 === 1 ? '#69c25d' : '#7ed168';
            ctx.fillRect(hashSeed(i * 3.5) * s, hashSeed(i * 6.1) * s, 9 + hashSeed(i) * 8, 5 + hashSeed(i) * 6);
          }
        }),
        bumpMap: bump,
      };
  }
}

function getStageTileTextures(tileColor: string, lineColor: string, tilesPerSide = 6): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const map = makeRepeatingTexture(`stage_v2_${tileColor}_${lineColor}_${tilesPerSide}`, 256, tilesPerSide, false, (ctx, s) => {
    ctx.fillStyle = tileColor;
    ctx.fillRect(0, 0, s, s);
    // Realistic weathered concrete scuffs & speckles
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(60,55,48,0.08)';
      ctx.fillRect(hashSeed(i * 3.1) * s, hashSeed(i * 7.4) * s, 4 + hashSeed(i) * 20, 4 + hashSeed(i + 1) * 16);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 7;
    ctx.strokeRect(3.5, 3.5, s - 7, s - 7);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.strokeRect(9, 9, s - 18, s - 18);
  });
  const bumpMap = makeRepeatingTexture(`stage_bump_${tilesPerSide}`, 256, tilesPerSide, true, (ctx, s) => {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 200; i++) {
      const v = Math.floor(170 + hashSeed(i * 2.5) * 65);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(hashSeed(i * 1.4) * s, hashSeed(i * 6.2) * s, 10, 10);
    }
    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, s - 8, s - 8);
  });
  return { map, bumpMap };
}

/**
 * Iconic Tournament of Power / Null Realm spinning-top inlaid stone deck texture
 * modeled closely after the reference screenshot (radial terracotta, ivory, slate-blue, charcoal bands).
 */
function getNullRealmDeckTexture(): THREE.CanvasTexture {
  return makeSingleTexture('null_realm_radial_deck', 1024, 1024, false, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#252630';
    ctx.fillRect(0, 0, w, h);

    const drawSegmentedRing = (rIn: number, rOut: number, segs: number, colors: string[], lineCol = '#161720') => {
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rOut, a0, a1);
        ctx.arc(cx, cy, rIn, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    };

    const drawTriangleRing = (rIn: number, rOut: number, count: number, cA: string, cB: string) => {
      for (let i = 0; i < count; i++) {
        const a0 = (i / count) * Math.PI * 2;
        const aMid = ((i + 0.5) / count) * Math.PI * 2;
        const a1 = ((i + 1) / count) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn);
        ctx.lineTo(cx + Math.cos(aMid) * rOut, cy + Math.sin(aMid) * rOut);
        ctx.lineTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
        ctx.closePath();
        ctx.fillStyle = cA;
        ctx.fill();
        ctx.strokeStyle = '#17171f';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(aMid) * rOut, cy + Math.sin(aMid) * rOut);
        ctx.lineTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
        ctx.lineTo(cx + Math.cos(a1 + (Math.PI / count)) * rOut, cy + Math.sin(a1 + (Math.PI / count)) * rOut);
        ctx.closePath();
        ctx.fillStyle = cB;
        ctx.fill();
        ctx.stroke();
      }
    };

    // Outer slate & gold beveled border
    drawSegmentedRing(455, 510, 48, ['#282c38', '#3c4152', '#313444']);
    drawSegmentedRing(428, 455, 64, ['#9a6c3e', '#d6c19a', '#646e78']);
    // Bold iconic alternating terracotta/ivory triangle band
    drawTriangleRing(325, 428, 36, '#d9d0be', '#9b5c37');
    // Middle slate-blue stone blocks
    drawSegmentedRing(265, 325, 36, ['#485d70', '#607484', '#384654']);
    drawSegmentedRing(232, 265, 48, ['#c5aa76', '#333642']);
    // Inner teal/ochre geometric mosaic
    drawTriangleRing(155, 232, 24, '#e0d6c2', '#4c6d75');
    drawSegmentedRing(95, 155, 24, ['#8f5534', '#d8cdb8', '#3f525c']);
    drawSegmentedRing(42, 95, 16, ['#3a3946', '#c8a96e']);
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#e8dfc9';
    ctx.fill();

    // Subtle stone battle scuff noise over entire deck
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(hashSeed(i * 4.7) * w, hashSeed(i * 9.3) * h, 4 + hashSeed(i) * 14, 2 + hashSeed(i + 3) * 10);
    }
  });
}

function getThatchedRoofTexture(): THREE.CanvasTexture {
  return makeRepeatingTexture('budokai_thatch', 256, 3, false, (ctx, s) => {
    ctx.fillStyle = '#c89b44';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) {
      const x = hashSeed(i * 3.1) * s;
      const y = hashSeed(i * 7.5) * s;
      ctx.strokeStyle = i % 3 === 0 ? '#e6c36c' : i % 3 === 1 ? '#9e7028' : '#d6ab4c';
      ctx.lineWidth = 2 + hashSeed(i) * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (hashSeed(i + 2) - 0.5) * 6, y + 18 + hashSeed(i) * 22);
      ctx.stroke();
    }
  });
}

// --- ANIMATED GLSL SKY DOME (CUMULUS CLOUDS, PASTEL NAMEK CLOUDS, COSMIC NEBULA) ---

function createSkyDome(opts: {
  topHex: number;
  midHex: number;
  horizonHex: number;
  sunDir: THREE.Vector3;
  sunHex: number;
  cloudColor?: number;
  cloudTint?: number;
  cloudAmount?: number;
  addStars?: boolean;
  isNebula?: boolean;
}): { mesh: THREE.Mesh; shader: THREE.ShaderMaterial } {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(opts.topHex) },
      uMidColor: { value: new THREE.Color(opts.midHex) },
      uHorizonColor: { value: new THREE.Color(opts.horizonHex) },
      uSunDir: { value: opts.sunDir.clone().normalize() },
      uSunColor: { value: new THREE.Color(opts.sunHex) },
      uCloudColor: { value: new THREE.Color(opts.cloudColor ?? 0xffffff) },
      uCloudTint: { value: new THREE.Color(opts.cloudTint ?? opts.horizonHex) },
      uCloudAmount: { value: opts.cloudAmount ?? 0.65 },
      uHasStars: { value: opts.addStars ? 1.0 : 0.0 },
      uIsNebula: { value: opts.isNebula ? 1.0 : 0.0 },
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
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudTint;
      uniform float uCloudAmount;
      uniform float uHasStars;
      uniform float uIsNebula;
      varying vec3 vWorldDir;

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

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.30, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.88, h));

        // Swirling volumetric dark crimson/violet/indigo cosmic nebula (Null Realm / Beerus!)
        if (uIsNebula > 0.5) {
          float phi = atan(dir.z, dir.x);
          vec2 nUv = vec2(phi * 1.65 + uTime * 0.015, dir.y * 2.8 - uTime * 0.012);
          float swirl = fbm(nUv * 1.3 + vec2(fbm(nUv * 1.9 + uTime * 0.01), 0.0));
          float wisps = fbm(nUv * 2.6 - vec2(uTime * 0.018, swirl * 2.2));
          vec3 crimson = vec3(0.42, 0.11, 0.22);
          vec3 violet = vec3(0.24, 0.14, 0.42);
          vec3 teal = vec3(0.10, 0.28, 0.32);
          vec3 smoke = mix(vec3(0.03, 0.02, 0.06), crimson, smoothstep(0.32, 0.78, swirl));
          smoke = mix(smoke, violet, smoothstep(0.38, 0.84, wisps) * 0.75);
          smoke = mix(smoke, teal, smoothstep(0.62, 0.92, swirl * wisps * 1.8) * 0.45);
          col = mix(col, smoke, 0.84);
        } else if (uCloudAmount > 0.01 && h > 0.01 && h < 0.88) {
          // Billowing sunlit animated cumulus clouds across sky horizon band
          vec2 cUv = dir.xz / max(0.22, dir.y + 0.18);
          vec2 drift = vec2(uTime * 0.014, uTime * 0.006);
          float n = fbm(cUv * 0.82 + drift);
          float detail = fbm(cUv * 2.1 - drift * 0.6);
          float mask = smoothstep(0.44, 0.74, n * 0.75 + detail * 0.38);
          mask *= smoothstep(0.01, 0.14, h) * smoothstep(0.84, 0.22, h) * uCloudAmount;
          float lit = smoothstep(0.36, 0.72, n + dot(dir, uSunDir) * 0.22);
          vec3 cCol = mix(uCloudTint, uCloudColor, lit);
          col = mix(col, cCol, clamp(mask, 0.0, 0.92));
        }

        // Crisp sun disc + soft Mie scattering halo
        float sunDot = max(dot(dir, uSunDir), 0.0);
        float halo = pow(sunDot, 7.0) * (uIsNebula > 0.5 ? 0.24 : 0.34);
        float glow = pow(sunDot, 64.0) * 0.68;
        float disc = smoothstep(0.996, 0.9985, sunDot);
        col += uSunColor * (halo + glow) + vec3(1.0, 0.98, 0.92) * disc * (1.0 - uIsNebula * 0.75);

        // Twinkling starfield for cosmic realms
        if (uHasStars > 0.5 && dir.y > -0.35) {
          vec2 starUv = floor(vec2(atan(dir.z, dir.x) * 110.0, dir.y * 135.0));
          float s = hash(starUv);
          if (s > 0.991) {
            float tw = 0.65 + 0.35 * sin(uTime * 3.0 + s * 90.0);
            col += vec3(0.9, 0.94, 1.0) * tw * smoothstep(0.991, 1.0, s);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1150, 36, 24), mat);
  dome.renderOrder = -10;
  return { mesh: dome, shader: mat };
}

// --- UPGRADED FRESNEL REFLECTIVE ANIME WATER & LAGOON SHADER ---

function createRealisticWaterMaterial(
  deepHex: number,
  midHex: number,
  horizonHex: number,
  skyReflectHex: number,
  sunDir: THREE.Vector3,
  islandRadius = 0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uSkyReflectColor: { value: new THREE.Color(skyReflectHex) },
      uSunDir: { value: sunDir.clone().normalize() },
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
        wp.y += sin(wp.x * 0.09 + uTime * 1.45) * 0.14 + cos(wp.z * 0.12 - uTime * 1.15) * 0.11;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSkyReflectColor;
      uniform vec3 uSunDir;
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
        vec3 toCam = cameraPosition - vWorldPos;
        float distCam = length(toCam);
        vec3 viewDir = toCam / max(0.001, distCam);
        float horizonBlend = smoothstep(70.0, 420.0, distCam);
        float nearBlend = smoothstep(10.0, 110.0, distCam);

        // Dual animated ripple wave normal perturbation
        float r1 = noise(vec2(vWorldPos.x * 0.14 + uTime * 0.24, vWorldPos.z * 0.56 - uTime * 0.36));
        float r2 = noise(vec2(vWorldPos.x * 0.24 - uTime * 0.20, vWorldPos.z * 0.92 + uTime * 0.32));
        vec3 norm = normalize(vec3((r1 - 0.5) * 0.18, 1.0, (r2 - 0.5) * 0.22));

        // Authentic Fresnel sky-hue mirror reflection (gives Namek lagoon & Kame ocean realistic sheen!)
        float fresnel = pow(1.0 - max(dot(norm, viewDir), 0.0), 3.4);
        vec3 baseWater = mix(uDeepColor, uMidColor, nearBlend);
        vec3 col = mix(baseWater, uSkyReflectColor, clamp(0.16 + fresnel * 0.68, 0.0, 0.82));

        // Crisp sun specular shimmer glints across ripples
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(norm, halfVec), 0.0), 84.0);
        float waveGlint = smoothstep(0.64, 0.82, r1 * 0.58 + r2 * 0.42);
        col = mix(col, vec3(0.95, 0.995, 1.0), waveGlint * 0.32 * (1.0 - horizonBlend * 0.65));
        col += vec3(1.0, 0.97, 0.88) * spec * 1.15;

        // Pale shallow turquoise + animated shoreline foam
        if (uIslandRadius > 0.5) {
          float rIsl = length(vWorldPos.xz);
          float shallow = smoothstep(uIslandRadius + 26.0, uIslandRadius - 2.0, rIsl);
          col = mix(col, vec3(0.24, 0.86, 0.92), shallow * 0.55);
          float foamBand = smoothstep(1.9, 0.0, abs(rIsl - (uIslandRadius + 2.8 + sin(uTime * 1.9 + atan(vWorldPos.z, vWorldPos.x) * 4.0) * 1.3)));
          col = mix(col, vec3(0.96, 0.995, 1.0), foamBand * 0.76);
        }

        // Dynamic fighter wake depression rings
        vec2 dp = vWorldPos.xz - uPlayerPos.xz;
        float rP = length(dp);
        float shadowP = smoothstep(9.5, 1.5, rP) * (0.28 + uPlayerWake * 0.24);
        float wakeP = smoothstep(0.95, 0.0, abs(fract(rP * 0.22 - uTime * 1.15) - 0.5)) * smoothstep(13.0, 2.2, rP) * smoothstep(0.6, 2.4, rP) * uPlayerWake;

        vec2 de = vWorldPos.xz - uEnemyPos.xz;
        float rE = length(de);
        float shadowE = smoothstep(7.5, 1.5, rE) * (0.22 + uEnemyWake * 0.20);
        float wakeE = smoothstep(0.85, 0.0, abs(fract(rE * 0.25 - uTime * 1.1) - 0.5)) * smoothstep(10.0, 2.0, rE) * smoothstep(0.6, 2.2, rE) * uEnemyWake;

        col = mix(col, uDeepColor * 0.55, clamp(shadowP + shadowE, 0.0, 0.55));
        col = mix(col, vec3(0.96, 0.995, 1.0), clamp((wakeP + wakeE) * 0.82, 0.0, 0.88));
        col = mix(col, uHorizonColor, horizonBlend);

        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

// --- COMPOSITE MULTI-PART PROCEDURAL PROPS & FOLIAGE ---

function createFluffyCloud(tintHex = 0xffffff, baseHex = 0xeaf4ff): THREE.Group {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.94, metalness: 0.0 });
  const underMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.96, metalness: 0.0 });
  const puffs: [number, number, number, number, number, number, boolean][] = [
    [0, 0, 0, 15, 7.5, 11, true],
    [-12, -1.6, 2, 11, 5.5, 8.5, false],
    [13, -1.2, -2, 12, 6, 9, false],
    [4, 4.4, 1, 9.5, 5.5, 7.5, true],
    [-5, 3.4, -1, 8.5, 4.8, 7, true],
  ];
  for (const [x, y, z, sx, sy, sz, top] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 2), top ? topMat : underMat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

/**
 * Layered striated rock mesa / limestone cliff with PBR bump relief and grass-ledge shelf!
 */
function createLayeredCliff(
  rockTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  height: number,
  radius: number,
  capGrassHex?: number
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: rockTex,
    bumpMap: bumpTex,
    bumpScale: 0.65,
    roughness: 0.86,
    metalness: 0.02,
  });
  const grassMat = capGrassHex !== undefined
    ? new THREE.MeshStandardMaterial({ color: capGrassHex, roughness: 0.92 })
    : null;

  const tiers = [
    { rTop: radius * 0.82, rBot: radius * 1.18, h: height * 0.44, y: height * 0.20, ox: 0, oz: 0 },
    { rTop: radius * 0.58, rBot: radius * 0.86, h: height * 0.34, y: height * 0.55, ox: (Math.random() - 0.5) * radius * 0.14, oz: (Math.random() - 0.5) * radius * 0.14 },
    { rTop: radius * 0.34, rBot: radius * 0.58, h: height * 0.26, y: height * 0.82, ox: (Math.random() - 0.5) * radius * 0.16, oz: (Math.random() - 0.5) * radius * 0.16 },
  ];

  for (const t of tiers) {
    const geo = new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 11);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(t.ox, t.y, t.oz);
    mesh.rotation.y = Math.random() * Math.PI * 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    if (grassMat) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(t.rTop * 1.03, t.rTop * 1.08, 1.35, 11), grassMat);
      cap.position.set(t.ox, t.y + t.h * 0.5 - 0.2, t.oz);
      cap.receiveShadow = true;
      g.add(cap);
    }
  }
  return g;
}

/**
 * Dense instanced grass blade tufts (crossed angled blades per tuft) for lush realistic meadow/Namek carpets!
 */
function createInstancedGrassTufts(
  count: number,
  colorA: number,
  colorB: number,
  minDist: number,
  maxDist: number,
  calcHeight: (x: number, z: number) => number,
  skipFn?: (x: number, z: number) => boolean
): THREE.InstancedMesh {
  const bladeH = 1.65;
  const bladeW = 0.28;
  // Crossed 3-blade tuft geometry built from merged planes
  const posArr: number[] = [];
  const normArr: number[] = [];
  const addTri = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
    posArr.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
    normArr.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  };
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * Math.PI;
    const dx = Math.cos(a) * bladeW;
    const dz = Math.sin(a) * bladeW;
    const tipX = Math.cos(a + 0.5) * 0.18;
    const tipZ = Math.sin(a + 0.5) * 0.18;
    addTri(-dx, 0, -dz, dx, 0, dz, tipX, bladeH, tipZ);
    // Flanking curved shorter blade
    const ox = -Math.sin(a) * 0.28;
    const oz = Math.cos(a) * 0.28;
    addTri(ox - dx * 0.8, 0, oz - dz * 0.8, ox + dx * 0.8, 0, oz + dz * 0.8, ox * 1.6, bladeH * 0.78, oz * 1.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const tmpCol = new THREE.Color();

  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < count * 5) {
    attempts++;
    const ang = hashSeed(attempts * 3.17) * Math.PI * 2;
    const t = Math.sqrt(hashSeed(attempts * 7.83));
    const d = minDist + t * (maxDist - minDist);
    const x = Math.cos(ang) * d;
    const z = Math.sin(ang) * d;
    if (skipFn && skipFn(x, z)) continue;
    const y = calcHeight(x, z);
    if (y < -0.95) continue;

    const sc = 0.72 + hashSeed(attempts * 2.13) * 0.92;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(
      (hashSeed(attempts * 5.1) - 0.5) * 0.22,
      hashSeed(attempts * 9.7) * Math.PI * 2,
      (hashSeed(attempts * 4.3) - 0.5) * 0.22
    );
    dummy.scale.set(sc * 1.1, sc, sc * 1.1);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    tmpCol.copy(cA).lerp(cB, hashSeed(attempts * 1.71));
    inst.setColorAt(placed, tmpCol);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Tall slender Namekian Ajisa/Palm tree matching the reference turquoise foliage!
 */
function createNamekPalmTree(trunkMat: THREE.Material, leafMat: THREE.Material, height = 14): THREE.Group {
  const g = new THREE.Group();
  let cx = 0;
  let cy = 0;
  const segs = 6;
  const segH = height / segs;
  for (let i = 0; i < segs; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 - i * 0.02, 0.31 - i * 0.02, segH * 1.12, 7),
      trunkMat
    );
    seg.position.set(cx, cy + segH * 0.5, 0);
    seg.rotation.z = -0.05;
    seg.castShadow = true;
    g.add(seg);
    cx += 0.14;
    cy += segH;
  }
  for (let f = 0; f < 10; f++) {
    const a = (f / 10) * Math.PI * 2;
    const tilt = 0.8 + (f % 2) * 0.38;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 5), leafMat);
    frond.scale.set(0.9, 1.0, 0.24);
    frond.position.set(cx + Math.cos(a) * 1.9, cy + 0.5 - (f % 2) * 0.45, Math.sin(a) * 1.9);
    frond.rotation.set(0, -a, -tilt);
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

/**
 * Iconic white domed Namekian house with glossy blue porthole windows and arched doorway.
 */
function createNamekianHut(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.45, metalness: 0.05 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1a56db, roughness: 0.18, metalness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd0dce6, roughness: 0.55 });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), domeMat);
  dome.position.y = -0.3;
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(5.25, 5.5, 0.75, 22), trimMat);
  baseRing.position.y = 0.25;
  g.add(baseRing);

  // Arched recessed doorway
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.5, 0.65), trimMat);
  door.position.set(0, 1.25, 4.95);
  g.add(door);
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.1, 0.72), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 }));
  doorInner.position.set(0, 1.1, 5.0);
  g.add(doorInner);

  // Blue porthole windows encircling dome
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    if (Math.abs(Math.sin(a) - 1) < 0.08 && Math.cos(a) > 0.85) continue;
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10), winMat);
    w.scale.set(1, 0.82, 0.45);
    w.position.set(Math.sin(a) * 4.55, 2.25, Math.cos(a) * 4.55);
    w.rotation.y = a;
    g.add(w);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Multi-part curved tropical palm tree (Tournament & Kame House).
 */
function createTropicalPalm(trunkMat: THREE.Material, leafMat: THREE.Material, scale = 1): THREE.Group {
  const palm = new THREE.Group();
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.025, 0.39 - i * 0.025, 1.9, 7), trunkMat);
    cx += 0.28;
    cy += 1.6;
    seg.position.set(cx, cy, 0);
    seg.rotation.z = -0.17;
    seg.castShadow = true;
    palm.add(seg);
  }
  for (let f = 0; f < 9; f++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.88, 5.6, 4), leafMat);
    frond.scale.set(0.85, 1, 0.18);
    const a = (f / 9) * Math.PI * 2;
    frond.position.set(cx + Math.cos(a) * 2.2, cy + 0.55, Math.sin(a) * 2.2);
    frond.rotation.set(0, -a, -1.16);
    palm.add(frond);
  }
  palm.scale.setScalar(scale);
  return palm;
}

/**
 * Multi-part leafy oak tree (Plains / Valley / Korin foothills).
 */
function createLeafyOak(trunkMat: THREE.Material, leafA: THREE.Material, leafB: THREE.Material, height = 7.5): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.82, height, 8), trunkMat);
  trunk.position.y = height * 0.5;
  trunk.castShadow = true;
  g.add(trunk);
  const clusters: [number, number, number, number, boolean][] = [
    [0, height + 1.8, 0, 3.6, true],
    [-2.0, height + 0.7, 1.1, 2.5, false],
    [2.1, height + 0.9, -0.8, 2.6, false],
    [0.4, height + 3.2, -0.6, 2.4, true],
  ];
  for (const [x, y, z, r, bright] of clusters) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), bright ? leafA : leafB);
    puff.scale.set(1.12, 0.88, 1.08);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

/**
 * Drifting atmospheric motes (pollen, spores, cosmic dust, embers, pink petals, sea spray).
 */
function createAmbientMotes(count: number, colorHex: number, spread: number, maxHeight: number, size: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (hashSeed(i * 4.1) - 0.5) * spread * 2;
    positions[i * 3 + 1] = 1.5 + hashSeed(i * 8.3) * maxHeight;
    positions[i * 3 + 2] = (hashSeed(i * 2.7) - 0.5) * spread * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex,
    map: getSoftMoteTexture(),
    size,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// --- MAIN ARENA BUILDER (ALL 14 ARENAS) ---

export function buildArenaEnvironment(
  envGroup: THREE.Group,
  scene: THREE.Scene,
  type: MapType,
  calcHeight: (x: number, z: number) => number
): BuiltEnvironment {
  disposeObjectTree(envGroup);
  envGroup.clear();

  const mountains: { position: THREE.Vector3; radius: number }[] = [];
  const obstacles: DestructibleObstacle[] = [];
  let nextObstacleId = 1;
  const registerObstacle = (
    mesh: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    material: ObstacleMaterialKind,
    color: number,
    hp: number,
    indestructible = false,
    extraMeshes?: THREE.Object3D[]
  ) => {
    obstacles.push({
      id: nextObstacleId++,
      mesh,
      extraMeshes,
      position: new THREE.Vector3(x, y, z),
      radius,
      height,
      material,
      color,
      hp,
      maxHp: hp,
      destroyed: false,
      indestructible,
      shakeTimer: 0,
      baseX: mesh.position.x,
      baseZ: mesh.position.z,
    });
  };
  const animatedObjects: BuiltEnvironment['animatedObjects'] = [];
  let oceanShader: THREE.ShaderMaterial | undefined;
  let ambientMotes: THREE.Points | undefined;

  // Per-arena lighting & sky defaults (calibrated warm/cool 3-point rig!)
  let topHex = 0x1b64c8;
  let midHex = 0x52a8f2;
  let horizonHex = 0xcfeaff;
  let sunHex = 0xfff0c2;
  let cloudColor = 0xffffff;
  let cloudTint = 0xcfe3f8;
  let cloudAmount = 0.72;
  let sunDir = new THREE.Vector3(0.45, 0.44, -0.76);
  let fogNear = 135;
  let fogFar = 540;
  let addStars = false;
  let isNebula = false;
  let addFloatingClouds = true;

  let lighting: ArenaLightingProfile = {
    hemiSky: 0xdceeff,
    hemiGround: 0x5b6c4f,
    hemiIntensity: 1.4,
    keyColor: 0xfff5e0,
    keyIntensity: 2.35,
    keyPos: [26, 46, 22],
    rimColor: 0xa0d0ff,
    rimIntensity: 0.95,
    rimPos: [-22, 20, -24],
    exposure: 1.08,
    envIntensity: 0.5,
  };

  if (type === 'NAMEK') {
    // Matches Reference 1: dreamy mint-aqua sky + pastel pink cumulus clouds!
    topHex = 0x3ecfb2;
    midHex = 0x8be9d4;
    horizonHex = 0xdff7ec;
    cloudColor = 0xfce7f0;
    cloudTint = 0xe9b8d2;
    cloudAmount = 0.88;
    sunHex = 0xfff4cf;
    sunDir = new THREE.Vector3(0.52, 0.5, -0.68);
    fogNear = 150;
    fogFar = 560;
    lighting = {
      hemiSky: 0xd4fff2,
      hemiGround: 0x3f8f96,
      hemiIntensity: 1.55,
      keyColor: 0xfff8e6,
      keyIntensity: 2.45,
      keyPos: [30, 48, 22],
      rimColor: 0xffd2ea,
      rimIntensity: 1.05,
      rimPos: [-24, 22, -26],
      exposure: 1.12,
      envIntensity: 0.58,
    };
  } else if (type === 'NULL_REALM') {
    // Matches Reference 2: deep swirling crimson/violet/indigo cosmic nebula!
    topHex = 0x09050e;
    midHex = 0x1b1024;
    horizonHex = 0x2f182e;
    sunHex = 0xffe4ad;
    sunDir = new THREE.Vector3(-0.38, 0.34, -0.86);
    fogNear = 280;
    fogFar = 920;
    addStars = true;
    isNebula = true;
    addFloatingClouds = false;
    lighting = {
      hemiSky: 0x7c5ca8,
      hemiGround: 0x3a2626,
      hemiIntensity: 1.25,
      keyColor: 0xffe8c0,
      keyIntensity: 2.35,
      keyPos: [-24, 38, -28],
      rimColor: 0x9064e0,
      rimIntensity: 1.2,
      rimPos: [26, 18, 26],
      exposure: 1.15,
      envIntensity: 0.65,
    };
  } else if (type === 'TOURNAMENT') {
    // Matches Reference 3: crisp sunlit blue sky + towering bright white cumulus!
    topHex = 0x1c7be0;
    midHex = 0x5cb6f8;
    horizonHex = 0xd6efff;
    cloudColor = 0xffffff;
    cloudTint = 0xd8ecfc;
    cloudAmount = 0.82;
    sunHex = 0xfff8dc;
    sunDir = new THREE.Vector3(0.42, 0.52, -0.74);
    fogNear = 210;
    fogFar = 740;
    lighting = {
      hemiSky: 0xd8eeff,
      hemiGround: 0x8a826f,
      hemiIntensity: 1.5,
      keyColor: 0xfff7e2,
      keyIntensity: 2.55,
      keyPos: [28, 50, 26],
      rimColor: 0xb6dcff,
      rimIntensity: 0.9,
      rimPos: [-24, 18, -22],
      exposure: 1.09,
      envIntensity: 0.52,
    };
  } else if (type === 'CANYON') {
    topHex = 0x5c2b66;
    midHex = 0xe87338;
    horizonHex = 0xffcf88;
    cloudColor = 0xffdfa8;
    cloudTint = 0xa84c5c;
    cloudAmount = 0.72;
    sunHex = 0xffb347;
    sunDir = new THREE.Vector3(0.58, 0.25, -0.76);
    lighting = {
      hemiSky: 0xffc694,
      hemiGround: 0x6e3a28,
      hemiIntensity: 1.32,
      keyColor: 0xffbb6e,
      keyIntensity: 2.45,
      keyPos: [38, 28, -24],
      rimColor: 0x9b64c8,
      rimIntensity: 1.0,
      rimPos: [-28, 18, 24],
      exposure: 1.08,
      envIntensity: 0.45,
    };
  } else if (type === 'WASTELAND') {
    topHex = 0x161224;
    midHex = 0x4b242c;
    horizonHex = 0x8f4e32;
    cloudColor = 0xb87452;
    cloudTint = 0x382028;
    cloudAmount = 0.78;
    sunHex = 0xff7043;
    fogNear = 95;
    fogFar = 400;
    lighting = {
      hemiSky: 0xb06a5a,
      hemiGround: 0x38261e,
      hemiIntensity: 1.15,
      keyColor: 0xff8c52,
      keyIntensity: 2.25,
      keyPos: [28, 30, -24],
      rimColor: 0x6d5888,
      rimIntensity: 1.05,
      rimPos: [-26, 20, 22],
      exposure: 1.1,
      envIntensity: 0.4,
    };
  } else if (type === 'TIME_CHAMBER') {
    topHex = 0xe8dff2;
    midHex = 0xf4ecf2;
    horizonHex = 0xfcf6f6;
    cloudColor = 0xeaf4ec;
    cloudTint = 0xf6dce8;
    cloudAmount = 0.76;
    fogNear = 135;
    fogFar = 520;
    addFloatingClouds = false;
    lighting = {
      hemiSky: 0xfff8fc,
      hemiGround: 0xd8dce4,
      hemiIntensity: 1.56,
      keyColor: 0xfffcf8,
      keyIntensity: 1.9,
      keyPos: [26, 48, 30],
      rimColor: 0xdcc8f0,
      rimIntensity: 0.75,
      rimPos: [-28, 22, -24],
      exposure: 1.03,
      envIntensity: 0.62,
    };
  } else if (type === 'BEERUS_PLANET') {
    topHex = 0x151540;
    midHex = 0x463a8e;
    horizonHex = 0xd696b8;
    sunHex = 0xffd2a0;
    addStars = true;
    isNebula = true;
    addFloatingClouds = false;
    lighting = {
      hemiSky: 0xc29ae8,
      hemiGround: 0x7c6042,
      hemiIntensity: 1.38,
      keyColor: 0xffdfb4,
      keyIntensity: 2.25,
      keyPos: [28, 42, 18],
      rimColor: 0xffa6d6,
      rimIntensity: 1.05,
      rimPos: [-26, 24, -26],
      exposure: 1.1,
      envIntensity: 0.56,
    };
  } else if (type === 'RUINS') {
    // Reference-matched eerie Future West City dark green storm sky & emerald overcast light
    topHex = 0x10221c;
    midHex = 0x264e3e;
    horizonHex = 0x4e7c64;
    sunHex = 0x9ed8b8;
    cloudColor = 0x3b6654;
    cloudTint = 0x162c24;
    cloudAmount = 0.78;
    fogNear = 58;
    fogFar = 290;
    addFloatingClouds = false;
    lighting = {
      hemiSky: 0x6ea088,
      hemiGround: 0x26322e,
      hemiIntensity: 1.24,
      keyColor: 0xb6e2ca,
      keyIntensity: 2.05,
      keyPos: [24, 38, 22],
      rimColor: 0x528870,
      rimIntensity: 1.12,
      rimPos: [-26, 20, -24],
      exposure: 1.08,
      envIntensity: 0.45,
    };
  } else if (type === 'KORIN') {
    topHex = 0x1c74c0;
    midHex = 0x70c6ec;
    horizonHex = 0xe4f7f2;
    cloudAmount = 0.85;
    lighting = {
      hemiSky: 0xdff5ff,
      hemiGround: 0x3b6e44,
      hemiIntensity: 1.48,
      keyColor: 0xfff8e6,
      keyIntensity: 2.4,
      keyPos: [24, 48, 20],
      rimColor: 0xaae0ff,
      rimIntensity: 0.95,
      rimPos: [-22, 22, -24],
      exposure: 1.08,
      envIntensity: 0.52,
    };
  } else if (type === 'SUPREME_KAI') {
    // Reference-matched Supreme Kai's World: lavender-periwinkle zenith fading into blush-pink horizon!
    topHex = 0x806ec0;
    midHex = 0xb29ed8;
    horizonHex = 0xfee4ee;
    cloudColor = 0xfff4f8;
    cloudTint = 0xd2c0ee;
    cloudAmount = 0.14;
    sunHex = 0xfff5fa;
    addFloatingClouds = false;
    fogNear = 150;
    fogFar = 520;
    lighting = {
      hemiSky: 0xdcd0ff,
      hemiGround: 0x4ca64a,
      hemiIntensity: 1.54,
      keyColor: 0xfff6f0,
      keyIntensity: 2.38,
      keyPos: [28, 46, 24],
      rimColor: 0xc2b2ff,
      rimIntensity: 1.0,
      rimPos: [-24, 22, -24],
      exposure: 1.06,
      envIntensity: 0.54,
    };
  } else if (type === 'KAME_HOUSE') {
    topHex = 0x1d80d8;
    midHex = 0x6ecaf4;
    horizonHex = 0xd2f0f6;
    cloudAmount = 0.82;
    sunHex = 0xfff8d6;
    sunDir = new THREE.Vector3(0.55, 0.48, -0.68);
    fogNear = 165;
    fogFar = 600;
    lighting = {
      hemiSky: 0xdff5ff,
      hemiGround: 0x5ca4b0,
      hemiIntensity: 1.52,
      keyColor: 0xfff6dd,
      keyIntensity: 2.48,
      keyPos: [30, 48, 22],
      rimColor: 0xaee6ff,
      rimIntensity: 0.95,
      rimPos: [-24, 20, -24],
      exposure: 1.09,
      envIntensity: 0.56,
    };
  }

  scene.background = new THREE.Color(horizonHex);
  scene.fog = new THREE.Fog(horizonHex, fogNear, fogFar);

  // 1. Animated GLSL Sky Dome
  const skyBuilt = createSkyDome({
    topHex, midHex, horizonHex, sunDir, sunHex,
    cloudColor, cloudTint, cloudAmount, addStars, isNebula,
  });
  envGroup.add(skyBuilt.mesh);

  // Namek twin suns glowing behind the pastel pink clouds!
  if (type === 'NAMEK') {
    const sun2 = new THREE.Mesh(
      new THREE.SphereGeometry(20, 22, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff0b2, fog: false })
    );
    sun2.position.set(-240, 250, -310);
    envGroup.add(sun2);
  }

  // 2. Layered Drifting 3D Cumulus Cloud Ring
  if (addFloatingClouds) {
    const cCount = type === 'NAMEK' || type === 'TOURNAMENT' ? 20 : 16;
    for (let i = 0; i < cCount; i++) {
      const ang = (i / cCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
      const dist = 240 + Math.random() * 210;
      const cloud = createFluffyCloud(cloudColor, cloudTint);
      const baseY = 62 + Math.random() * 72;
      cloud.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      cloud.rotation.y = Math.random() * Math.PI * 2;
      cloud.scale.setScalar(0.95 + Math.random() * 1.15);
      envGroup.add(cloud);
      animatedObjects.push({ obj: cloud, kind: 'cloud', baseY, speed: 0.008 + Math.random() * 0.011, phase: ang });
    }
  }

  // 3. Textured Bump-Mapped Sculpted Terrain
  const mapSize = 880;
  const segs = 96;
  const groundGeo = new THREE.PlaneGeometry(mapSize, mapSize, segs, segs);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, calcHeight(x, y));
  }
  groundGeo.computeVertexNormals();

  const { map: groundMap, bumpMap: groundBump } = getTerrainTextures(type);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundMap,
    bumpMap: groundBump,
    bumpScale: type === 'TIME_CHAMBER' ? 0.14 : 0.45,
    roughness: type === 'TIME_CHAMBER' ? 0.34 : type === 'NULL_REALM' ? 0.48 : 0.88,
    metalness: type === 'NULL_REALM' ? 0.2 : 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  if (type === 'NULL_REALM') {
    // Keep ground invisible as physics base so the floating spinning-top arena hovers above swirling nebula!
    ground.visible = false;
  }
  envGroup.add(ground);

  const rockBump = getRockBumpTexture(2);

  // Reusable layered cliff ring builder
  const placeCliffRing = (
    count: number,
    distMin: number,
    distMax: number,
    rockTex: THREE.CanvasTexture,
    capGrassHex?: number,
    hMin = 44,
    hMax = 128
  ) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const dist = distMin + Math.random() * (distMax - distMin);
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const h = hMin + Math.random() * (hMax - hMin);
      const r = 18 + Math.random() * 26;
      const cliff = createLayeredCliff(rockTex, rockBump, h, r, capGrassHex);
      cliff.position.set(x, -4, z);
      envGroup.add(cliff);
      mountains.push({ position: new THREE.Vector3(x, 0, z), radius: r * 0.9 });
      registerObstacle(cliff, x, -4, z, r * 0.9, h, 'ROCK', capGrassHex ?? 0x8d6c52, 9999, true);
    }
  };

  // Scattered bump-mapped boulders (InstancedMesh for distant ambience + real destructible boulders inside the playable arena!)
  const addScatterRocks = (count: number, colorHex: number, minDist: number, maxDist: number) => {
    const rockGeo = new THREE.DodecahedronGeometry(1.6, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      bumpMap: rockBump,
      bumpScale: 0.38,
      roughness: 0.88,
    });
    const solidCount = Math.min(18, Math.floor(count * 0.4));
    const instCount = Math.max(0, count - solidCount);
    const baseC = new THREE.Color(colorHex);
    const tmpC = new THREE.Color();

    // Real standalone solid & destructible boulders near the fighting ring
    for (let i = 0; i < solidCount; i++) {
      const ang = hashSeed(i * 6.3 + 1.7) * Math.PI * 2;
      const d = Math.max(20, minDist) + hashSeed(i * 2.9 + 0.5) * Math.min(75, Math.max(12, maxDist - minDist) * 0.68);
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      const y = calcHeight(x, z);
      const s = 1.45 + hashSeed(i * 4.7 + 0.3) * 1.65;
      const boulder = new THREE.Mesh(rockGeo, rockMat);
      boulder.position.set(x, y + s * 0.72, z);
      boulder.rotation.set(hashSeed(i * 1.1) * 2, hashSeed(i * 3.9) * 6, hashSeed(i * 7.2) * 2);
      boulder.scale.set(s * 1.18, s * 0.92, s);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      envGroup.add(boulder);
      registerObstacle(boulder, x, y, z, s * 1.7, s * 2.8, 'ROCK', colorHex, Math.round(55 + s * 18));
    }

    if (instCount > 0) {
      const inst = new THREE.InstancedMesh(rockGeo, rockMat, instCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < instCount; i++) {
        const j = i + solidCount;
        const ang = hashSeed(j * 6.3) * Math.PI * 2;
        const d = Math.max(minDist + 28, minDist) + hashSeed(j * 2.9) * Math.max(10, maxDist - minDist);
        const x = Math.cos(ang) * d;
        const z = Math.sin(ang) * d;
        const y = calcHeight(x, z);
        const s = 0.65 + hashSeed(j * 4.7) * 2.0;
        dummy.position.set(x, y + s * 0.42, z);
        dummy.rotation.set(hashSeed(j * 1.1) * 2, hashSeed(j * 3.9) * 6, hashSeed(j * 7.2) * 2);
        dummy.scale.set(s * 1.25, s * 0.68, s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        tmpC.copy(baseC).offsetHSL(0, 0, (hashSeed(j * 5.5) - 0.5) * 0.14);
        inst.setColorAt(i, tmpC);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      envGroup.add(inst);
    }
  };

  // --- 4. ARENA-SPECIFIC HERO LANDMARKS, DENSE FOLIAGE & ATMOSPHERES ---

  if (type === 'NAMEK') {
    // HERO REFERENCE 1: Pale limestone layered cliffs + turquoise reflective lagoon + blue-teal grass tufts + cyan palms + white domed huts!
    const limeTex = getLimestoneCliffTexture('namek_lime', '#dfd3b8', '#f5ecda', '#b7a688');
    placeCliffRing(26, 118, 235, limeTex, 0x3ea8c6, 36, 98);
    placeCliffRing(18, 240, 355, limeTex, 0x3290ad, 52, 128);
    // Iconic foreground limestone bluff flanking the lagoon
    const bluffR = createLayeredCliff(limeTex, rockBump, 46, 32, 0x45b4d2);
    bluffR.position.set(92, -3, -38);
    envGroup.add(bluffR);
    mountains.push({ position: new THREE.Vector3(92, 0, -38), radius: 28 });

    const bluffL = createLayeredCliff(limeTex, rockBump, 26, 26, 0x45b4d2);
    bluffL.position.set(-72, -3, -46);
    envGroup.add(bluffL);

    // Reflective turquoise lagoon winding cleanly through the valley
    oceanShader = createRealisticWaterMaterial(0x166c74, 0x36b8b0, horizonHex, 0x9ef0dd, sunDir, 0);
    const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(88, mapSize, 24, 56), oceanShader);
    lagoon.rotation.x = -Math.PI / 2;
    lagoon.position.set(40, -1.05, 0);
    envGroup.add(lagoon);

    // Dense instanced blue-teal grass carpeting the shores!
    const tufts = createInstancedGrassTufts(
      950,
      0x2e98c0,
      0x7de2f2,
      14,
      140,
      calcHeight,
      (x) => Math.abs(x - 40) < 28
    );
    envGroup.add(tufts);

    // Iconic slender turquoise-cyan Namekian palms
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9d7f5e, roughness: 0.88 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x56c8e0, roughness: 0.62, side: THREE.DoubleSide });
    for (let i = 0; i < 34; i++) {
      const ang = hashSeed(i * 4.3) * Math.PI * 2;
      const d = 34 + hashSeed(i * 8.1) * 115;
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      if (Math.abs(x - 40) < 32) continue;
      const y = calcHeight(x, z);
      const palmH = 12 + hashSeed(i) * 9;
      const palm = createNamekPalmTree(trunkMat, leafMat, palmH);
      palm.position.set(x, y, z);
      palm.rotation.y = hashSeed(i * 2.1) * Math.PI * 2;
      envGroup.add(palm);
      registerObstacle(palm, x, y, z, 1.5, palmH + 2.5, 'WOOD', 0x56c8e0, 52);
    }

    // White domed Namekian village huts with blue porthole windows!
    const hutSpots: [number, number, number][] = [
      [-48, -58, 1.4], [-64, -40, 1.05], [-36, -78, 1.15], [96, -86, 1.25],
    ];
    for (const [hx, hz, hs] of hutSpots) {
      const hy = calcHeight(hx, hz);
      const hut = createNamekianHut(hs);
      hut.position.set(hx, hy, hz);
      hut.rotation.y = Math.atan2(-hx, -hz);
      envGroup.add(hut);
      registerObstacle(hut, hx, hy, hz, 6.2 * hs, 9.5 * hs, 'CONCRETE', 0xf0ece0, 110);
    }

    addScatterRocks(42, 0xd8cdb4, 24, 155);
    ambientMotes = createAmbientMotes(260, 0xcff8ff, 110, 38, 0.72);
  } else if (type === 'NULL_REALM') {
    // HERO REFERENCE 2: Colossal inlaid spinning-top arena (240 radius / 480 diameter!) + glowing golden orb + floating void monoliths!
    const deckTex = getNullRealmDeckTexture();
    const deckGeo = new THREE.CylinderGeometry(240, 234, 6.0, 96);
    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.48,
      metalness: 0.22,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = -3.02;
    deck.receiveShadow = true;
    envGroup.add(deck);

    // Tapered dark stone spinning-top underside!
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x262434, roughness: 0.72, metalness: 0.15 });
    const underCone = new THREE.Mesh(new THREE.CylinderGeometry(234, 24, 125, 64), coneMat);
    underCone.position.y = -68.5;
    envGroup.add(underCone);

    // Raised ornate stone rim curbing around outer perimeter
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(238.5, 3.6, 12, 96),
      new THREE.MeshStandardMaterial({ color: 0x7b788e, roughness: 0.45, metalness: 0.35 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.4;
    envGroup.add(rim);

    // Iconic central banded countdown pillar standing tall!
    const pillarCanvas = document.createElement('canvas');
    pillarCanvas.width = 128; pillarCanvas.height = 512;
    const pCtx = pillarCanvas.getContext('2d')!;
    for (let y = 0; y < 512; y += 32) {
      const idx = (y / 32) % 4;
      pCtx.fillStyle = idx === 0 ? '#4e5d6c' : idx === 1 ? '#b0643b' : idx === 2 ? '#e2d8c4' : '#282a34';
      pCtx.fillRect(0, y, 128, 32);
    }
    const pillarTex = new THREE.CanvasTexture(pillarCanvas);
    pillarTex.colorSpace = THREE.SRGBColorSpace;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 9.6, 112, 28),
      new THREE.MeshStandardMaterial({ map: pillarTex, roughness: 0.45, metalness: 0.18 })
    );
    // Placed squarely at exact arena center (0, 56, 0) with solid cylindrical collision!
    pillar.position.set(0, 56, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    envGroup.add(pillar);
    mountains.push({ position: new THREE.Vector3(0, 0, 0), radius: 9.8 });
    registerObstacle(pillar, 0, 0, 0, 9.8, 112, 'CONCRETE', 0xb0643b, 9999, true);

    // Glowing patterned golden-ivory celestial orb hovering in the nebula (matches Reference 2!)
    const orbCanvas = document.createElement('canvas');
    orbCanvas.width = 512; orbCanvas.height = 256;
    const oCtx = orbCanvas.getContext('2d')!;
    oCtx.fillStyle = '#fff5d8';
    oCtx.fillRect(0, 0, 512, 256);
    // Patterned equatorial band
    oCtx.fillStyle = '#6c5a46';
    oCtx.fillRect(0, 96, 512, 64);
    for (let x = 0; x < 512; x += 32) {
      oCtx.fillStyle = '#e5cfa0';
      oCtx.beginPath();
      oCtx.moveTo(x, 128);
      oCtx.lineTo(x + 16, 98);
      oCtx.lineTo(x + 32, 128);
      oCtx.closePath();
      oCtx.fill();
    }
    const orbTex = new THREE.CanvasTexture(orbCanvas);
    orbTex.colorSpace = THREE.SRGBColorSpace;
    const orbGroup = new THREE.Group();
    const orbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(48, 32, 24),
      new THREE.MeshBasicMaterial({ map: orbTex, fog: false })
    );
    const orbHalo = new THREE.Mesh(
      new THREE.SphereGeometry(66, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    orbGroup.add(orbMesh, orbHalo);
    orbGroup.position.set(-290, 220, -480);
    orbGroup.rotation.z = -0.35;
    envGroup.add(orbGroup);
    animatedObjects.push({ obj: orbGroup, kind: 'orb', baseY: 220, speed: 0.08, phase: 0 });

    // Distant floating shattered slabs & Grand Priest mini-platform outside the massive arena edge
    const miniPlat = new THREE.Mesh(new THREE.CylinderGeometry(22, 4, 13, 28), deckMat);
    miniPlat.position.set(-285, 68, -280);
    envGroup.add(miniPlat);
    animatedObjects.push({ obj: miniPlat, kind: 'floatSlab', baseY: 68, speed: 0.45, phase: 1.4 });

    const slabMat = new THREE.MeshStandardMaterial({ color: 0x2c2838, roughness: 0.72, metalness: 0.14 });
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      const dist = 270 + hashSeed(i * 5.2) * 220;
      const slab = new THREE.Mesh(new THREE.DodecahedronGeometry(6 + hashSeed(i) * 12, 1), slabMat);
      slab.scale.set(1.65, 0.45 + hashSeed(i + 2) * 0.65, 1.35);
      const baseY = -18 + hashSeed(i * 3.1) * 110;
      slab.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      slab.rotation.set(hashSeed(i) * 0.4, hashSeed(i * 2) * 3, hashSeed(i + 4) * 0.4);
      envGroup.add(slab);
      animatedObjects.push({ obj: slab, kind: 'floatSlab', baseY, speed: 0.4 + hashSeed(i) * 0.7, phase: i });
    }

    ambientMotes = createAmbientMotes(320, 0xd8a8ff, 220, 62, 0.85);
  } else if (type === 'TOURNAMENT') {
    // HERO REFERENCE 3: Enlarged World Martial Arts Tournament Ring (108x108) + Budokai Pavilion + Signboard + Fins + Bleachers + Water Tower + City!
    const { map: tileMap, bumpMap: tileBump } = getStageTileTextures('#f0ece0', '#6d695d', 16);
    const ringMat = new THREE.MeshStandardMaterial({ map: tileMap, bumpMap: tileBump, bumpScale: 0.32, roughness: 0.58 });
    const ring = new THREE.Mesh(new THREE.BoxGeometry(108, 2.8, 108), ringMat);
    ring.position.y = -1.38;
    ring.receiveShadow = true;
    envGroup.add(ring);

    // Ornate curved golden thatched-roof Budokai pavilion!
    const thatchTex = getThatchedRoofTexture();
    const thatchMat = new THREE.MeshStandardMaterial({ map: thatchTex, roughness: 0.9 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dac2, roughness: 0.76 });
    const redWallMat = new THREE.MeshStandardMaterial({ color: 0xc2482c, roughness: 0.72 });

    const pavilion = new THREE.Group();
    pavilion.position.set(0, 0, -88);
    pavilion.scale.set(1.55, 1.35, 1.3);
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(58, 12, 16), wallMat);
    baseWall.position.y = 6;
    baseWall.castShadow = true;
    pavilion.add(baseWall);

    // Red-orange lower brick wainscoting
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(58.4, 3.6, 16.4), redWallMat);
    wainscot.position.y = 1.8;
    pavilion.add(wainscot);

    // Shadowed arched fighter entrance
    const archDark = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 9.2, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.95 })
    );
    archDark.position.set(0, 4.6, 7.9);
    pavilion.add(archDark);

    // Curved thatched barrel roof
    const mainRoof = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 62, 24, 1, false, 0, Math.PI), thatchMat);
    mainRoof.rotation.z = Math.PI / 2;
    mainRoof.rotation.y = Math.PI / 2;
    mainRoof.position.set(0, 12.2, 0);
    mainRoof.scale.set(1.0, 1.0, 1.05);
    mainRoof.castShadow = true;
    pavilion.add(mainRoof);

    // Central raised domed turret
    const turret = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 12), wallMat);
    turret.position.set(0, 21.5, 0);
    pavilion.add(turret);
    const turretRoof = new THREE.Mesh(new THREE.SphereGeometry(9.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), thatchMat);
    turretRoof.position.set(0, 25.0, 0);
    turretRoof.scale.set(1.12, 0.72, 1.0);
    pavilion.add(turretRoof);

    // Painted 天下一武道会 wooden signboard!
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 768; signCanvas.height = 192;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#332418';
    sCtx.fillRect(0, 0, 768, 192);
    sCtx.strokeStyle = '#d4a456';
    sCtx.lineWidth = 14;
    sCtx.strokeRect(7, 7, 754, 178);
    sCtx.fillStyle = '#fff5dc';
    sCtx.font = 'bold 94px serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('天下一武道会', 384, 98);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 0.9), new THREE.MeshBasicMaterial({ map: signTex }));
    signBoard.position.set(0, 17.5, 9.8);
    pavilion.add(signBoard);

    // Lush sculpted rounded shrubs flanking entrance
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x2b8e36, roughness: 0.78 });
    [-16, -9.5, 9.5, 16].forEach((bx) => {
      const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 1), bushMat);
      b1.position.set(bx, 3.6, 9.5);
      pavilion.add(b1);
      const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), bushMat);
      b2.position.set(bx, 6.2, 9.3);
      pavilion.add(b2);
    });
    envGroup.add(pavilion);

    // Iconic wavy orange & red festival fin banners flanking pavilion!
    const createFin = (colorHex: number, x: number, z: number, tilt: number) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(8.5, 0);
      shape.quadraticCurveTo(12, 16, 4, 32);
      shape.quadraticCurveTo(-1, 21, 0, 0);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false });
      const fin = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.52 }));
      fin.position.set(x, 0, z);
      fin.rotation.z = tilt;
      fin.castShadow = true;
      envGroup.add(fin);
    };
    createFin(0xe63928, -56, -78, 0.28);
    createFin(0xf59124, -68, -70, 0.44);
    createFin(0xe63928, 52, -78, -0.26);
    createFin(0xf59124, 64, -70, -0.42);

    // Sloped packed spectator bleachers on left & right outside the ±54 ring!
    const bleacherMat = new THREE.MeshStandardMaterial({ color: 0xbcb5a6, roughness: 0.85 });
    const buildBleacher = (side: number) => {
      const g = new THREE.Group();
      for (let r = 0; r < 8; r++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.6 + r * 2.4, 132), bleacherMat);
        step.position.set(side * (66 + r * 4.4), (2.6 + r * 2.4) * 0.5, -8);
        step.receiveShadow = true;
        g.add(step);
      }
      // Red front barrier wall
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.6, 132), redWallMat);
      bar.position.set(side * 60.5, 1.8, -8);
      g.add(bar);
      envGroup.add(g);
    };
    buildBleacher(-1);
    buildBleacher(1);

    // Instanced colorful spectator crowd packing the bleachers!
    const crowdGeo = new THREE.CapsuleGeometry(0.46, 0.96, 4, 6);
    const crowdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const crowdCount = 680;
    const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
    const cDummy = new THREE.Object3D();
    const shirtPalette = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf97316, 0xec4899, 0xe5e7eb, 0x8b5cf6];
    const tmpCol = new THREE.Color();
    for (let i = 0; i < crowdCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor((i / 2) % 8);
      const along = -68 + hashSeed(i * 4.3) * 124;
      cDummy.position.set(side * (66 + row * 4.4 + (hashSeed(i * 2.1) - 0.5) * 1.6), 3.2 + row * 2.4, along);
      cDummy.scale.setScalar(0.88 + hashSeed(i * 6.2) * 0.35);
      cDummy.updateMatrix();
      crowd.setMatrixAt(i, cDummy.matrix);
      tmpCol.setHex(shirtPalette[i % shirtPalette.length]);
      crowd.setColorAt(i, tmpCol);
    }
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    crowd.computeBoundingSphere();
    envGroup.add(crowd);

    // Iconic towering white spherical Capsule-style water tower!
    const wtMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.35, metalness: 0.1 });
    const wtShaft = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 48, 20), wtMat);
    wtShaft.position.set(-108, 24, -108);
    envGroup.add(wtShaft);
    const wtSphere = new THREE.Mesh(new THREE.SphereGeometry(19.5, 28, 22), wtMat);
    wtSphere.position.set(-108, 60, -108);
    envGroup.add(wtSphere);
    registerObstacle(wtShaft, -108, 0, -108, 7.2, 76, 'CONCRETE', 0xf4f6fa, 9999, true, [wtSphere]);

    // Palm trees flanking the expanded arena perimeter
    const palmT = new THREE.MeshStandardMaterial({ color: 0x8b6239, roughness: 0.9 });
    const palmL = new THREE.MeshStandardMaterial({ color: 0x2f9c3e, roughness: 0.65, side: THREE.DoubleSide });
    [[-64, -84], [-78, -72], [64, -84], [78, -72], [-66, 62], [66, 62]].forEach(([px, pz], idx) => {
      const sc = 1.45 + (idx % 2) * 0.25;
      const p = createTropicalPalm(palmT, palmL, sc);
      p.position.set(px, 0, pz);
      p.rotation.y = idx * 1.1;
      envGroup.add(p);
      registerObstacle(p, px, 0, pz, 1.8 * sc, 12.5 * sc, 'WOOD', 0x8b6239, 58);
    });

    // Colorful distant city skyline towers behind the stadium!
    const skyColors = [0xe8eff8, 0xf6c944, 0x5c80d4, 0xe86e5c, 0x9cd2d0];
    for (let i = 0; i < 18; i++) {
      const sx = -195 + i * 24 + (hashSeed(i * 3.1) - 0.5) * 8;
      const sz = -185 - hashSeed(i * 6.7) * 65;
      const sh = 42 + hashSeed(i * 2.3) * 82;
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(12 + hashSeed(i) * 10, sh, 12 + hashSeed(i + 4) * 8),
        new THREE.MeshStandardMaterial({ color: skyColors[i % skyColors.length], roughness: 0.55, metalness: 0.15 })
      );
      tower.position.set(sx, sh * 0.5, sz);
      envGroup.add(tower);
    }

    ambientMotes = createAmbientMotes(220, 0xfff8dc, 135, 36, 0.52);
  } else if (type === 'PLAINS' || type === 'VALLEY') {
    const earthTex = getLimestoneCliffTexture('earth_cliff', '#708452', '#8ea368', '#4f603a');
    placeCliffRing(26, 170, 295, earthTex, 0x4ba63f, 44, 118);
    placeCliffRing(16, 300, 395, earthTex, 0x3b8636, 62, 148);
    addScatterRocks(42, 0x7c7262, 26, 155);

    if (type === 'VALLEY') {
      oceanShader = createRealisticWaterMaterial(0x0b5ca2, 0x229cd2, horizonHex, 0x9cd8ff, sunDir, 0);
      const river = new THREE.Mesh(new THREE.PlaneGeometry(78, mapSize, 20, 52), oceanShader);
      river.rotation.x = -Math.PI / 2;
      river.position.set(40, -1.1, 0);
      envGroup.add(river);
    }

    envGroup.add(createInstancedGrassTufts(900, 0x388830, 0x80d454, 12, 138, calcHeight, type === 'VALLEY' ? (x) => Math.abs(x - 40) < 28 : undefined));

    const tMat = new THREE.MeshStandardMaterial({ color: 0x6c4625, roughness: 0.92 });
    const lA = new THREE.MeshStandardMaterial({ color: 0x3a963e, roughness: 0.78 });
    const lB = new THREE.MeshStandardMaterial({ color: 0x266c30, roughness: 0.84 });
    for (let i = 0; i < 28; i++) {
      const ang = hashSeed(i * 4.9) * Math.PI * 2;
      const d = 38 + hashSeed(i * 7.1) * 120;
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      if (type === 'VALLEY' && Math.abs(x - 40) < 36) continue;
      const treeH = 6 + hashSeed(i) * 4;
      const ty = calcHeight(x, z);
      const tree = createLeafyOak(tMat, lA, lB, treeH);
      tree.position.set(x, ty, z);
      envGroup.add(tree);
      registerObstacle(tree, x, ty, z, 2.0, treeH + 4.8, 'WOOD', 0x3a963e, 56);
    }
    ambientMotes = createAmbientMotes(220, 0xfff5c0, 100, 32, 0.56);
  } else if (type === 'CANYON') {
    const canyonTex = getLimestoneCliffTexture('canyon_red', '#b85c34', '#e08e58', '#75331c');
    placeCliffRing(30, 135, 255, canyonTex, undefined, 48, 128);
    placeCliffRing(18, 260, 365, canyonTex, undefined, 68, 152);
    addScatterRocks(54, 0x9c5432, 24, 135);
    ambientMotes = createAmbientMotes(240, 0xffd292, 105, 36, 0.65);
  } else if (type === 'WASTELAND') {
    const basaltTex = getLimestoneCliffTexture('basalt_dark', '#44322b', '#664a3e', '#261a16');
    placeCliffRing(28, 135, 250, basaltTex, undefined, 44, 118);
    addScatterRocks(60, 0x4b342b, 22, 135);
    ambientMotes = createAmbientMotes(220, 0xff9a62, 105, 34, 0.68);
  } else if (type === 'CELL_ARENA') {
    // Enlarged Cell Games ring (96x96 — spacious, smaller than Tournament & Null Realm!)
    const { map: tileMap, bumpMap: tileBump } = getStageTileTextures('#ece9de', '#54524c', 12);
    const stageMat = new THREE.MeshStandardMaterial({ map: tileMap, bumpMap: tileBump, bumpScale: 0.36, roughness: 0.56 });
    const stage = new THREE.Mesh(new THREE.BoxGeometry(96, 2.2, 96), stageMat);
    stage.position.y = -1.08;
    stage.receiveShadow = true;
    envGroup.add(stage);

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b3e46, roughness: 0.5, metalness: 0.15 });
    [-48, 48].forEach((cx) => {
      [-48, 48].forEach((cz) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.8, 4.8), rimMat);
        pillar.position.set(cx, 1.3, cz);
        pillar.castShadow = true;
        envGroup.add(pillar);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, 5.6), stageMat);
        cap.position.set(cx, 4.9, cz);
        envGroup.add(cap);
        registerObstacle(pillar, cx, 0, cz, 3.3, 6.2, 'CONCRETE', 0xece9de, 92, false, [cap]);
      });
    });

    const earthTex = getLimestoneCliffTexture('cell_cliff', '#827b66', '#a49b82', '#5b5648');
    placeCliffRing(24, 175, 315, earthTex, 0x5ba84c, 46, 118);
    envGroup.add(createInstancedGrassTufts(640, 0x46983c, 0x76c858, 56, 160, calcHeight, (x, z) => Math.abs(x) < 52 && Math.abs(z) < 52));
    addScatterRocks(42, 0x726b5c, 68, 175);
    ambientMotes = createAmbientMotes(200, 0xfff6d2, 120, 32, 0.52);
  } else if (type === 'TIME_CHAMBER') {
    // REFERENCE-MATCHED: Tiered pale-blue tiled deck, golden-domed palace w/ clock face, pink vaulted side wings, giant emerald hourglasses & green globe lamps!
    const { map: tcTileMap, bumpMap: tcTileBump } = getStageTileTextures('#bdd2dc', '#8fa6b2', 10);
    const deckMat = new THREE.MeshStandardMaterial({ map: tcTileMap, bumpMap: tcTileBump, bumpScale: 0.12, roughness: 0.42, metalness: 0.08 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8f8fc, roughness: 0.34, metalness: 0.06 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6ad38, roughness: 0.30, metalness: 0.55 });
    const pinkRoofMat = new THREE.MeshStandardMaterial({ color: 0xea9ec0, roughness: 0.48, metalness: 0.08 });
    const slitMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.25, metalness: 0.4 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0x3ec86e, emissive: 0x165e32, emissiveIntensity: 0.25, roughness: 0.85 });

    const palace = new THREE.Group();
    palace.position.set(0, 0, -92);

    // Wide T-shaped tiered rounded pale-blue tiled terrace
    const deckWing = new THREE.Mesh(new THREE.BoxGeometry(102, 1.4, 34), deckMat);
    deckWing.position.set(0, 0.7, 0);
    deckWing.receiveShadow = true;
    palace.add(deckWing);
    [-51, 51].forEach((sx) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 1.4, 20), deckMat);
      cap.position.set(sx, 0.7, 0);
      cap.receiveShadow = true;
      palace.add(cap);
    });
    // Forward protruding stepped walkway
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(44, 1.4, 32), deckMat);
    step1.position.set(0, 0.7, 28);
    step1.receiveShadow = true;
    palace.add(step1);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 20), deckMat);
    step2.position.set(0, 1.9, 18);
    step2.receiveShadow = true;
    palace.add(step2);
    const step3 = new THREE.Mesh(new THREE.BoxGeometry(28, 1.2, 10), deckMat);
    step3.position.set(0, 3.0, 12);
    step3.receiveShadow = true;
    palace.add(step3);

    // Central circular palace base & portico columns
    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 18.2, 13.5, 24), whiteMat);
    rotunda.position.set(0, 8.2, 0);
    rotunda.castShadow = true;
    rotunda.receiveShadow = true;
    palace.add(rotunda);
    // Recessed dark doorway alcove
    const alcove = new THREE.Mesh(new THREE.BoxGeometry(14, 11.5, 6), new THREE.MeshStandardMaterial({ color: 0x3b3546, roughness: 0.8 }));
    alcove.position.set(0, 7.2, 15.2);
    palace.add(alcove);
    // Fluted white portico columns framing entrance
    [-8.5, -4.2, 4.2, 8.5].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 13.2, 12), whiteMat);
      col.position.set(cx, 8.2, 17.6);
      col.castShadow = true;
      palace.add(col);
    });

    // Golden ribbed dome + spire finial
    const dome = new THREE.Mesh(new THREE.SphereGeometry(18.6, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
    dome.position.set(0, 14.8, 0);
    dome.scale.set(1, 0.78, 1);
    dome.castShadow = true;
    palace.add(dome);
    // Decorative vertical dome ribs
    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(18.55, 0.28, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb57c1c, roughness: 0.35, metalness: 0.6 }));
      rib.position.set(0, 14.8, 0);
      rib.scale.set(1, 0.78, 1);
      rib.rotation.y = (i / 12) * Math.PI;
      palace.add(rib);
    }
    const finialBase = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12), goldMat);
    finialBase.position.set(0, 30.8, 0);
    const finialTip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5.2, 12), goldMat);
    finialTip.position.set(0, 34.4, 0);
    palace.add(finialBase, finialTip);

    // Iconic front white clock face mounted in golden dormer ring!
    const clockCanvas = document.createElement('canvas');
    clockCanvas.width = 128; clockCanvas.height = 128;
    const ck = clockCanvas.getContext('2d')!;
    ck.fillStyle = '#fffef8';
    ck.beginPath(); ck.arc(64, 64, 58, 0, Math.PI * 2); ck.fill();
    ck.strokeStyle = '#3a342a'; ck.lineWidth = 6; ck.stroke();
    ck.fillStyle = '#221e18';
    ck.fillRect(61, 18, 6, 48);
    ck.fillRect(61, 61, 28, 6);
    const clockTex = new THREE.CanvasTexture(clockCanvas);
    clockTex.colorSpace = THREE.SRGBColorSpace;
    const clockFrame = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 3.2, 20), goldMat);
    clockFrame.rotation.x = Math.PI / 2;
    clockFrame.position.set(0, 19.6, 16.5);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(3.8, 20), new THREE.MeshBasicMaterial({ map: clockTex }));
    clockFace.position.set(0, 19.6, 18.2);
    palace.add(clockFrame, clockFace);

    // Twin pink vaulted side wings with horizontal slit windows
    [-25, 25].forEach((wx) => {
      const wing = new THREE.Group();
      wing.position.set(wx, 1.4, 0);
      const wBody = new THREE.Mesh(new THREE.BoxGeometry(19, 9.6, 16), whiteMat);
      wBody.position.y = 4.8;
      wBody.castShadow = true;
      wBody.receiveShadow = true;
      wing.add(wBody);
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 19.6, 16, 1, false, 0, Math.PI), pinkRoofMat);
      vault.rotation.z = Math.PI / 2;
      vault.position.y = 9.6;
      vault.castShadow = true;
      wing.add(vault);
      const win = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.2, 0.4), slitMat);
      win.position.set(0, 5.2, 8.05);
      wing.add(win);
      palace.add(wing);
    });

    // Twin giant ornate glass hourglasses with flowing emerald-green sand!
    [-46, 46].forEach((hx, idx) => {
      const hg = new THREE.Group();
      hg.position.set(hx, 1.4, 0);
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.8, 2.0, 20), goldMat);
      baseRing.position.y = 1.0;
      const topRing = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 1.6, 20), goldMat);
      topRing.position.y = 33.0;
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(9.0, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      capDome.position.y = 33.6;
      capDome.scale.set(1, 0.72, 1);
      const capSpire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.2, 10), goldMat);
      capSpire.position.y = 41.2;

      const lowerBulb = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 8.2, 15.0, 20), glassMat);
      lowerBulb.position.y = 9.5;
      const upperBulb = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 2.0, 15.0, 20), glassMat);
      upperBulb.position.y = 24.5;

      const botSand = new THREE.Mesh(new THREE.ConeGeometry(7.6, 9.0, 18), sandMat);
      botSand.position.y = 6.5;
      const topSand = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 1.8, 8.2, 18), sandMat);
      topSand.position.y = 23.2;

      // Animated pouring emerald sand stream inside waist
      const stream = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.65, 16.0, 8),
        new THREE.MeshBasicMaterial({ color: 0x62f296, transparent: true, opacity: 0.85 })
      );
      stream.position.y = 17.0;
      animatedObjects.push({ obj: stream, kind: 'floatSlab', baseY: 17.0, speed: 3.2, phase: idx * 1.4 });

      hg.add(baseRing, topRing, capDome, capSpire, lowerBulb, upperBulb, botSand, topSand, stream);
      palace.add(hg);
    });

    // Twin slender golden lampposts topped with glowing pale-green glass globes!
    [-60, 60].forEach((lx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 17.5, 10), goldMat);
      pole.position.set(lx, 10.2, 10);
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.4, 1.2, 12), goldMat);
      lampBase.position.set(lx, 1.9, 10);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(3.6, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xbaf8cf })
      );
      globe.position.set(lx, 20.6, 10);
      const globeHalo = new THREE.Mesh(
        new THREE.SphereGeometry(5.0, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0x8ef2b4, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      globeHalo.position.copy(globe.position);
      palace.add(pole, lampBase, globe, globeHalo);
    });

    envGroup.add(palace);
    ambientMotes = createAmbientMotes(220, 0xfff8fc, 118, 44, 0.56);
  } else if (type === 'BEERUS_PLANET') {
    const barkTex = getLimestoneCliffTexture('beerus_bark', '#7a5232', '#9c6e46', '#4a301c');
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(28, 38, 60, 18), new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: rockBump, bumpScale: 0.55, roughness: 0.9 }));
    trunk.position.set(0, 28, -138);
    envGroup.add(trunk);

    const templeCrown = new THREE.Mesh(new THREE.CylinderGeometry(42, 18, 18, 18), new THREE.MeshStandardMaterial({ color: 0xd8b478, roughness: 0.6 }));
    templeCrown.position.set(0, 58, -138);
    envGroup.add(templeCrown);
    registerObstacle(trunk, 0, 0, -138, 34, 68, 'WOOD', 0x7a5232, 9999, true, [templeCrown]);

    // Reflective temple moat pool
    oceanShader = createRealisticWaterMaterial(0x1f3a6e, 0x4b74b8, horizonHex, 0xd4a4cf, sunDir, 0);
    const moat = new THREE.Mesh(new THREE.CircleGeometry(72, 48), oceanShader);
    moat.rotation.x = -Math.PI / 2;
    moat.position.set(0, -0.1, -138);
    envGroup.add(moat);

    // Ringed twilight planet glowing in the sky
    const planet = new THREE.Mesh(new THREE.SphereGeometry(24, 24, 18), new THREE.MeshStandardMaterial({ color: 0xc298e0, roughness: 0.6 }));
    planet.position.set(-148, 150, -255);
    envGroup.add(planet);
    const ringMoon = new THREE.Mesh(
      new THREE.TorusGeometry(46, 3.0, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xf4c8ff, transparent: true, opacity: 0.5 })
    );
    ringMoon.position.copy(planet.position);
    ringMoon.rotation.set(1.2, 0.4, 0.2);
    envGroup.add(ringMoon);

    const sandCliff = getLimestoneCliffTexture('beerus_sand_cliff', '#c49d64', '#e0be8a', '#967442');
    placeCliffRing(16, 155, 265, sandCliff, 0x98b45c, 36, 94);
    envGroup.add(createInstancedGrassTufts(480, 0x9eb852, 0xdac87c, 22, 118, calcHeight));
    ambientMotes = createAmbientMotes(220, 0xf2d2ff, 110, 42, 0.66);
  } else if (type === 'RUINS') {
    // REFERENCE-MATCHED: Eerie Future West City — green-tinted ruins, Capsule-style shattered domes, ribbed towers, multi-sphere comm tower, crosswalk street, wrecked cars & surviving palms!
    const domeConcreteTex = getLimestoneCliffTexture('future_dome_tex', '#5d746e', '#8aa09a', '#2e3a36');
    const towerConcreteTex = getLimestoneCliffTexture('future_tower_tex', '#556862', '#7e9088', '#2a3632');
    const domeMat = new THREE.MeshStandardMaterial({ map: domeConcreteTex, bumpMap: rockBump, bumpScale: 0.4, roughness: 0.86 });
    const towerMat = new THREE.MeshStandardMaterial({ map: towerConcreteTex, bumpMap: rockBump, bumpScale: 0.5, roughness: 0.88 });
    const darkHoleMat = new THREE.MeshStandardMaterial({ color: 0x0e1815, roughness: 0.95 });
    const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x62706b, roughness: 0.92 });

    // Foreground cracked asphalt road with painted white zebra crosswalk!
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 256; roadCanvas.height = 512;
    const rc = roadCanvas.getContext('2d')!;
    rc.fillStyle = '#485652';
    rc.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 420; i++) {
      rc.fillStyle = i % 2 === 0 ? 'rgba(26,34,30,0.45)' : 'rgba(128,144,136,0.22)';
      rc.fillRect(hashSeed(i * 2.1) * 256, hashSeed(i * 7.3) * 512, 6 + hashSeed(i) * 14, 4 + hashSeed(i) * 10);
    }
    // White crosswalk stripes
    rc.fillStyle = 'rgba(220,232,226,0.72)';
    for (let sx = 18; sx < 240; sx += 38) {
      rc.fillRect(sx, 280, 22, 118);
    }
    // Dashed center line
    for (let y = 0; y < 260; y += 54) rc.fillRect(122, y, 12, 30);
    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.colorSpace = THREE.SRGBColorSpace;
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 210),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.04, -36);
    road.receiveShadow = true;
    envGroup.add(road);

    // Iconic shattered left & right domed Capsule-style buildings!
    const buildRuinedDome = (x: number, z: number, r: number, rotY: number) => {
      const dg = new THREE.Group();
      dg.position.set(x, 0, z);
      dg.rotation.y = rotY;
      const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), domeMat);
      shell.scale.set(1.05, 0.9, 1.0);
      shell.castShadow = true;
      dg.add(shell);
      // Horizontal recessed window slits & dark blast tears
      for (let i = 0; i < 3; i++) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(r * 0.72, 1.8, r * 0.25), darkHoleMat);
        slit.position.set((i - 1) * r * 0.24, r * 0.28 + i * 2.4, r * 0.78);
        dg.add(slit);
      }
      const tear = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.36, 0), darkHoleMat);
      tear.position.set(r * 0.35, r * 0.32, r * 0.65);
      tear.scale.set(1.3, 0.65, 0.5);
      dg.add(tear);
      envGroup.add(dg);
    };
    buildRuinedDome(-58, -72, 28, 0.4);
    buildRuinedDome(64, -76, 30, -0.55);

    // Iconic multi-sphere communication tower standing straight in center-right background
    const commTower = new THREE.Group();
    commTower.position.set(22, 0, -108);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 62, 16), towerMat);
    shaft.position.y = 31;
    const topOrb = new THREE.Mesh(new THREE.SphereGeometry(12.5, 18, 14), domeMat);
    topOrb.position.y = 64;
    [-11, 11].forEach((ox) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(11, 1.8, 1.8), towerMat);
      arm.position.set(ox * 0.5, 42, 0);
      const sideOrb = new THREE.Mesh(new THREE.SphereGeometry(6.2, 14, 12), domeMat);
      sideOrb.position.set(ox, 42, 0);
      commTower.add(arm, sideOrb);
    });
    commTower.add(shaft, topOrb);
    envGroup.add(commTower);

    // Crumbling ribbed high-rise skyscrapers encircling the city
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (hashSeed(i * 4.1) - 0.5) * 0.16;
      const dist = 76 + hashSeed(i * 6.8) * 140;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      if (Math.abs(bx) < 22 && bz > -30 && bz < 30) continue;
      const h = 24 + hashSeed(i * 2.5) * 62;
      const w = 13 + hashSeed(i * 5.2) * 12;
      const bGroup = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerMat);
      b.position.y = h * 0.44;
      bGroup.add(b);
      for (let ry = 8; ry < h * 0.85; ry += 7) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.4, w + 0.5), darkHoleMat);
        band.position.y = ry;
        bGroup.add(band);
      }
      bGroup.position.set(bx, 0, bz);
      bGroup.rotation.set((hashSeed(i) - 0.5) * 0.12, hashSeed(i * 3) * 3, (hashSeed(i + 2) - 0.5) * 0.14);
      envGroup.add(bGroup);
      registerObstacle(bGroup, bx, 0, bz, w * 0.65, h * 0.92, 'CONCRETE', 0x62706b, 165);
    }

    // Overturned & wrecked retro cars + red hovercar along the street edges!
    const addWreckedCar = (x: number, z: number, color: number, rotX: number, rotY: number, rotZ: number) => {
      const car = new THREE.Group();
      const cMat = new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.28 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 7.6), cMat);
      body.position.y = 1.2;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 4.2), cMat);
      cab.position.set(0, 2.8, -0.3);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.1, 3.0), darkHoleMat);
      wind.position.set(0, 2.9, 0.2);
      car.add(body, cab, wind);
      car.position.set(x, 0.6, z);
      car.rotation.set(rotX, rotY, rotZ);
      car.castShadow = true;
      envGroup.add(car);
      registerObstacle(car, x, 0, z, 3.8, 4.2, 'METAL', color, 68);
    };
    addWreckedCar(-19, -28, 0xd8be46, 0.08, 0.55, 0.18);   // Wrecked yellow taxi
    addWreckedCar(-22, -38, 0xb84654, 0.45, -0.3, -0.38);  // Red hovercar nose-up
    addWreckedCar(-6, -42, 0x3b76a8, 0.0, 0.22, 1.48);     // Flipped blue van on side
    addWreckedCar(12, -56, 0x5c8246, 0.08, -0.45, -0.1);   // Muted green sedan
    addWreckedCar(19, -30, 0x9c4840, 0.2, 1.1, 0.3);       // Red debris wreck

    // Bent curved streetlamps lining road edges
    [-18, 18].forEach((lx, sIdx) => {
      [-18, -46, -74].forEach((lz, i) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 13, 6), rubbleMat);
        pole.position.set(lx, 6.2, lz);
        pole.rotation.z = (sIdx === 0 ? -1 : 1) * (0.14 + hashSeed(i + sIdx) * 0.22);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 0.42), rubbleMat);
        arm.position.set(lx + (sIdx === 0 ? 1.8 : -1.8), 12.6, lz);
        envGroup.add(pole, arm);
        registerObstacle(pole, lx, 0, lz, 0.9, 13, 'METAL', 0x62706b, 40, false, [arm]);
      });
    });

    // Resilient surviving tropical palm trees among the ruins!
    const ruinPalmTrunk = new THREE.MeshStandardMaterial({ color: 0x5c4c38, roughness: 0.92 });
    const ruinPalmLeaf = new THREE.MeshStandardMaterial({ color: 0x2f6840, roughness: 0.72, side: THREE.DoubleSide });
    [
      [-32, -48, 1.25], [34, -44, 1.35], [-46, -34, 1.15],
      [48, -32, 1.2], [-28, -82, 1.1], [42, -88, 1.3],
    ].forEach(([px, pz, sc], idx) => {
      const palm = createTropicalPalm(ruinPalmTrunk, ruinPalmLeaf, sc);
      palm.position.set(px, 0, pz);
      palm.rotation.y = idx * 1.1;
      envGroup.add(palm);
      registerObstacle(palm, px, 0, pz, 1.6 * sc, 12 * sc, 'WOOD', 0x5c4c38, 52);
    });

    addScatterRocks(60, 0x5a6864, 18, 118);
    ambientMotes = createAmbientMotes(260, 0xa8e8c8, 108, 38, 0.65);
  } else if (type === 'KORIN') {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.42, metalness: 0.08 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x3a6452, roughness: 0.55 });
    const tower = new THREE.Group();
    tower.position.set(0, 0, -108);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.4, 210, 20), towerMat);
    shaft.position.y = 105;
    tower.add(shaft);
    for (let y = 20; y < 190; y += 22) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.55, 8, 24), bandMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      tower.add(ring);
    }
    envGroup.add(tower);
    registerObstacle(tower, 0, 0, -108, 5.0, 210, 'CONCRETE', 0xf4f0e8, 9999, true);

    const earthTex = getLimestoneCliffTexture('korin_cliff', '#3d6e42', '#569058', '#254a2a');
    placeCliffRing(22, 165, 295, earthTex, 0x368c3e, 46, 120);
    envGroup.add(createInstancedGrassTufts(680, 0x2c7834, 0x62ba56, 18, 125, calcHeight));
    ambientMotes = createAmbientMotes(200, 0xe8f9ff, 105, 42, 0.55);
  } else if (type === 'SUPREME_KAI') {
    // REFERENCE-MATCHED: Lush rolling emerald hills, craggy ochre cliff ridges, scattered tan boulders, dark green shrub clusters & swirling lavender-white moons!
    const kaiCliffTex = getLimestoneCliffTexture('kai_ochre_cliff', '#cc9668', '#e8be92', '#8c5e3a');
    const cliffMat = new THREE.MeshStandardMaterial({ map: kaiCliffTex, bumpMap: rockBump, bumpScale: 0.65, roughness: 0.88 });
    const grassTopMat = new THREE.MeshStandardMaterial({ color: 0x4cc44e, roughness: 0.9 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x226840, roughness: 0.92 });

    // Sculpted asymmetric flat-topped green-capped ochre cliffs matching reference!
    const addKaiHillCliff = (x: number, z: number, r: number, h: number, tiltX: number, tiltZ: number) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 1.18, h, 9), cliffMat);
      body.position.y = h * 0.44;
      body.castShadow = true;
      body.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.98, 4.8, 9), grassTopMat);
      cap.position.y = h * 0.88;
      cap.rotation.set(tiltX, 0, tiltZ);
      g.add(body, cap);
      // Tiny ridge bushes crowning the hilltop
      for (let b = 0; b < 4; b++) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + hashSeed(b + x) * 1.6, 1), shrubMat);
        bush.position.set((b - 1.5) * r * 0.34, h * 0.95 + (b - 1.5) * tiltZ * 8, (hashSeed(b + z) - 0.5) * r * 0.5);
        bush.scale.set(1.2, 0.85, 1.0);
        g.add(bush);
      }
      g.position.set(x, -2, z);
      envGroup.add(g);
    };
    addKaiHillCliff(-128, -118, 42, 46, 0.08, -0.22);
    addKaiHillCliff(114, -148, 52, 58, 0.05, 0.24);
    addKaiHillCliff(-165, 22, 44, 38, -0.06, -0.18);
    addKaiHillCliff(158, 18, 48, 42, 0.06, 0.2);
    addKaiHillCliff(12, -210, 60, 26, 0.04, 0.06);

    // Dense rolling emerald grass tufts & dark green shrub clusters
    envGroup.add(createInstancedGrassTufts(980, 0x2e8e3e, 0x86e068, 12, 138, calcHeight));
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2;
      const dist = 36 + hashSeed(i * 5.2) * 118;
      const sx = Math.cos(ang) * dist;
      const sz = Math.sin(ang) * dist;
      const sy = calcHeight(sx, sz);
      const sScale = 2.8 + hashSeed(i) * 2.8;
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(sScale, 1), shrubMat);
      shrub.scale.set(1.4, 0.78, 1.2);
      shrub.position.set(sx, sy + 1.2, sz);
      envGroup.add(shrub);
      registerObstacle(shrub, sx, sy, sz, sScale * 1.25, sScale * 1.6, 'WOOD', 0x226840, 34);
    }

    // Scattered warm tan sandstone boulders
    addScatterRocks(36, 0xd4a27c, 22, 112);

    // Iconic swirling lavender-white floating moons across the pastel sky!
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 256; moonCanvas.height = 128;
    const mc = moonCanvas.getContext('2d')!;
    const mGrad = mc.createLinearGradient(0, 0, 256, 128);
    mGrad.addColorStop(0, '#a89ae0');
    mGrad.addColorStop(0.5, '#d4c6f4');
    mGrad.addColorStop(1, '#8c7ec8');
    mc.fillStyle = mGrad;
    mc.fillRect(0, 0, 256, 128);
    mc.fillStyle = 'rgba(255,255,255,0.68)';
    for (let i = 0; i < 24; i++) {
      mc.beginPath();
      mc.ellipse(hashSeed(i * 3.1) * 256, hashSeed(i * 6.7) * 128, 18 + hashSeed(i) * 32, 6 + hashSeed(i + 2) * 12, (hashSeed(i) - 0.5) * 0.6, 0, Math.PI * 2);
      mc.fill();
    }
    const moonTex = new THREE.CanvasTexture(moonCanvas);
    moonTex.colorSpace = THREE.SRGBColorSpace;
    const moonMat = new THREE.MeshBasicMaterial({ map: moonTex, fog: false });
    const moonSpecs: [number, number, number, number][] = [
      [18, 198, -280, 34],    // Big hero lavender moon high center-right
      [-126, 152, -260, 21],
      [172, 158, -245, 25],
      [-58, 136, -295, 16],
      [-196, 182, -210, 14],
      [112, 206, -230, 11],
      [-32, 208, -240, 10],
      [-172, 118, -270, 9],
    ];
    moonSpecs.forEach(([mx, my, mz, mr], idx) => {
      const mGroup = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(mr, 24, 18), moonMat);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(mr * 1.18, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xeae0ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      );
      mGroup.add(sphere, glow);
      mGroup.position.set(mx, my, mz);
      envGroup.add(mGroup);
      animatedObjects.push({ obj: mGroup, kind: 'orb', baseY: my, speed: 0.05 + idx * 0.015, phase: idx });
    });

    ambientMotes = createAmbientMotes(220, 0xf6ecff, 118, 38, 0.62);
  } else if (type === 'KAME_HOUSE') {
    oceanShader = createRealisticWaterMaterial(0x0c5ea8, 0x2d94c8, 0xcbeaf0, 0x9ce2ff, sunDir, 35.0);
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(mapSize * 1.45, mapSize * 1.45, 76, 76), oceanShader);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.22;
    envGroup.add(ocean);

    const grassPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 22, 0.35, 28),
      new THREE.MeshStandardMaterial({ color: 0x4fb348, roughness: 0.9 })
    );
    grassPatch.position.set(0, 0.08, -22);
    grassPatch.receiveShadow = true;
    envGroup.add(grassPatch);

    // Detailed Two-Story Pink Kame House
    const house = new THREE.Group();
    house.position.set(0, 0.25, -24);
    const pinkWallMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.62 });
    const redRoofMat = new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.55 });
    const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.48 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x81d4fa, roughness: 0.14, metalness: 0.55 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.76 });

    const found = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.8, 11.4), new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.78 }));
    found.position.y = 0.4;
    house.add(found);
    const body = new THREE.Mesh(new THREE.BoxGeometry(12.8, 8.2, 8.8), pinkWallMat);
    body.position.set(0, 4.9, -0.5);
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);
    [-6.4, 6.4].forEach((cx) => {
      [-4.9, 3.9].forEach((cz) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.3, 0.35), whiteTrimMat);
        trim.position.set(cx, 4.9, cz);
        house.add(trim);
      });
    });
    const roofGeo = new THREE.CylinderGeometry(0.1, 8.6, 14.4, 3);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.scale(1, 0.58, 1.0);
    const roof = new THREE.Mesh(roofGeo, redRoofMat);
    roof.position.set(0, 10.7, -0.5);
    roof.rotation.x = Math.PI / 2;
    roof.castShadow = true;
    house.add(roof);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.0, 1.1), whiteTrimMat);
    chimney.position.set(4.2, 11.8, -1.8);
    house.add(chimney);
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
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.3, 0.2), woodMat);
    door.position.set(0, 2.45, 3.95);
    house.add(door);
    const addWindow = (wx: number, wy: number, wz: number) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.0, 0.2), whiteTrimMat);
      frame.position.set(wx, wy, wz);
      house.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, 0.25), glassMat);
      pane.position.set(wx, wy, wz);
      house.add(pane);
    };
    addWindow(-3.9, 2.8, 3.95); addWindow(3.9, 2.8, 3.95);
    addWindow(-3.6, 6.8, 3.95); addWindow(0, 6.8, 3.95); addWindow(3.6, 6.8, 3.95);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512; signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#fff8e1';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.strokeStyle = '#b71c1c'; sCtx.lineWidth = 10;
    sCtx.strokeRect(5, 5, 502, 118);
    sCtx.fillStyle = '#d32f2f'; sCtx.font = '900 58px sans-serif';
    sCtx.textAlign = 'center'; sCtx.textBaseline = 'middle';
    sCtx.fillText('KAME HOUSE', 256, 66);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, 4.95, 6.52);
    house.add(sign);
    envGroup.add(house);
    mountains.push({ position: new THREE.Vector3(0, 0, -24), radius: 8.5 });
    registerObstacle(house, 0, 0, -24, 8.6, 14, 'CONCRETE', 0xf48fb1, 9999, true);

    // Multi-part curved tropical palm trees
    const pTrunk = new THREE.MeshStandardMaterial({ color: 0x8d6338, roughness: 0.9 });
    const pLeaf = new THREE.MeshStandardMaterial({ color: 0x35a83c, roughness: 0.62, side: THREE.DoubleSide });
    const palmSpots: [number, number, number][] = [
      [-15, -20, 0.4], [-22, -10, 1.9], [-18, 12, 2.7], [16, -22, -0.6],
      [23, -12, -1.7], [19, 10, -2.5], [-10, -31, 0.9], [11, -30, -1.1],
    ];
    for (const [px, pz, yaw] of palmSpots) {
      const py = calcHeight(px, pz);
      const palm = createTropicalPalm(pTrunk, pLeaf, 1.0);
      palm.position.set(px, py, pz);
      palm.rotation.y = yaw;
      envGroup.add(palm);
      registerObstacle(palm, px, py, pz, 1.45, 11.5, 'WOOD', 0x35a83c, 50);
    }
    addScatterRocks(20, 0xcab898, 22, 34);

    // Distant tropical misty turquoise islets
    const isletTex = getLimestoneCliffTexture('islet_cliff', '#7c908a', '#9eb4ad', '#566862');
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.25;
      const d = 155 + hashSeed(i * 5.1) * 140;
      const islet = createLayeredCliff(isletTex, rockBump, 20 + hashSeed(i) * 24, 15 + hashSeed(i + 2) * 16, 0x4ca86a);
      islet.position.set(Math.cos(ang) * d, -4, Math.sin(ang) * d);
      envGroup.add(islet);
    }
    ambientMotes = createAmbientMotes(200, 0xdcf8ff, 95, 28, 0.54);
  }

  if (ambientMotes) {
    envGroup.add(ambientMotes);
    animatedObjects.push({ obj: ambientMotes, kind: 'motes', baseY: 0, speed: 0.4, phase: 0 });
  }

  return {
    ground,
    mountains,
    obstacles,
    animatedObjects,
    oceanShader,
    skyShader: skyBuilt.shader,
    lighting,
    ambientMotes,
  };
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
