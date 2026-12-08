// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
export const MOTION_TOKENS = {
  dur: {
    xs: 0.12,
    sm: 0.24,
    md: 0.4,
    lg: 0.6,
    hero: 1.0,
  },
  ease: {
    enter: "power2.out",
    exit: "power2.in",
    play: "back.out(1.6)",
  },
  stagger: 0.06,
  maxStaggerItems: 6,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
