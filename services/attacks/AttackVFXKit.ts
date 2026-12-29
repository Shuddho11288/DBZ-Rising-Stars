import * as THREE from 'three';

/**
 * Rich procedural 3D VFX construction primitives for building distinct,
 * composite multi-part silhouettes for all 249 unique Dragon Ball attacks.
 */

export interface BeamBuildOpts {
  colorMain: number;
  colorCore: number;
  scale?: number;
  length?: number;
  widthMult?: number;
  helixCount?: number;
  helixTurns?: number;
  helixRadius?: number;
  ringCount?: number;
  ringShape?: 'TORUS' | 'HEX' | 'SQUARE' | 'DIAMOND';
  hasForks?: boolean;
  sparkCount?: number;
  flareScale?: number;
  coreShape?: 'ROUND' | 'FLAT' | 'STAR';
  twinOffsetX?: number;
  isThinRod?: boolean;
}

export const DEFAULT_BEAM_LEN = 240;

export function buildCustomBeam(opts: BeamBuildOpts): THREE.Group {
  const g = new THREE.Group();
  const s = opts.scale ?? 1.0;
  const len = Math.max(opts.length ?? DEFAULT_BEAM_LEN, DEFAULT_BEAM_LEN);
  const wm = opts.widthMult ?? 1.0;
  const lenRatio = len / 82;
  const isThin = !!opts.isThinRod;
  // Sublinear capped scaling keeps Base beams big & bold while preventing stacked scale*widthMult ultimates from blinding the fighter
  const eff = isThin ? 0.34 : Math.min(2.35, 0.92 + Math.pow(Math.max(0.2, s * wm), 0.58) * 0.65);
  const startZ = isThin ? 0.8 : 2.6;
  const mainLen = Math.max(12, len - startZ);
  g.userData.beamLength = len;

  const coreMat = new THREE.MeshBasicMaterial({ color: opts.colorCore, transparent: true, opacity: 0.98 });
  const glowMat = new THREE.MeshBasicMaterial({
    color: opts.colorMain,
    transparent: true,
    opacity: isThin ? 0.68 : 0.34,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const addSingleCore = (ox: number) => {
    const coreRad = isThin ? 0.085 : (opts.coreShape === 'FLAT' ? 0.28 : 0.44) * eff;
    const tipRad = isThin ? 0.06 : Math.min(0.32, coreRad * 0.42);
    const radialSegs = opts.coreShape === 'STAR' ? 5 : opts.coreShape === 'FLAT' ? 4 : isThin ? 10 : 16;

    // Tapered nozzle from palm/finger mouth (z=0) out to beam body
    const nozzleCoreGeo = new THREE.CylinderGeometry(coreRad, tipRad, startZ + 0.12, radialSegs);
    nozzleCoreGeo.rotateX(Math.PI / 2);
    nozzleCoreGeo.translate(ox, 0, startZ / 2);
    const nozzleCore = new THREE.Mesh(nozzleCoreGeo, coreMat);
    if (opts.coreShape === 'FLAT') nozzleCore.scale.set(2.0, 0.48, 1);
    g.add(nozzleCore);

    const nozzleGlowGeo = new THREE.CylinderGeometry(coreRad * (isThin ? 2.2 : 2.05), tipRad * 1.9, startZ + 0.16, Math.max(8, radialSegs), 1, true);
    nozzleGlowGeo.rotateX(Math.PI / 2);
    nozzleGlowGeo.translate(ox, 0, startZ / 2);
    g.add(new THREE.Mesh(nozzleGlowGeo, glowMat));

    // Full-power main beam cylinder starting strictly forward of hands/finger!
    const coreGeo = new THREE.CylinderGeometry(isThin ? coreRad : coreRad * 0.92, coreRad, mainLen, radialSegs);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(ox, 0, startZ + mainLen / 2);
    const core = new THREE.Mesh(coreGeo, coreMat);
    if (opts.coreShape === 'FLAT') core.scale.set(2.0, 0.48, 1);
    g.add(core);

    const glowGeo = new THREE.CylinderGeometry(coreRad * (isThin ? 2.25 : 1.95), coreRad * (isThin ? 2.35 : 2.15), mainLen, Math.max(8, radialSegs), 1, true);
    glowGeo.rotateX(-Math.PI / 2);
    glowGeo.translate(ox, 0, startZ + mainLen / 2);
    g.add(new THREE.Mesh(glowGeo, glowMat));
  };

  if (opts.twinOffsetX) {
    const off = Math.min(1.05, opts.twinOffsetX * 1.1);
    addSingleCore(-off);
    addSingleCore(off);
  } else {
    addSingleCore(0);
  }

  // Compact crisp palm-mouth muzzle flare (never extends backward into the fighter's chest!)
  if ((opts.flareScale ?? 1.0) > 0) {
    const flareR = isThin
      ? Math.min(0.24, 0.19 * Math.min(1.2, opts.flareScale ?? 1))
      : Math.min(0.76, 0.34 * eff * Math.min(1.25, opts.flareScale ?? 1));
    const flare = new THREE.Mesh(
      new THREE.SphereGeometry(flareR, 14, 12),
      new THREE.MeshBasicMaterial({
        color: opts.colorCore,
        transparent: true,
        opacity: isThin ? 0.92 : 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    flare.position.z = isThin ? 0.04 : 0.08;
    g.add(flare);

    if (!isThin) {
      const muzzleRing = new THREE.Mesh(
        new THREE.TorusGeometry(flareR * 1.65, flareR * 0.22, 6, 20),
        new THREE.MeshBasicMaterial({
          color: opts.colorMain,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      muzzleRing.position.z = 0.35;
      g.add(muzzleRing);
    }
  }

  // Multi-helix energy coils (1=Makankosappo, 2=double helix, 3=triple dragon braid)
  const hCount = isThin ? 0 : (opts.helixCount ?? 0);
  if (hCount > 0) {
    const coilHolder = new THREE.Group();
    coilHolder.userData.isCoilSpin = true;
    const turns = Math.min(28, Math.round((opts.helixTurns ?? 10) * Math.min(2.2, lenRatio)));
    const hr = Math.min(1.75, (opts.helixRadius ?? 0.92) * (0.68 + eff * 0.34));
    for (let h = 0; h < hCount; h++) {
      const phase = (h / hCount) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      const segs = 120;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const a = u * Math.PI * 2 * turns + phase;
        const taper = 0.32 + Math.min(1, u * 12) * 0.68;
        pts.push(new THREE.Vector3(Math.cos(a) * hr * taper, Math.sin(a) * hr * taper, 1.2 + u * (len - 1.2)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const col = h % 2 === 0 ? opts.colorMain : opts.colorCore;
      const coil = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 128, Math.min(0.18, 0.085 * eff), 6, false),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      coilHolder.add(coil);
    }
    g.add(coilHolder);
  }

  // Shaped shock rings marching down the full extended beam (starting cleanly ahead of palms)
  const rCount = isThin ? 0 : ((opts.ringCount ?? 9) > 0 ? Math.min(24, Math.max(opts.ringCount ?? 9, Math.round((opts.ringCount ?? 9) * Math.min(2.4, lenRatio * 0.85)))) : 0);
  if (rCount > 0) {
    const rg = new THREE.Group();
    rg.userData.isBeamRings = true;
    const rSegs = opts.ringShape === 'HEX' ? 6 : opts.ringShape === 'SQUARE' || opts.ringShape === 'DIAMOND' ? 4 : 20;
    const rGeo = new THREE.TorusGeometry(Math.min(2.1, 0.96 * eff), Math.min(0.13, 0.065 * eff), 6, rSegs);
    const rMat = new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < rCount; i++) {
      const m = new THREE.Mesh(rGeo, rMat);
      m.position.z = startZ + (i / rCount) * mainLen;
      if (opts.ringShape === 'DIAMOND') m.rotation.z = Math.PI / 4;
      rg.add(m);
    }
    g.add(rg);
  }

  // Jagged lightning/plasma arcs spanning the entire beam
  if (opts.hasForks || (opts.sparkCount ?? 0) > 0) {
    const spCount = Math.min(48, Math.round((opts.sparkCount ?? 18) * Math.min(2.2, lenRatio * 0.75)));
    const sg = new THREE.Group();
    const sMat = new THREE.MeshBasicMaterial({ color: opts.colorCore, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < spCount; i++) {
      const segLen = 2.6 + (i % 4) * 1.4;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, segLen), sMat);
      const a = (i / spCount) * Math.PI * 2 * 5;
      const rr = (0.78 + (i % 3) * 0.25) * eff;
      box.position.set(Math.cos(a) * rr, Math.sin(a) * rr, startZ + (i / spCount) * mainLen);
      if (opts.hasForks) box.rotation.set(((i % 5) - 2) * 0.16, ((i % 3) - 1) * 0.16, a);
      sg.add(box);
    }
    g.add(sg);
  }

  return g;
}

export interface SphereBuildOpts {
  colorMain: number;
  colorCore: number;
  radius?: number;
  style?:
    | 'SPIRIT'
    | 'VOID_DEATH'
    | 'PRISM_STARDUST'
    | 'HAKAI_CUBES'
    | 'SOLAR_FLARE'
    | 'SPIKE_MINE'
    | 'SATURN_RINGS'
    | 'PLASMA_ATOM'
    | 'CRESCENT_MOON'
    | 'HEART_CORE';
  ringCount?: number;
  orbitCount?: number;
  accentColor?: number;
}

export function buildCustomSphere(opts: SphereBuildOpts): THREE.Group {
  const g = new THREE.Group();
  const r = opts.radius ?? 0.62;
  const st = opts.style ?? 'SPIRIT';

  if (st === 'VOID_DEATH') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 16, 14), new THREE.MeshBasicMaterial({ color: 0x0d001a })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending, depthWrite: false })));
    const rc = opts.ringCount ?? 2;
    for (let i = 0; i < rc; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r * (1.28 + i * 0.22), r * 0.08, 6, 26),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? opts.colorCore : opts.accentColor ?? opts.colorMain, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.set(i * 0.85, i * 1.1, 0);
      g.add(ring);
    }
  } else if (st === 'PRISM_STARDUST') {
    g.add(new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.72, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    const rainbow = [0x38bdf8, 0xf0abfc, 0xfde047, 0x4ade80, 0xfb7185, 0xa78bfa, 0xfb923c];
    const cnt = opts.orbitCount ?? 6;
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(r * 0.30, 0),
        new THREE.MeshBasicMaterial({ color: rainbow[i % rainbow.length], transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      shard.position.set(Math.cos(a) * r * 1.15, Math.sin(a * 2) * r * 0.35, Math.sin(a) * r * 1.15);
      shard.rotation.set(a, a * 0.5, 0);
      g.add(shard);
    }
  } else if (st === 'HAKAI_CUBES') {
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.75, 1), new THREE.MeshBasicMaterial({ color: 0x090012 })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 14, 12), new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })));
    const cnt = opts.orbitCount ?? 10;
    const cGeo = new THREE.BoxGeometry(r * 0.24, r * 0.24, r * 0.24);
    const cMat = new THREE.MeshBasicMaterial({ color: opts.accentColor ?? 0xe879f9, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2;
      const c = new THREE.Mesh(cGeo, cMat);
      c.position.set(Math.cos(a) * r * 1.55, (i % 3 - 1) * r * 0.45, Math.sin(a) * r * 1.55);
      c.rotation.set(i * 0.6, i * 0.4, 0);
      g.add(c);
    }
  } else if (st === 'SOLAR_FLARE') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorCore })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })));
    const spikeGeo = new THREE.ConeGeometry(r * 0.22, r * 0.95, 6);
    const spikeMat = new THREE.MeshBasicMaterial({ color: opts.accentColor ?? opts.colorMain, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const theta = (i / 8) * Math.PI * 2;
      const phi = (i % 2 === 0 ? 0.45 : -0.45);
      const sp = new THREE.Mesh(spikeGeo, spikeMat);
      sp.position.set(Math.cos(theta) * Math.cos(phi) * r * 1.25, Math.sin(phi) * r * 1.25, Math.sin(theta) * Math.cos(phi) * r * 1.25);
      sp.lookAt(sp.position.clone().multiplyScalar(2));
      sp.rotateX(Math.PI / 2);
      g.add(sp);
    }
  } else if (st === 'PLASMA_ATOM') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.64, 14, 12), new THREE.MeshBasicMaterial({ color: opts.colorCore })));
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.35, r * 0.055, 6, 26),
        new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      orb.rotation.set(i * (Math.PI / 3), i * 0.7, 0);
      g.add(orb);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      dot.position.set(Math.cos(i * 2.1) * r * 1.35, 0, Math.sin(i * 2.1) * r * 1.35);
      orb.add(dot);
    }
  } else if (st === 'SPIKE_MINE') {
    g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.8, 0), new THREE.MeshBasicMaterial({ color: opts.colorCore })));
    const spikes = 12;
    const sGeo = new THREE.ConeGeometry(r * 0.16, r * 0.78, 5);
    const sMat = new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < spikes; i++) {
      const y = 1 - (i / (spikes - 1)) * 2;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const th = i * 2.39996;
      const dir = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
      const sp = new THREE.Mesh(sGeo, sMat);
      sp.position.copy(dir).multiplyScalar(r * 1.02);
      sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(sp);
    }
  } else if (st === 'SATURN_RINGS') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.76, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorCore })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })));
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(r * 1.25, r * 2.1, 30),
      new THREE.MeshBasicMaterial({ color: opts.accentColor ?? opts.colorMain, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    disk.rotation.set(Math.PI / 2 - 0.35, 0, 0.25);
    g.add(disk);
  } else {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorCore })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 18, 14), new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.54, blending: THREE.AdditiveBlending, depthWrite: false })));
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.38, r * 0.06, 6, 26),
      new THREE.MeshBasicMaterial({ color: opts.accentColor ?? opts.colorCore, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
  }
  return g;
}

