export type DifficultyLevel = 'EASY' | 'NORMAL' | 'HARD';
export type GraphicsQuality = 'PERFORMANCE' | 'BALANCED' | 'HIGH';
export type MobileControlsMode = 'AUTO' | 'ON' | 'OFF';

export interface GameSettings {
  volume: number; // 0..100
  muted: boolean;
  difficulty: DifficultyLevel;
  graphics: GraphicsQuality;
  cameraShake: boolean;
  mobileControls: MobileControlsMode;
}

export const DEFAULT_SETTINGS: GameSettings = {
  volume: 70,
  muted: false,
  difficulty: 'NORMAL',
  graphics: 'HIGH',
  cameraShake: true,
  mobileControls: 'AUTO',
};

const STORAGE_KEY = 'dbz_rising_stars_settings_v1';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(100, Math.round(parsed.volume))) : DEFAULT_SETTINGS.volume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      difficulty: parsed.difficulty === 'EASY' || parsed.difficulty === 'NORMAL' || parsed.difficulty === 'HARD' ? parsed.difficulty : DEFAULT_SETTINGS.difficulty,
      graphics: parsed.graphics === 'PERFORMANCE' || parsed.graphics === 'BALANCED' || parsed.graphics === 'HIGH' ? parsed.graphics : DEFAULT_SETTINGS.graphics,
      cameraShake: typeof parsed.cameraShake === 'boolean' ? parsed.cameraShake : DEFAULT_SETTINGS.cameraShake,
      mobileControls: parsed.mobileControls === 'AUTO' || parsed.mobileControls === 'ON' || parsed.mobileControls === 'OFF' ? parsed.mobileControls : DEFAULT_SETTINGS.mobileControls,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}
