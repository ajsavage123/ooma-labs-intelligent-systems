import { describe, it, expect } from "vitest";
import {
  ADMIN_ONLY_EMAIL_EVENTS,
  AUTH_CLIENT_EMAIL_EVENTS,
  PUBLIC_FORM_EMAIL_EVENTS,
  buildEmailsForEvent,
  escapeHtml,
  isValidEmail,
  sanitizeHttpUrl,
} from "../../api/emailTemplates";

describe("Resend Email Templates & Security Guards", () => {
  it("escapes HTML special characters to prevent XSS in email bodies", () => {
    const escaped = escapeHtml(`<script>alert("xss")</script> & 'quotes'`);
    expect(escaped).toBe("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;quotes&#39;");
  });

  it("sanitizes non-HTTP URLs to safe portal fallback", () => {
    expect(sanitizeHttpUrl("javascript:alert(1)")).toBe("https://www.oomalabs.com/portal");
    expect(sanitizeHttpUrl("https://staging.oomalabs.com")).toBe("https://staging.oomalabs.com");
  });

  it("validates email syntax strictly", () => {
    expect(isValidEmail("client@oomalabs.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });

  it("partitions admin, client, and public email events disjointly", () => {
    for (const ev of ADMIN_ONLY_EMAIL_EVENTS) {
      expect(AUTH_CLIENT_EMAIL_EVENTS.has(ev)).toBe(false);
      expect(PUBLIC_FORM_EMAIL_EVENTS.has(ev)).toBe(false);
    }
    for (const ev of PUBLIC_FORM_EMAIL_EVENTS) {
      expect(AUTH_CLIENT_EMAIL_EVENTS.has(ev)).toBe(false);
    }
  });

  it("builds dual client + admin notifications for referral_submitted and escapes payloads", () => {
    const msgs = buildEmailsForEvent(
      "referral_submitted",
      {
        referrerName: "Alice",
        referrerEmail: "alice@company.com",
        refereeName: "<Bob>",
        refereeEmail: "bob@prospect.com",
        refereeCompany: "Prospect Co",
      },
      "hello@oomalabs.com"
    );
    expect(msgs).toHaveLength(2);
    expect(msgs[0].to).toBe("alice@company.com");
    expect(msgs[1].to).toBe("hello@oomalabs.com");
    expect(msgs[1].html).toContain("&lt;Bob&gt;");
    expect(msgs[1].html).not.toContain("<Bob>");
  });

  it("builds VIP unlock, invoice, and public lead templates cleanly", () => {
    const vip = buildEmailsForEvent(
      "vip_card_unlocked",
      { email: "vip@client.com", couponCode: "OOMA-VERIFIED-5X" },
      "hello@oomalabs.com"
    );
    expect(vip).toHaveLength(1);
    expect(vip[0].html).toContain("OOMA-VERIFIED-5X");

    const inv = buildEmailsForEvent(
      "invoice_issued",
      { email: "billing@client.com", invoiceNumber: "INV-2026-1001", amount: 150000 },
      "hello@oomalabs.com"
    );
    expect(inv).toHaveLength(1);
    expect(inv[0].subject).toContain("INV-2026-1001");

    const freelancer = buildEmailsForEvent(
      "freelancer_application",
      { name: "Dev Candidate", phone: "+91 98000 00000", portfolio: "https://linkedin.com/in/dev" },
      "hello@oomalabs.com"
    );
    expect(freelancer).toHaveLength(1);
    expect(freelancer[0].to).toBe("hello@oomalabs.com");
  });
});
