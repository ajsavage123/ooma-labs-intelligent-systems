export type EmailEventType =
  | "onboarding_welcome"
  | "project_assigned"
  | "stage_completed"
  | "live_url_published"
  | "referral_submitted"
  | "referral_verified"
  | "referral_advance_paid"
  | "vip_card_unlocked"
  | "invoice_issued"
  | "payment_receipt"
  | "ticket_created"
  | "ticket_updated"
  | "ticket_client_reply"
  | "rating_submitted"
  | "partner_application"
  | "freelancer_application"
  | "quotation_request";

export const ADMIN_ONLY_EMAIL_EVENTS = new Set<EmailEventType>([
  "project_assigned",
  "stage_completed",
  "live_url_published",
  "referral_verified",
  "referral_advance_paid",
  "vip_card_unlocked",
  "invoice_issued",
  "payment_receipt",
  "ticket_updated",
]);

export const AUTH_CLIENT_EMAIL_EVENTS = new Set<EmailEventType>([
  "onboarding_welcome",
  "referral_submitted",
  "ticket_created",
  "ticket_client_reply",
  "rating_submitted",
]);

export const PUBLIC_FORM_EMAIL_EVENTS = new Set<EmailEventType>([
  "partner_application",
  "freelancer_application",
  "quotation_request",
]);

export interface OutgoingEmailMessage {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export const escapeHtml = (value: unknown): string => {
  const str = String(value ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

export const sanitizeHttpUrl = (value: unknown, fallback = "https://www.oomalabs.com/portal"): string => {
  const str = String(value ?? "").trim();
  if (!str || str.length > 2000) return fallback;
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return str;
    }
  } catch {
    // fall through to fallback
  }
  return fallback;
};

export const isValidEmail = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254;
};

const renderRow = (label: string, value: unknown, index = 0): string => {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const bg = index % 2 === 0 ? "#ffffff" : "#f4f4f0";
  return `
    <tr style="background-color:${bg};">
      <td style="padding:10px 12px;border-bottom:1px solid #000000;border-right:2px solid #000000;color:#000000;font-family:'Courier New',Courier,monospace;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;width:155px;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #000000;color:#000000;font-size:13px;font-weight:700;vertical-align:top;">${escapeHtml(text)}</td>
    </tr>
  `;
};

