import * as THREE from 'three';
import { SpecialAttack } from '../types';

/**
 * Procedural 3D VFX builders for every signature Dragon Ball special attack.
 * Each attack uses distinct multi-part geometry (double-helix corkscrews, energy blades/scythes,
 * rainbow prisms, coiled horned dragons, Hakai void spheres, flying shockwave fists, time-skip rings).
 */

export const STANDARD_BEAM_LEN = 240;

export function buildCorkscrewBeam(special: SpecialAttack): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = STANDARD_BEAM_LEN;
    const startZ = 2.2;
    const mainLen = len - startZ;
    const eff = Math.min(2.0, 0.85 + Math.pow(Math.max(0.2, special.scale), 0.55) * 0.6);
    beamGroup.userData.beamLength = len;

    // 1. Sharp piercing laser core (starting cleanly ahead of outstretched fingers)
    const coreR = 0.24 * eff;
    const coreGeo = new THREE.CylinderGeometry(coreR * 0.9, coreR, mainLen, 14);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(0, 0, startZ + mainLen / 2);
    const coreMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.94 });
    beamGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const nozzleCore = new THREE.CylinderGeometry(coreR, 0.12, startZ + 0.15, 12);
    nozzleCore.rotateX(Math.PI / 2);
    nozzleCore.translate(0, 0, startZ / 2);
    beamGroup.add(new THREE.Mesh(nozzleCore, coreMat));

    // 2. Translucent aura sheath
    const sheathGeo = new THREE.CylinderGeometry(coreR * 2.1, coreR * 2.4, mainLen, 16, 1, true);
    sheathGeo.rotateX(-Math.PI / 2);
    sheathGeo.translate(0, 0, startZ + mainLen / 2);
    beamGroup.add(new THREE.Mesh(
        sheathGeo,
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.30, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    ));

    // 3. Signature Makankosappo animated helical corkscrew coil wrapping the core!
    const spiralPts: THREE.Vector3[] = [];
    const turns = 34;
    const segs = 160;
    const coilR = Math.min(1.45, 0.78 * eff);
    for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const a = u * Math.PI * 2 * turns;
        const taper = 0.35 + Math.min(1, u * 12) * 0.65;
        spiralPts.push(new THREE.Vector3(Math.cos(a) * coilR * taper, Math.sin(a) * coilR * taper, 1.0 + u * (len - 1.0)));
    }
    const curve = new THREE.CatmullRomCurve3(spiralPts);
    const coilGeo = new THREE.TubeGeometry(curve, 180, Math.min(0.18, 0.1 * eff), 6, false);
    const coilMesh = new THREE.Mesh(
        coilGeo,
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.80, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    coilMesh.userData.isCorkscrew = true;
    const particleWrapper = new THREE.Group();
    particleWrapper.add(coilMesh);
    beamGroup.add(particleWrapper);

    // 4. Electric snap rings sliding along the drill beam
    const ringGroup = new THREE.Group();
    const rGeo = new THREE.TorusGeometry(Math.min(1.75, 0.96 * eff), 0.08, 6, 20);
    const rMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.64, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 22; i++) {
        const r = new THREE.Mesh(rGeo, rMat);
        r.position.z = startZ + i * 10.6;
        ringGroup.add(r);
    }
    beamGroup.add(ringGroup);
    return beamGroup;
}

export function buildWideFlashBeam(special: SpecialAttack, widthMult = 1.65): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = STANDARD_BEAM_LEN;
    const startZ = 2.6;
    const mainLen = len - startZ;
    const eff = Math.min(2.35, 0.92 + Math.pow(Math.max(0.2, special.scale * widthMult), 0.58) * 0.65);
    beamGroup.userData.beamLength = len;

    const coreR = 0.44 * eff;
    const coreMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.94 });
    const glowMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const nozzleCore = new THREE.CylinderGeometry(coreR, 0.24, startZ + 0.15, 16);
    nozzleCore.rotateX(Math.PI / 2);
    nozzleCore.translate(0, 0, startZ / 2);
    beamGroup.add(new THREE.Mesh(nozzleCore, coreMat));

    const coreGeo = new THREE.CylinderGeometry(coreR * 0.92, coreR, mainLen, 18);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(0, 0, startZ + mainLen / 2);
    beamGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const glowGeo = new THREE.CylinderGeometry(coreR * 1.95, coreR * 2.15, mainLen, 22, 1, true);
    glowGeo.rotateX(-Math.PI / 2);
    glowGeo.translate(0, 0, startZ + mainLen / 2);
    beamGroup.add(new THREE.Mesh(glowGeo, glowMat));

    const sparkGroup = new THREE.Group();
    const sGeo = new THREE.BoxGeometry(0.11, 0.11, 3.6);
    const sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 42; i++) {
        const sp = new THREE.Mesh(sGeo, sMat);
        const a = Math.random() * Math.PI * 2;
        const rr = 0.95 * eff;
        sp.position.set(Math.cos(a) * rr, Math.sin(a) * rr, startZ + Math.random() * mainLen);
        sparkGroup.add(sp);
    }
    beamGroup.add(sparkGroup);

    const ringGroup = new THREE.Group();
    const rGeo = new THREE.TorusGeometry(Math.min(2.15, 1.02 * eff), 0.12, 6, 22);
    const rMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 22; i++) {
        const r = new THREE.Mesh(rGeo, rMat);
        r.position.z = startZ + i * 10.6;
        ringGroup.add(r);
    }
    beamGroup.add(ringGroup);
    return beamGroup;
}