export interface CreatureBuildOpts {
  colorMain: number;
  colorCore: number;
  variant: 'EASTERN_DRAGON' | 'PHOENIX' | 'WOLF_FANG' | 'SERPENT' | 'BEAST_CLAW' | 'GOLDEN_FIST' | 'DEMON_SKULL' | 'METEOR_COMET';
  scale?: number;
}

export function buildAuraAvatar(opts: CreatureBuildOpts): THREE.Group {
  const g = new THREE.Group();
  const s = opts.scale ?? 1.0;
  const matMain = new THREE.MeshBasicMaterial({ color: opts.colorMain, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const matCore = new THREE.MeshBasicMaterial({ color: opts.colorCore, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });

  if (opts.variant === 'EASTERN_DRAGON' || opts.variant === 'SERPENT') {
    const turns = opts.variant === 'SERPENT' ? 7.5 : 5.4;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const a = t * Math.PI * turns;
      const rad = (0.55 + Math.sin(t * Math.PI) * 1.0) * s;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, (-6.8 + t * 9.0) * s));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.34 * s, 8, false), matMain));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.13 * s, 6, false), matCore));
    const head = new THREE.Group();
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.65 * s, 2.0 * s, 8), matMain);
    snout.rotation.x = Math.PI / 2;
    head.add(snout);
    if (opts.variant === 'EASTERN_DRAGON') {
      [-0.4, 0.4].forEach(hx => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s, 1.45 * s, 5), matCore);
        horn.position.set(hx * s, 0.56 * s, -0.5 * s);
        horn.rotation.set(-0.85, 0, hx > 0 ? -0.35 : 0.35);
        head.add(horn);
      });
    }
    head.position.set(0, 0, 2.4 * s);
    g.add(head);
  } else if (opts.variant === 'PHOENIX') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s, 2.6 * s, 7), matCore);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    [-1, 1].forEach(side => {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.6 * s),
        new THREE.Vector3(side * 1.4 * s, 0.4 * s, -0.2 * s),
        new THREE.Vector3(side * 2.8 * s, 0.9 * s, -1.2 * s),
        new THREE.Vector3(side * 2.2 * s, 0.2 * s, -2.0 * s),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 16, 0.22 * s, 6, false), matMain));
    });
  } else if (opts.variant === 'BEAST_CLAW') {
    for (let i = -1; i <= 1; i++) {
      const cCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(i * 0.58 * s, -0.4 * s, -1.4 * s),
        new THREE.Vector3(i * 0.45 * s, 0.6 * s, 0.4 * s),
        new THREE.Vector3(i * 0.15 * s, 0.1 * s, 2.1 * s),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 14, 0.16 * s, 6, false), i === 0 ? matCore : matMain));
    }
  } else if (opts.variant === 'GOLDEN_FIST' || opts.variant === 'METEOR_COMET') {
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.85 * s, 2.4 * s, 10), matCore);
    core.rotation.x = Math.PI / 2;
    g.add(core);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry((0.75 + i * 0.36) * s, 0.08 * s, 6, 20), matMain);
      ring.position.z = -i * 0.75 * s;
      g.add(ring);
    }
  } else {
    // WOLF_FANG / DEMON_SKULL roaring jaws
    const topJaw = new THREE.Mesh(new THREE.ConeGeometry(0.85 * s, 2.4 * s, 6), matMain);
    topJaw.rotation.x = Math.PI / 2 - 0.15;
    topJaw.position.y = 0.28 * s;
    const botJaw = new THREE.Mesh(new THREE.ConeGeometry(0.62 * s, 1.8 * s, 6), matCore);
    botJaw.rotation.x = Math.PI / 2 + 0.32;
    botJaw.position.y = -0.35 * s;
    g.add(topJaw, botJaw);
    [-0.4, 0.4].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eye.position.set(ex * s, 0.45 * s, 0.35 * s);
      g.add(eye);
    });
  }
  return g;
}

