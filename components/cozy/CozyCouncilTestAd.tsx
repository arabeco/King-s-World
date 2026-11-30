"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";
import { useEffect, useRef, useState } from "react";
import styles from "./cozy-realm-advice.module.css";

const PLUGIN = "CouncilTestAd";
const councilTestAd = registerPlugin<{
  loadVideo(options: { id: string }): Promise<{ loaded: boolean }>;
  position(options: {
    id: string;
    visible: boolean;
    left: number;
    top: number;
    width: number;
    height: number;
    viewport: number;
  }): Promise<void>;
  close(options: { id: string }): Promise<void>;
}>(PLUGIN);

export function hasCouncilTestAd() {
  return Capacitor.getPlatform() === "android" && Capacitor.isPluginAvailable(PLUGIN);
}

export default function CozyCouncilTestAd({ answerId }: { answerId: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const id = crypto.randomUUID();
    void councilTestAd.loadVideo({ id }).then(result => {
      if (active && result.loaded) setLoadedId(id);
    }).catch(() => {});
    return () => {
      active = false;
      void councilTestAd.close({ id }).catch(() => {});
    };
  }, [answerId]);

  useEffect(() => {
    const element = anchor.current;
    if (!loadedId || !element) return;
    const id = loadedId;
    let frame = 0;
    let inView = false;
    let previous = "";

    function update() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const { left, top, width, height } = element!.getBoundingClientRect();
        const visible = inView && !document.hidden;
        const viewport = document.documentElement.clientWidth;
        const next = visible ? [left, top, width, height, viewport].join(":") : "hidden";
        if (previous === next) return;
        previous = next;
        void councilTestAd.position({ id, visible, left, top, width, height, viewport }).catch(() => {});
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .99;
      update();
    }, { threshold: [0, .99, 1] });
    observer.observe(element);
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [loadedId]);

  return loadedId ? <div ref={anchor} className={styles.videoSlot} aria-hidden="true" /> : null;
}
