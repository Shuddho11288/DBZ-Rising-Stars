import * as THREE from 'three';

export interface FaceTextureOptions {
  skinHex: number;
  browHex: number;
  irisHex: number;
  scleraHex?: number;
  eyeStyle?: 'DEFAULT' | 'SLIT' | 'JIREN' | 'ALIEN' | 'SMIRK_EVIL' | 'BUU' | 'FEMALE';
  cheekMark?: boolean; // e.g., Bardock scar
  lipHex?: number;
  noseShadow?: boolean;
}

const texCache = new Map<string, THREE.CanvasTexture>();
let maxAnisotropy = 8;

export function setTextureMaxAnisotropy(aniso: number) {
  maxAnisotropy = Math.max(1, Math.min(16, aniso));
  texCache.forEach((tex) => {
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
  });
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function shade(hex: number, factor: number, warmShift = 0): string {
  const [r, g, b] = hexToRgb(hex);
  const rr = Math.max(0, Math.min(255, Math.round(r * factor + warmShift * 14)));
  const gg = Math.max(0, Math.min(255, Math.round(g * factor + warmShift * 2)));
  const bb = Math.max(0, Math.min(255, Math.round(b * factor - warmShift * 10)));
  return `rgb(${rr},${gg},${bb})`;
}

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * Crisp 512x512 hand-painted anime face texture matching PS2 Tenkaichi turnaround.
 * Front of the head maps around U = 0.5, V = 0.5 (with +Y up on canvas inverted by flipY=true).
 */
export function getFaceTexture(opts: FaceTextureOptions): THREE.CanvasTexture {
  const key = `face_${opts.skinHex}_${opts.browHex}_${opts.irisHex}_${opts.scleraHex ?? 0xffffff}_${opts.eyeStyle ?? 'DEFAULT'}_${opts.cheekMark ? 1 : 0}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(opts.skinHex);
  const shadow = shade(opts.skinHex, 0.78, 0.6);
  const deepShadow = shade(opts.skinHex, 0.62, 0.9);
  const highlight = shade(opts.skinHex, 1.07, 0);

  // Base fill
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Soft side-of-head shading (matches PS2 baked AO under cheeks & jaw)
  const sideGradL = ctx.createLinearGradient(0, 0, 145, 0);
  sideGradL.addColorStop(0, deepShadow);
  sideGradL.addColorStop(0.55, shadow);
  sideGradL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sideGradL;
  ctx.fillRect(0, 0, 150, size);

  const sideGradR = ctx.createLinearGradient(size, 0, size - 145, 0);
  sideGradR.addColorStop(0, deepShadow);
  sideGradR.addColorStop(0.55, shadow);
  sideGradR.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sideGradR;
  ctx.fillRect(size - 150, 0, 150, size);

  // Forehead hair AO shadow
  const topGrad = ctx.createLinearGradient(0, 0, 0, 175);
  topGrad.addColorStop(0, deepShadow);
  topGrad.addColorStop(0.45, shadow);
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, size, 175);

  // Under-chin shadow
  const chinGrad = ctx.createLinearGradient(0, size - 110, 0, size);
  chinGrad.addColorStop(0, 'rgba(0,0,0,0)');
  chinGrad.addColorStop(0.65, shadow);
  chinGrad.addColorStop(1, deepShadow);
  ctx.fillStyle = chinGrad;
  ctx.fillRect(0, size - 110, size, 110);

  // Subtle cheekbone / forehead highlight
  const hl = ctx.createRadialGradient(256, 225, 10, 256, 225, 130);
  hl.addColorStop(0, highlight);
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(100, 90, 312, 270);

  // Soft brow bone shadow under where eyebrows meet
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(256, 252, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeStyle = opts.eyeStyle ?? 'DEFAULT';
  const browColor = hexCss(opts.browHex);
  const irisColor = hexCss(opts.irisHex);
  const scleraColor = hexCss(opts.scleraHex ?? 0xffffff);

  // Helper to draw one anime eye (side: -1 = viewer left, +1 = viewer right)
  const drawEye = (side: -1 | 1) => {
    ctx.save();
    ctx.translate(256, 0);
    ctx.scale(side, 1);

    if (eyeStyle === 'SLIT' || eyeStyle === 'BUU') {
      // Closed/slit confident eyes (Fat Buu)
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(28, 266);
      ctx.quadraticCurveTo(68, 254, 110, 274);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (eyeStyle === 'JIREN') {
      // Large dark alien eyes
      ctx.fillStyle = '#101018';
      ctx.beginPath();
      ctx.moveTo(24, 294);
      ctx.lineTo(36, 248);
      ctx.lineTo(106, 242);
      ctx.lineTo(120, 280);
      ctx.lineTo(74, 304);
      ctx.closePath();
      ctx.fill();
      // Subtle specular gloss
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(54, 262, 10, 14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Standard sharp Tenkaichi / DBZ eye shape
    const isFemale = eyeStyle === 'FEMALE';
    const topInnerY = isFemale ? 256 : 262;
    const topOuterY = isFemale ? 242 : 244;
    const botY = isFemale ? 298 : 292;

    // Slight socket shadow
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.moveTo(24, topInnerY + 4);
    ctx.lineTo(116, topOuterY - 6);
    ctx.lineTo(120, botY + 8);
    ctx.lineTo(28, botY + 6);
    ctx.closePath();
    ctx.fill();

    // Eye white (sclera)
    ctx.fillStyle = scleraColor;
    ctx.beginPath();
    ctx.moveTo(28, topInnerY + 4);
    ctx.lineTo(68, topOuterY + 4);
    ctx.lineTo(110, topOuterY + 12);
    ctx.lineTo(104, botY - 4);
    ctx.lineTo(72, botY + 2);
    ctx.lineTo(34, botY - 2);
    ctx.closePath();
    ctx.fill();

    // Clip to sclera for iris & pupil
    ctx.save();
    ctx.clip();

    // Iris / pupil oval
    const px = 54;
    const py = isFemale ? 274 : 272;
    const irW = isFemale ? 18 : 13;
    const irH = isFemale ? 24 : 21;

    // Colored iris fill
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(px, py, irW, irH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark pupil
    ctx.fillStyle = '#09090c';
    ctx.beginPath();
    ctx.ellipse(px, py, irW * 0.56, irH * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp eye shine dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px + 4, py - 7, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Slight upper lid shadow band inside sclera
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, topOuterY, 140, 14);
    ctx.restore();

    // Bold upper & outer eye outline (iconic DBZ ink line)
    ctx.strokeStyle = '#0b0b0e';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(25, topInnerY + 6);
    ctx.lineTo(68, topOuterY + 3);
    ctx.lineTo(114, topOuterY + 12);
    ctx.stroke();

    // Sharp outer wing tick
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(112, topOuterY + 11);
    ctx.lineTo(106, botY - 4);
    ctx.stroke();

    // Thin lower lid line
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(104, botY - 4);
    ctx.lineTo(72, botY + 3);
    ctx.lineTo(34, botY - 1);
    ctx.stroke();

    // Bold fierce angled eyebrow right above eye
    ctx.fillStyle = browColor;
    ctx.strokeStyle = '#050507';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, topInnerY - 6);
    ctx.lineTo(24, topInnerY - 22);
    ctx.lineTo(116, topOuterY - 20);
    ctx.lineTo(122, topOuterY - 4);
    ctx.lineTo(72, topOuterY - 8);
    ctx.lineTo(22, topInnerY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner brow anger lines
    ctx.strokeStyle = deepShadow;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(14, topInnerY - 14);
    ctx.lineTo(18, topInnerY + 8);
    ctx.stroke();

    ctx.restore();
  };

  drawEye(-1);
  drawEye(1);

  // Subtle cheek lines for classic anime toughness
  ctx.strokeStyle = deepShadow;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(176, 304);
  ctx.lineTo(188, 309);
  ctx.moveTo(336, 304);
  ctx.lineTo(324, 309);
  ctx.stroke();

  // Optional Bardock scar
  if (opts.cheekMark) {
    ctx.strokeStyle = '#7a2c24';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(140, 296);
    ctx.lineTo(208, 336);
    ctx.stroke();
  }

  // Nose bridge highlight & small angled anime nose shadow
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.moveTo(251, 292);
  ctx.lineTo(260, 292);
  ctx.lineTo(258, 336);
  ctx.lineTo(253, 336);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = deepShadow;
  ctx.beginPath();
  ctx.moveTo(246, 340);
  ctx.lineTo(266, 338);
  ctx.lineTo(256, 353);
  ctx.closePath();
  ctx.fill();

  // Confident anime smirk mouth (matches reference turnaround!)
  ctx.strokeStyle = '#181110';
  ctx.lineWidth = 4.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (eyeStyle === 'SMIRK_EVIL') {
    ctx.moveTo(212, 394);
    ctx.quadraticCurveTo(258, 408, 302, 380);
  } else {
    ctx.moveTo(218, 390);
    ctx.quadraticCurveTo(256, 402, 292, 385);
  }
  ctx.stroke();

  // Subtle lower lip shadow tick
  ctx.strokeStyle = deepShadow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(244, 412);
  ctx.lineTo(268, 412);
  ctx.stroke();

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Painted skin + muscle separation texture for arms, neck, chest & clavicles.
 */
export function getSkinMuscleTexture(skinHex: number, kind: 'ARM' | 'NECK' | 'TORSO' = 'ARM'): THREE.CanvasTexture {
  const key = `skin_${skinHex}_${kind}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(skinHex);
  const mid = shade(skinHex, 0.85, 0.5);
  const dark = shade(skinHex, 0.68, 0.8);
  const light = shade(skinHex, 1.09, -0.1);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  if (kind === 'ARM') {
    // Soft ambient wrap shading around arm cylinder
    const hGrad = ctx.createLinearGradient(0, 0, size, 0);
    hGrad.addColorStop(0, dark);
    hGrad.addColorStop(0.22, mid);
    hGrad.addColorStop(0.48, light);
    hGrad.addColorStop(0.76, mid);
    hGrad.addColorStop(1, dark);
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, size, size);

    // Painted bicep / deltoid crease line
    ctx.strokeStyle = dark;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(35, 78);
    ctx.quadraticCurveTo(128, 118, 220, 72);
    ctx.stroke();

    // Vertical bicep/tricep separation
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(80, 90);
    ctx.quadraticCurveTo(68, 150, 95, 210);
    ctx.moveTo(176, 90);
    ctx.quadraticCurveTo(188, 150, 160, 210);
    ctx.stroke();

    // Elbow dip shadow near bottom
    const elb = ctx.createRadialGradient(128, 226, 8, 128, 226, 65);
    elb.addColorStop(0, dark);
    elb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = elb;
    ctx.fillRect(0, 160, size, 96);

    ctx.globalAlpha = 1;
  } else if (kind === 'NECK') {
    // Under-chin drop shadow + sculpted sternocleidomastoid V muscles
    const topSh = ctx.createLinearGradient(0, 0, 0, 115);
    topSh.addColorStop(0, dark);
    topSh.addColorStop(0.55, mid);
    topSh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(0, 0, size, 120);

    // Clavicle V shadow
    ctx.strokeStyle = dark;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(64, 165);
    ctx.quadraticCurveTo(100, 195, 128, 225);
    ctx.quadraticCurveTo(156, 195, 192, 165);
    ctx.stroke();

    // Neck side tendons
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(92, 24);
    ctx.lineTo(116, 185);
    ctx.moveTo(164, 24);
    ctx.lineTo(140, 185);
    ctx.stroke();

    // Collarbone highlights
    ctx.strokeStyle = light;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(58, 185);
    ctx.lineTo(112, 200);
    ctx.moveTo(198, 185);
    ctx.lineTo(144, 200);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Sculpted abs & pec shading for bare-chested / fusion / bio fighters
    const vGrad = ctx.createLinearGradient(0, 0, 0, size);
    vGrad.addColorStop(0, light);
    vGrad.addColorStop(0.45, base);
    vGrad.addColorStop(1, mid);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = dark;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.7;
    // Pec outlines
    ctx.beginPath();
    ctx.moveTo(52, 84);
    ctx.quadraticCurveTo(96, 108, 128, 88);
    ctx.quadraticCurveTo(160, 108, 204, 84);
    ctx.stroke();
    // Linea alba center line
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 36);
    ctx.lineTo(128, 240);
    ctx.stroke();
    // Ab packs
    for (let i = 0; i < 3; i++) {
      const y = 126 + i * 36;
      ctx.beginPath();
      ctx.moveTo(86, y);
      ctx.quadraticCurveTo(128, y + 10, 170, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Hand-painted Gi / cloth torso texture with crisp diagonal folds radiating from the waist sash.
 */
export function getClothTorsoTexture(clothHex: number, isArmor = false): THREE.CanvasTexture {
  const key = `torso_${clothHex}_${isArmor ? 'a' : 'c'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(clothHex);
  const dark = shade(clothHex, 0.66, 0.55);
  const mid = shade(clothHex, 0.84, 0.3);
  const light = shade(clothHex, 1.13, -0.15);

  // Base gradient (slightly warmer/darker at bottom tucked into belt)
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, light);
  bg.addColorStop(0.55, base);
  bg.addColorStop(0.88, mid);
  bg.addColorStop(1, dark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  if (isArmor) {
    // Crisp Saiyan battle armor rib plates & bevel highlights
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 4; i++) {
      const y = 135 + i * 26;
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.quadraticCurveTo(128, y + 12, 224, y);
      ctx.stroke();
    }
    // Pec panel line
    ctx.beginPath();
    ctx.moveTo(28, 76);
    ctx.quadraticCurveTo(128, 108, 228, 76);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Ambient creases wrapping sideways
    const hGrad = ctx.createLinearGradient(0, 0, size, 0);
    hGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    hGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, size, size);

    // Classic painted orange-gi folds radiating up from the obi belt!
    ctx.strokeStyle = dark;
    ctx.lineCap = 'round';
    const folds = [
      [38, 250, 74, 152],
      [74, 250, 96, 178],
      [112, 248, 122, 165],
      [144, 248, 134, 168],
      [182, 250, 158, 175],
      [218, 250, 182, 154],
      // Shoulder drape folds
      [18, 52, 86, 108],
      [238, 52, 170, 108],
    ];
    folds.forEach(([x0, y0, x1, y1], i) => {
      ctx.globalAlpha = i < 6 ? 0.52 : 0.36;
      ctx.lineWidth = i < 6 ? 8 : 6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 8, x1, y1);
      ctx.stroke();

      // Tiny highlight ridge next to each crease
      ctx.strokeStyle = light;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0 + 6, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5 + 6, (y0 + y1) * 0.5 - 8, x1 + 6, y1);
      ctx.stroke();
      ctx.strokeStyle = dark;
    });
    ctx.globalAlpha = 1;
  }

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Hand-painted baggy martial-arts pants texture matching the reference knee & ankle folds!
 */
export function getPantsTexture(clothHex: number): THREE.CanvasTexture {
  const key = `pants_${clothHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(clothHex);
  const dark = shade(clothHex, 0.65, 0.55);
  const mid = shade(clothHex, 0.85, 0.25);
  const light = shade(clothHex, 1.14, -0.1);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Soft cylindrical volume gradient
  const hGrad = ctx.createLinearGradient(0, 0, size, 0);
  hGrad.addColorStop(0, dark);
  hGrad.addColorStop(0.25, base);
  hGrad.addColorStop(0.5, light);
  hGrad.addColorStop(0.75, base);
  hGrad.addColorStop(1, dark);
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, size, size);

  // Horizontal puff fold shadow right at knee & gathered lower ankle
  const addCrease = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, alpha: number) => {
    ctx.strokeStyle = dark;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(2, w * 0.45);
    ctx.globalAlpha = alpha * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - w * 0.65);
    ctx.quadraticCurveTo(cx, cy - w * 0.65, x1, y1 - w * 0.65);
    ctx.stroke();
  };

  // Thigh/hip folds
  addCrease(24, 30, 88, 52, 160, 26, 9, 0.45);
  addCrease(90, 74, 150, 96, 224, 62, 8, 0.42);
  // Big iconic knee creases (matches reference!)
  addCrease(28, 134, 128, 164, 228, 128, 12, 0.58);
  addCrease(44, 178, 126, 152, 206, 184, 9, 0.42);
  // Gathered calf/boot-top folds
  addCrease(16, 218, 128, 240, 240, 216, 12, 0.56);
  addCrease(48, 244, 128, 228, 208, 246, 8, 0.48);

  // Subtle vertical shin/thigh drape crease
  ctx.strokeStyle = mid;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(118, 20);
  ctx.quadraticCurveTo(106, 128, 126, 232);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Wrapped Obi belt sash texture with horizontal fabric folds.
 */
export function getBeltTexture(beltHex: number): THREE.CanvasTexture {
  const key = `belt_${beltHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(beltHex);
  const dark = shade(beltHex, 0.58, 0);
  const light = shade(beltHex, 1.32, 0);

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, dark);
  vGrad.addColorStop(0.25, light);
  vGrad.addColorStop(0.5, base);
  vGrad.addColorStop(0.75, dark);
  vGrad.addColorStop(1, shade(beltHex, 0.45));
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // Wrapped horizontal sash bands
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.7;
  [28, 64, 98].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 8, 170, y - 8, w, y);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Iconic Tenkaichi / Goku boot shaft texture (navy blue + magenta/red stripe & top trim).
 */
export function getBootTexture(bootHex: number, stripeHex: number | null, trimHex: number | null): THREE.CanvasTexture {
  const key = `boot_${bootHex}_${stripeHex ?? 'n'}_${trimHex ?? 'n'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(bootHex);
  const dark = shade(bootHex, 0.62);
  const light = shade(bootHex, 1.28);

  // Cylinder shading
  const hGrad = ctx.createLinearGradient(0, 0, size, 0);
  hGrad.addColorStop(0, dark);
  hGrad.addColorStop(0.32, base);
  hGrad.addColorStop(0.5, light);
  hGrad.addColorStop(0.68, base);
  hGrad.addColorStop(1, dark);
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle boot crease near ankle
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 178);
  ctx.quadraticCurveTo(128, 198, size, 178);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Vertical front center stripe (U = 0.5 -> x = 128 on front of boot cylinder)
  if (stripeHex !== null) {
    ctx.fillStyle = hexCss(stripeHex);
    ctx.fillRect(114, 0, 28, size);
    // Subtle dark edge framing stripe
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(111, 0, 3, size);
    ctx.fillRect(142, 0, 3, size);
  }

  // Horizontal top trim band
  if (trimHex !== null) {
    ctx.fillStyle = hexCss(trimHex);
    ctx.fillRect(0, 0, size, 24);
    // Bottom sole rim trim
    ctx.fillRect(0, size - 24, size, 24);
  }

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}

/**
 * Glossy sculpted anime hair texture with subtle highlight band so spikes read sharply.
 */
export function getHairTexture(hairHex: number): THREE.CanvasTexture {
  const key = `hair_${hairHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const base = hexCss(hairHex);
  const dark = shade(hairHex, 0.55);
  const [hr, hg, hb] = hexToRgb(hairHex);
  const isVeryDark = hr + hg + hb < 120;
  const highlight = isVeryDark ? 'rgb(88, 92, 102)' : shade(hairHex, 1.48);
  const midSheen = isVeryDark ? 'rgb(44, 46, 52)' : shade(hairHex, 1.2);

  // Subtle base-to-tip anime sheen gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.24, base);
  grad.addColorStop(0.46, midSheen);
  grad.addColorStop(0.56, highlight);
  grad.addColorStop(0.68, base);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical anime strand streaks
  ctx.strokeStyle = isVeryDark ? 'rgba(210,220,240,0.16)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 4;
  for (let x = 14; x < w; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 6, h);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas);
  texCache.set(key, tex);
  return tex;
}
