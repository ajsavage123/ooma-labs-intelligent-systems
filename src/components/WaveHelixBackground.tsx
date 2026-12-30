import { useEffect, useState } from "react";

const WaveHelixBackground = () => {
  const [allowMotion, setAllowMotion] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAllowMotion(false);
    }
  }, []);

  return (
    <div
      className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Deep dark base layer matching surrounding page */}
      <div className="absolute inset-0 bg-[#050505]" />

      {/* Vivid full-color video filling the stage and melting smoothly into #050505 */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          maskImage:
            "radial-gradient(ellipse 76% 78% at 50% 52%, #000 50%, rgba(0,0,0,0.5) 78%, transparent 99%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 76% 78% at 50% 52%, #000 50%, rgba(0,0,0,0.5) 78%, transparent 99%)",
        }}
      >
        {allowMotion && (
          <video
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
            disablePictureInPicture
            tabIndex={-1}
            preload="metadata"
            className="w-full h-[108%] object-cover object-top opacity-100 contrast-105 saturate-105 pointer-events-none"
          >
            <source src="/cta-bg-video.mp4" type="video/mp4" />
          </video>
        )}
      </div>

      {/* Seamless outer edge fades (keeps the center white bubble 100% pure white) */}
      <div className="absolute top-0 inset-x-0 h-16 sm:h-24 md:h-28 bg-gradient-to-b from-[#050505] via-[#050505]/60 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 inset-x-0 h-14 sm:h-20 md:h-24 bg-gradient-to-t from-[#050505] via-[#050505]/65 to-transparent pointer-events-none" />
      <div className="absolute left-0 inset-y-0 w-6 sm:w-14 md:w-32 bg-gradient-to-r from-[#050505] to-transparent pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-6 sm:w-14 md:w-32 bg-gradient-to-l from-[#050505] to-transparent pointer-events-none" />
    </div>
  );
};

export default WaveHelixBackground;
