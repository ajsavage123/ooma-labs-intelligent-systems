import React from "react";
import { motion } from "framer-motion";

/**
 * 3 Overlapping Colorful Avatars Component (Apple Fitness Sharing inspired)
 */
export const AppleFitnessFriendsAvatars: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* 1. Left Avatar: Purple Circle */}
      <motion.div
        initial={{ opacity: 0, scale: 0.35, y: 24, x: 10 }}
        animate={{ opacity: 1, scale: 1, y: -4, x: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 20, delay: 0.08 }}
        className="relative -mr-5 sm:-mr-7 z-10 hover:scale-105 transition-transform duration-300"
      >
        <svg
          viewBox="0 0 100 100"
          className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_8px_16px_rgba(155,81,224,0.35)]"
        >
          <circle cx="50" cy="50" r="48" fill="#9B51E0" />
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
          <ellipse cx="50" cy="55" rx="22" ry="24" fill="#C58C68" />
          <path d="M37 45 Q43 43 46 45" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M54 45 Q57 43 63 45" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M38 50 Q42 53 45 50" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M55 50 Q58 53 62 50" stroke="#1F2937" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="41" cy="50" r="8" fill="none" stroke="#F3E8FF" strokeWidth="2" />
          <circle cx="59" cy="50" r="8" fill="none" stroke="#F3E8FF" strokeWidth="2" />
          <line x1="49" y1="50" x2="51" y2="50" stroke="#F3E8FF" strokeWidth="2" />
          <path d="M49 53 Q50 57 48 57" stroke="#A76846" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M44 65 Q50 71 56 65" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" fill="#FFFFFF" />
        </svg>
      </motion.div>

      {/* 2. Center Avatar: Gold/Yellow Circle with Cycling Helmet & Mirrored Shades */}
      <motion.div
        initial={{ opacity: 0, scale: 0.35, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 20, delay: 0.22 }}
        className="relative z-20 hover:scale-105 transition-transform duration-300"
      >
        <svg
          viewBox="0 0 110 110"
          className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_12px_24px_rgba(255,204,0,0.4)]"
        >
          <circle cx="55" cy="55" r="52" fill="#FFCC00" />
          <ellipse cx="55" cy="62" rx="24" ry="26" fill="#8D5524" />
          <path
            d="M34 60 C34 78 42 86 55 86 C68 86 76 78 76 60 C73 66 69 70 65 72 C60 74 50 74 45 72 C41 70 37 66 34 60 Z"
            fill="#18181B"
          />
          <path d="M48 71 Q55 77 62 71" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <defs>
            <linearGradient id="shadesGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <path
            d="M35 50 C36 44 48 44 55 46 C62 44 74 44 75 50 C76 57 66 60 55 59 C44 60 34 57 35 50 Z"
            fill="url(#shadesGradient)"
            stroke="#0C4A6E"
            strokeWidth="1.5"
          />
          <path d="M39 48 Q46 47 48 53" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
          <path d="M58 48 Q65 47 67 53" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
          <path
            d="M30 46 C31 28 41 20 55 20 C69 20 79 28 80 46 C77 43 72 41 66 40 C61 39 49 39 44 40 C38 41 33 43 30 46 Z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth="2"
          />
          <path d="M43 25 C45 32 46 38 46 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M55 22 C55 30 55 37 55 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M67 25 C65 32 64 38 64 41" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </motion.div>

      {/* 3. Right Avatar: Red/Coral Circle with Cap & Glasses */}
      <motion.div
        initial={{ opacity: 0, scale: 0.35, y: 24, x: -10 }}
        animate={{ opacity: 1, scale: 1, y: -4, x: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 20, delay: 0.36 }}
        className="relative -ml-5 sm:-ml-7 z-10 hover:scale-105 transition-transform duration-300"
      >
        <svg
          viewBox="0 0 100 100"
          className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_8px_16px_rgba(255,59,48,0.35)]"
        >
          <circle cx="50" cy="50" r="48" fill="#FF3B30" />
          <path
            d="M27 48 C28 32 38 25 50 25 C62 25 72 32 73 48 C69 46 61 45 50 45 C39 45 31 46 27 48 Z"
            fill="#B91C1C"
            stroke="#991B1B"
            strokeWidth="1.5"
          />
          <rect x="33" y="32" width="15" height="9" rx="3" fill="#1F2937" stroke="#4B5563" strokeWidth="1" />
          <rect x="52" y="32" width="15" height="9" rx="3" fill="#1F2937" stroke="#4B5563" strokeWidth="1" />
          <line x1="48" y1="36" x2="52" y2="36" stroke="#9CA3AF" strokeWidth="1.5" />
          <ellipse cx="50" cy="57" rx="22" ry="24" fill="#A66A48" />
          <circle cx="41" cy="53" r="2.5" fill="#18181B" />
          <circle cx="59" cy="53" r="2.5" fill="#18181B" />
          <circle cx="42" cy="52" r="0.8" fill="#FFFFFF" />
          <circle cx="60" cy="52" r="0.8" fill="#FFFFFF" />
          <path d="M50 56 Q51 60 48 60" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M43 65 C43 72 57 72 57 65 Z" fill="#FFFFFF" stroke="#451A03" strokeWidth="1.5" />
        </svg>
      </motion.div>
    </div>
  );
};

export default AppleFitnessFriendsAvatars;
