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

  it("configures Vercel security headers and private route noindex without blocking public pages", () => {
    const vercelPath = path.resolve(process.cwd(), "vercel.json");
    const config = JSON.parse(fs.readFileSync(vercelPath, "utf8"));

    expect(Array.isArray(config.headers)).toBe(true);
    const portalHeader = config.headers.find(
      (rule: { source: string }) => rule.source === "/portal(.*)"
    );
    expect(portalHeader).toBeDefined();
    expect(portalHeader.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow, noarchive",
    });

    const globalHeader = config.headers.find(
      (rule: { source: string }) => rule.source === "/(.*)"
    );
    expect(globalHeader).toBeDefined();
    expect(
      globalHeader.headers.some(
        (h: { key: string }) => h.key.toLowerCase() === "x-robots-tag"
      )
    ).toBe(false);
  });
});
