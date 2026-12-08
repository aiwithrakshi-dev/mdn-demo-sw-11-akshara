// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import { MessageCircle } from "lucide-react";

export const BRAND_SITE_URL = "https://www.mydesignnexus.in/";
export const BRAND_WHATSAPP_DISPLAY = "+91 8861 241984";
export const BRAND_WHATSAPP_URL = "https://wa.me/918861241984";

export function BrandWatermark({
  variant = "full",
}: {
  variant?: "full" | "compact" | "childSafe";
}) {
  if (variant === "childSafe") {
    return (
      <div
        className="pointer-events-none select-none pt-1 text-center text-[11px] font-medium opacity-60"
        style={{ color: "var(--ink-2)" }}
        aria-hidden="true"
      >
        Design and developed by mydesignnexus.in · WhatsApp {BRAND_WHATSAPP_DISPLAY}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div
        className="rounded-sm border px-3 py-2 text-xs leading-relaxed"
        style={{ backgroundColor: "var(--paper)", borderColor: "var(--line)", color: "var(--ink-2)" }}
      >
        <div>
          Design and developed by{" "}
          <a
            href={BRAND_SITE_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline"
            style={{ color: "var(--primary)" }}
          >
            mydesignnexus.in
          </a>
        </div>
        <a
          href={BRAND_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 font-semibold hover:underline"
          style={{ color: "var(--primary)" }}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
          <span>WhatsApp: {BRAND_WHATSAPP_DISPLAY}</span>
        </a>
      </div>
    );
  }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm"
      style={{ borderColor: "var(--line)", color: "var(--ink-2)" }}
    >
      <div>
        Design and developed by{" "}
        <a
          href={BRAND_SITE_URL}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline"
          style={{ color: "var(--primary)" }}
        >
          https://www.mydesignnexus.in/
        </a>
      </div>
      <a
        href={BRAND_WHATSAPP_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold"
        style={{
          borderColor: "var(--primary)",
          backgroundColor: "var(--surface)",
          color: "var(--primary)",
        }}
      >
        <MessageCircle className="h-4 w-4 shrink-0" />
        <span>Contact Us (WhatsApp): {BRAND_WHATSAPP_DISPLAY}</span>
      </a>
    </div>
  );
}
