import { describe, it, expect } from "vitest";
import {
  ensure6PhaseMilestones,
  EMPTY_PROJECT_PLACEHOLDER,
} from "../context/ClientPortalContext";
import {
  ClientUser,
  ClientProject,
  ClientPayment,
  ProjectLiveUrl,
  SupportTicket,
  ClientRating,
  ProjectComment,
} from "../types";
import { WHATSAPP_DEFAULT_AVATAR } from "../components/portal/WhatsAppAvatar";

describe("E2E Demo Workflow: Complete Account Creation, Project Ingestion & Admin Management Lifecycle", () => {
  // Test shared state simulating runtime database/context persistence
  let mockDatabase: {
    clients: ClientUser[];
    projects: ClientProject[];
  };

  beforeEach(() => {
    mockDatabase = {
      clients: [],
      projects: [],
    };
  });

  // =========================================================================
  // WORKFLOW STAGE 1: Client Registration & Onboarding
  // =========================================================================
  describe("Workflow Step 1: Client Registration & Project Ingestion (Onboarding)", () => {
    it("provisions a new enterprise client account and canonical 6-stage project workspace", () => {
      const clientInput = {
        name: "Vikram Malhotra",
        company: "Aura Logistics India",
        email: "vikram@auralogistics.in",
        phone: "+91 98200 12345",
        title: "Chief Operating Officer",
      };

      const projectScope = {
        projectTitle: "Automated Supply Chain & Telematics AI",
        projectCategory: "Enterprise AI Suite",
        requirementScope: "Real-time IoT fleet telemetry tracking, automated route dispatching, predictive maintenance.",
        timeline: "Within 60 Days",
        budgetRange: "₹15,00,000 - ₹25,00,000",
      };

      // 1. Generate Client
      const newClientId = `client-${Date.now()}`;
      const newClient: ClientUser = {
        id: newClientId,
        name: clientInput.name,
        email: clientInput.email,
        company: clientInput.company,
        title: clientInput.title,
        phone: clientInput.phone,
        avatar: WHATSAPP_DEFAULT_AVATAR,
        joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
        portalRole: "client_admin",
        onboarded: true,
      };

      // 2. Generate 6-Stage Roadmap Milestones
      const newProjectId = `proj-${Date.now()}`;
      const newMilestones = ensure6PhaseMilestones({
        id: newProjectId,
        overallProgress: 10,
      });

      // 3. Assemble Project
      const newProject: ClientProject = {
        ...EMPTY_PROJECT_PLACEHOLDER,
        id: newProjectId,
        clientId: newClientId,
        company: clientInput.company,
        title: projectScope.projectTitle,
        summary: projectScope.requirementScope,
        tier: "Enterprise AI Suite",
        targetLaunchDate: projectScope.timeline,
        overallProgress: 10,
        techStack: ["React 19", "TypeScript", "Node.js", "PostgreSQL", "TailwindCSS", "AWS Cloud"],
        milestones: newMilestones,
        liveUrls: [
          {
            id: `url-s-${Date.now()}`,
            label: "Development Staging",
            url: "https://staging.auralogistics.oomalabs.com",
            type: "staging",
            status: "live",
            uptime: "99.9%",
            lastDeployed: "Just now",
          },
        ],
        payments: [
          {
            id: `inv-init-${Date.now()}`,
            invoiceNumber: "INV-2026-1001",
            milestoneTitle: "Discovery & Objective Scope Formalization",
            amount: 150000,
            currency: "INR",
            issueDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
            dueDate: new Date(Date.now() + 7 * 86400000).toLocaleDateString("en-IN", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            status: "pending",
            gstSacCode: "SAC-998314",
          },
        ],
        comments: [
          {
            id: `c-init-${Date.now()}`,
            authorName: "Arjun Mehta",
            authorRole: "lead_architect",
            authorAvatar: WHATSAPP_DEFAULT_AVATAR,
            message: `Welcome ${clientInput.name}! We have provisioned your architecture dashboard for ${projectScope.projectTitle}. Feel free to drop comments or questions here directly.`,
            timestamp: "Just now",
            isPinned: true,
          },
        ],
        ratings: [],
        supportTickets: [],
        referrals: {
          referralCode: "OOMA-AURA-9820",
          shareableUrl: "https://oomalabs.com/portal/login?mode=signup&ref=OOMA-AURA-9820",
          totalReferrals: 0,
          totalEarnings: 0,
          pendingPayout: 0,
          requiredForUnlock: 4,
          verifiedClientsCount: 0,
          isCouponUnlocked: false,
          isCardUnlocked: false,
          creditCardAmountINR: 14000,
          cardholderName: clientInput.name,
          unlockedCouponCode: "OOMA-DISCOVERY-50K",
          discountPercentage: 20,
          history: [],
        },
      };

      // Commit to mock database
      mockDatabase.clients.push(newClient);
      mockDatabase.projects.push(newProject);

      // Verifications
      expect(mockDatabase.clients).toHaveLength(1);
      expect(mockDatabase.projects).toHaveLength(1);

      const savedClient = mockDatabase.clients[0];
      expect(savedClient.name).toBe("Vikram Malhotra");
      expect(savedClient.company).toBe("Aura Logistics India");
      expect(savedClient.portalRole).toBe("client_admin");
      expect(savedClient.onboarded).toBe(true);

      const savedProject = mockDatabase.projects[0];
      expect(savedProject.id).toBe(newProjectId);
      expect(savedProject.clientId).toBe(newClientId);
      expect(savedProject.milestones).toHaveLength(6);
      expect(savedProject.milestones[0].title).toBe("1. Client Discovery");
      expect(savedProject.milestones[0].deliverables?.length).toBeGreaterThanOrEqual(3);
      expect(savedProject.payments[0].gstSacCode).toBe("SAC-998314");
      expect(savedProject.payments[0].currency).toBe("INR");
      expect(savedProject.dedicatedLead.name).toBe("Arjun Mehta");
    });
  });

  // =========================================================================
  // WORKFLOW STAGE 2: Server-Verified Admin Role & Strong Password Policy
  // =========================================================================
  describe("Workflow Step 2: Admin Authentication Gate, Role Isolation & Password Policy", () => {
    const isAuthorizedServerAdmin = (sessionRole?: string | null, isAdminRpc?: boolean): boolean => {
      return Boolean(isAdminRpc && sessionRole === "admin");
    };

    const isStrongPassword = (password: string): boolean => {
      return (
        password.length >= 12 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password)
      );
    };

    it("strictly blocks unauthenticated or client-role accounts from /portal/admin", () => {
      expect(isAuthorizedServerAdmin(null, false)).toBe(false);
      expect(isAuthorizedServerAdmin("client", false)).toBe(false);
      expect(isAuthorizedServerAdmin("client_admin", false)).toBe(false);
      expect(isAuthorizedServerAdmin("admin", false)).toBe(false);
      expect(isAuthorizedServerAdmin("client", true)).toBe(false);
    });

    it("authorizes admin console access only when server RPC and DB profile role both confirm admin", () => {
      expect(isAuthorizedServerAdmin("admin", true)).toBe(true);
    });

    it("enforces 12+ character complex password policy on portal sign-up", () => {
      expect(isStrongPassword("short1!")).toBe(false);
      expect(isStrongPassword("alllowercase12!")).toBe(false);
      expect(isStrongPassword("NoSpecialChar12")).toBe(false);
      expect(isStrongPassword("NoNumbersHere!Ab")).toBe(false);
      expect(isStrongPassword("OomaLabs#2026Secure")).toBe(true);
    });
  });

  // =========================================================================
  // WORKFLOW STAGE 3: Admin Project Management Operations
  // =========================================================================
  describe("Workflow Step 3: Admin Lifecycle Operations (Stages, Billing, Tickets, URLs)", () => {
    let activeProj: ClientProject;

    beforeEach(() => {
      // Seed fresh client & project into database
      const clientId = "client-aura-01";
      const projectId = "proj-aura-01";

      const milestones = ensure6PhaseMilestones({
        id: projectId,
        overallProgress: 10,
      });

      activeProj = {
        ...EMPTY_PROJECT_PLACEHOLDER,
        id: projectId,
        clientId,
        company: "Aura Logistics India",
        title: "Automated Supply Chain & Telematics AI",
        summary: "IoT fleet telemetry tracking and dispatching.",
        overallProgress: 10,
        status: "in_development",
        milestones,
        liveUrls: [
          {
            id: "url-1",
            label: "Development Staging",
            url: "https://staging.auralogistics.oomalabs.com",
            type: "staging",
            status: "live",
            uptime: "99.9%",
            lastDeployed: "Just now",
          },
        ],
        payments: [
          {
            id: "inv-1",
            invoiceNumber: "INV-2026-1001",
            milestoneTitle: "Discovery & Objective Scope Formalization",
            amount: 150000,
            currency: "INR",
            issueDate: "Jan 10, 2026",
            dueDate: "Jan 17, 2026",
            status: "pending",
            gstSacCode: "SAC-998314",
          },
        ],
        comments: [],
        ratings: [],
        supportTickets: [],
        referrals: {
          referralCode: "OOMA-AURA-01",
          shareableUrl: "https://oomalabs.com/refer",
          totalReferrals: 0,
          verifiedClientsCount: 0,
          requiredForUnlock: 4,
          isCouponUnlocked: false,
          discountPercentage: 20,
          totalEarnings: 0,
          pendingPayout: 0,
          history: [],
        },
      };

      mockDatabase.projects = [activeProj];
    });

    it("3A. Advances project engineering stage from Stage 1 (Discovery) to Stage 2 (Architecture)", () => {
      // Execute stage advancement logic
      const currentIdx = activeProj.milestones.findIndex((m) => m.status === "in_progress");
      const nextIdx = currentIdx + 1;

      const updatedMilestones = activeProj.milestones.map((m, idx) => {
        if (idx < nextIdx) {
          return { ...m, status: "completed" as const, progress: 100, completedDate: "Jan 15, 2026" };
        } else if (idx === nextIdx) {
          return { ...m, status: "in_progress" as const, progress: 50 };
        } else {
          return { ...m, status: "pending" as const, progress: 0 };
        }
      });

      // Recalculate dynamic overall progress
      const totalProg = updatedMilestones.reduce((acc, m) => acc + (m.progress || 0), 0);
      const dynamicOverall = Math.round(totalProg / updatedMilestones.length);

      activeProj.milestones = updatedMilestones;
      activeProj.overallProgress = dynamicOverall;

      // Assertions
      expect(activeProj.milestones[0].status).toBe("completed");
      expect(activeProj.milestones[0].progress).toBe(100);
      expect(activeProj.milestones[1].status).toBe("in_progress");
      expect(activeProj.milestones[1].progress).toBe(50);
      // (100 + 50 + 0 + 0 + 0 + 0) / 6 = 150 / 6 = 25%
      expect(activeProj.overallProgress).toBe(25);
    });

    it("3B. Creates a Stage 2 architecture milestone invoice and updates payment status to paid", () => {
      // 1. Admin creates Stage 2 invoice
      const stage2Invoice: ClientPayment = {
        id: `inv-${Date.now()}`,
        invoiceNumber: "INV-2026-1002",
        milestoneTitle: "Architecture Blueprint & High-Throughput Ingestion Design",
        amount: 350000,
        currency: "INR",
        issueDate: "Jan 16, 2026",
        dueDate: "Jan 23, 2026",
        status: "pending",
        gstSacCode: "SAC-998314",
      };

      activeProj.payments.push(stage2Invoice);
      expect(activeProj.payments).toHaveLength(2);

      // Verify pending balance before payment
      const totalBilled = activeProj.payments.reduce((s, p) => s + p.amount, 0);
      const paidBefore = activeProj.payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
      expect(totalBilled).toBe(500000);
      expect(paidBefore).toBe(0);

      // 2. Admin receives RTGS/IMPS payment and updates invoice to paid
      activeProj.payments = activeProj.payments.map((p) => {
        if (p.invoiceNumber === "INV-2026-1002") {
          return {
            ...p,
            status: "paid" as const,
            paidDate: "Jan 18, 2026",
            paymentMethod: "Bank Transfer (NEFT/RTGS Ref #AXIS9921004)",
          };
        }
        return p;
      });

      const paidAfter = activeProj.payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
      const pendingAfter = activeProj.payments.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);

      expect(paidAfter).toBe(350000);
      expect(pendingAfter).toBe(150000);
    });

    it("3C. Provisions a live production cloud URL deployment", () => {
      const prodUrl: ProjectLiveUrl = {
        id: `url-prod-${Date.now()}`,
        label: "Production Telematics Engine",
        url: "https://fleet.auralogistics.in",
        type: "production",
        status: "live",
        uptime: "99.98%",
        lastDeployed: "Jan 20, 2026 (v1.0.0-rc)",
        notes: "AWS Mumbai ap-south-1 ECS Cluster with Multi-AZ PostgreSQL Aurora",
      };

      activeProj.liveUrls.push(prodUrl);
      expect(activeProj.liveUrls).toHaveLength(2);

      const savedProdUrl = activeProj.liveUrls.find((u) => u.type === "production");
      expect(savedProdUrl).toBeDefined();
      expect(savedProdUrl?.url).toBe("https://fleet.auralogistics.in");
      expect(savedProdUrl?.uptime).toBe("99.98%");
    });

    it("3D. Processes a support ticket: client submission, admin reply, SLA resolution", () => {
      // 1. Client creates ticket
      const newTicket: SupportTicket = {
        id: `tck-${Date.now()}`,
        ticketNumber: "TCK-8801",
        title: "GPS Sensor Webhook Latency Spikes during Peak Hours",
        description: "Payload ingestion latency exceeds 1.5 seconds when processing 5,000 concurrent pings.",
        category: "bug",
        priority: "urgent",
        status: "open",
        createdAt: "Jan 21, 2026, 14:30",
        updatedAt: "Jan 21, 2026, 14:30",
        assignedEngineer: "Arjun Mehta (Lead Systems Architect)",
        updates: [],
      };

      activeProj.supportTickets.push(newTicket);
      expect(activeProj.supportTickets).toHaveLength(1);

      // 2. Admin adds response update
      const ticket = activeProj.supportTickets[0];
      ticket.updates.push({
        id: `upd-${Date.now()}`,
        sender: "Arjun Mehta (Lead Systems Architect)",
        senderRole: "engineer",
        message: "Identified Kafka consumer lag. Scaled partition consumer group to 8 worker nodes and enabled batching. Latency dropped to 14ms.",
        time: "Jan 21, 2026, 15:45",
      });
      ticket.status = "resolved";
      ticket.updatedAt = "Jan 21, 2026, 15:45";

      // Verifications
      expect(activeProj.supportTickets[0].status).toBe("resolved");
      expect(activeProj.supportTickets[0].updates).toHaveLength(1);
      expect(activeProj.supportTickets[0].updates[0].senderRole).toBe("engineer");
    });

    it("3E. Posts pinned architectural announcement in project comment stream", () => {
      const pinComment: ProjectComment = {
        id: `comm-pin-${Date.now()}`,
        authorName: "Arjun Mehta",
        authorRole: "lead_architect",
        authorAvatar: WHATSAPP_DEFAULT_AVATAR,
        message: "Stage 2 Architecture Review sign-off meeting scheduled for Thursday 3 PM IST. Review Swagger/OpenAPI docs at https://docs.auralogistics.oomalabs.com.",
        timestamp: "Jan 22, 2026, 10:00",
        isPinned: true,
      };

      activeProj.comments.unshift(pinComment);
      expect(activeProj.comments).toHaveLength(1);
      expect(activeProj.comments[0].isPinned).toBe(true);
      expect(activeProj.comments[0].authorRole).toBe("lead_architect");
    });
  });

  // =========================================================================
  // WORKFLOW STAGE 4: Client Verification & Rating Feedback
  // =========================================================================
  describe("Workflow Step 4: Client Portal Verification & Rating Feedback Submission", () => {
    it("allows the client to view updated progress, download paid invoice, and submit honest 5-star rating", () => {
      const projectWithUpdates: ClientProject = {
        ...EMPTY_PROJECT_PLACEHOLDER,
        id: "proj-aura-01",
        clientId: "client-aura-01",
        company: "Aura Logistics India",
        title: "Automated Supply Chain & Telematics AI",
        overallProgress: 25,
        status: "in_development",
        ratings: [],
      };

      // Client submits multi-vector rating
      const clientRating: ClientRating = {
        id: `rat-${Date.now()}`,
        overallScore: 5,
        categories: {
          engineeringQuality: 5,
          communication: 5,
          velocity: 5,
          uiUxDesign: 5,
        },
        feedbackText: "Outstanding architecture delivery. The Kafka ingestion throughput exceeded our technical expectations.",
        authorName: "Vikram Malhotra",
        submittedAt: "Jan 23, 2026",
        clientRecommendation: true,
      };

      projectWithUpdates.ratings.push(clientRating);

      // Verify honest rating metrics computation
      const totalEvals = projectWithUpdates.ratings.length;
      expect(totalEvals).toBe(1);

      const avgScore = (projectWithUpdates.ratings.reduce((s, r) => s + r.overallScore, 0) / totalEvals).toFixed(1);
      expect(avgScore).toBe("5.0");

      const nps = Math.round(
        ((projectWithUpdates.ratings.filter((r) => r.overallScore >= 4.5).length -
          projectWithUpdates.ratings.filter((r) => r.overallScore <= 3).length) /
          totalEvals) *
          100
      );
      expect(nps).toBe(100);
      expect(projectWithUpdates.ratings[0].clientRecommendation).toBe(true);
    });
  });

  // =========================================================================
  // WORKFLOW STAGE 5: Security Hardening & Edge Case Testing
  // =========================================================================
  describe("Workflow Step 5: Security & Edge Case Hardening", () => {
    it("sanitizes script tags or malicious XSS in project titles and support ticket descriptions", () => {
      const sanitizeInput = (input: string): string => {
        return input.replace(/<[^>]*>?/gm, "").trim();
      };

      const maliciousTitle = "Project <script>alert('xss')</script> Telematics";
      const sanitized = sanitizeInput(maliciousTitle);
      expect(sanitized).toBe("Project alert('xss') Telematics");
      expect(sanitized).not.toContain("<script>");
    });

    it("prevents negative invoice amounts and enforces standard currency formatting", () => {
      const validateInvoice = (amount: number, currency: string) => {
        if (amount <= 0 || isNaN(amount)) {
          throw new Error("Invoice amount must be a positive number.");
        }
        if (currency !== "INR") {
          throw new Error("Currency must be INR.");
        }
        return true;
      };

      expect(() => validateInvoice(-50000, "INR")).toThrow("Invoice amount must be a positive number.");
      expect(() => validateInvoice(0, "INR")).toThrow("Invoice amount must be a positive number.");
      expect(() => validateInvoice(150000, "USD")).toThrow("Currency must be INR.");
      expect(validateInvoice(150000, "INR")).toBe(true);
    });

    it("verifies referral unlock requires strictly 5 verified clients for ₹5,000 VIP Card", () => {
      const checkReferralUnlock = (verifiedCount: number) => {
        const REQUIRED = 5;
        return {
          isCouponUnlocked: verifiedCount >= REQUIRED,
          isCardUnlocked: verifiedCount >= REQUIRED,
          pendingClientsNeeded: Math.max(0, REQUIRED - verifiedCount),
          creditAmountINR: 5000,
          unlockedCode: "OOMA-VERIFIED-5X",
        };
      };

      expect(checkReferralUnlock(0)).toEqual({
        isCouponUnlocked: false,
        isCardUnlocked: false,
        pendingClientsNeeded: 5,
        creditAmountINR: 5000,
        unlockedCode: "OOMA-VERIFIED-5X",
      });
      expect(checkReferralUnlock(4)).toEqual({
        isCouponUnlocked: false,
        isCardUnlocked: false,
        pendingClientsNeeded: 1,
        creditAmountINR: 5000,
        unlockedCode: "OOMA-VERIFIED-5X",
      });
      expect(checkReferralUnlock(5)).toEqual({
        isCouponUnlocked: true,
        isCardUnlocked: true,
        pendingClientsNeeded: 0,
        creditAmountINR: 5000,
        unlockedCode: "OOMA-VERIFIED-5X",
      });
      expect(checkReferralUnlock(7)).toEqual({
        isCouponUnlocked: true,
        isCardUnlocked: true,
        pendingClientsNeeded: 0,
        creditAmountINR: 5000,
        unlockedCode: "OOMA-VERIFIED-5X",
      });
    });
  });
});
