import * as THREE from 'three';
import { CharacterState, ATTACK_DATA, FrameData, CharacterForm, SpecialAttack, SpecialAttackKind, SpecialAnimStyle } from '../types';
import { buildCharacterRig, buildCharacterHair, OutfitConfig } from './CharacterModelBuilder';
import { getFaceTexture, getHairTexture } from './CharacterTextures';
import { CharacterAuraSystem } from './AuraSystem';
import { getMovementProfile, resolveSpecialAnimStyle, MovementProfile } from './SpecialStyleResolver';
import { getUniqueAttack } from './attacks/AttackRegistry';
import { AttackPhase, PoseContext } from './attacks/AttackAnimTypes';
import { getRosterBaseScale, getRosterEntry, getRosterHairColor, CharacterStyle } from './RosterData';
import { applyFormVisualOverlays, updateFormLightning } from './CharacterFormParts';
export type { CharacterStyle };

// Complex Rig Interface
interface Rig {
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
  aura: THREE.Group;
  
  // Dash Aura System
  dashGroup: THREE.Group;
  
  guardShield: THREE.Mesh;
  hairMat: THREE.MeshToonMaterial;
  auraMat: THREE.MeshBasicMaterial;
  skinMat: THREE.MeshToonMaterial;
  skinPlainMat: THREE.MeshToonMaterial;
  skinNeckMat: THREE.MeshToonMaterial;
  skinTorsoMat: THREE.MeshToonMaterial;
  clothTorsoMat: THREE.MeshToonMaterial;
  abMat: THREE.MeshToonMaterial;
  pantsMat: THREE.MeshToonMaterial;
  pelvisMat: THREE.MeshToonMaterial;
  beltMat: THREE.MeshToonMaterial;
  wristMat: THREE.MeshToonMaterial;
  bootMat: THREE.MeshToonMaterial;
  bootFootMat: THREE.MeshToonMaterial;
  secMat: THREE.MeshToonMaterial;
  faceMat: THREE.MeshToonMaterial;
  outfitConfig: OutfitConfig;
  // Dynamic parts for material updates
  eyebrows: THREE.Mesh[]; 
}



export class CharacterController {
  public mesh: THREE.Group;
  public rig: Rig;
  public state: CharacterState = CharacterState.IDLE;
  public position: THREE.Vector3 = new THREE.Vector3();
  public velocity: THREE.Vector3 = new THREE.Vector3();
  public rotation: THREE.Euler = new THREE.Euler();
  public target: CharacterController | null = null;
  public style: CharacterStyle;
  
  // Stats
  public health: number = 2600;
  public maxHealth: number = 2600;
  public ki: number = 50;
  public maxKi: number = 100;
  public isDead: boolean = false;
  
  // Transformation Logic
  public forms: CharacterForm[] = [];
  public currentFormIndex: number = 0;
  public isTransformed: boolean = false;

  // Frame Logic
  public frameTimer: number = 0;
  public comboCounter: number = 0;
  public isGrounded: boolean = false;
  public hitStunDuration: number = 20;
  public currentAttackId: number = 0;
  public lastAttackHitCount: number = 0;
  public afterimageTimer: number = 0;
  public isZBurstDashing: boolean = false;
  public invulnTimer: number = 0;
  public vanishHideTimer: number = 0;
  public auraSystem!: CharacterAuraSystem;

  // DBZ: Kakarot Surge Mode, Special Attacks & Telegraph Juice
  public surge: number = 0;
  public maxSurge: number = 100;
  public isSurgeActive: boolean = false;
  public surgeTimer: number = 0;
  public activeSpecial: SpecialAttack | null = null;
  public activeSpecialStyle: SpecialAnimStyle | null = null;
  public activeSpecialElapsedMs: number = 0;
  public activeSpecialPhase: AttackPhase = 'PREP';
  public unblockableTelegraph: number = 0;
  public squashY: number = 1.0;
  public uiDodgeTimer: number = 0;
  public uiDodgeSide: number = 1;
  
  // Beam & Special VFX
  public beamMesh: THREE.Group | null = null; 
  public energyWeaponMesh: THREE.Group | null = null;

  private baseColor: number;
  private baseHairColor: number = 0x111111;

  constructor(color: number, startPos: THREE.Vector3, style: CharacterStyle) {
    this.baseColor = color;
    this.style = style;
    this.position.copy(startPos);
    
    this.setupCharacterData(style);
    
    this.rig = this.createRig(color, style);
    this.mesh = this.rig.root;
    
    // Scale Logic driven by unified 100-fighter RosterData
    this.mesh.scale.setScalar(getRosterBaseScale(style));

    // Initialize visuals
    this.applyForm(0);
    this.updateTransform();
  }