export function buildStandardBeam(special: SpecialAttack): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = STANDARD_BEAM_LEN;
    const startZ = 2.6;
    const mainLen = len - startZ;
    const eff = Math.min(2.25, 0.92 + Math.pow(Math.max(0.2, special.scale), 0.58) * 0.65);
    beamGroup.userData.beamLength = len;

    const coreR = 0.44 * eff;
    const coreMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.94 });
    const glowMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const nozzleCore = new THREE.CylinderGeometry(coreR, 0.24, startZ + 0.15, 14);
    nozzleCore.rotateX(Math.PI / 2);
    nozzleCore.translate(0, 0, startZ / 2);
    beamGroup.add(new THREE.Mesh(nozzleCore, coreMat));

    const nozzleGlow = new THREE.CylinderGeometry(coreR * 1.95, 0.42, startZ + 0.2, 16, 1, true);
    nozzleGlow.rotateX(Math.PI / 2);
    nozzleGlow.translate(0, 0, startZ / 2);
    beamGroup.add(new THREE.Mesh(nozzleGlow, glowMat));

    const beamGeo = new THREE.CylinderGeometry(coreR * 0.92, coreR, mainLen, 16);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, startZ + mainLen / 2);
    beamGroup.add(new THREE.Mesh(beamGeo, coreMat));

    const glowGeo = new THREE.CylinderGeometry(coreR * 1.95, coreR * 2.15, mainLen, 20, 1, true);
    glowGeo.rotateX(-Math.PI / 2);
    glowGeo.translate(0, 0, startZ + mainLen / 2);
    beamGroup.add(new THREE.Mesh(glowGeo, glowMat));

    // Compact palm-mouth flare (never clips backward into fighter's body!)
    const flareR = Math.min(0.72, 0.34 * eff);
    const flare = new THREE.Mesh(
        new THREE.SphereGeometry(flareR, 14, 12),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    flare.position.z = 0.08;
    beamGroup.add(flare);

    const spiralGroup = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(Math.min(2.0, 0.96 * eff), 0.11, 6, 18);
    const ringMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 20; i++) {
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.z = startZ + i * 11.6;
        ring.rotation.z = Math.random() * Math.PI;
        spiralGroup.add(ring);
    }
    beamGroup.add(spiralGroup);
    return beamGroup;
}

export function buildDeathBeamBolt(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 13.5, 10),
        new THREE.MeshBasicMaterial({ color: special.colorCore })
    );
    core.rotation.x = Math.PI / 2;
    const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.175, 0.19, 14.0, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glow.rotation.x = Math.PI / 2;
    g.add(core, glow);
    return g;
}

