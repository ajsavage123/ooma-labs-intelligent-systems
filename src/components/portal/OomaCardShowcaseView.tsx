import React, { useState } from "react";
import { CreditCard, Check, Gift } from "lucide-react";
import { formatINR } from "../../context/ClientPortalContext";

interface OomaCardShowcaseViewProps {
  verifiedReferrals: number;
  requiredReferrals?: number;
  creditAmountINR?: number;
  clientName?: string;
  companyName?: string;
  referralCode?: string;
  isCardUnlocked?: boolean;
  onGetStarted: () => void;
  onSkip?: () => void;
  onOpenDetailsModal?: () => void;
}

/**
 * 1:1 Inspiration from Reference Image (media_1794752643270_9903dfb7.jpg)
 * "Your Card Your Control"
 * 3D Angled Floating OOMA VIP Card with Glass Base & Tooltip Callout
 * "Get Started" transitions directly to the Refer Friends (Apple Fitness) view
 */
export const OomaCardShowcaseView: React.FC<OomaCardShowcaseViewProps> = ({
  verifiedReferrals,
  requiredReferrals = 5,
  creditAmountINR = 5000,
  clientName = "Client Partner",
  companyName = "Enterprise Partner",
  referralCode = "OOMA-VERIFIED-5X",
  isCardUnlocked = false,
  onGetStarted,
  onSkip,
  onOpenDetailsModal,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  // Progressive unlock calculation
  const progressRatio = Math.min(1, Math.max(0, verifiedReferrals / requiredReferrals));
  const progressPercent = Math.round(progressRatio * 100);
  const actuallyUnlocked = isCardUnlocked || verifiedReferrals >= requiredReferrals;

  // 3D perspective tilt effect on mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -(y * 10), y: x * 10 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setIsHovered(false);
  };

  return (
    <div className="w-full flex-1 bg-black text-white flex flex-col justify-between items-center text-center px-4 sm:px-6 pt-1 pb-20 relative select-none">
      {/* Background Subtle Geometric Atmosphere */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-b from-blue-900/15 via-indigo-900/10 to-transparent blur-3xl pointer-events-none rounded-full" />
      <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-500/10 blur-3xl pointer-events-none rounded-full" />

      {/* TOP CONTAINER: Progress Indicator + Headlines */}
      <div className="w-full max-w-sm mx-auto flex flex-col items-center">
        {/* 1. TOP SEGMENTED PROGRESS BAR & 4/4 INDICATOR (Matches image 1:1) */}
        <div className="w-full flex items-center justify-between gap-3 text-xs text-zinc-400 pt-1 pb-1.5">
          <div className="flex-1 flex items-center gap-1.5">
            <div className="h-0.5 flex-1 rounded-full bg-zinc-800" />
            <div className="h-0.5 flex-1 rounded-full bg-zinc-800" />
            <div className="h-0.5 flex-1 rounded-full bg-zinc-800" />
            <div className="h-0.5 flex-1 rounded-full bg-[#32D74B]" />
          </div>
          <span className="font-mono text-[11px] font-bold text-zinc-400">4/4</span>
        </div>

        {/* 2. MAIN HEADLINE: Your Card Your Control */}
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-1 font-sans">
          Your Card Your Control
        </h1>

        {/* 3. SUBTITLE PARAGRAPH: Manage your credit card... */}
        <p className="text-[#8E8E93] text-[11px] sm:text-xs font-normal leading-relaxed max-w-xs mx-auto mt-1">
          Manage your credit card, monitor spending, and enjoy secure payments confidently.
        </p>

        {/* 4. CHIP / TAG: Flexible Spending */}
        <div className="mt-2.5 mb-0.5">
          <span className="inline-block px-3 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wider text-zinc-300 bg-zinc-900/90 border border-zinc-800 shadow-sm">
            Flexible Spending
          </span>
        </div>

        {/* 5. SUBHEADING: Spend Smarter Every Day */}
        <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
          Spend Smarter Every Day
        </h2>
      </div>

      {/* MIDDLE CONTAINER: 3D Angled Floating Card + Glass Base + Tooltip */}
      <div className="w-full max-w-sm mx-auto my-2 relative flex flex-col items-center">
        {/* Relative Card Box with 3D Perspective */}
        <div
          className="relative w-full max-w-[270px] aspect-[961/569] flex items-center justify-center cursor-pointer transition-transform duration-200"
          style={{
            perspective: "1200px",
          }}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={handleMouseLeave}
        >
          {/* Floating Callout Speech Bubble (Matches reference screenshot 1:1) */}
          <div className="absolute -top-3.5 left-1 z-30 flex items-center gap-1.5 bg-white/95 text-slate-900 px-2.5 py-1 rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.5)] border border-white/60 text-[10px] font-semibold transition-transform duration-300 pointer-events-none">
            <div className="w-4 h-4 rounded-md bg-slate-100 text-slate-900 flex items-center justify-center shrink-0 border border-slate-200">
              <CreditCard className="w-2.5 h-2.5 text-slate-800" />
            </div>
            <span className="whitespace-nowrap">Take control of every card transaction</span>

            {/* Bubble Tail Pointing to Card */}
            <div className="absolute -bottom-1 left-6 w-2.5 h-2.5 bg-white/95 rotate-45 border-r border-b border-white/40" />
          </div>

          {/* Frosted Glass Shadow Base Plane Underneath the Angled Card */}
          <div
            className="absolute -bottom-3 left-4 right-4 h-8 rounded-full bg-gradient-to-r from-blue-600/20 via-amber-500/20 to-blue-600/20 blur-xl pointer-events-none transition-opacity duration-300"
            style={{
              opacity: isHovered ? 0.9 : 0.6,
              transform: "scale(0.95)",
            }}
          />

          {/* The Angled 3D Physical Card */}
          <div
            className="relative w-full h-full rounded-xl overflow-hidden transition-all duration-300 ease-out shadow-2xl"
            style={{
              transform: `rotateX(${18 + tilt.x}deg) rotateY(${-12 + tilt.y}deg) rotateZ(7deg) scale(${isHovered ? 1.03 : 1})`,
              transformStyle: "preserve-3d",
              boxShadow: actuallyUnlocked
                ? "0 25px 50px -12px rgba(245, 158, 11, 0.4), 0 0 0 1px rgba(245, 158, 11, 0.4)"
                : "0 20px 45px -15px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(255, 255, 255, 0.15)",
            }}
          >
            {/* Unlocked Card Image (Clean titanium card) */}
            <img
              src="/ooma-vip-card-unlocked.png"
              alt="OOMA LABS VIP Card (Clean)"
              className="absolute inset-0 w-full h-full object-cover object-center rounded-xl transition-opacity duration-700 ease-in-out"
              style={{
                opacity: actuallyUnlocked ? 1 : 0,
              }}
            />

            {/* Locked Card Image (Golden Gift Ribbon wrapped) */}
            <img
              src="/ooma-vip-card-ribbon.png"
              alt="OOMA LABS VIP Card (Ribbon Wrapped)"
              className="absolute inset-0 w-full h-full object-cover object-center rounded-xl transition-all duration-700 ease-in-out"
              style={{
                opacity: actuallyUnlocked ? 0 : 1,
              }}
            />

            {/* Metallic / Holographic Sheen */}
            <div
              className="absolute inset-0 pointer-events-none rounded-xl opacity-25 mix-blend-overlay"
              style={{
                background: `linear-gradient(${120 + tilt.y * 3}deg, rgba(255,255,255,0) 20%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 80%)`,
              }}
            />

            {/* Top Ribbon Status Badge */}
            <div className="absolute top-2 right-2 z-10 pointer-events-none">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wide uppercase bg-black/70 text-amber-300 border border-amber-500/40 backdrop-blur-md">
                <Gift className="w-2.5 h-2.5 text-amber-400" />
                {actuallyUnlocked ? "Unlocked" : `${verifiedReferrals}/${requiredReferrals} Verified`}
              </span>
            </div>

            {/* Cardholder Pill */}
            <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none flex items-center gap-1">
              <span className="text-[8px] font-mono tracking-wider uppercase text-amber-200/90 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded border border-amber-500/30">
                {clientName}
              </span>
              <span className="text-[8px] font-mono text-zinc-300/80 bg-black/60 backdrop-blur-md px-1 py-0.5 rounded border border-zinc-700/40">
                •••• {creditAmountINR}
              </span>
            </div>
          </div>
        </div>

        {/* Milestone Indicator Under Card */}
        <div className="mt-3 flex items-center gap-2 bg-zinc-950/80 px-3 py-1 rounded-full border border-zinc-900 text-[10px] sm:text-[11px] text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-[#32D74B]" />
          <span>
            {verifiedReferrals} of {requiredReferrals} verified ({progressPercent}%)
          </span>
          <span className="text-zinc-700">•</span>
          <span className="text-amber-400 font-bold">{formatINR(creditAmountINR)} Credit</span>
        </div>
      </div>

      {/* BOTTOM CONTAINER: Skip & Get Started Buttons (Matches reference image 1:1) */}
      <div className="w-full max-w-xs sm:max-w-sm mx-auto flex items-center gap-3 pt-1 pb-1">
        {/* 1. Skip Button: Soft Translucent Pill */}
        <button
          type="button"
          onClick={onSkip || onGetStarted}
          className="flex-1 bg-zinc-900/85 hover:bg-zinc-800 active:scale-[0.98] text-zinc-300 font-bold text-xs sm:text-sm py-3 px-5 rounded-full border border-zinc-800 transition-all flex items-center justify-center cursor-pointer shadow-sm"
        >
          Skip
        </button>

        {/* 2. Get Started Button: Deep Slate Navy Filled Pill */}
        <button
          type="button"
          onClick={onGetStarted}
          className="flex-1 bg-[#243348] hover:bg-[#2c3e56] active:scale-[0.98] text-white font-extrabold text-xs sm:text-sm py-3 px-5 rounded-full shadow-lg transition-all flex items-center justify-center cursor-pointer border border-blue-900/40"
        >
          Get Started
        </button>
      </div>
    </div>
  );
};

export default OomaCardShowcaseView;
