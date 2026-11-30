"use client";

export type UiSettings = {
  uiSoundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  silentMode: boolean;
};

const STORAGE_KEY = "kw-ui-settings-v1";
const SETTINGS_EVENT = "kw-ui-settings-changed";

const DEFAULT_SETTINGS: UiSettings = {
  uiSoundEnabled: true,
  musicEnabled: false,
  hapticsEnabled: true,
  silentMode: false,
};

let sessionSettings: UiSettings | undefined;

export function getUiSettings(): UiSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  if (sessionSettings) return sessionSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return sessionSettings ?? DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UiSettings>;
    return {
      uiSoundEnabled: parsed.uiSoundEnabled ?? DEFAULT_SETTINGS.uiSoundEnabled,
      musicEnabled: parsed.musicEnabled ?? DEFAULT_SETTINGS.musicEnabled,
      hapticsEnabled: parsed.hapticsEnabled ?? DEFAULT_SETTINGS.hapticsEnabled,
      silentMode: parsed.silentMode ?? DEFAULT_SETTINGS.silentMode,
    };
  } catch {
    return sessionSettings ?? DEFAULT_SETTINGS;
  }
}

export function setUiSettings(next: UiSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    sessionSettings = undefined;
  } catch {
    sessionSettings = next;
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function subscribeUiSettings(onChange: () => void) {
  const storageChanged = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      sessionSettings = undefined;
      onChange();
    }
  };
  window.addEventListener("storage", storageChanged);
  window.addEventListener(SETTINGS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(SETTINGS_EVENT, onChange);
  };
}

