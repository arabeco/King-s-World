import { useLayoutEffect, useRef } from "react";

export function useReignSectionTransition(view: string, resetScroll = false) {
  const content = useRef<HTMLDivElement>(null);
  const previous = useRef(view);

  useLayoutEffect(() => {
    const element = content.current;
    if (!element || previous.current === view) return;
    previous.current = view;

    if (resetScroll) element.scrollTop = 0;
    if (!element.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const transition = element.animate(
      [{ opacity: 0.82, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
      { duration: 160, easing: "ease-out" },
    );
    return () => transition.cancel();
  }, [view, resetScroll]);

  return content;
}
