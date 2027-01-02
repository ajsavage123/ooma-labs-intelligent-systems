import React, { useEffect, useRef, useState } from "react";
import {
  generateGoogleNonce,
  getGoogleClientId,
  isGoogleIdentityConfigured,
  loadGoogleIdentityScript,
} from "@/lib/googleIdentity";

interface GoogleSignInButtonProps {
  disabled?: boolean;
  loading?: boolean;
  onCredential: (idToken: string, rawNonce: string) => Promise<void>;
  onFallbackClick: () => void;
  onError?: (message: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  disabled = false,
  loading = false,
  onCredential,
  onFallbackClick,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawNonceRef = useRef<string>("");
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [gisReady, setGisReady] = useState(false);
  const [gisFailed, setGisFailed] = useState(false);

  onCredentialRef.current = onCredential;
  onErrorRef.current = onError;

  const clientId = getGoogleClientId();
  const useGis = isGoogleIdentityConfigured() && !gisFailed;

  useEffect(() => {
    if (!useGis || !clientId) return;

    let cancelled = false;

    const init = async () => {
      try {
        await loadGoogleIdentityScript();
        if (cancelled || !window.google?.accounts?.id || !containerRef.current) return;

        const { rawNonce, hashedNonce } = await generateGoogleNonce();
        if (cancelled || !containerRef.current) return;
        rawNonceRef.current = rawNonce;

        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce: hashedNonce,
          ux_mode: "popup",
          context: "use",
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: async (response) => {
            if (!response?.credential) {
              onErrorRef.current?.("Google did not return a sign-in credential.");
              return;
            }
            const nonceToUse = rawNonceRef.current;
            try {
              await onCredentialRef.current(response.credential, nonceToUse);
            } finally {
              // Rotate nonce for any subsequent sign-in attempt
              try {
                const next = await generateGoogleNonce();
                rawNonceRef.current = next.rawNonce;
                window.google?.accounts?.id?.initialize({
                  client_id: clientId,
                  nonce: next.hashedNonce,
                  ux_mode: "popup",
                  context: "use",
                  auto_select: false,
                  cancel_on_tap_outside: true,
                  callback: async (res) => {
                    if (res?.credential) {
                      await onCredentialRef.current(res.credential, rawNonceRef.current);
                    }
                  },
                });
              } catch {
                // ignore nonce rotation failure
              }
            }
          },
        });

        const containerWidth = containerRef.current.clientWidth || 320;
        const buttonWidth = Math.min(Math.max(containerWidth, 240), 400);

        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "filled_black",
          size: "large",
          text: "continue_with",
          shape: "pill",
          logo_alignment: "center",
          width: buttonWidth,
        });

        if (!cancelled) setGisReady(true);
      } catch {
        if (!cancelled) setGisFailed(true);
      }
    };

    init();

    return () => {
      cancelled = true;
    };
  }, [useGis, clientId]);

  if (useGis) {
    return (
      <div className="relative w-full flex items-center justify-center min-h-[44px]">
        <div
          className={`rounded-full overflow-hidden bg-[#131314] border border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center justify-center transition-opacity ${
            gisReady ? "" : "hidden"
          } ${disabled || loading ? "opacity-50 pointer-events-none" : "opacity-100"}`}
          style={{ colorScheme: "light", lineHeight: 0 }}
        >
          <div ref={containerRef} className="flex justify-center" />
        </div>
        {!gisReady && (
          <div className="neon-oauth-tile w-full h-11 sm:h-12 flex items-center justify-center gap-2.5 text-xs font-semibold text-zinc-300 rounded-full">
            <span>Loading Google Sign-In...</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onFallbackClick}
      className="neon-oauth-tile w-full h-11 sm:h-12 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 text-xs font-semibold text-white"
      title="Continue with Google"
      aria-label="Continue with Google"
    >
      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
      <span>{loading ? "Connecting to Google..." : "Continue with Google"}</span>
    </button>
  );
};

