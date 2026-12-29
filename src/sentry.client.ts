const isDev = import.meta.env.DEV;

export const initSentryClient = async (): Promise<void> => {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn || typeof window === "undefined") return;

  try {
    const Sentry = await import("@sentry/react");
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const tracePropagationTargets: (string | RegExp)[] = [/^\//];
    if (supabaseUrl) {
      try {
        tracePropagationTargets.push(`${new URL(supabaseUrl).origin}/`);
      } catch {
        // ignore invalid URL
      }
    }

    Sentry.init({
      dsn,
      integrations: [Sentry.browserTracingIntegration()],
      tracesSampleRate: isDev ? 1.0 : 0.1,
      environment: isDev ? "development" : "production",
      release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
      tracePropagationTargets,
    });
  } catch (error) {
    console.warn("[Sentry] Client initialization skipped:", error);
  }
};
