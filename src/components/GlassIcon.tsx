import React, { useId } from "react";

export type GlassIconName =
  // Hero
  | "discovery"
  | "engineering"
  | "resilience"
  // Services
  | "development"
  | "software"
  | "business"
  | "integration"
  | "maintenance"
  | "design"
  | "ai"
  // Vision
  | "global"
  | "human"
  | "response"
  | "innovation"
  // CTA / Contact
  | "whatsapp"
  | "call"
  | "email"
  | "send";

interface GlassIconProps {
  name: GlassIconName;
  size?: number;
  className?: string;
}

/**
 * Frosted glassmorphism + vivid inner glow + rim-light SVG icon system
 * inspired by tactile layered glass iconography.
 */
export const GlassIcon: React.FC<GlassIconProps> = ({
  name,
  size = 56,
  className = "",
}) => {
  const rawId = useId();
  const uid = `gi-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const renderArtwork = () => {
    switch (name) {
      case "human":
        // Overlapping people silhouettes + glowing heart behind (matches ref #1)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-heart`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="55%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
                <stop offset="100%" stopColor="rgba(186,195,255,0.12)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <path d="M12 46c0-9 6-14 14-14s14 5 14 14v2a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-2Z" />
                <circle cx="26" cy="21" r="8" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4.5" />
              </filter>
            </defs>
            {/* Heart behind */}
            <path
              d="M36 22c3-5 11-5 14 1 3 6-2 15-14 23-12-8-17-17-14-23 3-6 11-6 14-1Z"
              fill={`url(#${uid}-heart)`}
            />
            {/* Secondary small person */}
            <circle cx="43" cy="30" r="5" fill="#F472B6" fillOpacity="0.8" stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
            {/* Front frosted person */}
            <g>
              <path
                d="M12 46c0-9 6-14 14-14s14 5 14 14v2a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-2Z"
                fill={`url(#${uid}-glass)`}
              />
              <circle cx="26" cy="21" r="8" fill={`url(#${uid}-glass)`} />
              <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
                <circle cx="38" cy="36" r="14" fill="#FB7185" fillOpacity="0.85" />
                <circle cx="26" cy="48" r="10" fill="#F59E0B" fillOpacity="0.7" />
              </g>
              <path
                d="M12 46c0-9 6-14 14-14s14 5 14 14v2a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-2Z"
                fill="none"
                stroke={`url(#${uid}-rim)`}
                strokeWidth="1.05"
              />
              <circle cx="26" cy="21" r="8" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.05" />
            </g>
          </>
        );

      case "whatsapp":
        // Overlapping frosted chat bubbles with crisp dots (matches ref #5)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="55%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
                <stop offset="100%" stopColor="rgba(167,243,208,0.12)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <path d="M10 31c0-8 7.5-14 17-14s17 6 17 14-7.5 14-17 14c-2.3 0-4.5-.3-6.5-.9L13 48l1.6-6.2C11.7 39.2 10 35.3 10 31Z" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {/* Back bubble */}
            <path
              d="M24 22c0-7 6.5-12 15-12s15 5 15 12c0 3.5-1.5 6.6-4.2 8.8l1.3 5.2-6-3c-1.9.6-4 .9-6.1.9-8.5 0-15-5-15-11.9Z"
              fill={`url(#${uid}-back)`}
            />
            {/* Front frosted bubble */}
            <path
              d="M10 31c0-8 7.5-14 17-14s17 6 17 14-7.5 14-17 14c-2.3 0-4.5-.3-6.5-.9L13 48l1.6-6.2C11.7 39.2 10 35.3 10 31Z"
              fill={`url(#${uid}-glass)`}
            />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="37" cy="24" r="13" fill="#34D399" fillOpacity="0.9" />
              <circle cx="16" cy="40" r="10" fill="#6366F1" fillOpacity="0.55" />
            </g>
            <path
              d="M10 31c0-8 7.5-14 17-14s17 6 17 14-7.5 14-17 14c-2.3 0-4.5-.3-6.5-.9L13 48l1.6-6.2C11.7 39.2 10 35.3 10 31Z"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.1"
            />
            <circle cx="20" cy="31" r="2.4" fill="#fff" />
            <circle cx="27" cy="31" r="2.4" fill="#fff" />
            <circle cx="34" cy="31" r="2.4" fill="#fff" />
          </>
        );

      case "call":
        // Tactile glowing avatar/dial badge (matches ref #2 + #10 energy)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-glow`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="55%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="12" width="40" height="40" rx="14" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5.5" />
              </filter>
            </defs>
            <circle cx="44" cy="18" r="10" fill="#60A5FA" />
            <circle cx="18" cy="46" r="9" fill="#F97316" fillOpacity="0.9" />
            <rect x="12" y="12" width="40" height="40" rx="14" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="44" cy="18" r="15" fill="#60A5FA" fillOpacity="0.9" />
              <circle cx="18" cy="46" r="14" fill="#A855F7" fillOpacity="0.7" />
            </g>
            <rect x="12" y="12" width="40" height="40" rx="14" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path
              d="M25.5 23.5c.8-.8 2.1-.8 2.9 0l2.1 2.1c.7.7.8 1.9.1 2.7l-1.3 1.5c1.2 2.1 2.9 3.8 5 5l1.5-1.3c.8-.7 2-.6 2.7.1l2.1 2.1c.8.8.8 2.1 0 2.9l-1.4 1.4c-1.5 1.5-3.9 1.8-5.9.7-4.7-2.6-8.6-6.5-11.2-11.2-1.1-2-.8-4.4.7-5.9l1.4-1.4Z"
              fill="#fff"
              fillOpacity="0.95"
            />
          </>
        );

      case "email":
        // Overlapping vibrant coral card + frosted mail envelope (matches ref #8)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="60%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="10" y="20" width="38" height="28" rx="8" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <rect x="20" y="14" width="34" height="24" rx="7" transform="rotate(6 37 26)" fill={`url(#${uid}-back)`} />
            <rect x="10" y="20" width="38" height="28" rx="8" fill="rgba(255,255,255,0.25)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="42" cy="24" r="14" fill="#FB7185" fillOpacity="0.9" />
              <circle cx="16" cy="46" r="10" fill="#F59E0B" fillOpacity="0.65" />
            </g>
            <rect x="10" y="20" width="38" height="28" rx="8" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path
              d="M15.5 26.5 29 36l13.5-9.5"
              fill="none"
              stroke="#fff"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case "discovery":
        // Radiant sun/orb behind frosted rounded square (matches ref #2 + #3)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-orb`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="55%" stopColor="#FB923C" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <circle cx="32" cy="36" r="16" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="32" cy="24" r="14" fill={`url(#${uid}-orb)`} />
            <circle cx="32" cy="36" r="16" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="32" cy="22" r="14" fill="#FBBF24" fillOpacity="0.95" />
              <circle cx="22" cy="44" r="10" fill="#F472B6" fillOpacity="0.6" />
            </g>
            <circle cx="32" cy="36" r="16" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M32 29v10M27 34l5-5 5 5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case "engineering":
        // Overlapping frosted window + glowing cyan search/code ring (matches ref #3)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="55%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="18" width="32" height="30" rx="10" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="42" cy="24" r="11" fill={`url(#${uid}-ring)`} />
            <circle cx="17" cy="45" r="7" fill="#FB923C" />
            <rect x="12" y="18" width="32" height="30" rx="10" fill="rgba(255,255,255,0.25)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="40" cy="24" r="13" fill="#38BDF8" fillOpacity="0.9" />
              <circle cx="17" cy="45" r="10" fill="#FB923C" fillOpacity="0.7" />
            </g>
            <rect x="12" y="18" width="32" height="30" rx="10" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <rect x="19" y="26" width="14" height="2.6" rx="1.3" fill="#fff" />
            <rect x="19" y="32" width="18" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.9" />
            <rect x="19" y="38" width="10" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.8" />
          </>
        );

      case "resilience":
        // Vibrant coral shield glow behind frosted shield
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <path d="M32 10 50 18v15c0 11-7.5 18-18 22-10.5-4-18-11-18-22V18l18-8Z" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="42" cy="24" r="12" fill={`url(#${uid}-back)`} />
            <circle cx="22" cy="40" r="10" fill="#8B5CF6" fillOpacity="0.8" />
            <path d="M32 10 50 18v15c0 11-7.5 18-18 22-10.5-4-18-11-18-22V18l18-8Z" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="40" cy="26" r="15" fill="#FB7185" fillOpacity="0.9" />
              <circle cx="22" cy="40" r="13" fill="#6366F1" fillOpacity="0.65" />
            </g>
            <path
              d="M32 10 50 18v15c0 11-7.5 18-18 22-10.5-4-18-11-18-22V18l18-8Z"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.1"
            />
            <path d="M25 32.5 30 37.5l9.5-10" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case "development":
        // Vibrant layered code window with crisp frosted `</>` emblem
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="55%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="9" y="16" width="44" height="32" rx="10" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {/* Glowing tilted backing card + accent orb */}
            <circle cx="48" cy="18" r="10" fill="#38BDF8" />
            <rect
              x="16"
              y="18"
              width="40"
              height="28"
              rx="9"
              transform="rotate(6 36 32)"
              fill={`url(#${uid}-back)`}
            />
            {/* Front frosted window */}
            <rect x="9" y="16" width="44" height="32" rx="10" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="48" cy="20" r="15" fill="#38BDF8" fillOpacity="0.95" />
              <circle cx="14" cy="46" r="14" fill="#6366F1" fillOpacity="0.8" />
              <circle cx="34" cy="44" r="10" fill="#EC4899" fillOpacity="0.45" />
            </g>
            <rect
              x="9"
              y="16"
              width="44"
              height="32"
              rx="10"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.15"
            />
            {/* Crisp white `</>` code glyph */}
            <path
              d="M24.5 26 18.5 32l6 6M37.5 26l6 6-6 6M32.5 24.5l-3.2 15"
              fill="none"
              stroke="#fff"
              strokeWidth="2.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case "software":
        // Frosted dashboard / ERP app layout (mini sidebar + live metric tiles)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="55%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="9" y="15" width="46" height="34" rx="10" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {/* Glowing backing panel */}
            <circle cx="46" cy="18" r="10" fill="#34D399" />
            <rect
              x="16"
              y="19"
              width="39"
              height="29"
              rx="9"
              transform="rotate(5 35 33)"
              fill={`url(#${uid}-back)`}
            />
            {/* Front frosted dashboard glass */}
            <rect x="9" y="15" width="46" height="34" rx="10" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="46" cy="20" r="16" fill="#34D399" fillOpacity="0.92" />
              <circle cx="14" cy="46" r="15" fill="#3B82F6" fillOpacity="0.8" />
            </g>
            <rect
              x="9"
              y="15"
              width="46"
              height="34"
              rx="10"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.15"
            />
            {/* Crisp white dashboard blocks */}
            <rect x="15" y="21" width="9" height="22" rx="3" fill="#fff" fillOpacity="0.9" />
            <rect x="28" y="21" width="21" height="10" rx="3" fill="#fff" fillOpacity="0.95" />
            <rect x="28" y="34" width="9" height="9" rx="2.5" fill="#fff" fillOpacity="0.8" />
            <rect x="40" y="34" width="9" height="9" rx="2.5" fill="#fff" fillOpacity="0.9" />
          </>
        );

      case "business":
        // Vibrant frosted rising growth bars + trend arrow (MVP / SaaS / Scale)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FACC15" />
                <stop offset="55%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="11" y="15" width="42" height="36" rx="11" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {/* Glowing sun orb behind top-right + tilted warm card */}
            <circle cx="46" cy="18" r="11" fill="#FACC15" />
            <rect
              x="16"
              y="18"
              width="38"
              height="32"
              rx="10"
              transform="rotate(-5 35 34)"
              fill={`url(#${uid}-back)`}
            />
            {/* Front frosted tile */}
            <rect x="11" y="15" width="42" height="36" rx="11" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="46" cy="18" r="15" fill="#FACC15" fillOpacity="0.92" />
              <circle cx="16" cy="48" r="15" fill="#EC4899" fillOpacity="0.75" />
            </g>
            <rect
              x="11"
              y="15"
              width="42"
              height="36"
              rx="11"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.15"
            />
            {/* Rising white bar chart + upward arrow */}
            <rect x="19" y="34" width="5.5" height="10" rx="2.2" fill="#fff" fillOpacity="0.78" />
            <rect x="29.2" y="29" width="5.5" height="15" rx="2.2" fill="#fff" fillOpacity="0.9" />
            <rect x="39.5" y="23" width="5.5" height="21" rx="2.2" fill="#fff" />
            <path
              d="M19 28.5 31 21.5l12-2.5M38.5 16.8l5 2.2-2.2 5"
              fill="none"
              stroke="#fff"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case "integration":
        // Interlocking frosted chain / API connector nodes
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="50%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="16" width="40" height="32" rx="12" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {/* Glowing endpoint orbs (API nodes) */}
            <circle cx="15" cy="22" r="9" fill="#34D399" />
            <circle cx="49" cy="42" r="10" fill={`url(#${uid}-back)`} />
            <circle cx="47" cy="18" r="6" fill="#FACC15" />
            {/* Front frosted capsule glass */}
            <rect x="12" y="16" width="40" height="32" rx="12" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="14" cy="22" r="12" fill="#34D399" fillOpacity="0.88" />
              <circle cx="48" cy="42" r="14" fill="#FB7185" fillOpacity="0.92" />
              <circle cx="46" cy="18" r="9" fill="#FACC15" fillOpacity="0.6" />
            </g>
            <rect
              x="12"
              y="16"
              width="40"
              height="32"
              rx="12"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.15"
            />
            {/* Crisp white interlocking link glyph */}
            <path
              d="M27.5 36.5 24 40a5.5 5.5 0 0 1-7.8-7.8l3.5-3.5a5.5 5.5 0 0 1 7.8 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M36.5 27.5 40 24a5.5 5.5 0 0 1 7.8 7.8l-3.5 3.5a5.5 5.5 0 0 1-7.8 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M27 37 37 27"
              fill="none"
              stroke="#fff"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </>
        );

      case "maintenance":
        // Tactile circular clock/gear orb with 4 glowing dot nodes (matches ref #10!)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <circle cx="32" cy="32" r="18" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" />
              </filter>
            </defs>
            <circle cx="32" cy="13" r="4.5" fill="#FACC15" />
            <circle cx="51" cy="32" r="4.5" fill="#F97316" />
            <circle cx="32" cy="51" r="4.5" fill="#EC4899" />
            <circle cx="13" cy="32" r="4.5" fill="#2DD4BF" />
            <circle cx="32" cy="32" r="18" fill="rgba(255,255,255,0.2)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="32" cy="14" r="9" fill="#FACC15" fillOpacity="0.6" />
              <circle cx="50" cy="32" r="9" fill="#F97316" fillOpacity="0.6" />
              <circle cx="32" cy="50" r="9" fill="#EC4899" fillOpacity="0.65" />
              <circle cx="14" cy="32" r="9" fill="#2DD4BF" fillOpacity="0.6" />
            </g>
            <circle cx="32" cy="32" r="18" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M26 28l6 5 9-7" fill="none" stroke="#FB7185" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case "design":
        // Sun + twin mountain peaks glass tile (matches ref #4!)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-sun`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <path d="M10 46 28 18 46 46Z" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4.5" />
              </filter>
            </defs>
            <circle cx="24" cy="23" r="10" fill={`url(#${uid}-sun)`} />
            <path d="M36 46 46 26 56 46Z" fill="#38BDF8" fillOpacity="0.85" />
            <path d="M10 46 28 18 46 46Z" fill="rgba(255,255,255,0.24)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="22" cy="24" r="12" fill="#EC4899" fillOpacity="0.85" />
              <circle cx="44" cy="40" r="11" fill="#38BDF8" fillOpacity="0.8" />
            </g>
            <path d="M10 46 28 18 46 46Z" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
          </>
        );

      case "ai":
        // Vibrant magenta/orange profile-card + frosted glass panel (matches ref #9!)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#D946EF" />
                <stop offset="55%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#FB923C" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.2)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="16" width="40" height="32" rx="11" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="42" cy="28" r="12" fill={`url(#${uid}-back)`} />
            <circle cx="20" cy="42" r="10" fill="#A855F7" />
            <rect x="12" y="16" width="40" height="32" rx="11" fill="rgba(255,255,255,0.24)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="42" cy="28" r="15" fill="#EC4899" fillOpacity="0.9" />
              <circle cx="20" cy="42" r="13" fill="#FB923C" fillOpacity="0.65" />
            </g>
            <rect x="12" y="16" width="40" height="32" rx="11" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M32 21c.8 5.2 2.8 7.2 8 8-5.2.8-7.2 2.8-8 8-.8-5.2-2.8-7.2-8-8 5.2-.8 7.2-2.8 8-8Z" fill="#fff" />
          </>
        );

      case "global":
        // Cyan/indigo frosted location orb with glowing base (matches ref #11!)
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-base`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#EC4899" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.35" />
              </radialGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <path d="M32 10c-9 0-16 6.8-16 15.2 0 11 16 25 16 25s16-14 16-25C48 16.8 41 10 32 10Z" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <ellipse cx="32" cy="49" rx="18" ry="6.5" fill={`url(#${uid}-base)`} />
            <path d="M32 10c-9 0-16 6.8-16 15.2 0 11 16 25 16 25s16-14 16-25C48 16.8 41 10 32 10Z" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="32" cy="48" r="14" fill="#FB7185" fillOpacity="0.85" />
              <circle cx="24" cy="18" r="10" fill="#38BDF8" fillOpacity="0.65" />
            </g>
            <path
              d="M32 10c-9 0-16 6.8-16 15.2 0 11 16 25 16 25s16-14 16-25C48 16.8 41 10 32 10Z"
              fill="none"
              stroke={`url(#${uid}-rim)`}
              strokeWidth="1.1"
            />
            <circle cx="32" cy="25" r="6" fill="#0d0d10" fillOpacity="0.35" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.2" />
          </>
        );

      case "response":
        // Vibrant amber/cyan pulse tile (matches ref #12 palette)
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="16" width="40" height="32" rx="11" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <rect x="18" y="22" width="36" height="28" rx="10" fill={`url(#${uid}-back)`} />
            <rect x="12" y="16" width="40" height="32" rx="11" fill="rgba(255,255,255,0.24)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="20" cy="44" r="14" fill="#FACC15" fillOpacity="0.85" />
              <circle cx="44" cy="24" r="13" fill="#38BDF8" fillOpacity="0.8" />
            </g>
            <rect x="12" y="16" width="40" height="32" rx="11" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M18 33h6l4-9 6 16 4-7h8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case "innovation":
        // Vibrant emerald/cyan/violet launch tile
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-back`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="55%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#818CF8" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <circle cx="32" cy="32" r="18" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="40" cy="22" r="12" fill={`url(#${uid}-back)`} />
            <circle cx="20" cy="44" r="9" fill="#FB923C" />
            <circle cx="32" cy="32" r="18" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="40" cy="22" r="14" fill="#34D399" fillOpacity="0.9" />
              <circle cx="20" cy="44" r="12" fill="#FB923C" fillOpacity="0.7" />
            </g>
            <circle cx="32" cy="32" r="18" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M32 19c4 3.5 6.5 9.5 6.5 14.5L32 39l-6.5-5.5C25.5 28.5 28 22.5 32 19Z" fill="#fff" fillOpacity="0.95" />
            <circle cx="32" cy="29" r="2.2" fill="#10B981" />
          </>
        );

      case "send":
        // Compact frosted send tile for contact form header
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.18)" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="12" width="40" height="40" rx="13" />
              </clipPath>
              <filter id={`${uid}-blur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            <circle cx="42" cy="22" r="11" fill="#34D399" />
            <circle cx="20" cy="44" r="10" fill="#38BDF8" />
            <rect x="12" y="12" width="40" height="40" rx="13" fill="rgba(255,255,255,0.22)" />
            <g clipPath={`url(#${uid}-clip)`} filter={`url(#${uid}-blur)`}>
              <circle cx="42" cy="22" r="13" fill="#34D399" fillOpacity="0.9" />
              <circle cx="20" cy="44" r="12" fill="#38BDF8" fillOpacity="0.8" />
            </g>
            <rect x="12" y="12" width="40" height="40" rx="13" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.1" />
            <path d="M21 32 42 22 35 42l-5-7-9-3Z" fill="#fff" fillOpacity="0.95" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 select-none ${className}`}
    >
      {renderArtwork()}
    </svg>
  );
};

export default GlassIcon;
