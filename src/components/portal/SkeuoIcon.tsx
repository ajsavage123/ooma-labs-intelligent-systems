import React from "react";
import { LucideIcon } from "lucide-react";

export type SkeuoTone = "amber" | "emerald" | "sky" | "violet" | "blue" | "rose" | "slate";
export type SkeuoSize = "sm" | "md" | "lg";

interface SkeuoIconProps {
  icon: LucideIcon;
  tone?: SkeuoTone;
  size?: SkeuoSize;
  className?: string;
}

const TONE_CLASSES: Record<
  SkeuoTone,
  { outer: string; icon: string; ring: string }
> = {
  amber: {
    outer:
      "bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border-amber-200/60 shadow-[0_6px_14px_-4px_rgba(245,158,11,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(120,53,15,0.45)]",
    icon: "text-amber-50 drop-shadow-[0_1px_1.5px_rgba(120,53,15,0.75)]",
    ring: "border-amber-200/40",
  },
  emerald: {
    outer:
      "bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-700 border-emerald-200/60 shadow-[0_6px_14px_-4px_rgba(16,185,129,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(6,78,59,0.45)]",
    icon: "text-emerald-50 drop-shadow-[0_1px_1.5px_rgba(6,78,59,0.75)]",
    ring: "border-emerald-200/40",
  },
  sky: {
    outer:
      "bg-gradient-to-b from-sky-300 via-sky-500 to-blue-700 border-sky-200/60 shadow-[0_6px_14px_-4px_rgba(14,165,233,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(12,74,110,0.45)]",
    icon: "text-sky-50 drop-shadow-[0_1px_1.5px_rgba(12,74,110,0.75)]",
    ring: "border-sky-200/40",
  },
  violet: {
    outer:
      "bg-gradient-to-b from-violet-300 via-purple-500 to-indigo-700 border-violet-200/60 shadow-[0_6px_14px_-4px_rgba(139,92,246,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(49,46,129,0.5)]",
    icon: "text-violet-50 drop-shadow-[0_1px_1.5px_rgba(49,46,129,0.75)]",
    ring: "border-violet-200/40",
  },
  blue: {
    outer:
      "bg-gradient-to-b from-blue-300 via-blue-500 to-indigo-700 border-blue-200/60 shadow-[0_6px_14px_-4px_rgba(59,130,246,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(30,58,138,0.5)]",
    icon: "text-blue-50 drop-shadow-[0_1px_1.5px_rgba(30,58,138,0.75)]",
    ring: "border-blue-200/40",
  },
  rose: {
    outer:
      "bg-gradient-to-b from-rose-300 via-rose-500 to-red-700 border-rose-200/60 shadow-[0_6px_14px_-4px_rgba(244,63,94,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(136,19,55,0.5)]",
    icon: "text-rose-50 drop-shadow-[0_1px_1.5px_rgba(136,19,55,0.75)]",
    ring: "border-rose-200/40",
  },
  slate: {
    outer:
      "bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-800 border-zinc-300/45 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.55),0_2px_4px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.55)]",
    icon: "text-zinc-50 drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.8)]",
    ring: "border-white/20",
  },
};

const SIZE_CLASSES: Record<SkeuoSize, { box: string; icon: string; radius: string }> = {
  sm: { box: "w-8 h-8", icon: "w-4 h-4", radius: "rounded-[10px]" },
  md: { box: "w-9 h-9", icon: "w-[18px] h-[18px]", radius: "rounded-[11px]" },
  lg: { box: "w-11 h-11", icon: "w-5 h-5", radius: "rounded-[13px]" },
};

/**
 * Tactile 3D beveled skeuomorphic icon medallion with layered gloss sheen,
 * inner rim highlight, and grounded drop shadow.
 */
export const SkeuoIcon: React.FC<SkeuoIconProps> = ({
  icon: Icon,
  tone = "slate",
  size = "md",
  className = "",
}) => {
  const palette = TONE_CLASSES[tone];
  const dims = SIZE_CLASSES[size];

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 border overflow-hidden ${dims.box} ${dims.radius} ${palette.outer} ${className}`}
    >
      {/* Top glossy glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[48%] bg-gradient-to-b from-white/55 via-white/20 to-transparent"
      />
      {/* Subtle inner bevel ring */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[1px] ${dims.radius} border ${palette.ring}`}
      />
      <Icon className={`relative z-10 stroke-[2.2] ${dims.icon} ${palette.icon}`} />
    </span>
  );
};

export default SkeuoIcon;
