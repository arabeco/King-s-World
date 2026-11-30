"use client";

import { getUiSettings } from "@/lib/ui-settings";

import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

type HapticTone = "select" | "light" | "medium" | "heavy" | "success" | "blocked" | "milestone";
type UiTone = "tap" | "open" | "close" | "route" | "forge" | "barracks" | "court" | "council" | "legacy";
export type UiToastTone = "success" | "error" | "info";
export type UiToastPayload = {
  tone?: UiToastTone;
  title: string;
  message?: string;
};

export const UI_TOAST_EVENT = "kw-ui-toast";

let audioContextRef: AudioContext | null = null;

function resolveAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  const Ctor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }

  if (!audioContextRef) {
    try { audioContextRef = new Ctor(); } catch { return null; }
  }

  return audioContextRef;
}

const tactileProfile = {
  select: { priority: 0, vibration: 5 },
  light: { priority: 0, vibration: 8 },
  medium: { priority: 1, vibration: 15 },
  heavy: { priority: 1, vibration: 18 },
  success: { priority: 2, vibration: [8, 35, 12] },
  blocked: { priority: 2, vibration: [12, 45, 6] },
  milestone: { priority: 3, vibration: [12, 70, 14] },
};

let lastHapticAt = -Infinity;
let lastHapticPriority = 0;

function hapticsEnabled() {
  const settings = getUiSettings();
  return typeof document !== "undefined" && !document.hidden &&
    settings.hapticsEnabled && !settings.silentMode;
}

async function playNativeHaptic(tone: HapticTone) {
  if (tone === "select") {
    await Haptics.selectionStart();
    try { await Haptics.selectionChanged(); }
    finally { await Haptics.selectionEnd(); }
    return;
  }
  if (tone === "milestone") {
    await Haptics.impact({ style: ImpactStyle.Light });
    await new Promise(resolve => setTimeout(resolve, 110));
    if (!hapticsEnabled()) return;
  }
  if (tone === "success" || tone === "blocked" || tone === "milestone") {
    await Haptics.notification({
      type: tone === "blocked" ? NotificationType.Warning : NotificationType.Success,
    });
    return;
  }
  await Haptics.impact({ style: tone === "light" ? ImpactStyle.Light : ImpactStyle.Medium });
}

export function triggerHaptic(tone: HapticTone = "light") {
  if (!hapticsEnabled()) return;
  const { priority, vibration } = tactileProfile[tone];
  const now = performance.now();
  if (now - lastHapticAt < 110 && priority <= lastHapticPriority) return;
  lastHapticAt = now;
  lastHapticPriority = priority;
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Haptics")) {
    void playNativeHaptic(tone).catch(() => undefined);
  } else {
    navigator.vibrate?.(vibration);
  }
}

const uiTones = {
  tap: { frequency: 460, endFrequency: 500, duration: .04, peak: .018 },
  open: { frequency: 480, endFrequency: 560, duration: .055, peak: .025 },
  close: { frequency: 420, endFrequency: 360, duration: .05, peak: .022 },
  route: { frequency: 540, endFrequency: 620, duration: .065, peak: .03 },
  forge: { frequency: 770, endFrequency: 620, duration: .065, peak: .015 },
  barracks: { frequency: 215, endFrequency: 124, duration: .075, peak: .021 },
  court: { frequency: 366, endFrequency: 440, duration: .09, peak: .017 },
  council: { frequency: 310, endFrequency: 325, duration: .10, peak: .015 },
  legacy: { frequency: 550, endFrequency: 660, duration: .14, peak: .014 },
};

export function playUiTone(tone: UiTone = "tap") {
  const settings = getUiSettings();
  if (settings.silentMode || !settings.uiSoundEnabled) {
    return;
  }
  const audioContext = resolveAudioContext();
  if (!audioContext) {
    return;
  }

  void audioContext.resume().catch(() => undefined);

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  const now = audioContext.currentTime;

  const profile = uiTones[tone];

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(profile.frequency, now);
  oscillator.frequency.linearRampToValueAtTime(profile.endFrequency, now + profile.duration);

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(profile.peak, now + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start(now);
  oscillator.stop(now + profile.duration + 0.01);
}

export function emitUiFeedback(tone: UiTone = "tap", haptic: HapticTone = "light") {
  triggerHaptic(haptic);
  playUiTone(tone);
}

export function emitUiToast(payload: UiToastPayload) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<UiToastPayload>(UI_TOAST_EVENT, {
      detail: {
        tone: payload.tone ?? "info",
        title: payload.title,
        message: payload.message,
      },
    }),
  );
}
