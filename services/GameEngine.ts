import * as THREE from 'three';
import { CharacterController, CharacterStyle } from './CharacterController';
import { getRosterColorHex } from './RosterData';
import { CharacterState, ATTACK_DATA, BeamClashState, FrameData, Projectile, MapType, SpecialAttack } from '../types';
import { SoundManager } from './SoundManager';
import { buildArenaEnvironment, createContactShadowMesh, BuiltEnvironment, DestructibleObstacle, ObstacleMaterialKind } from './EnvironmentBuilder';
import {
    buildCorkscrewBeam,
    buildWideFlashBeam,
    buildStandardBeam,
    buildDeathBeamBolt,
    buildDragonMesh,
    buildEnergySwordMesh,
    buildSlashArcMesh,
    buildStardustBreakerGroup,
    buildDeathBallGroup,
    buildHakaiOrbGroup,
    buildSpiritBombGroup,
    buildShockwaveFistMesh,
    buildDivineNeedleMesh,
    buildTimeSkipRingGroup,
} from './SpecialFXFactory';
import { SpecialAnimStyle } from '../types';
import { getUniqueAttack } from './attacks/AttackRegistry';
import { ExecContext } from './attacks/AttackAnimTypes';
import { buildCustomBeam } from './attacks/AttackVFXKit';

interface Mountain {
    position: THREE.Vector3;
    radius: number;
}

export class GameEngine {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public player: CharacterController | null = null;
  public enemy: CharacterController | null = null;
  
  // Menu Preview Characters
  public previewP1: CharacterController | null = null;
  public previewP2: CharacterController | null = null;
  public previewBases: THREE.Group = new THREE.Group();
  public showcaseChar: CharacterController | null = null;
  public isShowcase: boolean = false;
  public showcaseYaw: number = 0.25;
  private showcaseComboStep: number = 0;
  private showcaseComboTimer: number = 0;
  private showcaseZoomOut: number = 0;
  private showcaseHoldAction: 'IDLE' | 'KI_CHARGE' | 'GUARD' | 'NONE' = 'IDLE';
  private showcaseActiveLabel: string = 'Idle';
  
  public soundManager: SoundManager;
  
  // Game State
  public particles: THREE.Group;
  public projectiles: Projectile[] = [];
  public projectileGroup: THREE.Group;
  public beamClash: BeamClashState | null = null;
  private beamClashOrb: THREE.Group | null = null;
  private beamClashFinishApplied: boolean = false;
  public isTutorial: boolean = false;
  public tutorialStep: number = 0;
  private tutorialMoved: number = 0;
  private tutorialFlewVert: boolean = false;
  private tutorialDashTime: number = 0;
  private tutorialChargeTime: number = 0;
  private tutorialMeleeDone: boolean = false;
  private tutorialHeavyDone: boolean = false;
  private tutorialKiHits: number = 0;
  private tutorialGuarded: boolean = false;
  private tutorialVanished: boolean = false;
  private tutorialTransformed: boolean = false;
  private tutorialSpecialUsed: boolean = false;
  private tutorialClashDone: boolean = false;
  private tutorialEnemyTimer: number = 1.4;
  private tutorialLastSpecialKey: number = 0;
  public cameraShake: number = 0;
  public gameOver: boolean = false;
  public paused: boolean = false;
  public introTimer: number = 0;
  public introDuration: number = 2.15;
  private introStage: number = 0;
  public currentMap: MapType = 'PLAINS';
  
  // Menu State
  public isMenu: boolean = true;
  public showSpecialMenu: boolean = false;
  public calloutText: string = '';
  public calloutColor: string = '#facc15';
  public calloutTimer: number = 0;
  public vanishChainStage: number = 0;
  public vanishChainPrompt: string = '';
  public difficulty: 'EASY' | 'NORMAL' | 'HARD' = 'NORMAL';
  public cameraShakeEnabled: boolean = true;
  public previewP1Yaw: number = -0.25;
  public previewP2Yaw: number = 0.25;
  public previewFocusPhase: 'P1' | 'P2' | 'BOTH' = 'P1';
  
  private keys: Record<string, boolean> = {};
  private clock: THREE.Clock;
  private ground: THREE.Mesh | null = null;
  private mountains: Mountain[] = [];
  private obstacles: DestructibleObstacle[] = [];
  private debrisGroup: THREE.Group = new THREE.Group();
  private debrisList: { mesh: THREE.Mesh; vel: THREE.Vector3; rotVel: THREE.Vector3; life: number; maxLife: number; baseScale: number }[] = [];
  private crackList: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
  private sharedChunkGeo: THREE.DodecahedronGeometry = new THREE.DodecahedronGeometry(0.45, 0);
  private sharedDustRingGeo: THREE.RingGeometry = new THREE.RingGeometry(0.75, 1.55, 22);
  private sharedCrackGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(6.4, 6.4);
  private sharedCrackTex: THREE.CanvasTexture | null = null;
  private prevPlayerVy: number = 0;
  private prevEnemyVy: number = 0;
  private prevPlayerGrounded: boolean = true;
  private prevEnemyGrounded: boolean = true;
  private playerWallCooldown: number = 0;
  private enemyWallCooldown: number = 0;
  private envGroup: THREE.Group;
  private animatedEnvObjects: BuiltEnvironment['animatedObjects'] = [];
  private oceanShader: THREE.ShaderMaterial | null = null;
  private skyShader: THREE.ShaderMaterial | null = null;
  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  public currentExposure: number = 1.08;
  private playerShadow: THREE.Mesh | null = null;
  private enemyShadow: THREE.Mesh | null = null;
  private victoryTimer: number = 0;
  private gameEnded: boolean = false;
  
  private menuCamAngle: number = 0;
  private slowMoFactor: number = 1.0;
  private slowMoTimer: number = 0;
  private soundTimer: number = 0;
  private envTime: number = 0;
  private hitstopTimer: number = 0;
  private cameraFovTarget: number = 60;
  private smoothCamDist: number = 7.4;
  private smoothSideBias: number = 1.15;
  private smoothHeightOffset: number = 2.35;
  private smoothCamYaw: number = 0;
  private smoothCamY: number = 2.35;
  private smoothLookAt: THREE.Vector3 = new THREE.Vector3();
  private cameraInitialized: boolean = false;
  private smoothDirBack: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
  private playerHitGraceTimer: number = 0;
  private lastShakeOffset: THREE.Vector3 = new THREE.Vector3();
  private vanishCooldown: number = 0;
  private aiVanishCooldown: number = 0;
  private aiMode: 'PRESSURE' | 'CIRCLE' | 'POKE' | 'RECOVER' = 'CIRCLE';
  private aiModeTimer: number = 1.2;
  private aiStrafeDir: number = 1;
  private aiComboCap: number = 4;
  private beamHitCooldown: number = 0;
  private activeSpecialTimeout: number[] = [];
  private activeSpecialIntervals: number[] = [];
  private activeDragonFX: { group: THREE.Group; owner: CharacterController; target: CharacterController | null; life: number; maxLife: number; colorMain: number }[] = [];
  private chargingSpheres: { group: THREE.Group; owner: CharacterController; special: SpecialAttack; elapsed: number; duration: number }[] = [];
  private customFX: { obj: THREE.Object3D; age: number; life: number; updateFn: (obj: THREE.Object3D, dt: number, age: number, life: number) => void }[] = [];
  private xKeyWasDown: boolean = false;
  private gKeyWasDown: boolean = false;
  private rKeyWasDown: boolean = false;
  private digitCooldown: number = 0;
  private jBufferTimer: number = 0;
  private kBufferTimer: number = 0;
  private pursuitCooldown: number = 0;
  private vanishChainCooldown: number = 0;
  private vanishChainResetTimer: number = 0;
  private pendingVanishHitBoost: number = 0;
  private lastVanishOrigin: THREE.Vector3 | null = null;
  private pendingVanishSeq: {
    stage: 1 | 2;
    phase: 'DEPART' | 'WAITING' | 'STRIKING';
    timer: number;
    minWait: number;
    maxWait: number;
    approachDir: THREE.Vector3;
    departOrigin: THREE.Vector3;
    camSideSign: number;
  } | null = null;
  private aiPursuitCooldown: number = 0;
  private aiGuardHoldTimer: number = 0;
  private aiGuardCooldown: number = 0;
  private playerGuardEscapeCooldown: number = 0;
  private playerGuardEscapeAttempts: number = 0;
  private aiGuardEscapeCooldown: number = 0;
  private aiGuardEscapeAttempts: number = 0;
  private afterimages: { group: THREE.Group; mat: THREE.MeshBasicMaterial; life: number; maxLife: number; startOpacity: number; easeOut?: boolean }[] = [];
  private afterimageGroup: THREE.Group;
  private specialFxGroup: THREE.Group;
  private sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private sharedSphereGeo = new THREE.SphereGeometry(0.24, 8, 6);
  private sharedRingGeo = new THREE.RingGeometry(0.25, 0.52, 18);
  private sharedTorusGeo = new THREE.TorusGeometry(0.95, 0.08, 6, 20);
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();

  // Event Listener References for Cleanup
  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;

  constructor() {
    this.soundManager = new SoundManager();
    this.scene = new THREE.Scene();
    
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2600); 
    this.clock = new THREE.Clock();

    // 3-Point Anime Arena Lighting (Warm Key + Cool Sky/Ground Fill + Rim Backlight)
    this.hemiLight = new THREE.HemisphereLight(0xdcebff, 0x5c6a55, 1.35);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    this.dirLight.position.set(16, 36, 22);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 140;
    this.dirLight.shadow.camera.left = -38;
    this.dirLight.shadow.camera.right = 38;
    this.dirLight.shadow.camera.top = 38;
    this.dirLight.shadow.camera.bottom = -38;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight(0xa8d4ff, 0.95);
    this.rimLight.position.set(-18, 16, -20);
    this.scene.add(this.rimLight);

    this.envGroup = new THREE.Group();
    this.scene.add(this.envGroup);
    this.scene.add(this.debrisGroup);
    this.sharedCrackGeo.rotateX(-Math.PI / 2);
    this.sharedDustRingGeo.rotateX(-Math.PI / 2);

    // Objects
    this.particles = new THREE.Group();
    this.scene.add(this.particles);
    this.projectileGroup = new THREE.Group();
    this.scene.add(this.projectileGroup);
    this.afterimageGroup = new THREE.Group();
    this.scene.add(this.afterimageGroup);
    this.specialFxGroup = new THREE.Group();
    this.scene.add(this.specialFxGroup);
    
    // Preview Bases
    this.scene.add(this.previewBases);

