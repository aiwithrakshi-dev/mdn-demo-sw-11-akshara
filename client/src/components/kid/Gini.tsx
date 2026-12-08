// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../motion/tokens";

export type GiniPose = "idle" | "listen" | "cheer" | "think";

export function Gini({
  pose = "idle",
  size = 96,
  className = "",
}: {
  pose?: GiniPose;
  size?: number;
  className?: string;
}) {
  const [blink, setBlink] = useState(false);

  // Only looping animation in the app: gentle blink every 5–8s, paused under reduced motion or hidden tab
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let timeoutId: number;
    const schedule = () => {
      const delay = 5200 + Math.floor(Math.random() * 2600);
      timeoutId = window.setTimeout(() => {
        if (!document.hidden) {
          setBlink(true);
          window.setTimeout(() => setBlink(false), 160);
        }
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const headTilt = pose === "think" ? "rotate(-8 60 44)" : pose === "listen" ? "rotate(7 60 44)" : "";
  const wingTransform = pose === "cheer" ? "rotate(-26 42 74)" : pose === "listen" ? "rotate(-8 42 74)" : "";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Gini the parrot (${pose})`}
      className={className}
    >
      {/* Tail feathers */}
      <path d="M36 92 L20 112 L34 108 L46 94 Z" fill="#155D39" />
      <path d="M44 94 L32 115 L46 110 L54 94 Z" fill="#1E7A4C" />

      {/* Body */}
      <ellipse cx="62" cy="74" rx="28" ry="30" fill="#1E7A4C" />
      <ellipse cx="68" cy="78" rx="17" ry="20" fill="#82D4A6" />

      {/* Wing */}
      <path
        d="M40 62 C26 70, 28 92, 48 92 C58 92, 58 72, 48 62 Z"
        fill="#16603B"
        transform={wingTransform}
      />

      {/* Head group */}
      <g transform={headTilt}>
        {/* Crest */}
        <path d="M56 18 C54 8, 66 8, 64 20 Z" fill="#F2A900" />
        <path d="M64 20 C66 10, 76 12, 71 23 Z" fill="#1E7A4C" />
        {/* Head */}
        <circle cx="64" cy="40" r="22" fill="#1E7A4C" />
        {/* Cheek patch */}
        <circle cx="72" cy="44" r="10" fill="#FFF8EC" />
        {/* Eye */}
        {blink ? (
          <path d="M66 38 Q71 42 76 38" stroke="#2A2118" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        ) : (
          <>
            <circle cx="71" cy="38" r="4.5" fill="#2A2118" />
            <circle cx="72.5" cy="36.5" r="1.5" fill="#FFFFFF" />
          </>
        )}
        {/* Beak */}
        <path
          d={
            pose === "cheer"
              ? "M84 36 C96 36, 98 46, 86 48 L82 44 Z"
              : "M84 38 C95 38, 96 48, 86 50 L82 44 Z"
          }
          fill="#F2A900"
        />
        <path d="M84 44 C90 45, 90 50, 84 50 Z" fill="#C98A00" />
      </g>

      {/* Feet */}
      <path d="M54 102 L50 112 M54 102 L58 112" stroke="#8A5D00" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M70 102 L66 112 M70 102 L74 112" stroke="#8A5D00" strokeWidth="3.5" strokeLinecap="round" />

      {/* Cheer sparkles */}
      {pose === "cheer" && (
        <>
          <circle cx="24" cy="34" r="4" fill="#F2A900" />
          <circle cx="102" cy="24" r="5" fill="#F2A900" />
        </>
      )}

      {/* Listening wave */}
      {pose === "listen" && (
        <path d="M96 32 Q104 40 96 48" stroke="#2F7BBF" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}