export function buildDragonMesh(special: SpecialAttack): THREE.Group {
    const dragon = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
        color: special.colorMain,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const bodyMat = new THREE.MeshBasicMaterial({
        color: special.colorMain,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
        color: special.colorCore,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const whiteMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
    });

    // Majestic undulating serpentine dragon body trailing straight back behind the punch!
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const wave = t * Math.PI * 3.4;
        const r = (1 - t * 0.25) * 0.78 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
        pts.push(new THREE.Vector3(Math.cos(wave) * r, Math.sin(wave) * r * 0.65, -9.8 + t * 12.2));
    }
    const curve = new THREE.CatmullRomCurve3(pts);

    // 3-layer glowing golden body silhouette (blazing outer aura -> vivid gold -> white-hot spine core)
    dragon.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.72, 10, false), outerMat));
    dragon.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.44, 10, false), bodyMat));
    dragon.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 38, 0.19, 8, false), coreMat));

    // Sculpted jagged golden dorsal ridge spines marching all along the dragon's back!
    const finGeo = new THREE.ConeGeometry(0.18, 0.85, 4);
    for (let i = 2; i <= 26; i += 2) {
        const t = i / 30;
        const p = curve.getPoint(t);
        const fin = new THREE.Mesh(finGeo, coreMat);
        fin.position.set(p.x, p.y + 0.52, p.z);
        fin.rotation.x = -0.58;
        fin.scale.set(0.55, 0.75 + t * 0.45, 1.0);
        dragon.add(fin);
    }

    // Spectacular roaring Eastern Shenron Dragon Head!
    const head = new THREE.Group();

    // Broad armored upper snout + bridge ridge
    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 2.35), bodyMat);
    upperJaw.position.set(0, 0.34, 0.45);
    head.add(upperJaw);
    const snoutTip = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.25, 6), coreMat);
    snoutTip.rotation.x = Math.PI / 2;
    snoutTip.scale.set(1.0, 1.0, 0.55);
    snoutTip.position.set(0, 0.30, 1.85);
    head.add(snoutTip);

    // Wide-open roaring lower jaw!
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 1.95), bodyMat);
    lowerJaw.position.set(0, -0.46, 0.25);
    lowerJaw.rotation.x = 0.42;
    head.add(lowerJaw);

    // Blazing white-hot energy core bursting inside the roaring jaws!
    const mouthCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), coreMat);
    mouthCore.position.set(0, -0.05, 0.65);
    head.add(mouthCore);

    // Gleaming sharp fangs (4 upper, 2 lower)!
    const fangGeo = new THREE.ConeGeometry(0.09, 0.38, 4);
    [-0.42, -0.18, 0.18, 0.42].forEach((fx) => {
        const f = new THREE.Mesh(fangGeo, whiteMat);
        f.position.set(fx, -0.06, fx === -0.42 || fx === 0.42 ? 1.12 : 1.38);
        f.rotation.x = Math.PI;
        head.add(f);
    });
    [-0.32, 0.32].forEach((fx) => {
        const lf = new THREE.Mesh(fangGeo, whiteMat);
        lf.position.set(fx, -0.32, 0.92);
        lf.rotation.x = 0.3;
        head.add(lf);
    });

    // Swept branching golden antlers + fierce glowing white/red slit eyes + long flowing whiskers!
    const hornGeo = new THREE.ConeGeometry(0.15, 2.25, 6);
    [-1, 1].forEach((side) => {
        // Primary swept antler
        const antler = new THREE.Mesh(hornGeo, coreMat);
        antler.position.set(side * 0.54, 1.05, -0.68);
        antler.rotation.set(-0.92, 0, side * -0.42);
        head.add(antler);
        // Secondary antler fork prong
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.95, 5), coreMat);
        prong.position.set(side * 0.88, 1.24, -1.05);
        prong.rotation.set(-0.45, 0, side * -0.82);
        head.add(prong);
        // Fierce blazing eye
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), whiteMat);
        eye.position.set(side * 0.48, 0.56, 0.52);
        eye.scale.set(0.85, 0.72, 1.25);
        head.add(eye);
        // Long undulating golden Eastern dragon whisker curving backward!
        const wCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.52, 0.24, 1.52),
            new THREE.Vector3(side * 1.15, 0.08, 0.65),
            new THREE.Vector3(side * 1.55, 0.36, -0.75),
            new THREE.Vector3(side * 1.32, 0.12, -2.05),
        ]);
        head.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 14, 0.06, 5, false), coreMat));
    });

    // Flared blazing starburst mane collar framing the roaring dragon head!
    const maneHalo = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.22, 8, 14), outerMat);
    maneHalo.position.z = -0.65;
    head.add(maneHalo);
    const spikeGeo = new THREE.ConeGeometry(0.24, 1.35, 4);
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const mSpike = new THREE.Mesh(spikeGeo, i % 2 === 0 ? coreMat : bodyMat);
        mSpike.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18, -0.75);
        mSpike.rotation.set(-0.35, 0, a - Math.PI / 2);
        head.add(mSpike);
    }

    // Twin surging golden dragon fore-claws flanking chest!
    [-1, 1].forEach((side) => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 5), bodyMat);
        claw.position.set(side * 1.15, -0.58, 0.15);
        claw.rotation.set(Math.PI / 2 - 0.18, side * -0.25, 0);
        dragon.add(claw);
    });

    head.position.set(0, 0.05, 2.75);
    dragon.add(head);
    return dragon;
}

