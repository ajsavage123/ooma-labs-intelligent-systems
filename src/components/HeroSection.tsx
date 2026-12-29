import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Lightbulb, Shield, Code } from "lucide-react";

const features = [
  {
    icon: Lightbulb,
    color: "text-[#FBBC05]",
    bg: "bg-[#FBBC05]/10",
    border: "hover:border-[#FBBC05]/40",
    title: "Deep Discovery",
    desc: "We identify structural inefficiencies that standard solutions often miss.",
  },
  {
    icon: Code,
    color: "text-[#4285F4]",
    bg: "bg-[#4285F4]/10",
    border: "hover:border-[#4285F4]/40",
    title: "Strategic Engineering",
    desc: "Performance-critical web and mobile systems built for scale and reliability.",
  },
  {
    icon: Shield,
    color: "text-[#EA4335]",
    bg: "bg-[#EA4335]/10",
    border: "hover:border-[#EA4335]/40",
    title: "Ecosystem Resilience",
    desc: "Ensuring your digital infrastructure remains secure and future-proof.",
  },
];

const HeroSection = () => {
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || "")) return;

    let cancelled = false;
    const startVideo = () => {
      if (!cancelled) setShouldLoadVideo(true);
    };
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(startVideo, { timeout: 1500 });
      } else {
        startVideo();
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <section className="hero-container relative pt-16 pb-12 md:pt-40 md:pb-24 overflow-hidden bg-[#050505]">
      {/* Seamless Dark Video Background Layer (no borders or box edges) */}
      <div className="absolute top-0 inset-x-0 h-[460px] sm:h-[560px] md:inset-0 md:h-full overflow-hidden z-0 pointer-events-none">
        <img
          src="/hero-video-poster.jpg"
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 md:scale-110 opacity-90 brightness-110 saturate-150 contrast-115 mix-blend-screen"
        />
        {shouldLoadVideo && (
          <video
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
            disablePictureInPicture
            tabIndex={-1}
            poster="/hero-video-poster.jpg"
            preload="metadata"
            className="absolute inset-0 w-full h-full object-cover object-center scale-105 md:scale-110 opacity-90 brightness-110 saturate-150 contrast-115 mix-blend-screen"
          >
            <source src="/hero-video.mp4" type="video/mp4" />
          </video>
        )}
        {/* Light contrast veil & soft radial/edge vignette for seamless #050505 blend */}
        <div className="absolute inset-0 bg-[#050505]/15" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#050505_92%)]" />
        <div className="absolute inset-y-0 left-0 w-12 sm:w-20 md:w-40 bg-gradient-to-r from-[#050505] to-transparent" />
        <div className="absolute inset-y-0 right-0 w-12 sm:w-20 md:w-40 bg-gradient-to-l from-[#050505] to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-24 sm:h-32 md:h-40 bg-gradient-to-t from-[#050505] to-transparent" />
        <div className="absolute top-0 left-0 w-full h-20 md:h-32 bg-gradient-to-b from-[#050505] to-transparent" />
      </div>

      <div className="hero-content max-w-7xl mx-auto px-6 md:px-12 relative z-10 w-full">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          <h1
            className="sr-only"
            aria-hidden="false"
          >
            Ooma Labs — Software and Agentic Development Company | Autonomous AI &amp; Intelligent Systems
          </h1>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-responsive-h1 font-bold text-white mb-8 font-display reveal-text"
          >
            Engineering <span className="text-[#4285F4]">solutions</span> that bridge{" "}
            <span className="text-gradient-google">efficiency</span> gaps.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-responsive-body text-white/60 mb-10 max-w-3xl mx-auto reveal-subtext"
          >
            Building the intelligence that moves businesses forward. Ooma Labs is a software and agentic development company engineering autonomous AI systems and high-performance platforms.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto px-6 sm:px-0 reveal-buttons"
          >
            <button
              onClick={() => document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })}
              className="btn-google-blue btn-highlight-glow flex items-center justify-center gap-2 group shadow-md w-full sm:w-auto"
            >
              Explore Our Solutions
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              onClick={() => document.getElementById("innovation")?.scrollIntoView({ behavior: "smooth" })}
              className="btn-google-outline w-full sm:w-auto"
            >
              Learn Our Process
            </button>
          </motion.div>
        </div>

        {/* Feature Cards — Desktop Grid / Mobile Horizontal Scroll */}
        <div className="mt-10 sm:mt-24">
          <div className="carousel-container pb-6 md:grid md:grid-cols-3 md:gap-8 md:pb-0">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.35 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`carousel-item bg-[#0a0a0a] p-5 sm:p-8 md:p-10 rounded-2xl md:rounded-[2rem] border border-white/10 shadow-2xl transition-all duration-500 ${feature.border} flex flex-col items-center text-center group`}
              >
                <div className={`w-11 h-11 sm:w-14 sm:h-14 ${feature.bg} rounded-xl sm:rounded-2xl flex items-center justify-center mb-3 sm:mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-5 h-5 sm:w-7 sm:h-7 ${feature.color}`} />
                </div>
                <h3 className="text-lg sm:text-2xl font-bold text-white mb-1.5 sm:mb-3 font-display">{feature.title}</h3>
                <p className="text-white/60 text-xs sm:text-base leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
