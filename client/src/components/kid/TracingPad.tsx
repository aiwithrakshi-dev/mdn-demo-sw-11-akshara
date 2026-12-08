// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useRef, useState } from "react";
import { Check, RotateCcw } from "lucide-react";

export function TracingPad({
  symbol,
  onComplete,
}: {
  symbol: string;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [completed, setCompleted] = useState(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
    setCompleted(false);
  };

  useEffect(() => {
    clearCanvas();
  }, [symbol]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 18;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "currentColor";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleUp = () => {
    if (!drawing) return;
    setDrawing(false);
    setStrokeCount((c) => c + 1);
  };

  const finishTrace = () => {
    setCompleted(true);
    onComplete();
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-[24px] border-2 sm:h-72 sm:w-72"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: completed ? "var(--primary)" : "var(--line)",
          boxShadow: "var(--shadow-tile)",
        }}
      >
        {/* Faint chalk guide letter behind the canvas */}
        <span
          aria-hidden="true"
          className="pointer-events-none select-none font-bold"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "152px",
            lineHeight: 1,
            color: completed ? "var(--primary)" : "var(--line)",
            opacity: completed ? 0.92 : 0.75,
          }}
        >
          {symbol}
        </span>

        <canvas
          ref={canvasRef}
          width={288}
          height={288}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          className="absolute inset-0 h-full w-full touch-none"
          aria-label={`Trace the letter ${symbol}`}
        />
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={clearCanvas}
          className="kid-tile flex h-16 w-16 items-center justify-center"
          aria-label="Clear slate"
        >
          <RotateCcw className="h-7 w-7" style={{ color: "var(--ink-2)" }} />
        </button>

        <button
          type="button"
          onClick={finishTrace}
          className="kid-tile flex h-16 items-center justify-center gap-2 px-8 type-kid-ui"
          style={{
            backgroundColor: "var(--primary)",
            borderColor: "var(--primary)",
            color: "var(--on-primary)",
          }}
        >
          <Check className="h-7 w-7" strokeWidth={2.6} />
          <span>{strokeCount > 0 ? "Done" : "Check"}</span>
        </button>
      </div>
    </div>
  );
}