export function buildWeaponMesh(
  colorMain: number,
  colorCore: number,
  kind: 'SWORD' | 'SCYTHE' | 'LANCE' | 'TWIN_BLADE' | 'GLAIVE' | 'CLAWS'
): THREE.Group {
  const g = new THREE.Group();
  const cMat = new THREE.MeshBasicMaterial({ color: colorCore, transparent: true, opacity: 0.98 });
  const gMat = new THREE.MeshBasicMaterial({ color: colorMain, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), gMat));

  if (kind === 'SCYTHE') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.8, 8), cMat);
    shaft.position.y = -1.7;
    g.add(shaft);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -3.5, 0),
      new THREE.Vector3(0.95, -3.85, 0),
      new THREE.Vector3(2.15, -3.15, 0),
      new THREE.Vector3(2.6, -1.9, 0),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.14, 6, false), cMat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.32, 6, false), gMat));
  } else if (kind === 'LANCE' || kind === 'GLAIVE') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 8), gMat);
    pole.position.y = -2.1;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(kind === 'GLAIVE' ? 0.32 : 0.18, 1.8, 4), cMat);
    tip.rotation.x = Math.PI;
    tip.position.y = -4.6;
    g.add(pole, tip);
  } else if (kind === 'CLAWS') {
    [-0.18, 0, 0.18].forEach(ox => {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 2.1, 4), cMat);
      blade.rotation.x = Math.PI;
      blade.position.set(ox, -1.05, 0);
      g.add(blade);
    });
  } else {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 4.5, 4), cMat);
    blade.rotation.x = Math.PI;
    blade.position.y = -2.25;
    blade.scale.set(0.45, 1, 1.35);
    const glow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 4.8, 4), gMat);
    glow.rotation.x = Math.PI;
    glow.position.y = -2.35;
    glow.scale.set(0.55, 1, 1.45);
    g.add(blade, glow);
    if (kind === 'TWIN_BLADE') {
      const rev = blade.clone();
      rev.rotation.x = 0;
      rev.position.y = 1.6;
      g.add(rev);
    }
  }
  return g;
}

