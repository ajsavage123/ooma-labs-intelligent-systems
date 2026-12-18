import * as Sentry from "@sentry/react";

const isDev = import.meta.env.DEV;

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration(),
  ],
  tracesSampleRate: isDev ? 1.0 : 0.1,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  environment: isDev ? "development" : "production",
  release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
  tracePropagationTargets: [
    /^\//,
    /^https:\/\/kopoxlalsumwxtedvucn\.supabase\.co/,
  ],
});