const renderEmailShell = (opts: {
  badge: string;
  title: string;
  intro: string;
  rows?: Array<[string, unknown]>;
  note?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  siteUrl?: string;
  adminEmail?: string;
}): string => {
  const baseUrl = sanitizeHttpUrl(opts.siteUrl, "https://www.oomalabs.com").replace(/\/+$/, "");
  const isLocalHost = baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1");
  const publicAssetBase = isLocalHost ? "https://www.oomalabs.com" : baseUrl;
  const contactEmail = isValidEmail(opts.adminEmail) ? opts.adminEmail : "hello@oomalabs.com";
  const rowsHtml = (opts.rows || [])
    .filter(([, value]) => String(value ?? "").trim().length > 0)
    .map(([label, value], idx) => renderRow(label, value, idx))
    .join("");

  const safeCtaUrl = sanitizeHttpUrl(opts.ctaUrl, `${baseUrl}/portal`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
</head>
<body style="margin:0;padding:0;background-color:#f4f4f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#000000;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f0;padding:8px 4px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:3px solid #000000;">
          <tr>
            <td style="background-color:#09090b;padding:16px 18px;border-bottom:3px solid #FFD700;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:10px;">
                          <img src="${escapeHtml(publicAssetBase)}/favicon-96x96.png" alt="OOMA Labs" width="28" height="28" style="display:block;" />
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;line-height:1.2;white-space:nowrap;">OOMA LABS</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 9px;background-color:#18181b;color:#FFD700;border:2px solid #FFD700;font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;">
                      ${escapeHtml(opts.badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:20px 18px;">
              <h1 style="margin:0 0 12px;color:#000000;font-size:20px;line-height:1.25;font-weight:900;letter-spacing:-0.01em;text-transform:uppercase;">
                ${escapeHtml(opts.title)}
              </h1>
              <p style="margin:0 0 18px;color:#18181b;font-size:14px;line-height:1.55;">
                ${escapeHtml(opts.intro)}
              </p>
              ${
                rowsHtml
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:2px solid #000000;border-left:2px solid #000000;border-right:2px solid #000000;border-bottom:1px solid #000000;margin:0 0 18px;">${rowsHtml}</table>`
                  : ""
              }
              ${
                opts.note
                  ? `<div style="margin:0 0 18px;padding:12px 14px;background-color:#fffbeb;border:2px solid #000000;border-left:6px solid #FFD700;color:#000000;font-size:13px;line-height:1.5;font-weight:600;">${escapeHtml(opts.note)}</div>`
                  : ""
              }
              ${
                opts.ctaLabel
                  ? `<div style="margin-top:4px;">
                      <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;padding:12px 18px;background-color:#09090b;color:#FFD700;text-decoration:none;border:2px solid #FFD700;box-shadow:4px 4px 0px #FFD700;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:900;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;">
                        ${escapeHtml(opts.ctaLabel)} &rarr;
                      </a>
                    </div>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="padding:12px 18px;background-color:#09090b;border-top:2px solid #27272a;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;color:#a1a1aa;font-family:'Courier New',Courier,monospace;font-size:11px;font-weight:700;">
                    OOMA LABS &bull; Gachibowli, Hyderabad
                  </td>
                  <td align="right" style="vertical-align:middle;white-space:nowrap;">
                    <a href="https://wa.me/919492827058" title="WhatsApp" style="display:inline-block;padding:6px;margin-left:6px;background-color:#18181b;border:1px solid #27272a;text-decoration:none;vertical-align:middle;"><img src="${escapeHtml(publicAssetBase)}/email-icons/whatsapp.png" alt="WhatsApp" width="16" height="16" style="display:block;border:0;width:16px;height:16px;" /></a>
                    <a href="mailto:${escapeHtml(contactEmail)}" title="Email" style="display:inline-block;padding:6px;margin-left:6px;background-color:#18181b;border:1px solid #27272a;text-decoration:none;vertical-align:middle;"><img src="${escapeHtml(publicAssetBase)}/email-icons/mail.png" alt="Email" width="16" height="16" style="display:block;border:0;width:16px;height:16px;" /></a>
                    <a href="${escapeHtml(baseUrl)}" title="Website" style="display:inline-block;padding:6px;margin-left:6px;background-color:#18181b;border:1px solid #27272a;text-decoration:none;vertical-align:middle;"><img src="${escapeHtml(publicAssetBase)}/email-icons/globe.png" alt="Website" width="16" height="16" style="display:block;border:0;width:16px;height:16px;" /></a>
                    <a href="https://www.linkedin.com/company/oomalabs/" title="LinkedIn" style="display:inline-block;padding:6px;margin-left:6px;background-color:#18181b;border:1px solid #27272a;text-decoration:none;vertical-align:middle;"><img src="${escapeHtml(publicAssetBase)}/email-icons/linkedin.png" alt="LinkedIn" width="16" height="16" style="display:block;border:0;width:16px;height:16px;" /></a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

function buildEmailsForEventRaw(
  event: EmailEventType,
  payload: Record<string, unknown>,
  adminEmail: string,
  siteUrl = "https://www.oomalabs.com"
): OutgoingEmailMessage[] {
  const baseUrl = sanitizeHttpUrl(siteUrl, "https://www.oomalabs.com").replace(/\/+$/, "");
  const portalUrl = `${baseUrl}/portal`;
  const onboardingUrl = `${baseUrl}/portal/onboarding`;
  const loginUrl = `${baseUrl}/portal/login`;
  const adminUrl = `${baseUrl}/portal/admin`;
  const shellDefaults = { siteUrl: baseUrl, adminEmail };

  const formatGreeting = (rawName: unknown, prefix = "Welcome aboard"): string => {
    const clean = String(rawName ?? "").trim();
    return clean ? `${prefix}, ${clean}!` : `${prefix}!`;
  };

  switch (event) {
    case "onboarding_welcome": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      const hasProject = Boolean(payload.projectTitle);
      return [
        {
          to,
          subject: hasProject
            ? `Welcome to OOMA Labs Portal — ${String(payload.projectTitle)}`
            : "Welcome to OOMA Labs Client Portal",
          html: renderEmailShell({
            ...shellDefaults,
            badge: hasProject ? "Workspace Ready" : "Welcome",
            title: formatGreeting(payload.name),
            intro: hasProject
              ? "Your OOMA Labs Client Portal workspace has been provisioned. Track engineering sprints, live staging environments, invoices, and support tickets in one place."
              : "Your OOMA Labs Client Portal account is active. Complete your quick 3-step project setup to initialize your dedicated engineering workspace.",
            rows: hasProject
              ? [
                  ["Company", payload.company],
                  ["Project", payload.projectTitle],
                  ["Category", payload.projectCategory],
                  ["Target Timeline", payload.timeline],
                  ["Referral Code", payload.referralCode],
                ]
              : [],
            ctaLabel: hasProject ? "Open Client Portal" : "Complete Project Setup",
            ctaUrl: hasProject ? portalUrl : onboardingUrl,
          }),
        },
      ];
    }

    case "project_assigned": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `Your OOMA Labs Project Workspace: ${String(payload.projectTitle || "New Project")}`,
          html: renderEmailShell({
            ...shellDefaults,
            badge: "Project Provisioned",
            title: String(payload.projectTitle || "Your Project Workspace Is Ready"),
            intro: `Hi ${String(payload.name || "there")}, our engineering team has initialized your project workspace on the OOMA Labs Client Portal.`,
            rows: [
              ["Company", payload.company],
              ["Lead Architect", payload.leadName],
              ["Target Launch", payload.targetLaunchDate],
            ],
            ctaLabel: "Sign In to Portal",
            ctaUrl: loginUrl,
          }),
        },
      ];
    }

    case "stage_completed": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `Sprint Stage Completed: ${String(payload.stageTitle || "Milestone Update")}`,
          html: renderEmailShell({
            badge: "Delivery Update",
            title: `${String(payload.stageTitle || "Sprint Stage")} Completed`,
            intro: `Great news — a major delivery stage on ${String(payload.projectTitle || "your project")} has been marked completed.`,
            rows: [
              ["Project", payload.projectTitle],
              ["Completed Stage", payload.stageTitle],
              ["Overall Progress", `${String(payload.overallProgress ?? 0)}%`],
            ],
            ctaLabel: "View Live Progress",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "live_url_published": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      const envUrl = sanitizeHttpUrl(payload.url, portalUrl);
      return [
        {
          to,
          subject: `New Environment Live: ${String(payload.label || "Deployment Link")}`,
          html: renderEmailShell({
            badge: "Deployment Live",
            title: String(payload.label || "New Environment Published"),
            intro: `A new ${String(payload.envType || "deployment")} link has been published to your project workspace.`,
            rows: [
              ["Project", payload.projectTitle],
              ["Environment", payload.label],
              ["URL", envUrl],
            ],
            ctaLabel: "Open Environment",
            ctaUrl: envUrl,
          }),
        },
      ];
    }

    case "referral_submitted": {
      const out: OutgoingEmailMessage[] = [];
      const referrerEmail = String(payload.referrerEmail || "");
      if (isValidEmail(referrerEmail)) {
        out.push({
          to: referrerEmail,
          subject: `Referral Received: ${String(payload.refereeCompany || payload.refereeName || "New Lead")}`,
          html: renderEmailShell({
            badge: "VIP Referral Program",
            title: "Your referral has been submitted for vetting",
            intro: "Thanks for referring a client to OOMA Labs. Our team will verify their project requirements and keep your progress updated in the portal.",
            rows: [
              ["Referred Contact", payload.refereeName],
              ["Company", payload.refereeCompany],
              ["Status", "Under Vetting"],
            ],
            ctaLabel: "Track Referral Progress",
            ctaUrl: portalUrl,
          }),
        });
      }
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          replyTo: isValidEmail(referrerEmail) ? referrerEmail : undefined,
          subject: `[New Referral] ${String(payload.refereeCompany || payload.refereeName)} via ${String(payload.referrerName || "Client")}`,
          html: renderEmailShell({
            badge: "Admin Alert — Referral",
            title: "New client referral requires vetting",
            intro: "A portal client submitted a new referral lead.",
            rows: [
              ["Referrer", `${String(payload.referrerName || "")} (${referrerEmail})`],
              ["Referee Name", payload.refereeName],
              ["Referee Email", payload.refereeEmail],
              ["Company", payload.refereeCompany],
              ["Phone", payload.refereePhone],
              ["Brief", payload.requirementBrief],
            ],
            ctaLabel: "Review in Admin Console",
            ctaUrl: adminUrl,
          }),
        });
      }
      return out;
    }

    case "referral_verified": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `Referral Requirement Verified — ${String(payload.refereeCompany || payload.refereeName)}`,
          html: renderEmailShell({
            badge: "Referral Update",
            title: "Referral requirement verified",
            intro: "We have verified the project requirements for your referred contact. Once their advance is confirmed, it counts toward your 5-Client OOMA VIP Card.",
            rows: [
              ["Referred Contact", payload.refereeName],
              ["Company", payload.refereeCompany],
              ["Status", "Requirement Verified"],
            ],
            ctaLabel: "View VIP Progress",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "referral_advance_paid": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `Referral Verified (${String(payload.verifiedCount ?? 1)}/5) — Reward Credited`,
          html: renderEmailShell({
            badge: "Referral Reward",
            title: "Verified Client Milestone Credited",
            intro: "Your referred client's advance payment has been confirmed. Your VIP referral count has been updated.",
            rows: [
              ["Referred Company", payload.refereeCompany || payload.refereeName],
              ["Verified Progress", `${String(payload.verifiedCount ?? 1)} / 5 Verified Clients`],
              ["Advance Recorded", payload.advancePaidINR ? `INR ${String(payload.advancePaidINR)}` : "Confirmed"],
            ],
            ctaLabel: "Open VIP Referral Dashboard",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "vip_card_unlocked": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: "Congratulations! Your OOMA VIP Card & 20% Coupon Are Unlocked",
          html: renderEmailShell({
            badge: "VIP Milestone Unlocked",
            title: "5 Verified Clients Reached — OOMA VIP Card Unlocked!",
            intro: "You have unlocked your ₹5,000 OOMA VIP Card credit and exclusive 20% project discount coupon.",
            rows: [
              ["VIP Credit", "INR 5,000"],
              ["Coupon Code", payload.couponCode],
              ["Discount", "20% Off Next Milestone / Invoice"],
            ],
            ctaLabel: "Claim VIP Benefits",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "invoice_issued": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `New Invoice Issued: ${String(payload.invoiceNumber || "Invoice")} (INR ${String(payload.amount || "")})`,
          html: renderEmailShell({
            badge: "Billing & Invoices",
            title: `Invoice ${String(payload.invoiceNumber || "")} Issued`,
            intro: `A new milestone invoice has been added to ${String(payload.projectTitle || "your project")}.`,
            rows: [
              ["Invoice #", payload.invoiceNumber],
              ["Milestone", payload.milestoneTitle],
              ["Amount", `INR ${String(payload.amount || "")}`],
              ["Due Date", payload.dueDate],
              ["GST SAC Code", payload.gstSacCode || "SAC-998314"],
            ],
            ctaLabel: "View & Pay Invoice",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "payment_receipt": {
      const out: OutgoingEmailMessage[] = [];
      const clientEmail = String(payload.email || "");
      if (isValidEmail(clientEmail)) {
        out.push({
          to: clientEmail,
          subject: `Payment Confirmation: ${String(payload.invoiceNumber || "Invoice Paid")}`,
          html: renderEmailShell({
            badge: "Payment Receipt",
            title: "Payment Confirmed",
            intro: "Thank you! Your invoice payment has been recorded in the OOMA Labs Client Portal.",
            rows: [
              ["Invoice #", payload.invoiceNumber],
              ["Milestone", payload.milestoneTitle],
              ["Amount Paid", `INR ${String(payload.amountPaid || payload.amount || "")}`],
              ["Coupon Applied", payload.couponCode || "None"],
            ],
            ctaLabel: "Download Receipt in Portal",
            ctaUrl: portalUrl,
          }),
        });
      }
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          subject: `[Payment Received] ${String(payload.invoiceNumber || "")} — ${String(payload.company || "Client")}`,
          html: renderEmailShell({
            badge: "Admin Alert — Payment",
            title: "Client invoice marked paid",
            intro: "A client completed an invoice payment in the portal.",
            rows: [
              ["Company", payload.company],
              ["Client", clientEmail],
              ["Invoice #", payload.invoiceNumber],
              ["Amount", `INR ${String(payload.amountPaid || payload.amount || "")}`],
            ],
            ctaLabel: "Open Billing Tab",
            ctaUrl: adminUrl,
          }),
        });
      }
      return out;
    }

    case "ticket_created": {
      const out: OutgoingEmailMessage[] = [];
      const clientEmail = String(payload.email || "");
      if (isValidEmail(clientEmail)) {
        out.push({
          to: clientEmail,
          subject: `Support Ticket Opened: ${String(payload.ticketNumber || "")} — ${String(payload.title || "")}`,
          html: renderEmailShell({
            badge: "Support Desk",
            title: `Ticket ${String(payload.ticketNumber || "")} Received`,
            intro: "Our engineering support team has received your ticket and will respond promptly.",
            rows: [
              ["Ticket #", payload.ticketNumber],
              ["Subject", payload.title],
              ["Category", payload.category],
              ["Priority", payload.priority],
            ],
            ctaLabel: "Track Ticket",
            ctaUrl: portalUrl,
          }),
        });
      }
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          replyTo: isValidEmail(clientEmail) ? clientEmail : undefined,
          subject: `[Support ${String(payload.priority || "normal").toUpperCase()}] ${String(payload.ticketNumber || "")}: ${String(payload.title || "")}`,
          html: renderEmailShell({
            badge: "Admin Alert — Support",
            title: "New client support ticket",
            intro: String(payload.description || "A new support ticket was submitted."),
            rows: [
              ["Client", `${String(payload.clientName || "")} (${clientEmail})`],
              ["Company", payload.company],
              ["Ticket #", payload.ticketNumber],
              ["Priority", payload.priority],
            ],
            ctaLabel: "Reply in Admin Console",
            ctaUrl: adminUrl,
          }),
        });
      }
      return out;
    }

    case "ticket_updated": {
      const to = String(payload.email || "");
      if (!isValidEmail(to)) return [];
      return [
        {
          to,
          subject: `Update on Ticket ${String(payload.ticketNumber || "")}: ${String(payload.title || "")}`,
          html: renderEmailShell({
            badge: "Support Update",
            title: `Ticket ${String(payload.ticketNumber || "")} Updated`,
            intro: payload.replyMessage
              ? "Our engineering team posted a new reply on your support ticket."
              : `Your support ticket status changed to ${String(payload.status || "updated")}.`,
            rows: [
              ["Ticket #", payload.ticketNumber],
              ["Status", payload.status],
            ],
            note: payload.replyMessage ? String(payload.replyMessage) : undefined,
            ctaLabel: "View Ticket Thread",
            ctaUrl: portalUrl,
          }),
        },
      ];
    }

    case "ticket_client_reply": {
      if (!isValidEmail(adminEmail)) return [];
      const clientEmail = String(payload.email || "");
      return [
        {
          to: adminEmail,
          replyTo: isValidEmail(clientEmail) ? clientEmail : undefined,
          subject: `[Client Reply] ${String(payload.ticketNumber || "")}: ${String(payload.title || "")}`,
          html: renderEmailShell({
            badge: "Support Reply",
            title: `New reply on Ticket ${String(payload.ticketNumber || "")}`,
            intro: String(payload.message || "A client posted a reply on their support ticket."),
            rows: [
              ["Client", `${String(payload.clientName || "")} (${clientEmail})`],
              ["Company", payload.company],
              ["Ticket #", payload.ticketNumber],
              ["Subject", payload.title],
            ],
            ctaLabel: "Reply in Admin Console",
            ctaUrl: adminUrl,
          }),
        },
      ];
    }

    case "rating_submitted": {
      if (!isValidEmail(adminEmail)) return [];
      return [
        {
          to: adminEmail,
          subject: `[Client Rating] ${String(payload.overallScore ?? "")}/5 from ${String(payload.company || "Client")}`,
          html: renderEmailShell({
            badge: "Client Feedback",
            title: "New project rating submitted",
            intro: String(payload.feedbackText || "A client submitted a new project evaluation."),
            rows: [
              ["Client", payload.clientName],
              ["Company", payload.company],
              ["Overall Score", `${String(payload.overallScore ?? "")} / 5`],
              ["Would Recommend", payload.clientRecommendation ? "Yes" : "No"],
            ],
            ctaLabel: "View Reviews",
            ctaUrl: adminUrl,
          }),
        },
      ];
    }

    case "partner_application": {
      const out: OutgoingEmailMessage[] = [];
      const applicantEmail = String(payload.email || "");
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          replyTo: isValidEmail(applicantEmail) ? applicantEmail : undefined,
          subject: `[Partner Application] ${String(payload.name || "Applicant")} — ${String(payload.collaborateIn || "General")}`,
          html: renderEmailShell({
            badge: "Partnership Lead",
            title: "New OOMA Labs Partnership Application",
            intro: "A new partnership application was submitted from the website.",
            rows: [
              ["Name", payload.name],
              ["Email", applicantEmail],
              ["Phone", payload.phoneNumber],
              ["Location", payload.cityCountry],
              ["Profession", payload.currentProfession],
              ["Expertise", payload.areaOfExpertise],
              ["Track", payload.collaborateIn],
              ["LinkedIn", payload.linkedinProfile],
            ],
          }),
        });
      }
      if (isValidEmail(applicantEmail)) {
        out.push({
          to: applicantEmail,
          subject: "We Received Your OOMA Labs Partnership Application",
          html: renderEmailShell({
            badge: "Application Received",
            title: formatGreeting(payload.name, "Thanks for applying"),
            intro: "We received your partnership inquiry and our leadership team will review your background and get back to you shortly.",
            rows: [
              ["Collaboration Track", payload.collaborateIn],
              ["Area of Expertise", payload.areaOfExpertise],
            ],
            ctaLabel: "Explore OOMA Labs",
            ctaUrl: baseUrl,
          }),
        });
      }
      return out;
    }

    case "freelancer_application": {
      const out: OutgoingEmailMessage[] = [];
      const applicantEmail = String(payload.email || "");
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          replyTo: isValidEmail(applicantEmail) ? applicantEmail : undefined,
          subject: `[Freelancer Application] ${String(payload.name || "Applicant")} — ${String(payload.role || "Engineer")}`,
          html: renderEmailShell({
            badge: "Talent Application",
            title: "New Freelancer / Engineer Application",
            intro: "A candidate submitted the /freelance application form.",
            rows: [
              ["Name", payload.name],
              ["Email", applicantEmail],
              ["Phone", payload.phone],
              ["Role", payload.role],
              ["Experience", payload.experience],
              ["Availability", payload.availability],
              ["Rate", payload.rate],
              ["Portfolio / GitHub", payload.portfolio],
              ["Pitch", payload.bio],
            ],
          }),
        });
      }
      if (isValidEmail(applicantEmail)) {
        out.push({
          to: applicantEmail,
          subject: "OOMA Labs Talent Application Received",
          html: renderEmailShell({
            badge: "Application Received",
            title: `Thank you for applying, ${String(payload.name || "there")}!`,
            intro: "Our engineering team has received your freelancer profile and will reach out if there is a fit for upcoming builds.",
            rows: [
              ["Role", payload.role],
              ["Availability", payload.availability],
            ],
            ctaLabel: "Visit OOMA Labs",
            ctaUrl: baseUrl,
          }),
        });
      }
      return out;
    }

    case "quotation_request": {
      const out: OutgoingEmailMessage[] = [];
      const leadEmail = String(payload.email || "");
      if (isValidEmail(adminEmail)) {
        out.push({
          to: adminEmail,
          replyTo: isValidEmail(leadEmail) ? leadEmail : undefined,
          subject: `[Quotation Lead] ${String(payload.companyName || payload.contactName || "Prospect")} — ${String(payload.budgetRange || "")}`,
          html: renderEmailShell({
            badge: "New Quotation Request",
            title: "New Project Scope & Quotation Request",
            intro: String(payload.requirementScope || "A prospective client requested a project quotation."),
            rows: [
              ["Contact", payload.contactName],
              ["Company", payload.companyName],
              ["Email", leadEmail],
              ["Phone", payload.phone],
              ["Category", payload.projectCategory],
              ["Budget", payload.budgetRange],
              ["Timeline", payload.timeline],
            ],
            ctaLabel: "View Quotations in Admin",
            ctaUrl: adminUrl,
          }),
        });
      }
      if (isValidEmail(leadEmail)) {
        out.push({
          to: leadEmail,
          subject: "We Received Your OOMA Labs Project Quotation Request",
          html: renderEmailShell({
            badge: "Quotation Received",
            title: `Thank you, ${String(payload.contactName || "there")}!`,
            intro: "Our solutions architect is reviewing your scope and will send a tailored engineering proposal shortly.",
            rows: [
              ["Category", payload.projectCategory],
              ["Budget Range", payload.budgetRange],
              ["Timeline", payload.timeline],
            ],
            ctaLabel: "Open Client Portal",
            ctaUrl: portalUrl,
          }),
        });
      }
      return out;
    }
  }
}

export const MAX_SUBJECT_LENGTH = 180;
export const MAX_EMAILS_PER_EVENT = 4;

export const sanitizeHeaderValue = (value: unknown, maxLength = MAX_SUBJECT_LENGTH): string =>
  String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLength);

const toSafeRecipient = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\r\n<>]/g, "").trim();
  return isValidEmail(cleaned) ? cleaned : undefined;
};

/**
 * Public, hardened builder: validates recipient headers, strips CR/LF from
 * subjects, and caps the number of messages emitted per event.
 */
export function buildEmailsForEvent(
  event: EmailEventType,
  payload: Record<string, unknown>,
  adminEmail: string,
  siteUrl = "https://www.oomalabs.com"
): OutgoingEmailMessage[] {
  const raw = buildEmailsForEventRaw(event, payload, adminEmail, siteUrl);
  const safe: OutgoingEmailMessage[] = [];
  for (const msg of raw) {
    const to = toSafeRecipient(msg.to);
    if (!to) continue;
    const replyTo = toSafeRecipient(msg.replyTo);
    safe.push({
      to,
      subject: sanitizeHeaderValue(msg.subject),
      html: msg.html,
      ...(replyTo ? { replyTo } : {}),
    });
    if (safe.length >= MAX_EMAILS_PER_EVENT) break;
  }
  return safe;
}
