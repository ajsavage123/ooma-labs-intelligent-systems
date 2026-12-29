import { motion } from "framer-motion";

const WaveHelixBackground = () => {
  return (
    <div
      className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Deep dark base layer */}
      <div className="absolute inset-0 bg-[#050505]" />

      {/* Radiant atmospheric coral/red radial glows matching the wave's light source */}
      <div className="absolute top-28 md:top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[620px] md:w-[900px] h-[260px] sm:h-[400px] md:h-[550px] bg-[#FF3300]/15 blur-[110px] md:blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute top-1/3 right-[10%] md:right-[15%] -translate-y-1/2 w-[240px] md:w-[500px] h-[240px] md:h-[500px] bg-[#FF5522]/20 blur-[90px] md:blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 left-[10%] w-[220px] md:w-[400px] h-[220px] md:h-[400px] bg-[#991100]/20 blur-[90px] md:blur-[120px] rounded-full pointer-events-none" />

      {/* The 3D Wave Helix Graphic — true radial alpha mask so zero edges/borders are ever visible */}
      <motion.div
        animate={{
          y: [-8, 8, -8],
          scale: [1, 1.025, 1],
          filter: [
            "brightness(1)",
            "brightness(1.08)",
            "brightness(1)"
          ]
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        style={{
          maskImage: "radial-gradient(ellipse 74% 70% at 50% 50%, #000 35%, rgba(0,0,0,0.6) 65%, transparent 96%)",
          WebkitMaskImage: "radial-gradient(ellipse 74% 70% at 50% 50%, #000 35%, rgba(0,0,0,0.6) 65%, transparent 96%)",
        }}
        className="absolute top-6 sm:top-10 inset-x-0 h-[280px] sm:h-[400px] md:inset-0 md:h-full flex items-center justify-center"
      >
        <img
          src="/helix-up.webp"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center max-w-none opacity-85 md:opacity-95 contrast-125 saturate-125 mix-blend-screen scale-100 md:scale-110 pointer-events-none"
        />
      </motion.div>

      {/* Subtle futuristic scan/shimmer light pass across the helix */}
      <motion.div
        animate={{
          x: ["-100%", "200%"],
          opacity: [0, 0.4, 0]
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
          repeatDelay: 2
        }}
        className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-[#FF6633]/15 to-transparent skew-x-12 pointer-events-none"
      />

      {/* Seamless edge blending to match the surrounding page */}
      <div className="absolute top-0 inset-x-0 h-16 sm:h-24 md:h-44 bg-gradient-to-b from-[#050505] via-[#050505]/80 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 inset-x-0 h-24 sm:h-32 md:h-44 bg-gradient-to-t from-[#050505] via-[#050505]/80 to-transparent pointer-events-none" />
      <div className="absolute left-0 inset-y-0 w-6 sm:w-16 md:w-48 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-6 sm:w-16 md:w-48 bg-gradient-to-l from-[#050505] via-[#050505]/70 to-transparent pointer-events-none" />

      {/* Soft center contrast mask so form inputs & text remain crystal clear */}
      <div className="absolute inset-0 bg-[#050505]/20 backdrop-blur-[0.5px] pointer-events-none" />
    </div>
  );
};

export default WaveHelixBackground;
