import React from "react";
import { Users, Copy, Check, Gift, CreditCard, ChevronLeft, MessageSquare } from "lucide-react";
import { formatINR } from "../../context/ClientPortalContext";

interface AppleFitnessSharingViewProps {
  verifiedReferrals: number;
  requiredReferrals: number;
  creditAmountINR: number;
  referralCode: string;
  referralPercent: number;
  isCardUnlocked: boolean;
  clientName?: string;
  companyName?: string;
  onOpenInviteModal: () => void;
  onOpenHowModal: () => void;
  onOpenTermsModal?: () => void;
  onApplyCredit: () => void;
  handleCopyReferral: () => void;
  copiedLink: boolean;
  onBackToCard?: () => void;
}

/**
 * 3 Overlapping Colorful Avatars Component
 * Gives that warm, friendly peer-to-peer / partner network sharing feel
 */
export const AppleFitnessFriendsAvatars: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* 1. Left Avatar: Purple Circle */}
      <div className="relative -mr-5 sm:-mr-7 z-10 transform -translate-y-1 hover:scale-105 transition-transform duration-300">
        <svg
          viewBox="0 0 100 100"
          className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_8px_16px_rgba(155,81,224,0.35)]"
        >
          {/* Base Purple Circle */}
          <circle cx="50" cy="50" r="48" fill="#9B51E0" />

          {/* Hair: Voluminous Curly Silver/Grey Afro */}
          <g fill="#D1D5DB">
            <circle cx="28" cy="34" r="10" />
            <circle cx="24" cy="45" r="9" />
            <circle cx="26" cy="56" r="8" />
            <circle cx="36" cy="25" r="10" />
            <circle cx="48" cy="22" r="11" />
            <circle cx="62" cy="24" r="10" />
            <circle cx="72" cy="33" r="10" />
            <circle cx="76" cy="45" r="9" />
            <circle cx="74" cy="56" r="8" />
            <circle cx="40" cy="30" r="8" fill="#E5E7EB" />
            <circle cx="58" cy="29" r="8" fill="#E5E7EB" />
          </g>

          {/* Face Base */}
          <ellipse cx="50" cy="55" rx="22" ry="24" fill="#C58C68" />

          {/* Eyebrows */}
          <path d="M37 45 Q43 43 46 45" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M54 45 Q57 43 63 45" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* Smiling Eyes */}
          <path d="M38 50 Q42 53 45 50" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M55 50 Q58 53 62 50" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* Glasses Frame (Purple/Silver Round Spectacles) */}
          <circle cx="41" cy="50" r="8" fill="none" stroke="#F3E8FF" strokeWidth="2" />
          <circle cx="59" cy="50" r="8" fill="none" stroke="#F3E8FF" strokeWidth="2" />
          <line x1="49" y1="50" x2="51" y2="50" stroke="#F3E8FF" strokeWidth="2" />

          {/* Nose */}
          <path d="M49 53 Q50 57 48 57" stroke="#A76846" strokeWidth="1.5" strokeLinecap="round" fill="none" />

          {/* Smile */}
          <path d="M44 65 Q50 71 56 65" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="#FFFFFF" />
        </svg>
      </div>

      {/* 2. Center Avatar: Gold/Yellow Circle with Cycling Helmet & Mirrored Shades */}
      <div className="relative z-20 hover:scale-105 transition-transform duration-300">
        <svg
          viewBox="0 0 110 110"
          className="w-24 h-24 sm:w-30 sm:h-30 drop-shadow-[0_12px_24px_rgba(255,204,0,0.4)]"
        >
          {/* Base Yellow Circle */}
          <circle cx="55" cy="55" r="52" fill="#FFCC00" />

          {/* Face Base */}
          <ellipse cx="55" cy="62" rx="24" ry="26" fill="#8D5524" />

          {/* Beard & Mustache */}
          <path
            d="M34 60 C34 78 42 86 55 86 C68 86 76 78 76 60 C73 66 69 70 65 72 C60 74 50 74 45 72 C41 70 37 66 34 60 Z"
            fill="#18181B"
          />
          {/* Friendly Smile inside beard */}
          <path d="M48 71 Q55 77 62 71" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />

          {/* Mirrored Blue Sports Visor / Sunglasses */}
          <defs>
            <linearGradient id="shadesGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="helmetGroove" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>

          {/* Wraparound Sunglasses */}
          <path
            d="M35 50 C36 44 48 44 55 46 C62 44 74 44 75 50 C76 57 66 60 55 59 C44 60 34 57 35 50 Z"
            fill="url(#shadesGradient)"
            stroke="#0C4A6E"
            strokeWidth="1.5"
          />
          {/* Glare Reflection on Lens */}
          <path d="M39 48 Q46 47 48 53" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
          <path d="M58 48 Q65 47 67 53" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />

          {/* Aerodynamic Yellow Cycling Helmet with Ribbed Grooves */}
          <path
            d="M30 46 C31 28 41 20 55 20 C69 20 79 28 80 46 C77 43 72 41 66 40 C61 39 49 39 44 40 C38 41 33 43 30 46 Z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth="2"
          />
          {/* Helmet Vent Grooves */}
          <path d="M43 25 C45 32 46 38 46 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M55 22 C55 30 55 37 55 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M67 25 C65 32 64 38 64 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* 3. Right Avatar: Red/Coral Circle with Cap & Glasses */}
      <div className="relative -ml-5 sm:-ml-7 z-10 transform -translate-y-1 hover:scale-105 transition-transform duration-300">
        <svg
          viewBox="0 0 100 100"
          className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_8px_16px_rgba(255,59,48,0.35)]"
        >
          {/* Base Coral Red Circle */}
          <circle cx="50" cy="50" r="48" fill="#FF3B30" />

          {/* Red Beanie / Sports Headwear */}
          <path
            d="M27 48 C28 32 38 25 50 25 C62 25 72 32 73 48 C69 46 61 45 50 45 C39 45 31 46 27 48 Z"
            fill="#B91C1C"
            stroke="#991B1B"
            strokeWidth="1.5"
          />

          {/* Sports Goggles on Forehead */}
          <rect x="33" y="32" width="15" height="9" rx="3" fill="#1F2937" stroke="#4B5563" strokeWidth="1" />
          <rect x="52" y="32" width="15" height="9" rx="3" fill="#1F2937" stroke="#4B5563" strokeWidth="1" />
          <line x1="48" y1="36" x2="52" y2="36" stroke="#9CA3AF" strokeWidth="1.5" />

          {/* Face Base */}
          <ellipse cx="50" cy="57" rx="22" ry="24" fill="#A66A48" />

          {/* Friendly Eyes */}
          <circle cx="41" cy="53" r="2.5" fill="#18181B" />
          <circle cx="59" cy="53" r="2.5" fill="#18181B" />
          {/* Eye light reflections */}
          <circle cx="42" cy="52" r="0.8" fill="#FFFFFF" />
          <circle cx="60" cy="52" r="0.8" fill="#FFFFFF" />

          {/* Nose */}
          <path d="M50 56 Q51 60 48 60" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" fill="none" />

          {/* Open Joyful Smile with Teeth */}
          <path d="M43 65 C43 72 57 72 57 65 Z" fill="#FFFFFF" stroke="#451A03" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Authentic B2B Client Referral & Partner Rewards View
 * Full-Bleed Edge-to-Edge with ZERO DEAD SPACE
 * Accurate B2B Copy: Refer businesses who want to build an app or website, earn ₹5,000 VIP credit card
 */
