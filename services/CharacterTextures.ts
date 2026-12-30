import * as THREE from 'three';

export interface FaceTextureOptions {
  skinHex: number;
  browHex: number;
  irisHex: number;
  scleraHex?: number;
  eyeStyle?: 'DEFAULT' | 'SLIT' | 'JIREN' | 'ALIEN' | 'SMIRK_EVIL' | 'BUU' | 'FEMALE' | 'BEERUS' | 'FRIEZA' | 'CELL' | 'SSJ4';
  cheekMark?: boolean; // e.g., Bardock scar
  lipHex?: number;
  noseShadow?: boolean;
}

const texCache = new Map<string, THREE.CanvasTexture>();

export function setTextureMaxAnisotropy(aniso: number) {
  const safe = Math.max(1, Math.min(16, aniso));
  texCache.forEach((tex) => {
    tex.anisotropy = tex.minFilter === THREE.LinearFilter ? safe : 1;
    tex.needsUpdate = true;
  });
}

/**
 * Crisp retro pixel-art nearest-neighbor texture helper for clothing/folds/emblems.
 */
function finalizePixelTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 1;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp high-DPI smooth cel-shaded anime texture helper (used for faces so eyes/brows never warp or pixel-block!).
 */
function finalizeSmoothTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number, smooth = false): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = smooth;
  return [canvas, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, thickness: number, color: string) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  ctx.fillStyle = color;
  const off = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    ctx.fillRect(x - off, y - off, thickness, thickness);
  }
}

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function shade(hex: number, factor: number, warmShift = 0): string {
  const [r, g, b] = hexToRgb(hex);
  const rr = Math.max(0, Math.min(255, Math.round(r * factor + warmShift * 20)));
  const gg = Math.max(0, Math.min(255, Math.round(g * factor + warmShift * 2)));
  const bb = Math.max(0, Math.min(255, Math.round(b * factor - warmShift * 14)));
  return `rgb(${rr},${gg},${bb})`;
}

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * Clean 256x256 cel-shaded anime face texture matching the exact reference Goku look:
 * crisp rounded-rectangle white eyes, bold dark outline, centered round iris + glint,
 * sharp clean eyebrows, subtle cheek/jaw shading, zero stretched square pixel artifacts!
 */
