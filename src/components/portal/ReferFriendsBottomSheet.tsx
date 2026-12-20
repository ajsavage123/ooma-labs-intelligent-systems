import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";

interface ReferFriendsBottomSheetProps {
  open: boolean;
  onClose: () => void;
  verifiedReferrals: number;
  requiredReferrals: number;
  referralUrl: string;
  referralCode: string;
  copiedLink: boolean;
  onCopyInvite: () => void;
  onFallbackShare: () => void;
}

export const ReferFriendsBottomSheet: React.FC<ReferFriendsBottomSheetProps> = ({
  open,
  onClose,
  verifiedReferrals,
  requiredReferrals,
  referralUrl,
  referralCode,
  copiedLink,
  onCopyInvite,
  onFallbackShare,
}) => {
  const invitesLeft = Math.max(0, requiredReferrals - verifiedReferrals);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleShare = async () => {
    const shareData = {
      title: "Invite to Oomalabs",
      text: `Build with Oomalabs — use my invite code ${referralCode || "OOMALABS"} to get started.`,
      url: referralUrl,
    };
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }
    onClose();
    onFallbackShare();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Invite to Oomalabs"
        >
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
          />

          {/* Half-screen bottom sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) {
                onClose();
              }
            }}
            className="relative z-10 w-full max-w-[440px] max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-t-[30px] bg-[#141416] border-t border-x border-white/[0.08] px-5 sm:px-6 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-[0_-20px_60px_rgba(0,0,0,0.75)] flex flex-col items-center text-center"
          >
            {/* Subtle drag grab handle */}
            <div className="w-10 h-1 rounded-full bg-white/20 mb-3.5 sm:mb-4 cursor-grab active:cursor-grabbing touch-none shrink-0" />

            {/* Top centered header */}
            <h2 className="text-[15px] font-semibold text-white tracking-tight">
              Invite to Oomalabs
            </h2>

            {/* Center dual overlapping notched ticket graphic */}
            <div className="relative w-52 h-36 sm:w-60 sm:h-44 my-3 sm:my-4 flex items-center justify-center select-none pointer-events-none scale-90 sm:scale-100">
              {/* Soft ambient blue-purple glow behind tickets */}
              <div
                className="absolute w-40 h-28 rounded-full blur-[34px] opacity-35"
                style={{
                  background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 55%, #ec4899 100%)",
                }}
              />

              {/* Left blue-to-violet-to-pink notched pass */}
              <svg
                viewBox="0 0 120 120"
                className="w-[116px] h-[116px] -rotate-[14deg] -translate-x-8 translate-y-4 drop-shadow-[0_14px_24px_rgba(59,130,246,0.35)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="oomaInviteGrad" x1="10%" y1="0%" x2="90%" y2="100%">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="48%" stopColor="#7C6EF8" />
                    <stop offset="85%" stopColor="#B88CFF" />
                    <stop offset="100%" stopColor="#E4A0E8" />
                  </linearGradient>
                  <pattern id="oomaInvitePattern" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
                    <circle cx="9" cy="9" r="6" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                  </pattern>
                  <mask id="oomaLeftNotchMask">
                    <rect x="0" y="0" width="120" height="120" rx="28" fill="white" />
                    <circle cx="60" cy="0" r="11" fill="black" />
                    <circle cx="60" cy="120" r="11" fill="black" />
                  </mask>
                </defs>
                <g mask="url(#oomaLeftNotchMask)">
                  <rect x="0" y="0" width="120" height="120" rx="28" fill="url(#oomaInviteGrad)" />
                  <rect x="0" y="0" width="120" height="120" rx="28" fill="url(#oomaInvitePattern)" />
                  <line
                    x1="60"
                    y1="14"
                    x2="60"
                    y2="106"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                </g>
                <rect
                  x="0.75"
                  y="0.75"
                  width="118.5"
                  height="118.5"
                  rx="27.25"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.5"
                  mask="url(#oomaLeftNotchMask)"
                />
              </svg>

              {/* Right dark frosted-glass card with crisp white ticket icon */}
              <div className="absolute translate-x-9 -translate-y-4 rotate-[10deg] w-[116px] h-[116px] rounded-[28px] bg-[#2a2a2e]/80 backdrop-blur-xl border border-white/[0.12] shadow-[0_18px_36px_rgba(0,0,0,0.65)] flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-12 h-12 text-white/95"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                  <path d="M13 5v2" />
                  <path d="M13 17v2" />
                  <path d="M13 11v2" />
                </svg>
              </div>
            </div>

            {/* Minimal 2-line caption */}
            <p className="text-[13px] sm:text-[13.5px] leading-[1.45] text-[#9A9AA0] max-w-[285px] sm:max-w-[295px] mb-4 sm:mb-5">
              Oomalabs is best with people you know. Share the love and unlock your Reward credit together.
            </p>

            {/* Single pill stat row */}
            <div className="w-full flex items-center justify-between rounded-[18px] sm:rounded-[20px] bg-white/[0.04] border border-white/[0.05] px-4 sm:px-5 py-3 sm:py-3.5 mb-3.5 sm:mb-4">
              <span className="text-[13px] sm:text-[13.5px] text-[#9A9AA0] font-medium">Invites left</span>
              <span className="text-[14px] text-white font-semibold tabular-nums">{invitesLeft}</span>
            </div>

            {/* Side-by-side action pills */}
            <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onCopyInvite}
                className="min-h-[48px] h-12 rounded-full bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.98] text-white text-[13.5px] sm:text-[14px] font-medium transition-all flex items-center justify-center gap-1.5 touch-manipulation"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <span>Copy invite</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="min-h-[48px] h-12 rounded-full bg-[#D8D8DC] hover:bg-white active:scale-[0.98] text-[#0A0A0C] text-[13.5px] sm:text-[14px] font-semibold transition-all flex items-center justify-center touch-manipulation"
              >
                Share
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ReferFriendsBottomSheet;