export const AppleFitnessSharingView: React.FC<AppleFitnessSharingViewProps> = ({
  verifiedReferrals,
  requiredReferrals,
  creditAmountINR,
  referralCode,
  referralPercent,
  isCardUnlocked,
  clientName = "Client Partner",
  companyName = "Enterprise Partner",
  onOpenInviteModal,
  onOpenHowModal,
  onApplyCredit,
  handleCopyReferral,
  copiedLink,
  onBackToCard,
}) => {
  return (
    <div className="w-full flex-1 min-h-[calc(100vh-120px)] bg-black text-white flex flex-col justify-start items-center text-center px-4 sm:px-6 pt-3 pb-28 relative select-none overflow-y-auto">
      {/* Subtle Ambient Radial Glow */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-b from-[#ffcc00]/15 via-[#ff3b30]/15 to-transparent blur-3xl pointer-events-none rounded-full" />

      {/* TOP SECTION: Avatars + Referral Headline */}
      <div className="w-full max-w-sm mx-auto flex flex-col items-center pt-1">
        {/* Optional back pill to the VIP Card Showcase */}
        {onBackToCard && (
          <button
            type="button"
            onClick={onBackToCard}
            className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 hover:text-white px-3 py-1 rounded-full bg-zinc-900/90 border border-zinc-800 transition-colors cursor-pointer active:scale-95"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-zinc-400" />
            <span>View VIP Card Showcase</span>
          </button>
        )}

        {/* 1. TOP ILLUSTRATION: 3 Overlapping Colorful Avatars */}
        <div className="pb-1">
          <AppleFitnessFriendsAvatars />
        </div>

        {/* 2. TITLE: Refer Your Friends */}
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-3 font-sans">
          Refer Your Friends
        </h1>

        {/* 3. TWO-SIDED REFERRAL COPY: Refer friends building an app or website */}
        <p className="text-[#8E8E93] text-sm sm:text-[15px] font-normal leading-relaxed max-w-sm mx-auto mt-2">
          Refer your friends who want to build an app or website. You and your friends can both earn — they get an instant fee waiver on their project, and you earn ₹5,000 in milestone credits.
        </p>
      </div>

      {/* CENTER REWARD ASSET: OOMA VIP CARD PREVIEW (ZERO DEAD SPACE) */}
      <div
        onClick={onBackToCard}
        className="w-full max-w-xs sm:max-w-sm mx-auto my-4 cursor-pointer group transition-transform"
        title="Click to view 3D VIP Card Showcase"
      >
        <div className="relative w-full aspect-[961/569] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group-hover:scale-[1.02] transition-transform duration-300">
          <img
            src={isCardUnlocked ? "/ooma-vip-card-unlocked.png" : "/ooma-vip-card-ribbon.png"}
            alt="OOMA LABS VIP Partner Credit Card"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end p-3 justify-between">
            <span className="text-[10px] font-mono font-bold text-amber-300 bg-black/70 px-2 py-0.5 rounded backdrop-blur-md border border-amber-500/30">
              {isCardUnlocked ? "✓ 100% UNLOCKED" : `Gift Ribbon Tied • ${verifiedReferrals}/${requiredReferrals} Verified`}
            </span>
            <span className="text-[10px] text-zinc-300 flex items-center gap-1 bg-black/70 px-2 py-0.5 rounded backdrop-blur-md">
              <CreditCard className="w-3 h-3 text-amber-400" />
              <span>3D Card View</span>
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Disclosure + Primary CTA Button + Quick Actions */}
      <div className="w-full max-w-xs sm:max-w-sm mx-auto flex flex-col items-center space-y-3.5">
        {/* 4. VERIFIED CLIENT GOVERNANCE DISCLOSURE */}
        <div className="w-full text-left flex items-start gap-3 bg-zinc-950/80 p-3.5 rounded-2xl border border-zinc-900/90 shadow-sm">
          <div className="w-5 h-5 shrink-0 text-[#30D158] flex items-center justify-center mt-0.5">
            <Users className="w-4 h-4 text-[#30D158]" />
          </div>
          <div className="text-[11px] leading-snug text-[#8E8E93]">
            <span>
              When your friend builds their app or website with OOMA LABS, their welcome discount is applied immediately and your ₹5,000 credit unlocks on your invoices once verified.{" "}
            </span>
            <button
              type="button"
              onClick={onOpenHowModal}
              className="text-[#30D158] hover:underline font-medium inline-block mt-0.5 cursor-pointer"
            >
              See how you and your friends earn...
            </button>
          </div>
        </div>

        {/* 5. PRIMARY ACTION BUTTON: Neon Lime Pill */}
        <button
          type="button"
          onClick={onOpenInviteModal}
          className="w-full bg-[#32D74B] hover:bg-[#2bd144] active:scale-[0.98] text-black font-extrabold text-base py-3.5 px-6 rounded-full shadow-lg shadow-[#32d74b]/30 transition-all flex items-center justify-center cursor-pointer"
        >
          Refer Your Friends
        </button>

        {/* 6. SECONDARY ACTIONS: Quick Copy & WhatsApp Share */}
        <div className="flex items-center justify-center gap-3 pt-1 w-full flex-wrap">
          <button
            type="button"
            onClick={handleCopyReferral}
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 px-3 rounded-full hover:bg-zinc-900"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? "Link Copied!" : `Copy Code (${referralCode})`}</span>
          </button>

          <span className="text-zinc-700 text-xs">•</span>

          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
              `Namaste! We are building our software with OOMA LABS Intelligent Systems. Use my VIP partner referral code ${referralCode} to unlock ₹5,000 credit and 20% milestone savings on your software build: https://oomalabs.com/free-quotation?ref=${referralCode}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[#25D366] hover:text-[#20ba59] flex items-center gap-1 transition-colors cursor-pointer py-1.5 px-3 rounded-full hover:bg-zinc-900"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>

          {onBackToCard && (
            <>
              <span className="text-zinc-700 text-xs">•</span>
              <button
                type="button"
                onClick={onBackToCard}
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer py-1.5 px-2.5 rounded-full hover:bg-zinc-900"
              >
                <CreditCard className="w-3 h-3" />
                <span>VIP Card</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppleFitnessSharingView;
