/** Small, defensive helpers shared by the web and Android versions. */
export const TUTORIAL_STORAGE_KEY = 'cangrejal_tutorial_v2';
export const MUTE_STORAGE_KEY = 'cangrejal_muted_v1';

export function parseTutorialStep(raw: string | null, total: number): number {
  if (raw === null || raw.trim() === '') return 0;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 && value <= total ? value : 0;
}

export function getPlayerSetting(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export function setPlayerSetting(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); } catch { /* Storage may be unavailable. */ }
}

export function loadMutedPreference(): boolean {
  return getPlayerSetting(MUTE_STORAGE_KEY) === '1';
}
