import { UniqueAttackDef } from './AttackAnimTypes';
import { GOKU_ATTACKS } from './GokuAttacks';
import { VEGETA_ATTACKS } from './VegetaAttacks';
import { HYBRID_ATTACKS } from './HybridAttacks';
import { FUSION_GOD_ATTACKS } from './FusionGodAttacks';
import { VILLAIN_ATTACKS } from './VillainAttacks';
import { HERO_RIVAL_ATTACKS } from './HeroRivalAttacks';

/**
 * Unified registry of all 249 unique attack names across the entire roster
 * (plus style-specific override for Cabba's vs Golden Frieza's "Golden Rush"
 * so all 250 separately coded animations are preserved with zero collisions).
 */
const ALL_ATTACKS: Record<string, UniqueAttackDef> = {
  ...HERO_RIVAL_ATTACKS,
  ...HYBRID_ATTACKS,
  ...FUSION_GOD_ATTACKS,
  ...VEGETA_ATTACKS,
  ...VILLAIN_ATTACKS,
  ...GOKU_ATTACKS,
};

const STYLE_OVERRIDES: Record<string, UniqueAttackDef> = {
  'CABBA:Golden Rush': VEGETA_ATTACKS['Golden Rush'],
  'FRIEZA:Golden Rush': VILLAIN_ATTACKS['Golden Rush'],
};

export function getUniqueAttack(name: string, style?: string): UniqueAttackDef | null {
  if (style) {
    const override = STYLE_OVERRIDES[`${style}:${name}`];
    if (override) return override;
  }
  return ALL_ATTACKS[name] || null;
}

export const ALL_ATTACK_IDS: string[] = Object.keys(ALL_ATTACKS);
export const UNIQUE_ATTACK_COUNT: number =
  ALL_ATTACK_IDS.length +
  Object.keys(STYLE_OVERRIDES).filter((k) => {
    const baseName = k.split(':')[1];
    return STYLE_OVERRIDES[k] !== ALL_ATTACKS[baseName];
  }).length;
