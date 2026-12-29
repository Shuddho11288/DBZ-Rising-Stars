import { SpecialAnimStyle, SpecialAttack } from '../types';

/**
 * Resolves the exact signature anime pose, choreography, and 3D VFX style
 * for every fighter's special attack (22 distinct styles instead of 4 generic buckets).
 */
export function resolveSpecialAnimStyle(style: string, formName: string, special: SpecialAttack): SpecialAnimStyle {
    if (special.animStyle) return special.animStyle;
    const n = special.name.toLowerCase();
    const f = formName.toLowerCase();

    // --- Beams & Precision Piercers ---
    if (n.includes('special beam') || n.includes('makankosappo') || n.includes('beast special')) return 'SPECIAL_BEAM_CANNON';
    if (n.includes('final flash') || n.includes('gamma burst') || n.includes('atomic blast') || n.includes('apocalyptic burst')) return 'FINAL_FLASH';
    if (n.includes('galick')) return 'GALICK_GUN';
    if (n.includes('death beam') || n.includes('emperor beam') || n.includes('emperor barrage') || n.includes('snipe shot')) return 'DEATH_BEAM';
    if (n.includes('masenko') || n.includes('double sunday')) return 'MASENKO';
    if (n.includes('burning attack') || n.includes('burning storm') || n.includes('finish buster') || n.includes('buster cannon') || n.includes('heat dome')) return 'BURNING_ATTACK';
    if (n.includes('mouth energy') || n.includes('gigantic roar') || n.includes('vice shout')) return 'MOUTH_WAVE';
    if (n.includes('kamehameha')) return 'KAMEHAMEHA';

    // --- Spheres, Orbs, Explosions & Surrounding Barrages ---
    if (n.includes('hellzone') || n.includes('light grenade')) return 'HELLZONE_GRENADE';
    if (n.includes('final explosion') || n.includes('angry explosion') || n.includes('explosive wave') || n.includes('heat dome')) return 'FINAL_EXPLOSION';
    if (n.includes('stardust breaker') || n.includes('soul punisher') || n.includes('meteor explosion') || n.includes('stardust fall')) return 'STARDUST_BREAKER';
    if (n.includes('big bang') || n.includes('gekiretsu') || n.includes('justice flash')) return 'BIG_BANG';
    if (n.includes('hakai') || n.includes('destruction') || n.includes('destroyer') || n.includes('void emperor')) return 'HAKAI_DESTRUCTION';
    if (n.includes('death ball') || n.includes('supernova') || n.includes('planet burst') || n.includes('human extinction') || n.includes('dark energy') || n.includes('black supernova') || n.includes('crimson supernova')) return 'DEATH_BALL';
    if (n.includes('spirit bomb') || n.includes('gravity bomb') || n.includes('life absorb')) return 'SPIRIT_BOMB';
    if (n.includes('javelin') || n.includes('magnetron') || n.includes('omega blaster') || n.includes('planet crusher') || n.includes('blazing sun') || n.includes('crimson sphere')) return 'SUPERNOVA_LANCE';

    // --- Blades, Scythes, Lassos, Time-Skip & Rush Finishers ---
    if (n.includes('divine lasso')) return 'DIVINE_LASSO';
    if (n.includes('sword') || n.includes('scythe') || n.includes('excalibur') || n.includes('slash') || n.includes('god split')) return 'SPIRIT_SWORD';
    if (n.includes('time skip') || n.includes('circle flash') || n.includes('justice crusher') || n.includes('light speed') || style === 'HIT' || style === 'DYSPO') return 'TIME_SKIP';
    if (n.includes('soaring fist') || (f.includes('ui') || f.includes('mui')) && special.kind === 'RUSH') return 'SOARING_FIST';
    if (n.includes('dragon') && special.kind === 'DRAGON_FIST') return 'DRAGON_FIST';

    // --- Fallbacks mapped thoughtfully by character identity ---
    if (special.kind === 'RUSH') return 'METEOR_BLOW';
    if (special.kind === 'DRAGON_FIST') {
        if (['VEGITO', 'TRUNKS', 'GOKU_BLACK', 'ZAMASU', 'FUSED_ZAMASU'].includes(style)) return 'SPIRIT_SWORD';
        if (['BEERUS', 'TOPPO'].includes(style) || f.includes('ego')) return 'HAKAI_DESTRUCTION';
        if (['GOGETA'].includes(style)) return 'STARDUST_BREAKER';
        if (['BROLY', 'JIREN', 'BARDOCK'].includes(style)) return 'SUPERNOVA_LANCE';
        return 'DRAGON_FIST';
    }
    if (special.kind === 'SPHERE') {
        if (['FRIEZA', 'COOLER', 'BUU', 'FAT_BUU', 'CELL', 'GOKU_BLACK'].includes(style)) return 'DEATH_BALL';
        if (['VEGETA', 'CABBA'].includes(style)) return 'BIG_BANG';
        if (['GOGETA'].includes(style)) return 'STARDUST_BREAKER';
        if (['BROLY', 'JIREN', 'BARDOCK'].includes(style)) return 'SUPERNOVA_LANCE';
        if (['BEERUS', 'TOPPO'].includes(style)) return 'HAKAI_DESTRUCTION';
        return 'SPIRIT_BOMB';
    }
    if (n.includes('hakai') || n.includes('destruction') || n.includes('destroyer') || n.includes('void emperor') || n.includes('wrath of god') || n.includes('lightning of absolution')) return 'HAKAI_DESTRUCTION';
    if (n.includes('heavenly arrow') || n.includes('angelic') || n.includes('temporal') || n.includes('revelation')) return 'DIVINE_LASSO';
    if (n.includes('kamehameha') || n.includes('kamekameha')) return 'KAMEHAMEHA';
    if (style === 'PICCOLO') return 'SPECIAL_BEAM_CANNON';
    if (['FRIEZA', 'COOLER', 'METAL_COOLER', 'DR_GERO', 'GRANOLAH'].includes(style)) return 'DEATH_BEAM';
    if (['VEGETA', 'CABBA', 'RADITZ', 'NAPPA', 'GINYU', 'JEICE', 'RECOOME', 'ZARBON', 'DODORIA'].includes(style)) return 'GALICK_GUN';
    if (style === 'GOHAN') return f.includes('beast') ? 'SPECIAL_BEAM_CANNON' : 'MASENKO';
    if (style === 'TRUNKS' || style === 'KID_TRUNKS') return 'BURNING_ATTACK';
    if (['BROLY', 'KALE', 'FAT_BUU'].includes(style)) return 'MOUTH_WAVE';
    if (['BEERUS', 'WHIS', 'ZAMASU', 'FUSED_ZAMASU', 'TOPPO', 'MORO'].includes(style)) return 'HAKAI_DESTRUCTION';
    if (['HIT', 'DYSPO'].includes(style)) return 'TIME_SKIP';
    if (['GOKU', 'KRILLIN', 'CELL', 'BUU', 'GOTEN', 'GOTENKS', 'GOGETA', 'VEGITO', 'GOKU_BLACK'].includes(style)) return 'KAMEHAMEHA';
    return 'FINAL_FLASH';
}