export function buildEnergySwordMesh(special: SpecialAttack, isScythe: boolean): THREE.Group {
    const g = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.98 });
    const glowMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    // Glowing hand hilt guard
    const hilt = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glowMat);
    g.add(hilt);

    if (isScythe) {
        // Goku Black Rosé Scythe: tall shaft + sweeping crescent blade!
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 8), coreMat);
        shaft.position.y = -1.6;
        g.add(shaft);
        const shaftGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.7, 8), glowMat);
        shaftGlow.position.y = -1.6;
        g.add(shaftGlow);

        const bladePts = [
            new THREE.Vector3(0, -3.3, 0),
            new THREE.Vector3(0.8, -3.6, 0),
            new THREE.Vector3(1.9, -3.1, 0),
            new THREE.Vector3(2.4, -2.0, 0),
        ];
        const bladeCurve = new THREE.CatmullRomCurve3(bladePts);
        const blade = new THREE.Mesh(new THREE.TubeGeometry(bladeCurve, 18, 0.14, 6, false), coreMat);
        const bladeAura = new THREE.Mesh(new THREE.TubeGeometry(bladeCurve, 18, 0.30, 6, false), glowMat);
        g.add(blade, bladeAura);
    } else {
        // Vegito Spirit Sword / Trunks Sword of Hope: towering tapered golden/cyan energy blade!
        const bladeCore = new THREE.Mesh(new THREE.ConeGeometry(0.16, 4.4, 4), coreMat);
        bladeCore.rotation.x = Math.PI; // point straight downward/outward along arm axis
        bladeCore.position.y = -2.2;
        bladeCore.scale.set(0.45, 1, 1.3);
        const bladeGlow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 4.7, 4), glowMat);
        bladeGlow.rotation.x = Math.PI;
        bladeGlow.position.y = -2.3;
        bladeGlow.scale.set(0.55, 1, 1.4);
        g.add(bladeCore, bladeGlow);
    }
    return g;
}

export function buildSlashArcMesh(colorHex: number, scale = 1.0): THREE.Mesh {
    const geo = new THREE.TorusGeometry(2.6 * scale, 0.16 * scale, 6, 28, Math.PI * 0.92);
    const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.userData = { life: 0.24, maxLife: 0.24, scaleSpeed: 7.5, isRing: true };
    return m;
}

export function buildStardustBreakerGroup(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    g.add(core);
    const colors = [0x38bdf8, 0xf0abfc, 0xfde047, 0x4ade80, 0xfb7185, 0xc084fc];
    colors.forEach((c, i) => {
        const shard = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.22, 0),
            new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const a = (i / colors.length) * Math.PI * 2;
        shard.position.set(Math.cos(a) * 0.72, Math.sin(a * 2) * 0.25, Math.sin(a) * 0.72);
        g.add(shard);
    });
    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.055, 6, 24),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
    return g;
}

export function buildDeathBallGroup(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    // Dark void core encased in crackling plasma shell!
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.54, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0x160022 })
    );
    const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.70, 20, 16),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const rim1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.06, 6, 28),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const rim2 = rim1.clone();
    rim2.rotation.y = Math.PI / 2;
    rim2.rotation.x = Math.PI / 4;
    g.add(core, shell, rim1, rim2);
    return g;
}

export function buildHakaiOrbGroup(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const voidCore = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.52, 1),
        new THREE.MeshBasicMaterial({ color: 0x090014 })
    );
    const violetAura = new THREE.Mesh(
        new THREE.SphereGeometry(0.78, 16, 14),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    g.add(voidCore, violetAura);
    // Floating disintegration cubes orbiting the Hakai core
    const cGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const cMat = new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const cube = new THREE.Mesh(cGeo, cMat);
        cube.position.set(Math.cos(a) * 1.05, (i % 2 === 0 ? 1 : -1) * 0.25, Math.sin(a) * 1.05);
        g.add(cube);
    }
    return g;
}

export function buildSpiritBombGroup(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 22, 18),
        new THREE.MeshBasicMaterial({ color: special.colorCore })
    );
    const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.84, 22, 18),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.06, 0.055, 8, 32),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.rotation.x = Math.PI / 2;
    g.add(core, shell, halo);
    return g;
}

export function buildShockwaveFistMesh(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const fist = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 1.8, 12),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    fist.rotation.x = Math.PI / 2;
    const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.075, 6, 20),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.055, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring2.position.z = -0.6;
    g.add(fist, ring1, ring2);
    return g;
}

export function buildDivineNeedleMesh(colorHex: number): THREE.Mesh {
    const geo = new THREE.ConeGeometry(0.085, 2.2, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    return new THREE.Mesh(geo, mat);
}

export function buildTimeSkipRingGroup(pos: THREE.Vector3, colorHex: number): THREE.Group {
    const g = new THREE.Group();
    g.position.copy(pos);
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(1.2 + i * 0.9, 0.07, 6, 36),
            new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffffff : colorHex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        ring.rotation.set(i * 0.7, i * 0.5, 0);
        g.add(ring);
    }
    g.userData = { life: 0.55, maxLife: 0.55, scaleSpeed: 12.0, isRing: true };
    return g;
}
