// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION_TOKENS, prefersReducedMotion } from "./tokens";

gsap.registerPlugin(useGSAP);

export function Reveal({
  children,
  delay = 0,
  y = 14,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current || prefersReducedMotion()) return;
      gsap.fromTo(
        ref.current,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: MOTION_TOKENS.dur.md,
          delay,
          ease: MOTION_TOKENS.ease.enter,
          clearProps: "transform",
        }
      );
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function Pop({
  trigger,
  children,
  className = "",
}: {
  trigger: number | boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current || !trigger || prefersReducedMotion()) return;
      gsap.fromTo(
        ref.current,
        { scale: 0.94 },
        { scale: 1, duration: MOTION_TOKENS.dur.sm, ease: MOTION_TOKENS.ease.play }
      );
    },
    { dependencies: [trigger], scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Gentle 4px horizontal sway for "Not yet, try again" — never jarring, never red.
 */
export function triggerGentleSway(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { x: -4 },
    {
      x: 4,
      duration: MOTION_TOKENS.dur.xs,
      repeat: 2,
      yoyo: true,
      ease: MOTION_TOKENS.ease.enter,
      onComplete: () => {
        gsap.set(el, { x: 0 });
      },
    }
  );
}

/**
 * Three warm golden stars floating upward on a child celebration.
 */
export function Celebrate({ show }: { show: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!show || !ref.current || prefersReducedMotion()) return;
      const stars = ref.current.querySelectorAll(".cel-star");
      gsap.fromTo(
        stars,
        { opacity: 0, y: 16, scale: 0.5 },
        {
          opacity: 1,
          y: -36,
          scale: 1.15,
          duration: MOTION_TOKENS.dur.lg,
          stagger: MOTION_TOKENS.stagger,
          ease: MOTION_TOKENS.ease.play,
          onComplete: () => {
            gsap.to(stars, { opacity: 0, duration: MOTION_TOKENS.dur.sm });
          },
        }
      );
    },
    { dependencies: [show], scope: ref }
  );

  if (!show) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex justify-center gap-6"
    >
      {[0, 1, 2].map((i) => (
        <svg key={i} className="cel-star h-10 w-10" viewBox="0 0 40 40">
          <polygon
            points="20,3 25,14 37,15 28,23 31,35 20,29 9,35 12,23 3,15 15,14"
            fill="var(--sun)"
          />
        </svg>
      ))}
    </div>
  );
}