export interface MovementProfile {
    archetype:
        | 'ULTRA_INSTINCT'
        | 'MARTIAL_ARTIST'
        | 'SAIYAN_PRINCE'
        | 'ULTRA_EGO'
        | 'BEAST'
        | 'NAMEKIAN'
        | 'TITAN'
        | 'EMPEROR'
        | 'ASSASSIN'
        | 'DIVINE'
        | 'SWORD_FIGHTER'
        | 'WILD_MAJIN'
        | 'FUSION'
        | 'PERFECTIONIST';
    idleBobSpeed: number;
    idleBobAmp: number;
    autoSway: boolean; // UI Goku effortless weave!
    extraAfterimages: boolean;
}

export function getMovementProfile(style: string, formName: string): MovementProfile {
    const f = formName.toLowerCase();
    if (style === 'GOKU' && (f.includes('ui') || f.includes('mui'))) {
        return { archetype: 'ULTRA_INSTINCT', idleBobSpeed: 0.0028, idleBobAmp: 0.045, autoSway: true, extraAfterimages: true };
    }
    if (style === 'VEGETA' && f.includes('ego')) {
        return { archetype: 'ULTRA_EGO', idleBobSpeed: 0.0055, idleBobAmp: 0.025, autoSway: false, extraAfterimages: false };
    }
    if (style === 'GOHAN' && f.includes('beast')) {
        return { archetype: 'BEAST', idleBobSpeed: 0.0050, idleBobAmp: 0.028, autoSway: false, extraAfterimages: true };
    }
    if (style === 'PICCOLO') {
        return { archetype: 'NAMEKIAN', idleBobSpeed: 0.0038, idleBobAmp: 0.018, autoSway: false, extraAfterimages: false };
    }
    if (style === 'VEGETA' || style === 'CABBA' || style === 'BARDOCK') {
        return { archetype: 'SAIYAN_PRINCE', idleBobSpeed: 0.0050, idleBobAmp: 0.020, autoSway: false, extraAfterimages: false };
    }
    if (['BROLY', 'JIREN', 'TOPPO', 'NAPPA', 'ANDROID_16', 'RECOOME', 'DODORIA'].includes(style) || f.includes('orange') || f.includes('full power')) {
        return { archetype: 'TITAN', idleBobSpeed: 0.0036, idleBobAmp: 0.016, autoSway: false, extraAfterimages: false };
    }
    if (['FRIEZA', 'COOLER', 'ZARBON'].includes(style)) {
        return { archetype: 'EMPEROR', idleBobSpeed: 0.0032, idleBobAmp: 0.042, autoSway: false, extraAfterimages: f.includes('black') };
    }
    if (style === 'HIT' || style === 'DYSPO') {
        return { archetype: 'ASSASSIN', idleBobSpeed: 0.0030, idleBobAmp: 0.012, autoSway: false, extraAfterimages: true };
    }
    if (['WHIS', 'BEERUS', 'ZAMASU', 'FUSED_ZAMASU', 'GOKU_BLACK'].includes(style)) {
        return { archetype: 'DIVINE', idleBobSpeed: 0.0034, idleBobAmp: 0.036, autoSway: style === 'WHIS', extraAfterimages: style === 'WHIS' };
    }
    if (['TRUNKS', 'KID_TRUNKS'].includes(style)) {
        return { archetype: 'SWORD_FIGHTER', idleBobSpeed: 0.0050, idleBobAmp: 0.022, autoSway: false, extraAfterimages: false };
    }
    if (['BUU', 'FAT_BUU'].includes(style)) {
        return { archetype: 'WILD_MAJIN', idleBobSpeed: 0.0085, idleBobAmp: 0.052, autoSway: false, extraAfterimages: false };
    }
    if (['GOGETA', 'VEGITO', 'GOTENKS', 'KEFLA'].includes(style)) {
        return { archetype: 'FUSION', idleBobSpeed: 0.0046, idleBobAmp: 0.028, autoSway: false, extraAfterimages: true };
    }
    if (style === 'CELL') {
        return { archetype: 'PERFECTIONIST', idleBobSpeed: 0.0040, idleBobAmp: 0.022, autoSway: false, extraAfterimages: false };
    }
    return { archetype: 'MARTIAL_ARTIST', idleBobSpeed: 0.0052, idleBobAmp: 0.022, autoSway: false, extraAfterimages: false };
}
