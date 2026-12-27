import * as THREE from 'three';
import { SpecialAttack } from '../types';

/**
 * Procedural 3D VFX builders for every signature Dragon Ball special attack.
 * Each attack uses distinct multi-part geometry (double-helix corkscrews, energy blades/scythes,
 * rainbow prisms, coiled horned dragons, Hakai void spheres, flying shockwave fists, time-skip rings).
 */

export function buildCorkscrewBeam(special: SpecialAttack): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = 48;

    // 1. Razor-sharp thin central piercing laser core
    const coreGeo = new THREE.CylinderGeometry(0.14 * special.scale, 0.16 * special.scale, len, 12);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.98 })
    ));

    // 2. Tight translucent aura sheath
    const sheathGeo = new THREE.CylinderGeometry(0.32 * special.scale, 0.36 * special.scale, len, 14, 1, true);
    sheathGeo.rotateX(-Math.PI / 2);
    sheathGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(
        sheathGeo,
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    ));

    // 3. Signature Makankosappo animated helical corkscrew coil wrapping the core!
    const spiralPts: THREE.Vector3[] = [];
    const turns = 14;
    const segs = 96;
    const coilR = 0.56 * special.scale;
    for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const a = u * Math.PI * 2 * turns;
        const taper = 0.45 + Math.min(1, u * 6) * 0.55;
        spiralPts.push(new THREE.Vector3(Math.cos(a) * coilR * taper, Math.sin(a) * coilR * taper, u * len));
    }
    const curve = new THREE.CatmullRomCurve3(spiralPts);
    const coilGeo = new THREE.TubeGeometry(curve, 110, 0.085 * special.scale, 6, false);
    const coilMesh = new THREE.Mesh(
        coilGeo,
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    coilMesh.userData.isCorkscrew = true;
    const particleWrapper = new THREE.Group();
    particleWrapper.add(coilMesh);
    beamGroup.add(particleWrapper);

    // 4. Electric snap rings sliding along the drill beam
    const ringGroup = new THREE.Group();
    const rGeo = new THREE.TorusGeometry(0.76 * special.scale, 0.045 * special.scale, 6, 18);
    const rMat = new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 10; i++) {
        const r = new THREE.Mesh(rGeo, rMat);
        r.position.z = i * 4.6;
        ringGroup.add(r);
    }
    beamGroup.add(ringGroup);
    return beamGroup;
}

export function buildWideFlashBeam(special: SpecialAttack, widthMult = 1.65): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = 48;
    const s = special.scale * widthMult;

    const coreGeo = new THREE.CylinderGeometry(0.42 * s, 0.48 * s, len, 16);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.98 })));

    const glowGeo = new THREE.CylinderGeometry(0.95 * s, 1.12 * s, len, 20, 1, true);
    glowGeo.rotateX(-Math.PI / 2);
    glowGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })));

    const sparkGroup = new THREE.Group();
    const sGeo = new THREE.BoxGeometry(0.08 * s, 0.08 * s, 2.6);
    const sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 28; i++) {
        const sp = new THREE.Mesh(sGeo, sMat);
        const a = Math.random() * Math.PI * 2;
        const rr = 0.75 * s;
        sp.position.set(Math.cos(a) * rr, Math.sin(a) * rr, Math.random() * len);
        sparkGroup.add(sp);
    }
    beamGroup.add(sparkGroup);

    const ringGroup = new THREE.Group();
    const rGeo = new THREE.TorusGeometry(1.0 * s, 0.075 * s, 6, 20);
    const rMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 11; i++) {
        const r = new THREE.Mesh(rGeo, rMat);
        r.position.z = i * 4.4;
        ringGroup.add(r);
    }
    beamGroup.add(ringGroup);
    return beamGroup;
}

export function buildStandardBeam(special: SpecialAttack): THREE.Group {
    const beamGroup = new THREE.Group();
    const len = 44;

    const beamGeo = new THREE.CylinderGeometry(0.32 * special.scale, 0.36 * special.scale, len, 14);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.96 })));

    const glowGeo = new THREE.CylinderGeometry(0.82 * special.scale, 0.95 * special.scale, len, 18, 1, true);
    glowGeo.rotateX(-Math.PI / 2);
    glowGeo.translate(0, 0, len / 2);
    beamGroup.add(new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })));

    // Palm-mouth spherical muzzle flare
    const flare = new THREE.Mesh(
        new THREE.SphereGeometry(0.95 * special.scale, 14, 12),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beamGroup.add(flare);

    const spiralGroup = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(0.72 * special.scale, 0.065 * special.scale, 6, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 9; i++) {
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.z = i * 5;
        ring.rotation.z = Math.random() * Math.PI;
        spiralGroup.add(ring);
    }
    beamGroup.add(spiralGroup);
    return beamGroup;
}

export function buildDeathBeamBolt(special: SpecialAttack): THREE.Group {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8),
        new THREE.MeshBasicMaterial({ color: special.colorCore })
    );
    core.rotation.x = Math.PI / 2;
    const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.24, 4.8, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glow.rotation.x = Math.PI / 2;
    g.add(core, glow);
    return g;
}

export function buildDragonMesh(special: SpecialAttack): THREE.Group {
    const dragon = new THREE.Group();
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const angle = t * Math.PI * 5.6;
        const r = 0.55 + Math.sin(t * Math.PI) * 1.05;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, -7.2 + t * 9.2));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    dragon.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 40, 0.36, 10, false),
        new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    ));
    dragon.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 34, 0.14, 8, false),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false })
    ));

    // Detailed eastern dragon head (upper snout, open roaring jaw, swept antlers, glowing eyes)
    const head = new THREE.Group();
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.1, 8), new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    snout.rotation.x = Math.PI / 2;
    head.add(snout);

    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 6), new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    jaw.rotation.set(Math.PI / 2 + 0.35, 0, 0);
    jaw.position.set(0, -0.35, -0.15);
    head.add(jaw);

    const hornGeo = new THREE.ConeGeometry(0.13, 1.45, 6);
    const hornMat = new THREE.MeshBasicMaterial({ color: special.colorCore, blending: THREE.AdditiveBlending, depthWrite: false });
    [-0.4, 0.4].forEach(hx => {
        const h = new THREE.Mesh(hornGeo, hornMat);
        h.position.set(hx, 0.56, -0.55);
        h.rotation.set(-0.82, 0, hx > 0 ? -0.38 : 0.38);
        head.add(h);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        eye.position.set(hx * 0.72, 0.22, 0.18);
        head.add(eye);
    });

    // Radiant mane collar
    const mane = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.14, 6, 12),
        new THREE.MeshBasicMaterial({ color: special.colorCore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mane.position.z = -0.7;
    head.add(mane);

    head.position.set(0, 0, 2.5);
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