export function buildSlashRibbon(colorHex: number, scale = 1.0, arc = Math.PI * 0.95): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(2.55 * scale, 0.15 * scale, 6, 28, arc),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  m.userData = { life: 0.28, maxLife: 0.28, scaleSpeed: 7.2, isRing: true };
  return m;
}

export function buildBoltMesh(colorMain: number, colorCore: number, kind: 'LASER' | 'NEEDLE' | 'CRESCENT' | 'RING_DISK' | 'SPEAR' | 'FIST_WAVE'): THREE.Group {
  const g = new THREE.Group();
  const cMat = new THREE.MeshBasicMaterial({ color: colorCore });
  const gMat = new THREE.MeshBasicMaterial({ color: colorMain, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  if (kind === 'RING_DISK') {
    const d = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 6, 24), gMat);
    d.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CircleGeometry(1.05, 22), new THREE.MeshBasicMaterial({ color: colorCore, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    inner.rotation.x = Math.PI / 2;
    g.add(d, inner);
  } else if (kind === 'CRESCENT') {
    const c = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.16, 6, 22, Math.PI), gMat);
    c.rotation.z = -Math.PI / 2;
    g.add(c);
  } else if (kind === 'NEEDLE' || kind === 'SPEAR') {
    const rad = kind === 'SPEAR' ? 0.14 : 0.085;
    const len = kind === 'SPEAR' ? 3.2 : 2.3;
    const geo = new THREE.ConeGeometry(rad, len, 6);
    geo.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(geo, gMat));
  } else if (kind === 'FIST_WAVE') {
    const fist = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.9, 10), cMat);
    fist.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 6, 20), gMat);
    g.add(fist, ring);
  } else {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.8, 8), cMat);
    core.rotation.x = Math.PI / 2;
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 5.0, 10, 1, true), gMat);
    glow.rotation.x = Math.PI / 2;
    g.add(core, glow);
  }
  return g;
}

export function buildPillarDome(pos: THREE.Vector3, colorMain: number, colorCore: number, radius = 3.0, height = 16.0): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.85, radius, height, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: colorMain, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  col.position.y = height * 0.5;
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.55, height * 1.05, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: colorCore, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  inner.position.y = height * 0.5;
  g.add(col, inner);
  return g;
}