    // Bind Inputs (prevent browser switching tabs on Ctrl+1..4!)
    this.handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.code === 'ControlLeft' || e.code === 'ControlRight') && ['Digit1','Digit2','Digit3','Digit4'].includes(e.code)) {
            e.preventDefault();
        }
        this.keys[e.code] = true;
    };
    this.handleKeyUp = (e: KeyboardEvent) => { this.keys[e.code] = false; };
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    // Start in Menu Mode
    this.setMenuMode();
  }

  public dispose() {
      this.activeSpecialTimeout.forEach(id => clearTimeout(id));
      this.activeSpecialTimeout = [];
      this.activeSpecialIntervals.forEach(id => clearInterval(id));
      this.activeSpecialIntervals = [];
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
  }

  // --- ENVIRONMENT & MAPS ---

  public buildMap(type: MapType) {
      this.currentMap = type;
      this.mountains = [];
      this.obstacles = [];
      this.clearDebrisAndCracks();
      this.ground = null;
      this.animatedEnvObjects = [];

      const built = buildArenaEnvironment(
          this.envGroup,
          this.scene,
          type,
          (x, z) => this.calculateTerrainHeight(x, z)
      );
      this.ground = built.ground;
      this.mountains = built.mountains;
      this.obstacles = built.obstacles;
      this.animatedEnvObjects = built.animatedObjects;
      this.oceanShader = built.oceanShader || null;
      this.skyShader = built.skyShader || null;

      // Apply calibrated per-arena 3-point lighting & exposure
      const lp = built.lighting;
      this.hemiLight.color.setHex(lp.hemiSky);
      this.hemiLight.groundColor.setHex(lp.hemiGround);
      this.hemiLight.intensity = lp.hemiIntensity;

      this.dirLight.color.setHex(lp.keyColor);
      this.dirLight.intensity = lp.keyIntensity;
      this.dirLight.position.set(lp.keyPos[0], lp.keyPos[1], lp.keyPos[2]);

      this.rimLight.color.setHex(lp.rimColor);
      this.rimLight.intensity = lp.rimIntensity;
      this.rimLight.position.set(lp.rimPos[0], lp.rimPos[1], lp.rimPos[2]);

      this.currentExposure = lp.exposure;
      this.scene.environmentIntensity = lp.envIntensity;

      // Subtle drifting green-mist ash motes for eerie Future West City RUINS arena
      if (type === 'RUINS') {
          const fGeo = new THREE.SphereGeometry(0.65, 6, 6);
          for (let i = 0; i < 24; i++) {
              const fMat = new THREE.MeshBasicMaterial({ color: 0x8ad8b2, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
              const ash = new THREE.Mesh(fGeo, fMat);
              ash.position.set((Math.random() - 0.5) * 140, Math.random() * 8, (Math.random() - 0.5) * 140);
              ash.userData = { speed: 0.04 + Math.random() * 0.05, baseY: 0, life: 999 };
              this.particles.add(ash);
          }
      }
  }

  public calculateTerrainHeight(x: number, z: number): number {
      if (!this.currentMap) return 0;
      if (['TIME_CHAMBER', 'CELL_ARENA', 'NULL_REALM', 'BEERUS_PLANET', 'RUINS', 'TOURNAMENT'].includes(this.currentMap)) return 0;

      if (this.currentMap === 'VALLEY' || this.currentMap === 'NAMEK') {
          let h = Math.sin(x * 0.03) * Math.cos(z * 0.03) * 3;
          if (x > 30 && x < 50) {
              const dist = Math.abs(x - 40);
              h -= (15 - dist) * 0.5;
          }
          return h;
      }

      if (this.currentMap === 'CANYON') {
          let h = (Math.sin(x * 0.05) + Math.cos(z * 0.05)) * 1.5;
          if (Math.abs(x) > 80 || Math.abs(z) > 80) h += 28;
          return h;
      }

      if (this.currentMap === 'WASTELAND') {
          // Deterministic craggy ground so physics & contact shadows stay locked to mesh!
          return Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.8 + Math.sin(x * 0.19 + z * 0.13) * 0.7;
      }
      
      if (this.currentMap === 'KORIN' || this.currentMap === 'SUPREME_KAI') {
          return Math.sin(x * 0.02) * Math.cos(z * 0.02) * 2;
      }

      if (this.currentMap === 'KAME_HOUSE') {
          // Smooth golden tropical island mound tapering gracefully down below ocean level!
          const r = Math.hypot(x, z + 6);
          if (r < 24) return 0.25 - (r / 24) * 0.15;
          if (r < 42) return 0.1 - ((r - 24) / 18) * 2.1;
          return -2.4;
      }

      return Math.sin(x * 0.03) * Math.cos(z * 0.03) * 2;
  }

  private getColorForStyle(style: CharacterStyle): number {
      return getRosterColorHex(style);
  }

  public setMenuMode() {
      this.isMenu = true;
      this.clearCharacters();
      this.buildMap('PLAINS'); 
      
      this.player = new CharacterController(0xff4500, new THREE.Vector3(0, 5, 0), 'GOKU');
      this.scene.add(this.player.mesh);
      this.player.setState(CharacterState.KI_CHARGE);
  }

  public previewCharacter(style: CharacterStyle, isPlayer1: boolean) {
      const baseGeo = new THREE.CylinderGeometry(1.5, 1.75, 0.6, 20);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.68, metalness: 0.15 });

      const p1X = 1.25;
      const p2X = -1.25;
      const pedTopY = 11.3;
      const pedZ = 8;

      if (isPlayer1) {
          if (this.previewP1) this.scene.remove(this.previewP1.mesh);
          this.previewP1 = new CharacterController(this.getColorForStyle(style), new THREE.Vector3(p1X, pedTopY, pedZ), style);
          this.scene.add(this.previewP1.mesh);
          this.previewP1.setState(CharacterState.IDLE);
          this.previewP1Yaw = -0.25;
          this.previewP1.mesh.rotation.y = this.previewP1Yaw;
      } else {
          if (this.previewP2) this.scene.remove(this.previewP2.mesh);
          this.previewP2 = new CharacterController(this.getColorForStyle(style), new THREE.Vector3(p2X, pedTopY, pedZ), style);
          this.scene.add(this.previewP2.mesh);
          this.previewP2.setState(CharacterState.IDLE);
          this.previewP2Yaw = 0.25;
          this.previewP2.mesh.rotation.y = this.previewP2Yaw;
      }

      this.previewBases.clear();
      if (this.previewP1) {
          const b1 = new THREE.Mesh(baseGeo, baseMat);
          b1.position.set(p1X, pedTopY - 0.3, pedZ);
          b1.receiveShadow = true;
          this.previewBases.add(b1);
      }
      if (this.previewP2) {
          const b2 = new THREE.Mesh(baseGeo, baseMat);
          b2.position.set(p2X, pedTopY - 0.3, pedZ);
          b2.receiveShadow = true;
          this.previewBases.add(b2);
      }
      this.soundManager.playDash(); 
  }

  public rotatePreview(isPlayer1: boolean, deltaRadians: number) {
      if (isPlayer1) {
          this.previewP1Yaw += deltaRadians;
      } else {
          this.previewP2Yaw += deltaRadians;
      }
  }

  public setPreviewYaw(isPlayer1: boolean, yawRadians: number) {
      if (isPlayer1) {
          this.previewP1Yaw = yawRadians;
      } else {
          this.previewP2Yaw = yawRadians;
      }
  }

  public setPreviewFocusPhase(phase: 'P1' | 'P2' | 'BOTH') {
      this.previewFocusPhase = phase;
  }

  // --- VIEW CHARACTERS 3D ANIMATION SHOWCASE ---
  public enterShowcase(style: CharacterStyle) {
      this.isMenu = true;
      this.isShowcase = true;
      this.paused = false;
      this.clearSpecialState();
      if (this.showcaseChar) {
          this.scene.remove(this.showcaseChar.mesh);
          this.showcaseChar = null;
      }
      this.clearCharacters();
      this.showcaseHoldAction = 'IDLE';
      this.showcaseComboStep = 0;
      this.showcaseComboTimer = 0;
      this.showcaseZoomOut = 0;
      this.setShowcaseCharacter(style);
  }

  public exitShowcase() {
      this.clearSpecialState();
      if (this.showcaseChar) {
          this.scene.remove(this.showcaseChar.mesh);
          this.showcaseChar = null;
      }
      this.previewBases.clear();
      this.isShowcase = false;
      this.showcaseComboStep = 0;
      this.showcaseComboTimer = 0;
      this.showcaseHoldAction = 'IDLE';
      this.setMenuMode();
  }

  public setShowcaseCharacter(style: CharacterStyle) {
      this.clearSpecialState();
      if (this.showcaseChar) {
          this.scene.remove(this.showcaseChar.mesh);
          this.showcaseChar = null;
      }
      this.previewBases.clear();
      const baseGeo = new THREE.CylinderGeometry(1.65, 1.9, 0.55, 24);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.65, metalness: 0.18 });
      const ped = new THREE.Mesh(baseGeo, baseMat);
      ped.position.set(0, 11.02, 8);
      ped.receiveShadow = true;
      this.previewBases.add(ped);

      const c = new CharacterController(this.getColorForStyle(style), new THREE.Vector3(0, 11.3, 8), style);
      c.ki = c.maxKi;
      c.surge = c.maxSurge;
      this.showcaseChar = c;
      this.scene.add(c.mesh);
      this.showcaseYaw = 0.28;
      c.mesh.rotation.set(0, this.showcaseYaw, 0);
      c.setState(CharacterState.IDLE);
      this.showcaseHoldAction = 'IDLE';
      this.showcaseComboStep = 0;
      this.showcaseZoomOut = 0;
      this.showcaseActiveLabel = 'Idle';
      this.soundManager.playDash();
  }

  public rotateShowcase(deltaRadians: number) {
      this.showcaseYaw += deltaRadians;
  }

  public setShowcaseYaw(yawRadians: number) {
      this.showcaseYaw = yawRadians;
  }

  public setShowcaseForm(formIndex: number) {
      const c = this.showcaseChar;
      if (!c) return;
      const clamped = Math.max(0, Math.min(c.forms.length - 1, formIndex));
      this.clearSpecialState();
      this.showcaseComboStep = 0;
      this.showcaseHoldAction = 'NONE';
      c.position.set(0, 11.3, 8);
      c.velocity.set(0, 0, 0);
      c.currentFormIndex = clamped;
      c.isTransformed = clamped > 0;
      c.setState(CharacterState.TRANSFORM);
      (c as any).applyForm(clamped);
      c.ki = c.maxKi;
      c.surge = c.maxSurge;
      this.showcaseZoomOut = 0.45;
      this.showcaseActiveLabel = `Transform: ${c.getCurrentForm().name}`;
      this.soundManager.playCharge();
      this.createSonicBoomRing(
          new THREE.Vector3(0, 12.4, 8),
          new THREE.Vector3(0, 1, 0),
          c.getCurrentForm().auraColor,
          1.9
      );
  }

  public playShowcaseAction(action: 'IDLE' | 'MELEE' | 'HEAVY' | 'KI_CHARGE' | 'GUARD' | 'VANISH' | 'TRANSFORM') {
      const c = this.showcaseChar;
      if (!c) return;
      this.clearSpecialState();
      c.position.set(0, 11.3, 8);
      c.velocity.set(0, 0, 0);
      c.ki = c.maxKi;
      this.showcaseComboStep = 0;
      this.showcaseComboTimer = 0;

      if (action === 'IDLE') {
          this.showcaseHoldAction = 'IDLE';
          this.showcaseZoomOut = 0;
          c.setState(CharacterState.IDLE);
          this.showcaseActiveLabel = 'Idle';
      } else if (action === 'KI_CHARGE') {
          this.showcaseHoldAction = 'KI_CHARGE';
          this.showcaseZoomOut = 0.35;
          c.setState(CharacterState.KI_CHARGE);
          this.showcaseActiveLabel = 'Ki Charge';
          this.soundManager.playCharge();
      } else if (action === 'GUARD') {
          this.showcaseHoldAction = 'GUARD';
          this.showcaseZoomOut = 0;
          c.setState(CharacterState.GUARD);
          this.showcaseActiveLabel = 'Guard';
          this.soundManager.playGuard();
      } else if (action === 'HEAVY') {
          this.showcaseHoldAction = 'NONE';
          this.showcaseZoomOut = 0.25;
          c.setState(CharacterState.ATTACK_HEAVY);
          this.showcaseActiveLabel = 'Heavy Blow';
          this.soundManager.playHeavyAttack();
      } else if (action === 'VANISH') {
          this.showcaseHoldAction = 'NONE';
          this.showcaseZoomOut = 0.25;
          this.spawnSubtleVanishGhost(c, c.position.clone());
          c.vanishHideTimer = 0.08;
          this.soundManager.playVanish();
          this.showcaseActiveLabel = 'Vanishing Step';
      } else if (action === 'MELEE') {
          this.showcaseHoldAction = 'NONE';
          this.showcaseZoomOut = 0.28;
          this.showcaseComboStep = 1;
          this.showcaseComboTimer = 0.28;
          c.setState(CharacterState.ATTACK_LIGHT_1);
          this.showcaseActiveLabel = 'Melee Combo';
          this.soundManager.playLightAttack();
      } else if (action === 'TRANSFORM') {
          const nextIdx = c.currentFormIndex < c.forms.length - 1 ? c.currentFormIndex + 1 : 0;
          this.setShowcaseForm(nextIdx);
      }
  }

  public playShowcaseSpecial(slotIndex: number) {
      const c = this.showcaseChar;
      if (!c) return;
      const form = c.getCurrentForm();
      const spec = form.specials[slotIndex] || form.special;
      if (!spec) return;
      this.clearSpecialState();
      c.position.set(0, 11.3, 8);
      c.velocity.set(0, 0, 0);
      c.mesh.rotation.set(0, this.showcaseYaw, 0);
      c.ki = c.maxKi;
      this.showcaseComboStep = 0;
      this.showcaseHoldAction = 'NONE';
      this.showcaseZoomOut = 1.0;
      this.showcaseActiveLabel = spec.name;
      this.performSpecialBySpec(c, null, spec, 0);
  }

  public getShowcaseInfo() {
      const c = this.showcaseChar;
      if (!c) return null;
      const form = c.getCurrentForm();
      return {
          style: c.style,
          formIndex: c.currentFormIndex,
          formName: form.name,
          forms: c.forms.map((f, idx) => ({ idx, name: f.name, auraColor: f.auraColor })),
          specials: (form.specials || [form.special]).slice(0, 4).map((s, idx) => ({
              idx,
              name: s.name,
              kind: s.kind,
              colorMain: s.colorMain,
          })),
          activeLabel: this.showcaseActiveLabel,
      };
  }

  private clearSpecialState() {
      this.activeSpecialTimeout.forEach(id => clearTimeout(id));
      this.activeSpecialTimeout = [];
      this.activeSpecialIntervals.forEach(id => clearInterval(id));
      this.activeSpecialIntervals = [];
      this.activeDragonFX = [];
      this.chargingSpheres = [];
      this.customFX = [];
      this.specialFxGroup.clear();
      this.projectiles = [];
      this.projectileGroup.clear();
      if (this.showcaseChar?.beamMesh) {
          this.showcaseChar.mesh.remove(this.showcaseChar.beamMesh);
          this.showcaseChar.beamMesh = null;
      }
      this.showcaseChar?.attachEnergyWeapon(null);
  }

  public setDifficulty(level: 'EASY' | 'NORMAL' | 'HARD') {
      this.difficulty = level;
  }

  private getAiProfile() {
      if (this.difficulty === 'EASY') {
          return {
              damageScale: 0.72,
              guardChance: 0.045,
              guardEscapeChance: 0.16,
              guardEscapeInterval: 0.36,
              vanishDodgeChance: 0.006,
              vanishCooldown: 3.4,
              attackChance: 0.095,
              heavyChance: 0.026,
              chainChance: 0.78,
              specialChance: 0.022,
              comboMin: 3,
              comboSpan: 3,
              pauseMin: 0.7,
              pauseSpan: 0.7,
              clashRate: 1.45,
          };
      }
      if (this.difficulty === 'HARD') {
          return {
              damageScale: 1.05,
              guardChance: 0.12,
              guardEscapeChance: 0.34,
              guardEscapeInterval: 0.22,
              vanishDodgeChance: 0.018,
              vanishCooldown: 1.9,
              attackChance: 0.20,
              heavyChance: 0.052,
              chainChance: 0.90,
              specialChance: 0.045,
              comboMin: 5,
              comboSpan: 3,
              pauseMin: 0.38,
              pauseSpan: 0.44,
              clashRate: 2.65,
          };
      }
      return {
          damageScale: 0.90,
          guardChance: 0.08,
          guardEscapeChance: 0.25,
          guardEscapeInterval: 0.28,
          vanishDodgeChance: 0.012,
          vanishCooldown: 2.5,
          attackChance: 0.145,
          heavyChance: 0.038,
          chainChance: 0.85,
          specialChance: 0.032,
          comboMin: 4,
          comboSpan: 3,
          pauseMin: 0.50,
          pauseSpan: 0.55,
          clashRate: 2.05,
      };
  }

  private getAiDamageScale(): number {
      return this.getAiProfile().damageScale;
  }

  public startMatch(p1Style: CharacterStyle, p2Style: CharacterStyle, map: MapType) {
      this.clearCharacters();
      this.isMenu = false;
      this.slowMoFactor = 1.0;
      
      this.buildMap(map);

      let yOffset = 10;
      if (map === 'BEERUS_PLANET') yOffset = 15;
      else if (map === 'KAME_HOUSE') yOffset = 3.5;

      this.player = new CharacterController(this.getColorForStyle(p1Style), new THREE.Vector3(0, yOffset, 10), p1Style);
      this.enemy = new CharacterController(this.getColorForStyle(p2Style), new THREE.Vector3(0, yOffset, -10), p2Style);
      
      this.player.target = this.enemy;
      this.enemy.target = this.player;

      this.scene.add(this.player.mesh);
      this.scene.add(this.enemy.mesh);

      this.playerShadow = createContactShadowMesh();
      this.enemyShadow = createContactShadowMesh();
      this.scene.add(this.playerShadow);
      this.scene.add(this.enemyShadow);
      
      this.resetGame();
  }

  public clearCharacters() {
      this.activeSpecialTimeout.forEach(id => clearTimeout(id));
      this.activeSpecialTimeout = [];
      this.activeSpecialIntervals.forEach(id => clearInterval(id));
      this.activeSpecialIntervals = [];
      this.activeDragonFX = [];
      this.chargingSpheres = [];
      this.customFX = [];
      this.specialFxGroup.clear();
      if (this.player) { this.scene.remove(this.player.mesh); this.player = null; }
      if (this.enemy) { this.scene.remove(this.enemy.mesh); this.enemy = null; }
      if (this.playerShadow) { this.scene.remove(this.playerShadow); this.playerShadow = null; }
      if (this.enemyShadow) { this.scene.remove(this.enemyShadow); this.enemyShadow = null; }
      if (this.previewP1) { this.scene.remove(this.previewP1.mesh); this.previewP1 = null; }
      if (this.previewP2) { this.scene.remove(this.previewP2.mesh); this.previewP2 = null; }
      if (this.showcaseChar && !this.isShowcase) { this.scene.remove(this.showcaseChar.mesh); this.showcaseChar = null; }
      this.previewBases.clear();
      this.projectiles = [];
      this.projectileGroup.clear();
      this.particles.clear();
      this.afterimages.forEach(a => { this.afterimageGroup.remove(a.group); a.mat.dispose(); });
      this.afterimages = [];
      this.beamClash = null;
      if (this.beamClashOrb) { this.specialFxGroup.remove(this.beamClashOrb); this.beamClashOrb = null; }
      this.beamClashFinishApplied = false;
      this.showSpecialMenu = false;
      this.calloutTimer = 0;
      this.jBufferTimer = 0;
      this.kBufferTimer = 0;
      this.pursuitCooldown = 0;
      this.vanishChainStage = 0;
      this.vanishChainPrompt = '';
      this.vanishChainCooldown = 0;
      this.vanishChainResetTimer = 0;
      this.pendingVanishHitBoost = 0;
      this.lastVanishOrigin = null;
      this.pendingVanishSeq = null;
      this.aiPursuitCooldown = 0;
      this.aiGuardHoldTimer = 0;
  }

  // --- LIVE INTERACTIVE TUTORIAL MODE ---
  public static readonly TUTORIAL_STEPS: { id: string; title: string; desktop: string; mobile: string; goal: string }[] = [
      { id: 'MOVE', title: 'Move & Fly', desktop: 'Move with WASD/Arrows · Hold SPACE to rise · C to descend', mobile: 'Drag the analog stick · Tap UP to rise · DN to descend', goal: 'Fly around and change altitude' },
      { id: 'DASH', title: 'Super Dash', desktop: 'Hold SHIFT to boost-dash across the sky', mobile: 'Hold R shoulder button to boost-dash toward your rival', goal: 'Hold dash for a short burst' },
      { id: 'CHARGE', title: 'Ki Charge', desktop: 'Hold L to power up your Ki gauge', mobile: 'Hold CHG next to L to charge your Ki gauge', goal: 'Charge up your Ki aura' },
      { id: 'MELEE', title: 'Melee & Heavy', desktop: 'Press J to chain melee · Press K for a Heavy launch', mobile: 'Tap □ for melee combos · Tap HVY for a Heavy launch', goal: 'Use a melee combo and a Heavy attack' },
      { id: 'KI_BLAST', title: 'Ki Blasts', desktop: 'Press U to fire 3D-aimed Ki blasts', mobile: 'Tap △ to fire aimed Ki blasts', goal: 'Fire 2 Ki blasts' },
      { id: 'DEFENSE', title: 'Guard & Vanish', desktop: 'Hold G to Guard · Press X to Vanishing Step', mobile: 'Hold ○ to Guard · Tap × to Vanishing Step', goal: 'Test Guard and Vanishing Step' },
      { id: 'SPECIAL', title: 'Transform & Special', desktop: 'Press T to Transform · Hold CTRL + 1–4 for Specials', mobile: 'Tap FORM to Transform · Hold L + Face button for Specials', goal: 'Transform and fire a Special attack' },
      { id: 'BEAM_CLASH', title: 'Beam Clash', desktop: 'Mash SPACE / J or click rapidly for 4.5s to win the beam struggle!', mobile: 'Tap rapidly anywhere on screen for 4.5s to win!', goal: 'Hold higher % when time hits 0!' },
  ];

  public startTutorial(initialStep = 0) {
      this.isTutorial = true;
      this.isShowcase = false;
      this.tutorialStep = Math.max(0, Math.min(GameEngine.TUTORIAL_STEPS.length - 1, initialStep));
      this.resetTutorialProgress();
      this.buildMap('PLAINS');
      this.startMatch('GOKU', 'VEGETA', 'PLAINS');
      this.isTutorial = true; // Preserve flag after startMatch
      if (this.player) {
          this.player.ki = this.player.maxKi * 0.6;
          this.player.surge = this.player.maxSurge;
      }
      if (this.tutorialStep > 0) {
          this.setTutorialStep(this.tutorialStep);
      }
      this.showCallout(
          this.tutorialStep === 7 ? 'BEAM CLASH DRILL' : 'TUTORIAL START',
          '#38bdf8',
          1.4
      );
  }

  public exitTutorial() {
      this.isTutorial = false;
      this.tutorialStep = 0;
      this.clearCharacters();
      this.setMenuMode();
  }

  private resetTutorialProgress() {
      this.tutorialMoved = 0;
      this.tutorialFlewVert = false;
      this.tutorialDashTime = 0;
      this.tutorialChargeTime = 0;
      this.tutorialMeleeDone = false;
      this.tutorialHeavyDone = false;
      this.tutorialKiHits = 0;
      this.tutorialGuarded = false;
      this.tutorialVanished = false;
      this.tutorialTransformed = false;
      this.tutorialSpecialUsed = false;
      this.tutorialClashDone = false;
      this.tutorialEnemyTimer = 1.2;
      this.tutorialLastSpecialKey = 0;
  }

  public setTutorialStep(stepIndex: number) {
      if (!this.isTutorial) return;
      const clamped = Math.max(0, Math.min(GameEngine.TUTORIAL_STEPS.length - 1, stepIndex));
      this.tutorialStep = clamped;
      this.beamClash = null;
      if (this.beamClashOrb) { this.specialFxGroup.remove(this.beamClashOrb); this.beamClashOrb = null; }
      this.clearSpecialState();
      if (this.player && this.enemy) {
          const y = this.calculateTerrainHeight(0, 0) + 10;
          this.player.velocity.set(0, 0, 0);
          this.enemy.velocity.set(0, 0, 0);
          this.player.health = this.player.maxHealth;
          this.enemy.health = this.enemy.maxHealth;
          this.player.ki = this.player.maxKi;
          this.enemy.ki = this.enemy.maxKi;
          this.player.surge = this.player.maxSurge;
          if (clamped === 7) {
              this.player.position.set(0, y, 12);
              this.enemy.position.set(0, y, -12);
          } else if (clamped === 3 || clamped === 5) {
              this.player.position.set(0, y, 3.8);
              this.enemy.position.set(0, y, -3.8);
          } else {
              this.player.position.set(0, y, 9);
              this.enemy.position.set(0, y, -9);
          }
          if (this.player.beamMesh) { this.player.mesh.remove(this.player.beamMesh); this.player.beamMesh = null; }
          if (this.enemy.beamMesh) { this.enemy.mesh.remove(this.enemy.beamMesh); this.enemy.beamMesh = null; }
          this.player.setState(CharacterState.IDLE);
          this.enemy.setState(CharacterState.IDLE);
          this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
          this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);
      }
      if (clamped === 2 && this.player) {
          this.player.ki = 18; // Give player room to visibly charge!
      }
      if (clamped === 7) {
          this.triggerTutorialBeamClash();
      }
  }

  public triggerTutorialBeamClash() {
      if (!this.player || !this.enemy) return;
      if (this.beamClash) return;
      const y = Math.max(this.player.position.y, this.calculateTerrainHeight(0, 0) + 10);
      this.player.position.set(0, y, 12);
      this.enemy.position.set(0, y, -12);
      this.player.velocity.set(0, 0, 0);
      this.enemy.velocity.set(0, 0, 0);
      this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
      this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);
      this.ensureClashBeam(this.player, this.enemy, 0x38bdf8, 0xffffff);
      this.ensureClashBeam(this.enemy, this.player, 0xfacc15, 0xffffff);
      this.initiateBeamClash();
  }

  public getTutorialInfo() {
      if (!this.isTutorial) return null;
      const def = GameEngine.TUTORIAL_STEPS[this.tutorialStep] || GameEngine.TUTORIAL_STEPS[0];
      const checks: Record<string, boolean> = {
          MOVE: this.tutorialMoved > 5.5 && this.tutorialFlewVert,
          DASH: this.tutorialDashTime >= 0.35,
          CHARGE: this.tutorialChargeTime >= 0.45,
          MELEE: this.tutorialMeleeDone && this.tutorialHeavyDone,
          KI_BLAST: this.tutorialKiHits >= 2,
          DEFENSE: this.tutorialGuarded && this.tutorialVanished,
          SPECIAL: this.tutorialTransformed && this.tutorialSpecialUsed,
          BEAM_CLASH: this.tutorialClashDone,
      };
      const done = !!checks[def.id];
      return {
          step: this.tutorialStep,
          totalSteps: GameEngine.TUTORIAL_STEPS.length,
          id: def.id,
          title: def.title,
          desktop: def.desktop,
          mobile: def.mobile,
          goal: def.goal,
          done,
          checks,
      };
  }

  private updateTutorial(dt: number) {
      if (!this.isTutorial || !this.player || !this.enemy) return;
      // Non-lethal sparring partner: keep both fighters healthy!
      if (this.player.health < this.player.maxHealth * 0.45) this.player.health = this.player.maxHealth;
      if (this.enemy.health < this.enemy.maxHealth * 0.35) this.enemy.health = this.enemy.maxHealth;

      const s = this.tutorialStep;
      const ps = this.player.state;

      if (s === 0) {
          this.tutorialMoved += Math.hypot(this.player.velocity.x, this.player.velocity.z) * dt;
          if (Math.abs(this.player.velocity.y) > 2.2 || this.keys['Space'] || this.keys['KeyC']) this.tutorialFlewVert = true;
      } else if (s === 1) {
          if (ps === CharacterState.DASH) this.tutorialDashTime += dt;
      } else if (s === 2) {
          if (ps === CharacterState.KI_CHARGE) this.tutorialChargeTime += dt;
      } else if (s === 3) {
          if (ps >= CharacterState.ATTACK_LIGHT_1 && ps <= CharacterState.ATTACK_FINISHER) this.tutorialMeleeDone = true;
          if (ps === CharacterState.ATTACK_HEAVY) this.tutorialHeavyDone = true;
      } else if (s === 4) {
          this.player.ki = Math.max(this.player.ki, 40);
          if (ps === CharacterState.KI_BLAST) {
              this.tutorialLastSpecialKey += dt;
              if (this.tutorialLastSpecialKey >= 0.14) { this.tutorialKiHits++; this.tutorialLastSpecialKey = 0; }
          }
      } else if (s === 5) {
          if (ps === CharacterState.GUARD) this.tutorialGuarded = true;
          if (this.vanishCooldown > 0.05) this.tutorialVanished = true;
          // Periodic safe sparring strike so players can practice blocking/vanishing
          this.tutorialEnemyTimer -= dt;
          if (this.tutorialEnemyTimer <= 0 && !this.beamClash) {
              this.tutorialEnemyTimer = 2.6;
              if (this.enemy.state === CharacterState.IDLE) {
                  this.enemy.setState(CharacterState.ATTACK_LIGHT_1);
              }
          }
      } else if (s === 6) {
          this.player.ki = Math.max(this.player.ki, 65);
          if (this.player.currentFormIndex > 0 || ps === CharacterState.TRANSFORM) this.tutorialTransformed = true;
          if (ps === CharacterState.BEAM_PREP || ps === CharacterState.BEAM_FIRE || ps === CharacterState.SPECIAL_RUSH || ps === CharacterState.SPECIAL_SPHERE_PREP || ps === CharacterState.SPECIAL_SPHERE_FIRE || ps === CharacterState.DRAGON_FIST) {
              this.tutorialSpecialUsed = true;
          }
      }
  }

  public setInput(code: string, pressed: boolean) {
      this.keys[code] = pressed;
  }

  public togglePause() {
      this.paused = !this.paused;
  }

  private showCallout(text: string, color = '#facc15', duration = 1.25) {
      this.calloutText = text;
      this.calloutColor = color;
      this.calloutTimer = duration;
  }

  public resetGame() {
      if (!this.player || !this.enemy) return;
      this.activeSpecialTimeout.forEach(id => clearTimeout(id));
      this.activeSpecialTimeout = [];
      this.activeSpecialIntervals.forEach(id => clearInterval(id));
      this.activeSpecialIntervals = [];
      this.activeDragonFX = [];
      this.chargingSpheres = [];
      this.customFX = [];
      this.specialFxGroup.clear();

      const yOffset = this.currentMap === 'BEERUS_PLANET' ? 15 : this.currentMap === 'KAME_HOUSE' ? 3.5 : 10;
      const isNullRealm = this.currentMap === 'NULL_REALM';
      this.player.reset();
      // On Null Realm, spawn fighters symmetrically on opposite sides of the centered countdown pillar!
      if (isNullRealm) {
          this.player.position.set(-20, yOffset, 18);
      } else {
          this.player.position.set(0, yOffset, 10);
      }
      this.player.mesh.position.copy(this.player.position);

      this.enemy.reset();
      if (isNullRealm) {
          this.enemy.position.set(20, yOffset, 18);
      } else {
          this.enemy.position.set(0, yOffset, -10);
      }
      this.enemy.mesh.position.copy(this.enemy.position);

      this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
      this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);

      // Clear any stuck held keys/inputs across restarts
      this.keys = {};
      this.lastVanishOrigin = null;

      this.gameOver = false;
      this.gameEnded = false;
      this.victoryTimer = 0;
      this.paused = false;
      this.beamClash = null;
      this.beamClashOrb = null;
      this.beamClashFinishApplied = false;
      this.cameraShake = 0;
      this.cameraFovTarget = 60;
      this.camera.fov = 60;
      this.smoothCamDist = 7.4;
      this.smoothSideBias = 1.15;
      this.smoothHeightOffset = 2.35;
      const initDx = this.player.position.x - this.enemy.position.x;
      const initDz = this.player.position.z - this.enemy.position.z;
      this.smoothCamYaw = Math.atan2(initDx, initDz);
      this.smoothCamY = this.player.position.y + 2.35;
      this.smoothDirBack.set(Math.sin(this.smoothCamYaw), 0, Math.cos(this.smoothCamYaw));
      this.smoothLookAt.copy(this.player.position).lerp(this.enemy.position, 0.48);
      this.smoothLookAt.y += 1.18;
      this.cameraInitialized = false;
      this.playerHitGraceTimer = 0;
      this.lastShakeOffset.set(0, 0, 0);
      this.camera.updateProjectionMatrix();
      this.hitstopTimer = 0;
      this.vanishCooldown = 0;
      this.aiVanishCooldown = 1.8;
      this.aiMode = 'CIRCLE';
      this.aiModeTimer = 1.1;
      this.aiComboCap = 3;
      this.beamHitCooldown = 0;
      this.slowMoFactor = 1.0;
      this.slowMoTimer = 0;
      this.showSpecialMenu = false;
      this.calloutTimer = 0;
      this.jBufferTimer = 0;
      this.kBufferTimer = 0;
      this.pursuitCooldown = 0;
      this.vanishChainStage = 0;
      this.vanishChainPrompt = '';
      this.vanishChainCooldown = 0;
      this.vanishChainResetTimer = 0;
      this.pendingVanishHitBoost = 0;
      this.pendingVanishSeq = null;
      this.aiPursuitCooldown = 0;
      this.aiGuardHoldTimer = 0;
      this.aiGuardCooldown = 0;
      this.playerGuardEscapeCooldown = 0;
      this.playerGuardEscapeAttempts = 0;
      this.aiGuardEscapeCooldown = 0;
      this.aiGuardEscapeAttempts = 0;
      this.gKeyWasDown = false;

      this.projectiles = [];
      this.projectileGroup.clear();
      this.particles.clear();
      this.afterimages.forEach(a => { this.afterimageGroup.remove(a.group); a.mat.dispose(); });
      this.afterimages = [];

      // Trigger dramatic DBZ Battle Start Intro on normal match start & restart!
      if (!this.isTutorial) {
          this.introTimer = this.introDuration;
          this.introStage = 1;
          this.player.setState(CharacterState.KI_CHARGE);
          this.enemy.setState(CharacterState.KI_CHARGE);
          this.showCallout('READY...', '#38bdf8', 1.1);
          if (this.currentMap === 'NULL_REALM') {
              this.camera.position.set(0, yOffset + 9.5, 42);
              this.camera.lookAt(0, yOffset + 2.5, 0);
          } else {
              this.camera.position.set(16, yOffset + 6.5, 13);
              this.camera.lookAt(0, yOffset + 1.2, 0);
          }
          this.cameraShake = 0.22;
          this.soundManager.playCharge();
      } else {
          this.introTimer = 0;
          this.introStage = 0;
      }
  }

  public update() {
    const rawDt = 1/60;
    const dt = rawDt * this.slowMoFactor;
    this.envTime += dt;

    // Animate living sky/environment props (clouds, water, Null Realm slabs & aurora)
    for (const item of this.animatedEnvObjects) {
        if (item.kind === 'cloud') {
            const r = Math.hypot(item.obj.position.x, item.obj.position.z);
            const ang = Math.atan2(item.obj.position.z, item.obj.position.x) + item.speed * dt;
            item.obj.position.x = Math.cos(ang) * r;
            item.obj.position.z = Math.sin(ang) * r;
            item.obj.position.y = item.baseY + Math.sin(this.envTime * 0.6 + item.phase) * 1.4;
        } else if (item.kind === 'water') {
            item.obj.position.y = item.baseY + Math.sin(this.envTime * item.speed) * 0.14;
        } else if (item.kind === 'floatSlab') {
            item.obj.position.y = item.baseY + Math.sin(this.envTime * item.speed + item.phase) * 2.4;
            item.obj.rotation.y += dt * 0.15;
        } else if (item.kind === 'aurora') {
            item.obj.rotation.z += dt * item.speed;
        } else if (item.kind === 'orb') {
            item.obj.position.y = item.baseY + Math.sin(this.envTime * 0.45 + item.phase) * 3.0;
            item.obj.rotation.y += dt * item.speed;
        } else if (item.kind === 'motes') {
            item.obj.position.y = item.baseY + Math.sin(this.envTime * item.speed + item.phase) * 1.4;
            item.obj.position.x = Math.sin(this.envTime * 0.14 + item.phase) * 2.2;
            item.obj.rotation.y += dt * 0.018;
        }
    }

    // Drive animated sky dome shader (drifting clouds, twinkling stars, swirling nebulae)
    if (this.skyShader && this.skyShader.uniforms.uTime) {
        this.skyShader.uniforms.uTime.value = this.envTime;
    }

    // Drive live anime ocean shader (sunlit wave glints + dynamic aura wake rings under fighters!)
    if (this.oceanShader) {
        this.oceanShader.uniforms.uTime.value = this.envTime;
        if (this.player) {
            this.oceanShader.uniforms.uPlayerPos.value.copy(this.player.position);
            const pActive = this.player.state === CharacterState.KI_CHARGE || this.player.state === CharacterState.TRANSFORM || this.player.state === CharacterState.DASH || this.player.isSurgeActive;
            const targetWakeP = pActive ? 1.0 : this.player.isTransformed ? 0.55 : 0.25;
            this.oceanShader.uniforms.uPlayerWake.value = THREE.MathUtils.lerp(this.oceanShader.uniforms.uPlayerWake.value, targetWakeP, 0.12);
        }
        if (this.enemy) {
            this.oceanShader.uniforms.uEnemyPos.value.copy(this.enemy.position);
            const eActive = this.enemy.state === CharacterState.KI_CHARGE || this.enemy.state === CharacterState.TRANSFORM || this.enemy.state === CharacterState.DASH;
            const targetWakeE = eActive ? 0.9 : this.enemy.isTransformed ? 0.45 : 0.2;
            this.oceanShader.uniforms.uEnemyWake.value = THREE.MathUtils.lerp(this.oceanShader.uniforms.uEnemyWake.value, targetWakeE, 0.12);
        }
    }

    // Handle Continuous Sound Effects
    if (!this.paused && !this.isMenu) {
        this.soundTimer += dt;
        if (this.soundTimer > 0.15) {
            const pCharging = this.player && (this.player.state === CharacterState.KI_CHARGE || this.player.state === CharacterState.TRANSFORM);
            const eCharging = this.enemy && (this.enemy.state === CharacterState.KI_CHARGE || this.enemy.state === CharacterState.TRANSFORM);
            if (pCharging || eCharging) this.soundManager.playCharge();
            this.soundTimer = 0;
        }
    }

    if (this.isMenu) {
        if (this.isShowcase && this.showcaseChar) {
            const sc = this.showcaseChar;
            // Drive chained 8-hit melee preview combo cleanly
            if (this.showcaseComboStep > 0) {
                this.showcaseComboTimer -= rawDt;
                if (this.showcaseComboTimer <= 0) {
                    const seq: CharacterState[] = [
                        CharacterState.ATTACK_LIGHT_1,
                        CharacterState.ATTACK_LIGHT_2,
                        CharacterState.ATTACK_LIGHT_3,
                        CharacterState.ATTACK_LIGHT_4,
                        CharacterState.ATTACK_LIGHT_5,
                        CharacterState.ATTACK_LIGHT_6,
                        CharacterState.ATTACK_LIGHT_7,
                        CharacterState.ATTACK_FINISHER,
                    ];
                    if (this.showcaseComboStep < seq.length) {
                        sc.setState(seq[this.showcaseComboStep]);
                        this.showcaseComboStep === seq.length - 1 ? this.soundManager.playHeavyAttack() : this.soundManager.playLightAttack();
                        this.showcaseComboStep++;
                        this.showcaseComboTimer = this.showcaseComboStep === 6 ? 0.34 : 0.27;
                    } else {
                        this.showcaseComboStep = 0;
                    }
                }
            }

            // Re-pin gently on pedestal when returning to idle/held state
            const inSpecial =
                sc.state === CharacterState.BEAM_PREP ||
                sc.state === CharacterState.BEAM_FIRE ||
                sc.state === CharacterState.SPECIAL_RUSH ||
                sc.state === CharacterState.SPECIAL_SPHERE_PREP ||
                sc.state === CharacterState.SPECIAL_SPHERE_FIRE ||
                sc.state === CharacterState.DRAGON_FIST;

            if (sc.state === CharacterState.IDLE && this.showcaseHoldAction !== 'NONE') {
                if (this.showcaseHoldAction === 'KI_CHARGE') sc.setState(CharacterState.KI_CHARGE);
                else if (this.showcaseHoldAction === 'GUARD') sc.setState(CharacterState.GUARD);
                else this.showcaseActiveLabel = 'Idle';
            } else if (sc.state === CharacterState.IDLE && this.showcaseHoldAction === 'NONE' && this.showcaseComboStep === 0) {
                this.showcaseActiveLabel = 'Idle';
            }

            sc.position.set(0, 11.3, 8);
            sc.velocity.set(0, 0, 0);
            sc.mesh.rotation.set(0, this.showcaseYaw, 0);
            sc.update(dt, 11.3);
            // Keep yaw locked to user turntable even after CharacterController.update()
            sc.mesh.rotation.set(0, this.showcaseYaw, 0);

            // Live showcase projectile flight (beams, spheres, orbs, bolts!)
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const proj = this.projectiles[i];
                proj.mesh.position.addScaledVector(proj.velocity, dt);
                if (proj.isSphereSpecial) {
                    proj.mesh.rotation.y += dt * 4.5;
                    proj.mesh.rotation.x += dt * 2.1;
                }
                proj.life -= dt;
                if (proj.life <= 0) {
                    if (proj.isSphereSpecial) this.createMassiveExplosion(proj.mesh.position, proj.colorMain ?? 0x38bdf8);
                    this.projectileGroup.remove(proj.mesh);
                    this.projectiles.splice(i, 1);
                }
            }

            this.updateBeams(dt);
            this.updateSpecialFX(dt);
            this.updateParticles(dt);
            this.updateAfterimages(dt);

            // Smooth cinematic studio framing — gently pulls back for giant beams/auras!
            const targetZoom = inSpecial ? 1.0 : sc.state === CharacterState.KI_CHARGE || sc.state === CharacterState.TRANSFORM ? 0.42 : 0.0;
            this.showcaseZoomOut = THREE.MathUtils.lerp(this.showcaseZoomOut, targetZoom, 0.08);
            const camZ = 12.1 + this.showcaseZoomOut * 2.8;
            const camY = 12.55 + this.showcaseZoomOut * 0.7;
            this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, 0.0, 0.12);
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, camY, 0.12);
            this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, camZ, 0.12);
            this.camera.lookAt(0, 12.25 + this.showcaseZoomOut * 0.25, 8);
            return;
        }
        if (this.player) {
            if (this.player.state !== CharacterState.KI_CHARGE) this.player.setState(CharacterState.KI_CHARGE);
            this.player.update(dt, this.calculateTerrainHeight(this.player.position.x, this.player.position.z));
            this.player.ki = 50; 
            
            this.menuCamAngle += dt * 0.45;
            this.camera.position.x = Math.cos(this.menuCamAngle) * 5.2;
            this.camera.position.z = Math.sin(this.menuCamAngle) * 5.2;
            this.camera.position.y = this.player.position.y + 1.5;
            this.camera.lookAt(new THREE.Vector3(0, this.player.position.y + 1.05, 0));
        } else {
            // Smooth hero framing for Character Select pedestals (pedTopY = 11.3, head ~13.0)
            const targetCamX = this.previewFocusPhase === 'P1' ? 0.95 : this.previewFocusPhase === 'P2' ? -0.95 : 0;
            const targetLookX = this.previewFocusPhase === 'P1' ? 0.55 : this.previewFocusPhase === 'P2' ? -0.55 : 0;
            const targetCamZ = this.previewFocusPhase === 'BOTH' ? 12.1 : 11.35;
            this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, 0.1);
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 12.48, 0.1);
            this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetCamZ, 0.1);
            this.camera.lookAt(targetLookX, 12.22, 8);
        }
        
        if (this.previewP1) {
            this.previewP1.mesh.rotation.y = THREE.MathUtils.lerp(this.previewP1.mesh.rotation.y, this.previewP1Yaw, 0.22);
            this.previewP1.update(dt, 11.3);
        }
        if (this.previewP2) {
            this.previewP2.mesh.rotation.y = THREE.MathUtils.lerp(this.previewP2.mesh.rotation.y, this.previewP2Yaw, 0.22);
            this.previewP2.update(dt, 11.3);
        }
        return;
    }

    if (this.paused) return;
    if (!this.player || !this.enemy) return;

    if (this.calloutTimer > 0) this.calloutTimer = Math.max(0, this.calloutTimer - rawDt);
    if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        if (this.slowMoTimer <= 0 && !this.gameEnded) this.slowMoFactor = 1.0;
    }

    // Buffer J/K inputs before hitstop so taps during impact freeze-frames never drop
    if (this.keys['KeyJ']) this.jBufferTimer = 0.24;
    if (this.keys['KeyK']) this.kBufferTimer = 0.20;

    // Crisp hitstop impact freeze-frame (still update particles, afterimages & camera shake!)
    if (this.hitstopTimer > 0) {
        this.hitstopTimer -= rawDt;
        this.updateParticles(rawDt);
        this.updateAfterimages(rawDt);
        this.updateSpecialFX(rawDt);
        this.updateCamera();
        return;
    }

    if (this.vanishCooldown > 0) this.vanishCooldown -= rawDt;
    if (this.aiVanishCooldown > 0) this.aiVanishCooldown -= rawDt;
    if (this.aiPursuitCooldown > 0) this.aiPursuitCooldown -= rawDt;
    if (this.aiGuardHoldTimer > 0) this.aiGuardHoldTimer = Math.max(0, this.aiGuardHoldTimer - rawDt);
    if (this.aiGuardCooldown > 0) this.aiGuardCooldown = Math.max(0, this.aiGuardCooldown - rawDt);
    if (this.playerGuardEscapeCooldown > 0) this.playerGuardEscapeCooldown = Math.max(0, this.playerGuardEscapeCooldown - rawDt);
    if (this.aiGuardEscapeCooldown > 0) this.aiGuardEscapeCooldown = Math.max(0, this.aiGuardEscapeCooldown - rawDt);
    if (this.beamHitCooldown > 0) this.beamHitCooldown -= rawDt;
    if (this.digitCooldown > 0) this.digitCooldown -= rawDt;
    if (this.jBufferTimer > 0) this.jBufferTimer = Math.max(0, this.jBufferTimer - rawDt);
    if (this.kBufferTimer > 0) this.kBufferTimer = Math.max(0, this.kBufferTimer - rawDt);
    if (this.pursuitCooldown > 0) this.pursuitCooldown = Math.max(0, this.pursuitCooldown - rawDt);
    if (this.vanishChainCooldown > 0) this.vanishChainCooldown = Math.max(0, this.vanishChainCooldown - rawDt);
    if (this.vanishChainResetTimer > 0) {
        this.vanishChainResetTimer = Math.max(0, this.vanishChainResetTimer - rawDt);
    }

    // --- SLOW, CONTINUOUS 3-BEAT DBZ: KAKAROT Z-VANISH FOLLOW-UP CHOREOGRAPHY ---
    if (this.pendingVanishSeq && this.player && this.enemy && !this.enemy.isDead) {
        const seq = this.pendingVanishSeq;
        seq.timer += rawDt;
        const p = this.player;
        const e = this.enemy;
        const dist = p.position.distanceTo(e.position);
        const isFinal = seq.stage === 2;

        if (seq.phase === 'DEPART') {
            // Beat 1: Brief slow-mo crouch/telegraph BEFORE teleporting so your eye clearly sees you launching the follow-up!
            p.velocity.multiplyScalar(0.3);
            p.invulnTimer = Math.max(p.invulnTimer, 1.2);
            const look = e.position.clone();
            look.y = p.position.y;
            p.mesh.lookAt(look);
            this.slowMoFactor = 0.34;
            this.slowMoTimer = 0.5;
            this.cameraFovTarget = 63;

            if (seq.timer >= seq.maxWait) {
                const origin = p.position.clone();
                const flightDir = e.velocity.lengthSq() > 4
                    ? e.velocity.clone().normalize()
                    : e.position.clone().sub(origin).normalize();
                if (Math.abs(flightDir.y) > 0.7) {
                    flightDir.y *= 0.45;
                    flightDir.normalize();
                }
                seq.approachDir.copy(flightDir);
                seq.departOrigin.copy(origin);

                // Teleport well AHEAD along enemy flight path so you visibly stand waiting as they hurtle toward you.
                // On Stage 2 (Final Blow), prevent ping-ponging back to the Stage 1 starting spot!
                const interceptLead = isFinal ? 11.5 : 10.5;
                let dest = e.position.clone().addScaledVector(flightDir, interceptLead);
                if (isFinal) {
                    if (this.lastVanishOrigin && dest.distanceTo(this.lastVanishOrigin) < 12.0) {
                        // Pivot cleanly to a fresh forward-diagonal high aerial angle away from Stage 1's start!
                        const sideAxis = new THREE.Vector3(0, 1, 0);
                        const rotatedDir = flightDir.clone().applyAxisAngle(sideAxis, seq.camSideSign * 1.9);
                        dest = e.position.clone().addScaledVector(rotatedDir, interceptLead);
                    }
                    dest.y += 2.2;
                } else {
                    this.lastVanishOrigin = origin.clone();
                }

                const MAP_LIMIT = 368;
                const dSq = dest.x * dest.x + dest.z * dest.z;
                if (dSq > MAP_LIMIT * MAP_LIMIT) {
                    const ratio = MAP_LIMIT / Math.sqrt(dSq);
                    dest.x *= ratio;
                    dest.z *= ratio;
                }
                const groundY = this.calculateTerrainHeight(dest.x, dest.z);
                if (dest.y < groundY + 0.6) dest.y = groundY + 0.6;

                // Continuous glowing afterimage trail bridging departure -> intercept spot!
                const auraCol = p.getCurrentForm().auraColor;
                const trailCount = 7;
                for (let i = 0; i < trailCount; i++) {
                    const frac = i / trailCount;
                    const ghostPos = origin.clone().lerp(dest, frac);
                    this.spawnAfterimageAt(p, ghostPos, i === 0 ? 0.72 : 0.42 - frac * 0.04);
                }
                this.createVanishBurst(origin.clone().add(new THREE.Vector3(0, 1.0, 0)), flightDir, isFinal ? 0xfacc15 : auraCol);
                this.soundManager.playVanish();

                p.position.copy(dest);
                p.mesh.position.copy(dest);
                p.velocity.set(0, 0, 0);
                const facePos = e.position.clone();
                facePos.y = dest.y;
                p.mesh.lookAt(facePos);
                p.vanishHideTimer = 0.04;
                p.invulnTimer = 1.25;
                p.setState(CharacterState.IDLE);

                this.createVanishBurst(dest.clone().add(new THREE.Vector3(0, 1.05, 0)), flightDir.clone().negate(), isFinal ? 0xfde047 : 0x38bdf8);
                this.createSonicBoomRing(dest.clone().add(new THREE.Vector3(0, 1.05, 0)), flightDir.clone().negate(), isFinal ? 0xfacc15 : auraCol, 1.45);

                // Snap orbital camera cleanly behind player's new back (zero sideways swing!)
                this.smoothCamYaw = Math.atan2(p.position.x - e.position.x, p.position.z - e.position.z);
                this.smoothDirBack.set(Math.sin(this.smoothCamYaw), 0, Math.cos(this.smoothCamYaw));
                this.smoothCamY = Math.max(this.calculateTerrainHeight(dest.x, dest.z) + 1.25, p.position.y + 2.45);
                this.smoothLookAt.copy(p.position).lerp(e.position, 0.48);
                this.smoothLookAt.y += 1.2;

                seq.phase = 'WAITING';
                seq.timer = 0;
                seq.minWait = isFinal ? 0.68 : 0.58;
                seq.maxWait = isFinal ? 1.02 : 0.88;
                this.slowMoFactor = isFinal ? 0.34 : 0.38;
                this.slowMoTimer = 1.1;
                this.cameraFovTarget = isFinal ? 64 : 62;
                this.cameraShake = Math.max(this.cameraShake, 0.25);
            }
        } else if (seq.phase === 'WAITING') {
            // Beat 2: Player stands poised & clearly visible while opponent drifts/tumbles toward them in slow motion!
            p.velocity.multiplyScalar(0.25);
            p.invulnTimer = Math.max(p.invulnTimer, 0.35);
            const look = e.position.clone();
            look.y = p.position.y;
            p.mesh.lookAt(look);

            // Guide opponent steadily toward waiting player at a readable cinematic pace (NOT teleport-fast!)
            const toPlayer = p.position.clone().sub(e.position);
            const curDist = toPlayer.length();
            if (curDist > 2.2) {
                const desiredSpeed = isFinal ? 26.0 : 24.0;
                e.velocity.lerp(toPlayer.normalize().multiplyScalar(desiredSpeed), 0.30);
            } else {
                e.velocity.multiplyScalar(0.8);
            }
            if (e.state !== CharacterState.KNOCKBACK) {
                e.setState(CharacterState.KNOCKBACK);
            }
            this.slowMoFactor = isFinal ? 0.34 : 0.38;
            this.slowMoTimer = 0.65;
            this.cameraFovTarget = isFinal ? 64 : 62;

            // Guarantee at least minWait seconds so the player ALWAYS clearly reads the intercept!
            if (seq.timer >= seq.minWait && (dist <= 4.6 || seq.timer >= seq.maxWait)) {
                seq.phase = 'STRIKING';
                seq.timer = 0;
                this.pendingVanishHitBoost = seq.stage;
                p.setState(isFinal ? CharacterState.ATTACK_FINISHER : CharacterState.ATTACK_HEAVY);
                p.frameTimer = 0; // Full dramatic slow-mo windup & swing animation!
                this.soundManager.playHeavyAttack();
                this.createSonicBoomRing(
                    p.position.clone().add(new THREE.Vector3(0, 1.05, 0)),
                    e.position.clone().sub(p.position).normalize(),
                    isFinal ? 0xfacc15 : 0x38bdf8,
                    isFinal ? 2.3 : 1.55
                );
                if (isFinal) {
                    this.slowMoFactor = 0.36;
                    this.slowMoTimer = 0.72;
                    this.cameraFovTarget = 71;
                    this.cameraShake = Math.max(this.cameraShake, 0.95);
                    this.showCallout('FINAL BLOW!', '#facc15', 1.2);
                } else {
                    this.slowMoFactor = 0.44;
                    this.slowMoTimer = 0.54;
                    this.cameraFovTarget = 67;
                    this.cameraShake = Math.max(this.cameraShake, 0.55);
                    this.showCallout('VANISH BLOW!', '#38bdf8', 0.95);
                }
            }
        } else {
            // Beat 3: STRIKING — keep opponent nicely centered in front of the slow-mo windup/fist until contact
            if (this.pendingVanishHitBoost > 0 && dist > 2.2 && dist < 10.0) {
                const pullDir = p.position.clone().sub(e.position).normalize();
                e.velocity.lerp(pullDir.multiplyScalar(22.0), 0.32);
            }
            if (seq.timer > 1.05 || (this.pendingVanishHitBoost === 0 && seq.timer > 0.28)) {
                this.pendingVanishSeq = null;
            }
        }
    }

    if (this.enemy && this.enemy.state !== CharacterState.KNOCKBACK && this.vanishChainResetTimer <= 0 && !this.pendingVanishSeq) {
        this.vanishChainStage = 0;
        this.pendingVanishHitBoost = 0;
    }

    if (this.gameEnded) {
        this.victoryTimer += rawDt; 
        
        const playerGround = this.calculateTerrainHeight(this.player.position.x, this.player.position.z);
        this.player.update(dt, playerGround);
        const enemyGround = this.calculateTerrainHeight(this.enemy.position.x, this.enemy.position.z);
        this.enemy.update(dt, enemyGround);
        this.updateContactShadows(playerGround, enemyGround);
        
        this.updateCamera();
        this.updateParticles(dt);
        this.updateAfterimages(dt);
        this.updateSpecialFX(dt);
        
        if (this.victoryTimer > 3.0) {
            this.gameOver = true;
        }
        if (this.gameOver) return;
    } else {
        if (this.player.isDead) this.triggerEndGame(false);
        else if (this.enemy.isDead) this.triggerEndGame(true);
    }

    if (!this.gameEnded) {
        if (this.introTimer > 0) {
            this.introTimer = Math.max(0, this.introTimer - rawDt);
            this.player.velocity.set(0, 0, 0);
            this.enemy.velocity.set(0, 0, 0);
            this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
            this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);
            if (this.introStage === 1 && this.introTimer <= 0.72) {
                this.introStage = 2;
                this.player.setState(CharacterState.IDLE);
                this.enemy.setState(CharacterState.IDLE);
                this.showCallout('FIGHT!', '#facc15', 0.95);
                this.cameraShake = 0.55;
                this.soundManager.playHeavyAttack();
                const mid = this.player.position.clone().lerp(this.enemy.position, 0.5).add(new THREE.Vector3(0, 1.3, 0));
                this.createSonicBoomRing(mid, new THREE.Vector3(0, 0, -1), 0xfacc15, 2.2);
                this.createSonicBoomRing(this.player.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), this.player.getCurrentForm().auraColor || 0x38bdf8, 1.5);
                this.createSonicBoomRing(this.enemy.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), this.enemy.getCurrentForm().auraColor || 0xfacc15, 1.5);
            }
            if (this.introTimer <= 0) {
                this.introStage = 0;
            }
        }
        if (this.introTimer <= 0.35) {
            this.handlePlayerInput();
            if (this.isTutorial) {
                this.updateTutorial(dt);
            } else {
                this.handleAI(dt);
            }
        }
    }
    
    let playerGround = 0;
    let enemyGround = 0;
    if (!this.gameEnded) {
        this.playerWallCooldown = Math.max(0, this.playerWallCooldown - dt);
        this.enemyWallCooldown = Math.max(0, this.enemyWallCooldown - dt);
        const pWasAir = !this.prevPlayerGrounded;
        const eWasAir = !this.prevEnemyGrounded;
        const pPreVy = this.player.velocity.y;
        const ePreVy = this.enemy.velocity.y;
        const pPreState = this.player.state;
        const ePreState = this.enemy.state;

        playerGround = this.calculateTerrainHeight(this.player.position.x, this.player.position.z);
        this.player.update(dt, playerGround);
        
        enemyGround = this.calculateTerrainHeight(this.enemy.position.x, this.enemy.position.z);
        this.enemy.update(dt, enemyGround);

        // High-speed ground-slam debris burst & shock ring!
        if (pWasAir && this.player.isGrounded && (pPreVy < -11 || (pPreState === CharacterState.KNOCKBACK && pPreVy < -4.5))) {
            this.triggerGroundSlamBurst(this.player.position.x, playerGround, this.player.position.z, Math.min(2.0, Math.abs(pPreVy) / 14));
        }
        if (eWasAir && this.enemy.isGrounded && (ePreVy < -11 || (ePreState === CharacterState.KNOCKBACK && ePreVy < -4.5))) {
            this.triggerGroundSlamBurst(this.enemy.position.x, enemyGround, this.enemy.position.z, Math.min(2.0, Math.abs(ePreVy) / 14));
        }
        this.prevPlayerVy = this.player.velocity.y;
        this.prevEnemyVy = this.enemy.velocity.y;
        this.prevPlayerGrounded = this.player.isGrounded;
        this.prevEnemyGrounded = this.enemy.isGrounded;

        this.updateContactShadows(playerGround, enemyGround);
        this.checkEnvironmentCollisions(dt);
        this.resolveFighterSeparation();
        this.enforceMapBoundaries();

        // Spawn crisp fading anime afterimages (extra trails for UI Goku, Beast Gohan, Hit, Whis, Fusions, Black Frieza!)
        [this.player, this.enemy].forEach(c => {
            const prof = c.getMovementProfile();
            const isMeleeGhost =
                c.state === CharacterState.ATTACK_FINISHER ||
                c.state === CharacterState.ATTACK_LIGHT_5;
            const wantGhost =
                isMeleeGhost ||
                c.state === CharacterState.DASH ||
                c.state === CharacterState.SPECIAL_RUSH ||
                c.state === CharacterState.DRAGON_FIST ||
                (prof.extraAfterimages && c.state === CharacterState.MOVE);
            if (wantGhost) {
                c.afterimageTimer -= rawDt;
                if (c.afterimageTimer <= 0) {
                    c.afterimageTimer =
                        c.state === CharacterState.DRAGON_FIST ? 0.025 :
                        prof.extraAfterimages ? 0.045 :
                        c.isZBurstDashing ? 0.032 : 0.06;
                    if (isMeleeGhost) {
                        this.spawnMeleeAfterimage(c);
                    } else {
                        this.spawnAfterimage(c);
                    }
                }
            }
            // Ultra Instinct / Whis effortless side-sway weave near incoming attacks!
            if (prof.autoSway && (c.state === CharacterState.IDLE || c.state === CharacterState.MOVE) && c.uiDodgeTimer <= 0) {
                const foe = c === this.player ? this.enemy : this.player;
                if (foe) {
                    const foeAttacking = (foe.state >= CharacterState.ATTACK_LIGHT_1 && foe.state <= CharacterState.ATTACK_HEAVY) || foe.state === CharacterState.SPECIAL_RUSH;
                    if (foeAttacking && c.position.distanceTo(foe.position) < 6.8) {
                        c.uiDodgeTimer = 0.24;
                        c.uiDodgeSide = Math.random() > 0.5 ? 1 : -1;
                        this.spawnAfterimage(c);
                    }
                }
            }
        });
    }

    this.resolveCombat();
    this.updateProjectiles(dt);
    this.updateBeams(dt);
    this.updateSpecialFX(dt);
    this.resolveBeamClash(dt);
    this.updateCamera();
    this.updateParticles(dt);
    this.updateDebrisAndObstacles(dt);
    this.updateAfterimages(dt);
  }

  private updateContactShadows(playerGround: number, enemyGround: number) {
      const place = (shadow: THREE.Mesh | null, char: CharacterController | null, gY: number) => {
          if (!shadow || !char) return;
          const alt = Math.max(0, char.position.y - gY);
          shadow.position.set(char.position.x, gY + 0.04, char.position.z);
          const sc = Math.max(0.45, 1.08 - alt * 0.035);
          shadow.scale.setScalar(sc);
          (shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.14, 0.72 - alt * 0.04);
      };
      place(this.playerShadow, this.player, playerGround);
      place(this.enemyShadow, this.enemy, enemyGround);
  }

  // Enforce invisible walls at map edge
  private enforceMapBoundaries() {
      const MAP_LIMIT = this.currentMap === 'NULL_REALM' ? 234 : 380;
      if (!this.player || !this.enemy) return;
      
      [this.player, this.enemy].forEach(char => {
          const distSq = char.position.x*char.position.x + char.position.z*char.position.z;
          if (distSq > MAP_LIMIT * MAP_LIMIT) {
              const ratio = MAP_LIMIT / Math.sqrt(distSq);
              char.position.x *= ratio;
              char.position.z *= ratio;
              
              const normal = new THREE.Vector3(char.position.x, 0, char.position.z).normalize();
              const vDot = char.velocity.dot(normal);
              if (vDot > 0) {
                  char.velocity.sub(normal.multiplyScalar(vDot));
              }
          }
      });
  }

  private triggerEndGame(playerWon: boolean) {
      if (this.gameEnded || !this.player || !this.enemy) return;
      this.gameEnded = true;
      this.slowMoFactor = 0.2; 
      this.beamClash = null;
      
      this.soundManager.playHeavyAttack(); 
      this.cameraShake = 2.0;

      if (playerWon) {
          this.player.setState(CharacterState.VICTORY);
          this.enemy.setState(CharacterState.DEFEATED);
      } else {
          this.player.setState(CharacterState.DEFEATED);
          this.enemy.setState(CharacterState.VICTORY);
      }
  }
  
  public boostBeamClash() {
      if (!this.beamClash || this.beamClash.phase !== 'STRUGGLE') return;
      this.beamClash.playerScore = Math.min(95, this.beamClash.playerScore + 5.6);
      this.beamClash.enemyScore = Math.max(5, 100 - this.beamClash.playerScore);
      this.soundManager.playLightAttack();
      this.cameraShake = Math.max(this.cameraShake, 0.18);
  }

  private handlePlayerInput() {
     if (!this.player) return;
     if (this.beamClash) {
         if (this.keys['Space']) { this.boostBeamClash(); this.keys['Space'] = false; }
         if (this.keys['KeyJ']) { this.boostBeamClash(); this.keys['KeyJ'] = false; }
         return;
     }

     // --- DBZ: KAKAROT CTRL + 1,2,3,4 SUPER ATTACK PALETTE ---
     const ctrlHeld = !!(this.keys['ControlLeft'] || this.keys['ControlRight']);
     this.showSpecialMenu = ctrlHeld;

     if (ctrlHeld && this.digitCooldown <= 0) {
         if (this.keys['Digit1']) { this.digitCooldown = 0.25; this.triggerSpecialSlot(0); return; }
         if (this.keys['Digit2']) { this.digitCooldown = 0.25; this.triggerSpecialSlot(1); return; }
         if (this.keys['Digit3']) { this.digitCooldown = 0.25; this.triggerSpecialSlot(2); return; }
         if (this.keys['Digit4']) { this.digitCooldown = 0.25; this.triggerSpecialSlot(3); return; }
     }

     // --- DBZ: KAKAROT SURGE MODE (KeyR when gauge is full!) ---
     const rDown = !!this.keys['KeyR'];
     const rJustPressed = rDown && !this.rKeyWasDown;
     this.rKeyWasDown = rDown;
     if (rJustPressed && !this.player.isSurgeActive && this.player.surge >= this.player.maxSurge) {
         this.player.isSurgeActive = true;
         this.player.surgeTimer = 8.0;
         this.player.ki = Math.min(this.player.maxKi, this.player.ki + 35);
         this.soundManager.playCharge();
         this.createSonicBoomRing(this.player.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), 0xffd700, 2.3);
         this.cameraShake = 1.1;
         this.cameraFovTarget = 68;
         this.showCallout('SURGE MODE!', '#fde047', 1.4);
     }

     if (this.keys['KeyT']) {
        if (this.player.ki >= 50 && this.player.currentFormIndex < this.player.forms.length - 1) { 
            this.soundManager.playCharge();
            this.player.transform();
            const form = this.player.getCurrentForm();
            this.createSonicBoomRing(this.player.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), form.auraColor, 1.9);
            this.cameraShake = 0.85;
            this.showCallout(`${form.name.toUpperCase()}!`, `#${form.auraColor.toString(16).padStart(6, '0')}`, 1.3);
            this.keys['KeyT'] = false; 
        }
     }

    // --- GUARD & REPEATABLE 'G' GUARD-ESCAPE WHILE BEING ATTACKED ---
    const gDown = !!(this.keys['KeyG'] || this.keys['KeyQ']);
    const gJustPressed = gDown && !this.gKeyWasDown;
    this.gKeyWasDown = gDown;

    if (this.player.state === CharacterState.HIT_STUN) {
        // Strict Tekken hitstun: clear buffered attacks so you cannot swing back simultaneously while stunned
        this.jBufferTimer = 0;
        this.kBufferTimer = 0;

        if (gJustPressed && this.playerGuardEscapeCooldown <= 0) {
            this.playerGuardEscapeCooldown = 0.14;
            this.playerGuardEscapeAttempts++;
            const escapeChance = Math.min(0.64, 0.24 + (this.playerGuardEscapeAttempts - 1) * 0.11);
            if (Math.random() < escapeChance) {
                this.playerGuardEscapeAttempts = 0;
                this.player.setState(CharacterState.GUARD);
                this.player.invulnTimer = 0.20;
                this.soundManager.playGuard();
                const hitPos = this.player.position.clone().add(new THREE.Vector3(0, 1.15, 0));
                this.createBlockEffect(hitPos);
                this.createSonicBoomRing(hitPos, new THREE.Vector3(0, 1, 0), 0x38bdf8, 1.25);
                if (this.enemy && this.player.position.distanceTo(this.enemy.position) < 6.5) {
                    const push = this.enemy.position.clone().sub(this.player.position).normalize();
                    this.enemy.velocity.addScaledVector(push, 7.5);
                }
                this.cameraShake = Math.max(this.cameraShake, 0.32);
                this.showCallout('GUARD!', '#38bdf8', 0.65);
                return;
            } else {
                // Visual feedback for a missed guard attempt so mashing G feels responsive
                const flashPos = this.player.position.clone().add(new THREE.Vector3(0, 1.1, 0));
                this.createBlockEffect(flashPos);
            }
        }

        // Allow X vanish escape with Ki, otherwise stay strictly locked in HIT_STUN
        const xTap = !!this.keys['KeyX'] && !this.xKeyWasDown;
        if (!xTap || this.vanishCooldown > 0 || this.player.ki < 12) {
            this.xKeyWasDown = !!this.keys['KeyX'];
            return;
        }
    } else {
        this.playerGuardEscapeAttempts = 0;
        if (gDown) {
            if (this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE || this.player.state === CharacterState.GUARD) {
                this.player.setState(CharacterState.GUARD);
                return;
            }
        } else if (this.player.state === CharacterState.GUARD) {
            this.player.setState(CharacterState.IDLE);
        }
    }

    // Movement (KeyC handles descend cleanly so Ctrl stays reserved for Special Attacks!)
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const moveVector = new THREE.Vector3();

    if (this.keys['ArrowUp'] || this.keys['KeyW']) moveVector.add(camDir);
    if (this.keys['ArrowDown'] || this.keys['KeyS']) moveVector.sub(camDir);
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) moveVector.sub(camRight);
    if (this.keys['ArrowRight'] || this.keys['KeyD']) moveVector.add(camRight);
    if (this.keys['KeyC']) moveVector.y -= 1;
    if (this.keys['Space']) moveVector.y += 1;

    const xDown = !!this.keys['KeyX'];
    const xJustPressed = xDown && !this.xKeyWasDown;
    this.xKeyWasDown = xDown;

    const shiftDash = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const isMoving = moveVector.lengthSq() > 0;
    const isAttacking = this.player.state >= CharacterState.ATTACK_LIGHT_1 && this.player.state <= CharacterState.ATTACK_HEAVY;
    const canDashState = this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE || this.player.state === CharacterState.DASH || this.player.state === CharacterState.TRANSFORM || isAttacking;
    const surgeSpeed = this.player.isSurgeActive ? 1.16 : 1.0;
    const speedMult = this.player.getCurrentForm().speedMult * surgeSpeed;

    // --- DBZ: KAKAROT 'X' INSTANT VANISH & PERFECT VANISH COUNTER ---
    if (xJustPressed && this.vanishCooldown <= 0 && this.player.state !== CharacterState.DEFEATED && this.player.state !== CharacterState.VICTORY && this.player.state !== CharacterState.BEAM_CLASH) {
        const isEscapingHit = this.player.state === CharacterState.HIT_STUN;
        const enemyDanger = !!this.enemy && (
            (this.enemy.state >= CharacterState.ATTACK_LIGHT_1 && this.enemy.state <= CharacterState.ATTACK_HEAVY) ||
            this.enemy.state === CharacterState.BEAM_PREP ||
            this.enemy.state === CharacterState.BEAM_FIRE ||
            this.enemy.state === CharacterState.SPECIAL_RUSH ||
            this.enemy.state === CharacterState.DRAGON_FIST
        ) && this.player.position.distanceTo(this.enemy.position) < 9.5;

        const kiCost = enemyDanger ? 0 : isEscapingHit ? 9 : 4;
        if (!isEscapingHit || this.player.ki >= kiCost) {
            this.vanishCooldown = 0.28;
            this.player.ki = Math.max(0, this.player.ki - kiCost);
            const vanishDir = enemyDanger ? null : isMoving ? moveVector.clone().normalize() : null;
            this.performVanish(this.player, vanishDir, this.enemy);
            if (enemyDanger) {
                // PERFECT VANISH! Brief slow-mo, Surge boost & crisp counter behind opponent (subtle, no aura bloat!)
                this.slowMoFactor = 0.42;
                this.slowMoTimer = 0.24;
                this.player.surge = Math.min(this.player.maxSurge, this.player.surge + 18);
                this.player.ki = Math.min(this.player.maxKi, this.player.ki + 8);
                this.showCallout('PERFECT VANISH!', '#38bdf8', 0.85);
                this.cameraFovTarget = 64;
                this.cameraShake = Math.max(this.cameraShake, 0.16);
            }
            return;
        }
    }

    // --- MOVEMENT & 'SHIFT' / MOBILE 'R' SUPER FLIGHT DASH ---
    let effectiveMove = isMoving;
    const dashDir = moveVector.clone();
    if (!effectiveMove && shiftDash && this.enemy && !this.enemy.isDead) {
        const toOpp = this.enemy.position.clone().sub(this.player.position);
        if (toOpp.lengthSq() > 4.0) {
            dashDir.copy(toOpp).normalize();
            effectiveMove = true;
        }
    }

    if (effectiveMove && canDashState) {
        dashDir.normalize();
        let speed = 13 * speedMult;
        if (shiftDash) {
            speed = 30 * speedMult;
            // Xenoverse 2 Step/Dash Cancel: cut recovery lag cleanly during late attack frames!
            const canDashCancel = !isAttacking || this.player.frameTimer > 9.5;
            if (canDashCancel) {
                if (this.player.state !== CharacterState.DASH) {
                    this.soundManager.playDash();
                    this.createSonicBoomRing(this.player.position.clone().add(new THREE.Vector3(0, 1.0, 0)), dashDir, this.player.getCurrentForm().auraColor, 1.0);
                }
                this.player.setState(CharacterState.DASH);
                this.cameraFovTarget = 67;
            }
        } else {
            if (!isAttacking) this.player.setState(CharacterState.MOVE);
            this.cameraFovTarget = 60;
        }
        if (isAttacking) speed *= 0.25;
        this.player.velocity.lerp(dashDir.multiplyScalar(speed), isAttacking ? 0.12 : 0.22);
    } else if (this.player.isZBurstDashing && this.enemy && !this.enemy.isDead) {
        const toEnemy = this.enemy.position.clone().sub(this.player.position);
        const dist = toEnemy.length();
        if (dist > 3.2 && dist < 36) {
            this.player.velocity.lerp(toEnemy.normalize().multiplyScalar(38 * speedMult), 0.35);
            this.cameraFovTarget = 70;
        } else {
            this.player.isZBurstDashing = false;
            this.player.setState(CharacterState.IDLE);
            this.cameraFovTarget = 60;
        }
    } else {
        this.cameraFovTarget = 60;
        if ((this.player.state === CharacterState.MOVE || this.player.state === CharacterState.DASH) && !effectiveMove) {
            this.player.setState(CharacterState.IDLE);
        }
    }

    // --- DBZ: KAKAROT MAGNETIC CONSECUTIVE MELEE, BUFFERING & PURSUIT CHASE ---
    const applyMeleeLunge = (attacker: CharacterController, target: CharacterController | null, boost = 22) => {
        if (!target) return;
        const toTarget = new THREE.Vector3().subVectors(target.position, attacker.position);
        const dist = toTarget.length();
        if (dist > 2.3 && dist < 17) {
            toTarget.normalize();
            attacker.velocity.copy(toTarget.multiplyScalar(Math.min(boost * attacker.getCurrentForm().speedMult, dist * 4.4)));
        } else if (dist >= 1.2 && dist <= 2.3) {
            toTarget.y *= 0.8;
            attacker.velocity.lerp(toTarget.normalize().multiplyScalar(5.5), 0.45);
        }
    };

    const stickToTarget = (attacker: CharacterController, target: CharacterController | null) => {
        if (!target || target.isDead) return;
        const toTarget = new THREE.Vector3().subVectors(target.position, attacker.position);
        const dist = toTarget.length();
        const idealDist = 2.25;
        if (dist > idealDist && dist < 11.5) {
            const dir = toTarget.clone().normalize();
            const pull = Math.min(20 * attacker.getCurrentForm().speedMult, (dist - idealDist) * 8.0 + 4.5);
            attacker.velocity.lerp(dir.multiplyScalar(pull), 0.34);
        } else if (dist < 1.35 && dist > 0.05) {
            // Keep crisp striking separation so fighters never overlap inside each other
            const back = toTarget.clone().normalize().multiplyScalar(-5.0);
            back.y = (target.position.y - attacker.position.y) * 3.0;
            attacker.velocity.lerp(back, 0.30);
        } else {
            // Match target verticality smoothly during aerial strings
            attacker.velocity.y = THREE.MathUtils.lerp(attacker.velocity.y, (target.position.y - attacker.position.y) * 4.5, 0.25);
        }
    };

    const ps = this.player.state;
    const pt = this.player.frameTimer;
    if (ps >= CharacterState.ATTACK_LIGHT_1 && ps <= CharacterState.ATTACK_LIGHT_7) {
        stickToTarget(this.player, this.enemy);
    }

    // Hold player steady during the dramatic Z-Vanish DEPART / WAITING intercept beats
    if (this.pendingVanishSeq && (this.pendingVanishSeq.phase === 'DEPART' || this.pendingVanishSeq.phase === 'WAITING')) {
        this.vanishChainPrompt = '';
        this.jBufferTimer = 0;
        return;
    }

    // --- DBZ: KAKAROT 2-STAGE INSTANT TRANSMISSION FOLLOW-UP CHAIN (J -> Slow Depart -> Arrive Ahead & Watch -> Full Power Blow -> J -> Final Blow!) ---
    const enemyDist = this.enemy ? this.player.position.distanceTo(this.enemy.position) : 999;
    const enemyLaunchedFar = !!this.enemy && !this.enemy.isDead && this.enemy.state === CharacterState.KNOCKBACK && enemyDist > 3.6 && enemyDist < 130.0;
    const canVanishChainState =
        ps === CharacterState.IDLE ||
        ps === CharacterState.MOVE ||
        ps === CharacterState.DASH ||
        (ps === CharacterState.ATTACK_FINISHER && pt > 8.5) ||
        (ps === CharacterState.ATTACK_HEAVY && pt > 8.5) ||
        (ps === CharacterState.ATTACK_LIGHT_7 && pt > 9.0);

    if (enemyLaunchedFar && canVanishChainState && !this.pendingVanishSeq && this.vanishChainStage < 2 && this.vanishChainCooldown <= 0) {
        this.vanishChainPrompt = this.vanishChainStage === 0 ? 'VANISH BLOW!' : 'FINAL BLOW!';
    } else {
        this.vanishChainPrompt = '';
    }

    if (enemyLaunchedFar && canVanishChainState && !this.pendingVanishSeq && this.vanishChainStage < 2 && this.vanishChainCooldown <= 0 && this.jBufferTimer > 0) {
        const target = this.enemy!;
        const isFinalStage = this.vanishChainStage === 1;
        const origin = this.player.position.clone();
        const flightDir = target.velocity.lengthSq() > 4
            ? target.velocity.clone().normalize()
            : target.position.clone().sub(origin).normalize();
        const auraCol = this.player.getCurrentForm().auraColor;

        // Lock camera side to whichever side of the flight line the camera is ALREADY on (no jarring 180° flip!)
        const horizFlight = new THREE.Vector3(flightDir.x, 0, flightDir.z);
        if (horizFlight.lengthSq() < 0.001) horizFlight.set(0, 0, 1);
        horizFlight.normalize();
        const perpRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), horizFlight).normalize();
        const camOffset = this.camera.position.clone().sub(origin);
        const camSideSign = camOffset.dot(perpRight) >= 0 ? 1 : -1;

        // Start Beat 1 (DEPART): slow motion telegraph right where you stand BEFORE vanishing across!
        this.spawnAfterimageAt(this.player, origin, 0.72);
        this.createSonicBoomRing(origin.clone().add(new THREE.Vector3(0, 1.05, 0)), flightDir, isFinalStage ? 0xfacc15 : auraCol, 1.55);
        this.soundManager.playVanish();
        this.player.velocity.multiplyScalar(0.2);
        this.player.invulnTimer = 1.2;
        this.showCallout(isFinalStage ? 'FINAL BLOW!' : 'FOLLOW-UP!', isFinalStage ? '#facc15' : '#38bdf8', 0.9);

        this.pendingVanishSeq = {
            stage: isFinalStage ? 2 : 1,
            phase: 'DEPART',
            timer: 0,
            minWait: 0.22,
            maxWait: 0.22,
            approachDir: flightDir.clone(),
            departOrigin: origin,
            camSideSign,
        };
        this.slowMoFactor = 0.34;
        this.slowMoTimer = 1.6;
        this.vanishChainStage = isFinalStage ? 2 : 1;
        this.vanishChainCooldown = isFinalStage ? 1.1 : 0.45;
        this.vanishChainResetTimer = isFinalStage ? 2.6 : 4.2;
        this.cameraFovTarget = isFinalStage ? 64 : 63;
        this.cameraShake = Math.max(this.cameraShake, 0.28);
        this.jBufferTimer = 0;
        this.vanishChainPrompt = '';
        return;
    }

    // Fallback Pursuit Chase Dash when holding Shift (or after Stage 2)
    const canPursuitState =
        ps === CharacterState.IDLE ||
        ps === CharacterState.MOVE ||
        ps === CharacterState.DASH ||
        (ps === CharacterState.ATTACK_FINISHER && pt > 11) ||
        (ps === CharacterState.ATTACK_HEAVY && pt > 11);

    if (enemyLaunchedFar && canPursuitState && this.pursuitCooldown <= 0 && shiftDash) {
        const chaseDir = this.enemy!.position.clone().sub(this.player.position).normalize();
        this.player.velocity.copy(chaseDir.clone().multiplyScalar(44 * speedMult));
        this.player.isZBurstDashing = true;
        this.player.setState(CharacterState.DASH);
        this.soundManager.playDash();
        this.createSonicBoomRing(this.player.position.clone().add(new THREE.Vector3(0, 1.0, 0)), chaseDir, this.player.getCurrentForm().auraColor, 1.45);
        this.cameraFovTarget = 70;
        this.cameraShake = Math.max(this.cameraShake, 0.35);
        this.showCallout('PURSUIT!', '#fde047', 0.65);
        this.pursuitCooldown = 0.55;
        return;
    }

    if (this.jBufferTimer > 0) {
       const s = this.player.state;
       const t = this.player.frameTimer;
       if (s === CharacterState.IDLE || s === CharacterState.MOVE || s === CharacterState.DASH) {
           this.soundManager.playLightAttack();
           this.player.setState(CharacterState.ATTACK_LIGHT_1);
           applyMeleeLunge(this.player, this.enemy, 28);
           this.jBufferTimer = 0;
       } 
       // Tightened buffered Kakarot consecutive chain windows (zero dropped taps!)
       else if (s === CharacterState.ATTACK_LIGHT_1 && t > 6.5) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_2); applyMeleeLunge(this.player, this.enemy, 24); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_2 && t > 6.5) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_3); applyMeleeLunge(this.player, this.enemy, 24); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_3 && t > 7.5) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_4); applyMeleeLunge(this.player, this.enemy, 25); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_4 && t > 8.5) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_5); applyMeleeLunge(this.player, this.enemy, 26); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_5 && t > 11.5) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_6); applyMeleeLunge(this.player, this.enemy, 26); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_6 && t > 9.0) { this.soundManager.playLightAttack(); this.player.setState(CharacterState.ATTACK_LIGHT_7); applyMeleeLunge(this.player, this.enemy, 27); this.jBufferTimer = 0; }
       else if (s === CharacterState.ATTACK_LIGHT_7 && t > 9.5) { this.soundManager.playHeavyAttack(); this.player.setState(CharacterState.ATTACK_FINISHER); applyMeleeLunge(this.player, this.enemy, 30); this.jBufferTimer = 0; }
    }

    if (this.kBufferTimer > 0) {
       if (this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE || this.player.state === CharacterState.DASH || (this.player.state >= CharacterState.ATTACK_LIGHT_1 && this.player.state <= CharacterState.ATTACK_LIGHT_6 && this.player.frameTimer > 6.5)) {
           this.soundManager.playHeavyAttack();
           this.player.setState(CharacterState.ATTACK_HEAVY);
           applyMeleeLunge(this.player, this.enemy, 28);
           this.kBufferTimer = 0;
       }
    }

    // Xenoverse 2 Ki Blast Cancel: fire a Ki blast cleanly from IDLE, MOVE, or late attack recovery!
    const canKiCancel = this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE || (this.player.state >= CharacterState.ATTACK_LIGHT_1 && this.player.state <= CharacterState.ATTACK_LIGHT_7 && this.player.frameTimer > 9.0);
    if (this.keys['KeyU'] && canKiCancel) { this.fireKiBlast(this.player); }

    if (this.keys['KeyL']) {
        if (this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE) {
            this.soundManager.playCharge(); this.player.setState(CharacterState.KI_CHARGE);
        }
    } else if (this.player.state === CharacterState.KI_CHARGE) { this.player.setState(CharacterState.IDLE); }

    if (this.keys['KeyI'] && !ctrlHeld) { this.triggerSpecialSlot(0); }
  }

  public triggerSpecialSlot(slotIndex: number) {
      if (!this.player || !this.enemy || this.paused || this.gameEnded || this.beamClash) return;
      const form = this.player.getCurrentForm();
      const spec = form.specials[slotIndex] || form.special;
      const effectiveCost = this.player.isSurgeActive ? Math.ceil(spec.kiCost * 0.5) : spec.kiCost;
      const allowed = this.player.state === CharacterState.IDLE || this.player.state === CharacterState.MOVE || this.player.state === CharacterState.DASH;
      if (!allowed || this.player.ki < effectiveCost) return;
      this.performSpecialBySpec(this.player, this.enemy, spec, effectiveCost);
  }

  private clampDestToPlayerFrontHemisphere(dest: THREE.Vector3, target: CharacterController, maxHalfAngleRad = Math.PI * 0.30) {
      if (target !== this.player) return;
      const frontX = -this.smoothDirBack.x;
      const frontZ = -this.smoothDirBack.z;
      if (frontX * frontX + frontZ * frontZ < 0.0001) return;
      const frontAngle = Math.atan2(frontX, frontZ);
      const ox = dest.x - target.position.x;
      const oz = dest.z - target.position.z;
      const r = Math.max(2.2, Math.hypot(ox, oz));
      let delta = Math.atan2(ox, oz) - frontAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) > maxHalfAngleRad) {
          delta = Math.sign(delta) * maxHalfAngleRad;
          dest.x = target.position.x + Math.sin(frontAngle + delta) * r;
          dest.z = target.position.z + Math.cos(frontAngle + delta) * r;
      }
  }

  private performVanish(char: CharacterController, dir: THREE.Vector3 | null, target: CharacterController | null) {
      const origin = char.position.clone();
      const dest = origin.clone();

      if (dir && dir.lengthSq() > 0.01) {
          // Crisp tight step-vanish dodge distance (no excessive teleporting!)
          dest.addScaledVector(dir.clone().normalize(), 5.0);
      } else if (target) {
          // Neutral X: tight blink behind opponent if close, otherwise modest step closer
          const toTarget = new THREE.Vector3().subVectors(target.position, origin);
          const dist = toTarget.length();
          if (dist <= 15) {
              const targetFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(target.mesh.quaternion).normalize();
              if (char === this.enemy && target === this.player) {
                  // Flank diagonally front-side so AI vanish strikes stay dramatic without flipping the player to face the camera
                  const side = new THREE.Vector3(-targetFwd.z, 0, targetFwd.x);
                  const sideSign = Math.random() < 0.5 ? 1 : -1;
                  dest.copy(target.position)
                      .addScaledVector(targetFwd, 1.15)
                      .addScaledVector(side, sideSign * 2.35);
                  this.clampDestToPlayerFrontHemisphere(dest, target);
              } else {
                  dest.copy(target.position).addScaledVector(targetFwd, -2.6);
              }
              dest.y = Math.max(dest.y, target.position.y);
          } else {
              dest.addScaledVector(toTarget.normalize(), 6.5);
          }
      } else {
          const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
          dest.addScaledVector(fwd, 5.0);
      }

      // Clamp to arena bounds & keep above terrain
      const MAP_LIMIT = 376;
      const dSq = dest.x * dest.x + dest.z * dest.z;
      if (dSq > MAP_LIMIT * MAP_LIMIT) {
          const ratio = MAP_LIMIT / Math.sqrt(dSq);
          dest.x *= ratio;
          dest.z *= ratio;
      }
      const gY = this.calculateTerrainHeight(dest.x, dest.z);
      if (dest.y < gY) dest.y = gY;

      // Clean, minimal DBZ vanishing step: single subtle faded silhouette at departure, zero aura explosion/rings
      this.spawnSubtleVanishGhost(char, origin);

      // Teleport fighter, brief blink hide, dodge i-frames, face opponent upright
      char.position.copy(dest);
      char.velocity.set(0, 0, 0);
      char.setState(CharacterState.IDLE);
      char.vanishHideTimer = 0.055;
      char.invulnTimer = 0.22;
      char.mesh.position.copy(dest);
      if (target) {
          this.setYawFacing(char, target.position.x, target.position.z);
      }
      this.soundManager.playVanish();
  }

  private setYawFacing(char: CharacterController, toX: number, toZ: number) {
      const dx = toX - char.position.x;
      const dz = toZ - char.position.z;
      if (dx * dx + dz * dz > 0.0001) {
          char.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
      }
  }

  private spawnSubtleVanishGhost(char: CharacterController, pos: THREE.Vector3) {
      if (this.afterimages.length >= 12) {
          const oldest = this.afterimages.shift()!;
          this.afterimageGroup.remove(oldest.group);
          oldest.mat.dispose();
      }
      const mat = new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
      });
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.sharedBoxGeo, mat);
      body.scale.set(0.48, 0.85, 0.28);
      body.position.y = 1.15;
      g.add(body);
      const head = new THREE.Mesh(this.sharedSphereGeo, mat);
      head.position.y = 1.76;
      g.add(head);
      g.position.copy(pos);
      g.quaternion.copy(char.mesh.quaternion);
      this.afterimageGroup.add(g);
      this.afterimages.push({ group: g, mat, life: 0.14, maxLife: 0.14, startOpacity: 0.24 });
  }

  // Smart, Reactive DBZ Rival AI (anti-spam vanish escapes, held guard, Ki-charge punish, knockback chase & difficulty scaling!)
  private handleAI(dt: number) {
      if (!this.player || !this.enemy) return;
      const ai = this.getAiProfile();
      if (this.beamClash) { this.beamClash.enemyScore += ai.clashRate; return; }

      // Pause AI reactions cleanly while player performs their cinematic Z-Vanish intercept
      if (this.pendingVanishSeq) return;

      const p = this.enemy;
      const pl = this.player;
      const dist = p.position.distanceTo(pl.position);
      this.aiModeTimer -= dt;

      // Keep AI magnetically tracking the player during active melee combos so it lands consecutive strings!
      if (p.state >= CharacterState.ATTACK_LIGHT_1 && p.state <= CharacterState.ATTACK_LIGHT_7) {
          const toPl = new THREE.Vector3().subVectors(pl.position, p.position);
          const d = toPl.length();
          if (d > 2.3 && d < 11.5) {
              p.velocity.lerp(toPl.normalize().multiplyScalar(Math.min(20 * p.getCurrentForm().speedMult, (d - 2.2) * 8 + 4)), 0.34);
          } else {
              p.velocity.y = THREE.MathUtils.lerp(p.velocity.y, (pl.position.y - p.position.y) * 4.5, 0.25);
          }
      }

      // Strict Tekken-style HIT_STUN: AI CANNOT attack or teleport-punch while taking hits!
      // Instead, it periodically tries a probabilistic guard escape just like the player pressing G.
      if (p.state === CharacterState.HIT_STUN) {
          if (p.frameTimer > 6 && this.aiGuardEscapeCooldown <= 0) {
              this.aiGuardEscapeCooldown = ai.guardEscapeInterval;
              this.aiGuardEscapeAttempts++;
              const bonus = Math.min(0.22, (this.aiGuardEscapeAttempts - 1) * 0.06);
              if (Math.random() < ai.guardEscapeChance + bonus) {
                  this.aiGuardEscapeAttempts = 0;
                  p.setState(CharacterState.GUARD);
                  p.invulnTimer = 0.16;
                  this.aiGuardHoldTimer = 0.34 + Math.random() * 0.25;
                  this.aiGuardCooldown = 0.85;
                  this.soundManager.playGuard();
                  const bPos = p.position.clone().add(new THREE.Vector3(0, 1.15, 0));
                  this.createBlockEffect(bPos);
                  this.createSonicBoomRing(bPos, new THREE.Vector3(0, 1, 0), 0x93c5fd, 1.15);
                  if (dist < 6.0) {
                      const push = pl.position.clone().sub(p.position).normalize();
                      pl.velocity.addScaledVector(push, 5.5);
                  }
                  this.showCallout('BLOCKED!', '#93c5fd', 0.5);
              }
          }
          return;
      }
      this.aiGuardEscapeAttempts = 0;
      if (p.state === CharacterState.KNOCKBACK) return;
      if (p.state === CharacterState.SPECIAL_RUSH || p.state === CharacterState.SPECIAL_SPHERE_PREP || p.state === CharacterState.SPECIAL_SPHERE_FIRE || p.state === CharacterState.DRAGON_FIST || p.state === CharacterState.BEAM_PREP || p.state === CharacterState.BEAM_FIRE) return;

      // Transform proactively once Ki builds up
      if (p.ki >= 60 && p.currentFormIndex < p.forms.length - 1 && (p.state === CharacterState.IDLE || p.state === CharacterState.MOVE || p.state === CharacterState.KI_CHARGE) && Math.random() < 0.035) {
          this.soundManager.playCharge();
          p.transform();
          this.createSonicBoomRing(p.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), p.getCurrentForm().auraColor, 1.8);
          return;
      }

      // Punish player aggressively if they try to Charge Ki right in front of the bot!
      if (pl.state === CharacterState.KI_CHARGE && p.state !== CharacterState.ATTACK_LIGHT_1) {
          this.aiMode = 'PRESSURE';
          this.aiModeTimer = 0.85;
          if (dist > 14 && p.ki > 28 && Math.random() < ai.specialChance * 1.6) {
              const specs = p.getCurrentForm().specials;
              const spec = specs[0];
              if (spec && p.ki >= spec.kiCost) {
                  this.performSpecialBySpec(p, pl, spec, spec.kiCost);
                  return;
              }
          } else if (dist > 10 && Math.random() < 0.08) {
              this.fireKiBlast(p);
              return;
          }
      }

      // Chase player with Z-Vanish / dash pursuit when AI launches player into KNOCKBACK!
      if (pl.state === CharacterState.KNOCKBACK && dist > 6.5 && dist < 55 && this.aiPursuitCooldown <= 0 && (p.state === CharacterState.IDLE || p.state === CharacterState.MOVE || p.state === CharacterState.DASH || (p.state >= CharacterState.ATTACK_FINISHER && p.state <= CharacterState.ATTACK_HEAVY && p.frameTimer > 12))) {
          if (p.ki >= 12 && Math.random() < (this.difficulty === 'HARD' ? 0.08 : this.difficulty === 'NORMAL' ? 0.045 : 0.02)) {
              p.ki -= 10;
              this.aiPursuitCooldown = 2.6;
              this.performVanish(p, null, pl);
              this.soundManager.playHeavyAttack();
              p.setState(CharacterState.ATTACK_HEAVY);
              return;
          }
          const chaseDir = pl.position.clone().sub(p.position).normalize();
          p.velocity.lerp(chaseDir.multiplyScalar(34 * p.getCurrentForm().speedMult), 0.25);
          p.setState(CharacterState.DASH);
          return;
      }

      // Fair defensive reactions ONLY when neutral (IDLE/MOVE/DASH) — never interrupts player mid-combo!
      const playerAttacking = (pl.state >= CharacterState.ATTACK_LIGHT_1 && pl.state <= CharacterState.ATTACK_HEAVY) || pl.state === CharacterState.BEAM_FIRE || pl.state === CharacterState.SPECIAL_RUSH;
      const aiIsNeutral = p.state === CharacterState.IDLE || p.state === CharacterState.MOVE || p.state === CharacterState.DASH;
      if (playerAttacking && aiIsNeutral) {
          if (dist < 7.0 && this.aiVanishCooldown <= 0 && p.ki >= 12 && Math.random() < ai.vanishDodgeChance) {
              p.ki -= 12;
              this.aiVanishCooldown = ai.vanishCooldown + Math.random() * 0.7;
              this.performVanish(p, null, pl);
              // Land in neutral stance rather than instant frame-0 attack!
              this.aiMode = 'CIRCLE';
              this.aiModeTimer = 0.35;
              return;
          }
          if (dist < 6.4 && this.aiGuardCooldown <= 0 && Math.random() < ai.guardChance) {
              p.setState(CharacterState.GUARD);
              this.aiGuardHoldTimer = 0.32 + Math.random() * 0.32;
              this.aiGuardCooldown = 0.75;
              return;
          }
      } else if (p.state === CharacterState.GUARD) {
          // Hold guard cleanly while under pressure, release cleanly once player stops swinging
          if (playerAttacking && this.aiGuardHoldTimer > 0) {
              return;
          }
          p.setState(CharacterState.IDLE);
          if (!playerAttacking && dist < 6.0 && Math.random() < 0.45) {
              this.soundManager.playLightAttack();
              p.setState(CharacterState.ATTACK_LIGHT_1);
              p.velocity.copy(pl.position.clone().sub(p.position).normalize().multiplyScalar(20));
          } else {
              this.aiMode = 'CIRCLE';
              this.aiModeTimer = 0.32;
          }
          return;
      }

      // Stop charging if player closes in or Ki is healthy
      if (p.state === CharacterState.KI_CHARGE) {
          if (dist < 16 || p.ki >= 80 || Math.random() < 0.03) p.setState(CharacterState.IDLE);
          return;
      }

      // Chain full consecutive martial-arts combos up to difficulty-scaled aiComboCap!
      const s = p.state; const t = p.frameTimer;
      const chainThreshold =
        s === CharacterState.ATTACK_LIGHT_5 ? 12.5 :
        s === CharacterState.ATTACK_LIGHT_6 ? 10.0 :
        s === CharacterState.ATTACK_LIGHT_7 ? 10.5 :
        s === CharacterState.ATTACK_LIGHT_4 ? 9.5 :
        s === CharacterState.ATTACK_LIGHT_3 ? 8.5 : 7.5;

      if (s >= CharacterState.ATTACK_LIGHT_1 && s < CharacterState.ATTACK_FINISHER && t > chainThreshold) {
          const hitNum = s - CharacterState.ATTACK_LIGHT_1 + 1;
          if (dist < 7.0 && hitNum < this.aiComboCap && Math.random() < ai.chainChance) {
              if (hitNum >= 4 && Math.random() < 0.25) {
                  p.unblockableTelegraph = 0.42;
                  this.soundManager.playHeavyAttack();
                  p.setState(CharacterState.ATTACK_HEAVY);
                  this.createSonicBoomRing(p.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), 0xff2222, 1.4);
              } else {
                  const next = s + 1;
                  if (next === CharacterState.ATTACK_FINISHER) {
                      p.unblockableTelegraph = 0.42;
                      this.soundManager.playHeavyAttack();
                  } else this.soundManager.playLightAttack();
                  p.setState(next);
              }
              const toPl = new THREE.Vector3().subVectors(pl.position, p.position).normalize();
              p.velocity.copy(toPl.multiplyScalar(22));
          } else {
              // Mix in a tight strafe reset or Ki blast cancel instead of standing still!
              this.aiMode = Math.random() < 0.65 ? 'PRESSURE' : 'CIRCLE';
              this.aiModeTimer = ai.pauseMin + Math.random() * ai.pauseSpan;
              this.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
          }
          return;
      }

      // Tight dynamic combat pacing (no sleepy idling!)
      if (this.aiModeTimer <= 0) {
          const roll = Math.random();
          if (dist > 14) {
              this.aiMode = roll < 0.66 ? 'PRESSURE' : roll < 0.88 ? 'POKE' : 'CIRCLE';
          } else if (dist > 7) {
              this.aiMode = roll < 0.64 ? 'PRESSURE' : roll < 0.85 ? 'CIRCLE' : 'POKE';
          } else {
              this.aiMode = roll < 0.72 ? 'PRESSURE' : roll < 0.90 ? 'CIRCLE' : 'RECOVER';
          }
          this.aiModeTimer = ai.pauseMin + Math.random() * ai.pauseSpan;
          this.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
          this.aiComboCap = ai.comboMin + Math.floor(Math.random() * ai.comboSpan);
      }

      if (p.state === CharacterState.IDLE || p.state === CharacterState.MOVE || p.state === CharacterState.DASH) {
          const dirToPlayer = new THREE.Vector3().subVectors(pl.position, p.position).normalize();
          const right = new THREE.Vector3().crossVectors(dirToPlayer, new THREE.Vector3(0, 1, 0)).normalize();

          if (this.aiMode === 'RECOVER') {
              p.velocity.lerp(dirToPlayer.clone().multiplyScalar(-11).addScaledVector(right, 10 * this.aiStrafeDir), 0.18);
              p.setState(CharacterState.MOVE);
              if (p.ki < 45 && dist > 14 && Math.random() < 0.08) {
                  this.soundManager.playCharge();
                  p.setState(CharacterState.KI_CHARGE);
              }
              return;
          }
          if (this.aiMode === 'CIRCLE') {
              const strafe = right.multiplyScalar(15 * this.aiStrafeDir);
              if (dist > 11) strafe.addScaledVector(dirToPlayer, 10);
              else if (dist < 5.5) strafe.addScaledVector(dirToPlayer, -6);
              p.velocity.lerp(strafe, 0.18);
              p.setState(CharacterState.MOVE);
              if (p.ki < 45 && dist > 16 && Math.random() < 0.06) {
                  this.soundManager.playCharge();
                  p.setState(CharacterState.KI_CHARGE);
              }
              return;
          }
          if (this.aiMode === 'POKE') {
              if (p.ki > 28 && Math.random() < ai.specialChance) {
                  const specs = p.getCurrentForm().specials;
                  const slot = Math.floor(Math.random() * Math.min(3, specs.length));
                  const spec = specs[slot];
                  if (spec && p.ki >= spec.kiCost) {
                      p.unblockableTelegraph = 0.48;
                      this.createSonicBoomRing(p.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), 0xff2222, 1.6);
                      this.performSpecialBySpec(p, pl, spec, spec.kiCost);
                      this.aiMode = 'CIRCLE';
                      this.aiModeTimer = 1.1;
                      return;
                  }
              }
              if (Math.random() < 0.055) this.fireKiBlast(p);
              else {
                  p.velocity.lerp(right.multiplyScalar(12 * this.aiStrafeDir), 0.16);
                  p.setState(CharacterState.MOVE);
              }
              return;
          }

          // PRESSURE mode: high-speed DBZ dash-in & fierce close-quarters exchange!
          if (dist > 12) {
              if (p.state !== CharacterState.DASH) {
                  this.soundManager.playDash();
                  this.createSonicBoomRing(p.position.clone().add(new THREE.Vector3(0, 1.0, 0)), dirToPlayer, p.getCurrentForm().auraColor, 1.0);
              }
              p.velocity.lerp(dirToPlayer.multiplyScalar(30 * p.getCurrentForm().speedMult), 0.24);
              p.setState(CharacterState.DASH);
          } else if (dist > 5.2) {
              p.velocity.lerp(dirToPlayer.multiplyScalar(18 * p.getCurrentForm().speedMult), 0.22);
              p.setState(CharacterState.MOVE);
          } else {
              const r = Math.random();
              if (r < ai.attackChance) {
                  this.soundManager.playLightAttack();
                  p.setState(CharacterState.ATTACK_LIGHT_1);
                  if (dist > 2.2) {
                      p.velocity.copy(dirToPlayer.multiplyScalar(22));
                  }
              } else if (r < ai.attackChance + ai.heavyChance) {
                  p.unblockableTelegraph = 0.42;
                  this.soundManager.playHeavyAttack();
                  p.setState(CharacterState.ATTACK_HEAVY);
                  this.createSonicBoomRing(p.position.clone().add(new THREE.Vector3(0, 1.1, 0)), new THREE.Vector3(0, 1, 0), 0xff2222, 1.4);
              } else if (p.ki >= 35 && r < ai.attackChance + ai.heavyChance + ai.specialChance * 0.5) {
                  const specs = p.getCurrentForm().specials;
                  const rushSpec = specs.find(sp => sp.kind === 'RUSH') || specs[0];
                  if (rushSpec && p.ki >= rushSpec.kiCost) {
                      this.performSpecialBySpec(p, pl, rushSpec, rushSpec.kiCost);
                  }
              }
          }
      }
  }

  private resolveFighterSeparation() {
      if (!this.player || !this.enemy || this.beamClash) return;
      const p = this.player;
      const e = this.enemy;
      if (p.isDead || e.isDead) return;

      const pScale = p.mesh.scale.x || 1;
      const eScale = e.mesh.scale.x || 1;
      const vertLimit = Math.max(2.15, (pScale + eScale) * 1.1);
      if (Math.abs(p.position.y - e.position.y) > vertLimit) return;

      const dx = e.position.x - p.position.x;
      const dz = e.position.z - p.position.z;
      const distSq = dx * dx + dz * dz;
      const minDist = Math.max(1.85, (pScale + eScale) * 0.92);
      if (distSq >= minDist * minDist) return;

      const dist = Math.sqrt(distSq);
      let nx: number;
      let nz: number;
      if (dist > 0.001) {
          nx = dx / dist;
          nz = dz / dist;
      } else {
          // Exact overlap fallback: push opponent toward player's front so they never pop out behind the camera
          const fx = -this.smoothDirBack.x;
          const fz = -this.smoothDirBack.z;
          const fl = Math.hypot(fx, fz);
          nx = fl > 0.001 ? fx / fl : 0;
          nz = fl > 0.001 ? fz / fl : -1;
      }

      const overlap = minDist - dist;
      const isStationaryState = (s: CharacterState) =>
          s === CharacterState.HIT_STUN ||
          s === CharacterState.GUARD ||
          s === CharacterState.BEAM_PREP ||
          s === CharacterState.BEAM_FIRE ||
          s === CharacterState.KI_CHARGE;
      const pAnchored = isStationaryState(p.state);
      const eAnchored = isStationaryState(e.state);

      let pShare = 0.5;
      let eShare = 0.5;
      if (pAnchored && !eAnchored) {
          pShare = 0.0;
          eShare = 1.0;
      } else if (eAnchored && !pAnchored) {
          pShare = 1.0;
          eShare = 0.0;
      }

      p.position.x -= nx * overlap * pShare;
      p.position.z -= nz * overlap * pShare;
      e.position.x += nx * overlap * eShare;
      e.position.z += nz * overlap * eShare;

      // Cancel inward relative horizontal velocity so neither fighter drills through the other
      const relVx = e.velocity.x - p.velocity.x;
      const relVz = e.velocity.z - p.velocity.z;
      const inward = relVx * nx + relVz * nz;
      if (inward < 0) {
          p.velocity.x += nx * inward * pShare;
          p.velocity.z += nz * inward * pShare;
          e.velocity.x -= nx * inward * eShare;
          e.velocity.z -= nz * inward * eShare;
      }

      // Keep grounded fighters above slopes after lateral push and sync meshes immediately
      if (p.isGrounded) {
          const pg = this.calculateTerrainHeight(p.position.x, p.position.z);
          if (p.position.y < pg) p.position.y = pg;
      }
      if (e.isGrounded) {
          const eg = this.calculateTerrainHeight(e.position.x, e.position.z);
          if (e.position.y < eg) e.position.y = eg;
      }
      p.mesh.position.copy(p.position);
      e.mesh.position.copy(e.position);
  }

  private checkEnvironmentCollisions(dt: number) {
      if (!this.player || !this.enemy) return;
      const fighters: { c: CharacterController; isP: boolean }[] = [
          { c: this.player, isP: true },
          { c: this.enemy, isP: false },
      ];
      for (const { c, isP } of fighters) {
          for (let i = 0; i < this.obstacles.length; i++) {
              const obs = this.obstacles[i];
              if (obs.destroyed) continue;
              // Allow fighters to fly cleanly OVER shorter trees, boulders, cars, and pillars
              if (c.position.y > obs.position.y + obs.height + 0.35) continue;
              const dx = c.position.x - obs.position.x;
              const dz = c.position.z - obs.position.z;
              const distSq = dx * dx + dz * dz;
              const minDist = obs.radius + 1.05;
              if (distSq < minDist * minDist) {
                  const dist = Math.sqrt(distSq);
                  const nx = dist > 0.0001 ? dx / dist : 1;
                  const nz = dist > 0.0001 ? dz / dist : 0;
                  const overlap = minDist - dist;
                  c.position.x += nx * overlap;
                  c.position.z += nz * overlap;
                  const horizSpeed = Math.hypot(c.velocity.x, c.velocity.z);
                  const vDot = c.velocity.x * nx + c.velocity.z * nz;

                  const isKnockbackHit = (c.state === CharacterState.KNOCKBACK || c.state === CharacterState.HIT_STUN) && horizSpeed > 14 && vDot < -6;
                  const cooldown = isP ? this.playerWallCooldown : this.enemyWallCooldown;

                  if (isKnockbackHit && cooldown <= 0) {
                      if (isP) this.playerWallCooldown = 0.28;
                      else this.enemyWallCooldown = 0.28;
                      const hitDmg = Math.min(200, Math.max(40, horizSpeed * 2.2));
                      const impactPt = new THREE.Vector3(
                          obs.position.x + nx * obs.radius,
                          Math.max(obs.position.y + 0.8, Math.min(obs.position.y + obs.height, c.position.y + 1.1)),
                          obs.position.z + nz * obs.radius
                      );
                      const wasDestroyed = this.damageObstacle(obs, hitDmg, impactPt);
                      // Bonus wall-splat damage & punchy rebound
                      const wallDmg = wasDestroyed ? 10 : 14;
                      c.health = Math.max(1, c.health - wallDmg);
                      this.cameraShake = Math.max(this.cameraShake, wasDestroyed ? 1.55 : 1.05);
                      this.soundManager.playHit(true);
                      this.spawnDebrisBurst(impactPt, obs.material, obs.color, wasDestroyed ? 16 : 8, 1.15);
                      this.spawnDustRing(impactPt, obs.material === 'WOOD' ? 0xc2b28f : 0xd6cfc2, wasDestroyed ? 5.2 : 3.2);
                      if (wasDestroyed) {
                          // Blast right through smaller shattered props with damped momentum!
                          c.velocity.x *= 0.62;
                          c.velocity.z *= 0.62;
                      } else {
                          // Crisp rebound off solid cliffs/pillars
                          c.velocity.x -= nx * vDot * 1.48;
                          c.velocity.z -= nz * vDot * 1.48;
                          c.velocity.y = Math.max(c.velocity.y, 4.2);
                      }
                  } else if (vDot < 0) {
                      c.velocity.x -= nx * vDot;
                      c.velocity.z -= nz * vDot;
                  }
              }
          }
          // Safety fallback for any unregistered mountain entries
          if (this.obstacles.length === 0) {
              this.mountains.forEach(m => {
                  const dx = c.position.x - m.position.x;
                  const dz = c.position.z - m.position.z;
                  const distSq = dx * dx + dz * dz;
                  const minDist = m.radius + 1.0;
                  if (distSq < minDist * minDist) {
                      const dist = Math.sqrt(distSq);
                      const nx = dist > 0.0001 ? dx / dist : 1;
                      const nz = dist > 0.0001 ? dz / dist : 0;
                      const overlap = minDist - dist;
                      c.position.x += nx * overlap;
                      c.position.z += nz * overlap;
                      const vDot = c.velocity.x * nx + c.velocity.z * nz;
                      if (vDot < 0) {
                          c.velocity.x -= nx * vDot;
                          c.velocity.z -= nz * vDot;
                      }
                  }
              });
          }
      }
      void dt;
  }
  
  private fireKiBlast(char: CharacterController) {
      if (char.ki < 2) return;
      char.ki -= 2;
      char.setState(CharacterState.KI_BLAST);
      this.soundManager.playLightAttack();
      const target = char === this.player ? this.enemy : this.player;
      const spawnPos = char.position.clone(); spawnPos.y += 1.28;
      let aimDir = new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
      if (target && !target.isDead) {
          const toTarget = new THREE.Vector3(
              target.position.x - spawnPos.x,
              (target.position.y + 1.15) - spawnPos.y,
              target.position.z - spawnPos.z
          );
          if (toTarget.lengthSq() > 0.01) {
              aimDir = toTarget.normalize();
          }
      }
      spawnPos.addScaledVector(aimDir, 1.05);
      const geo = new THREE.SphereGeometry(0.32, 10, 10);
      const mat = new THREE.MeshBasicMaterial({ color: char.getCurrentForm().auraColor }); 
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(spawnPos);
      this.projectileGroup.add(mesh);
      this.projectiles.push({
          mesh,
          velocity: aimDir.clone().multiplyScalar(42),
          owner: char,
          life: 2.2,
          damage: 9,
          radius: 1.75,
          homingStrength: 2.6,
      });
  }

  private updateProjectiles(dt: number) {
      if (!this.player || !this.enemy) return;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const p = this.projectiles[i];
          const target = p.owner === this.player ? this.enemy : this.player;
          if (p.homingStrength && target) {
              const toT = target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(p.mesh.position).normalize();
              const spd = p.velocity.length();
              p.velocity.lerp(toT.multiplyScalar(spd), p.homingStrength * dt).normalize().multiplyScalar(spd);
          }
          p.mesh.position.addScaledVector(p.velocity, dt);
          if (p.isSphereSpecial) {
              p.mesh.rotation.y += dt * 4.5;
              p.mesh.rotation.x += dt * 2.1;
          }
          p.life -= dt;
          const hitRadius = p.radius ?? 1.5;
          if (p.mesh.position.distanceTo(target.position.clone().add(new THREE.Vector3(0, 1.0, 0))) < hitRadius && target.invulnTimer <= 0) {
              const aiScale = p.owner === this.enemy ? this.getAiDamageScale() : 1.0;
              const dmg = p.damage * aiScale * 0.62;
              const kbDir = p.velocity.clone().normalize().multiplyScalar(p.isSphereSpecial ? 44 : 0.6);
              if (p.isSphereSpecial) kbDir.y += 5.5;
              target.takeDamage(dmg, kbDir, p.isSphereSpecial ? 56 : 10);
              if (target.state === CharacterState.GUARD) {
                  this.soundManager.playGuard();
                  this.createBlockEffect(p.mesh.position);
                  target.surge = Math.min(target.maxSurge, target.surge + (p.isSphereSpecial ? 10 : 4));
              } else {
                  this.soundManager.playHit(!!p.isSphereSpecial);
                  if (p.isSphereSpecial) {
                      this.createMassiveExplosion(p.mesh.position, p.colorMain ?? 0x38bdf8);
                      this.cameraShake = Math.max(this.cameraShake, 1.85);
                      this.hitstopTimer = Math.max(this.hitstopTimer, 0.09);
                  } else {
                      this.createImpactEffect(p.mesh.position);
                  }
              }
              this.projectileGroup.remove(p.mesh); this.projectiles.splice(i, 1); continue;
          }
          // Check solid/destructible obstacle hits (spheres obliterate props in one shot!)
          let hitObs = false;
          for (let j = 0; j < this.obstacles.length; j++) {
              const obs = this.obstacles[j];
              if (obs.destroyed) continue;
              const py = p.mesh.position.y;
              if (py < obs.position.y - 0.5 || py > obs.position.y + obs.height + hitRadius * 0.6) continue;
              const dx = p.mesh.position.x - obs.position.x;
              const dz = p.mesh.position.z - obs.position.z;
              const rSum = obs.radius + (p.isSphereSpecial ? hitRadius * 0.9 : 0.7);
              if (dx * dx + dz * dz < rSum * rSum) {
                  this.damageObstacle(obs, p.isSphereSpecial ? 999 : 28, p.mesh.position);
                  if (p.isSphereSpecial) {
                      this.createMassiveExplosion(p.mesh.position, p.colorMain ?? 0x38bdf8);
                      this.cameraShake = Math.max(this.cameraShake, 1.75);
                      this.spawnDebrisBurst(p.mesh.position, obs.material, obs.color, 18, 1.45);
                      this.spawnDustRing(p.mesh.position, 0xd8cfc0, 6.0);
                  } else {
                      this.createImpactEffect(p.mesh.position, p.colorMain ?? 0xffe033, false);
                      this.spawnDebrisBurst(p.mesh.position, obs.material, obs.color, 4, 0.65);
                  }
                  hitObs = true;
                  break;
              }
          }
          if (hitObs) {
              this.projectileGroup.remove(p.mesh); this.projectiles.splice(i, 1); continue;
          }
          if (p.life <= 0) {
              if (p.isSphereSpecial) this.createMassiveExplosion(p.mesh.position, p.colorMain ?? 0x38bdf8);
              this.projectileGroup.remove(p.mesh); this.projectiles.splice(i, 1);
          }
      }
  }

  private scheduleSpecial(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
          this.activeSpecialTimeout = this.activeSpecialTimeout.filter(x => x !== id);
          fn();
      }, ms);
      this.activeSpecialTimeout.push(id);
  }

  private scheduleSpecialInterval(fn: () => void, everyMs: number, stopAfterMs: number) {
      const id = window.setInterval(fn, Math.max(16, everyMs));
      this.activeSpecialIntervals.push(id);
      this.scheduleSpecial(() => {
          clearInterval(id);
          this.activeSpecialIntervals = this.activeSpecialIntervals.filter(x => x !== id);
      }, Math.max(everyMs, stopAfterMs));
  }

  private performSpecialBySpec(char: CharacterController, target: CharacterController | null, special: SpecialAttack, kiCost: number) {
      char.ki = Math.max(0, char.ki - kiCost);
      char.activeSpecial = special;
      const animStyle: SpecialAnimStyle = char.resolveSpecialStyle(special);
      char.activeSpecialStyle = animStyle;
      char.activeSpecialElapsedMs = 0;
      char.activeSpecialPhase = 'PREP';
      if (char === this.player) {
          this.showCallout(`${special.name.toUpperCase()}!`, `#${special.colorMain.toString(16).padStart(6, '0')}`, 1.25);
      }

      // Dispatch separately coded unique animation for all 249 attacks!
      const uniqueDef = getUniqueAttack(special.name, char.style);
      if (uniqueDef) {
          const isPlayer = char === this.player;
          const aiScale = isPlayer ? 1.0 : this.getAiDamageScale();
          const form = char.getCurrentForm();
          const dmgScale = form.damageMult * aiScale;
          const chargeMs = char.isSurgeActive
              ? Math.max(120, Math.round(uniqueDef.chargeMs * 0.65))
              : uniqueDef.chargeMs;
          const totalDur = Math.max(chargeMs + 220, uniqueDef.durationMs);

          // Set initial character state & phase from tag
          if (uniqueDef.tag === 'BEAM' || uniqueDef.tag === 'SNIPE') {
              char.setState(CharacterState.BEAM_PREP);
              char.activeSpecialPhase = 'PREP';
              this.scheduleSpecial(() => {
                  if (!char.isDead && char.activeSpecial === special && char.state !== CharacterState.IDLE && char.state !== CharacterState.BEAM_CLASH) {
                      char.activeSpecialPhase = 'EXEC';
                  }
              }, chargeMs);
          } else if (uniqueDef.tag === 'SPHERE' || uniqueDef.tag === 'BURST' || uniqueDef.tag === 'VOLLEY') {
              char.setState(CharacterState.SPECIAL_SPHERE_PREP);
              char.activeSpecialPhase = 'PREP';
              if (uniqueDef.tag === 'BURST') {
                  char.invulnTimer = Math.max(char.invulnTimer, totalDur / 1000 + 0.15);
              }
              this.scheduleSpecial(() => {
                  if (!char.isDead && char.activeSpecial === special && char.state === CharacterState.SPECIAL_SPHERE_PREP) {
                      char.setState(CharacterState.SPECIAL_SPHERE_FIRE);
                      char.activeSpecialPhase = 'EXEC';
                  }
              }, chargeMs);
          } else if (uniqueDef.tag === 'BLADE' || uniqueDef.tag === 'DRAGON') {
              char.setState(CharacterState.DRAGON_FIST);
              char.activeSpecialPhase = 'EXEC';
              char.invulnTimer = Math.max(char.invulnTimer, totalDur / 1000 + 0.12);
          } else {
              char.setState(CharacterState.SPECIAL_RUSH);
              char.activeSpecialPhase = 'EXEC';
              char.invulnTimer = Math.max(char.invulnTimer, totalDur / 1000 + 0.12);
          }

          const aimDir = (from?: THREE.Vector3): THREE.Vector3 => {
              const origin = from ? from.clone() : char.position.clone().add(new THREE.Vector3(0, 1.2, 0));
              if (target && !target.isDead) {
                  const toT = target.position.clone().add(new THREE.Vector3(0, 1.15, 0)).sub(origin);
                  if (toT.lengthSq() > 0.0001) return toT.normalize();
              }
              return new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
          };

          const execCtx: ExecContext = {
              char,
              target,
              special,
              dmgScale,
              isPlayer,
              chargeMs,
              schedule: (fn, ms) => this.scheduleSpecial(fn, ms),
              scheduleInterval: (fn, everyMs, stopAfterMs) => this.scheduleSpecialInterval(fn, everyMs, stopAfterMs),
              fxGroup: this.specialFxGroup,
              projectileGroup: this.projectileGroup,
              particles: this.particles,
              spawnProjectile: (opts) => {
                  opts.mesh.position.copy(opts.pos);
                  this.projectileGroup.add(opts.mesh);
                  this.projectiles.push({
                      mesh: opts.mesh,
                      velocity: opts.vel.clone(),
                      owner: char,
                      life: opts.life ?? 2.6,
                      damage: opts.damage * form.damageMult,
                      radius: opts.radius ?? 1.9,
                      isSphereSpecial: opts.isSphere,
                      homingStrength: opts.homing,
                      colorMain: opts.colorMain ?? special.colorMain,
                  });
              },
              registerChargingSphere: (group, offset, durationSec, growScale) => {
                  group.userData.offset = offset.clone();
                  group.userData.growScale = growScale;
                  this.specialFxGroup.add(group);
                  this.chargingSpheres.push({
                      group,
                      owner: char,
                      special,
                      elapsed: 0,
                      duration: Math.max(0.08, durationSec),
                  });
              },
              removeChargingSphere: (group) => {
                  this.chargingSpheres = this.chargingSpheres.filter(s => s.group !== group);
                  this.specialFxGroup.remove(group);
              },
              attachBeam: (group, yOffset, durationMs, zOffset = 1.55) => {
                  if (char.beamMesh) {
                      char.mesh.remove(char.beamMesh);
                      char.beamMesh = null;
                  }
                  this.aimBeamGroupAtTarget(group, char, target, yOffset, zOffset);
                  group.userData.isCustomBeam = true;
                  char.mesh.add(group);
                  char.beamMesh = group;
                  char.setState(CharacterState.BEAM_FIRE);
                  char.activeSpecialPhase = 'EXEC';
                  this.soundManager.playBeamFire();
                  this.scheduleSpecial(() => {
                      if (this.beamClash || char.state === CharacterState.BEAM_CLASH) return;
                      if (char.beamMesh === group) {
                          char.mesh.remove(group);
                          char.beamMesh = null;
                      }
                      if (char.state === CharacterState.BEAM_FIRE) {
                          char.setState(CharacterState.IDLE);
                      }
                      this.cameraFovTarget = 60;
                  }, Math.max(180, durationMs));
              },
              registerFX: (obj, lifeSec, updateFn) => {
                  this.specialFxGroup.add(obj);
                  this.customFX.push({
                      obj,
                      age: 0,
                      life: Math.max(0.08, lifeSec),
                      updateFn,
                  });
              },
              callout: (text, colorHex, scale) => {
                  if (isPlayer) this.showCallout(text, colorHex, scale ?? 1.2);
              },
              soundCharge: () => this.soundManager.playCharge(),
              soundBeam: () => this.soundManager.playBeamFire(),
              soundHeavy: () => this.soundManager.playHeavyAttack(),
              soundLight: () => this.soundManager.playLightAttack(),
              soundHit: (heavy = false) => this.soundManager.playHit(heavy),
              soundVanish: () => this.soundManager.playVanish(),
              shake: (amount) => {
                  if (this.cameraShakeEnabled) this.cameraShake = Math.max(this.cameraShake, amount);
              },
              fov: (val) => { this.cameraFovTarget = val; },
              hitstop: (sec) => { this.hitstopTimer = Math.max(this.hitstopTimer, sec); },
              slowMo: (factor, sec) => { this.slowMoFactor = factor; this.slowMoTimer = Math.max(this.slowMoTimer, sec); },
              afterimage: (c) => this.spawnAfterimage(c),
              vanishBurst: (pos, dir, colorHex) => this.createVanishBurst(pos, dir, colorHex),
              sonicRing: (pos, dir, colorHex, scale = 1.0) => this.createSonicBoomRing(pos, dir, colorHex, scale),
              impact: (pos, colorHex = 0xffff55, heavy = false) => this.createImpactEffect(pos, colorHex, heavy),
              explosion: (pos, colorHex) => this.createMassiveExplosion(pos, colorHex),
              aimDir,
              snapToTarget: (distBack, heightOffset = 0, angleOffsetRad = 0, trailColor) => {
                  if (!target || target.isDead) return;
                  const dir = target.position.clone().sub(char.position);
                  dir.y = 0;
                  if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
                  else dir.normalize();
                  if (angleOffsetRad !== 0) {
                      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffsetRad);
                  }
                  const oldPos = char.position.clone().add(new THREE.Vector3(0, 1.0, 0));
                  this.spawnAfterimage(char);
                  this.createVanishBurst(oldPos, dir, trailColor ?? special.colorMain);
                  const dest = target.position.clone().addScaledVector(dir, distBack);
                  // Keep enemy rush teleports in front-left/right/center of the player so the camera never shows the player's front face
                  this.clampDestToPlayerFrontHemisphere(dest, target);
                  dest.y = Math.max(this.calculateTerrainHeight(dest.x, dest.z), target.position.y + heightOffset);
                  char.position.copy(dest);
                  char.velocity.set(0, 0, 0);
                  char.mesh.position.copy(char.position);
                  const lookP = target.position.clone();
                  lookP.y = char.position.y;
                  char.mesh.lookAt(lookP);
                  this.createVanishBurst(char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), dir.clone().negate(), trailColor ?? special.colorMain);
              },
              dealDamage: (rawDamage, kbVec, hitStunFrames, addCombo = true, addSurge = 4) => {
                  if (!target || target.isDead) return;
                  const dmg = rawDamage * 0.62 * dmgScale;
                  target.takeDamage(dmg, kbVec.clone(), hitStunFrames);
                  if (addCombo) char.comboCounter++;
                  if (addSurge > 0) {
                      char.surge = Math.min(char.maxSurge, char.surge + addSurge);
                      target.surge = Math.min(target.maxSurge, target.surge + addSurge * 0.5);
                  }
              },
          };

          uniqueDef.execute(execCtx);

          // Safety cleanup guarantee so no special ever freezes a fighter in place
          this.scheduleSpecial(() => {
              if (char.activeSpecial !== special || char.state === CharacterState.BEAM_CLASH) return;
              if (
                  char.state === CharacterState.BEAM_PREP ||
                  char.state === CharacterState.BEAM_FIRE ||
                  char.state === CharacterState.SPECIAL_RUSH ||
                  char.state === CharacterState.SPECIAL_SPHERE_PREP ||
                  char.state === CharacterState.SPECIAL_SPHERE_FIRE ||
                  char.state === CharacterState.DRAGON_FIST
              ) {
                  char.setState(CharacterState.IDLE);
                  this.cameraFovTarget = 60;
              }
              if (this.beamClash) return;
              if (char.beamMesh) {
                  char.mesh.remove(char.beamMesh);
                  char.beamMesh = null;
              }
              char.attachEnergyWeapon(null);
          }, totalDur + 180);

          return;
      }

      // Fallback legacy dispatch (only reached if an attack name were ever absent from registry)
      switch (animStyle) {
          case 'DEATH_BEAM':
              this.performDeathBeam(char, target, special);
              return;
          case 'HELLZONE_GRENADE':
              this.performHellzoneGrenade(char, target, special);
              return;
          case 'FINAL_EXPLOSION':
              this.performFinalExplosion(char, target, special);
              return;
          case 'SPIRIT_SWORD':
              this.performSpiritSword(char, target, special);
              return;
          case 'DIVINE_LASSO':
              this.performDivineLasso(char, target, special);
              return;
          case 'TIME_SKIP':
              this.performTimeSkip(char, target, special);
              return;
          case 'SOARING_FIST':
              this.performSoaringFist(char, target, special);
              return;
          case 'METEOR_BLOW':
              this.performMeteorBlow(char, target, special);
              return;
          case 'DRAGON_FIST':
              this.performDragonFist(char, target, special);
              return;
          case 'SPIRIT_BOMB':
          case 'BIG_BANG':
          case 'DEATH_BALL':
          case 'STARDUST_BREAKER':
          case 'HAKAI_DESTRUCTION':
          case 'SUPERNOVA_LANCE':
              this.performSphereSpecial(char, target, special, animStyle);
              return;
          default:
              this.performBeamSpecial(char, target, special, animStyle);
              return;
      }
  }

  private performBeamSpecial(char: CharacterController, target: CharacterController | null, special: SpecialAttack, animStyle: SpecialAnimStyle) {
      char.setState(CharacterState.BEAM_PREP);
      this.soundManager.playCharge();
      this.cameraFovTarget = animStyle === 'FINAL_FLASH' ? 52 : 55;

      // Bespoke charge orbs positioned to match each character's real hand pose!
      const chargeOrbs: THREE.Mesh[] = [];
      const orbScale = Math.min(1.45, special.scale);
      const addChargeOrb = (x: number, y: number, z: number, rScale: number, col = special.colorMain) => {
          const geo = new THREE.SphereGeometry(rScale * orbScale, 16, 16);
          const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
          const orb = new THREE.Mesh(geo, mat);
          orb.position.set(x, y, z);
          char.mesh.add(orb);
          chargeOrbs.push(orb);
      };

      if (animStyle === 'SPECIAL_BEAM_CANNON') {
          addChargeOrb(0.28, 1.56, 0.34, 0.32, special.colorMain);
          addChargeOrb(0.28, 1.56, 0.34, 0.16, special.colorCore);
      } else if (animStyle === 'DEATH_BEAM') {
          addChargeOrb(0.22, 1.38, 0.68, 0.12, special.colorMain);
          addChargeOrb(0.22, 1.38, 0.68, 0.06, special.colorCore);
      } else if (animStyle === 'FINAL_FLASH') {
          // Two electric pulsing spheres on BOTH outstretched T-pose palms!
          addChargeOrb(-1.12, 1.24, 0.18, 0.42, special.colorMain);
          addChargeOrb(1.12, 1.24, 0.18, 0.42, special.colorMain);
      } else if (animStyle === 'MASENKO') {
          addChargeOrb(0, 1.82, 0.28, 0.46, special.colorMain);
      } else if (animStyle === 'GALICK_GUN') {
          addChargeOrb(0.45, 1.58, -0.18, 0.48, special.colorMain);
      } else if (animStyle === 'MOUTH_WAVE') {
          addChargeOrb(0, 1.48, 0.48, 0.52, special.colorMain);
      } else if (animStyle === 'BURNING_ATTACK') {
          addChargeOrb(0, 1.32, 0.48, 0.38, special.colorMain);
      } else {
          // Centered directly inside Goku's cupped hands at the -X hip!
          addChargeOrb(-0.34, 1.06, 0.10, 0.48, special.colorMain);
          addChargeOrb(-0.34, 1.06, 0.10, 0.24, special.colorCore);
      }

      const isWarpKame = /instant|warp/i.test(special.name);
      const chargeMs = char.isSurgeActive ? Math.max(220, special.chargeTime * 0.65) : special.chargeTime;

      this.scheduleSpecial(() => {
          chargeOrbs.forEach(orb => {
              char.mesh.remove(orb);
              orb.geometry.dispose();
              (orb.material as THREE.Material).dispose();
          });
          if (char.state !== CharacterState.BEAM_PREP) return;

          // Instant / Warp Kamehameha: snap behind target right before firing!
          if (isWarpKame && target && !target.isDead) {
              const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(target.mesh.quaternion).normalize();
              const snapPos = target.position.clone().addScaledVector(fwd, -6.2);
              this.spawnAfterimage(char);
              this.createVanishBurst(char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), fwd, special.colorMain);
              char.position.copy(snapPos);
              char.mesh.position.copy(snapPos);
              char.mesh.lookAt(target.position);
              this.soundManager.playVanish();
          }

          char.setState(CharacterState.BEAM_FIRE);
          this.soundManager.playBeamFire();
          this.cameraShake = Math.max(this.cameraShake, animStyle === 'FINAL_FLASH' ? 1.35 : 0.9);
          this.cameraFovTarget = animStyle === 'FINAL_FLASH' ? 71 : 67;

          const isThinRodBeam = /dodon|death beam|ice ray|darkness eye|snipe|eye laser|capsule laser|spiral hell/i.test(special.name);
          const beamGroup = isThinRodBeam
              ? buildCustomBeam({
                  colorMain: special.colorMain,
                  colorCore: special.colorCore,
                  scale: special.scale,
                  isThinRod: true,
                  ringCount: 0,
                  sparkCount: 0,
                  flareScale: 0.48,
                })
              : animStyle === 'SPECIAL_BEAM_CANNON' ? buildCorkscrewBeam(special) :
              animStyle === 'FINAL_FLASH' ? buildWideFlashBeam(special, 1.75) :
              animStyle === 'MOUTH_WAVE' ? buildWideFlashBeam(special, 1.45) :
              buildStandardBeam(special);

          const legacyYOffset = animStyle === 'SPECIAL_BEAM_CANNON' ? 1.46 : animStyle === 'MOUTH_WAVE' ? 1.52 : isThinRodBeam ? 1.38 : 1.28;
          this.aimBeamGroupAtTarget(beamGroup, char, target, legacyYOffset, isThinRodBeam ? 0.92 : 1.55);
          char.mesh.add(beamGroup);
          char.beamMesh = beamGroup;

          this.scheduleSpecial(() => {
              if (this.beamClash || char.state === CharacterState.BEAM_CLASH) return;
              if (char.beamMesh === beamGroup) {
                  char.mesh.remove(beamGroup);
                  char.beamMesh = null;
                  if (char.state === CharacterState.BEAM_FIRE) char.setState(CharacterState.IDLE);
                  this.cameraFovTarget = 60;
              }
          }, 1450);
      }, chargeMs);
  }

  private performDeathBeam(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      const nLower = special.name.toLowerCase();
      const isMultiShot = /barrage|dual|triple|volley/i.test(nLower);
      if (!isMultiShot) {
          this.performBeamSpecial(char, target, special, 'DEATH_BEAM');
          return;
      }
      char.setState(CharacterState.BEAM_PREP);
      this.soundManager.playCharge();
      const shots = 3;
      const dmgPerShot = (special.damage / shots) * 0.62 * char.getCurrentForm().damageMult * (char === this.enemy ? this.getAiDamageScale() : 1.0);

      for (let i = 0; i < shots; i++) {
          this.scheduleSpecial(() => {
              if (char.isDead || (char.state !== CharacterState.BEAM_PREP && char.state !== CharacterState.BEAM_FIRE)) return;
              char.setState(CharacterState.BEAM_FIRE);
              this.soundManager.playBeamFire();
              const spawn = char.position.clone().add(new THREE.Vector3(0, 1.38, 0));
              const aim = target && !target.isDead
                  ? target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(spawn).normalize()
                  : new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
              const bolt = buildDeathBeamBolt(special);
              bolt.position.copy(spawn).addScaledVector(aim, 1.2);
              bolt.lookAt(bolt.position.clone().add(aim));
              this.projectileGroup.add(bolt);
              this.projectiles.push({
                  mesh: bolt,
                  velocity: aim.multiplyScalar(58),
                  owner: char,
                  life: 1.4,
                  damage: dmgPerShot / 0.62,
                  radius: 1.1,
                  homingStrength: 1.6,
                  colorMain: special.colorMain,
              });
              this.cameraShake = Math.max(this.cameraShake, 0.35);
          }, 260 + i * 190);
      }
      this.scheduleSpecial(() => {
          if (char.state === CharacterState.BEAM_FIRE || char.state === CharacterState.BEAM_PREP) char.setState(CharacterState.IDLE);
      }, 260 + shots * 190 + 220);
  }

  private performHellzoneGrenade(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      char.setState(CharacterState.SPECIAL_SPHERE_PREP);
      this.soundManager.playCharge();
      if (!target) {
          this.scheduleSpecial(() => { if (char.state === CharacterState.SPECIAL_SPHERE_PREP) char.setState(CharacterState.IDLE); }, 600);
          return;
      }
      const orbs: THREE.Mesh[] = [];
      const count = 6;
      const ringRadius = 7.2;
      for (let i = 0; i < count; i++) {
          const orb = new THREE.Mesh(
              new THREE.SphereGeometry(0.55, 14, 12),
              new THREE.MeshBasicMaterial({ color: special.colorMain, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          const a = (i / count) * Math.PI * 2;
          orb.position.copy(target.position).add(new THREE.Vector3(Math.cos(a) * ringRadius, 1.3 + (i % 2) * 1.1, Math.sin(a) * ringRadius));
          this.specialFxGroup.add(orb);
          orbs.push(orb);
          this.createVanishBurst(orb.position.clone(), new THREE.Vector3(0, 1, 0), special.colorMain);
      }
      this.soundManager.playLightAttack();

      this.scheduleSpecial(() => {
          char.setState(CharacterState.SPECIAL_SPHERE_FIRE);
          this.soundManager.playBeamFire();
          orbs.forEach(orb => {
              this.specialFxGroup.remove(orb);
              this.projectileGroup.add(orb);
              const aim = target.position.clone().add(new THREE.Vector3(0, 1.05, 0)).sub(orb.position).normalize();
              this.projectiles.push({
                  mesh: orb,
                  velocity: aim.multiplyScalar(28),
                  owner: char,
                  life: 1.5,
                  damage: (special.damage / count) * char.getCurrentForm().damageMult,
                  radius: 1.4,
                  homingStrength: 5.5,
                  colorMain: special.colorMain,
              });
          });
          this.cameraShake = Math.max(this.cameraShake, 1.1);
          this.scheduleSpecial(() => {
              if (char.state === CharacterState.SPECIAL_SPHERE_FIRE) char.setState(CharacterState.IDLE);
          }, 420);
      }, 620);
  }

  private performFinalExplosion(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      char.setState(CharacterState.SPECIAL_SPHERE_PREP);
      char.invulnTimer = 1.0;
      this.soundManager.playCharge();
      this.cameraFovTarget = 72;
      this.createSonicBoomRing(char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), new THREE.Vector3(0, 1, 0), special.colorMain, 1.9);

      this.scheduleSpecial(() => {
          if (char.state !== CharacterState.SPECIAL_SPHERE_PREP) return;
          char.setState(CharacterState.SPECIAL_SPHERE_FIRE);
          this.soundManager.playBeamFire();
          this.soundManager.playHeavyAttack();
          this.createMassiveExplosion(char.position.clone().add(new THREE.Vector3(0, 1.1, 0)), special.colorMain);
          this.cameraShake = 2.4;

          if (target && !target.isDead && char.position.distanceTo(target.position) < 20) {
              const kbDir = target.position.clone().sub(char.position);
              if (kbDir.lengthSq() > 0.001) kbDir.normalize();
              else kbDir.set(0, 0, -1);
              const aiScale = char === this.enemy ? this.getAiDamageScale() : 1.0;
              const dmg = special.damage * 0.62 * char.getCurrentForm().damageMult * aiScale;
              target.takeDamage(dmg, kbDir.multiplyScalar(62).add(new THREE.Vector3(0, 8.5, 0)), 72);
              char.comboCounter++;
          }
          this.scheduleSpecial(() => {
              if (char.state === CharacterState.SPECIAL_SPHERE_FIRE) char.setState(CharacterState.IDLE);
              this.cameraFovTarget = 60;
          }, 560);
      }, 620);
  }

  private performSpiritSword(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      const isScythe = /scythe/i.test(special.name) || char.style === 'GOKU_BLACK';
      if (target && !target.isDead) {
          const toDef = target.position.clone().sub(char.position);
          const dir = toDef.lengthSq() > 0.01 ? toDef.normalize() : new THREE.Vector3(0, 0, -1);
          const snapPos = target.position.clone().addScaledVector(dir, -2.9);
          this.spawnAfterimage(char);
          this.createVanishBurst(char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), dir, special.colorMain);
          char.position.copy(snapPos);
          char.mesh.position.copy(snapPos);
      }
      const weapon = buildEnergySwordMesh(special, isScythe);
      char.attachEnergyWeapon(weapon);
      char.setState(CharacterState.DRAGON_FIST);
      char.invulnTimer = 0.9;
      this.soundManager.playHeavyAttack();
      this.cameraFovTarget = 68;

      const slashAngles = [Math.PI * 0.5, -0.65, 0.0];
      const dmgPerSlash = (special.damage / 3) * 0.62 * char.getCurrentForm().damageMult * (char === this.enemy ? this.getAiDamageScale() : 1.0);
      slashAngles.forEach((ang, idx) => {
          this.scheduleSpecial(() => {
              if (char.state !== CharacterState.DRAGON_FIST || !target || target.isDead) return;
              const isFinal = idx === 2;
              const arc = buildSlashArcMesh(special.colorMain, isFinal ? 1.4 : 1.1);
              arc.position.copy(target.position).add(new THREE.Vector3(0, 1.2, 0));
              arc.quaternion.copy(char.mesh.quaternion);
              arc.rotateZ(ang);
              this.particles.add(arc);
              this.soundManager.playHit(isFinal);
              this.cameraShake = Math.max(this.cameraShake, isFinal ? 1.65 : 0.65);
              if (char.position.distanceTo(target.position) < 7.5) {
                  const kb = isFinal
                      ? target.position.clone().sub(char.position).normalize().multiplyScalar(52).add(new THREE.Vector3(0, 6.2, 0))
                      : new THREE.Vector3(0, 0.6, 0);
                  target.takeDamage(dmgPerSlash * (isFinal ? 1.35 : 0.85), kb, isFinal ? 58 : 30);
                  char.comboCounter++;
              }
          }, 120 + idx * 210);
      });

      this.scheduleSpecial(() => {
          char.attachEnergyWeapon(null);
          if (char.state === CharacterState.DRAGON_FIST) char.setState(CharacterState.IDLE);
          this.cameraFovTarget = 60;
      }, 820);
  }

  private performDivineLasso(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      char.setState(CharacterState.SPECIAL_RUSH);
      this.soundManager.playCharge();
      const count = 6;
      const needles: THREE.Mesh[] = [];
      for (let i = 0; i < count; i++) {
          const n = buildDivineNeedleMesh(special.colorMain);
          const offX = (i - (count - 1) / 2) * 0.85;
          const offY = 1.9 + Math.sin((i / (count - 1)) * Math.PI) * 0.9;
          const localOff = new THREE.Vector3(offX, offY, -0.8).applyQuaternion(char.mesh.quaternion);
          n.position.copy(char.position).add(localOff);
          if (target) n.lookAt(target.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
          this.specialFxGroup.add(n);
          needles.push(n);
      }

      needles.forEach((n, idx) => {
          this.scheduleSpecial(() => {
              this.specialFxGroup.remove(n);
              this.projectileGroup.add(n);
              const aim = target && !target.isDead
                  ? target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(n.position).normalize()
                  : new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
              this.soundManager.playLightAttack();
              this.projectiles.push({
                  mesh: n,
                  velocity: aim.multiplyScalar(42),
                  owner: char,
                  life: 1.6,
                  damage: (special.damage / count) * char.getCurrentForm().damageMult,
                  radius: 1.1,
                  homingStrength: 4.5,
                  colorMain: special.colorMain,
              });
          }, 260 + idx * 90);
      });

      this.scheduleSpecial(() => {
          if (char.state === CharacterState.SPECIAL_RUSH) char.setState(CharacterState.IDLE);
      }, 260 + count * 90 + 250);
  }

  private performTimeSkip(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      char.setState(CharacterState.SPECIAL_RUSH);
      char.invulnTimer = 1.0;
      this.soundManager.playVanish();
      const ring = buildTimeSkipRingGroup(char.position.clone().add(new THREE.Vector3(0, 1.1, 0)), special.colorMain);
      this.particles.add(ring);
      this.slowMoFactor = 0.22;
      this.slowMoTimer = 0.68;
      this.cameraFovTarget = 69;
      if (char === this.player) this.showCallout('TIME-SKIP!', '#c084fc', 0.9);

      const strikes = 4;
      const dmgPerHit = (special.damage / strikes) * 0.62 * char.getCurrentForm().damageMult * (char === this.enemy ? this.getAiDamageScale() : 1.0);
      for (let i = 0; i < strikes; i++) {
          this.scheduleSpecial(() => {
              if (!target || target.isDead || char.state !== CharacterState.SPECIAL_RUSH) return;
              const angle = (i / strikes) * Math.PI * 2;
              const pos = target.position.clone().add(new THREE.Vector3(Math.cos(angle) * 2.5, 0, Math.sin(angle) * 2.5));
              this.clampDestToPlayerFrontHemisphere(pos, target);
              this.spawnAfterimage(char);
              char.position.copy(pos);
              char.mesh.position.copy(pos);
              const lookTargetPos = target.position.clone();
              lookTargetPos.y = pos.y;
              char.mesh.lookAt(lookTargetPos);
              const isFinal = i === strikes - 1;
              this.soundManager.playHit(isFinal);
              this.createImpactEffect(target.position.clone().add(new THREE.Vector3(0, 1.15, 0)), special.colorMain, isFinal);
              if (isFinal) {
                  this.slowMoFactor = 1.0;
                  this.slowMoTimer = 0;
                  const kbDir = target.position.clone().sub(char.position);
                  if (kbDir.lengthSq() < 0.0001) kbDir.set(0, 0, -1);
                  else kbDir.normalize();
                  target.takeDamage(dmgPerHit * 1.45, kbDir.multiplyScalar(48).add(new THREE.Vector3(0, 5.0, 0)), 62);
                  this.cameraShake = 1.8;
              } else {
                  target.takeDamage(dmgPerHit * 0.85, new THREE.Vector3(0, 0.2, 0), 34);
              }
              char.comboCounter++;
          }, 120 + i * 135);
      }
      this.scheduleSpecial(() => {
          if (char.state === CharacterState.SPECIAL_RUSH) char.setState(CharacterState.IDLE);
          this.cameraFovTarget = 60;
      }, 120 + strikes * 135 + 180);
  }

  private performSoaringFist(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      // UI Goku iconic calm ranged invisible air-fist blasts!
      char.setState(CharacterState.SPECIAL_RUSH);
      this.cameraFovTarget = 64;
      const bursts = 3;
      const dmgPer = (special.damage / bursts) * char.getCurrentForm().damageMult;
      for (let i = 0; i < bursts; i++) {
          this.scheduleSpecial(() => {
              if (char.isDead || char.state !== CharacterState.SPECIAL_RUSH) return;
              this.soundManager.playHeavyAttack();
              const spawn = char.position.clone().add(new THREE.Vector3(0, 1.25, 0));
              const aim = target && !target.isDead
                  ? target.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(spawn).normalize()
                  : new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
              const fist = buildShockwaveFistMesh(special);
              fist.position.copy(spawn).addScaledVector(aim, 1.2);
              fist.lookAt(fist.position.clone().add(aim));
              this.projectileGroup.add(fist);
              this.projectiles.push({
                  mesh: fist,
                  velocity: aim.multiplyScalar(44),
                  owner: char,
                  life: 1.5,
                  damage: dmgPer,
                  radius: 1.5,
                  homingStrength: 2.2,
                  colorMain: special.colorMain,
              });
              this.spawnAfterimage(char);
              this.cameraShake = Math.max(this.cameraShake, 0.45);
          }, 120 + i * 210);
      }
      this.scheduleSpecial(() => {
          if (char.state === CharacterState.SPECIAL_RUSH) char.setState(CharacterState.IDLE);
          this.cameraFovTarget = 60;
      }, 120 + bursts * 210 + 240);
  }

  private performMeteorBlow(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      if (target) {
          const toDef = target.position.clone().sub(char.position);
          const dir = toDef.lengthSq() > 0.01 ? toDef.normalize() : new THREE.Vector3(0, 0, -1);
          const snapPos = target.position.clone().addScaledVector(dir, -2.5);
          this.clampDestToPlayerFrontHemisphere(snapPos, target);
          this.spawnAfterimage(char);
          this.createVanishBurst(char.position.clone().add(new THREE.Vector3(0, 1.0, 0)), dir, special.colorMain);
          char.position.copy(snapPos);
          char.mesh.position.copy(snapPos);
          this.createVanishBurst(snapPos.clone().add(new THREE.Vector3(0, 1.0, 0)), dir, special.colorMain);
      }
      char.setState(CharacterState.SPECIAL_RUSH);
      char.invulnTimer = 0.85;
      this.soundManager.playVanish();
      this.cameraFovTarget = 66;

      // Brutal 4-beat Meteor Blow: gut punch -> rising launch uppercut -> vanish side kick -> overhead double-axe crater slam!
      const hits = 4;
      const dmgPerHit = (special.damage / hits) * 0.62 * char.getCurrentForm().damageMult * (char === this.enemy ? this.getAiDamageScale() : 1.0);
      for (let i = 0; i < hits; i++) {
          this.scheduleSpecial(() => {
              if (char.state !== CharacterState.SPECIAL_RUSH || !target || target.isDead) return;
              const isFinal = i === hits - 1;
              if (i === 2) {
                  // Vanish cleanly above opponent for the brutal overhead spike finish!
                  const above = target.position.clone().add(new THREE.Vector3(0, 3.2, 0));
                  this.spawnAfterimage(char);
                  char.position.copy(above);
                  char.mesh.position.copy(above);
                  this.soundManager.playVanish();
              }
              const hitPos = target.position.clone().add(new THREE.Vector3((Math.random()-0.5)*0.5, 1.15, (Math.random()-0.5)*0.5));
              if (isFinal) {
                  this.soundManager.playHit(true);
                  this.createMassiveExplosion(hitPos, special.colorMain);
                  this.hitstopTimer = Math.max(this.hitstopTimer, 0.11);
                  this.cameraShake = Math.max(this.cameraShake, 1.65);
                  const kb = target.position.clone().sub(char.position).normalize().multiplyScalar(42);
                  kb.y = -12.0; // Crushing downward ground slam!
                  target.takeDamage(dmgPerHit * 1.4, kb, 58);
                  this.createSonicBoomRing(target.position.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3(0, 1, 0), special.colorMain, 2.0);
                  char.comboCounter++;
                  this.scheduleSpecial(() => {
                      if (char.state === CharacterState.SPECIAL_RUSH) char.setState(CharacterState.IDLE);
                      this.cameraFovTarget = 60;
                  }, 220);
              } else {
                  this.soundManager.playHit(i === 1);
                  this.createImpactEffect(hitPos, special.colorMain, i === 1);
                  char.auraSystem.triggerSmear(Math.random() * Math.PI * 2, special.colorMain, 1.45);
                  this.cameraShake = Math.max(this.cameraShake, i === 1 ? 0.75 : 0.45);
                  target.takeDamage(dmgPerHit * 0.85, new THREE.Vector3(0, i === 1 ? 2.8 : 0.4, 0), 34);
                  char.comboCounter++;
              }
              char.surge = Math.min(char.maxSurge, char.surge + 4);
          }, 100 + i * 165);
      }
  }

  private performSphereSpecial(char: CharacterController, target: CharacterController | null, special: SpecialAttack, animStyle: SpecialAnimStyle) {
      char.setState(CharacterState.SPECIAL_SPHERE_PREP);
      if (animStyle === 'SPIRIT_BOMB') char.velocity.set(0, 3.2, 0);
      this.soundManager.playCharge();
      this.cameraFovTarget = animStyle === 'SPIRIT_BOMB' ? 68 : 64;

      const orbGroup =
          animStyle === 'STARDUST_BREAKER' ? buildStardustBreakerGroup(special) :
          animStyle === 'DEATH_BALL' || animStyle === 'BIG_BANG' ? buildDeathBallGroup(special) :
          animStyle === 'HAKAI_DESTRUCTION' ? buildHakaiOrbGroup(special) :
          buildSpiritBombGroup(special);

      const offsetY =
          animStyle === 'BIG_BANG' ? 1.35 :
          animStyle === 'SUPERNOVA_LANCE' ? 2.2 :
          animStyle === 'STARDUST_BREAKER' ? 2.15 : 3.25;
      orbGroup.position.copy(char.position).add(new THREE.Vector3(0, offsetY, 0));
      orbGroup.scale.setScalar(0.35);
      this.specialFxGroup.add(orbGroup);

      const durSec = (char.isSurgeActive ? Math.max(480, special.chargeTime * 0.65) : special.chargeTime) / 1000;
      this.chargingSpheres.push({ group: orbGroup, owner: char, special, elapsed: 0, duration: durSec });

      this.scheduleSpecial(() => {
          this.chargingSpheres = this.chargingSpheres.filter(s => s.group !== orbGroup);
          if (char.state !== CharacterState.SPECIAL_SPHERE_PREP) {
              this.specialFxGroup.remove(orbGroup);
              return;
          }
          char.setState(CharacterState.SPECIAL_SPHERE_FIRE);
          this.soundManager.playBeamFire();
          this.cameraShake = Math.max(this.cameraShake, 0.95);
          this.specialFxGroup.remove(orbGroup);
          this.projectileGroup.add(orbGroup);
          const aim = target
              ? target.position.clone().add(new THREE.Vector3(0, 1.0, 0)).sub(orbGroup.position).normalize()
              : new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
          orbGroup.scale.setScalar(special.scale * (animStyle === 'BIG_BANG' ? 0.85 : 1.05));
          this.projectiles.push({
              mesh: orbGroup,
              velocity: aim.multiplyScalar(animStyle === 'BIG_BANG' || animStyle === 'STARDUST_BREAKER' ? 38 : animStyle === 'SUPERNOVA_LANCE' ? 35 : 28),
              owner: char,
              life: 3.2,
              damage: special.damage * char.getCurrentForm().damageMult,
              radius: 1.6 + special.scale * 0.72,
              isSphereSpecial: true,
              homingStrength: animStyle === 'HAKAI_DESTRUCTION' ? 3.2 : 2.2,
              colorMain: special.colorMain,
          });
          this.scheduleSpecial(() => {
              if (char.state === CharacterState.SPECIAL_SPHERE_FIRE) char.setState(CharacterState.IDLE);
              this.cameraFovTarget = 60;
          }, 420);
      }, durSec * 1000);
  }

  private performDragonFist(char: CharacterController, target: CharacterController | null, special: SpecialAttack) {
      char.setState(CharacterState.DRAGON_FIST);
      char.invulnTimer = 0.85;
      this.soundManager.playBeamFire();
      this.soundManager.playHeavyAttack();
      this.cameraFovTarget = 72;
      this.cameraShake = Math.max(this.cameraShake, 1.2);

      const dragon = buildDragonMesh(special);
      dragon.position.copy(char.position).add(new THREE.Vector3(0, 1.1, 0));
      dragon.quaternion.copy(char.mesh.quaternion);
      this.specialFxGroup.add(dragon);
      this.activeDragonFX.push({ group: dragon, owner: char, target, life: 0.78, maxLife: 0.78, colorMain: special.colorMain });

      const dir = target
          ? target.position.clone().sub(char.position).normalize()
          : new THREE.Vector3(0, 0, 1).applyQuaternion(char.mesh.quaternion).normalize();
      char.velocity.copy(dir.clone().multiplyScalar(42));
      this.createSonicBoomRing(char.position.clone().add(new THREE.Vector3(0, 1.1, 0)), dir, special.colorMain, 2.1);

      let dragonHit = false;
      const checkInterval = window.setInterval(() => {
          if (dragonHit || !target || char.state !== CharacterState.DRAGON_FIST) return;
          if (char.position.distanceTo(target.position) < 4.5 && target.invulnTimer <= 0) {
              dragonHit = true;
              const aiScale = char === this.enemy ? this.getAiDamageScale() : 1.0;
              const dmg = special.damage * 0.62 * char.getCurrentForm().damageMult * aiScale;
              const kb = dir.clone().multiplyScalar(58);
              kb.y += 6.5;
              target.takeDamage(dmg, kb, 60);
              this.soundManager.playHit(true);
              this.createMassiveExplosion(target.position.clone().add(new THREE.Vector3(0, 1.1, 0)), special.colorMain);
              this.hitstopTimer = 0.13;
              this.cameraShake = 2.1;
              char.comboCounter++;
              char.surge = Math.min(char.maxSurge, char.surge + 12);
          }
      }, 30);

      this.scheduleSpecial(() => {
          clearInterval(checkInterval);
          if (char.state === CharacterState.DRAGON_FIST) char.setState(CharacterState.IDLE);
          this.cameraFovTarget = 60;
      }, 720);
  }

  private createMassiveExplosion(pos: THREE.Vector3, colorHex: number) {
      const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.4, 20, 16),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      dome.position.copy(pos);
      dome.userData = { life: 0.45, maxLife: 0.45, scaleSpeed: 16.0, isRing: true };
      this.particles.add(dome);
      const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.9, 16, 14),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      core.position.copy(pos);
      core.userData = { life: 0.30, maxLife: 0.30, scaleSpeed: 18.0, isRing: true };
      this.particles.add(core);
      this.createImpactEffect(pos, colorHex, true);
  }

  private updateSpecialFX(dt: number) {
      for (const s of this.chargingSpheres) {
          s.elapsed += dt;
          const frac = Math.min(1, s.elapsed / Math.max(0.05, s.duration));
          const offset: THREE.Vector3 | undefined = s.group.userData?.offset;
          const growScale: number | undefined = s.group.userData?.growScale;
          if (offset) {
              s.group.position.copy(s.owner.position).add(offset).add(new THREE.Vector3(0, frac * 0.45, 0));
          } else {
              s.group.position.copy(s.owner.position).add(new THREE.Vector3(0, 3.0 + frac * 1.1, 0));
          }
          const targetScale = growScale ?? s.special.scale * 0.95;
          s.group.scale.setScalar(0.32 + frac * targetScale);
          s.group.rotation.y += dt * 4.2;
          s.group.rotation.z += dt * 2.5;
      }
      for (let i = this.activeDragonFX.length - 1; i >= 0; i--) {
          const d = this.activeDragonFX[i];
          d.life -= dt;
          const age = d.maxLife - d.life;
          const frac = Math.min(1, age / Math.max(0.05, d.maxLife));
          d.group.position.copy(d.owner.position).add(new THREE.Vector3(0, 1.15, 0));
          d.group.quaternion.copy(d.owner.mesh.quaternion);
          // Majestic upright dragon surge forward with subtle serpentine sway (NO awkward Z-roll spin!)
          d.group.rotateY(Math.sin(age * 9.5) * 0.08);
          d.group.rotateX(Math.sin(age * 7.0) * 0.04);
          const surgeScale = frac < 0.25
              ? 0.65 + (frac / 0.25) * 0.72
              : 1.37 - (frac - 0.25) * 0.18;
          d.group.scale.setScalar(Math.max(0.5, surgeScale));
          if (Math.random() < 0.35 && d.life > 0.12) {
              const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(d.owner.mesh.quaternion).normalize();
              this.createSonicBoomRing(d.owner.position.clone().add(new THREE.Vector3(0, 1.15, 0)), fwd, d.colorMain, 1.55 + frac * 1.1);
          }
          if (d.life <= 0) {
              this.specialFxGroup.remove(d.group);
              this.activeDragonFX.splice(i, 1);
          }
      }
      for (let i = this.customFX.length - 1; i >= 0; i--) {
          const fx = this.customFX[i];
          fx.age += dt;
          fx.updateFn(fx.obj, dt, fx.age, fx.life);
          if (fx.age >= fx.life) {
              this.specialFxGroup.remove(fx.obj);
              this.customFX.splice(i, 1);
          }
      }
  }

  private aimBeamGroupAtTarget(group: THREE.Group, char: CharacterController, target: CharacterController | null, yOffset: number, zOffset: number) {
      group.position.set(0, yOffset, zOffset);
      group.userData.yOffset = yOffset;
      group.userData.zOffset = zOffset;
      group.userData.target = target;
      if (target && !target.isDead) {
          this.setYawFacing(char, target.position.x, target.position.z);
          const dx = target.position.x - char.position.x;
          const dz = target.position.z - char.position.z;
          const dy = (target.position.y + 1.15) - (char.position.y + yOffset);
          const horiz = Math.max(0.01, Math.hypot(dx, dz));
          const pitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -1.25, 1.25);
          group.rotation.set(pitch, 0, 0);
      } else {
          group.rotation.set(0, 0, 0);
      }
  }

  private updateBeams(dt: number) {
     const animateBeam = (beam: THREE.Group, owner: CharacterController) => {
         // Smoothly track vertical elevation difference so beams never miss above/below targets
         const tgt: CharacterController | null | undefined = beam.userData?.target;
         if (tgt && !tgt.isDead && owner.state === CharacterState.BEAM_FIRE && !this.beamClash) {
             const yOff = beam.userData?.yOffset ?? 1.28;
             const dx = tgt.position.x - owner.position.x;
             const dz = tgt.position.z - owner.position.z;
             const dy = (tgt.position.y + 1.15) - (owner.position.y + yOff);
             const horiz = Math.max(0.01, Math.hypot(dx, dz));
             const desiredPitch = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -1.25, 1.25);
             beam.rotation.x = THREE.MathUtils.lerp(beam.rotation.x, desiredPitch, Math.min(1, dt * 8.5));
         }
         const maxBeamLen = beam.userData?.beamLength ?? 240;
         // Carve & blast destructible terrain along the full beam corridor!
         if (owner.state === CharacterState.BEAM_FIRE && !this.beamClash) {
             const origin = new THREE.Vector3();
             const fwd = new THREE.Vector3(0, 0, 1);
             const quat = new THREE.Quaternion();
             beam.getWorldPosition(origin);
             beam.getWorldQuaternion(quat);
             fwd.applyQuaternion(quat).normalize();
             const beamHitRad = 3.2;
             for (let i = 0; i < this.obstacles.length; i++) {
                 const obs = this.obstacles[i];
                 if (obs.destroyed) continue;
                 const ox = obs.position.x - origin.x;
                 const oz = obs.position.z - origin.z;
                 const oy = (obs.position.y + obs.height * 0.45) - origin.y;
                 const proj = ox * fwd.x + oy * fwd.y + oz * fwd.z;
                 if (proj < 1.5 || proj > maxBeamLen) continue;
                 const cx = origin.x + fwd.x * proj;
                 const cy = origin.y + fwd.y * proj;
                 const cz = origin.z + fwd.z * proj;
                 if (cy < obs.position.y - 1.5 || cy > obs.position.y + obs.height + beamHitRad) continue;
                 const perpSq = (cx - obs.position.x) ** 2 + (cz - obs.position.z) ** 2;
                 const hitR = obs.radius + beamHitRad;
                 if (perpSq < hitR * hitR) {
                     this.damageObstacle(obs, 380 * dt, new THREE.Vector3(cx, Math.max(obs.position.y + 1.0, cy), cz));
                 }
             }
         }
         if (beam.userData?.isCustomBeam) {
             const pulse = 1.0 + Math.sin(Date.now() * 0.055) * 0.24;
             beam.children.forEach((child, idx) => {
                 if (child.userData?.isCoilSpin) {
                     child.rotation.z += 18 * dt;
                 } else if (child.userData?.isBeamRings) {
                     child.children.forEach((ring, ri) => {
                         ring.position.z += 64 * dt;
                         if (ring.position.z > maxBeamLen) ring.position.z = 2.6;
                         ring.rotation.z += 3.2 * dt * (ri % 2 === 0 ? 1 : -1);
                     });
                 } else if (idx === 1) {
                     child.scale.set(pulse, pulse, 1);
                     child.rotation.z += 5 * dt;
                 }
             });
             return;
         }
         if (beam.children.length > 1) {
             const glow = beam.children[1];
             const s = 1.0 + Math.sin(Date.now() * 0.05) * 0.22; 
             glow.scale.set(s, 1, s); glow.rotation.z += 5 * dt;
         }
         if (beam.children.length > 2) {
             const third = beam.children[2];
             if (third instanceof THREE.Group) {
                 // Spin Makankosappo corkscrew coil rapidly like a laser drill!
                 if (third.children.length === 1 && third.children[0].userData.isCorkscrew) {
                     third.children[0].rotation.z += 18 * dt;
                 } else {
                     third.children.forEach(p => { p.position.z += 64 * dt; if (p.position.z > maxBeamLen) p.position.z = 2.6; });
                 }
             }
         }
         if (beam.children.length > 3) {
             const spirals = beam.children[3] as THREE.Group;
             spirals.children.forEach((r, i) => { r.rotation.z += 2 * dt * (i%2===0 ? 1 : -1); r.position.z += 24 * dt; if (r.position.z > maxBeamLen) r.position.z = 2.6; });
         }
     };
     if (this.player?.beamMesh) animateBeam(this.player.beamMesh, this.player);
     if (this.enemy?.beamMesh) animateBeam(this.enemy.beamMesh, this.enemy);
  }

  private resolveCombat() {
      if (!this.player || !this.enemy) return;
      const p = this.player; const e = this.enemy;
      
      const getAttackData = (char: CharacterController): FrameData | null => {
          if (char.state === CharacterState.ATTACK_LIGHT_1) return ATTACK_DATA.LIGHT_1;
          if (char.state === CharacterState.ATTACK_LIGHT_2) return ATTACK_DATA.LIGHT_2;
          if (char.state === CharacterState.ATTACK_LIGHT_3) return ATTACK_DATA.LIGHT_3;
          if (char.state === CharacterState.ATTACK_LIGHT_4) return ATTACK_DATA.LIGHT_4;
          if (char.state === CharacterState.ATTACK_LIGHT_5) return ATTACK_DATA.LIGHT_5;
          if (char.state === CharacterState.ATTACK_LIGHT_6) return ATTACK_DATA.LIGHT_6;
          if (char.state === CharacterState.ATTACK_LIGHT_7) return ATTACK_DATA.LIGHT_7;
          if (char.state === CharacterState.ATTACK_FINISHER) return ATTACK_DATA.FINISHER;
          if (char.state === CharacterState.ATTACK_HEAVY) return ATTACK_DATA.HEAVY;
          return null;
      };

      const canHitNow = (attacker: CharacterController, defender: CharacterController): { data: FrameData; isVanishFollowUp: boolean; vanishBoost: number } | null => {
          if (attacker.state === CharacterState.HIT_STUN || attacker.state === CharacterState.KNOCKBACK || attacker.state === CharacterState.GUARD || attacker.state === CharacterState.DEFEATED) return null;
          const attackData = getAttackData(attacker);
          if (!attackData) return null;
          if (attacker.frameTimer < attackData.startup || attacker.frameTimer >= attackData.startup + attackData.active) return null;
          const maxHits = attackData.hits ?? 1;
          const elapsedActive = attacker.frameTimer - attackData.startup;
          const hitIndexShouldBe = Math.min(maxHits, Math.floor((elapsedActive / Math.max(0.01, attackData.active)) * maxHits) + 1);
          const isVanishFollowUp = attacker === this.player && this.pendingVanishHitBoost > 0 && (attacker.state === CharacterState.ATTACK_HEAVY || attacker.state === CharacterState.ATTACK_FINISHER);
          const vanishBoost = isVanishFollowUp ? this.pendingVanishHitBoost : 0;
          const range = isVanishFollowUp ? 7.6 : 4.9;
          const knockedFresh = !isVanishFollowUp && defender.state === CharacterState.KNOCKBACK && defender.frameTimer < 8 && attackData.knockbackForce < 15;
          if (attacker.lastAttackHitCount < hitIndexShouldBe && attacker.position.distanceTo(defender.position) < range && !knockedFresh && (isVanishFollowUp || defender.invulnTimer <= 0)) {
              return { data: attackData, isVanishFollowUp, vanishBoost };
          }
          return null;
      };

      const applyMeleeHit = (attacker: CharacterController, defender: CharacterController, attackData: FrameData, isVanishFollowUp: boolean, vanishBoost: number) => {
          attacker.lastAttackHitCount++;
          const isHeavy = attackData.damage > 18 || isVanishFollowUp;
          const hitPos = defender.position.clone().lerp(attacker.position, 0.25).add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 1.15 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7));
          const auraCol = attacker.getCurrentForm().auraColor;

          if (defender.state === CharacterState.GUARD && !isVanishFollowUp) {
              this.soundManager.playGuard();
              this.cameraShake = 0.26;
              this.createBlockEffect(hitPos);
              defender.surge = Math.min(defender.maxSurge, defender.surge + 6);
          } else {
              this.soundManager.playHit(isHeavy);
              if (vanishBoost === 2) {
                  this.createMassiveExplosion(hitPos, 0xfacc15);
                  this.hitstopTimer = Math.max(this.hitstopTimer, 0.20);
                  this.cameraShake = Math.max(this.cameraShake, 2.3);
              } else if (vanishBoost === 1) {
                  this.createImpactEffect(hitPos, 0x38bdf8, true);
                  this.hitstopTimer = Math.max(this.hitstopTimer, 0.14);
                  this.cameraShake = Math.max(this.cameraShake, 1.55);
              } else {
                  this.createImpactEffect(hitPos, auraCol, isHeavy);
                  this.cameraShake = Math.max(this.cameraShake, isHeavy ? 1.35 : 0.38);
                  // Crisp anime hitstop micro-freeze so every blow feels weighty
                  this.hitstopTimer = Math.max(this.hitstopTimer, isHeavy ? 0.095 : 0.025);
              }
              attacker.auraSystem.triggerSmear((Math.random() - 0.5) * Math.PI * 2, auraCol, isHeavy ? 1.28 : 0.88);
              if (isHeavy) {
                  this.spawnMeleeAfterimage(attacker);
                  const ringDir = defender.position.clone().sub(attacker.position).normalize();
                  this.createMeleeSpeedLines(hitPos, ringDir, vanishBoost === 2 ? 0xfacc15 : auraCol);
                  this.createSonicBoomRing(hitPos, ringDir, vanishBoost === 2 ? 0xfacc15 : auraCol, vanishBoost === 2 ? 2.4 : 1.65);
              }
              attacker.surge = Math.min(attacker.maxSurge, attacker.surge + (vanishBoost === 2 ? 14 : isHeavy ? 8 : 4));
              defender.surge = Math.min(defender.maxSurge, defender.surge + (isHeavy ? 6 : 3));
          }

          const knockbackDir = defender.position.clone().sub(attacker.position);
          if (knockbackDir.lengthSq() > 0.001) knockbackDir.normalize();
          else knockbackDir.set(0, 0, -1);

          // On Stage 1 vanish blow, launch opponent cleanly AWAY from the player at a fresh ~32° diagonal aerial angle
          // (never back toward/through the player, which kills knockback against fighter separation and blocks Stage 2!).
          if (vanishBoost === 1 && attacker === this.player) {
              knockbackDir.y = 0;
              if (knockbackDir.lengthSq() < 0.001) {
                  knockbackDir.set(-this.smoothDirBack.x, 0, -this.smoothDirBack.z);
              }
              knockbackDir.normalize();
              const sideSign = this.pendingVanishSeq?.camSideSign ?? 1;
              knockbackDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), sideSign * 0.56).normalize();
              defender.invulnTimer = 0;
          } else if (vanishBoost === 2 && attacker === this.player) {
              knockbackDir.y = 0;
              if (knockbackDir.lengthSq() < 0.001) {
                  knockbackDir.set(-this.smoothDirBack.x, 0, -this.smoothDirBack.z);
              }
              knockbackDir.normalize();
          }

          const kbMult = vanishBoost === 2 ? 1.65 : vanishBoost === 1 ? 1.38 : 1.0;
          const kVel = knockbackDir.multiplyScalar(attackData.knockbackForce * kbMult);
          kVel.y += vanishBoost === 2 ? Math.max(9.5, attackData.knockbackUp * 1.45) : vanishBoost === 1 ? Math.max(6.2, attackData.knockbackUp * 1.15) : attackData.knockbackUp;
          const aiScale = attacker === this.enemy ? this.getAiDamageScale() : 1.0;
          const dmgMult = vanishBoost === 2 ? 1.55 : vanishBoost === 1 ? 1.25 : 1.0;
          const dmg = attackData.damage * attacker.getCurrentForm().damageMult * aiScale * dmgMult;
          defender.takeDamage(dmg, kVel, vanishBoost === 2 ? 98 : vanishBoost === 1 ? 88 : attackData.hitStun);
          if (isVanishFollowUp) this.pendingVanishHitBoost = 0;
          attacker.ki = Math.min(attacker.maxKi, attacker.ki + (isHeavy ? 8 : 4.0));
          attacker.comboCounter++;
      };

      // Strict Tekken attack priority: if both swings connect on the exact same tick, the one who started first wins cleanly (no simultaneous trades!)
      const pHit = canHitNow(p, e);
      const eHit = canHitNow(e, p);
      if (pHit && eHit) {
          if (p.frameTimer >= e.frameTimer) applyMeleeHit(p, e, pHit.data, pHit.isVanishFollowUp, pHit.vanishBoost);
          else applyMeleeHit(e, p, eHit.data, eHit.isVanishFollowUp, eHit.vanishBoost);
      } else if (pHit) {
          applyMeleeHit(p, e, pHit.data, pHit.isVanishFollowUp, pHit.vanishBoost);
      } else if (eHit) {
          applyMeleeHit(e, p, eHit.data, eHit.isVanishFollowUp, eHit.vanishBoost);
      }

      const getBeamWorldDir = (char: CharacterController, out: THREE.Vector3): THREE.Vector3 => {
          out.set(0, 0, 1);
          if (char.beamMesh) {
              char.beamMesh.getWorldQuaternion(this.tmpQuat);
              return out.applyQuaternion(this.tmpQuat).normalize();
          }
          return out.applyQuaternion(char.mesh.quaternion).normalize();
      };

      if (p.state === CharacterState.BEAM_FIRE && e.state === CharacterState.BEAM_FIRE && !this.beamClash) {
          const pDir = getBeamWorldDir(p, this.tmpVecA);
          const eDir = getBeamWorldDir(e, this.tmpVecB);
          if (pDir.dot(eDir) < -0.78) this.initiateBeamClash();
      }
      
      const checkBeamHit = (attacker: CharacterController, defender: CharacterController) => {
          if (attacker.state === CharacterState.BEAM_FIRE && !this.beamClash && this.beamHitCooldown <= 0) {
              const dir = getBeamWorldDir(attacker, this.tmpVecA);
              const origin = this.tmpVecB;
              if (attacker.beamMesh) attacker.beamMesh.getWorldPosition(origin);
              else origin.copy(attacker.position).add(new THREE.Vector3(0, 1.28, 0));
              const tx = defender.position.x - origin.x;
              const ty = (defender.position.y + 1.15) - origin.y;
              const tz = defender.position.z - origin.z;
              const along = tx * dir.x + ty * dir.y + tz * dir.z;
              const perpDistSq = (tx * tx + ty * ty + tz * tz) - along * along;
              const hitRadius = 5.2;
              if (along >= -0.5 && along < 84 && perpDistSq <= hitRadius * hitRadius && defender.invulnTimer <= 0) {
                  this.beamHitCooldown = 0.24; // Fair rhythmic beam damage ticks!
                  const aiScale = attacker === this.enemy ? this.getAiDamageScale() : 1.0;
                  const specDmg = attacker.activeSpecial?.damage ?? attacker.getCurrentForm().special.damage;
                  const dmg = specDmg * 0.16 * attacker.getCurrentForm().damageMult * aiScale;
                  const beamKb = dir.clone().multiplyScalar(32);
                  beamKb.y += 3.5;
                  defender.takeDamage(dmg, beamKb, 34);
                  if (defender.state === CharacterState.GUARD) {
                      this.soundManager.playGuard(); this.createBlockEffect(defender.position.clone().add(new THREE.Vector3(0,1,0)));
                      defender.surge = Math.min(defender.maxSurge, defender.surge + 5);
                  } else {
                      this.soundManager.playHit(true);
                      this.createImpactEffect(defender.position.clone().add(new THREE.Vector3(0,1.1,0)), attacker.activeSpecial?.colorMain ?? attacker.getCurrentForm().auraColor, false);
                      this.cameraShake = Math.max(this.cameraShake, 0.52);
                  }
              }
          }
      }
      checkBeamHit(p, e); checkBeamHit(e, p);
  }

  private ensureClashBeam(owner: CharacterController, target: CharacterController, fallbackColor: number, fallbackCore: number) {
      if (owner.beamMesh) return;
      const spec = owner.activeSpecial ?? owner.getCurrentForm().special ?? {
          name: 'Energy Wave',
          kind: 'BEAM' as const,
          kiCost: 20,
          colorMain: fallbackColor,
          colorCore: fallbackCore,
          scale: 1.0,
          damage: 40,
          chargeTime: 300,
      };
      const beam = buildStandardBeam({ ...spec, colorMain: spec.colorMain || fallbackColor, colorCore: spec.colorCore || fallbackCore });
      beam.userData.isCustomBeam = true;
      this.aimBeamGroupAtTarget(beam, owner, target, 1.28, 1.55);
      owner.mesh.add(beam);
      owner.beamMesh = beam;
  }

  private initiateBeamClash() {
      if (!this.player || !this.enemy) return;
      this.soundManager.playBeamClashStart();
      this.beamClashFinishApplied = false;

      // Ensure both beams stay present and cleanly spaced for an epic tug-of-war!
      const pPos = this.player.position.clone();
      const ePos = this.enemy.position.clone();
      const delta = ePos.clone().sub(pPos);
      const dist = Math.max(0.1, delta.length());
      if (dist < 18) {
          const mid = pPos.clone().lerp(ePos, 0.5);
          const dir = delta.setY(0).lengthSq() > 0.01 ? delta.setY(0).normalize() : new THREE.Vector3(0, 0, -1);
          this.player.position.copy(mid).addScaledVector(dir, -10.5);
          this.enemy.position.copy(mid).addScaledVector(dir, 10.5);
          this.player.position.y = Math.max(this.player.position.y, mid.y);
          this.enemy.position.y = Math.max(this.enemy.position.y, mid.y);
      }
      this.player.velocity.set(0, 0, 0);
      this.enemy.velocity.set(0, 0, 0);
      this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
      this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);
      this.ensureClashBeam(this.player, this.enemy, this.player.getCurrentForm().auraColor || 0x38bdf8, 0xffffff);
      this.ensureClashBeam(this.enemy, this.player, this.enemy.getCurrentForm().auraColor || 0xfacc15, 0xffffff);

      this.beamClash = {
          active: true,
          phase: 'STRUGGLE',
          timeLeft: 4.5,
          totalDuration: 4.5,
          finishTimer: 0,
          playerScore: 50,
          enemyScore: 50,
          winner: null,
      };
      this.player.setState(CharacterState.BEAM_CLASH);
      this.enemy.setState(CharacterState.BEAM_CLASH);
      this.cameraShake = 0.25;

      // Persistent glowing energy clash sphere & counter-rotating rings
      if (this.beamClashOrb) this.specialFxGroup.remove(this.beamClashOrb);
      const orbGroup = new THREE.Group();
      const core = new THREE.Mesh(
          new THREE.SphereGeometry(1.65, 18, 18),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94 })
      );
      const aura = new THREE.Mesh(
          new THREE.SphereGeometry(2.75, 18, 18),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const ringA = new THREE.Mesh(
          new THREE.TorusGeometry(3.35, 0.18, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const ringB = new THREE.Mesh(
          new THREE.TorusGeometry(3.95, 0.14, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ringB.rotation.x = Math.PI * 0.45;
      orbGroup.add(core, aura, ringA, ringB);
      const center = this.player.position.clone().lerp(this.enemy.position, 0.5);
      center.y += 1.28;
      orbGroup.position.copy(center);
      this.specialFxGroup.add(orbGroup);
      this.beamClashOrb = orbGroup;
      this.createClashParticles(center);
  }
  
  private createClashParticles(pos: THREE.Vector3) {
      for(let i=0; i<30; i++) {
          const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
          const color = Math.random() > 0.5 ? 0xffff00 : 0x00ffff;
          const mat = new THREE.MeshBasicMaterial({ color: color, transparent: true });
          const p = new THREE.Mesh(geo, mat);
          p.position.copy(pos);
          
          const angle = Math.random() * Math.PI * 2;
          p.position.x += Math.cos(angle) * 0.5;
          p.position.z += Math.sin(angle) * 0.5;
          
          const speed = 5.0 + Math.random() * 10.0;
          const vel = new THREE.Vector3(-Math.sin(angle), (Math.random()-0.5), Math.cos(angle)).multiplyScalar(speed);
          
          p.userData = { vel: vel, life: 1.0 + Math.random() * 0.5, decay: true };
          this.particles.add(p);
      }
      
      const flashGeo = new THREE.SphereGeometry(2, 16, 16);
      const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });
      const flash = new THREE.Mesh(flashGeo, flashMat);
      flash.position.copy(pos);
      flash.userData = { life: 0.2, scaleSpeed: 10.0, isRing: true }; 
      this.particles.add(flash);
  }

  private resolveBeamClash(dt: number) {
      if (!this.beamClash || !this.player || !this.enemy) return;
      const bc = this.beamClash;
      const pChest = this.player.position.clone().add(new THREE.Vector3(0, 1.28, 0));
      const eChest = this.enemy.position.clone().add(new THREE.Vector3(0, 1.28, 0));
      const totalDist = Math.max(2.0, pChest.distanceTo(eChest));

      // Keep fighters locked upright facing each other while beams rage!
      this.player.velocity.set(0, 0, 0);
      if (bc.phase === 'STRUGGLE') {
          this.enemy.velocity.set(0, 0, 0);
          this.setYawFacing(this.player, this.enemy.position.x, this.enemy.position.z);
          this.setYawFacing(this.enemy, this.player.position.x, this.player.position.z);
          this.ensureClashBeam(this.player, this.enemy, this.player.getCurrentForm().auraColor || 0x38bdf8, 0xffffff);
          this.ensureClashBeam(this.enemy, this.player, this.enemy.getCurrentForm().auraColor || 0xfacc15, 0xffffff);

          // 4.5-second tug-of-war struggle — whoever has the higher % at 0.0s wins!
          bc.timeLeft = Math.max(0, bc.timeLeft - dt);
          const aiPush = this.difficulty === 'EASY' ? 11 : this.difficulty === 'HARD' ? 21 : 16;
          const wave = Math.sin(performance.now() * 0.005) * 3.5;
          bc.playerScore = Math.max(5, Math.min(95, bc.playerScore - (aiPush + wave) * dt));
          bc.enemyScore = 100 - bc.playerScore;

          const ratio = bc.playerScore / 100;
          const clashPt = pChest.clone().lerp(eChest, ratio);
          if (this.beamClashOrb) {
              this.beamClashOrb.position.copy(clashPt);
              const pulse = 1.0 + Math.sin(performance.now() * 0.025) * 0.16;
              this.beamClashOrb.scale.setScalar(pulse);
              this.beamClashOrb.children[2].rotation.z += dt * 7.5;
              this.beamClashOrb.children[2].rotation.x += dt * 3.2;
              this.beamClashOrb.children[3].rotation.y -= dt * 6.5;
          }
          // Scale beam lengths to meet at clashPt and thicken the stronger beam!
          const pThickness = 0.85 + ratio * 0.7;
          const eThickness = 0.85 + (1 - ratio) * 0.7;
          if (this.player.beamMesh) {
              const pLen = this.player.beamMesh.userData?.beamLength ?? 240;
              this.player.beamMesh.scale.set(pThickness, pThickness, Math.max(0.06, (totalDist * ratio) / pLen));
              this.player.beamMesh.lookAt(clashPt);
          }
          if (this.enemy.beamMesh) {
              const eLen = this.enemy.beamMesh.userData?.beamLength ?? 240;
              this.enemy.beamMesh.scale.set(eThickness, eThickness, Math.max(0.06, (totalDist * (1 - ratio)) / eLen));
              this.enemy.beamMesh.lookAt(clashPt);
          }
          this.cameraShake = Math.max(this.cameraShake, 0.14);

          if (bc.timeLeft <= 0) {
              bc.phase = 'FINISH';
              bc.finishTimer = 1.45;
              bc.winner = bc.playerScore >= 50 ? 'player' : 'enemy';
              if (this.isTutorial && bc.winner === 'player') this.tutorialClashDone = true;
              this.soundManager.playBeamFire();
              this.showCallout(
                  bc.winner === 'player' ? 'BEAM CLASH WON!' : 'OVERPOWERED!',
                  bc.winner === 'player' ? '#38bdf8' : '#ef4444',
                  1.5
              );
          }
      } else {
          // Dramatic FINISH animation: Winning beam EXPANDS huge and engulfs the loser!
          bc.finishTimer -= dt;
          const t = Math.min(1, 1 - Math.max(0, bc.finishTimer) / 1.45);
          const winner = bc.winner === 'player' ? this.player : this.enemy;
          const loser = bc.winner === 'player' ? this.enemy : this.player;
          const wChest = winner.position.clone().add(new THREE.Vector3(0, 1.28, 0));
          const lChest = loser.position.clone().add(new THREE.Vector3(0, 1.28, 0));

          const expand = 1.25 + t * 2.35; // Swells up to ~3.6x massive beam!
          const reachRatio = Math.min(1.25, 0.5 + t * 0.85);
          if (winner.beamMesh) {
              const wLen = winner.beamMesh.userData?.beamLength ?? 240;
              winner.beamMesh.scale.set(expand, expand, Math.max(0.10, (totalDist * reachRatio) / wLen));
              winner.beamMesh.lookAt(lChest);
          }
          if (loser.beamMesh) {
              const shrink = Math.max(0, 1 - t * 2.1);
              loser.beamMesh.scale.set(shrink, shrink, Math.max(0.01, shrink * 0.4));
              if (shrink <= 0.02) { loser.mesh.remove(loser.beamMesh); loser.beamMesh = null; }
          }
          if (this.beamClashOrb) {
              const surgePt = wChest.clone().lerp(lChest, Math.min(1, 0.5 + t * 0.7));
              this.beamClashOrb.position.copy(surgePt);
              this.beamClashOrb.scale.setScalar(1.3 + t * 1.9);
          }
          this.cameraShake = Math.max(this.cameraShake, 0.45 + t * 0.55);

          if (!this.beamClashFinishApplied && t >= 0.45) {
              this.beamClashFinishApplied = true;
              this.createMassiveExplosion(lChest, winner.getCurrentForm().auraColor || 0x38bdf8);
              const kb = loser.position.clone().sub(winner.position).normalize().multiplyScalar(44);
              kb.y += 7;
              loser.takeDamage(this.isTutorial ? 10 : 48, kb, 65);
          }

          if (bc.finishTimer <= 0) {
              if (this.player.beamMesh) { this.player.mesh.remove(this.player.beamMesh); this.player.beamMesh = null; }
              if (this.enemy.beamMesh) { this.enemy.mesh.remove(this.enemy.beamMesh); this.enemy.beamMesh = null; }
              if (this.beamClashOrb) { this.specialFxGroup.remove(this.beamClashOrb); this.beamClashOrb = null; }
              winner.setState(CharacterState.IDLE);
              this.beamClash = null;
          }
      }
  }
  private updateCamera() {
      if (this.isMenu) return; 
      if (!this.player || !this.enemy) return;
      
      const center = this.player.position.clone().lerp(this.enemy.position, 0.5);
      
      if (this.gameEnded) {
          const winner = this.player.health > 0 ? this.player : this.enemy;
          const offset = new THREE.Vector3(0, 2, 4).applyAxisAngle(new THREE.Vector3(0,1,0), Date.now()*0.0005);
          this.camera.position.lerp(winner.position.clone().add(offset), 0.05);
          this.camera.lookAt(winner.position);
          return;
      }

      if (this.introTimer > 0.35) {
          const p = 1 - Math.max(0, Math.min(1, (this.introTimer - 0.35) / Math.max(0.01, this.introDuration - 0.35)));
          const ease = 1 - Math.pow(1 - p, 3);
          const angle = THREE.MathUtils.lerp(1.22, 0.22, ease);
          const radius = THREE.MathUtils.lerp(20.5, 13.8, ease);
          const height = THREE.MathUtils.lerp(6.4, 2.5, ease);
          const targetCam = new THREE.Vector3(
              center.x + Math.sin(angle) * radius,
              center.y + height,
              center.z + Math.cos(angle) * radius
          );
          this.camera.position.lerp(targetCam, 0.14);
          this.camera.lookAt(center.x, center.y + 1.25, center.z);
          this.cameraFovTarget = THREE.MathUtils.lerp(68, 60, ease);
          this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.cameraFovTarget, 0.12);
          this.camera.updateProjectionMatrix();
          return;
      }

      // Undo previous frame's visual shake offset so shaking never accumulates or shifts camera distance!
      this.camera.position.sub(this.lastShakeOffset);
      this.lastShakeOffset.set(0, 0, 0);

      if (this.beamClash) {
          const time = Date.now() * 0.0008;
          const focus = this.beamClashOrb ? this.beamClashOrb.position : center;
          if (this.beamClash.phase === 'FINISH' && this.beamClash.winner) {
              const winner = this.beamClash.winner === 'player' ? this.player : this.enemy;
              const side = new THREE.Vector3().subVectors(this.enemy.position, this.player.position).setY(0).normalize();
              const right = new THREE.Vector3(-side.z, 0, side.x);
              const targetCam = winner.position.clone().addScaledVector(right, 11).add(new THREE.Vector3(0, 3.2, 0));
              this.camera.position.lerp(targetCam, 0.12);
              this.camera.lookAt(focus);
          } else {
              this.camera.position.x = focus.x + Math.sin(time) * 18;
              this.camera.position.z = focus.z + Math.cos(time) * 18;
              this.camera.position.y = focus.y + 2.8;
              this.camera.lookAt(focus);
          }
      } else {
          // Orbital DBZ over-the-shoulder camera:
          // Uses pure horizontal yaw + constant radius orbiting around the player so:
          //  - knockback NEVER blasts the player past the camera (no front-face stare!)
          //  - aerial melee pursuit NEVER tilts/flips the right vector
          //  - side swaps & vanishes smoothly orbit outside the shoulder instead of cutting through the chest
          //  - Z-Vanish Follow-Up / Pursuit locks cleanly to seq.camSideSign
          const shortestAngleDelta = (from: number, to: number) => {
              let d = to - from;
              while (d > Math.PI) d -= Math.PI * 2;
              while (d < -Math.PI) d += Math.PI * 2;
              return d;
          };

          const isCharging = this.player.state === CharacterState.KI_CHARGE || this.player.state === CharacterState.TRANSFORM;
          const isDramatic = this.player.state === CharacterState.DRAGON_FIST || this.player.state === CharacterState.SPECIAL_SPHERE_PREP || this.player.state === CharacterState.BEAM_PREP;
          const isCloseMelee = this.player.state >= CharacterState.ATTACK_LIGHT_1 && this.player.state <= CharacterState.ATTACK_HEAVY;
          const isPursuitDash = this.player.isZBurstDashing;
          const rawPlayerHit = this.player.state === CharacterState.HIT_STUN || this.player.state === CharacterState.KNOCKBACK;

          if (rawPlayerHit) {
              // Hold gentle pullback briefly across multi-hit combos so camera never yo-yos between hits!
              this.playerHitGraceTimer = 0.45;
              this.cameraFovTarget = 60;
          } else if (this.playerHitGraceTimer > 0) {
              this.playerHitGraceTimer = Math.max(0, this.playerHitGraceTimer - (1 / 60));
          }
          const isPlayerHit = rawPlayerHit || this.playerHitGraceTimer > 0;

          const dx = this.player.position.x - this.enemy.position.x;
          const dz = this.player.position.z - this.enemy.position.z;
          const horizDist = Math.hypot(dx, dz);
          const dist = this.player.position.distanceTo(this.enemy.position);

          // Pure horizontal target yaw (ALWAYS directly behind player's back facing enemy — never sideways or snapping!)
          let desiredYaw = this.smoothCamYaw;
          if (horizDist > 2.2) {
              desiredYaw = Math.atan2(dx, dz);
          }

          if (!this.cameraInitialized) {
              this.smoothCamYaw = desiredYaw;
              this.smoothCamY = this.player.position.y + 2.35;
              this.smoothLookAt.copy(this.player.position).lerp(this.enemy.position, 0.48);
              this.smoothLookAt.y += 1.18;
              this.cameraInitialized = true;
          }

          const yawDelta = shortestAngleDelta(this.smoothCamYaw, desiredYaw);
          const isVanishIntercept = !!this.pendingVanishSeq && this.pendingVanishSeq.phase !== 'DEPART';

          // Strictly rate-limit camera angular velocity so damage hits and crossovers NEVER cause instant angle snaps!
          const yawLerp = isPlayerHit
              ? 0.08
              : isVanishIntercept
                  ? 0.16
                  : isPursuitDash
                      ? 0.14
                      : isCloseMelee
                          ? 0.12
                          : 0.11;
          const maxYawStep = isPlayerHit ? 0.065 : isVanishIntercept ? 0.13 : 0.11;
          const rawStep = yawDelta * yawLerp;
          this.smoothCamYaw += THREE.MathUtils.clamp(rawStep, -maxYawStep, maxYawStep);
          this.smoothDirBack.set(Math.sin(this.smoothCamYaw), 0, Math.cos(this.smoothCamYaw));
          const dirBack = this.smoothDirBack;
          const right = new THREE.Vector3(dirBack.z, 0, -dirBack.x);

          // Steady, comfortable distance & shoulder bias (zero jarring zooms on damage or pursuit)
          const targetCamDist = isVanishIntercept
              ? 8.4
              : isPlayerHit
                  ? Math.max(7.2, Math.min(10.0, dist * 0.44 + 5.8))
                  : isDramatic
                      ? 7.5
                      : isCharging
                          ? 6.7
                          : isPursuitDash
                              ? Math.max(7.2, Math.min(9.4, dist * 0.28 + 6.2))
                              : isCloseMelee
                                  ? 6.5
                                  : Math.max(6.5, Math.min(10.4, dist * 0.48 + 4.5));

          const targetSideBias = isVanishIntercept
              ? 1.2
              : isDramatic && this.player.state === CharacterState.SPECIAL_SPHERE_PREP
                  ? 2.85
                  : isPlayerHit
                      ? 1.35
                      : isCharging
                          ? 1.05
                          : isCloseMelee
                              ? 1.05
                              : 1.15;

          const targetHeightOffset = isVanishIntercept
              ? 2.55
              : isPlayerHit
                  ? 2.5
                  : isDramatic
                      ? 2.7
                      : isCharging
                          ? 2.8
                          : isPursuitDash
                              ? 2.45
                              : isCloseMelee
                                  ? 2.2
                                  : 2.35;

          this.smoothCamDist = THREE.MathUtils.lerp(this.smoothCamDist, targetCamDist, isVanishIntercept ? 0.14 : isPlayerHit ? 0.08 : 0.09);
          this.smoothSideBias = THREE.MathUtils.lerp(this.smoothSideBias, targetSideBias, isVanishIntercept ? 0.16 : 0.08);
          this.smoothHeightOffset = THREE.MathUtils.lerp(this.smoothHeightOffset, targetHeightOffset, 0.09);

          // Gentle vertical follow with mild enemy pitch hint (clamped so steep aerial fights stay readable)
          const verticalDiff = THREE.MathUtils.clamp((this.enemy.position.y - this.player.position.y) * 0.18, -1.8, 1.8);
          const desiredCamX = this.player.position.x + dirBack.x * this.smoothCamDist + right.x * this.smoothSideBias;
          const desiredCamZ = this.player.position.z + dirBack.z * this.smoothCamDist + right.z * this.smoothSideBias;
          const groundAtCam = this.calculateTerrainHeight(desiredCamX, desiredCamZ);
          const desiredCamY = Math.max(groundAtCam + 1.25, this.player.position.y + this.smoothHeightOffset - verticalDiff * 0.35);

          this.smoothCamY = THREE.MathUtils.lerp(this.smoothCamY, desiredCamY, isVanishIntercept ? 0.18 : 0.14);

          // Place camera directly on the smooth orbital ring around the player:
          // guarantees player never flies past the camera during knockback or pursuit!
          this.camera.position.set(desiredCamX, this.smoothCamY, desiredCamZ);

          const lookBlend = isVanishIntercept ? 0.50 : isPlayerHit ? 0.44 : isCharging ? 0.34 : isCloseMelee ? 0.50 : 0.48;
          const desiredLook = this.player.position.clone().lerp(this.enemy.position, lookBlend);
          desiredLook.y += isCharging ? 1.55 : this.player.state === CharacterState.SPECIAL_SPHERE_PREP ? 1.75 : 1.2;
          this.smoothLookAt.lerp(desiredLook, isVanishIntercept ? 0.28 : isPursuitDash ? 0.24 : isPlayerHit ? 0.22 : 0.22);
          this.camera.lookAt(this.smoothLookAt);
      }

      // Clamped, smooth FOV transitions (no harsh 52°->72° whiplash!)
      const safeFovTarget = THREE.MathUtils.clamp(this.cameraFovTarget, 56, 66);
      if (Math.abs(this.camera.fov - safeFovTarget) > 0.08) {
          this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, safeFovTarget, 0.08);
          this.camera.updateProjectionMatrix();
      }

      // Lateral & vertical-only screen shake (ZERO forward/backward Z-axis zoom jitter!)
      if (this.cameraShake > 0.01) {
          if (this.cameraShakeEnabled) {
              const amp = Math.min(0.52, this.cameraShake * 0.28);
              this.lastShakeOffset.set(
                  (Math.random() - 0.5) * amp,
                  (Math.random() - 0.5) * amp,
                  0
              ).applyQuaternion(this.camera.quaternion);
              this.camera.position.add(this.lastShakeOffset);
          }
          this.cameraShake *= 0.82;
      } else {
          this.cameraShake = 0;
      }
  }

  private createSonicBoomRing(pos: THREE.Vector3, dir: THREE.Vector3, colorHex: number, scale = 1.0) {
      if (this.particles.children.length > 90) return;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(this.sharedTorusGeo, mat);
      ring.scale.setScalar(scale);
      ring.position.copy(pos);
      const target = pos.clone().add(dir.lengthSq() > 0.001 ? dir : new THREE.Vector3(0, 0, 1));
      ring.lookAt(target);
      ring.userData = { life: 0.28, maxLife: 0.28, scaleSpeed: 9.5, isRing: true, sharedGeo: true };
      this.particles.add(ring);

      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      const whiteRing = new THREE.Mesh(this.sharedTorusGeo, whiteMat);
      whiteRing.scale.setScalar(scale * 0.68);
      whiteRing.position.copy(pos);
      whiteRing.lookAt(target);
      whiteRing.userData = { life: 0.22, maxLife: 0.22, scaleSpeed: 12.0, isRing: true, sharedGeo: true };
      this.particles.add(whiteRing);
  }

  private createVanishBurst(pos: THREE.Vector3, dir: THREE.Vector3, colorHex: number) {
      if (this.particles.children.length > 90) return;
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(this.sharedRingGeo, mat);
      ring.scale.setScalar(0.8);
      ring.position.copy(pos);
      ring.lookAt(this.camera.position);
      ring.userData = { life: 0.18, maxLife: 0.18, scaleSpeed: 13.0, isRing: true, sharedGeo: true };
      this.particles.add(ring);

      const tintMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const tintRing = new THREE.Mesh(this.sharedTorusGeo, tintMat);
      tintRing.scale.setScalar(0.78);
      tintRing.position.copy(pos);
      tintRing.lookAt(pos.clone().add(dir));
      tintRing.userData = { life: 0.22, maxLife: 0.22, scaleSpeed: 10.5, isRing: true, sharedGeo: true };
      this.particles.add(tintRing);

      // Sharp anime blink warp streaks
      for (let i = 0; i < 4; i++) {
          const sMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : colorHex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
          const streak = new THREE.Mesh(this.sharedBoxGeo, sMat);
          streak.scale.set(0.05, 0.05, 2.6);
          streak.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.9));
          streak.lookAt(streak.position.clone().add(dir));
          streak.userData = { life: 0.16, maxLife: 0.16, scaleSpeed: 3.5, isRing: true, sharedGeo: true };
          this.particles.add(streak);
      }
  }

  private spawnAfterimage(char: CharacterController) {
      this.spawnAfterimageAt(char, char.position, 0.42);
  }

  private spawnAfterimageAt(char: CharacterController, pos: THREE.Vector3, startOpacity = 0.42) {
      if (this.afterimages.length >= 12) {
          const oldest = this.afterimages.shift()!;
          this.afterimageGroup.remove(oldest.group);
          oldest.mat.dispose();
      }
      const col = new THREE.Color(char.getCurrentForm().auraColor);
      const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: startOpacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
      });
      const g = new THREE.Group();
      const body = new THREE.Mesh(this.sharedBoxGeo, mat);
      body.scale.set(0.55, 0.9, 0.35);
      body.position.y = 1.15;
      g.add(body);
      const head = new THREE.Mesh(this.sharedSphereGeo, mat);
      head.position.y = 1.78;
      g.add(head);
      const lLeg = new THREE.Mesh(this.sharedBoxGeo, mat);
      lLeg.scale.set(0.22, 0.72, 0.22);
      lLeg.position.set(0.16, 0.4, 0);
      g.add(lLeg);
      const rLeg = new THREE.Mesh(this.sharedBoxGeo, mat);
      rLeg.scale.set(0.22, 0.72, 0.22);
      rLeg.position.set(-0.16, 0.4, 0);
      g.add(rLeg);
      g.position.copy(pos);
      g.quaternion.copy(char.mesh.quaternion);
      g.scale.copy(char.mesh.scale);
      if (char.state === CharacterState.DASH) {
          g.rotateX(Math.PI * 0.42);
      }
      if (this.afterimages.length >= 12) {
          const oldest = this.afterimages.shift()!;
          this.afterimageGroup.remove(oldest.group);
          oldest.mat.dispose();
      }
      this.afterimageGroup.add(g);
      this.afterimages.push({ group: g, mat, life: 0.24, maxLife: 0.24, startOpacity: 0.38 });
  }

  private buildPoseClone(source: THREE.Object3D, ghostMat: THREE.MeshBasicMaterial): THREE.Object3D | null {
      if (!source.visible) return null;
      if (
          (source as THREE.Light).isLight ||
          (source as THREE.Sprite).isSprite ||
          (source as THREE.Line).isLine ||
          (source as THREE.Points).isPoints
      ) {
          return null;
      }
      const meshSrc = source as THREE.Mesh;
      if (meshSrc.isMesh) {
          const clone = new THREE.Mesh(meshSrc.geometry, ghostMat);
          clone.position.copy(meshSrc.position);
          clone.quaternion.copy(meshSrc.quaternion);
          clone.scale.copy(meshSrc.scale);
          clone.renderOrder = 2;
          return clone;
      }
      const group = new THREE.Group();
      group.position.copy(source.position);
      group.quaternion.copy(source.quaternion);
      group.scale.copy(source.scale);
      for (const child of source.children) {
          const childClone = this.buildPoseClone(child, ghostMat);
          if (childClone) group.add(childClone);
      }
      return group.children.length > 0 ? group : null;
  }

  private spawnMeleeAfterimage(char: CharacterController) {
      if (!char.mesh.visible) return;
      if (this.afterimages.length >= 12) {
          const oldest = this.afterimages.shift()!;
          this.afterimageGroup.remove(oldest.group);
          oldest.mat.dispose();
      }
      const col = new THREE.Color(char.getCurrentForm().auraColor);
      col.lerp(new THREE.Color(0xffffff), 0.28);
      const startOpacity = 0.28;
      const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: startOpacity,
          blending: THREE.NormalBlending,
          depthWrite: false,
      });
      const poseClone = this.buildPoseClone(char.rig.hips, mat);
      if (!poseClone) {
          mat.dispose();
          return;
      }
      const wrapper = new THREE.Group();
      wrapper.position.copy(char.position);
      wrapper.quaternion.copy(char.mesh.quaternion);
      wrapper.scale.copy(char.mesh.scale);
      wrapper.add(poseClone);
      this.afterimageGroup.add(wrapper);
      this.afterimages.push({ group: wrapper, mat, life: 0.20, maxLife: 0.20, startOpacity, easeOut: true });
  }

  private createMeleeSpeedLines(pos: THREE.Vector3, dir: THREE.Vector3, colorHex: number) {
      if (this.particles.children.length > 90) return;
      const normDir = dir.lengthSq() > 0.001 ? dir.clone().normalize() : new THREE.Vector3(0, 0, 1);
      const upRef = Math.abs(normDir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(normDir, upRef).normalize();
      const perp = new THREE.Vector3().crossVectors(normDir, side).normalize();
      for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
          const radius = 0.45 + Math.random() * 0.85;
          const offset = side.clone().multiplyScalar(Math.cos(angle) * radius).addScaledVector(perp, Math.sin(angle) * radius);
          const startPos = pos.clone().add(offset).addScaledVector(normDir, -0.5);
          const sMat = new THREE.MeshBasicMaterial({
              color: i % 2 === 0 ? 0xffffff : colorHex,
              transparent: true,
              opacity: 0.65,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
          });
          const streak = new THREE.Mesh(this.sharedBoxGeo, sMat);
          streak.scale.set(0.035, 0.035, 1.35 + Math.random() * 0.85);
          streak.position.copy(startPos);
          streak.lookAt(startPos.clone().add(normDir));
          streak.userData = {
              vel: normDir.clone().multiplyScalar(0.55 + Math.random() * 0.35),
              life: 0.14 + Math.random() * 0.06,
              maxLife: 0.20,
              startOpacity: 0.65,
              sharedGeo: true,
          };
          this.particles.add(streak);
      }
  }

  private updateAfterimages(dt: number) {
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
          const a = this.afterimages[i];
          a.life -= dt;
          if (a.life <= 0) {
              this.afterimageGroup.remove(a.group);
              a.mat.dispose();
              this.afterimages.splice(i, 1);
          } else {
              const t = Math.max(0, a.life / a.maxLife);
              a.mat.opacity = (a.easeOut ? t * t : t) * a.startOpacity;
          }
      }
  }

  private createImpactEffect(pos: THREE.Vector3, colorHex = 0xffff55, isHeavy = false) {
      if (this.particles.children.length > 90) return;
      const sc = isHeavy ? 1.85 : 1.1;

      // 1. Crisp 3D anime starburst flash cross (shared geometry — zero GC thrash!)
      for (let i = 0; i < 3; i++) {
          const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
          const spike = new THREE.Mesh(this.sharedBoxGeo, flashMat);
          spike.scale.set(0.07 * sc, 1.75 * sc, 0.07 * sc);
          spike.position.copy(pos);
          spike.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
          spike.userData = { life: 0.10, maxLife: 0.10, startOpacity: 0.82, scaleSpeed: 5.5, isRing: true, sharedGeo: true };
          this.particles.add(spike);
      }

      // 2. Expanding additive shockwave ring facing camera
      const ringMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(this.sharedRingGeo, ringMat);
      ring.scale.setScalar(sc * 0.9);
      ring.position.copy(pos);
      ring.lookAt(this.camera.position);
      ring.userData = { life: isHeavy ? 0.28 : 0.18, maxLife: isHeavy ? 0.28 : 0.18, startOpacity: 0.78, scaleSpeed: isHeavy ? 11.5 : 8.5, isRing: true, sharedGeo: true };
      this.particles.add(ring);

      // 3. Fast elongated flying hit sparks
      const sparkCount = isHeavy ? 12 : 7;
      for (let i = 0; i < sparkCount; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : colorHex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
          const mesh = new THREE.Mesh(this.sharedBoxGeo, mat);
          mesh.scale.set(0.055, 0.055, 0.92 * sc);
          mesh.position.copy(pos);
          const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
          mesh.lookAt(pos.clone().add(dir));
          mesh.userData = { vel: dir.multiplyScalar((isHeavy ? 1.25 : 0.78) + Math.random() * 0.45), life: 0.20 + Math.random() * 0.14, maxLife: 0.34, startOpacity: 0.95, sharedGeo: true };
          this.particles.add(mesh);
      }
  }
  private createBlockEffect(pos: THREE.Vector3) {
      if (this.particles.children.length > 90) return;
      for (let i = 0; i < 6; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
          const mesh = new THREE.Mesh(this.sharedBoxGeo, mat);
          mesh.scale.set(0.1, 0.1, 0.55);
          mesh.position.copy(pos);
          const dir = new THREE.Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize();
          mesh.lookAt(pos.clone().add(dir));
          mesh.userData = { vel: dir.multiplyScalar(0.75), life: 0.24, maxLife: 0.24, sharedGeo: true };
          this.particles.add(mesh);
      }
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(this.sharedRingGeo, ringMat);
      ring.scale.setScalar(0.85);
      ring.position.copy(pos); ring.lookAt(this.camera.position); ring.userData = { life: 0.24, maxLife: 0.24, scaleSpeed: 8.0, isRing: true, sharedGeo: true };
      this.particles.add(ring);
  }
  private setParticleOpacity(obj: THREE.Object3D, opacity: number) {
      const clamped = Math.max(0, opacity);
      const applyToObj = (node: THREE.Object3D) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
              if ('opacity' in mat) {
                  (mat as THREE.MeshBasicMaterial).opacity = clamped;
              }
          }
      };
      if ((obj as THREE.Mesh).isMesh) {
          applyToObj(obj);
      } else {
          obj.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) applyToObj(child);
          });
      }
  }

  private disposeParticleObject(obj: THREE.Object3D) {
      const disposeMesh = (node: THREE.Object3D, sharedGeo: boolean) => {
          const mesh = node as THREE.Mesh;
          if (!sharedGeo && mesh.geometry) {
              mesh.geometry.dispose();
          }
          if (mesh.material) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const mat of mats) mat.dispose();
          }
      };
      const sharedGeo = Boolean(obj.userData?.sharedGeo);
      if ((obj as THREE.Mesh).isMesh) {
          disposeMesh(obj, sharedGeo);
      } else {
          obj.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) disposeMesh(child, sharedGeo || Boolean(child.userData?.sharedGeo));
          });
      }
  }

  private updateParticles(dt: number) {
      for (let i = this.particles.children.length - 1; i >= 0; i--) {
          const p = this.particles.children[i];
          if (typeof p.userData.life !== 'number') continue;
          p.userData.life -= dt;
          if (p.userData.isRing) {
              const s = 1.0 + dt * (p.userData.scaleSpeed ?? 8.0);
              p.scale.multiplyScalar(s);
              const maxL = p.userData.maxLife || 0.3;
              const peak = p.userData.startOpacity ?? 1.0;
              this.setParticleOpacity(p, (p.userData.life / maxL) * peak);
          } else if (p.userData.baseY !== undefined) {
              p.position.y += p.userData.speed;
              p.scale.multiplyScalar(0.985);
              if (p.position.y > 10 || p.scale.x < 0.12) { p.position.y = 0; p.scale.setScalar(1); }
              p.userData.life += dt;
          } else {
              if (p.userData.vel) p.position.add(p.userData.vel);
              p.scale.multiplyScalar(0.88);
              if (p.userData.maxLife) {
                  const peak = p.userData.startOpacity ?? 1.0;
                  this.setParticleOpacity(p, (p.userData.life / p.userData.maxLife) * peak);
              }
          }
          
          if (p.userData.life <= 0 && p.userData.baseY === undefined) {
              this.disposeParticleObject(p);
              this.particles.remove(p);
          }
      }
  }

  private getGroundCrackTexture(): THREE.CanvasTexture {
      if (this.sharedCrackTex) return this.sharedCrackTex;
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.45);
      grad.addColorStop(0, 'rgba(20, 16, 12, 0.72)');
      grad.addColorStop(0.55, 'rgba(38, 30, 22, 0.42)');
      grad.addColorStop(1, 'rgba(38, 30, 22, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18, 14, 10, 0.88)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
          const baseAng = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          let r = 18;
          for (let s = 0; s < 4; s++) {
              r += 18 + Math.random() * 14;
              const a = baseAng + (Math.random() - 0.5) * 0.25;
              ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
          ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.sharedCrackTex = tex;
      return tex;
  }

  private clearDebrisAndCracks() {
      for (const d of this.debrisList) {
          (d.mesh.material as THREE.Material).dispose();
          this.debrisGroup.remove(d.mesh);
      }
      this.debrisList = [];
      for (const c of this.crackList) {
          (c.mesh.material as THREE.Material).dispose();
          this.debrisGroup.remove(c.mesh);
      }
      this.crackList = [];
  }

  private damageObstacle(obs: DestructibleObstacle, amount: number, hitPos: THREE.Vector3): boolean {
      if (obs.destroyed) return false;
      obs.shakeTimer = Math.max(obs.shakeTimer, 0.28);
      if (obs.indestructible) {
          this.spawnDebrisBurst(hitPos, obs.material, obs.color, 4, 0.7);
          this.cameraShake = Math.max(this.cameraShake, 0.22);
          return false;
      }
      obs.hp -= amount;
      if (obs.hp <= 0) {
          obs.destroyed = true;
          obs.mesh.visible = false;
          if (obs.extraMeshes) {
              for (const em of obs.extraMeshes) em.visible = false;
          }
          const blastPt = new THREE.Vector3(obs.position.x, obs.position.y + Math.min(3.2, obs.height * 0.4), obs.position.z);
          this.spawnDebrisBurst(blastPt, obs.material, obs.color, 18, 1.35);
          this.spawnDustRing(blastPt, obs.material === 'WOOD' ? 0xb5aa88 : 0xd5ccc0, Math.min(7.5, Math.max(4.0, obs.radius * 2.2)));
          this.spawnGroundCrack(obs.position.x, obs.position.y, obs.position.z, Math.min(2.2, Math.max(0.85, obs.radius * 0.55)));
          this.cameraShake = Math.max(this.cameraShake, 0.95);
          this.soundManager.playHeavyAttack();
          return true;
      }
      return false;
  }

  private triggerGroundSlamBurst(x: number, y: number, z: number, power: number) {
      const pt = new THREE.Vector3(x, y + 0.35, z);
      const chunkCol =
          this.currentMap === 'NAMEK' ? 0xd8cdb4 :
          this.currentMap === 'CANYON' ? 0xb85c34 :
          this.currentMap === 'WASTELAND' ? 0x4b342b :
          this.currentMap === 'TIME_CHAMBER' ? 0xdbeafe :
          this.currentMap === 'NULL_REALM' ? 0x524c6b :
          this.currentMap === 'RUINS' ? 0x62706b :
          this.currentMap === 'KAME_HOUSE' ? 0xe8d098 :
          0x8c7d65;
      this.spawnDebrisBurst(pt, 'ROCK', chunkCol, Math.round(12 + power * 6), 0.95 + power * 0.35);
      this.spawnDustRing(new THREE.Vector3(x, y + 0.18, z), chunkCol, 4.4 + power * 2.8);
      this.spawnGroundCrack(x, y, z, 0.85 + power * 0.55);
      this.cameraShake = Math.max(this.cameraShake, Math.min(1.45, 0.45 + power * 0.55));
      this.soundManager.playHit(power > 1.0);
  }

  private spawnDebrisBurst(pos: THREE.Vector3, material: ObstacleMaterialKind, colorHex: number, count: number, power: number) {
      const maxDebris = 90;
      if (this.debrisList.length > maxDebris) return;
      const altColor = material === 'WOOD' ? 0x6c4625 : material === 'METAL' ? 0x3b444c : 0x5c5346;
      const actualCount = Math.min(count, maxDebris - this.debrisList.length);
      for (let i = 0; i < actualCount; i++) {
          const useAlt = i % 3 === 0;
          const mat = new THREE.MeshStandardMaterial({
              color: useAlt ? altColor : colorHex,
              roughness: material === 'METAL' ? 0.38 : 0.88,
              metalness: material === 'METAL' ? 0.55 : 0.05,
              transparent: true,
              opacity: 1.0,
          });
          const mesh = new THREE.Mesh(this.sharedChunkGeo, mat);
          const sc = (0.45 + Math.random() * 0.95) * Math.min(1.5, 0.75 + power * 0.35);
          mesh.scale.set(sc * (0.7 + Math.random() * 0.7), sc * (0.6 + Math.random() * 0.8), sc * (0.7 + Math.random() * 0.7));
          mesh.position.set(
              pos.x + (Math.random() - 0.5) * 1.4,
              pos.y + Math.random() * 0.8,
              pos.z + (Math.random() - 0.5) * 1.4
          );
          const ang = Math.random() * Math.PI * 2;
          const spd = (5.5 + Math.random() * 14.5) * power;
          const vel = new THREE.Vector3(Math.cos(ang) * spd, (6.5 + Math.random() * 13.5) * power, Math.sin(ang) * spd);
          const rotVel = new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
          const life = 0.95 + Math.random() * 0.85;
          this.debrisGroup.add(mesh);
          this.debrisList.push({ mesh, vel, rotVel, life, maxLife: life, baseScale: sc });
      }
  }

  private spawnDustRing(pos: THREE.Vector3, colorHex: number, targetScale: number) {
      if (this.particles.children.length > 96) return;
      const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
          depthWrite: false,
      });
      const ring = new THREE.Mesh(this.sharedDustRingGeo, mat);
      ring.position.copy(pos);
      ring.scale.setScalar(0.65);
      ring.userData = {
          life: 0.42,
          maxLife: 0.42,
          startOpacity: 0.58,
          scaleSpeed: targetScale * 2.1,
          isRing: true,
          sharedGeo: true,
      };
      this.particles.add(ring);
  }

  private spawnGroundCrack(x: number, y: number, z: number, scale: number) {
      if (this.crackList.length >= 16) {
          const old = this.crackList.shift();
          if (old) {
              (old.mesh.material as THREE.Material).dispose();
              this.debrisGroup.remove(old.mesh);
          }
      }
      const mat = new THREE.MeshBasicMaterial({
          map: this.getGroundCrackTexture(),
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(this.sharedCrackGeo, mat);
      mesh.position.set(x, y + 0.08, z);
      mesh.rotation.y = Math.random() * Math.PI * 2;
      mesh.scale.setScalar(scale);
      this.debrisGroup.add(mesh);
      this.crackList.push({ mesh, life: 14.0, maxLife: 14.0 });
  }

  private updateDebrisAndObstacles(dt: number) {
      // Tremble damaged non-destroyed obstacles
      for (let i = 0; i < this.obstacles.length; i++) {
          const obs = this.obstacles[i];
          if (obs.destroyed || obs.shakeTimer <= 0) continue;
          obs.shakeTimer = Math.max(0, obs.shakeTimer - dt);
          if (obs.shakeTimer > 0) {
              const amp = obs.shakeTimer * 1.1;
              obs.mesh.position.x = obs.baseX + Math.sin(obs.shakeTimer * 68) * amp;
              obs.mesh.position.z = obs.baseZ + Math.cos(obs.shakeTimer * 54) * amp;
          } else {
              obs.mesh.position.x = obs.baseX;
              obs.mesh.position.z = obs.baseZ;
          }
      }
      // Update flying rock/wood debris chunks with gravity & bounce
      for (let i = this.debrisList.length - 1; i >= 0; i--) {
          const d = this.debrisList[i];
          d.life -= dt;
          if (d.life <= 0) {
              (d.mesh.material as THREE.Material).dispose();
              this.debrisGroup.remove(d.mesh);
              this.debrisList.splice(i, 1);
              continue;
          }
          d.vel.y -= 32 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          d.mesh.rotation.x += d.rotVel.x * dt;
          d.mesh.rotation.y += d.rotVel.y * dt;
          d.mesh.rotation.z += d.rotVel.z * dt;
          const gy = this.calculateTerrainHeight(d.mesh.position.x, d.mesh.position.z) + 0.18;
          if (d.mesh.position.y < gy) {
              d.mesh.position.y = gy;
              d.vel.y = Math.abs(d.vel.y) * 0.36;
              d.vel.x *= 0.72;
              d.vel.z *= 0.72;
              d.rotVel.multiplyScalar(0.65);
          }
          if (d.life < 0.35) {
              const f = d.life / 0.35;
              (d.mesh.material as THREE.MeshStandardMaterial).opacity = f;
          }
      }
      // Slowly fade old ground crack decals
      for (let i = this.crackList.length - 1; i >= 0; i--) {
          const c = this.crackList[i];
          c.life -= dt;
          if (c.life <= 0) {
              (c.mesh.material as THREE.Material).dispose();
              this.debrisGroup.remove(c.mesh);
              this.crackList.splice(i, 1);
          } else if (c.life < 2.5) {
              (c.mesh.material as THREE.MeshBasicMaterial).opacity = (c.life / 2.5) * 0.78;
          }
      }
  }
}