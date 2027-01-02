import { describe, it, expect, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import { evaluateSubmissionGuard, resetBotProtectionStore } from "@/lib/botProtection";

describe("Anti-Bot & SEO-Safe Protection", () => {
  beforeEach(() => {
    resetBotProtectionStore();
  });

  it("allows legitimate human submission after minimum interaction time", () => {
    const mountedAt = 10_000;
    const result = evaluateSubmissionGuard({
      formId: "contact_cta",
      honeypotValue: "",
      mountedAtMs: mountedAt,
      nowMs: mountedAt + 3_500,
      messageText: "Hi Ooma Labs, we want to build an autonomous workflow system.",
    });

    expect(result.allowed).toBe(true);
    expect(result.reason).toBeUndefined();
  });

  it("silently drops submissions when honeypot trap field is filled", () => {
    const mountedAt = 10_000;
    const result = evaluateSubmissionGuard({
      formId: "partner_modal",
      honeypotValue: "http://spam-bot.example.com",
      mountedAtMs: mountedAt,
      nowMs: mountedAt + 5_000,
    });

    expect(result.allowed).toBe(false);
    expect(result.silentDrop).toBe(true);
    expect(result.reason).toBe("honeypot");
  });

  it("blocks instant programmatic form submissions faster than minimum interaction time", () => {
    const mountedAt = 10_000;
    const result = evaluateSubmissionGuard({
      formId: "quote_chatbot",
      honeypotValue: "",
      mountedAtMs: mountedAt,
      nowMs: mountedAt + 400,
    });

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("too_fast");
    expect(result.userMessage).toBeTruthy();
  });

  it("enforces short cooldown and sliding-window rate limits per form", () => {
    const mountedAt = 1_000;

    // First submit succeeds
    const first = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: mountedAt,
      nowMs: 10_000,
      cooldownMs: 30_000,
      maxSubmissionsPerWindow: 2,
      windowMs: 600_000,
    });
    expect(first.allowed).toBe(true);

    // Immediate retry hits 30s cooldown
    const rapid = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: mountedAt,
      nowMs: 15_000,
      cooldownMs: 30_000,
      maxSubmissionsPerWindow: 2,
      windowMs: 600_000,
    });
    expect(rapid.allowed).toBe(false);
    expect(rapid.reason).toBe("cooldown");
    expect(rapid.retryAfterSeconds).toBe(25);

    // Second valid submission after cooldown succeeds
    const second = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: mountedAt,
      nowMs: 45_000,
      cooldownMs: 30_000,
      maxSubmissionsPerWindow: 2,
      windowMs: 600_000,
    });
    expect(second.allowed).toBe(true);

    // Third submission inside 10-minute window hits window cap
    const burst = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: mountedAt,
      nowMs: 90_000,
      cooldownMs: 30_000,
      maxSubmissionsPerWindow: 2,
      windowMs: 600_000,
    });
    expect(burst.allowed).toBe(false);
    expect(burst.reason).toBe("rate_limit");

    // Window expiry allows clean future submission
    const afterWindow = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: mountedAt,
      nowMs: 700_000,
      cooldownMs: 30_000,
      maxSubmissionsPerWindow: 2,
      windowMs: 600_000,
    });
    expect(afterWindow.allowed).toBe(true);
  });

  it("blocks link-spam payloads containing more than 4 URLs", () => {
    const result = evaluateSubmissionGuard({
      formId: "contact_cta",
      mountedAtMs: 1_000,
      nowMs: 10_000,
      messageText:
        "Visit https://a.com https://b.com https://c.com https://d.com https://e.com right now!",
    });

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("spam_content");
  });

  it("keeps robots.txt search-friendly for Googlebot & Bingbot while blocking private portals and bulk scrapers", () => {
    const robotsPath = path.resolve(process.cwd(), "public/robots.txt");
    const robotsTxt = fs.readFileSync(robotsPath, "utf8").replace(/\r\n/g, "\n");

    expect(robotsTxt).toContain("User-agent: Googlebot");
    expect(robotsTxt).toContain("User-agent: Bingbot");
    expect(robotsTxt).toContain("User-agent: OAI-SearchBot");
    expect(robotsTxt).toContain("User-agent: PerplexityBot");
    expect(robotsTxt).toContain("Allow: /");
    expect(robotsTxt).toContain("Disallow: /portal");
    expect(robotsTxt).toContain("User-agent: GPTBot\nDisallow: /");
    expect(robotsTxt).toContain("User-agent: CCBot\nDisallow: /");
    expect(robotsTxt).toContain("User-agent: Bytespider\nDisallow: /");
  });

  it("configures Cloudflare security headers and private route noindex without blocking public pages", () => {
    const headersPath = path.resolve(process.cwd(), "public/_headers");
    const headersTxt = fs.readFileSync(headersPath, "utf8").replace(/\r\n/g, "\n");
    const sections = headersTxt.split(/\n\n+/).map((block) => block.trim()).filter(Boolean);

    const globalSection = sections.find((s) => s.startsWith("/*\n"));
    expect(globalSection).toBeDefined();
    expect(globalSection).toContain("Content-Security-Policy:");
    expect(globalSection).toContain("Cross-Origin-Opener-Policy: same-origin-allow-popups");
    expect(globalSection?.toLowerCase()).not.toContain("x-robots-tag");

    const portalSection = sections.find((s) => s.startsWith("/portal/*\n"));
    expect(portalSection).toBeDefined();
    expect(portalSection).toContain("X-Robots-Tag: noindex, nofollow, noarchive");

    const workerPath = path.resolve(process.cwd(), "worker/index.ts");
    const workerSrc = fs.readFileSync(workerPath, "utf8");
    expect(workerSrc).toContain('headers.set("X-Robots-Tag", "noindex, nofollow, noarchive")');
    expect(workerSrc).toContain('headers.set("Cache-Control", "no-store")');
  });
});
