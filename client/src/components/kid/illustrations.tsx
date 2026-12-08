// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import { Gini } from "./Gini";

export type IllustrationKey =
  | "mango"
  | "banana"
  | "cow"
  | "bus"
  | "kite"
  | "lamp"
  | "pot"
  | "coconut"
  | "auto"
  | "parrot";

export function Illustration({
  name,
  size = 72,
  className = "",
  label,
}: {
  name: string;
  size?: number;
  className?: string;
  label?: string;
}) {
  const key = (name || "mango") as IllustrationKey;
  if (key === "parrot") {
    return <Gini pose="idle" size={size} className={className} />;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={label ?? key}
      className={className}
    >
      {key === "mango" && (
        <g>
          <path d="M48 16 C48 10, 56 10, 56 18" stroke="#6B5E50" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M54 18 C68 12, 76 22, 66 28 C58 28, 54 22, 54 18 Z" fill="#1E7A4C" />
          <path d="M48 22 C70 22, 76 46, 66 68 C58 84, 34 86, 26 70 C20 56, 28 22, 48 22 Z" fill="#F2A900" />
          <path d="M36 38 C32 50, 34 62, 40 70" stroke="#FFF8EC" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.65" />
        </g>
      )}
      {key === "banana" && (
        <g>
          <path d="M26 24 C22 52, 42 78, 76 68 C68 82, 34 86, 20 62 C14 48, 18 30, 26 24 Z" fill="#F2A900" />
          <path d="M24 22 L30 28" stroke="#6B5E50" strokeWidth="5" strokeLinecap="round" />
          <path d="M74 66 L78 70" stroke="#6B5E50" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {key === "cow" && (
        <g>
          <rect x="24" y="42" width="48" height="30" rx="12" fill="#FFFFFF" stroke="#2A2118" strokeWidth="2.5" />
          <circle cx="38" cy="54" r="6" fill="#6B5E50" />
          <circle cx="56" cy="60" r="5" fill="#6B5E50" />
          <rect x="30" y="70" width="6" height="14" rx="3" fill="#2A2118" />
          <rect x="60" y="70" width="6" height="14" rx="3" fill="#2A2118" />
          <circle cx="70" cy="40" r="14" fill="#FFFFFF" stroke="#2A2118" strokeWidth="2.5" />
          <ellipse cx="74" cy="46" rx="8" ry="5" fill="#F6EDDD" />
          <circle cx="67" cy="36" r="2.2" fill="#2A2118" />
          <path d="M62 28 C58 20, 64 18, 66 26" stroke="#8A5D00" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M76 28 C80 20, 74 18, 72 26" stroke="#8A5D00" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {key === "bus" && (
        <g>
          <rect x="12" y="28" width="72" height="40" rx="10" fill="#C2385A" />
          <rect x="18" y="34" width="18" height="16" rx="4" fill="#FFF8EC" />
          <rect x="40" y="34" width="18" height="16" rx="4" fill="#FFF8EC" />
          <rect x="62" y="34" width="16" height="16" rx="4" fill="#FFF8EC" />
          <rect x="12" y="54" width="72" height="5" fill="#F2A900" />
          <circle cx="28" cy="70" r="9" fill="#2A2118" />
          <circle cx="28" cy="70" r="4" fill="#E9DCC5" />
          <circle cx="68" cy="70" r="9" fill="#2A2118" />
          <circle cx="68" cy="70" r="4" fill="#E9DCC5" />
        </g>
      )}
      {key === "kite" && (
        <g>
          <polygon points="48,12 78,42 48,74 18,42" fill="#2F7BBF" />
          <polygon points="48,12 78,42 48,42" fill="#F2A900" />
          <line x1="48" y1="12" x2="48" y2="74" stroke="#FFF8EC" strokeWidth="2.5" />
          <line x1="18" y1="42" x2="78" y2="42" stroke="#FFF8EC" strokeWidth="2.5" />
          <path d="M48 74 Q40 82 50 88" stroke="#C2385A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {key === "lamp" && (
        <g>
          <path d="M48 18 C58 30, 56 44, 48 46 C40 44, 38 30, 48 18 Z" fill="#F2A900" />
          <path d="M48 26 C53 33, 52 41, 48 43 C44 41, 43 33, 48 26 Z" fill="#FFF8EC" />
          <path d="M18 52 C20 72, 76 72, 78 52 Z" fill="#C2385A" />
          <rect x="34" y="68" width="28" height="8" rx="4" fill="#8A5D00" />
        </g>
      )}
      {key === "pot" && (
        <g>
          <ellipse cx="48" cy="26" rx="18" ry="6" fill="#8A5D00" />
          <path d="M34 28 C20 42, 20 74, 48 78 C76 74, 76 42, 62 28 Z" fill="#C97A40" />
          <path d="M27 50 Q48 58 69 50" stroke="#FFF8EC" strokeWidth="3" fill="none" strokeDasharray="5 5" />
        </g>
      )}
      {key === "coconut" && (
        <g>
          <path d="M46 84 C48 64, 52 50, 50 36" stroke="#8A5D00" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M50 36 C32 24, 18 30, 14 42 C28 36, 38 38, 50 36 Z" fill="#1E7A4C" />
          <path d="M50 36 C68 22, 82 28, 84 42 C70 36, 60 38, 50 36 Z" fill="#1E7A4C" />
          <path d="M50 36 C38 14, 54 10, 62 24 Z" fill="#2E7D4F" />
          <circle cx="44" cy="42" r="5" fill="#6B5E50" />
          <circle cx="54" cy="43" r="5" fill="#6B5E50" />
        </g>
      )}
      {key === "auto" && (
        <g>
          <path d="M20 40 C20 26, 44 24, 62 28 L76 46 L76 66 L18 66 Z" fill="#2A2118" />
          <rect x="18" y="48" width="58" height="18" rx="4" fill="#F2A900" />
          <rect x="44" y="32" width="18" height="14" rx="3" fill="#FFF8EC" />
          <circle cx="30" cy="68" r="8" fill="#2A2118" />
          <circle cx="30" cy="68" r="3.5" fill="#E9DCC5" />
          <circle cx="66" cy="68" r="8" fill="#2A2118" />
          <circle cx="66" cy="68" r="3.5" fill="#E9DCC5" />
        </g>
      )}
    </svg>
  );
}
