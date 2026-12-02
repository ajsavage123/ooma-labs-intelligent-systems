/**
 * Shared client-side anti-bot & anti-spam guard for public forms.
 * Designed with zero SEO risk: search crawlers (Googlebot, Bingbot, etc.)
 * only read GET pages and never submit interactive forms, while automated
 * spam scripts triggering honeypots, instant-fill bots, or burst loops
 * are blocked before draining EmailJS or Google Sheets quotas.
 */

export interface BotCheckInput {
  formId: string;
  honeypotValue?: string;
  mountedAtMs: number;
  nowMs?: number;
  minInteractionMs?: number;
  cooldownMs?: number;
  maxSubmissionsPerWindow?: number;
  windowMs?: number;
  messageText?: string;
}

export interface BotCheckResult {
  allowed: boolean;
  silentDrop?: boolean;
  reason?: "honeypot" | "too_fast" | "cooldown" | "rate_limit" | "spam_content";
  userMessage?: string;
  retryAfterSeconds?: number;
}

const STORAGE_PREFIX = "ooma_form_rl_";
const DEFAULT_MIN_INTERACTION_MS = 1200;
const DEFAULT_COOLDOWN_MS = 30_000;
const DEFAULT_MAX_SUBMISSIONS = 4;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LINKS_ALLOWED = 4;

const memoryStore = new Map<string, number[]>();

function readSubmissionTimestamps(key: string): number[] {
  const mem = memoryStore.get(key) ?? [];
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((ts): ts is number => typeof ts === "number" && Number.isFinite(ts));
        }
      }
    }
  } catch {
    // Fallback cleanly to memoryStore in restricted browser environments
  }
  return mem;
}

function writeSubmissionTimestamps(key: string, timestamps: number[]): void {
  memoryStore.set(key, timestamps);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(timestamps));
    }
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function resetBotProtectionStore(formId?: string): void {
  if (formId) {
    memoryStore.delete(formId);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(`${STORAGE_PREFIX}${formId}`);
      }
    } catch {
      // Ignore
    }
    return;
  }

  memoryStore.clear();
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      Object.keys(window.localStorage)
        .filter((k) => k.startsWith(STORAGE_PREFIX))
        .forEach((k) => window.localStorage.removeItem(k));
    }
  } catch {
    // Ignore
  }
}

function countUrls(text: string): number {
  const matches = text.match(/https?:\/\/\S+/gi);
  return matches ? matches.length : 0;
}

/**
 * Evaluates whether a form submission passes anti-bot checks.
 * Records the timestamp on success to enforce sliding-window rate limits.
 */
export function evaluateSubmissionGuard({
  formId,
  honeypotValue = "",
  mountedAtMs,
  nowMs = Date.now(),
  minInteractionMs = DEFAULT_MIN_INTERACTION_MS,
  cooldownMs = DEFAULT_COOLDOWN_MS,
  maxSubmissionsPerWindow = DEFAULT_MAX_SUBMISSIONS,
  windowMs = DEFAULT_WINDOW_MS,
  messageText = "",
}: BotCheckInput): BotCheckResult {
  // 1. Honeypot trap: automated bots populate hidden fields humans never see
  if (honeypotValue.trim().length > 0) {
    return {
      allowed: false,
      silentDrop: true,
      reason: "honeypot",
    };
  }

  // 2. Minimum interaction duration check
  if (nowMs - mountedAtMs < minInteractionMs) {
    return {
      allowed: false,
      reason: "too_fast",
      userMessage: "Please take a moment to review your details and submit again.",
    };
  }

  // 3. Link-spam check on free-text message bodies
  if (messageText && countUrls(messageText) > MAX_LINKS_ALLOWED) {
    return {
      allowed: false,
      reason: "spam_content",
      userMessage: "Messages cannot contain more than 4 links. Please shorten your note and try again.",
    };
  }

  // 4. Sliding window & short cooldown rate limit
  const recent = readSubmissionTimestamps(formId).filter((ts) => nowMs - ts < windowMs);
  const latest = recent[recent.length - 1];

  if (latest !== undefined && nowMs - latest < cooldownMs) {
    const retryAfterSeconds = Math.max(1, Math.ceil((cooldownMs - (nowMs - latest)) / 1000));
    return {
      allowed: false,
      reason: "cooldown",
      retryAfterSeconds,
      userMessage: `Please wait ${retryAfterSeconds}s before sending another submission.`,
    };
  }

  if (recent.length >= maxSubmissionsPerWindow) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (nowMs - oldest)) / 1000));
    return {
      allowed: false,
      reason: "rate_limit",
      retryAfterSeconds,
      userMessage: "Too many submissions in a short period. Please try again in a few minutes or message us on WhatsApp.",
    };
  }

  // Record accepted submission
  writeSubmissionTimestamps(formId, [...recent, nowMs]);
  return { allowed: true };
}
