"use client";

import { useEffect } from "react";

import { triggerHaptic } from "@/lib/ui-feedback";

export function PressHaptics() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!event.isPrimary || event.button !== 0 || !(target instanceof Element)) return;
      const control = target.closest("button, a[href], summary, [role='button'], [role='tab']");
      if (!control || control.matches(":disabled, [data-command-feedback]")) return;
      triggerHaptic(control.matches("[aria-disabled='true']") ? "blocked"
        : control.matches("[role='tab'], [aria-pressed], [aria-current], [data-haptic-select]") ? "select" : "light");
    };
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
