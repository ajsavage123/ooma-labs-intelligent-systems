import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Rocket, BookOpen, Menu, X, ArrowRight, Instagram, Twitter, Linkedin, Mail } from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface NavbarProps {
  onOpenPartner: () => void;
}

const Navbar = ({ onOpenPartner }: NavbarProps) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showWave, setShowWave] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const { state, dispatch } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const t = window.setTimeout(() => setShowWave(true), 700);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!showPopup) return;
    const t = window.setTimeout(() => setShowPopup(false), 6500);
    return () => window.clearTimeout(t);
  }, [showPopup]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent scrolling when menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [menuOpen]);

  const handleLoginLogout = () => {
    navigate("/portal/login");
  };

  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Client Portal', href: '/portal', isSpecial: true },
    { label: 'Services', href: '#services' },
    { label: 'Portfolio', href: '#portfolio' },
    { label: 'Vision', href: '#vision' },
    { label: 'About', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Contact Us', href: '#connect' },
    { label: 'Terms & Conditions', href: '/terms-of-service' },
  ];

  return (
    <>
      <motion.nav
        aria-label="Main navigation"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className={`fixed top-0 left-0 right-0 z-[60] transition-all duration-500 ${scrolled || menuOpen ? "py-2 backdrop-blur-2xl bg-[#050505]/90 border-b border-white/10" : "py-4 md:py-4"}`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          {/* Logo */}
          <a href="/" aria-label="Ooma Labs" className="flex items-center gap-2 group shrink-0 relative z-[70]">
            <div className="relative w-6 h-6 sm:w-8 md:w-7 sm:h-8 md:h-7 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full group-hover:scale-110 transition-transform duration-300 fill-none stroke-[#FFD700] stroke-[5]" style={{ strokeLinecap: "round" }}>
                <path d="M 35 15 A 40 40 0 1 1 20 35" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-base md:text-sm font-display tracking-[0.2em] sm:tracking-[0.3em] font-black text-white uppercase leading-none">OOMA LABS</span>
              <span className="font-serif italic text-[11px] sm:text-xs tracking-[0.06em] text-white/70 font-normal mt-0.5 hidden sm:block leading-none">Intelligent Systems</span>
            </div>
          </a>

          {/* Right Side Buttons */}
          <div className="flex items-center gap-3 sm:gap-6 relative z-[70]">
            {/* Client Portal / Account */}
            <div className="relative shrink-0">
              <Link
                to="/portal"
                className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full hover:bg-white/10 transition-colors"
                aria-label="Client Portal - Sign in or get started"
                title="Client Portal"
              >
                <span className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-7 h-7 sm:w-8 sm:h-8 text-white overflow-visible"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {/* waving arm - pops out from shoulder */}
                    <motion.g
                      style={{ originX: "8.6px", originY: "14.6px" }}
                      initial={{ opacity: 0, rotate: 0 }}
                      animate={
                        showWave
                          ? { opacity: [0, 1, 1, 1, 1, 0], rotate: [0, -22, 14, -18, 10, -4, 0] }
                          : { opacity: 0, rotate: 0 }
                      }
                      transition={
                        showWave
                          ? { duration: 1.25, ease: "easeInOut" }
                          : { duration: 0 }
                      }
                      onAnimationComplete={() => {
                        if (showWave) {
                          setShowWave(false);
                          setShowPopup(true);
                        }
                      }}
                    >
                      {/* arm */}
                      <line x1="8.6" y1="14.6" x2="5.9" y2="12.0" strokeWidth="1.9" stroke="currentColor" />
                      {/* palm */}
                      <rect x="4.35" y="10.15" width="2.8" height="2.4" rx="1.2" fill="currentColor" stroke="none" />
                      {/* fingers */}
                      <rect x="4.5" y="8.75" width="0.78" height="1.8" rx="0.39" fill="currentColor" stroke="none" />
                      <rect x="5.32" y="8.55" width="0.78" height="2.0" rx="0.39" fill="currentColor" stroke="none" />
                      <rect x="6.14" y="8.85" width="0.74" height="1.7" rx="0.37" fill="currentColor" stroke="none" />
                      {/* thumb */}
                      <rect x="6.55" y="10.0" width="0.72" height="1.4" rx="0.36" fill="currentColor" stroke="none" transform="rotate(38 6.91 10.7)" />
                    </motion.g>
                    {/* person silhouette */}
                    <circle cx="13.4" cy="7.8" r="3.2" />
                    <path d="M8.2 18.8v-2.7c0-1.55 1.25-2.8 2.8-2.8h4.8c1.55 0 2.8 1.25 2.8 2.8v2.7" />
                  </svg>
                </span>
              </Link>

              <AnimatePresence>
                {showPopup && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-full right-0 mt-2 w-max max-w-[220px] sm:max-w-[240px] z-[80] pointer-events-none"
                  >
                    <div className="relative rounded-xl bg-white text-[#0b0b0f] shadow-[0_12px_30px_rgba(0,0,0,0.35)] border border-black/5 px-3.5 py-2.5">
                      <div className="absolute -top-1.5 right-4 w-3 h-3 bg-white rotate-45 border-l border-t border-black/5" />
                      <p className="text-[12px] sm:text-[13px] font-bold leading-tight">Client Portal</p>
                      <p className="text-[11px] sm:text-[12px] text-slate-600 leading-snug mt-0.5">
                        Get started here
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className="group flex items-center gap-4 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-all active:scale-95 shadow-xl"
            >
              <span className="text-xs font-black tracking-[0.2em] uppercase text-white/70 hidden sm:block">
                {menuOpen ? 'Close' : 'Menu'}
              </span>
              <div className="relative w-5 h-5 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {menuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X className="w-5 h-5 text-white" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu className="w-5 h-5 text-white" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Full Screen Menu Overlay / Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Backdrop for Mobile/Desktop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-[50] bg-black/60 backdrop-blur-sm lg:hidden"
            />
            
            <motion.div
              id="site-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              initial={window.innerWidth < 1024 ? { y: '100%' } : { opacity: 0 }}
              animate={window.innerWidth < 1024 ? { y: 0 } : { opacity: 1 }}
              exit={window.innerWidth < 1024 ? { y: '100%' } : { opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200, duration: 0.4 }}
              className={`fixed z-[55] bg-[#050505] flex flex-col overflow-y-auto overflow-x-hidden
                ${window.innerWidth < 1024 
                  ? "bottom-0 left-0 right-0 h-[85vh] rounded-t-[3rem] border-t border-white/10 px-6 py-12" 
                  : "inset-0 pt-32 pb-12 px-6 md:px-12"
                }`}
            >
              {/* Background Texture/Grid */}
              <div className="absolute inset-0 stitch-grid opacity-10 pointer-events-none" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#4285F4]/5 blur-[150px] rounded-full pointer-events-none" />

              {/* Mobile Handle */}
              <div className="lg:hidden absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-white/10 rounded-full" />

              <div className="max-w-7xl mx-auto w-full flex-grow grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
                {/* Left Side: Navigation Links */}
                <div className="flex flex-col gap-4 sm:gap-8">
                  <span className="text-[10px] tracking-widest uppercase text-[#4285F4] font-bold mb-4">Navigation</span>
                  {navItems.map((item, i) => (
                    <motion.a
                      key={item.label}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.1, duration: 0.5 }}
                      href={item.href}
                      onClick={(e) => {
                        if (item.href.startsWith('/') && !item.href.includes('#')) {
                          e.preventDefault();
                          navigate(item.href);
                        }
                        setMenuOpen(false);
                      }}
                      className="group flex items-center gap-6"
                    >
                      <span className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold transition-all duration-500 group-hover:pl-4 text-white/20 group-hover:text-white">
                        {item.label}
                      </span>
                      <ArrowRight className="w-5 h-5 lg:w-8 lg:h-8 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 text-[#4285F4]" />
                    </motion.a>
                  ))}
                </div>

                {/* Right Side: About & Info */}
                <div className="flex flex-col gap-8 lg:gap-12 lg:max-w-md">
                  <div>
                    <span className="text-[10px] tracking-widest uppercase text-[#EA4335] font-bold block mb-4 lg:mb-6">About Ooma Labs</span>
                    <p className="text-lg lg:text-2xl text-white/60 leading-relaxed font-medium">
                      A strategic tech engineering firm dedicated to building purposeful platforms that bridge efficiency gaps in complex business operations.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 lg:gap-12">
                    <div>
                      <span className="text-[10px] tracking-widest uppercase text-white/30 font-bold block mb-4 lg:mb-6">Collaborate</span>
                      <a href="mailto:hello@oomalabs.com?body=Hi,%20I%20would%20like%20to%20know%20more%20about%20your%20services.%20I%20am%20looking%20for%20____________%20for%20my%20business." className="text-base lg:text-lg text-white hover:text-[#4285F4] transition-colors block mb-2">hello@oomalabs.com</a>
                    </div>
                    <div>
                      <span className="text-[10px] tracking-widest uppercase text-white/30 font-bold block mb-4 lg:mb-6">Located At</span>
                      <p className="text-base lg:text-lg text-white">Gachibowli, Hyderabad</p>
                    </div>
                  </div>

                  {/* Socials */}
                  <div className="flex gap-6 mt-4">
                    {[
                      { icon: Linkedin, href: "https://www.linkedin.com/company/oomalabs/" },
                      { icon: Instagram, href: "https://www.instagram.com/ooma.labs?igsh=YTNrOXcxd3puZWxj" },
                      { icon: Mail, href: "mailto:hello@oomalabs.com" }
                    ].map(({ icon: Icon, href }, i) => (
                      <motion.a 
                        key={i}
                        whileHover={{ y: -5, color: '#4285F4' }}
                        href={href}
                        target={href !== "#" ? "_blank" : undefined}
                        rel={href !== "#" ? "noopener noreferrer" : undefined}
                        className="text-white/40 transition-all"
                      >
                        <Icon className="w-6 h-6" />
                      </motion.a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Footer Info */}
              <div className="max-w-7xl mx-auto w-full mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6">
                 <p className="text-[10px] tracking-widest uppercase text-white/20 font-bold">
                   © {new Date().getFullYear()} OOMA LABS. ALL RIGHTS RESERVED.
                 </p>
                 <div className="flex gap-8">
                   <a href="/privacy-policy" className="text-[10px] tracking-widest uppercase text-white/20 hover:text-white transition-colors font-bold">Privacy Policy</a>
                   <a href="/terms-of-service" className="text-[10px] tracking-widest uppercase text-white/20 hover:text-white transition-colors font-bold">Terms of Service</a>
                 </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