export function getFaceTexture(opts: FaceTextureOptions): THREE.CanvasTexture {
  const key = `cleanface_v4_${opts.skinHex}_${opts.browHex}_${opts.irisHex}_${opts.scleraHex ?? 0xffffff}_${opts.eyeStyle ?? 'DEFAULT'}_${opts.cheekMark ? 1 : 0}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 256;
  const [canvas, ctx] = makeCanvas(s, s, true);

  const base = hexCss(opts.skinHex);
  const softSh = shade(opts.skinHex, 0.92, 0.35);
  const midSh = shade(opts.skinHex, 0.83, 0.55);
  const deepSh = shade(opts.skinHex, 0.72, 0.7);
  const light = shade(opts.skinHex, 1.05, -0.05);

  // Base warm skin fill
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  // Soft cel-shaded side cheeks (subtle wrap so front face stays clean & luminous)
  const leftGrad = ctx.createLinearGradient(0, 0, 44, 0);
  leftGrad.addColorStop(0, deepSh);
  leftGrad.addColorStop(0.55, midSh);
  leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 44, s);

  const rightGrad = ctx.createLinearGradient(s, 0, s - 44, 0);
  rightGrad.addColorStop(0, deepSh);
  rightGrad.addColorStop(0.55, midSh);
  rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(s - 44, 0, 44, s);

  // Hairline shadow band across very top of forehead
  const topGrad = ctx.createLinearGradient(0, 0, 0, 56);
  topGrad.addColorStop(0, deepSh);
  topGrad.addColorStop(0.65, softSh);
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, s, 56);

  // Subtle bright cheek/nose center plane
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(s / 2, 148, 66, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Chin / jaw underside cel shadow
  ctx.fillStyle = softSh;
  ctx.beginPath();
  ctx.ellipse(s / 2, 240, 82, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeStyle = opts.eyeStyle ?? 'DEFAULT';
  const [br, bg, bb] = hexToRgb(opts.browHex);
  const browColor = br + bg + bb < 45 ? '#201718' : hexCss(opts.browHex);
  const [ir, ig, ib] = hexToRgb(opts.irisHex);
  const irisIsDark = ir + ig + ib < 95;
  const irisColor = irisIsDark ? '#211512' : hexCss(opts.irisHex);
  const scleraColor = hexCss(opts.scleraHex ?? 0xffffff);

  // Cell facial cheek segment lines
  if (eyeStyle === 'CELL') {
    ctx.strokeStyle = '#141816';
    ctx.lineWidth = 4;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(s / 2 + side * 44, 150);
      ctx.lineTo(s / 2 + side * 66, 178);
      ctx.lineTo(s / 2 + side * 66, 224);
      ctx.stroke();
    });
    // Subtle lighter cream jaw mask for Perfect Cell
    ctx.fillStyle = '#dce2d4';
    ctx.beginPath();
    ctx.moveTo(s / 2 - 44, 152);
    ctx.lineTo(s / 2 + 44, 152);
    ctx.lineTo(s / 2 + 54, 240);
    ctx.lineTo(s / 2 - 54, 240);
    ctx.closePath();
    ctx.fill();
  }

  // Draw symmetrical crisp anime eyes centered around x = 128
  const drawEye = (side: -1 | 1) => {
    ctx.save();
    ctx.translate(s / 2, 0);
    if (side < 0) ctx.scale(-1, 1);

    if (eyeStyle === 'SLIT' || eyeStyle === 'BUU') {
      ctx.strokeStyle = '#1a1214';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, 134);
      ctx.quadraticCurveTo(38, 126, 62, 132);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (eyeStyle === 'JIREN') {
      ctx.fillStyle = '#111018';
      ctx.beginPath();
      ctx.ellipse(41, 130, 25, 19, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(34, 122, 6, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (eyeStyle === 'BEERUS') {
      // Sharp slanted golden Sphinx-cat eyes!
      ctx.beginPath();
      ctx.moveTo(18, 132);
      ctx.quadraticCurveTo(40, 114, 68, 116);
      ctx.quadraticCurveTo(60, 146, 28, 144);
      ctx.closePath();
      ctx.fillStyle = '#f2cc1e';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#1d102a';
      ctx.stroke();

      // Sharp vertical cat slit pupil
      ctx.fillStyle = '#140c18';
      ctx.beginPath();
      ctx.ellipse(40, 130, 4.5, 12, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular highlight dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(46, 123, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Sleek fierce dark-purple brow ridge line
      ctx.strokeStyle = '#2d1844';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(14, 120);
      ctx.quadraticCurveTo(42, 102, 72, 104);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const isFemale = eyeStyle === 'FEMALE';
    const isSSJ4 = eyeStyle === 'SSJ4';
    const isEvil = eyeStyle === 'SMIRK_EVIL' || eyeStyle === 'FRIEZA' || eyeStyle === 'CELL' || isSSJ4;

    // Sclera rounded-box path (faithful to reference Goku clean wide expressive eyes!)
    const ex = 19;
    const ey = isEvil ? 118 : 114;
    const ew = 44;
    const eh = isFemale ? 42 : isEvil ? 34 : 38;
    const r = isEvil ? 6 : 9;

    // Subtle upper eyelid crease shadow
    ctx.strokeStyle = midSh;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex + 2, ey - 7);
    ctx.quadraticCurveTo(ex + ew / 2, ey - 11, ex + ew - 2, ey - 6);
    ctx.stroke();

    // Pure white crisp sclera
    ctx.beginPath();
    ctx.moveTo(ex + r, ey);
    ctx.lineTo(ex + ew - r, ey);
    ctx.quadraticCurveTo(ex + ew, ey, ex + ew, ey + r);
    ctx.lineTo(ex + ew, ey + eh - r);
    ctx.quadraticCurveTo(ex + ew, ey + eh, ex + ew - r, ey + eh);
    ctx.lineTo(ex + r, ey + eh);
    ctx.quadraticCurveTo(ex, ey + eh, ex, ey + eh - r);
    ctx.lineTo(ex, ey + r);
    ctx.quadraticCurveTo(ex, ey, ex + r, ey);
    ctx.closePath();
    ctx.fillStyle = scleraColor;
    ctx.fill();

    // Crisp thick charcoal upper lash + clean side/bottom contour
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#181012';
    ctx.beginPath();
    ctx.moveTo(ex, ey + eh - 4);
    ctx.lineTo(ex, ey + r);
    ctx.quadraticCurveTo(ex, ey, ex + r, ey);
    ctx.lineTo(ex + ew - r, ey);
    ctx.quadraticCurveTo(ex + ew, ey, ex + ew, ey + r);
    ctx.lineTo(ex + ew, ey + eh - 4);
    ctx.stroke();

    // Bold iconic crimson-red eyeliner rim for SSJ4!
    ctx.lineWidth = isSSJ4 ? 8.2 : isFemale ? 6.5 : 5.5;
    ctx.strokeStyle = isSSJ4 ? '#cc1828' : '#181012';
    ctx.beginPath();
    ctx.moveTo(ex - 2, ey + 5);
    ctx.quadraticCurveTo(ex + ew * 0.5, ey - 2, ex + ew + 3, ey + (isEvil ? 1 : 5));
    ctx.stroke();

    // Subtle thin bottom eye rim (crimson on SSJ4!)
    ctx.lineWidth = isSSJ4 ? 5.5 : 2.6;
    ctx.strokeStyle = isSSJ4 ? '#cc1828' : '#4a3530';
    ctx.beginPath();
    ctx.moveTo(ex + 3, ey + eh);
    ctx.lineTo(ex + ew - 3, ey + eh);
    ctx.stroke();

    // Bold centered dark circular iris/pupil (matches reference Goku cleanly!)
    const pxCenter = ex + ew * 0.46;
    const pyCenter = ey + eh * 0.52;
    const irisRx = isFemale ? 11.5 : eyeStyle === 'FRIEZA' ? 7 : 9.5;
    const irisRy = isFemale ? 13 : eyeStyle === 'FRIEZA' ? 11 : 10.5;
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(pxCenter, pyCenter, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Colored iris inner pupil core for transformed SSJ/SSB/Ultra forms & Frieza/Cell
    if (!irisIsDark) {
      ctx.fillStyle = '#120d12';
      ctx.beginPath();
      ctx.ellipse(pxCenter, pyCenter, irisRx * 0.44, irisRy * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp white specular eye glint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pxCenter - 3.2, pyCenter - 3.5, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive angled eyebrows directly above eyes (matches reference friendly-determined gaze!)
    if (eyeStyle !== 'FRIEZA' && eyeStyle !== 'CELL') {
      ctx.strokeStyle = browColor;
      ctx.lineWidth = isFemale ? 5.2 : 7.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (isEvil) {
        ctx.moveTo(ex - 4, ey - 8);
        ctx.lineTo(ex + 18, ey - 16);
        ctx.lineTo(ex + ew + 4, ey - 20);
      } else {
        // Gentle iconic Goku brow arch matching image_43831f4e.png
        ctx.moveTo(ex - 3, ey - 9);
        ctx.lineTo(ex + 14, ey - 16);
        ctx.lineTo(ex + ew + 3, ey - 12);
      }
      ctx.stroke();
    } else if (eyeStyle === 'FRIEZA') {
      // Sleek curved purple-white alien brow ridge
      ctx.strokeStyle = '#6c5a82';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 3, ey - 7);
      ctx.lineTo(ex + ew + 2, ey - 16);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#1a2018';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 2, ey - 6);
      ctx.lineTo(ex + ew + 3, ey - 18);
      ctx.stroke();
    }

    ctx.restore();
  };

  drawEye(-1);
  drawEye(1);

  // Bardock & Yamcha authentic greyish X-shaped cheek scar
  if (opts.cheekMark) {
    ctx.save();
    ctx.lineCap = 'round';
    // Subtle dark recessed crease outline for weathered scar depth
    ctx.strokeStyle = '#5a545e';
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    ctx.moveTo(50, 160);
    ctx.lineTo(86, 196);
    ctx.moveTo(86, 160);
    ctx.lineTo(50, 196);
    ctx.stroke();
    // Crisp greyish healed scar interior
    ctx.strokeStyle = '#9aa0aa';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(50, 160);
    ctx.lineTo(86, 196);
    ctx.moveTo(86, 160);
    ctx.lineTo(50, 196);
    ctx.stroke();
    // Subtle bright pale center highlight
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(58, 168);
    ctx.lineTo(78, 188);
    ctx.moveTo(78, 168);
    ctx.lineTo(58, 188);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle nose highlight & soft bottom shadow
  if (eyeStyle === 'BEERUS') {
    // Distinct dark cat nose triangle
    ctx.fillStyle = '#321c44';
    ctx.beginPath();
    ctx.moveTo(s / 2 - 11, 162);
    ctx.lineTo(s / 2 + 11, 162);
    ctx.lineTo(s / 2, 174);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = light;
    ctx.fillRect(s / 2 - 3, 146, 6, 16);
    ctx.fillStyle = midSh;
    ctx.beginPath();
    ctx.moveTo(s / 2 - 7, 168);
    ctx.lineTo(s / 2 + 7, 168);
    ctx.lineTo(s / 2 + 2, 173);
    ctx.lineTo(s / 2 - 2, 173);
    ctx.closePath();
    ctx.fill();
  }

  // Clean subtle confident mouth line matching reference image!
  ctx.lineCap = 'round';
  if (eyeStyle === 'FRIEZA') {
    ctx.strokeStyle = '#6c1b9a';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(106, 198);
    ctx.quadraticCurveTo(132, 200, 152, 189);
    ctx.stroke();
  } else if (eyeStyle === 'SMIRK_EVIL' || eyeStyle === 'BEERUS' || eyeStyle === 'CELL') {
    ctx.strokeStyle = '#6b4238';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(104, 198);
    ctx.quadraticCurveTo(132, 201, 150, 188);
    ctx.stroke();
  } else {
    // Warm subtle smile matching Goku reference
    ctx.strokeStyle = '#9c6e58';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(114, 196);
    ctx.quadraticCurveTo(128, 202, 142, 196);
    ctx.stroke();
    // Faint lower lip highlight shadow
    ctx.fillStyle = softSh;
    ctx.beginPath();
    ctx.ellipse(s / 2, 206, 9, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeSmoothTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 64x64 pixel-art skin texture matching subtle stepped shading marks on reference arms/neck/chest.
 */
export function getSkinMuscleTexture(skinHex: number, kind: 'ARM' | 'NECK' | 'TORSO' = 'ARM'): THREE.CanvasTexture {
  const key = `pxskin_v3_${skinHex}_${kind}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 64;
  const [canvas, ctx] = makeCanvas(s, s, false);

  const base = hexCss(skinHex);
  const soft = shade(skinHex, 0.90, 0.45);
  const dark = shade(skinHex, 0.77, 0.8);
  const light = shade(skinHex, 1.07, -0.05);

  px(ctx, 0, 0, s, s, base);

  if (kind === 'ARM') {
    px(ctx, 0, 0, 8, s, soft);
    px(ctx, s - 8, 0, 8, s, soft);
    px(ctx, 22, 0, 20, s, light);
    pxLine(ctx, 14, 22, 22, 29, 2, soft);
    pxLine(ctx, 42, 29, 50, 22, 2, soft);
    pxLine(ctx, 16, 40, 24, 46, 2, dark);
    pxLine(ctx, 40, 46, 48, 40, 2, dark);
    px(ctx, 20, 52, 24, 3, dark);
    px(ctx, 16, 55, 32, 4, soft);
  } else if (kind === 'NECK') {
    px(ctx, 0, 0, s, 12, dark);
    px(ctx, 0, 12, s, 6, soft);
    pxLine(ctx, 10, 44, 32, 54, 2, dark);
    pxLine(ctx, 54, 44, 32, 54, 2, dark);
    pxLine(ctx, 14, 48, 28, 52, 2, light);
    pxLine(ctx, 50, 48, 36, 52, 2, light);
  } else {
    px(ctx, 0, 0, 8, s, soft);
    px(ctx, s - 8, 0, 8, s, soft);
    px(ctx, 14, 8, 36, 18, light);
    pxLine(ctx, 10, 24, 32, 28, 3, dark);
    pxLine(ctx, 54, 24, 32, 28, 3, dark);
    px(ctx, 30, 24, 4, 36, dark);
    [36, 44, 52].forEach((y) => px(ctx, 20, y, 24, 2, dark));
  }

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 96x96 pixel-art Gi / Battle Armor torso texture with bold stylized orange-vermilion fold strokes.
 */
export function getClothTorsoTexture(clothHex: number, isArmor = false): THREE.CanvasTexture {
  const key = `pxtorso_v3_${clothHex}_${isArmor ? 'a' : 'c'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 96;
  const [canvas, ctx] = makeCanvas(s, s, false);

  const base = hexCss(clothHex);
  const mid = shade(clothHex, 0.85, 0.65);
  const dark = shade(clothHex, 0.66, 1.0);
  const light = shade(clothHex, 1.12, -0.1);

  px(ctx, 0, 0, s, s, base);

  if (isArmor) {
    px(ctx, 0, 0, s, 12, light);
    px(ctx, 0, s - 12, s, 12, dark);
    pxLine(ctx, 9, 26, 48, 36, 3, dark);
    pxLine(ctx, 87, 26, 48, 36, 3, dark);
    [48, 60, 72, 82].forEach((y) => {
      px(ctx, 12, y, 72, 3, dark);
      px(ctx, 15, y - 3, 66, 2, light);
    });
  } else {
    px(ctx, 0, 0, 10, s, mid);
    px(ctx, s - 10, 0, 10, s, mid);
    px(ctx, 20, 8, 56, 28, light);
    px(ctx, 0, s - 12, s, 12, mid);
    px(ctx, 0, s - 4, s, 4, dark);

    // Classic diagonal pixel fold creases radiating from belt tuck
    pxLine(ctx, 14, 92, 31, 52, 3, dark);
    pxLine(ctx, 19, 92, 34, 56, 2, mid);
    pxLine(ctx, 32, 92, 39, 58, 3, dark);
    pxLine(ctx, 48, 92, 46, 62, 2, mid);
    pxLine(ctx, 64, 92, 57, 58, 3, dark);
    pxLine(ctx, 82, 92, 65, 52, 3, dark);
    pxLine(ctx, 77, 92, 62, 56, 2, mid);

    // Shoulder drape fold slashes
    pxLine(ctx, 8, 18, 34, 40, 3, dark);
    pxLine(ctx, 88, 18, 62, 40, 3, dark);
    pxLine(ctx, 22, 42, 36, 50, 2, light);
    pxLine(ctx, 74, 42, 60, 50, 2, light);
  }

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * SIGNATURE 96x96 pixel-art baggy Gi pants texture:
 * Iconic bold vermilion/red-orange stepped diagonal & flame-shaped cloth folds exactly like the reference!
 */
export function getPantsTexture(clothHex: number): THREE.CanvasTexture {
  const key = `pxpants_v3_${clothHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 96;
  const [canvas, ctx] = makeCanvas(s, s, false);

  const base = hexCss(clothHex);
  const mid = shade(clothHex, 0.84, 0.72);
  const dark = shade(clothHex, 0.65, 1.05);
  const light = shade(clothHex, 1.14, -0.15);

  px(ctx, 0, 0, s, s, base);
  px(ctx, 0, 0, 12, s, mid);
  px(ctx, s - 12, 0, 12, s, mid);
  px(ctx, 30, 6, 36, 80, light);

  const drawFlameFold = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, thick = 4) => {
    pxLine(ctx, x0, y0, x1, y1, thick, dark);
    pxLine(ctx, x1, y1, x2, y2, Math.max(2, thick - 1), dark);
    pxLine(ctx, x0 + 3, y0, x1 + 3, y1, 2, mid);
    pxLine(ctx, x0 - 3, y0, x1 - 3, y1, 2, light);
  };

  drawFlameFold(14, 6, 36, 26, 24, 44, 4);
  drawFlameFold(82, 6, 60, 26, 72, 44, 4);
  drawFlameFold(48, 8, 42, 32, 50, 50, 3);

  pxLine(ctx, 12, 48, 39, 60, 4, dark);
  pxLine(ctx, 39, 60, 57, 56, 4, mid);
  pxLine(ctx, 84, 48, 57, 60, 4, dark);
  px(ctx, 27, 51, 42, 4, mid);

  drawFlameFold(18, 66, 39, 84, 27, 94, 4);
  drawFlameFold(78, 66, 57, 84, 69, 94, 4);
  pxLine(ctx, 42, 72, 51, 93, 3, dark);
  px(ctx, 0, 86, s, 10, mid);
  px(ctx, 0, 91, s, 5, dark);

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 64x24 pixel-art wrapped Obi belt sash texture.
 */
export function getBeltTexture(beltHex: number): THREE.CanvasTexture {
  const key = `pxbelt_v3_${beltHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 64;
  const h = 24;
  const [canvas, ctx] = makeCanvas(w, h, false);

  const base = hexCss(beltHex);
  const dark = shade(beltHex, 0.58, 0);
  const light = shade(beltHex, 1.32, 0);

  px(ctx, 0, 0, w, h, base);
  px(ctx, 0, 0, w, 4, dark);
  px(ctx, 0, 4, w, 4, light);
  px(ctx, 0, 10, w, 3, dark);
  px(ctx, 0, 15, w, 3, light);
  px(ctx, 0, 20, w, 4, dark);
  pxLine(ctx, 8, 9, 26, 11, 2, dark);
  pxLine(ctx, 38, 12, 56, 9, 2, dark);

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 64x64 retro boot texture matching Goku's royal blue boots with bright yellow trim & vertical stripe!
 */
export function getBootTexture(bootHex: number, stripeHex: number | null, trimHex: number | null): THREE.CanvasTexture {
  const key = `pxboot_v3_${bootHex}_${stripeHex ?? 'n'}_${trimHex ?? 'n'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 64;
  const [canvas, ctx] = makeCanvas(s, s, false);

  const base = hexCss(bootHex);
  const dark = shade(bootHex, 0.62);
  const light = shade(bootHex, 1.24);

  px(ctx, 0, 0, s, s, base);
  px(ctx, 0, 0, 9, s, dark);
  px(ctx, s - 9, 0, 9, s, dark);
  px(ctx, 18, 0, 28, s, light);
  px(ctx, 0, 42, s, 4, dark);

  if (stripeHex !== null) {
    px(ctx, 28, 0, 8, s, hexCss(stripeHex));
    px(ctx, 26, 0, 2, s, dark);
    px(ctx, 36, 0, 2, s, dark);
  }

  if (trimHex !== null) {
    const tCol = hexCss(trimHex);
    px(ctx, 0, 0, s, 8, tCol);
    px(ctx, 0, 8, s, 2, dark);
    px(ctx, 0, s - 8, s, 8, tCol);
    px(ctx, 0, s - 10, s, 2, dark);
  }

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 48x64 hair texture keeping chunky faceted blades clean & readable across all forms.
 */
export function getHairTexture(hairHex: number): THREE.CanvasTexture {
  const key = `pxhair_v3_${hairHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 48;
  const h = 64;
  const [canvas, ctx] = makeCanvas(w, h, false);

  const base = hexCss(hairHex);
  const [hr, hg, hb] = hexToRgb(hairHex);
  const isVeryDark = hr + hg + hb < 120;
  const dark = isVeryDark ? '#181316' : shade(hairHex, 0.65);
  const mid = isVeryDark ? '#382f34' : shade(hairHex, 1.15);
  const hi = isVeryDark ? '#584e54' : shade(hairHex, 1.38);

  px(ctx, 0, 0, w, h, isVeryDark ? '#261f23' : base);
  px(ctx, 0, 0, w, 12, dark);
  px(ctx, 0, 22, w, 10, mid);
  px(ctx, 0, 25, w, 4, hi);
  px(ctx, 0, 52, w, 12, dark);

  for (let x = 7; x < w; x += 14) {
    px(ctx, x, 6, 3, 50, isVeryDark ? '#3e353b' : hi);
  }

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp 64x64 white circular chest kanji crest ('悟' for Goku, '亀' for Krillin).
 */
export function getChestEmblemTexture(symbol: string, bgHex = '#ffffff', ringHex = '#1a1516'): THREE.CanvasTexture {
  const key = `pxemblem_v3_${symbol}_${bgHex}_${ringHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 64;
  const [canvas, ctx] = makeCanvas(s, s, true);
  ctx.clearRect(0, 0, s, s);

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringHex;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = ringHex;
  ctx.font = 'bold 34px "Noto Sans JP", "Hiragino Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, s / 2, s / 2 + 2);

  const tex = finalizeSmoothTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Iconic Beerus Egyptian Usekh collar texture (gold/cyan/white/black stripes + diamond gems).
 */
export function getBeerusCollarTexture(): THREE.CanvasTexture {
  const key = 'beerus_collar_v1';
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 128;
  const h = 48;
  const [canvas, ctx] = makeCanvas(w, h, false);

  px(ctx, 0, 0, w, h, '#206c94');
  px(ctx, 0, 0, w, 7, '#e2b228');
  px(ctx, 0, 7, w, 4, '#1b1d28');
  px(ctx, 0, 11, w, 6, '#eef6f8');
  px(ctx, 0, 17, w, 12, '#1e88b4');
  px(ctx, 0, 29, w, 4, '#1b1d28');
  px(ctx, 0, 33, w, 7, '#f0c438');
  px(ctx, 0, 40, w, 8, '#1a2030');

  // Repeating gold diamond notches along middle cyan band
  for (let x = 8; x < w; x += 16) {
    px(ctx, x - 3, 20, 6, 6, '#f0c438');
    px(ctx, x - 1, 22, 2, 2, '#1b1d28');
  }

  const tex = finalizePixelTexture(canvas, 2, 1);
  texCache.set(key, tex);
  return tex;
}

/**
 * Iconic Majin Buu belt buckle texture (gold oval with bold black 'M').
 */
export function getBuuBeltTexture(): THREE.CanvasTexture {
  const key = 'buu_belt_v1';
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 64;
  const [canvas, ctx] = makeCanvas(s, s, true);
  ctx.fillStyle = '#e8b620';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#1b181c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, s - 8, s - 8);
  ctx.fillStyle = '#18141a';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', s / 2, s / 2 + 2);

  const tex = finalizeSmoothTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Crisp horizontal ribbed bio-segment texture for Frieza 1st-3rd pink limbs, Mecha orange panels, and Cell segments.
 */
export function getRibbedLimbTexture(baseHex: number, ribHex?: number): THREE.CanvasTexture {
  const darkHex = ribHex ?? 0x000000;
  const key = `ribbed_v1_${baseHex}_${darkHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 64;
  const [canvas, ctx] = makeCanvas(s, s, false);
  const base = hexCss(baseHex);
  const groove = ribHex !== undefined ? hexCss(ribHex) : shade(baseHex, 0.72, 0.9);
  const hi = shade(baseHex, 1.14, -0.05);

  px(ctx, 0, 0, s, s, base);
  for (let y = 0; y < s; y += 8) {
    px(ctx, 0, y, s, 2, hi);
    px(ctx, 0, y + 6, s, 2, groove);
  }
  // Subtle vertical specular highlight band
  px(ctx, 24, 0, 14, s, shade(baseHex, 1.09, -0.05));
  for (let y = 6; y < s; y += 8) {
    px(ctx, 0, y, s, 2, groove);
  }

  const tex = finalizePixelTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Organic spotted Cell / Cell Jr. carapace texture matching the reference sheet.
 */
export function getCellSpotTexture(baseHex: number, spotHex = 0x161b12): THREE.CanvasTexture {
  const key = `cellspot_v1_${baseHex}_${spotHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 96;
  const [canvas, ctx] = makeCanvas(s, s, false);
  ctx.fillStyle = hexCss(baseHex);
  ctx.fillRect(0, 0, s, s);
  // Subtle vertical armor shading
  ctx.fillStyle = shade(baseHex, 0.86, 0.5);
  ctx.fillRect(0, 0, 12, s);
  ctx.fillRect(s - 12, 0, 12, s);
  ctx.fillStyle = shade(baseHex, 1.10, -0.08);
  ctx.fillRect(30, 0, 26, s);

  const spots = [
    [16, 14, 7, 5], [46, 10, 6, 8], [76, 18, 8, 5],
    [28, 36, 9, 6], [62, 34, 7, 7], [86, 46, 6, 8],
    [12, 58, 7, 6], [42, 62, 8, 5], [72, 68, 9, 6],
    [26, 82, 6, 6], [56, 84, 7, 5], [84, 86, 5, 5],
  ];
  ctx.fillStyle = hexCss(spotHex);
  for (const [cx, cy, rx, ry] of spots) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (cx + cy) % 3 === 0 ? 0.3 : -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeSmoothTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  texCache.set(key, tex);
  return tex;
}

/**
 * Steel-silver cyborg torso/abdomen texture with riveted orange ribbed panels for Mecha Frieza.
 */
export function getMechaPanelTexture(metalHex = 0xa8b4c4, orangeHex = 0xe07828): THREE.CanvasTexture {
  const key = `mecha_v1_${metalHex}_${orangeHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const s = 96;
  const [canvas, ctx] = makeCanvas(s, s, false);
  ctx.fillStyle = hexCss(metalHex);
  ctx.fillRect(0, 0, s, s);
  // Orange ribbed cybernetic mid-panels
  ctx.fillStyle = hexCss(orangeHex);
  ctx.fillRect(16, 44, 64, 42);
  ctx.fillStyle = shade(orangeHex, 0.72, 0.8);
  for (let y = 50; y <= 82; y += 8) {
    ctx.fillRect(16, y, 64, 3);
  }
  // Center vertical metallic rib
  ctx.fillStyle = hexCss(metalHex);
  ctx.fillRect(43, 42, 10, 46);
  // Dark bolted panel seam lines
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, s - 8, 36);
  ctx.strokeRect(16, 44, 64, 42);
  // Rivets
  ctx.fillStyle = '#475569';
  [[10, 12], [86, 12], [10, 32], [86, 32], [22, 48], [74, 48], [22, 82], [74, 82]].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = finalizeSmoothTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