  public updateTransform() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.copy(this.rotation);
  }

  public setState(state: CharacterState) {
    if (this.state === state) return;
    this.state = state;
    this.frameTimer = 0;
    if (state === CharacterState.IDLE) {
        this.comboCounter = 0;
        this.isZBurstDashing = false;
        this.activeSpecialStyle = null;
        this.activeSpecialElapsedMs = 0;
        this.activeSpecialPhase = 'PREP';
        this.attachEnergyWeapon(null);
    } else if (state !== CharacterState.DASH) {
        this.isZBurstDashing = false;
    }
    const isAttack = (state >= CharacterState.ATTACK_LIGHT_1 && state <= CharacterState.ATTACK_HEAVY) || state === CharacterState.SPECIAL_RUSH || state === CharacterState.DRAGON_FIST;
    if (isAttack && this.auraSystem) {
        this.currentAttackId++;
        this.lastAttackHitCount = 0;
        const form = this.getCurrentForm();
        const isBig = state === CharacterState.ATTACK_FINISHER || state === CharacterState.ATTACK_HEAVY || state === CharacterState.DRAGON_FIST;
        const angleMap: Partial<Record<CharacterState, number>> = {
            [CharacterState.ATTACK_LIGHT_1]: 0.25,
            [CharacterState.ATTACK_LIGHT_2]: Math.PI - 0.25,
            [CharacterState.ATTACK_LIGHT_3]: Math.PI * 0.5,
            [CharacterState.ATTACK_LIGHT_4]: -0.45,
            [CharacterState.ATTACK_LIGHT_5]: (Math.random() - 0.5) * Math.PI,
            [CharacterState.ATTACK_LIGHT_6]: Math.PI * 0.85,
            [CharacterState.ATTACK_LIGHT_7]: -Math.PI * 0.5,
            [CharacterState.ATTACK_FINISHER]: 0.15,
            [CharacterState.ATTACK_HEAVY]: -0.2,
            [CharacterState.SPECIAL_RUSH]: 0.1,
            [CharacterState.DRAGON_FIST]: 0.0,
        };
        this.auraSystem.triggerSmear(angleMap[state] ?? 0, form.auraColor, isBig ? 1.24 : 0.92);
        this.squashY = isBig ? 0.84 : 0.92;
    }
    if (state === CharacterState.HIT_STUN || state === CharacterState.KNOCKBACK) {
        this.squashY = 0.80;
    }
    if (state === CharacterState.TRANSFORM) {
        this.squashY = 1.18;
    }
  }

  public update(dt: number, groundHeight: number) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.unblockableTelegraph > 0) this.unblockableTelegraph = Math.max(0, this.unblockableTelegraph - dt);
    if (this.uiDodgeTimer > 0) this.uiDodgeTimer = Math.max(0, this.uiDodgeTimer - dt);
    if (this.isSurgeActive) {
        this.surgeTimer = Math.max(0, this.surgeTimer - dt);
        this.surge = Math.max(0, (this.surgeTimer / 8.0) * this.maxSurge);
        if (this.surgeTimer <= 0) {
            this.isSurgeActive = false;
            this.surge = 0;
        }
    }
    // Smooth squash & stretch recovery spring
    this.squashY = THREE.MathUtils.lerp(this.squashY, 1.0, 0.22);

    if (this.vanishHideTimer > 0) {
        this.vanishHideTimer = Math.max(0, this.vanishHideTimer - dt);
        this.mesh.visible = false;
    } else {
        this.mesh.visible = true;
    }

    this.handleStateLogic();
    
    if (this.state !== CharacterState.TRANSFORM && this.state !== CharacterState.VICTORY) {
        this.frameTimer += dt * 60; 
    } else if (this.state === CharacterState.TRANSFORM) {
        this.frameTimer += 1;
        if (this.frameTimer > 60) this.setState(CharacterState.IDLE);
    }
    if (
        this.state === CharacterState.BEAM_PREP ||
        this.state === CharacterState.BEAM_FIRE ||
        this.state === CharacterState.BEAM_CLASH ||
        this.state === CharacterState.SPECIAL_RUSH ||
        this.state === CharacterState.SPECIAL_SPHERE_PREP ||
        this.state === CharacterState.SPECIAL_SPHERE_FIRE ||
        this.state === CharacterState.DRAGON_FIST
    ) {
        this.activeSpecialElapsedMs += dt * 1000;
    }

    if (this.state !== CharacterState.LANDING_POSE && this.state !== CharacterState.VICTORY) {
        if (this.state === CharacterState.DEFEATED) {
             this.velocity.y -= 20 * dt;
        }
        
        if (this.state === CharacterState.DASH) this.velocity.multiplyScalar(0.98);
        else if (this.state === CharacterState.KNOCKBACK) this.velocity.multiplyScalar(0.962);
        else this.velocity.multiplyScalar(0.90);

        this.position.add(this.velocity.clone().multiplyScalar(dt));
    } else if (this.state === CharacterState.LANDING_POSE) {
        if (this.position.y > groundHeight) {
            this.position.y -= 25 * dt;
        } else {
            this.position.y = groundHeight;
            this.frameTimer++;
            if (this.frameTimer > 20) this.setState(CharacterState.KI_CHARGE);
        }
    }

    if (this.position.y <= groundHeight) {
        this.position.y = groundHeight;
        if (this.state === CharacterState.KNOCKBACK && this.velocity.y < -6.0) {
            // Brutal anime ground-skip bounce when slammed hard!
            this.velocity.y = Math.abs(this.velocity.y) * 0.48;
            this.velocity.x *= 0.88;
            this.velocity.z *= 0.88;
        } else {
            this.velocity.y = Math.max(0, this.velocity.y);
        }
        this.isGrounded = true;
    } else {
        this.isGrounded = false;
    }

    const faceYaw = (toX: number, toZ: number) => {
        const dx = toX - this.position.x;
        const dz = toZ - this.position.z;
        if (dx * dx + dz * dz > 0.0001) {
            this.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
        }
    };

    if (this.state === CharacterState.DASH && this.velocity.lengthSq() > 1.0) {
        const horizVel = this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z;
        if (horizVel > 0.25) {
            faceYaw(this.position.x + this.velocity.x, this.position.z + this.velocity.z);
        }
    }
    else if (this.state === CharacterState.HIT_STUN && this.target) {
        faceYaw(this.target.position.x, this.target.position.z);
    }
    else if (this.state === CharacterState.KNOCKBACK) {
        const horizVel = this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z;
        if (horizVel > 1.5) {
            // Face back toward the source of the blow so knockback recoil reads naturally
            faceYaw(this.position.x - this.velocity.x, this.position.z - this.velocity.z);
        } else if (this.target) {
            faceYaw(this.target.position.x, this.target.position.z);
        }
    }
    else if (this.target && 
        this.state !== CharacterState.DEFEATED && 
        this.state !== CharacterState.VICTORY && 
        this.state !== CharacterState.LANDING_POSE) {
        faceYaw(this.target.position.x, this.target.position.z);
    }
    else if (!this.target && this.velocity.lengthSq() > 0.5) {
        faceYaw(this.position.x + this.velocity.x, this.position.z + this.velocity.z);
    }

    this.mesh.position.copy(this.position);
    this.updateAnimation();
    this.updateAuraVisuals(dt);
    
    if (this.health <= 0 && !this.isDead) {
        this.isDead = true;
        this.setState(CharacterState.DEFEATED);
    }
  }

  private handleStateLogic() {
    const checkRecovery = (data: FrameData) => {
       if (this.frameTimer >= data.startup + data.active + data.recovery) {
         this.setState(CharacterState.IDLE);
       }
    };

    switch(this.state) {
      case CharacterState.GUARD: break;
      case CharacterState.ATTACK_LIGHT_1: checkRecovery(ATTACK_DATA.LIGHT_1); break;
      case CharacterState.ATTACK_LIGHT_2: checkRecovery(ATTACK_DATA.LIGHT_2); break;
      case CharacterState.ATTACK_LIGHT_3: checkRecovery(ATTACK_DATA.LIGHT_3); break;
      case CharacterState.ATTACK_LIGHT_4: checkRecovery(ATTACK_DATA.LIGHT_4); break;
      case CharacterState.ATTACK_LIGHT_5: checkRecovery(ATTACK_DATA.LIGHT_5); break;
      case CharacterState.ATTACK_LIGHT_6: checkRecovery(ATTACK_DATA.LIGHT_6); break;
      case CharacterState.ATTACK_LIGHT_7: checkRecovery(ATTACK_DATA.LIGHT_7); break;
      case CharacterState.ATTACK_FINISHER: checkRecovery(ATTACK_DATA.FINISHER); break;
      case CharacterState.ATTACK_HEAVY: checkRecovery(ATTACK_DATA.HEAVY); break;
      case CharacterState.KI_BLAST: checkRecovery(ATTACK_DATA.KI_BLAST); break;
      case CharacterState.HIT_STUN: if (this.frameTimer > this.hitStunDuration) this.setState(CharacterState.IDLE); break;
      case CharacterState.KNOCKBACK:
        if ((this.frameTimer > 65 && this.velocity.length() < 3.0) || this.frameTimer > 125) this.setState(CharacterState.IDLE);
        break;
      case CharacterState.KI_CHARGE: this.ki = Math.min(this.ki + 0.5, this.maxKi); break;
    }
  }

  private updateAuraVisuals(dt: number) {
     const guardShield = this.rig.guardShield;

     const isCharging = this.state === CharacterState.KI_CHARGE || this.state === CharacterState.TRANSFORM || this.state === CharacterState.LANDING_POSE;
     const isDashing = this.state === CharacterState.DASH;
     const isGuarding = this.state === CharacterState.GUARD;

     const form = this.getCurrentForm();

     const gMat = guardShield.material as THREE.MeshBasicMaterial;
     const targetGOpacity = isGuarding ? 0.42 : 0;
     gMat.opacity = THREE.MathUtils.lerp(gMat.opacity, targetGOpacity, 0.35);
     if (isGuarding) {
         guardShield.scale.setScalar(1.0 + Math.sin(Date.now() * 0.025) * 0.05);
         gMat.color.setHex(0x00ffff);
     }

     const localDashDir = this.velocity.lengthSq() > 1.0
         ? this.velocity.clone().applyQuaternion(this.mesh.quaternion.clone().invert())
         : null;

     this.auraSystem.update(dt, this.unblockableTelegraph > 0 ? 0xff2222 : form.auraColor, {
         isCharging: isCharging || this.state === CharacterState.SPECIAL_SPHERE_PREP,
         isTransforming: this.state === CharacterState.TRANSFORM,
         isDashing: isDashing || this.state === CharacterState.SPECIAL_RUSH || this.state === CharacterState.DRAGON_FIST,
         isTransformed: this.isTransformed || this.isSurgeActive,
         isSparking: this.ki >= 80 || this.isZBurstDashing || this.isSurgeActive || this.unblockableTelegraph > 0,
         formName: form.name,
         localDashDir,
     });
  }

  // --- DATA SETUP ---
  private setupCharacterData(style: CharacterStyle) {
      // Base hair color from unified 100-fighter RosterData
      this.baseHairColor = getRosterHairColor(style);

      const sp = (name: string, kind: SpecialAttackKind, kiCost: number, colorMain: number, colorCore: number, scale: number, damage: number, chargeTime: number): SpecialAttack => ({
          name, kind, kiCost, colorMain, colorCore, scale, damage, chargeTime,
      });

      const kame = sp('Kamehameha', 'BEAM', 22, 0x00e5ff, 0xffffff, 1.15, 68, 780);
      const makeForm = (
          name: string, kiCost: number, damageMult: number, speedMult: number,
          hairColor: number, auraColor: number, hairStyleIndex: number,
          specials: SpecialAttack[], modelScale?: number, eyeColor?: number
      ): CharacterForm => ({
          name, kiCost, damageMult, speedMult, hairColor, auraColor, hairStyleIndex,
          modelScale, eyeColor, special: specials[0], specials,
      });

      switch(style) {
          case 'GOKU':
              this.forms = [
                  makeForm('Base', 0, 1.0, 1.0, 0x111111, 0xffffff, 0, [
                      sp('Kamehameha', 'BEAM', 22, 0x00e5ff, 0xffffff, 1.15, 68, 760),
                      sp('Meteor Smash', 'RUSH', 26, 0xffd166, 0xffffff, 1.1, 82, 260),
                      sp('Spirit Bomb', 'SPHERE', 38, 0x38bdf8, 0xffffff, 2.2, 118, 1250),
                      sp('Kaioken Assault', 'RUSH', 30, 0xff2d2d, 0xffaaaa, 1.25, 96, 300),
                  ]),
                  makeForm('Kaioken', 20, 1.18, 1.18, 0x111111, 0xff2222, 0, [
                      sp('x3 Kamehameha', 'BEAM', 22, 0xff4444, 0xffffff, 1.3, 76, 700),
                      sp('Kaioken Rush', 'RUSH', 26, 0xff2222, 0xffddaa, 1.25, 90, 220),
                      sp('Spirit Bomb', 'SPHERE', 38, 0x38bdf8, 0xffffff, 2.35, 122, 1150),
                      sp('x4 Kamehameha', 'BEAM', 34, 0x00e5ff, 0xff6666, 1.65, 108, 650),
                  ]),
                  makeForm('SSJ', 40, 1.32, 1.26, 0xffd700, 0xffe033, 1, [
                      sp('Angry Kamehameha', 'BEAM', 22, 0xffe033, 0xffffff, 1.4, 80, 680),
                      sp('Meteor Combination', 'RUSH', 28, 0xffd700, 0xffffff, 1.3, 94, 220),
                      sp('Super Spirit Bomb', 'SPHERE', 40, 0x38bdf8, 0xe0f2fe, 2.6, 130, 1150),
                      sp('Instant Kamehameha', 'BEAM', 36, 0x00e5ff, 0xffffff, 1.65, 112, 420),
                  ]),
                  makeForm('SSJ2', 60, 1.44, 1.34, 0xffd700, 0xfff055, 3, [
                      sp('Super Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.55, 86, 650),
                      sp('Full-Power Meteor', 'RUSH', 28, 0xffe033, 0xffffff, 1.35, 98, 200),
                      sp('Super Spirit Bomb', 'SPHERE', 40, 0x38bdf8, 0xffffff, 2.7, 132, 1100),
                      sp('Warp Kamehameha', 'BEAM', 36, 0xffe033, 0x00e5ff, 1.75, 118, 400),
                  ]),
                  makeForm('SSJ3', 80, 1.62, 1.18, 0xffd700, 0xffbe0b, 2, [
                      sp('True Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.65, 90, 640),
                      sp('Super Meteor Smash', 'RUSH', 28, 0xffbe0b, 0xffffff, 1.4, 102, 200),
                      sp('Super Spirit Bomb', 'SPHERE', 40, 0x38bdf8, 0xffffff, 2.85, 135, 1050),
                      sp('Dragon Fist', 'DRAGON_FIST', 42, 0xffc300, 0xfff3b0, 2.2, 148, 380),
                  ]),
                  makeForm('SSG', 90, 1.55, 1.46, 0xdc143c, 0xff3b5c, 0, [
                      sp('God Kamehameha', 'BEAM', 24, 0xff3b5c, 0xffffff, 1.6, 90, 600),
                      sp('God Smash', 'RUSH', 26, 0xff4d6d, 0xffffff, 1.35, 98, 200),
                      sp('Gravity Bomb', 'SPHERE', 38, 0xff3b5c, 0xffccd5, 2.6, 128, 980),
                      sp('God Bind Dragon', 'DRAGON_FIST', 42, 0xff3b5c, 0xffd166, 2.1, 144, 340),
                  ]),
                  makeForm('SSB', 100, 1.78, 1.42, 0x00d9ff, 0x00e5ff, 1, [
                      sp('10x God Kamehameha', 'BEAM', 25, 0x00d9ff, 0xffffff, 1.8, 96, 620),
                      sp('God Meteor Rush', 'RUSH', 28, 0x00e5ff, 0xffffff, 1.45, 108, 200),
                      sp('Universal Spirit Bomb', 'SPHERE', 42, 0x00b4d8, 0xe0fbfc, 3.0, 140, 1020),
                      sp('Blue Dragon Fist', 'DRAGON_FIST', 44, 0x00e5ff, 0xffffff, 2.35, 152, 340),
                  ]),
                  makeForm('SSB KKx20', 110, 1.95, 1.55, 0x00d9ff, 0xff2a4b, 1, [
                      sp('KKx20 Kamehameha', 'BEAM', 26, 0xff2a4b, 0x00e5ff, 1.9, 102, 580),
                      sp('Overdrive Rush', 'RUSH', 28, 0xff2a4b, 0x00e5ff, 1.5, 114, 180),
                      sp('Final Spirit Bomb', 'SPHERE', 42, 0xff2a4b, 0xffffff, 3.0, 142, 950),
                      sp('Crimson Dragon Fist', 'DRAGON_FIST', 45, 0xff2a4b, 0x00e5ff, 2.45, 156, 320),
                  ]),
                  makeForm('UI Omen', 115, 1.92, 1.65, 0x111111, 0xc8d8ff, 0, [
                      sp('Unpolished Kamehameha', 'BEAM', 24, 0xc8d8ff, 0xffffff, 1.8, 98, 520),
                      sp('Soaring Fist', 'RUSH', 26, 0xe2e8f0, 0x93c5fd, 1.5, 112, 180),
                      sp('Heat Spirit Bomb', 'SPHERE', 40, 0x60a5fa, 0xffffff, 2.8, 138, 920),
                      sp('Silver Dragon', 'DRAGON_FIST', 44, 0xc8d8ff, 0xffffff, 2.4, 152, 300),
                  ]),
                  makeForm('MUI', 120, 2.15, 1.62, 0xe2e8f0, 0xdbeafe, 0, [
                      sp('Supreme Kamehameha', 'BEAM', 26, 0xdbeafe, 0xffffff, 2.0, 106, 520),
                      sp('Divine Assault', 'RUSH', 28, 0xffffff, 0x93c5fd, 1.6, 120, 170),
                      sp('Galaxy Spirit Bomb', 'SPHERE', 42, 0x93c5fd, 0xffffff, 3.1, 146, 900),
                      sp('Ultra Dragon Fist', 'DRAGON_FIST', 45, 0xe0f2fe, 0xffffff, 2.55, 162, 290),
                  ]),
              ];
              break;
          case 'VEGETA':
              this.forms = [
                  makeForm('Base', 0, 1.0, 1.0, 0x111111, 0xffffff, 0, [
                      sp('Galick Gun', 'BEAM', 22, 0x9d4edd, 0xffffff, 1.15, 68, 760),
                      sp('Savage Strike', 'RUSH', 26, 0xc77dff, 0xffffff, 1.1, 82, 240),
                      sp('Big Bang Attack', 'SPHERE', 34, 0x38bdf8, 0xffffff, 1.9, 106, 860),
                      sp('Final Crash', 'BEAM', 36, 0xfacc15, 0xffffff, 1.5, 108, 820),
                  ]),
                  makeForm('SSJ', 40, 1.28, 1.24, 0xffd700, 0xffe033, 1, [
                      sp('Galick Gun', 'BEAM', 22, 0x9d4edd, 0xffe033, 1.35, 76, 680),
                      sp('Cosmic Rush', 'RUSH', 26, 0xffe033, 0xffffff, 1.25, 90, 220),
                      sp('Big Bang Attack', 'SPHERE', 36, 0x60a5fa, 0xffffff, 2.2, 118, 820),
                      sp('Final Flash', 'BEAM', 40, 0xffe033, 0xffffff, 1.95, 132, 950),
                  ]),
                  makeForm('Super Vegeta', 50, 1.42, 1.15, 0xffd700, 0xffd700, 1, [
                      sp('Final Flash', 'BEAM', 26, 0xffe033, 0xffffff, 2.0, 92, 860),
                      sp('Saiyan Pride Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.35, 98, 220),
                      sp('Maximum Big Bang', 'SPHERE', 38, 0x38bdf8, 0xffe033, 2.4, 124, 860),
                      sp('Super Galick Cannon', 'DRAGON_FIST', 42, 0xffd700, 0x9d4edd, 2.1, 142, 360),
                  ]),
                  makeForm('SSJ2', 60, 1.50, 1.30, 0xffd700, 0xfff055, 1, [
                      sp('Atomic Blast', 'BEAM', 24, 0xffe033, 0xffffff, 1.65, 86, 640),
                      sp('Meteor Blitz', 'RUSH', 26, 0xffe033, 0xffffff, 1.35, 96, 200),
                      sp('Final Explosion', 'SPHERE', 40, 0xf59e0b, 0xffffff, 2.6, 132, 950),
                      sp('Pride Final Flash', 'BEAM', 38, 0xffe033, 0xffffff, 1.95, 124, 780),
                  ]),
                  makeForm('SSG', 80, 1.66, 1.46, 0xff2a4b, 0xff3b2f, 0, [
                      sp('God Galick Gun', 'BEAM', 24, 0xff3b52, 0xffffff, 1.68, 92, 620),
                      sp('Prominence Rush', 'RUSH', 26, 0xff5a36, 0xffe0b2, 1.38, 102, 200),
                      sp('God Big Bang', 'SPHERE', 38, 0xff2a4b, 0xffccd5, 2.5, 130, 880),
                      sp('Prominence Flash', 'BEAM', 40, 0xff4526, 0xfff0c2, 1.92, 138, 840),
                  ]),
                  makeForm('SSB', 100, 1.78, 1.42, 0x00d9ff, 0x00e5ff, 1, [
                      sp('Gamma Burst', 'BEAM', 25, 0x00e5ff, 0xffffff, 1.85, 96, 640),
                      sp('Royal Blue Rush', 'RUSH', 28, 0x00b4d8, 0xffffff, 1.45, 108, 200),
                      sp('God Big Bang', 'SPHERE', 40, 0x38bdf8, 0xffffff, 2.6, 136, 860),
                      sp('Final God Flash', 'DRAGON_FIST', 44, 0x00e5ff, 0xffe033, 2.3, 150, 340),
                  ]),
                  makeForm('Ultra Ego', 120, 2.08, 1.36, 0x9333ea, 0xa855f7, 1, [
                      sp('Destruction Beam', 'BEAM', 26, 0xa855f7, 0xff66ff, 1.9, 104, 600),
                      sp('Ego Savage Rush', 'RUSH', 28, 0xa855f7, 0xffffff, 1.5, 118, 190),
                      sp('Hakai Sphere', 'SPHERE', 42, 0x7e22ce, 0xe879f9, 2.9, 146, 920),
                      sp('Destroyer Surge', 'DRAGON_FIST', 45, 0xa855f7, 0xff00ff, 2.4, 158, 320),
                  ]),
              ];
              break;
          case 'GOHAN':
              this.forms = [
                  makeForm('Base', 0, 1.0, 1.0, 0x111111, 0xffffff, 0, [
                      sp('Masenko', 'BEAM', 22, 0xfacc15, 0xffffff, 1.15, 68, 700),
                      sp('Silent Rush', 'RUSH', 26, 0xfde047, 0xffffff, 1.1, 82, 240),
                      sp('Super Burst Orb', 'SPHERE', 34, 0x60a5fa, 0xffffff, 1.9, 104, 920),
                      sp('Kamehameha', 'BEAM', 32, 0x00e5ff, 0xffffff, 1.35, 96, 740),
                  ]),
                  makeForm('SSJ', 40, 1.28, 1.26, 0xffd700, 0xffe033, 1, [
                      sp('Super Masenko', 'BEAM', 22, 0xffe033, 0xffffff, 1.4, 78, 660),
                      sp('Soaring Kick Rush', 'RUSH', 26, 0xffd700, 0xffffff, 1.25, 90, 220),
                      sp('Explosive Wave', 'SPHERE', 36, 0xfacc15, 0xffffff, 2.2, 118, 920),
                      sp('Kamehameha', 'BEAM', 34, 0x00e5ff, 0xffffff, 1.55, 108, 680),
                  ]),
                  makeForm('SSJ2', 60, 1.50, 1.36, 0xffd700, 0xfff055, 2, [
                      sp('Super Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.65, 86, 620),
                      sp('Electric Rush', 'RUSH', 28, 0xffe033, 0xffffff, 1.35, 98, 190),
                      sp('Hyper Masenko', 'SPHERE', 38, 0xfacc15, 0xffffff, 2.4, 126, 900),
                      sp('Father-Son Kamehameha', 'BEAM', 42, 0x00e5ff, 0xffe033, 2.1, 144, 780),
                  ]),
                  makeForm('Ultimate', 80, 1.68, 1.42, 0x111111, 0xf1f5f9, 0, [
                      sp('Ultimate Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.7, 90, 580),
                      sp('Burst Rush', 'RUSH', 26, 0xffffff, 0xffe033, 1.4, 104, 180),
                      sp('Gekiretsu Orb', 'SPHERE', 38, 0xfacc15, 0xffffff, 2.4, 128, 860),
                      sp('Potential Dragon', 'DRAGON_FIST', 42, 0xe2e8f0, 0x00e5ff, 2.15, 142, 340),
                  ]),
                  makeForm('Beast', 120, 2.05, 1.48, 0xd8dce8, 0xff2a4b, 3, [
                      sp('Beast Special Beam', 'BEAM', 28, 0xa855f7, 0xff3b5c, 1.9, 104, 620),
                      sp('Beast Rampage', 'RUSH', 28, 0xff2a4b, 0xffffff, 1.55, 118, 180),
                      sp('Crimson Sphere', 'SPHERE', 42, 0xd946ef, 0xffffff, 2.8, 144, 920),
                      sp('Special Beast Fang', 'DRAGON_FIST', 45, 0xc026d3, 0xff4d6d, 2.45, 160, 310),
                  ]),
              ];
              break;
          case 'TRUNKS':
              this.forms = [
                  makeForm('Base', 0, 1.0, 1.0, 0xcbc3e3, 0xffffff, 0, [
                      sp('Burning Attack', 'BEAM', 22, 0xfacc15, 0xffffff, 1.2, 68, 680),
                      sp('Shining Slash', 'RUSH', 26, 0x38bdf8, 0xffffff, 1.15, 82, 220),
                      sp('Finish Buster', 'SPHERE', 36, 0xffe033, 0xffffff, 2.1, 110, 880),
                      sp('Buster Cannon', 'BEAM', 32, 0x00e5ff, 0xffffff, 1.4, 96, 700),
                  ]),
                  makeForm('SSJ', 40, 1.30, 1.26, 0xffd700, 0xffe033, 1, [
                      sp('Finish Buster', 'BEAM', 22, 0xffe033, 0xffffff, 1.45, 78, 650),
                      sp('Shining Sword Rush', 'RUSH', 26, 0xffd700, 0xffffff, 1.3, 92, 200),
                      sp('Heat Dome', 'SPHERE', 38, 0xf97316, 0xffe033, 2.5, 124, 920),
                      sp('Burning Storm', 'BEAM', 36, 0xffd700, 0xffffff, 1.75, 114, 700),
                  ]),
                  makeForm('Super Trunks', 60, 1.48, 1.08, 0xffd700, 0xffe033, 1, [
                      sp('Heat Dome', 'BEAM', 26, 0xf97316, 0xffe033, 1.8, 92, 760),
                      sp('Power Breaker', 'RUSH', 28, 0xffd700, 0xffffff, 1.4, 102, 240),
                      sp('Solar Buster', 'SPHERE', 40, 0xffa500, 0xffffff, 2.6, 132, 950),
                      sp('Crusher Fang', 'DRAGON_FIST', 42, 0xffe033, 0xf97316, 2.2, 144, 360),
                  ]),
                  makeForm('SS Rage', 90, 1.75, 1.38, 0xffd700, 0x00bfff, 1, [
                      sp('Galick Gun', 'BEAM', 24, 0x00bfff, 0xffe033, 1.7, 94, 600),
                      sp('Sword of Hope Rush', 'RUSH', 28, 0x38bdf8, 0xffffff, 1.5, 110, 190),
                      sp('Spirit Orb Slash', 'SPHERE', 40, 0x00e5ff, 0xffffff, 2.7, 138, 900),
                      sp('Hope Dragon Slash', 'DRAGON_FIST', 44, 0x00bfff, 0xffe033, 2.35, 152, 320),
                  ]),
              ];
              break;
          case 'PICCOLO':
              this.forms = [
                  makeForm('Base', 0, 1.15, 1.08, 0xffffff, 0xffffff, 0, [
                      sp('Special Beam Cannon', 'BEAM', 22, 0xa855f7, 0xffffff, 1.0, 74, 720),
                      sp('Mystic Combination', 'RUSH', 26, 0x84cc16, 0xffffff, 1.15, 84, 240),
                      sp('Hellzone Grenade', 'SPHERE', 36, 0xf59e0b, 0xffffff, 2.2, 114, 920),
                      sp('Light Grenade', 'SPHERE', 38, 0xfacc15, 0xffffff, 2.5, 122, 960),
                  ]),
                  makeForm('Potential Unleashed', 50, 1.40, 1.20, 0xffe033, 0xfacc15, 0, [
                      sp('Special Beam Cannon', 'BEAM', 24, 0xa855f7, 0xfacc15, 1.25, 86, 660),
                      sp('Namekian Blitz', 'RUSH', 26, 0xfacc15, 0xffffff, 1.3, 94, 220),
                      sp('Hellzone Grenade', 'SPHERE', 38, 0xf97316, 0xffffff, 2.4, 124, 880),
                      sp('Fierce Demon Cannon', 'DRAGON_FIST', 42, 0xfacc15, 0xa855f7, 2.0, 138, 360),
                  ]),
                  makeForm('Orange Piccolo', 100, 1.82, 1.14, 0xff8c00, 0xff5a00, 0, [
                      sp('Apocalyptic Burst', 'BEAM', 26, 0xff5a00, 0xfacc15, 1.9, 98, 680),
                      sp('Giant Titan Rush', 'RUSH', 28, 0xff8c00, 0xffffff, 1.5, 114, 200),
                      sp('Orange Core Sphere', 'SPHERE', 40, 0xff5a00, 0xffffff, 2.8, 138, 920),
                      sp('Dragon Shenron Fist', 'DRAGON_FIST', 44, 0xff7b00, 0xffe033, 2.4, 152, 340),
                  ], 1.26),
              ];
              break;
          case 'FRIEZA':
              this.forms = [
                  makeForm('1st Form', 0, 1.0, 1.08, 0xffffff, 0xc084fc, 0, [
                      sp('Death Beam', 'BEAM', 18, 0xc026d3, 0xffffff, 0.8, 60, 480),
                      sp('Tyrant Rush', 'RUSH', 24, 0xa855f7, 0xffffff, 1.05, 76, 220),
                      sp('Death Ball', 'SPHERE', 36, 0x9333ea, 0x180028, 2.2, 114, 1020),
                      sp('Supernova', 'SPHERE', 40, 0xf97316, 0xffd700, 2.6, 128, 1080),
                  ], 0.86),
                  makeForm('2nd Form', 25, 1.12, 1.06, 0xffffff, 0xc084fc, 0, [
                      sp('Death Beam', 'BEAM', 20, 0xc026d3, 0xffffff, 0.82, 64, 480),
                      sp('Tyrant Rush', 'RUSH', 25, 0xa855f7, 0xffffff, 1.15, 80, 220),
                      sp('Death Ball', 'SPHERE', 37, 0x9333ea, 0x180028, 2.3, 118, 1000),
                      sp('Emperor Barrage', 'BEAM', 32, 0xd946ef, 0xffffff, 1.3, 98, 640),
                  ], 1.24),
                  makeForm('3rd Form', 45, 1.2, 1.22, 0xffffff, 0xd946ef, 0, [
                      sp('Death Beam', 'BEAM', 20, 0xc026d3, 0xffffff, 0.84, 68, 460),
                      sp('Emperor Barrage', 'BEAM', 30, 0xd946ef, 0xffffff, 1.35, 96, 560),
                      sp('Nova Strike', 'RUSH', 26, 0xa855f7, 0xffffff, 1.2, 84, 210),
                      sp('Death Ball', 'SPHERE', 38, 0x9333ea, 0x180028, 2.4, 122, 980),
                  ], 1.28),
                  makeForm('Final Form', 65, 1.28, 1.32, 0xffffff, 0x9333ea, 0, [
                      sp('Death Beam', 'BEAM', 20, 0xc026d3, 0xffffff, 0.85, 72, 460),
                      sp('Nova Strike', 'RUSH', 26, 0xa855f7, 0xffffff, 1.2, 88, 210),
                      sp('Death Ball', 'SPHERE', 38, 0x9333ea, 0x180028, 2.4, 126, 980),
                      sp('Emperor Barrage', 'BEAM', 34, 0xd946ef, 0xffffff, 1.4, 108, 640),
                  ], 0.94),
                  makeForm('Full Power', 85, 1.46, 1.20, 0xffffff, 0xa855f7, 0, [
                      sp('Dual Death Beam', 'BEAM', 22, 0xc026d3, 0xffffff, 1.2, 84, 520),
                      sp('Tyrant Rush', 'RUSH', 26, 0xa855f7, 0xffffff, 1.3, 98, 210),
                      sp('Supernova', 'SPHERE', 40, 0xf97316, 0xffd700, 2.9, 138, 1040),
                      sp('Nova Strike Dragon', 'DRAGON_FIST', 42, 0xc026d3, 0xffffff, 2.1, 144, 340),
                  ], 1.16),
                  makeForm('Mecha Frieza', 105, 1.56, 1.34, 0xd8dce4, 0xd946ef, 0, [
                      sp('Death Beam', 'BEAM', 22, 0xef4444, 0xffffff, 0.88, 86, 440),
                      sp('Nova Strike', 'RUSH', 27, 0x94a3b8, 0xef4444, 1.3, 100, 200),
                      sp('Supernova', 'SPHERE', 40, 0xf97316, 0xef4444, 2.8, 136, 980),
                      sp('Imperial Strike', 'DRAGON_FIST', 42, 0x94a3b8, 0xd946ef, 2.1, 146, 320),
                  ], 0.98),
                  makeForm('Golden', 125, 1.82, 1.48, 0xffd700, 0xffd700, 1, [
                      sp('Emperor Beam', 'BEAM', 24, 0xffd700, 0xffffff, 1.55, 96, 500),
                      sp('Golden Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.45, 110, 190),
                      sp('Golden Death Ball', 'SPHERE', 40, 0xfacc15, 0x7e22ce, 2.8, 140, 900),
                      sp('Imperial Strike', 'DRAGON_FIST', 44, 0xffd700, 0xc026d3, 2.3, 152, 320),
                  ], 1.0),
                  makeForm('Black', 145, 2.20, 1.60, 0x22222a, 0xa855f7, 1, [
                      sp('Black Death Beam', 'BEAM', 26, 0x9333ea, 0x111118, 1.85, 106, 460),
                      sp('Eclipse Rush', 'RUSH', 28, 0x7e22ce, 0xffffff, 1.6, 122, 170),
                      sp('Black Supernova', 'SPHERE', 42, 0x3b0764, 0xd946ef, 3.2, 152, 880),
                      sp('Void Emperor', 'DRAGON_FIST', 45, 0x9333ea, 0x000000, 2.5, 164, 300),
                  ], 1.06),
              ];
              break;
          case 'CELL':
              this.forms = [
                  makeForm('Imperfect', 0, 1.0, 1.08, 0x4b8a32, 0x84cc16, 0, [
                      sp('Kamehameha', 'BEAM', 20, 0x00e5ff, 0xffffff, 1.15, 62, 720),
                      sp('Tail Drain Rush', 'RUSH', 24, 0x84cc16, 0xffffff, 1.05, 74, 220),
                      sp('Bio Energy Orb', 'SPHERE', 36, 0x22c55e, 0xfacc15, 2.0, 108, 980),
                      sp('Special Beam', 'BEAM', 32, 0xa855f7, 0xffffff, 1.15, 92, 680),
                  ], 1.08),
                  makeForm('Semi-Perfect', 30, 1.14, 1.1, 0x4b8a32, 0xa3e635, 0, [
                      sp('Galick Gun', 'BEAM', 22, 0xc026d3, 0xffffff, 1.25, 68, 700),
                      sp('Big Bang Crash', 'RUSH', 26, 0xf97316, 0xffffff, 1.15, 80, 220),
                      sp('Self-Destruct Orb', 'SPHERE', 37, 0xf97316, 0xfef08a, 2.3, 114, 960),
                      sp('Special Beam', 'BEAM', 33, 0xa855f7, 0xffffff, 1.25, 98, 680),
                  ], 1.2),
                  makeForm('Perfect', 60, 1.32, 1.22, 0x76c246, 0xfacc15, 0, [
                      sp('Kamehameha', 'BEAM', 22, 0x00e5ff, 0xffffff, 1.35, 78, 680),
                      sp('Perfect Rush', 'RUSH', 26, 0xfacc15, 0xffffff, 1.25, 90, 210),
                      sp('Perfect Death Orb', 'SPHERE', 38, 0x22c55e, 0xfacc15, 2.4, 124, 940),
                      sp('Special Beam', 'BEAM', 34, 0xa855f7, 0xffffff, 1.35, 108, 660),
                  ], 1.14),
                  makeForm('Super Perfect', 95, 1.72, 1.38, 0x78c64a, 0x38bdf8, 0, [
                      sp('Solar Kamehameha', 'BEAM', 26, 0x00e5ff, 0xffe033, 2.0, 102, 660),
                      sp('Bio-Android Rush', 'RUSH', 28, 0x38bdf8, 0xffe033, 1.45, 112, 190),
                      sp('Cell Planet Burst', 'SPHERE', 42, 0x16a34a, 0x38bdf8, 2.9, 144, 960),
                      sp('Solar Dragon Surge', 'DRAGON_FIST', 44, 0x38bdf8, 0xffe033, 2.3, 156, 330),
                  ], 1.18),
              ];
              break;
          case 'BUU':
              this.forms = [
                  makeForm('Super Buu', 0, 1.24, 1.16, 0xff69b4, 0xff69b4, 0, [
                      sp('Super Ghost Beam', 'BEAM', 22, 0xff69b4, 0xffffff, 1.4, 76, 680),
                      sp('Illusion Rush', 'RUSH', 26, 0xff1493, 0xffffff, 1.2, 88, 220),
                      sp('Human Extinction', 'SPHERE', 38, 0xff69b4, 0xffffff, 2.5, 124, 960),
                      sp('Vice Shout', 'BEAM', 34, 0xec4899, 0xffffff, 1.65, 106, 720),
                  ], 1.04),
                  makeForm('Buuccolo', 35, 1.36, 1.24, 0xf472b6, 0xa855f7, 0, [
                      sp('Special Beam', 'BEAM', 22, 0xfacc15, 0xffffff, 1.35, 82, 640),
                      sp('Illusion Rush', 'RUSH', 26, 0xa855f7, 0xffffff, 1.25, 92, 210),
                      sp('Human Extinction', 'SPHERE', 38, 0xff69b4, 0xffffff, 2.6, 128, 920),
                      sp('Vice Shout', 'BEAM', 34, 0xec4899, 0xffffff, 1.7, 110, 680),
                  ], 1.06),
                  makeForm('Buutenks', 65, 1.56, 1.34, 0xf472b6, 0xfacc15, 0, [
                      sp('Super Ghost Kamehameha', 'BEAM', 24, 0xff69b4, 0xfacc15, 1.6, 90, 620),
                      sp('Illusion Rush', 'RUSH', 26, 0xfacc15, 0xffffff, 1.35, 100, 195),
                      sp('Galactic Donut', 'SPHERE', 40, 0xfacc15, 0xffffff, 2.8, 134, 880),
                      sp('Vice Shout', 'BEAM', 36, 0xec4899, 0xfacc15, 1.85, 116, 660),
                  ], 1.08),
                  makeForm('Buuhan', 95, 1.76, 1.40, 0xf472b6, 0xef4444, 0, [
                      sp('Super Kamehameha', 'BEAM', 26, 0x00e5ff, 0xffffff, 1.85, 98, 600),
                      sp('Savage Buu Rush', 'RUSH', 28, 0xef4444, 0xffffff, 1.45, 108, 185),
                      sp('Super Ghost Kamikaze', 'SPHERE', 42, 0xff69b4, 0xef4444, 3.0, 142, 920),
                      sp('Vice Shout', 'BEAM', 38, 0xef4444, 0xffffff, 2.0, 124, 660),
                  ], 1.1),
                  makeForm('Kid Buu', 120, 1.88, 1.52, 0xff69b4, 0xff1493, 0, [
                      sp('Kamehameha', 'BEAM', 22, 0xff69b4, 0xffffff, 1.55, 86, 560),
                      sp('Savage Buu Rush', 'RUSH', 26, 0xff1493, 0xffffff, 1.4, 104, 180),
                      sp('Planet Burst', 'SPHERE', 42, 0xff1493, 0x1a0014, 3.1, 144, 980),
                      sp('Mystic Vanish Strike', 'DRAGON_FIST', 44, 0xff69b4, 0xffffff, 2.25, 148, 320),
                  ], 0.85),
              ];
              break;
          case 'KALE':
              this.forms = [
                  makeForm('Base', 0, 1.02, 1.08, 0x16141a, 0x22c55e, 0, [
                      sp('Gigantic Impact', 'BEAM', 20, 0x22c55e, 0xd9f99d, 1.2, 66, 680),
                      sp('Rampage Rush', 'RUSH', 24, 0x4ade80, 0xffffff, 1.1, 78, 220),
                      sp('Blaster Meteor', 'SPHERE', 36, 0x16a34a, 0xd9f99d, 2.3, 114, 940),
                      sp('Berserk Fury', 'RUSH', 28, 0x22c55e, 0xffffff, 1.35, 96, 260),
                  ], 0.88),
                  makeForm('SSJ', 35, 1.30, 1.24, 0xfacc15, 0xffe033, 1, [
                      sp('Gigantic Impact', 'BEAM', 22, 0xffe033, 0xffffff, 1.4, 78, 640),
                      sp('Rampage Rush', 'RUSH', 26, 0xfacc15, 0xffffff, 1.25, 88, 200),
                      sp('Blaster Meteor', 'SPHERE', 38, 0x84cc16, 0xfef08a, 2.5, 124, 920),
                      sp('Berserk Fury', 'DRAGON_FIST', 38, 0xffe033, 0x4ade80, 1.9, 122, 320),
                  ], 0.94),
                  makeForm('LSSJ Berserk', 75, 1.72, 1.22, 0x64d632, 0x4ade80, 1, [
                      sp('Gigantic Roar', 'BEAM', 26, 0x4ade80, 0xd9f99d, 1.95, 98, 640),
                      sp('Savage Lariat', 'RUSH', 28, 0x64d632, 0xffffff, 1.5, 110, 210),
                      sp('Planet Crusher', 'SPHERE', 42, 0x22c55e, 0xd9f99d, 3.0, 144, 960),
                      sp('Berserk Dragon', 'DRAGON_FIST', 44, 0x4ade80, 0xffffff, 2.4, 152, 320),
                  ], 1.32, 0xffffff),
                  makeForm('LSSJ Controlled', 110, 1.88, 1.44, 0x4cd45c, 0x84cc16, 1, [
                      sp('Gigantic Burst', 'BEAM', 26, 0x84cc16, 0xffffff, 1.85, 102, 580),
                      sp('Rampage Rush', 'RUSH', 28, 0x4cd45c, 0xfef08a, 1.45, 114, 180),
                      sp('Super Omega Blaster', 'SPHERE', 42, 0x4ade80, 0xd9f99d, 2.9, 146, 900),
                      sp('Berserk Dragon', 'DRAGON_FIST', 44, 0x84cc16, 0xffffff, 2.35, 156, 300),
                  ], 1.06, 0x22c55e),
              ];
              break;
          case 'BROLY':
              this.forms = [
                  makeForm('Base', 0, 1.20, 1.10, 0x111111, 0x22c55e, 0, [
                      sp('Eraser Cannon', 'BEAM', 24, 0x22c55e, 0xffffff, 1.45, 76, 720),
                      sp('Gigantic Slam', 'RUSH', 26, 0x4ade80, 0xffffff, 1.3, 90, 240),
                      sp('Omega Blaster', 'SPHERE', 38, 0x16a34a, 0xd9f99d, 2.5, 124, 940),
                      sp('Rampage Charge', 'DRAGON_FIST', 40, 0x22c55e, 0xffffff, 2.0, 134, 380),
                  ]),
                  makeForm('Wrathful', 40, 1.42, 1.20, 0x111111, 0x84cc16, 1, [
                      sp('Mouth Energy Wave', 'BEAM', 24, 0x84cc16, 0xffffff, 1.65, 86, 650),
                      sp('Savage Lariat', 'RUSH', 28, 0x84cc16, 0xffffff, 1.4, 100, 220),
                      sp('Planet Crusher', 'SPHERE', 40, 0x22c55e, 0xffe033, 2.7, 132, 920),
                      sp('Wrathful Crash', 'DRAGON_FIST', 42, 0x84cc16, 0xffffff, 2.2, 144, 360),
                  ]),
                  makeForm('SSJ', 70, 1.66, 1.28, 0xffd700, 0x22c55e, 1, [
                      sp('Gigantic Roar', 'BEAM', 26, 0x22c55e, 0xffe033, 1.9, 96, 660),
                      sp('Blaster Meteor', 'RUSH', 28, 0x4ade80, 0xffe033, 1.5, 110, 200),
                      sp('Planet Crusher', 'SPHERE', 42, 0x22c55e, 0xffe033, 3.0, 142, 960),
                      sp('Legendary Charge', 'DRAGON_FIST', 44, 0x4ade80, 0xffffff, 2.4, 152, 340),
                  ]),
                  makeForm('Full Power', 100, 2.02, 1.22, 0xa3e635, 0x22c55e, 1, [
                      sp('Full Gigantic Roar', 'BEAM', 28, 0x22c55e, 0xffffff, 2.2, 104, 660),
                      sp('Cataclysm Rush', 'RUSH', 28, 0x84cc16, 0xffffff, 1.6, 120, 200),
                      sp('Super Omega Blaster', 'SPHERE', 44, 0x4ade80, 0xd9f99d, 3.3, 152, 980),
                      sp('Berserk Dragon', 'DRAGON_FIST', 45, 0x84cc16, 0xffffff, 2.6, 162, 320),
                  ], 1.25),
              ];
              break;
          case 'GOGETA':
              this.forms = [
                  makeForm('Base', 0, 1.38, 1.32, 0x111111, 0xffffff, 0, [
                      sp('Big Bang Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.45, 80, 680),
                      sp('Punisher Drive', 'RUSH', 26, 0xe2e8f0, 0x00e5ff, 1.3, 92, 200),
                      sp('Stardust Breaker', 'SPHERE', 38, 0xf0abfc, 0xffffff, 2.3, 126, 900),
                      sp('Soul Punisher', 'DRAGON_FIST', 42, 0x00e5ff, 0xf0abfc, 2.1, 140, 340),
                  ]),
                  makeForm('Super Gogeta', 50, 1.65, 1.42, 0xffd700, 0xffe033, 1, [
                      sp('Super Kamehameha', 'BEAM', 24, 0xffe033, 0xffffff, 1.7, 92, 620),
                      sp('Punisher Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.45, 104, 190),
                      sp('Stardust Breaker', 'SPHERE', 40, 0xf0abfc, 0xffe033, 2.6, 138, 860),
                      sp('Golden Soul Strike', 'DRAGON_FIST', 44, 0xffd700, 0xf0abfc, 2.3, 150, 320),
                  ]),
                  makeForm('SSB', 100, 2.05, 1.56, 0x00d9ff, 0x00e5ff, 1, [
                      sp('Full-Force Kamehameha', 'BEAM', 26, 0x00e5ff, 0xffffff, 2.0, 104, 580),
                      sp('Stardust Fall', 'RUSH', 28, 0x00e5ff, 0xf0abfc, 1.55, 118, 170),
                      sp('Meteor Explosion', 'SPHERE', 42, 0x38bdf8, 0xf0abfc, 3.0, 148, 900),
                      sp('God Punisher Dragon', 'DRAGON_FIST', 45, 0x00e5ff, 0xffffff, 2.5, 162, 300),
                  ]),
              ];
              break;
          case 'VEGITO':
              this.forms = [
                  makeForm('Base', 0, 1.36, 1.30, 0x111111, 0xffffff, 0, [
                      sp('Spirit Kamehameha', 'BEAM', 24, 0x00e5ff, 0xffffff, 1.4, 78, 660),
                      sp('Spirit Sword Rush', 'RUSH', 26, 0xfacc15, 0xffffff, 1.3, 92, 200),
                      sp('Big Bang Attack', 'SPHERE', 38, 0x38bdf8, 0xffffff, 2.3, 122, 860),
                      sp('Spirit Excalibur', 'DRAGON_FIST', 42, 0xfacc15, 0xffffff, 2.1, 138, 340),
                  ]),
                  makeForm('Super Vegito', 50, 1.65, 1.42, 0xffd700, 0xffe033, 1, [
                      sp('Big Bang Kamehameha', 'BEAM', 24, 0xffe033, 0x00e5ff, 1.7, 92, 620),
                      sp('Banshee Blast Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.4, 104, 190),
                      sp('Super Big Bang', 'SPHERE', 40, 0xffe033, 0xffffff, 2.6, 136, 860),
                      sp('Golden Spirit Sword', 'DRAGON_FIST', 44, 0xffd700, 0xffffff, 2.3, 150, 320),
                  ]),
                  makeForm('SSB', 100, 2.05, 1.56, 0x00d9ff, 0x00e5ff, 1, [
                      sp('Final Kamehameha', 'BEAM', 26, 0x00e5ff, 0xffe033, 2.1, 106, 620),
                      sp('Savage Sword Rush', 'RUSH', 28, 0x00e5ff, 0xffffff, 1.55, 118, 170),
                      sp('God Final Orb', 'SPHERE', 42, 0x00d9ff, 0xffe033, 3.0, 146, 880),
                      sp('Omega Final Strike', 'DRAGON_FIST', 45, 0x00e5ff, 0xffe033, 2.5, 162, 300),
                  ]),
              ];
              break;
          case 'GOKU_BLACK':
              this.forms = [
                  makeForm('Base', 0, 1.18, 1.20, 0x222228, 0x6b21a8, 0, [
                      sp('Black Kamehameha', 'BEAM', 22, 0x9333ea, 0x111118, 1.35, 74, 700),
                      sp('God Split Rush', 'RUSH', 26, 0xa855f7, 0xffffff, 1.2, 86, 220),
                      sp('Dark Energy Ball', 'SPHERE', 36, 0x581c87, 0xe879f9, 2.3, 118, 920),
                      sp('Azure Scythe', 'DRAGON_FIST', 40, 0x9333ea, 0xffffff, 2.0, 134, 360),
                  ]),
                  makeForm('SSJ Rosé', 80, 1.72, 1.44, 0xf9a8d4, 0xec4899, 1, [
                      sp('Rosé Kamehameha', 'BEAM', 24, 0xec4899, 0x581c87, 1.75, 94, 620),
                      sp('Divine Lasso', 'RUSH', 28, 0xf472b6, 0xffffff, 1.45, 108, 190),
                      sp('Crimson Supernova', 'SPHERE', 40, 0xbe185d, 0xf9a8d4, 2.7, 138, 900),
                      sp('Rosé Scythe Dragon', 'DRAGON_FIST', 44, 0xec4899, 0xffffff, 2.35, 152, 320),
                  ]),
              ];
              break;
          case 'JIREN':
              this.forms = [
                  makeForm('Base', 0, 1.38, 1.25, 0xffffff, 0xff2a2a, 0, [
                      sp('Power Impact', 'BEAM', 24, 0xff4500, 0xffffff, 1.5, 82, 680),
                      sp('Glare Combination', 'RUSH', 28, 0xff2a2a, 0xffffff, 1.35, 96, 200),
                      sp('Heat Magnetron', 'SPHERE', 40, 0xff4500, 0x1a0000, 2.7, 132, 920),
                      sp('Overheat Strike', 'DRAGON_FIST', 42, 0xff3b00, 0xffffff, 2.2, 146, 340),
                  ]),
                  makeForm('Full Power', 100, 1.98, 1.40, 0xffffff, 0xff4500, 0, [
                      sp('Omega Magnetron', 'BEAM', 26, 0xff4500, 0x111111, 2.0, 102, 620),
                      sp('Full-Power Barrage', 'RUSH', 28, 0xff2a2a, 0xffffff, 1.55, 118, 180),
                      sp('Blazing Sun Sphere', 'SPHERE', 42, 0xff4500, 0xffe033, 3.2, 148, 940),
                      sp('Absolute Pride Fist', 'DRAGON_FIST', 45, 0xff3b00, 0xffe033, 2.5, 160, 320),
                  ], 1.24),
              ];
              break;
          case 'CABBA':
              this.forms = [
                  makeForm('Base', 0, 1.05, 1.16, 0x111111, 0xffffff, 0, [
                      sp('Galick Cannon', 'BEAM', 22, 0x9333ea, 0xffffff, 1.2, 68, 720),
                      sp('U6 Combo', 'RUSH', 26, 0xc084fc, 0xffffff, 1.15, 80, 220),
                      sp('Galick Orb', 'SPHERE', 34, 0x9333ea, 0xffffff, 2.0, 106, 900),
                      sp('Impulse Burst', 'DRAGON_FIST', 38, 0xa855f7, 0xffffff, 1.9, 124, 360),
                  ]),
                  makeForm('SSJ', 40, 1.32, 1.30, 0xffd700, 0xffe033, 1, [
                      sp('Impulse Slash', 'BEAM', 22, 0xffe033, 0xffffff, 1.4, 78, 660),
                      sp('Golden Rush', 'RUSH', 26, 0xffd700, 0xffffff, 1.25, 90, 210),
                      sp('Final Stream Orb', 'SPHERE', 36, 0xfacc15, 0x9333ea, 2.2, 118, 900),
                      sp('Saiyan Resolve', 'DRAGON_FIST', 40, 0xffd700, 0xffffff, 2.0, 134, 340),
                  ]),
                  makeForm('SSJ2', 70, 1.52, 1.38, 0xffd700, 0xfff055, 1, [
                      sp('Final Stream', 'BEAM', 24, 0xffe033, 0x9333ea, 1.7, 88, 620),
                      sp('U6 Super Rush', 'RUSH', 28, 0xffe033, 0xffffff, 1.35, 100, 190),
                      sp('Super Galick Orb', 'SPHERE', 38, 0xa855f7, 0xffe033, 2.5, 128, 880),
                      sp('Dragon Stream', 'DRAGON_FIST', 42, 0xffe033, 0xffffff, 2.15, 144, 340),
                  ]),
              ];
              break;
          case 'BARDOCK':
              this.forms = [
                  makeForm('Base', 0, 1.18, 1.12, 0x111111, 0xffffff, 0, [
                      sp('Final Spirit Cannon', 'BEAM', 22, 0x00bfff, 0xffffff, 1.3, 72, 700),
                      sp('Riot Rush', 'RUSH', 26, 0x38bdf8, 0xffffff, 1.2, 86, 220),
                      sp('Riot Javelin', 'SPHERE', 36, 0x0ea5e9, 0xffffff, 2.3, 116, 880),
                      sp('Tyrant Lancer', 'DRAGON_FIST', 40, 0x38bdf8, 0xffffff, 2.0, 130, 360),
                  ]),
                  makeForm('SSJ', 50, 1.48, 1.28, 0xffd700, 0xffe033, 1, [
                      sp('Rebellion Trigger', 'BEAM', 24, 0xffe033, 0x00bfff, 1.65, 86, 620),
                      sp('Rebellion Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.35, 98, 200),
                      sp('Super Spirit Javelin', 'SPHERE', 38, 0x00bfff, 0xffe033, 2.6, 128, 860),
                      sp('Brave Dragon Fist', 'DRAGON_FIST', 42, 0xffd700, 0x00bfff, 2.2, 144, 340),
                  ]),
              ];
              break;
          default: {
              const canonMap: Record<string, { aura: number; b: string; r: string; s: string; u: string; uk?: 'DRAGON_FIST' | 'BEAM' | 'SPHERE' | 'RUSH'; bk?: 'BEAM' | 'SPHERE' | 'RUSH'; cCore?: number }> = {
                  BEERUS:       { aura: 0xa855f7, b: 'Hakai Beam',              r: 'Destroyer Rush',      s: 'Sphere of Destruction',  u: 'Wrath of Destruction', uk: 'BEAM', cCore: 0xffd1ff },
                  WHIS:         { aura: 0x38bdf8, b: 'Angelic Symphony',        r: 'Temporal Dance',      s: 'Divine Reset Orb',       u: 'Strike of Revelation', uk: 'RUSH', cCore: 0xe0f2fe },
                  HIT:          { aura: 0x8b5cf6, b: 'Time-Skip Flash',         r: 'Vital Point Rush',    s: 'Cage of Time',           u: 'Time-Skip Molotov',    uk: 'RUSH', cCore: 0xede9fe },
                  ZAMASU:       { aura: 0x4ade80, b: 'Heavenly Arrow',          r: 'God Split Cut',       s: 'Holy Wrath',             u: 'Blades of Judgment',   uk: 'SPHERE', cCore: 0xffffff },
                  FUSED_ZAMASU: { aura: 0xfacc15, b: 'Lightning of Absolution', r: 'Eternal Justice',     s: 'Blades of Judgment',     u: 'Wrath of God',         uk: 'BEAM', cCore: 0xe9d5ff },
                  MORO:         { aura: 0x38bdf8, b: 'Planetary Rupture',       r: 'Magic Drain Rush',    s: 'Life Absorb',            u: 'Shattering Tempest',   uk: 'SPHERE', cCore: 0xbfdbfe },
                  GRANOLAH:     { aura: 0x22c55e, b: 'Snipe Shot',              r: 'Vital Strike Rush',   s: 'Avenge Orb',             u: 'Deadly Precision',     uk: 'BEAM', cCore: 0xfef08a },
                  KRILLIN:      { aura: 0x38bdf8, b: kame.name,                 r: 'Solar Flare Rush',    s: 'Destructo Disc',         u: 'Scatter Kamehameha',   uk: 'BEAM', cCore: 0xffffff },
                  ANDROID_16:   { aura: 0xf59e0b, b: "Hell's Flash",            r: 'Rocket Punch',        s: 'Self-Destruct Wave',     u: "Max Hell's Flash",     uk: 'BEAM', cCore: 0x4ade80 },
                  ANDROID_17:   { aura: 0x38bdf8, b: 'Photon Flash',            r: 'Super Electric Strike', s: 'Barrier Bomb',         u: 'Endgame Rush',         uk: 'RUSH', cCore: 0x86efac },
                  ANDROID_18:   { aura: 0x60a5fa, b: 'Power Blitz',             r: 'Sadistic 18',         s: 'Energy Field',           u: 'Accel Dance',          uk: 'RUSH', cCore: 0xfef08a },
                  DR_GERO:      { aura: 0xef4444, b: 'Eye Laser Beam',          r: 'Energy Drain Rush',   s: 'Bionic Punisher',        u: 'Android Surge',        uk: 'BEAM', cCore: 0xffffff },
                  GOTEN:        { aura: 0xffd700, b: 'Kamekameha',              r: 'Charge Rush',         s: 'Super Energy Orb',       u: 'Super Kamekameha',     uk: 'BEAM', cCore: 0xffffff },
                  KID_TRUNKS:   { aura: 0x38bdf8, b: 'Double Buster',           r: 'Rapid Blitz',         s: 'Finish Buster',          u: 'Victory Cannon',       uk: 'BEAM', cCore: 0xffffff },
                  GOTENKS:      { aura: 0xfacc15, b: 'Super Ghost Kamehameha',  r: 'Die Die Missile',     s: 'Galactic Donut',         u: 'Ultra Volleyball',     uk: 'SPHERE', cCore: 0xffffff },
                  CAULIFLA:     { aura: 0xf43f5e, b: 'Crush Cannon',            r: 'Burst of Energy',     s: 'Ray Blast',              u: 'Saiyan Rampage',       uk: 'BEAM', cCore: 0xfde047 },
                  KALE:         { aura: 0x22c55e, b: 'Gigantic Impact',         r: 'Rampage Rush',        s: 'Blaster Meteor',         u: 'Berserk Fury',         uk: 'SPHERE', cCore: 0xd9f99d },
                  KEFLA:        { aura: 0x4ade80, b: 'Gigantic Burst',          r: 'Cannonball Rush',     s: 'Fist of Fury',           u: 'Gigantic Ray',         uk: 'BEAM', cCore: 0xfda4af },
                  TOPPO:        { aura: 0xa855f7, b: 'Justice Flash',           r: 'Justice Tornado',     s: 'Justice Sphere',         u: 'Hakai Surge',          uk: 'DRAGON_FIST', cCore: 0xffffff },
                  DYSPO:        { aura: 0xa855f7, b: 'Justice Crusher',         r: 'Light Speed Rush',    s: 'Circle Flash Orb',       u: 'Circle Flash',         uk: 'DRAGON_FIST', cCore: 0xffffff },
                  NAPPA:        { aura: 0xfacc15, b: 'DX Bomber',               r: 'Giant Storm',         s: 'Break Cannon',           u: 'Blazing Storm',        uk: 'BEAM', cCore: 0xf97316 },
                  RADITZ:       { aura: 0xc084fc, b: 'Double Sunday',           r: 'Saturday Crush',      s: 'Shining Friday',         u: 'Vacation Delete',      uk: 'BEAM', cCore: 0xfef08a },
                  GINYU:        { aura: 0xc084fc, b: 'Milky Cannon',            r: 'Ginyu Strike',        s: 'Milky Energy Orb',       u: 'Force Power Surge',    uk: 'BEAM', cCore: 0xfbcfe8 },
                  JEICE:        { aura: 0xef4444, b: 'Crusher Beam',            r: 'Red Magma Rush',      s: 'Crusher Ball',           u: 'Purple Comet',         uk: 'SPHERE', cCore: 0xfdba74 },
                  BURTER:       { aura: 0x38bdf8, b: 'Blue Hurricane',          r: 'Mach Kick Rush',      s: 'Mach Sphere',            u: 'Purple Comet',         uk: 'RUSH', cCore: 0xffffff },
                  RECOOME:      { aura: 0xfacc15, b: 'Eraser Gun',              r: 'Recoome Kick',        s: 'Ultra Fighting Bomber',  u: 'Boom Cannon',          uk: 'BEAM', cCore: 0xfca5a5 },
                  ZARBON:       { aura: 0x22c55e, b: 'Elegant Blaster',         r: 'Monster Rush',        s: 'Starlight Orb',          u: 'Beauty Strike',        uk: 'BEAM', cCore: 0xf5d0fe },
                  DODORIA:      { aura: 0xec4899, b: 'Maximum Buster',          r: 'Dodoria Headbutt',    s: 'Buster Sphere',          u: 'Brute Force Surge',    uk: 'BEAM', cCore: 0xfef08a },
                  FAT_BUU:      { aura: 0xff69b4, b: 'Innocence Cannon',        r: 'Candy Rush',          s: 'Angry Explosion',        u: 'Super Breath',         uk: 'BEAM', cCore: 0xffffff },
                  COOLER:       { aura: 0xf97316, b: 'Death Beam',              r: 'Sauzer Rush',         s: 'Supernova Cooler',       u: 'Chaotic Dead End',     uk: 'SPHERE', cCore: 0xe9d5ff },
                  METAL_COOLER: { aura: 0x38bdf8, b: 'Lock-On Buster',          r: 'Instant Rush',        s: 'Supernova Core',         u: 'Metal Surge',          uk: 'BEAM', cCore: 0xe9d5ff },
              };
              const roster = getRosterEntry(style);
              const def = roster?.canonMoves ?? canonMap[style] ?? {
                  aura: 0xffd700,
                  b: 'Energy Wave',
                  r: `${style.replace('_', ' ')} Rush`,
                  s: 'Super Energy Orb',
                  u: 'Full-Power Blast',
                  uk: 'BEAM' as const,
                  cCore: 0xffffff,
              };
              const auraDefault = def.aura;
              const coreDefault = def.cCore ?? 0xffffff;
              const baseSpecs = [
                  sp(def.b, def.bk ?? 'BEAM', 22, auraDefault, coreDefault, 1.25, 72, 700),
                  sp(def.r, 'RUSH', 26, auraDefault, coreDefault, 1.2, 86, 220),
                  sp(def.s, 'SPHERE', 36, auraDefault, coreDefault, 2.3, 118, 920),
                  sp(def.u, def.uk ?? 'BEAM', 42, auraDefault, coreDefault, 1.9, 138, 620),
              ];
              const formsList = [
                  makeForm('Base', 0, 1.08, 1.08, this.baseHairColor, auraDefault, 0, baseSpecs),
              ];
              // Attach unified RosterData extra transformations (Cooler->Metal, Fat Buu->Evil/Super, GT Goku->SSJ4, Syn->Omega, Baby->Super Baby 2, etc.)
              if (roster?.extraForms && roster.extraForms.length > 0) {
                  for (const ef of roster.extraForms) {
                      const mv = ef.moves;
                      formsList.push(makeForm(
                          ef.name,
                          ef.kiCost,
                          ef.damageMult,
                          ef.speedMult,
                          ef.hairColor,
                          ef.auraColor,
                          ef.hairStyleIndex,
                          [
                              sp(mv?.b ?? def.b, mv?.bk ?? def.bk ?? 'BEAM', 24, ef.auraColor, coreDefault, 1.65, Math.round(74 * ef.damageMult * 0.85), 620),
                              sp(mv?.r ?? def.r, 'RUSH', 28, ef.auraColor, 0xffffff, 1.4, Math.round(88 * ef.damageMult * 0.85), 190),
                              sp(mv?.s ?? def.s, 'SPHERE', 38, ef.auraColor, coreDefault, 2.65, Math.round(118 * ef.damageMult * 0.85), 900),
                              sp(mv?.u ?? def.u, mv?.uk ?? def.uk ?? 'BEAM', 42, ef.auraColor, coreDefault, 2.05, Math.round(138 * ef.damageMult * 0.85), 540),
                          ],
                          ef.modelScale,
                          ef.eyeColor
                      ));
                  }
              }
              if (['GOTEN', 'KID_TRUNKS', 'CAULIFLA', 'KEFLA', 'GOTENKS'].includes(style)) {
                  const isKameKid = style === 'GOTEN' || style === 'GOTENKS';
                  formsList.push(makeForm('SSJ', 45, 1.38, 1.28, 0xffd700, 0xffe033, 1, [
                      sp(isKameKid ? 'Super Kamehameha' : style === 'CAULIFLA' ? 'Super Crush Cannon' : style === 'KEFLA' ? 'Gigantic Burst Max' : 'Super Double Buster', 'BEAM', 24, 0xffe033, 0xffffff, 1.5, 84, 620),
                      sp('Full-Power Rush', 'RUSH', 28, 0xffd700, 0xffffff, 1.35, 98, 200),
                      sp('Gigantic Blast', 'SPHERE', 38, style === 'KEFLA' ? 0x22c55e : 0xfacc15, 0xffffff, 2.6, 128, 880),
                      sp(style === 'KEFLA' ? 'Berserk Blast' : 'Super Strike', style === 'KEFLA' ? 'BEAM' : 'DRAGON_FIST', 42, 0xffd700, 0xffffff, 2.0, 142, 520),
                  ]));
              }
              if (['TOPPO', 'DYSPO', 'MORO', 'GRANOLAH'].includes(style)) {
                  formsList.push(makeForm(style === 'TOPPO' ? 'God of Destruction' : style === 'DYSPO' ? 'Light Speed' : 'Full Power', 85, 1.68, 1.36, this.baseHairColor, auraDefault, 0, [
                      sp(style === 'TOPPO' ? 'Hakai Beam' : style === 'DYSPO' ? 'Light Bullet' : style === 'GRANOLAH' ? 'Full Snipe Shot' : 'Full-Power Rupture', 'BEAM', 26, auraDefault, coreDefault, 1.85, 96, 620),
                      sp('Hyper Blitz', 'RUSH', 28, auraDefault, 0xffffff, 1.5, 112, 180),
                      sp(style === 'TOPPO' ? 'Hakai Sphere' : 'Cataclysm Orb', 'SPHERE', 40, auraDefault, 0x111111, 2.8, 138, 920),
                      sp(style === 'TOPPO' ? 'Destroyer Surge' : 'Apex Impact', style === 'TOPPO' ? 'BEAM' : 'DRAGON_FIST', 44, auraDefault, coreDefault, 2.2, 152, 520),
                  ], style === 'TOPPO' ? 1.24 : 1.0));
              }
              this.forms = formsList;
              break;
          }
      }
  }

  public reset() {
      this.health = this.maxHealth;
      this.ki = 50;
      this.isDead = false;
      this.currentFormIndex = 0;
      this.isTransformed = false;
      this.state = CharacterState.IDLE;
      this.velocity.set(0,0,0);
      this.comboCounter = 0;
      this.frameTimer = 0;
      this.invulnTimer = 0;
      this.vanishHideTimer = 0;
      this.surge = 0;
      this.isSurgeActive = false;
      this.surgeTimer = 0;
      this.activeSpecial = null;
      this.activeSpecialStyle = null;
      this.activeSpecialElapsedMs = 0;
      this.activeSpecialPhase = 'PREP';
      this.unblockableTelegraph = 0;
      this.squashY = 1.0;
      this.isZBurstDashing = false;
      this.uiDodgeTimer = 0;
      this.afterimageTimer = 0;
      this.mesh.visible = true;
      this.applyForm(0);
      this.attachEnergyWeapon(null);
      if (this.beamMesh) { this.mesh.remove(this.beamMesh); this.beamMesh = null; }
      this.mesh.rotation.set(0, 0, 0);
  }

  public transform() {
      if (this.currentFormIndex < this.forms.length - 1) {
          this.setState(CharacterState.TRANSFORM);
          this.currentFormIndex++;
          this.isTransformed = true;
          this.applyForm(this.currentFormIndex);
      }
  }

  public getCurrentForm(): CharacterForm {
      return this.forms[this.currentFormIndex] || this.forms[0];
  }

  private applyForm(index: number) {
      const form = this.forms[index];
      if(!form) return;

      // Keep crisp glossy anime hair shading texture tinted to transformation color
      this.rig.hairMat.color.setHex(0xffffff);
      this.rig.hairMat.map = getHairTexture(form.hairColor);
      this.rig.hairMat.needsUpdate = true;
      this.rig.hairMat.emissive.setHex(index > 0 ? form.hairColor : 0x000000);
      this.rig.hairMat.emissiveIntensity = index > 0 ? 0.25 : 0;

      // Determine authentic anime eye iris color per form!
      const cfg = this.rig.outfitConfig;
      let irisHex = form.eyeColor ?? cfg.defaultIrisHex ?? 0x141418;
      if (!form.eyeColor && index > 0) {
          if (form.name.includes('SSJ') || form.name.includes('Super Vegeta') || form.name.includes('Super Trunks') || form.name.includes('LSSJ')) {
              irisHex = 0x18a89a; // Iconic teal-green SSJ eyes
          } else if (form.name.includes('SSB')) {
              irisHex = 0x00d9ff;
          } else if (form.name.includes('SSG') || form.name.includes('Beast')) {
              irisHex = 0xdc143c;
          } else if (form.name.includes('Rosé')) {
              irisHex = 0xc8c8d4;
          } else if (form.name.includes('Ultra Ego')) {
              irisHex = 0xa855f7;
          } else if (form.name.includes('UI') || form.name.includes('MUI')) {
              irisHex = 0xc8d4e0;
          }
      }

      // Apply full dynamic 3D form overlays, fur/armor plates, horns, masks & crisp cel-shaded texture swaps!
      const overlayResult = applyFormVisualOverlays({
          style: this.style,
          formName: form.name,
          chest: this.rig.chest,
          head: this.rig.head,
          hips: this.rig.hips,
          spine: this.rig.spine,
          lArm: this.rig.lArm,
          lForearm: this.rig.lForearm,
          rArm: this.rig.rArm,
          rForearm: this.rig.rForearm,
          lLeg: this.rig.lLeg,
          rLeg: this.rig.rLeg,
          hairGroup: this.rig.hairGroup,
          skinMat: this.rig.skinMat,
          skinPlainMat: this.rig.skinPlainMat,
          skinNeckMat: this.rig.skinNeckMat,
          skinTorsoMat: this.rig.skinTorsoMat,
          clothTorsoMat: this.rig.clothTorsoMat,
          abMat: this.rig.abMat,
          pantsMat: this.rig.pantsMat,
          pelvisMat: this.rig.pelvisMat,
          beltMat: this.rig.beltMat,
          wristMat: this.rig.wristMat,
          bootMat: this.rig.bootMat,
          bootFootMat: this.rig.bootFootMat,
          secMat: this.rig.secMat,
          baseBootStripeColor: cfg.bootStripeColor,
          baseBootTrimColor: cfg.bootTrimColor,
          isArmorOutfit: cfg.outfitType === 'ARMOR',
      });

      const skinHex = overlayResult.overrideSkinHex ?? cfg.skinColor;
      const eyeStyle = overlayResult.overrideEyeStyle ?? cfg.eyeStyle ?? 'DEFAULT';

      // Refresh hand-painted anime face texture with matching brow, iris & eye style (e.g. SSJ4 crimson eyeliner!)
      this.rig.faceMat.map = getFaceTexture({
          skinHex,
          browHex: form.hairColor,
          irisHex,
          eyeStyle,
          cheekMark: cfg.cheekMark,
      });
      this.rig.faceMat.needsUpdate = true;
      
      this.rig.eyebrows.forEach(b => {
          (b.material as THREE.MeshBasicMaterial).color.setHex(form.hairColor);
          b.visible = false; // Painted high-res brows on faceMat stay crisp & aligned
      });

      this.rig.auraMat.color.setHex(
          this.style === 'TOPPO' && form.name === 'God of Destruction' ? 0x800080 : form.auraColor
      );
      this.rebuildHair(form.hairStyleIndex);
      
      const formScale = form.modelScale || 1.0;
      const baseScale = getRosterBaseScale(this.style);
      
      // Per-form Vegeta physique overrides applied AFTER overlay reset (bulky Super Vegeta, sleeker SSG)
      if (this.style === 'VEGETA' && form.name === 'Super Vegeta') {
          this.rig.spine.scale.set(1.12, 1.04, 1.12);
          this.rig.chest.scale.set(1.24, 1.10, 1.24);
          this.rig.head.scale.set(1 / 1.24, 1 / 1.10, 1 / 1.24);
          this.rig.lArm.scale.set(1.24, 1.04, 1.24);
          this.rig.rArm.scale.set(1.24, 1.04, 1.24);
          this.rig.lForearm.scale.set(1.02, 1.0, 1.02);
          this.rig.rForearm.scale.set(1.02, 1.0, 1.02);
          this.rig.lLeg.scale.set(1.14, 1.02, 1.14);
          this.rig.rLeg.scale.set(1.14, 1.02, 1.14);
      } else if (this.style === 'VEGETA' && form.name === 'SSG') {
          this.rig.spine.scale.set(0.96, 1.0, 0.96);
          this.rig.chest.scale.set(0.94, 1.0, 0.94);
          this.rig.head.scale.set(1 / 0.94, 1.0, 1 / 0.94);
          this.rig.lArm.scale.set(0.95, 1.0, 0.95);
          this.rig.rArm.scale.set(0.95, 1.0, 0.95);
          this.rig.lForearm.scale.set(1.0, 1.0, 1.0);
          this.rig.rForearm.scale.set(1.0, 1.0, 1.0);
          this.rig.lLeg.scale.set(0.96, 1.0, 0.96);
          this.rig.rLeg.scale.set(0.96, 1.0, 0.96);
      }

      this.mesh.scale.setScalar(baseScale * formScale);
  }

  public takeDamage(damage: number, knockback: THREE.Vector3, hitStun: number) {
      if (this.state === CharacterState.DEFEATED || this.state === CharacterState.VICTORY) return;
      
      if (this.state === CharacterState.GUARD) {
          this.health -= damage * 0.08;
          const guardPush = knockback.clone().multiplyScalar(0.07);
          if (guardPush.length() > 3.6) guardPush.setLength(3.6);
          guardPush.y = 0;
          this.velocity.add(guardPush);
      } else {
          this.health -= damage;
          this.hitStunDuration = hitStun;
          this.velocity.copy(knockback);
          this.lastAttackHitCount = 0;
          this.unblockableTelegraph = 0;
          this.isZBurstDashing = false;
          this.activeSpecialStyle = null;
          this.activeSpecialElapsedMs = 0;
          this.activeSpecialPhase = 'PREP';
          this.attachEnergyWeapon(null);
          this.squashY = 0.88;
          this.rig.hips.rotation.z = 0;
          this.rig.hips.position.x = 0;
          this.rig.hips.position.z = 0;
          if (knockback.length() > 5.0) {
              this.state = CharacterState.KNOCKBACK;
              if (Math.hypot(knockback.x, knockback.z) > 0.5) {
                  this.mesh.rotation.set(0, Math.atan2(-knockback.x, -knockback.z), 0);
              }
          } else {
              this.state = CharacterState.HIT_STUN;
              if (this.target) {
                  const dx = this.target.position.x - this.position.x;
                  const dz = this.target.position.z - this.position.z;
                  if (dx * dx + dz * dz > 0.0001) {
                      this.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
                  }
              }
          }
          
          if (this.beamMesh) { this.mesh.remove(this.beamMesh); this.beamMesh = null; }
      }
      this.health = Math.max(0, this.health);
      this.frameTimer = 0;
  }

  // --- SCULPTED PS2/TENKAICHI RIG ---
  private createRig(_mainColor: number, style: CharacterStyle): Rig {
    const built = buildCharacterRig(style, this.baseHairColor);
    const { root } = built;

    const auraMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });

    const guardShield = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    guardShield.position.y = 1.0;
    root.add(guardShield);

    // Multi-layered GLSL anime aura, lightning, ground shockwave & Sparking! ZERO Mach cone
    this.auraSystem = new CharacterAuraSystem(root);

    return {
      root: built.root,
      hips: built.hips,
      spine: built.spine,
      chest: built.chest,
      head: built.head,
      hairGroup: built.hairGroup,
      lArm: built.lArm,
      lForearm: built.lForearm,
      rArm: built.rArm,
      rForearm: built.rForearm,
      lLeg: built.lLeg,
      lShin: built.lShin,
      rLeg: built.rLeg,
      rShin: built.rShin,
      aura: this.auraSystem.group,
      guardShield,
      dashGroup: this.auraSystem.dashGroup,
      hairMat: built.hairMat,
      auraMat,
      skinMat: built.skinMat,
      skinPlainMat: built.skinPlainMat,
      skinNeckMat: built.skinNeckMat,
      skinTorsoMat: built.skinTorsoMat,
      clothTorsoMat: built.clothTorsoMat,
      abMat: built.abMat,
      pantsMat: built.pantsMat,
      pelvisMat: built.pelvisMat,
      beltMat: built.beltMat,
      wristMat: built.wristMat,
      bootMat: built.bootMat,
      bootFootMat: built.bootFootMat,
      secMat: built.secMat,
      faceMat: built.faceMat,
      outfitConfig: built.config,
      eyebrows: built.eyebrows,
    };
  }

  private rebuildHair(styleIndex: number) {
      buildCharacterHair(this.rig.hairGroup, this.rig.hairMat, this.rig.skinMat, this.style, styleIndex);
  }

  public getMovementProfile(): MovementProfile {
      return getMovementProfile(this.style, this.getCurrentForm()?.name || 'Base');
  }

  public resolveSpecialStyle(special: SpecialAttack): SpecialAnimStyle {
      return resolveSpecialAnimStyle(this.style, this.getCurrentForm()?.name || 'Base', special);
  }

  public attachEnergyWeapon(mesh: THREE.Group | null) {
      if (this.energyWeaponMesh) {
          this.rig.rForearm.remove(this.energyWeaponMesh);
          this.energyWeaponMesh = null;
      }
      if (mesh) {
          mesh.position.set(0, -0.34, 0.04);
          this.rig.rForearm.add(mesh);
          this.energyWeaponMesh = mesh;
      }
  }

  public updateAnimation() {
    const isAttacking = (this.state >= CharacterState.ATTACK_LIGHT_1 && this.state <= CharacterState.ATTACK_HEAVY) || this.state === CharacterState.SPECIAL_RUSH || this.state === CharacterState.DRAGON_FIST;
    const isDynamic = this.state === CharacterState.DASH || this.state === CharacterState.HIT_STUN || this.state === CharacterState.KNOCKBACK;
    const t = isAttacking ? 0.42 : isDynamic ? 0.36 : 0.22;
    const r = this.rig;
    const lerpRot = (obj: THREE.Object3D, x: number, y: number, z: number, k = t) => {
        obj.rotation.x = THREE.MathUtils.lerp(obj.rotation.x, x, k);
        obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, y, k);
        obj.rotation.z = THREE.MathUtils.lerp(obj.rotation.z, z, k);
    };

    // Squash & stretch volume conservation on hips (Sparking! ZERO kinetic snap!)
    const sy = this.squashY;
    const sxz = 1.0 / Math.sqrt(Math.max(0.5, sy));
    r.hips.scale.set(sxz, sy, sxz);
    updateFormLightning(r.hips, Date.now() * 0.001);

    const profile = this.getMovementProfile();
    const arch = profile.archetype;
    const isUI = arch === 'ULTRA_INSTINCT';
    const breathe = Math.sin(Date.now() * profile.idleBobSpeed);
    const swayWave = Math.sin(Date.now() * 0.0021);
    if (this.state === CharacterState.IDLE) {
       const baseY = arch === 'EMPEROR' ? 0.99 : arch === 'DIVINE' ? 0.97 : isUI ? 0.95 : arch === 'WILD_MAJIN' ? 0.85 : 0.89;
       r.hips.position.y = baseY + breathe * profile.idleBobAmp;
       const targetX = this.uiDodgeTimer > 0 ? this.uiDodgeSide * 0.42 : isUI ? swayWave * 0.06 : 0;
       r.hips.position.x = THREE.MathUtils.lerp(r.hips.position.x, targetX, this.uiDodgeTimer > 0 ? 0.45 : 0.24);
       r.hips.position.z = THREE.MathUtils.lerp(r.hips.position.z, 0, 0.28);
    } else if (this.state === CharacterState.MOVE) {
       const moveY = (isUI || arch === 'EMPEROR' || arch === 'DIVINE') ? 0.98 : 0.93;
       r.hips.position.y = moveY + Math.sin(Date.now() * (isUI ? 0.006 : 0.011)) * (isUI ? 0.035 : 0.03);
       r.hips.position.x = THREE.MathUtils.lerp(r.hips.position.x, this.uiDodgeTimer > 0 ? this.uiDodgeSide * 0.35 : 0, 0.28);
       r.hips.position.z = THREE.MathUtils.lerp(r.hips.position.z, 0, 0.28);
    } else if (this.state !== CharacterState.TRANSFORM && this.state !== CharacterState.HIT_STUN) {
       r.hips.position.x = THREE.MathUtils.lerp(r.hips.position.x, 0, 0.3);
       r.hips.position.z = THREE.MathUtils.lerp(r.hips.position.z, 0, 0.3);
    }

    const resetLower = () => {
        lerpRot(r.lLeg, -0.24, 0, 0.14); lerpRot(r.lShin, 0.38, 0, 0);
        lerpRot(r.rLeg, 0.26, 0, -0.14); lerpRot(r.rShin, 0.22, 0, 0);
    };
    const resetForearms = () => { lerpRot(r.lForearm, 0,0,0); lerpRot(r.rForearm, 0,0,0); };

    // Head Look & counter-stabilization (eyes stay fiercely locked on opponent!)
    if (this.target && this.state !== CharacterState.DASH && this.state !== CharacterState.KNOCKBACK && this.state !== CharacterState.DRAGON_FIST) {
        const myPos = this.mesh.position.clone(); myPos.y += 1.5; 
        const targetPos = this.target.mesh.position.clone(); targetPos.y += 1.0;
        const diff = targetPos.sub(myPos);
        const dist = new THREE.Vector2(diff.x, diff.z).length();
        const angleY = -Math.atan2(diff.y, dist); 
        const clamp = Math.PI / 4;
        const finalAngle = Math.max(-clamp, Math.min(clamp, angleY));
        r.head.rotation.x = THREE.MathUtils.lerp(r.head.rotation.x, finalAngle, 0.20);
        r.head.rotation.y = THREE.MathUtils.lerp(r.head.rotation.y, -r.hips.rotation.y * 0.45 - r.spine.rotation.y * 0.35, 0.25);
    } else if (this.state !== CharacterState.DASH) {
        r.head.rotation.x = THREE.MathUtils.lerp(r.head.rotation.x, 0, 0.18);
        r.head.rotation.y = THREE.MathUtils.lerp(r.head.rotation.y, 0, 0.18);
    }

    const forceUpright = (lean = 0.10) => {
        r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, lean, 0.58);
    };

    // EaseOutBack overshoot helper for authentic anime snap-frames!
    const easeOutBack = (u: number) => {
        const c1 = 1.9;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
    };
    // Phased martial-arts curve: coiled anticipation -> explosive overshoot snap -> impact hold -> smooth recoil
    const strikePulse = (p: number, windEnd = 0.27, holdEnd = 0.58) => {
      if (p < windEnd) {
          const u = p / Math.max(0.01, windEnd);
          return -Math.sin(u * Math.PI * 0.5) * 0.78;
      }
      if (p < holdEnd) {
          const u = (p - windEnd) / Math.max(0.01, holdEnd - windEnd);
          return -0.78 + easeOutBack(Math.min(1, u * 1.15)) * 1.82;
      }
      const u = (p - holdEnd) / Math.max(0.01, 1 - holdEnd);
      return 1.04 - u * u * 0.64;
    };
    const atkProg = (data: FrameData) => Math.min(1, Math.max(0, this.frameTimer / Math.max(1, data.startup + data.active + data.recovery)));
    const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
    const runUniqueSpecialPose = (fallbackPhase: AttackPhase): boolean => {
        if (!this.activeSpecial) return false;
        const uniq = getUniqueAttack(this.activeSpecial.name, this.style);
        if (!uniq) return false;
        const phase: AttackPhase = this.activeSpecialPhase || fallbackPhase;
        const totalDur = Math.max(200, uniq.durationMs);
        const chargeDur = Math.max(60, this.isSurgeActive ? Math.max(120, uniq.chargeMs * 0.65) : uniq.chargeMs);
        const elapsedMs = this.activeSpecialElapsedMs;
        const totalP = Math.min(1, Math.max(0, elapsedMs / totalDur));
        const p = phase === 'PREP'
            ? Math.min(1, Math.max(0, elapsedMs / chargeDur))
            : Math.min(1, Math.max(0, (elapsedMs - (uniq.tag === 'RUSH' || uniq.tag === 'DRAGON' || uniq.tag === 'BLADE' ? 0 : chargeDur)) / Math.max(120, totalDur - chargeDur)));
        const ctx: PoseContext = {
            r,
            elapsedMs,
            p,
            totalP,
            phase,
            lerpRot,
            upright: (lean = 0.1, k = 0.58) => { r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, lean, k); },
            stance: (width = 0.15, depth = 0.25, crouch = 0.3) => {
                lerpRot(r.lLeg, -depth, 0, width, 0.35); lerpRot(r.lShin, crouch, 0, 0, 0.35);
                lerpRot(r.rLeg, depth, 0, -width, 0.35); lerpRot(r.rShin, crouch * 0.72, 0, 0, 0.35);
            },
            straightArms: (k = 0.35) => { lerpRot(r.lForearm, 0, 0, 0, k); lerpRot(r.rForearm, 0, 0, 0, k); },
            easeOutBack,
            easeInOut,
        };
        uniq.pose(ctx);
        return true;
    };

    switch(this.state) {
      // Signature Character & Transformation Idle Stances (never generic clones!)
      case CharacterState.IDLE:
          if (arch === 'ULTRA_INSTINCT') {
              // Iconic MUI / UI Omen calm detached upright sway: loose open arms, slight serene tilt, effortless dodge weave!
              const weaveTilt = this.uiDodgeTimer > 0 ? this.uiDodgeSide * 0.44 : swayWave * 0.05;
              lerpRot(r.hips, 0.02, -0.18 + swayWave * 0.06, weaveTilt * 0.5, 0.22);
              lerpRot(r.spine, -0.02 + breathe * 0.02, 0.14, weaveTilt, 0.22);
              lerpRot(r.chest, 0.02, 0.06, weaveTilt * 0.4, 0.22);
              lerpRot(r.head, 0.09, -0.08, -weaveTilt * 0.65, 0.22);
              lerpRot(r.lArm, 0.12 + breathe * 0.04, -0.08, -0.26, 0.20);
              lerpRot(r.lForearm, -0.22, 0, 0, 0.20);
              lerpRot(r.rArm, 0.14 - breathe * 0.04, 0.08, 0.26, 0.20);
              lerpRot(r.rForearm, -0.26, 0, 0, 0.20);
              lerpRot(r.lLeg, -0.08, 0, 0.08, 0.18); lerpRot(r.lShin, 0.18, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.12, 0, -0.08, 0.18); lerpRot(r.rShin, 0.12, 0, 0, 0.18);
          } else if (arch === 'EMPEROR') {
              // Frieza / Cooler: cold regal hover, arms folded arrogantly behind back or clawed hand poised!
              lerpRot(r.hips, -0.04, -0.24, 0, 0.18);
              lerpRot(r.spine, -0.08 + breathe * 0.02, 0.16, 0, 0.18);
              lerpRot(r.chest, -0.04, 0.08, 0, 0.18);
              lerpRot(r.lArm, 0.35, -0.45, -0.48, 0.20);
              lerpRot(r.lForearm, -1.25, 0, 0, 0.20);
              lerpRot(r.rArm, -0.68 + breathe * 0.04, 0.35, 0.42, 0.20);
              lerpRot(r.rForearm, -1.05, 0, 0, 0.20);
              lerpRot(r.lLeg, 0.22, 0.18, 0.06, 0.18); lerpRot(r.lShin, 0.48, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.08, -0.18, -0.06, 0.18); lerpRot(r.rShin, 0.22, 0, 0, 0.18);
          } else if (arch === 'ASSASSIN') {
              // Hit: icy hands-in-pockets stoic stance
              lerpRot(r.hips, 0.04, -0.28, 0, 0.18);
              lerpRot(r.spine, 0.08 + breathe * 0.015, 0.18, 0, 0.18);
              lerpRot(r.chest, 0.06, 0.05, 0, 0.18);
              lerpRot(r.head, 0.12, -0.08, 0, 0.18);
              lerpRot(r.lArm, 0.24, 0.15, -0.34, 0.20);
              lerpRot(r.lForearm, -1.18, 0.45, 0, 0.20);
              lerpRot(r.rArm, 0.24, -0.15, 0.34, 0.20);
              lerpRot(r.rForearm, -1.18, -0.45, 0, 0.20);
              lerpRot(r.lLeg, -0.12, 0, 0.10, 0.18); lerpRot(r.lShin, 0.12, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.12, 0, -0.10, 0.18); lerpRot(r.rShin, 0.12, 0, 0, 0.18);
          } else if (arch === 'NAMEKIAN') {
              // Piccolo: stoic grounded Namekian wide stance, stern folded guard
              lerpRot(r.hips, 0.04, -0.22, 0, 0.18);
              lerpRot(r.spine, 0.04 + breathe * 0.02, 0.16, 0, 0.18);
              lerpRot(r.lArm, -0.95, 0.42, -0.36, 0.20);
              lerpRot(r.lForearm, -1.48, 0.72, 0.22, 0.20);
              lerpRot(r.rArm, -0.95, -0.42, 0.36, 0.20);
              lerpRot(r.rForearm, -1.42, -0.72, -0.22, 0.20);
              lerpRot(r.lLeg, -0.18, 0, -0.22, 0.18); lerpRot(r.lShin, 0.22, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.18, 0, 0.22, 0.18); lerpRot(r.rShin, 0.16, 0, 0, 0.18);
          } else if (arch === 'TITAN') {
              // Broly / Jiren / Toppo / Orange Piccolo: towering powerhouse stance, chest out, fists flexed low
              lerpRot(r.hips, 0.06, -0.18, 0, 0.16);
              lerpRot(r.spine, -0.06 + breathe * 0.025, 0.14, 0, 0.16);
              lerpRot(r.chest, -0.08 + breathe * 0.02, 0, 0, 0.16);
              lerpRot(r.lArm, -0.42, -0.25, -0.62, 0.18);
              lerpRot(r.lForearm, -0.95, 0, 0, 0.18);
              lerpRot(r.rArm, -0.38, 0.25, 0.62, 0.18);
              lerpRot(r.rForearm, -0.92, 0, 0, 0.18);
              lerpRot(r.lLeg, -0.22, 0, -0.28, 0.18); lerpRot(r.lShin, 0.28, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.22, 0, 0.28, 0.18); lerpRot(r.rShin, 0.22, 0, 0, 0.18);
          } else if (arch === 'DIVINE') {
              // Goku Black / Zamasu / Whis / Beerus: elegant mocking divine poise, one palm raised!
              lerpRot(r.hips, -0.02, -0.26, swayWave * 0.04, 0.18);
              lerpRot(r.spine, -0.06 + breathe * 0.02, 0.22, 0.05, 0.18);
              lerpRot(r.head, 0.04, -0.12, -0.08, 0.18);
              lerpRot(r.lArm, 0.22, 0, -0.24, 0.20);
              lerpRot(r.lForearm, -0.48, 0, 0, 0.20);
              lerpRot(r.rArm, -1.18 + breathe * 0.05, 0.18, 0.28, 0.20);
              lerpRot(r.rForearm, -0.82, 0, 0, 0.20);
              lerpRot(r.lLeg, 0.16, 0, 0.10, 0.18); lerpRot(r.lShin, 0.28, 0, 0, 0.18);
              lerpRot(r.rLeg, -0.08, 0, -0.10, 0.18); lerpRot(r.rShin, 0.14, 0, 0, 0.18);
          } else if (arch === 'BEAST') {
              // Gohan Beast: sharp crouched feral-calm stance, claws angled forward!
              lerpRot(r.hips, 0.18, -0.34, 0, 0.20);
              lerpRot(r.spine, 0.26 + breathe * 0.03, 0.24, 0, 0.20);
              lerpRot(r.head, -0.16, -0.12, 0, 0.20);
              lerpRot(r.lArm, -1.28, -0.22, -0.58, 0.22);
              lerpRot(r.lForearm, -1.12, 0, 0, 0.22);
              lerpRot(r.rArm, -0.78, 0.35, 0.68, 0.22);
              lerpRot(r.rForearm, -1.18, 0, 0, 0.22);
              lerpRot(r.lLeg, -0.42, 0, 0.20, 0.20); lerpRot(r.lShin, 0.58, 0, 0, 0.20);
              lerpRot(r.rLeg, 0.36, 0, -0.20, 0.20); lerpRot(r.rShin, 0.36, 0, 0, 0.20);
          } else if (arch === 'ULTRA_EGO') {
              // Ultra Ego Vegeta: feral hunched grin stance, aggressive wide fists
              lerpRot(r.hips, 0.16, -0.30, 0, 0.20);
              lerpRot(r.spine, 0.24 + breathe * 0.04, 0.22, 0, 0.20);
              lerpRot(r.head, -0.12, 0, -0.10, 0.20);
              lerpRot(r.lArm, -0.82, -0.24, -0.68, 0.22);
              lerpRot(r.lForearm, -1.35, 0, 0, 0.22);
              lerpRot(r.rArm, -0.55, 0.28, 0.72, 0.22);
              lerpRot(r.rForearm, -1.48, 0, 0, 0.22);
              resetLower();
          } else if (arch === 'SAIYAN_PRINCE') {
              // Vegeta / Cabba / Bardock: sharp narrow Saiyan prince stance, cocked low power hand
              lerpRot(r.hips, 0.06, -0.44, 0, 0.18);
              lerpRot(r.spine, 0.12 + breathe * 0.025, 0.32, 0, 0.18);
              lerpRot(r.lArm, -1.36 + breathe * 0.03, -0.22, -0.38, 0.20);
              lerpRot(r.lForearm, -1.18, 0, 0, 0.20);
              lerpRot(r.rArm, -0.52 - breathe * 0.03, 0.32, 0.48, 0.20);
              lerpRot(r.rForearm, -1.85, 0, 0, 0.20);
              lerpRot(r.lLeg, -0.26, 0, 0.16, 0.18); lerpRot(r.lShin, 0.32, 0, 0, 0.18);
              lerpRot(r.rLeg, 0.30, 0, -0.16, 0.18); lerpRot(r.rShin, 0.16, 0, 0, 0.18);
          } else if (arch === 'WILD_MAJIN') {
              // Kid Buu / Super Buu: wild bouncy low crouch with swinging playful arms!
              lerpRot(r.hips, 0.24, Math.sin(Date.now() * 0.008) * 0.25, 0, 0.24);
              lerpRot(r.spine, 0.32 + breathe * 0.08, -Math.sin(Date.now() * 0.008) * 0.22, 0, 0.24);
              lerpRot(r.lArm, -0.58 + breathe * 0.22, -0.35, -0.78, 0.24);
              lerpRot(r.lForearm, -0.95, 0, 0, 0.24);
              lerpRot(r.rArm, -0.58 - breathe * 0.22, 0.35, 0.78, 0.24);
              lerpRot(r.rForearm, -0.95, 0, 0, 0.24);
              lerpRot(r.lLeg, -0.48, 0, 0.28, 0.22); lerpRot(r.lShin, 0.72, 0, 0, 0.22);
              lerpRot(r.rLeg, -0.22, 0, -0.28, 0.22); lerpRot(r.rShin, 0.56, 0, 0, 0.22);
          } else if (arch === 'FUSION') {
              // Gogeta / Vegito: loose cocky agile fusion stance
              lerpRot(r.hips, 0.05, -0.38, 0, 0.18);
              lerpRot(r.spine, 0.06 + breathe * 0.025, 0.26, 0, 0.18);
              lerpRot(r.lArm, -1.08 + breathe * 0.05, -0.18, -0.44, 0.20);
              lerpRot(r.lForearm, -1.02, 0, 0, 0.20);
              lerpRot(r.rArm, -0.82 - breathe * 0.05, 0.22, 0.54, 0.20);
              lerpRot(r.rForearm, -1.48, 0, 0, 0.20);
              resetLower();
          } else {
              // Iconic orthodox DBZ martial-arts ready stance (Goku / Krillin / Gohan Base / etc.)
              lerpRot(r.hips, 0.08, -0.32, 0, 0.18);
              lerpRot(r.spine, 0.10 + breathe * 0.03, 0.22, 0, 0.18);
              lerpRot(r.chest, 0.04 + breathe * 0.02, 0.12, 0, 0.18);
              lerpRot(r.lArm, -1.18 + breathe * 0.04, -0.18, -0.32, 0.20);
              lerpRot(r.lForearm, -1.42, 0, 0, 0.20);
              lerpRot(r.rArm, -0.92 - breathe * 0.04, 0.28, 0.42, 0.20);
              lerpRot(r.rForearm, -1.72, 0, 0, 0.20);
              resetLower();
          }
          break;
      case CharacterState.LANDING_POSE:
          lerpRot(r.spine, 0.5, 0, 0); lerpRot(r.lArm, -1.0, 0, -1.0); lerpRot(r.rArm, -1.0, 0, 1.0); lerpRot(r.lLeg, -1.5, 0, 0); lerpRot(r.lShin, 1.5, 0, 0); lerpRot(r.rLeg, -1.0, 0, 0); lerpRot(r.rShin, 1.5, 0, 0); break;
      case CharacterState.GUARD:
          forceUpright(0.08);
          r.hips.position.y = 0.87;
          lerpRot(r.spine, 0.26, 0, 0, 0.32);
          lerpRot(r.lArm, -1.62, 0.52, 0.52, 0.35);
          lerpRot(r.rArm, -1.62, -0.52, -0.52, 0.35);
          lerpRot(r.lForearm, -1.55, 0, 0, 0.35);
          lerpRot(r.rForearm, -1.55, 0, 0, 0.35);
          resetLower();
          break;
      case CharacterState.TRANSFORM:
          forceUpright(-0.06);
          r.hips.position.y = 0.86;
          resetForearms();
          lerpRot(r.spine, -0.25, 0, 0, 0.28);
          lerpRot(r.head, -0.62, 0, 0, 0.32);
          lerpRot(r.lArm, 0.42, 0, -1.15, 0.28);
          lerpRot(r.rArm, 0.42, 0, 1.15, 0.28);
          lerpRot(r.lForearm, -0.65, 0, 0, 0.28);
          lerpRot(r.rForearm, -0.65, 0, 0, 0.28);
          lerpRot(r.lLeg, -0.35, 0, -0.28, 0.28);
          lerpRot(r.rLeg, -0.35, 0, 0.28, 0.28);
          lerpRot(r.lShin, 0.45, 0, 0, 0.28);
          lerpRot(r.rShin, 0.45, 0, 0, 0.28);
          r.hips.position.x = (Math.random() - 0.5) * 0.14;
          break;
      case CharacterState.MOVE:
          if (isUI) {
              // Ultra Instinct serene upright effortless glide — arms relaxed, zero frantic bobbing!
              const glideSway = this.uiDodgeTimer > 0 ? this.uiDodgeSide * 0.35 : Math.sin(Date.now() * 0.004) * 0.06;
              lerpRot(r.hips, 0.10, -0.15, glideSway * 0.5, 0.25);
              lerpRot(r.spine, 0.12, 0.12, glideSway, 0.25);
              lerpRot(r.lArm, 0.26, 0, -0.22, 0.24);
              lerpRot(r.rArm, 0.26, 0, 0.22, 0.24);
              lerpRot(r.lForearm, -0.18, 0, 0, 0.24);
              lerpRot(r.rForearm, -0.18, 0, 0, 0.24);
              lerpRot(r.lLeg, 0.18, 0, 0.04, 0.24); lerpRot(r.lShin, 0.34, 0, 0, 0.24);
              lerpRot(r.rLeg, 0.06, 0, -0.04, 0.24); lerpRot(r.rShin, 0.22, 0, 0, 0.24);
          } else if (arch === 'EMPEROR' || arch === 'DIVINE') {
              // Arrogant upright levitation glide (arms crossed/poised!)
              lerpRot(r.hips, 0.12, 0, 0, 0.22);
              lerpRot(r.spine, 0.10, 0, 0, 0.22);
              lerpRot(r.lArm, 0.38, -0.35, -0.42, 0.22);
              lerpRot(r.rArm, 0.38, 0.35, 0.42, 0.22);
              lerpRot(r.lForearm, -1.05, 0, 0, 0.22);
              lerpRot(r.rForearm, -1.05, 0, 0, 0.22);
              lerpRot(r.lLeg, 0.22, 0, 0.04, 0.22); lerpRot(r.lShin, 0.45, 0, 0, 0.22);
              lerpRot(r.rLeg, 0.14, 0, -0.04, 0.22); lerpRot(r.rShin, 0.28, 0, 0, 0.22);
          } else {
              lerpRot(r.hips, 0.28, 0, 0, 0.25);
              lerpRot(r.spine, 0.38, 0, 0, 0.25);
              lerpRot(r.lArm, 0.48, 0, -0.40, 0.24);
              lerpRot(r.rArm, 0.48, 0, 0.40, 0.24);
              lerpRot(r.lForearm, -0.55, 0, 0, 0.24);
              lerpRot(r.rForearm, -0.55, 0, 0, 0.24);
              lerpRot(r.lLeg, -0.38, 0, 0, 0.24); lerpRot(r.lShin, 0.28, 0, 0, 0.24);
              lerpRot(r.rLeg, 0.15, 0, 0, 0.24); lerpRot(r.rShin, 0.42, 0, 0, 0.24);
          }
          break;

      case CharacterState.DASH:
          resetForearms();
          if (isUI) {
              // Ultra Instinct signature angled silver flash-glide (never a frantic horizontal Superman dive!)
              r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, 0.62, 0.38);
              r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0.22, 0.38);
              lerpRot(r.spine, 0.18, -0.18, 0, 0.38);
              lerpRot(r.head, -0.42, 0, 0, 0.38);
              lerpRot(r.lArm, 0.72, 0, -0.45, 0.38);
              lerpRot(r.rArm, 0.78, 0, 0.45, 0.38);
              lerpRot(r.lLeg, 0.28, 0, -0.05, 0.38);
              lerpRot(r.rLeg, -0.12, 0, 0.05, 0.38);
          } else if (arch === 'TITAN') {
              // Broly / Jiren roaring battering-ram dive
              r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, Math.PI / 2 - 0.15, 0.42);
              r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0, 0.42);
              lerpRot(r.spine, 0.18, 0, 0, 0.42);
              lerpRot(r.head, -Math.PI / 2 + 0.28, 0, 0, 0.42);
              lerpRot(r.lArm, -1.35, 0, -0.35, 0.42);
              lerpRot(r.rArm, -1.35, 0, 0.35, 0.42);
              lerpRot(r.lLeg, 0.22, 0, -0.14, 0.42);
              lerpRot(r.rLeg, -0.12, 0, 0.14, 0.42);
          } else if (arch === 'EMPEROR') {
              // Frieza sleek pointed-torpedo glide
              r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, Math.PI / 2 - 0.06, 0.44);
              r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0, 0.44);
              lerpRot(r.spine, 0.04, 0, 0, 0.44);
              lerpRot(r.head, -Math.PI / 2 + 0.28, 0, 0, 0.44);
              lerpRot(r.rArm, -1.58, 0, 0.08, 0.44);
              lerpRot(r.lArm, 1.48, 0, -0.18, 0.44);
              lerpRot(r.lLeg, 0.04, 0, -0.02, 0.44);
              lerpRot(r.rLeg, -0.04, 0, 0.02, 0.44);
          } else {
              // Full aerodynamic DBZ Superman flight pose
              r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, Math.PI / 2 - 0.08, 0.42);
              r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0, 0.42);
              lerpRot(r.spine, 0.1, 0, 0, 0.42);
              lerpRot(r.head, -Math.PI / 2 + 0.35, 0, 0, 0.42);
              lerpRot(r.lArm, 1.4, 0, -0.28, 0.42);
              lerpRot(r.rArm, 1.4, 0, 0.28, 0.42);
              lerpRot(r.lLeg, 0.08, 0, -0.06, 0.42);
              lerpRot(r.rLeg, -0.08, 0, 0.06, 0.42);
          }
          break;

      // 1. Xenoverse 2 Snappy Lead Left Jab (right hand guards jaw, hip pivots forward crisply)
      case CharacterState.ATTACK_LIGHT_1: {
          const p = atkProg(ATTACK_DATA.LIGHT_1);
          const s = strikePulse(p, 0.22, 0.56);
          const ext = Math.max(0, s);
          forceUpright(0.14);
          r.hips.position.z = ext * 0.26;
          lerpRot(r.hips, 0.12, 0.34 * s, 0, 0.54);
          lerpRot(r.spine, 0.14, 0.42 * s, 0, 0.54);
          lerpRot(r.lArm, -1.56 - ext * 0.08, 0, 0.22, 0.58);
          lerpRot(r.lForearm, THREE.MathUtils.lerp(-1.22, -0.05, ext), 0, 0, 0.62);
          lerpRot(r.rArm, -1.18, 0, -0.34, 0.50);
          lerpRot(r.rForearm, -1.58, 0, 0, 0.50);
          lerpRot(r.lLeg, -0.32, 0, 0.05, 0.5); lerpRot(r.lShin, 0.26, 0, 0, 0.5);
          lerpRot(r.rLeg, 0.38, 0, -0.05, 0.5); lerpRot(r.rShin, 0.16, 0, 0, 0.5);
          break;
      }

      // 2. Snappy Stepping Power Right Cross
      case CharacterState.ATTACK_LIGHT_2: {
          const p = atkProg(ATTACK_DATA.LIGHT_2);
          const s = strikePulse(p, 0.22, 0.56);
          const ext = Math.max(0, s);
          forceUpright(0.16);
          r.hips.position.z = ext * 0.30;
          lerpRot(r.hips, 0.14, -0.40 * s, 0, 0.54);
          lerpRot(r.spine, 0.16, -0.48 * s, 0, 0.54);
          lerpRot(r.rArm, -1.56 - ext * 0.08, 0, -0.22, 0.58);
          lerpRot(r.rForearm, THREE.MathUtils.lerp(-1.28, -0.05, ext), 0, 0, 0.62);
          lerpRot(r.lArm, -1.15, 0, 0.34, 0.50);
          lerpRot(r.lForearm, -1.62, 0, 0, 0.50);
          lerpRot(r.lLeg, 0.38, 0, 0.05, 0.5); lerpRot(r.lShin, 0.18, 0, 0, 0.5);
          lerpRot(r.rLeg, -0.34, 0, -0.05, 0.5); lerpRot(r.rShin, 0.28, 0, 0, 0.5);
          break;
      }

      // 3. Snap Gut Knee Strike (fast clinch pull!)
      case CharacterState.ATTACK_LIGHT_3: {
          const p = atkProg(ATTACK_DATA.LIGHT_3);
          const s = strikePulse(p, 0.24, 0.58);
          const ext = Math.max(0, s);
          forceUpright(0.10);
          r.hips.position.z = ext * 0.28;
          lerpRot(r.hips, -0.16 * ext, -0.20 * ext, 0, 0.52);
          lerpRot(r.spine, -0.20 * ext, -0.24 * ext, 0, 0.52);
          const pullY = -1.78 + ext * 0.68;
          lerpRot(r.lArm, pullY, -0.24, -0.28, 0.54);
          lerpRot(r.rArm, pullY, 0.24, 0.28, 0.54);
          lerpRot(r.lForearm, -1.05, 0, 0, 0.52);
          lerpRot(r.rForearm, -1.05, 0, 0, 0.52);
          lerpRot(r.rLeg, -0.55 - ext * 1.44, 0.12, 0, 0.58);
          lerpRot(r.rShin, 1.95 + ext * 0.32, 0, 0, 0.58);
          lerpRot(r.lLeg, 0.32, 0, 0, 0.5); lerpRot(r.lShin, 0.12, 0, 0, 0.5);
          break;
      }

      // 4. Crisp High Roundhouse Kick (clean hip pivot, zero pretzel twisting!)
      case CharacterState.ATTACK_LIGHT_4: {
          const p = atkProg(ATTACK_DATA.LIGHT_4);
          const isChamber = p < 0.24;
          const isSnap = p >= 0.24 && p < 0.66;
          const snapU = isSnap ? (p - 0.24) / 0.42 : p < 0.24 ? 0 : 1 - (p - 0.66) / 0.34 * 0.5;
          forceUpright(0.08);
          r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, isChamber ? 0.35 : 0.64 * snapU, 0.50);
          lerpRot(r.spine, -0.10, -0.34 * snapU, -0.18 * snapU, 0.50);
          lerpRot(r.head, 0.04, -0.24 * snapU, 0, 0.50);
          lerpRot(r.lArm, -1.05, 0, -0.46, 0.48);
          lerpRot(r.rArm, -0.68, 0, 0.54, 0.48);
          lerpRot(r.lForearm, -1.25, 0, 0, 0.48);
          lerpRot(r.rForearm, -1.15, 0, 0, 0.48);
          lerpRot(r.rLeg, isChamber ? -1.35 : -1.86 * snapU, 0.12, -0.26 * snapU, 0.58);
          lerpRot(r.rShin, isChamber ? 1.65 : 0.08, 0, 0, 0.60);
          lerpRot(r.lLeg, 0.18, 0, 0, 0.5); lerpRot(r.lShin, 0.12, 0, 0, 0.5);
          break;
      }

      // 5. Crisp 3-Hit Wing Chun Chain-Punch Rush (Left -> Right -> Left timed cleanly to the 3 hits!)
      case CharacterState.ATTACK_LIGHT_5: {
          const p = atkProg(ATTACK_DATA.LIGHT_5);
          const beat = Math.floor(Math.min(2, p * 3));
          const bp = (p * 3) % 1;
          const thrust = Math.sin(Math.min(1, bp / 0.85) * Math.PI);
          const leftLead = beat % 2 === 0;
          forceUpright(0.16);
          r.hips.position.z = 0.14 + thrust * 0.16;
          lerpRot(r.hips, 0.12, leftLead ? 0.24 * thrust : -0.24 * thrust, 0, 0.44);
          lerpRot(r.spine, 0.14, leftLead ? 0.36 * thrust : -0.36 * thrust, 0, 0.44);
          if (leftLead) {
            lerpRot(r.lArm, -1.56, 0, 0.22, 0.48);
            lerpRot(r.lForearm, THREE.MathUtils.lerp(-1.35, -0.05, thrust), 0, 0, 0.50);
            lerpRot(r.rArm, -1.25, 0, -0.32, 0.42);
            lerpRot(r.rForearm, -1.50, 0, 0, 0.42);
          } else {
            lerpRot(r.rArm, -1.56, 0, -0.22, 0.48);
            lerpRot(r.rForearm, THREE.MathUtils.lerp(-1.35, -0.05, thrust), 0, 0, 0.50);
            lerpRot(r.lArm, -1.25, 0, 0.32, 0.42);
            lerpRot(r.lForearm, -1.50, 0, 0, 0.42);
          }
          lerpRot(r.lLeg, leftLead ? -0.28 : 0.32, 0, 0);
          lerpRot(r.rLeg, leftLead ? 0.32 : -0.28, 0, 0);
          break;
      }

      // 6. Rising Dragon Crescent Kick (NO absurd 360° flip — powerful soaring upward snap!)
      case CharacterState.ATTACK_LIGHT_6: {
          const p = atkProg(ATTACK_DATA.LIGHT_6);
          const hop = Math.sin(p * Math.PI);
          forceUpright(0.06);
          r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, -0.24 * hop, 0.42);
          r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0.36 * hop, 0.42);
          r.hips.position.y = 0.94 + hop * 0.46;
          lerpRot(r.spine, -0.18 * hop, -0.22 * hop, 0, 0.48);
          lerpRot(r.head, 0.16 * hop, 0, 0, 0.48);
          lerpRot(r.rLeg, -1.96 * hop - 0.18, 0.08, -0.12, 0.56);
          lerpRot(r.rShin, 0.08 + (1 - hop) * 0.45, 0, 0, 0.56);
          lerpRot(r.lLeg, -0.45 * hop, 0, 0.12, 0.48);
          lerpRot(r.lShin, 0.95 * hop, 0, 0, 0.48);
          lerpRot(r.lArm, -0.78, 0, -0.58, 0.46);
          lerpRot(r.rArm, -0.78, 0, 0.58, 0.46);
          lerpRot(r.lForearm, -0.85, 0, 0, 0.46);
          lerpRot(r.rForearm, -0.85, 0, 0, 0.46);
          break;
      }

      // 7. Overhead Double Axe Handle Spike (capped natural forward lean -> crushing vertical slam!)
      case CharacterState.ATTACK_LIGHT_7: {
          const p = atkProg(ATTACK_DATA.LIGHT_7);
          const slam = p < 0.36 ? 0 : Math.min(1, (p - 0.36) / 0.28);
          const slamEase = 1 - Math.pow(1 - slam, 3);
          forceUpright(0.10 + slamEase * 0.16);
          lerpRot(r.hips, 0.04 + slamEase * 0.16, 0, 0, 0.42);
          lerpRot(r.spine, -0.22 + slamEase * 0.58, 0, 0, 0.44);
          const armX = THREE.MathUtils.lerp(-2.72, -0.82, slamEase);
          lerpRot(r.lArm, armX, 0, 0.28, 0.44);
          lerpRot(r.rArm, armX, 0, -0.28, 0.44);
          lerpRot(r.lForearm, -0.26, 0, 0, 0.42);
          lerpRot(r.rForearm, -0.26, 0, 0, 0.42);
          lerpRot(r.lLeg, -0.38, 0, 0); lerpRot(r.rLeg, 0.38, 0, 0);
          break;
      }

      // 8. SUPER FINISHER: Flying Super Side Kick (chamber knee tight -> clean horizontal blast!)
      case CharacterState.ATTACK_FINISHER: {
          const p = atkProg(ATTACK_DATA.FINISHER);
          const chamber = p < 0.28;
          const kick = p >= 0.28 && p < 0.72 ? 1 - Math.pow(1 - (p - 0.28) / 0.44, 3) : p < 0.28 ? 0 : 1 - (p - 0.72) / 0.28 * 0.35;
          forceUpright(0.08);
          r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0.76 * kick, 0.42);
          r.hips.position.z = kick * 0.30;
          lerpRot(r.spine, -0.14 * kick, -0.44 * kick, -0.22 * kick, 0.42);
          lerpRot(r.head, 0.06, -0.28 * kick, 0, 0.42);
          lerpRot(r.rLeg, chamber ? -1.48 : -2.05 * kick, 0.12, -0.16, 0.48);
          lerpRot(r.rShin, chamber ? 1.75 : 0.06, 0, 0, 0.48);
          lerpRot(r.lLeg, 0.36, 0, 0); lerpRot(r.lShin, 0.62 * kick, 0, 0);
          lerpRot(r.lArm, -0.78, 0, -0.76, 0.40);
          lerpRot(r.rArm, -0.78, 0, 0.72, 0.40);
          resetForearms();
          break;
      }

      // Heavy Smash: Coiled Haymaker Gut Punch (deep windup twist -> explosive drive-through!)
      case CharacterState.ATTACK_HEAVY: {
          const p = atkProg(ATTACK_DATA.HEAVY);
          const s = strikePulse(p, 0.36, 0.66);
          const ext = Math.max(0, s);
          forceUpright(0.18 + ext * 0.16);
          r.hips.position.z = s * 0.34;
          lerpRot(r.hips, 0.18, -0.68 * s, 0, 0.40);
          lerpRot(r.spine, 0.22 + ext * 0.18, -0.92 * s, 0, 0.42);
          // Deep right-arm coil -> sledgehammer punch through target
          lerpRot(r.rArm, THREE.MathUtils.lerp(-0.45, -1.62, ext), THREE.MathUtils.lerp(-0.65, 0.25, ext), THREE.MathUtils.lerp(-0.55, 0.32, ext), 0.44);
          lerpRot(r.rForearm, THREE.MathUtils.lerp(-1.25, -0.06, ext), 0, 0, 0.46);
          lerpRot(r.lArm, -0.45 + ext * 0.85, -0.2, -0.75, 0.38);
          lerpRot(r.lForearm, -1.15, 0, 0, 0.38);
          lerpRot(r.lLeg, -0.52, 0, 0); lerpRot(r.rLeg, 0.48, 0, 0);
          break;
      }

      case CharacterState.KI_BLAST:
          forceUpright(0.14); resetForearms();
          lerpRot(r.spine, 0.12, -0.52, 0, 0.4);
          lerpRot(r.rArm, -1.62, 0.08, 0.1, 0.44);
          lerpRot(r.lArm, -0.65, 0.4, 0.55, 0.38);
          break;
      case CharacterState.KI_CHARGE:
          // Iconic DBZ: Kakarot hovering charge pose (matches reference image!):
          // knees flared wide & tucked deep, baggy pants billowing out, fists braced wide at waist!
          forceUpright(0.08);
          r.hips.position.y = 0.80 + Math.sin(Date.now() * 0.032) * 0.025;
          lerpRot(r.hips, 0.12, 0, 0, 0.34);
          lerpRot(r.spine, 0.28, 0, 0, 0.34);
          lerpRot(r.head, -0.22, 0, 0, 0.34);
          lerpRot(r.lArm, 0.38, -0.28, -0.92, 0.34);
          lerpRot(r.rArm, 0.38, 0.28, 0.92, 0.34);
          lerpRot(r.lForearm, -1.42, 0, 0, 0.34);
          lerpRot(r.rForearm, -1.42, 0, 0, 0.34);
          lerpRot(r.lLeg, -0.82, -0.22, -0.48, 0.34); lerpRot(r.lShin, 1.24, 0, 0, 0.34);
          lerpRot(r.rLeg, -0.82, 0.22, 0.48, 0.34); lerpRot(r.rShin, 1.24, 0, 0, 0.34);
          break;
      case CharacterState.BEAM_PREP: {
          if (runUniqueSpecialPose('PREP')) break;
          const spStyle = this.activeSpecialStyle || 'KAMEHAMEHA';
          if (spStyle === 'SPECIAL_BEAM_CANNON') {
              // Piccolo / Gohan Beast Makankosappo: two fingers raised directly to forehead temple!
              forceUpright(0.06);
              lerpRot(r.hips, 0.06, -0.32, 0, 0.30);
              lerpRot(r.spine, 0.08, -0.22, 0, 0.30);
              lerpRot(r.rArm, -2.18, 0.18, 0.16, 0.36);
              lerpRot(r.rForearm, -1.78, -0.32, 0, 0.36);
              lerpRot(r.lArm, -0.58, -0.24, -0.68, 0.30);
              lerpRot(r.lForearm, -1.15, 0, 0, 0.30);
              lerpRot(r.lLeg, -0.36, 0, 0.16); lerpRot(r.lShin, 0.40, 0, 0);
              lerpRot(r.rLeg, 0.32, 0, -0.16); lerpRot(r.rShin, 0.22, 0, 0);
          } else if (spStyle === 'FINAL_FLASH') {
              // Vegeta Final Flash: iconic giant wide T-pose gathering lightning on BOTH outstretched palms!
              forceUpright(0.04);
              lerpRot(r.hips, 0.04, 0, 0, 0.28);
              lerpRot(r.spine, -0.10, 0, 0, 0.28);
              lerpRot(r.lArm, -0.35, 0, -1.68, 0.30);
              lerpRot(r.rArm, -0.35, 0, 1.68, 0.30);
              lerpRot(r.lForearm, -0.18, 0, 0, 0.30);
              lerpRot(r.rForearm, -0.18, 0, 0, 0.30);
              lerpRot(r.lLeg, -0.32, 0, -0.24); lerpRot(r.lShin, 0.36, 0, 0);
              lerpRot(r.rLeg, 0.32, 0, 0.24); lerpRot(r.rShin, 0.28, 0, 0);
          } else if (spStyle === 'GALICK_GUN') {
              // Vegeta / Cabba Galick Gun: diagonal angled over-the-shoulder curled wrists!
              forceUpright(-0.08);
              lerpRot(r.hips, 0.08, -0.82, 0.12, 0.32);
              lerpRot(r.spine, -0.22, -0.68, 0.18, 0.32);
              lerpRot(r.lArm, -1.92, 0.55, 0.58, 0.32);
              lerpRot(r.rArm, -1.65, -0.45, 0.42, 0.32);
              lerpRot(r.lForearm, -1.15, 0, 0, 0.32);
              lerpRot(r.rForearm, -0.95, 0, 0, 0.32);
              lerpRot(r.lLeg, -0.42, 0, 0.18); lerpRot(r.rLeg, 0.40, 0, -0.18);
          } else if (spStyle === 'MASENKO') {
              // Gohan Masenko: crossed flat palms directly above forehead!
              forceUpright(0.08);
              lerpRot(r.hips, 0.06, 0, 0, 0.32);
              lerpRot(r.spine, -0.14, 0, 0, 0.32);
              lerpRot(r.lArm, -2.55, 0.38, 0.28, 0.36);
              lerpRot(r.rArm, -2.55, -0.38, -0.28, 0.36);
              lerpRot(r.lForearm, -0.92, 0, 0, 0.36);
              lerpRot(r.rForearm, -0.92, 0, 0, 0.36);
              lerpRot(r.lLeg, -0.32, 0, 0.14); lerpRot(r.rLeg, 0.32, 0, -0.14);
          } else if (spStyle === 'BURNING_ATTACK') {
              // Trunks Burning Attack: rapid anime hand-sign cross weave flicker!
              const flick = Math.sin(this.frameTimer * 1.45);
              forceUpright(0.10);
              lerpRot(r.spine, 0.12, flick * 0.22, 0, 0.45);
              lerpRot(r.lArm, -1.45 + flick * 0.38, 0.42, 0.48, 0.50);
              lerpRot(r.rArm, -1.45 - flick * 0.38, -0.42, -0.48, 0.50);
              lerpRot(r.lForearm, -1.25, 0, 0, 0.50);
              lerpRot(r.rForearm, -1.25, 0, 0, 0.50);
              resetLower();
          } else if (spStyle === 'DEATH_BEAM') {
              // Frieza Death Beam: cool upright single raised pointing hand!
              forceUpright(0.02);
              lerpRot(r.spine, -0.06, -0.36, 0, 0.35);
              lerpRot(r.rArm, -1.62, 0.08, 0.12, 0.42);
              lerpRot(r.rForearm, -0.08, 0, 0, 0.42);
              lerpRot(r.lArm, 0.28, -0.32, -0.42, 0.30);
              lerpRot(r.lForearm, -1.15, 0, 0, 0.30);
              resetLower();
          } else if (spStyle === 'MOUTH_WAVE') {
              // Broly / Wrathful: primal roar pulling shoulders wide & head back!
              forceUpright(-0.14);
              lerpRot(r.spine, -0.38, 0, 0, 0.32);
              lerpRot(r.head, -0.68, 0, 0, 0.36);
              lerpRot(r.lArm, 0.35, 0, -1.28, 0.32);
              lerpRot(r.rArm, 0.35, 0, 1.28, 0.32);
              resetForearms();
              lerpRot(r.lLeg, -0.42, 0, -0.26); lerpRot(r.rLeg, -0.42, 0, 0.26);
          } else if (spStyle === 'HAKAI_DESTRUCTION') {
              // Beerus / Toppo / Ultra Ego Hakai: stern outstretched single palm!
              forceUpright(0.04);
              lerpRot(r.spine, 0.08, -0.28, 0, 0.32);
              lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.38);
              lerpRot(r.rForearm, -0.04, 0, 0, 0.38);
              lerpRot(r.lArm, 0.26, 0, -0.32, 0.30);
              resetLower();
          } else {
              // ICONIC KAMEHAMEHA PREP: Twist torso sideways, BOTH hands cupped TOGETHER at -X hip!
              const chargeJitter = Math.sin(this.frameTimer * 1.15) * 0.018;
              forceUpright(0.10);
              r.hips.position.y = 0.84 + chargeJitter;
              lerpRot(r.hips, 0.10, -0.52, 0, 0.38);
              lerpRot(r.spine, 0.14, -0.68, 0.06, 0.38);
              lerpRot(r.head, -0.06, 0.88, 0, 0.42); // Eyes locked dead-on forward at opponent!
              // Left arm (on -X hip side): pulled back & elbow bent upward beside hip
              lerpRot(r.lArm, 0.28 + chargeJitter, 0, -0.20, 0.40);
              lerpRot(r.lForearm, -1.32, 0, 0.18, 0.40);
              // Right arm (on +X side): swung ACROSS belly so both palms cradle the sphere together!
              lerpRot(r.rArm, -0.52 - chargeJitter, 0, -0.82, 0.40);
              lerpRot(r.rForearm, -0.88, -0.18, -0.28, 0.40);
              // Low grounded martial-arts charging stance
              lerpRot(r.lLeg, -0.46, 0, -0.16, 0.34); lerpRot(r.lShin, 0.62, 0, 0, 0.34);
              lerpRot(r.rLeg, 0.34, 0, 0.18, 0.34); lerpRot(r.rShin, 0.32, 0, 0, 0.34);
          }
          break;
      }
      case CharacterState.BEAM_FIRE:
      case CharacterState.BEAM_CLASH: {
          if (runUniqueSpecialPose('EXEC')) break;
          const spStyle = this.activeSpecialStyle || 'KAMEHAMEHA';
          if (spStyle === 'SPECIAL_BEAM_CANNON') {
              // One-handed sharp forehead thrust with left arm pulled tight behind hip!
              forceUpright(0.18);
              r.hips.position.z = 0.24;
              lerpRot(r.hips, 0.12, -0.28, 0, 0.42);
              lerpRot(r.spine, 0.16, -0.35, 0, 0.42);
              lerpRot(r.rArm, -1.62, 0.04, 0.04, 0.52);
              lerpRot(r.lArm, 0.65, 0, -0.65, 0.42);
              resetForearms();
          } else if (spStyle === 'DEATH_BEAM') {
              // Arrogant straight pointed index finger laser pose
              forceUpright(0.06);
              lerpRot(r.spine, 0.04, -0.36, 0, 0.42);
              lerpRot(r.rArm, -1.62, 0.05, 0.06, 0.52);
              lerpRot(r.lArm, 0.35, -0.28, -0.38, 0.38);
              resetForearms();
          } else if (spStyle === 'MOUTH_WAVE') {
              // Head & chest thrust violently forward roaring beam!
              forceUpright(0.32);
              r.hips.position.z = 0.25;
              lerpRot(r.spine, 0.46, 0, 0, 0.42);
              lerpRot(r.head, -0.18, 0, 0, 0.42);
              lerpRot(r.lArm, 0.52, 0, -1.18, 0.42);
              lerpRot(r.rArm, 0.52, 0, 1.18, 0.42);
              resetForearms();
          } else if (spStyle === 'FINAL_FLASH') {
              // Massive straight double-palm slam with braced wide stance (XYZ Euler verified!)
              forceUpright(0.18);
              r.hips.position.z = 0.24;
              lerpRot(r.spine, 0.20, 0, 0, 0.45);
              lerpRot(r.head, -0.18, 0, 0, 0.45);
              lerpRot(r.lArm, -1.56, 0, 0.24, 0.50);
              lerpRot(r.rArm, -1.56, 0, -0.24, 0.50);
              lerpRot(r.lForearm, -0.06, 0, 0, 0.50);
              lerpRot(r.rForearm, -0.06, 0, 0, 0.50);
          } else {
              // ICONIC KAMEHAMEHA FIRE/CLASH: Both hands thrust TOGETHER dead center straight at beam origin!
              const recoil = Math.sin(this.frameTimer * 1.4) * 0.015;
              forceUpright(0.16);
              r.hips.position.z = 0.20 + recoil;
              lerpRot(r.hips, 0.14, 0, 0, 0.44);
              lerpRot(r.spine, 0.18, 0, 0, 0.44);
              lerpRot(r.head, -0.22, 0, 0, 0.44);
              // Verified XYZ Euler: Rz(±0.42) brings arms inward to X=0, Rx(-1.56) points straight +Z!
              lerpRot(r.lArm, -1.56 + recoil, 0, 0.42, 0.50);
              lerpRot(r.rArm, -1.56 + recoil, 0, -0.42, 0.50);
              lerpRot(r.lForearm, -0.08, 0, 0, 0.50);
              lerpRot(r.rForearm, -0.08, 0, 0, 0.50);
          }
          lerpRot(r.lLeg, -0.52, 0, -0.14); lerpRot(r.lShin, 0.34, 0, 0);
          lerpRot(r.rLeg, 0.52, 0, 0.14); lerpRot(r.rShin, 0.24, 0, 0);
          break;
      }
      // Bespoke Rush Specials: Meteor Blow / UI Soaring Fist / Time Skip / Spirit Sword / Divine Lasso!
      case CharacterState.SPECIAL_RUSH: {
          if (runUniqueSpecialPose('EXEC')) break;
          const spStyle = this.activeSpecialStyle || 'METEOR_BLOW';
          if (spStyle === 'SOARING_FIST') {
              // UI Goku calm upright shockwave-fist bursts!
              const beat = Math.floor(this.frameTimer / 7.5) % 2;
              const phase = (this.frameTimer % 7.5) / 7.5;
              const ext = Math.sin(phase * Math.PI);
              forceUpright(0.08);
              lerpRot(r.spine, 0.08, beat === 0 ? 0.28 * ext : -0.28 * ext, 0, 0.45);
              lerpRot(r.lArm, beat === 0 ? -1.58 : 0.22, 0, beat === 0 ? -0.06 : -0.25, 0.52);
              lerpRot(r.rArm, beat === 1 ? -1.58 : 0.22, 0, beat === 1 ? 0.06 : 0.25, 0.52);
              lerpRot(r.lForearm, beat === 0 ? -0.04 : -0.35, 0, 0, 0.52);
              lerpRot(r.rForearm, beat === 1 ? -0.04 : -0.35, 0, 0, 0.52);
              resetLower();
          } else if (spStyle === 'TIME_SKIP') {
              // Hit cool phantom-step assassin jab & turn-away snap!
              const beat = Math.floor(this.frameTimer / 6.0) % 3;
              const ext = Math.sin(((this.frameTimer % 6.0) / 6.0) * Math.PI);
              forceUpright(0.14);
              if (beat < 2) {
                  lerpRot(r.spine, 0.14, (beat === 0 ? 0.55 : -0.55) * ext, 0, 0.55);
                  lerpRot(r.rArm, beat === 0 ? -1.62 : 0.22, 0.12, 0.18, 0.58);
                  lerpRot(r.lArm, beat === 1 ? -1.62 : 0.22, -0.12, -0.18, 0.58);
                  resetForearms();
              } else {
                  lerpRot(r.spine, -0.08, -0.95, 0, 0.42);
                  lerpRot(r.lArm, 0.25, 0, -0.32, 0.4);
                  lerpRot(r.rArm, 0.25, 0, 0.32, 0.4);
              }
              resetLower();
          } else if (spStyle === 'DIVINE_LASSO') {
              // Goku Black sweeping summon arc -> crisp finger snap!
              const p = Math.min(1, this.frameTimer / 45);
              forceUpright(0.06);
              if (p < 0.65) {
                  lerpRot(r.spine, -0.06, Math.sin(p * Math.PI * 3) * 0.45, 0, 0.42);
                  lerpRot(r.rArm, -1.55, -0.8 + p * 1.8, 0.65, 0.45);
                  lerpRot(r.lArm, -0.55, 0.3, -0.45, 0.35);
                  resetForearms();
              } else {
                  lerpRot(r.spine, 0.08, -0.35, 0, 0.45);
                  lerpRot(r.rArm, -1.62, 0.15, 0.18, 0.50);
                  lerpRot(r.rForearm, -0.65, 0, 0, 0.50);
              }
              resetLower();
          } else {
              // Meteor Blow brutal 4-beat choreography: gut punch -> uppercut -> spin kick -> overhead double-axe slam!
              const beat = Math.floor(this.frameTimer / 7.0) % 4;
              const phase = (this.frameTimer % 7.0) / 7.0;
              const ext = Math.sin(phase * Math.PI);
              forceUpright(0.20);
              r.hips.position.z = 0.20 + ext * 0.20;
              if (beat === 0) {
                  lerpRot(r.spine, 0.24, 0.68 * ext, 0, 0.52);
                  lerpRot(r.lArm, -1.55, -0.1, -0.15, 0.56);
                  lerpRot(r.lForearm, -0.06, 0, 0, 0.56);
                  lerpRot(r.rArm, -1.0, 0.2, 0.35, 0.45);
              } else if (beat === 1) {
                  // Rising uppercut!
                  lerpRot(r.spine, -0.25 * ext, -0.65 * ext, 0, 0.52);
                  lerpRot(r.rArm, -2.35 * ext, 0.15, 0.12, 0.56);
                  lerpRot(r.rForearm, -0.65, 0, 0, 0.52);
              } else if (beat === 2) {
                  // Spinning jumping kick!
                  lerpRot(r.hips, -0.12, 1.15 * ext, 0, 0.46);
                  lerpRot(r.spine, -0.22, -0.65 * ext, -0.35 * ext, 0.46);
                  lerpRot(r.rLeg, -1.98 * ext, 0.22, -0.35 * ext, 0.54);
                  lerpRot(r.rShin, 0.12, 0, 0, 0.54);
              } else {
                  // Crushing overhead double-axe spike!
                  const slam = Math.min(1, phase * 1.4);
                  lerpRot(r.spine, -0.35 + slam * 1.15, 0, 0, 0.50);
                  const armX = THREE.MathUtils.lerp(-2.75, -0.52, slam);
                  lerpRot(r.lArm, armX, 0.18, 0.24, 0.50);
                  lerpRot(r.rArm, armX, -0.18, -0.24, 0.50);
                  resetForearms();
              }
              resetLower();
          }
          break;
      }
      // Bespoke Sphere / Orb Prep Poses (Spirit Bomb vs Death Ball vs Big Bang vs Stardust vs Final Explosion vs Hellzone!)
      case CharacterState.SPECIAL_SPHERE_PREP: {
          if (runUniqueSpecialPose('PREP')) break;
          const spStyle = this.activeSpecialStyle || 'SPIRIT_BOMB';
          if (spStyle === 'DEATH_BALL') {
              // Frieza / Kid Buu arrogant single-arm raised fingertip supernova!
              forceUpright(-0.08);
              lerpRot(r.spine, -0.18, -0.28, 0, 0.26);
              lerpRot(r.head, -0.36, 0, 0, 0.28);
              lerpRot(r.rArm, -2.98, 0, 0.16, 0.30);
              lerpRot(r.rForearm, -0.08, 0, 0, 0.30);
              lerpRot(r.lArm, 0.28, -0.32, -0.45, 0.26);
              lerpRot(r.lForearm, -0.95, 0, 0, 0.26);
              resetLower();
          } else if (spStyle === 'BIG_BANG') {
              // Vegeta cool one-handed outstretched palm toss!
              forceUpright(0.06);
              lerpRot(r.spine, 0.08, -0.42, 0, 0.30);
              lerpRot(r.rArm, -1.58, 0.08, 0.10, 0.36);
              lerpRot(r.rForearm, -0.05, 0, 0, 0.36);
              lerpRot(r.lArm, 0.38, 0, -0.45, 0.28);
              resetLower();
          } else if (spStyle === 'STARDUST_BREAKER') {
              // Gogeta graceful raised open palm balancing rainbow crystal!
              forceUpright(-0.04);
              lerpRot(r.spine, -0.10, -0.22, 0, 0.26);
              lerpRot(r.rArm, -2.35, 0.15, 0.42, 0.30);
              lerpRot(r.rForearm, -0.55, 0, 0, 0.30);
              lerpRot(r.lArm, 0.22, 0, -0.38, 0.26);
              resetLower();
          } else if (spStyle === 'FINAL_EXPLOSION') {
              // Vegeta / Fat Buu arms crossed tight to chest bowing head before self-detonation!
              forceUpright(0.16);
              lerpRot(r.spine, 0.38, 0, 0, 0.32);
              lerpRot(r.head, 0.48, 0, 0, 0.32);
              lerpRot(r.lArm, -1.25, 0.55, 0.55, 0.34);
              lerpRot(r.rArm, -1.25, -0.55, -0.55, 0.34);
              lerpRot(r.lForearm, -1.65, 0, 0, 0.34);
              lerpRot(r.rForearm, -1.65, 0, 0, 0.34);
              r.hips.position.x = (Math.random() - 0.5) * 0.12;
              resetLower();
          } else if (spStyle === 'HELLZONE_GRENADE') {
              // Piccolo arms casting wide outward directing hovering ring of ki orbs!
              forceUpright(0.06);
              lerpRot(r.spine, -0.06, Math.sin(this.frameTimer * 0.25) * 0.25, 0, 0.30);
              lerpRot(r.lArm, -0.95, -0.35, -1.18, 0.30);
              lerpRot(r.rArm, -0.95, 0.35, 1.18, 0.30);
              resetForearms();
              resetLower();
          } else if (spStyle === 'SUPERNOVA_LANCE') {
              // Bardock Riot Javelin / Broly: coiled javelin arm pulled back behind shoulder!
              forceUpright(-0.06);
              lerpRot(r.spine, -0.18, -0.78, 0, 0.30);
              lerpRot(r.rArm, -2.18, -0.38, 0.85, 0.34);
              lerpRot(r.rForearm, -0.82, 0, 0, 0.34);
              lerpRot(r.lArm, -1.18, 0.25, -0.45, 0.28);
              resetLower();
          } else {
              // Iconic Goku Spirit Bomb overhead skyward gather!
              forceUpright(-0.10);
              r.hips.position.y = 0.96 + Math.sin(Date.now() * 0.012) * 0.03;
              lerpRot(r.spine, -0.22, 0, 0, 0.24);
              lerpRot(r.head, -0.48, 0, 0, 0.28);
              lerpRot(r.lArm, -2.92, 0.12, -0.42, 0.24);
              lerpRot(r.rArm, -2.92, -0.12, 0.42, 0.24);
              lerpRot(r.lForearm, -0.22, 0, 0, 0.24);
              lerpRot(r.rForearm, -0.22, 0, 0, 0.24);
              lerpRot(r.lLeg, 0.18, 0, -0.18); lerpRot(r.lShin, 0.24, 0, 0);
              lerpRot(r.rLeg, -0.18, 0, 0.18); lerpRot(r.rShin, 0.24, 0, 0);
          }
          break;
      }
      case CharacterState.SPECIAL_SPHERE_FIRE: {
          if (runUniqueSpecialPose('EXEC')) break;
          const spStyle = this.activeSpecialStyle || 'SPIRIT_BOMB';
          if (spStyle === 'FINAL_EXPLOSION') {
              // Wide erupting chest release!
              forceUpright(-0.14);
              lerpRot(r.spine, -0.32, 0, 0, 0.45);
              lerpRot(r.head, -0.58, 0, 0, 0.45);
              lerpRot(r.lArm, 0.45, 0, -1.65, 0.45);
              lerpRot(r.rArm, 0.45, 0, 1.65, 0.45);
              resetForearms();
          } else if (spStyle === 'DEATH_BALL' || spStyle === 'BIG_BANG' || spStyle === 'SUPERNOVA_LANCE') {
              forceUpright(0.22);
              r.hips.position.z = 0.24;
              lerpRot(r.spine, 0.34, 0.48, 0, 0.44);
              lerpRot(r.rArm, -1.52, -0.14, -0.10, 0.50);
              lerpRot(r.lArm, 0.55, 0, -0.45, 0.40);
              resetForearms();
          } else {
              forceUpright(0.22);
              r.hips.position.z = 0.24;
              lerpRot(r.spine, 0.28, 0, 0, 0.42);
              lerpRot(r.head, -0.20, 0, 0, 0.42);
              lerpRot(r.lArm, -1.52, 0, 0.28, 0.45);
              lerpRot(r.rArm, -1.52, 0, -0.28, 0.45);
              lerpRot(r.lForearm, -0.06, 0, 0, 0.45);
              lerpRot(r.rForearm, -0.06, 0, 0, 0.45);
          }
          lerpRot(r.lLeg, -0.45, 0, 0); lerpRot(r.rLeg, 0.48, 0, 0);
          break;
      }
      // Dragon Fist OR Spirit Sword / Rosé Scythe 3-Slash Execution!
      case CharacterState.DRAGON_FIST: {
          if (runUniqueSpecialPose('EXEC')) break;
          const spStyle = this.activeSpecialStyle || 'DRAGON_FIST';
          if (spStyle === 'SPIRIT_SWORD') {
              // Sweeping 3-hit energy blade / scythe combo!
              const p = Math.min(1, this.frameTimer / 44);
              forceUpright(0.16);
              if (p < 0.34) {
                  // Slash 1: Wide horizontal cleave!
                  const u = p / 0.34;
                  lerpRot(r.hips, 0.12, THREE.MathUtils.lerp(-1.1, 1.1, u), 0, 0.55);
                  lerpRot(r.spine, 0.18, THREE.MathUtils.lerp(-0.9, 0.9, u), 0, 0.55);
                  lerpRot(r.rArm, -1.45, THREE.MathUtils.lerp(-1.2, 1.2, u), 0.35, 0.58);
                  resetForearms();
              } else if (p < 0.68) {
                  // Slash 2: Rising diagonal slash!
                  const u = (p - 0.34) / 0.34;
                  lerpRot(r.hips, -0.06, THREE.MathUtils.lerp(0.8, -0.8, u), 0, 0.55);
                  lerpRot(r.spine, -0.18, THREE.MathUtils.lerp(0.7, -0.7, u), 0, 0.55);
                  lerpRot(r.rArm, THREE.MathUtils.lerp(-0.4, -2.7, u), 0.25, THREE.MathUtils.lerp(1.1, -0.5, u), 0.58);
                  resetForearms();
              } else {
                  // Slash 3: Crushing overhead execution!
                  const u = (p - 0.68) / 0.32;
                  lerpRot(r.hips, 0.22 * u, 0, 0, 0.55);
                  lerpRot(r.spine, -0.35 + u * 1.15, 0, 0, 0.55);
                  lerpRot(r.rArm, THREE.MathUtils.lerp(-2.85, -0.85, u), 0, 0.12, 0.60);
                  resetForearms();
              }
              resetLower();
          } else {
              // ICONIC DRAGON FIST: Rock-solid heroic aerodynamic forward punch straight into the dragon!
              // (Eliminates absurd helicopter hips.rotation.z spin completely!)
              resetForearms();
              r.hips.rotation.x = THREE.MathUtils.lerp(r.hips.rotation.x, Math.PI / 2 - 0.16, 0.48);
              r.hips.rotation.y = THREE.MathUtils.lerp(r.hips.rotation.y, 0, 0.48);
              r.hips.rotation.z = THREE.MathUtils.lerp(r.hips.rotation.z, 0, 0.48);
              lerpRot(r.spine, 0.08, -0.22, 0, 0.44);
              lerpRot(r.head, -Math.PI / 2 + 0.26, 0.18, 0, 0.44);
              // Right arm thrust straight forward punching directly through the golden dragon's jaws!
              lerpRot(r.rArm, -Math.PI / 2 - 0.10, 0, -0.08, 0.56);
              lerpRot(r.rForearm, -0.04, 0, 0, 0.56);
              // Left arm swept aerodynamically back behind hip for ferocious silhouette!
              lerpRot(r.lArm, 1.32, 0, -0.34, 0.46);
              lerpRot(r.lForearm, -0.32, 0, 0, 0.46);
              lerpRot(r.lLeg, 0.12, 0, -0.06, 0.42);
              lerpRot(r.rLeg, -0.22, 0, 0.06, 0.42);
          }
          break;
      }
      case CharacterState.HIT_STUN: {
          // Crisp upright DBZ recoil stagger with natural decay & protective bent elbows (never bent flat backwards!)
          const recoil = Math.max(0.25, 1.0 - this.frameTimer / Math.max(12, this.hitStunDuration));
          const side = this.currentAttackId % 2 === 0 ? 1 : -1;
          const jitter = Math.sin(this.frameTimer * 1.1) * 0.04 * recoil;
          r.hips.position.y = THREE.MathUtils.lerp(r.hips.position.y, 0.86, 0.3);
          r.hips.position.x = jitter;
          r.hips.position.z = THREE.MathUtils.lerp(r.hips.position.z, -0.10 * recoil, 0.35);
          lerpRot(r.hips, -0.08 * recoil, side * 0.14 * recoil, 0, 0.42);
          lerpRot(r.spine, -0.26 * recoil, side * 0.22 * recoil, side * 0.08 * recoil, 0.42);
          lerpRot(r.chest, -0.12 * recoil, 0, 0, 0.42);
          lerpRot(r.head, -0.24 * recoil, -side * 0.16 * recoil, 0, 0.42);
          lerpRot(r.lArm, -0.62, 0.25, -0.42, 0.38);
          lerpRot(r.rArm, -0.58, -0.25, 0.42, 0.38);
          lerpRot(r.lForearm, -1.05, 0.22, 0, 0.40);
          lerpRot(r.rForearm, -0.95, -0.22, 0, 0.40);
          lerpRot(r.lLeg, -0.28, 0, 0.16, 0.35); lerpRot(r.lShin, 0.46, 0, 0, 0.35);
          lerpRot(r.rLeg, 0.22, 0, -0.16, 0.35); lerpRot(r.rShin, 0.30, 0, 0, 0.35);
          break;
      }
      case CharacterState.KNOCKBACK:
          // Clean dynamic airborne blowback arc (upright silhouette, tucked knees, bent guarding arms)
          r.hips.position.x = THREE.MathUtils.lerp(r.hips.position.x, 0, 0.3);
          r.hips.position.z = THREE.MathUtils.lerp(r.hips.position.z, 0, 0.3);
          lerpRot(r.hips, -0.28, 0, 0, 0.30);
          lerpRot(r.spine, -0.42, 0, 0, 0.30);
          lerpRot(r.chest, -0.18, 0, 0, 0.30);
          lerpRot(r.head, -0.22, 0, 0, 0.30);
          lerpRot(r.lArm, -1.18, 0.18, -0.52, 0.32);
          lerpRot(r.rArm, -1.12, -0.18, 0.52, 0.32);
          lerpRot(r.lForearm, -0.78, 0, 0, 0.32);
          lerpRot(r.rForearm, -0.72, 0, 0, 0.32);
          lerpRot(r.lLeg, -0.52, 0, 0.16, 0.30); lerpRot(r.lShin, 0.78, 0, 0, 0.30);
          lerpRot(r.rLeg, -0.24, 0, -0.16, 0.30); lerpRot(r.rShin, 0.48, 0, 0, 0.30);
          break;
      case CharacterState.VICTORY:
          // Proud grounded DBZ: Kakarot arms-crossed victory stance
          r.hips.position.y = THREE.MathUtils.lerp(r.hips.position.y, 0.90, 0.18);
          lerpRot(r.hips, 0.04, -0.22, 0, 0.18);
          lerpRot(r.spine, -0.05, 0.18, 0, 0.18);
          lerpRot(r.chest, -0.04, 0.08, 0, 0.18);
          lerpRot(r.head, -0.04, 0.08, 0, 0.18);
          lerpRot(r.lArm, -0.95, 0.42, -0.35, 0.22);
          lerpRot(r.rArm, -0.95, -0.42, 0.35, 0.22);
          lerpRot(r.lForearm, -1.48, 0.85, 0.28, 0.22);
          lerpRot(r.rForearm, -1.42, -0.85, -0.28, 0.22);
          lerpRot(r.lLeg, -0.10, 0, -0.18, 0.2); lerpRot(r.lShin, 0.12, 0, 0, 0.2);
          lerpRot(r.rLeg, -0.06, 0, 0.18, 0.2); lerpRot(r.rShin, 0.12, 0, 0, 0.2);
          break;
      case CharacterState.DEFEATED:
          // Natural slumped KO collapse: kneeling low, torso bowed, arms hanging limp downward
          r.hips.position.y = THREE.MathUtils.lerp(r.hips.position.y, 0.48, 0.12);
          lerpRot(r.hips, 0.22, 0.08, 0.12, 0.12);
          lerpRot(r.spine, 0.56, 0.06, 0.10, 0.12);
          lerpRot(r.chest, 0.32, 0, 0.06, 0.12);
          lerpRot(r.head, 0.62, 0.18, 0.15, 0.12);
          lerpRot(r.lArm, 0.32, 0, -0.24, 0.14);
          lerpRot(r.rArm, 0.28, 0, 0.28, 0.14);
          lerpRot(r.lForearm, -0.28, 0, 0, 0.14);
          lerpRot(r.rForearm, -0.34, 0, 0, 0.14);
          lerpRot(r.lLeg, -1.05, 0, -0.14, 0.14); lerpRot(r.lShin, 1.55, 0, 0, 0.14);
          lerpRot(r.rLeg, -0.82, 0, 0.18, 0.14); lerpRot(r.rShin, 1.38, 0, 0, 0.14);
          break;
    }
    if (this.state !== CharacterState.ATTACK_LIGHT_6) {
        while (r.hips.rotation.x < -Math.PI) r.hips.rotation.x += Math.PI * 2;
        while (r.hips.rotation.x > Math.PI) r.hips.rotation.x -= Math.PI * 2;
    }
    if (this.state !== CharacterState.DRAGON_FIST && this.state !== CharacterState.DEFEATED) {
        while (r.hips.rotation.z < -Math.PI) r.hips.rotation.z += Math.PI * 2;
        while (r.hips.rotation.z > Math.PI) r.hips.rotation.z -= Math.PI * 2;
        r.hips.rotation.z = THREE.MathUtils.lerp(r.hips.rotation.z, 0, 0.25);
    }
  }
}