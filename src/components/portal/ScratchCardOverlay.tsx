import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ScratchCardOverlayProps {
  /** Unique user identifier so revealed state persists per user on this device. */
  userId?: string;
  /** Formatted credit amount shown on reveal toast, e.g. "₹5,000". */
  amountLabel?: string;
  /** Content underneath the scratch foil (the Reward Card). */
  children: React.ReactNode;
  /** Called once the card foil is scratched past the reveal threshold. */
  onReveal?: () => void;
  className?: string;
}

const REVEAL_THRESHOLD = 0.42;
const RIBBON_COLORS = [
  "#facc15",
  "#a78bfa",
  "#34d399",
  "#38bdf8",
  "#fb7185",
  "#ffffff",
  "#fbbf24",
  "#c084fc",
];

interface RibbonParticle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  color: string;
  width: number;
  height: number;
  delay: number;
  duration: number;
  isCircle: boolean;
}

export const ScratchCardOverlay: React.FC<ScratchCardOverlayProps> = ({
  userId,
  children,
  onReveal,
  className = "",
}) => {
  const storageKey = `ooma_reward_scratched_${userId || "guest"}`;
  const forcePreview =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("previewScratch") === "1";
  const [isRevealed, setIsRevealed] = useState<boolean>(() => {
    if (forcePreview) return false;
    try {
      return localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });
  const [showCelebration, setShowCelebration] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasScratchedRef = useRef(false);
  const hasUnlockedRef = useRef(false);
  const moveCountRef = useRef(0);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Deterministic celebratory ribbon burst particles
  const ribbons = useMemo<RibbonParticle[]>(() => {
    return Array.from({ length: 44 }, (_, i) => {
      const angle = ((i / 44) * Math.PI * 2) + ((i % 3) - 1) * 0.14;
      const spread = 115 + (i % 5) * 42;
      return {
        id: i,
        x: Math.cos(angle) * spread,
        y: Math.sin(angle) * (spread * 0.72) - 45,
        rotate: (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90),
        color: RIBBON_COLORS[i % RIBBON_COLORS.length],
        width: i % 3 === 0 ? 7 : 10,
        height: i % 3 === 0 ? 7 : 4,
        delay: (i % 6) * 0.03,
        duration: 1.35 + (i % 4) * 0.22,
        isCircle: i % 5 === 0,
      };
    });
  }, []);

  // Sync revealed state if userId changes after mount
  useEffect(() => {
    if (forcePreview) {
      hasUnlockedRef.current = false;
      hasScratchedRef.current = false;
      setIsRevealed(false);
      return;
    }
    try {
      setIsRevealed(localStorage.getItem(storageKey) === "1");
    } catch {
      // ignore storage errors
    }
  }, [storageKey, forcePreview]);

  // Auto-hide celebration ribbon overlay after ~3.6s
  useEffect(() => {
    if (!showCelebration) return;
    const timer = setTimeout(() => setShowCelebration(false), 3600);
    return () => clearTimeout(timer);
  }, [showCelebration]);

  // Paint metallic foil layer once mounted (while not yet revealed)
  useEffect(() => {
    if (isRevealed) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const paintFoil = () => {
      if (hasScratchedRef.current) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      // Rich brushed metallic violet-silver foil gradient
      const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      grad.addColorStop(0, "#4c1d95");
      grad.addColorStop(0.28, "#7c3aed");
      grad.addColorStop(0.5, "#c4b5fd");
      grad.addColorStop(0.72, "#6d28d9");
      grad.addColorStop(1, "#312e81");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Subtle diagonal foil sheen lines
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      for (let i = -rect.height; i < rect.width + rect.height; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - rect.height * 0.65, rect.height);
        ctx.stroke();
      }

      // Soft dashed inner border
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(10, 10, rect.width - 20, rect.height - 20);
      ctx.setLineDash([]);

      // Prompt label
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.font = `700 ${Math.max(13, Math.round(rect.width * 0.048))}px Inter, system-ui, sans-serif`;
      ctx.fillText("Scratch to reveal", rect.width / 2, rect.height / 2 - 10);

      ctx.fillStyle = "rgba(243,232,255,0.82)";
      ctx.font = `500 ${Math.max(10, Math.round(rect.width * 0.032))}px Inter, system-ui, sans-serif`;
      ctx.fillText("Your Oomalabs reward card", rect.width / 2, rect.height / 2 + 14);
    };

    paintFoil();
    const raf = requestAnimationFrame(paintFoil);
    const ro = new ResizeObserver(() => paintFoil());
    ro.observe(container);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [isRevealed]);

  const checkProgressAndReveal = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isRevealed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = canvas;
    if (width === 0 || height === 0) return;

    // Sample every 16th pixel for fast 60fps progress calculation
    const data = ctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let total = 0;
    const step = 16 * 4;
    for (let i = 3; i < data.length; i += step) {
      total++;
      if (data[i] < 128) cleared++;
    }

    if (total > 0 && cleared / total >= REVEAL_THRESHOLD && !hasUnlockedRef.current) {
      hasUnlockedRef.current = true;
      setIsRevealed(true);
      setShowCelebration(true);
      onReveal?.();
      try {
        localStorage.setItem(storageKey, "1");
      } catch {
        // ignore storage errors
      }
    }
  }, [isRevealed, onReveal, storageKey]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || isRevealed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(36, rect.width * 0.13);

    ctx.beginPath();
    if (lastPointRef.current) {
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    } else {
      ctx.moveTo(x, y);
    }
    ctx.lineTo(x, y);
    ctx.stroke();

    lastPointRef.current = { x, y };
    moveCountRef.current += 1;
    if (moveCountRef.current % 6 === 0) {
      checkProgressAndReveal();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isRevealed) return;
    isDrawingRef.current = true;
    hasScratchedRef.current = true;
    lastPointRef.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || isRevealed) return;
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    checkProgressAndReveal();
  };

  return (
    <motion.div
      ref={containerRef}
      animate={showCelebration ? { scale: [1, 1.055, 1] } : { scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`relative select-none ${className}`}
    >
      {/* Revealed card content */}
      {children}

      {/* Brief radiant sheen flash on unlock */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ x: "-110%", opacity: 0.85 }}
            animate={{ x: "130%", opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent skew-x-[-20deg] z-30"
          />
        )}
      </AnimatePresence>

      {/* Confetti Ribbon Burst */}
      <AnimatePresence>
        {showCelebration && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center overflow-hidden"
          >
            {ribbons.map((p) => (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
                animate={{
                  x: p.x,
                  y: [0, p.y, p.y + 190],
                  opacity: [1, 1, 0],
                  scale: [0.8, 1.15, 0.9],
                  rotate: p.rotate,
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  position: "absolute",
                  width: p.width,
                  height: p.height,
                  backgroundColor: p.color,
                  borderRadius: p.isCircle ? "9999px" : "2px",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.28)",
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Scratch foil canvas */}
      <AnimatePresence>
        {!isRevealed && (
          <motion.canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            aria-label="Scratch card overlay — rub to reveal your reward card"
            className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing rounded-2xl z-20"
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ScratchCardOverlay;
