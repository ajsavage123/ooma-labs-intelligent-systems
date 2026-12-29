import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

type ConsentWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  __oomaLoadGA?: () => void;
};

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onOpen = () => setVisible(true);
    window.addEventListener("open-cookie-consent", onOpen);

    if (
      window.location.pathname.startsWith("/portal") ||
      window.location.pathname.startsWith("/oomaadmin")
    ) {
      setVisible(false);
      return () => window.removeEventListener("open-cookie-consent", onOpen);
    }

    const consent = localStorage.getItem("ooma_cookie_consent");
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("open-cookie-consent", onOpen);
      };
    }

    return () => window.removeEventListener("open-cookie-consent", onOpen);
  }, []);

  const handleAccept = () => {
    localStorage.setItem("ooma_cookie_consent", "accepted");
    const win = window as ConsentWindow;
    win.gtag?.("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    win.__oomaLoadGA?.();
    setVisible(false);
    window.dispatchEvent(new Event("cookie-consent-changed"));
  };

  const handleDecline = () => {
    localStorage.setItem("ooma_cookie_consent", "declined");
    const win = window as ConsentWindow;
    win.gtag?.("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    setVisible(false);
    window.dispatchEvent(new Event("cookie-consent-changed"));
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", damping: 28, stiffness: 260 }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 z-[100] sm:max-w-[430px]"
        >
          <div className="bg-[#141416]/95 border border-white/10 rounded-2xl px-4 py-3 shadow-[0_14px_38px_rgba(0,0,0,0.6)] backdrop-blur-md flex items-center gap-3.5">
            <img
              src="/cookie-icon.jpg"
              alt="Cookie"
              width={44}
              height={44}
              className="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0 select-none"
            />

            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] text-zinc-200 leading-snug">
                We use cookies to keep things running smoothly.{" "}
                <a
                  href="/privacy-policy"
                  className="text-zinc-400 hover:text-white underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  Learn more
                </a>
              </p>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleAccept}
                  className="px-3.5 py-1.5 bg-white hover:bg-zinc-200 active:scale-[0.98] text-[#09090b] rounded-lg text-xs font-semibold transition-all"
                >
                  Allow
                </button>
                <button
                  type="button"
                  onClick={handleDecline}
                  className="px-3 py-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-lg text-xs font-medium transition-all"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CookieConsent;
