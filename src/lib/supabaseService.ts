import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import { WHATSAPP_DEFAULT_AVATAR, sanitizeAvatarUrl } from "../components/portal/WhatsAppAvatar";
import {
  ClientUser,
  ClientProject,
  ProjectMilestone,
  ProjectLiveUrl,
  ClientPayment,
  ProjectComment,
  ClientRating,
  SupportTicket,
  TicketAttachment,
  ClientReferralData,
  ReferralLead,
  ReferralVettingStatus,
} from "../types";

interface SupabaseReferralRecord {
  id: string;
  referrer_project_id: string;
  referrer_name: string;
  referrer_email: string;
  referee_name: string;
  referee_email: string;
  referee_company?: string;
  referee_phone?: string;
  requirement_brief?: string;
  status?: ReferralVettingStatus;
  advance_paid_inr?: number;
  reward_amount?: number;
  created_at?: string;
  updated_at?: string;
}

// Canonical 6 stages baseline
const CANONICAL_6_STAGES = [
  {
    stage: 1,
    title: "1. Client Discovery",
    description: "Intake and audit of client assets, existing brand design tokens, AWS/GCP cloud environments, and external telematics vendor API credentials.",
    deliverables: ["Client Asset & Brand Guideline Ingestion", "NIC E-Way Bill & NETC FASTag API Keys Verification", "Cloud Infrastructure Scoping & Access Setup"],
  },
  {
    stage: 2,
    title: "2. Objective Requirements Gathering",
    description: "Formal Scope of Work (SOW), multi-depot operational workflows, functional specifications, and PostgreSQL database ER schemas.",
    deliverables: ["Formal SOW & Functional Requirement Document", "PostgreSQL Schema & Depot Partitioning Model", "Dispatcher & Driver User Story Mapping"],
  },
  {
    stage: 3,
    title: "3. UI/UX Development",
    description: "High-contrast driver screens optimized for direct sunlight, transport dispatcher operations console, and interactive Figma design sign-off.",
    deliverables: ["Figma Design System & High-Contrast Mobile Tokens", "Dispatcher Fleet Map & Toll Ledger Wireframes", "Client Design Review & Final Sign-Off"],
  },
  {
    stage: 4,
    title: "4. Development",
    description: "Fullstack engineering: Live GPS map telemetry, NPCI FASTag webhook integration, driver web application, and GST tax invoicing engine.",
    deliverables: ["Live GPS Telematics & FASTag Toll Ledger APIs", "Driver Trip Manifest & E-Way Bill QR Scanner UI", "GST Compliant Invoicing Engine (HSN/SAC 9965)"],
  },
  {
    stage: 5,
    title: "5. Testing",
    description: "End-to-end integration testing across 4 regional transport hubs, security vulnerability assessment, and client User Acceptance Testing (UAT).",
    deliverables: ["Cross-Browser & Low-Connectivity Mobile QA", "OWASP Top 10 Security Penetration Audit", "Client User Acceptance Testing (UAT) Sign-Off"],
  },
  {
    stage: 6,
    title: "6. Hosting",
    description: "Production cloud launch on AWS Mumbai, domain SSL/TLS certificate binding, 99.98% uptime monitoring, and final handover.",
    deliverables: ["Production AWS Mumbai Multi-AZ Launch", "DNS & SSL Certificate Binding", "24/7 Sentry & CloudWatch Monitoring Handover"],
  },
];

export const supabaseService = {
  /**
   * Fetch clients (profiles) from Supabase - optionally filtered by user ID for tenant isolation
   */
  async fetchClients(filterUserId?: string): Promise<ClientUser[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];

    try {
      let query = supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (filterUserId) {
        query = query.eq("id", filterUserId);
      }

      const { data, error } = await query;

      if (error) {
        console.warn("[Supabase] Error fetching profiles:", error.message);
        return [];
      }

      return (data || []).map((row) => ({
        id: row.id,
        name: row.name || row.full_name,
        email: row.email,
        company: row.company || row.company_name,
        title: row.title || "Client Partner",
        phone: row.phone || "+91 98000 00000",
        avatar: sanitizeAvatarUrl(row.avatar_url),
        joinedDate: row.created_at ? new Date(row.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "Recently",
        portalRole: row.role || "client",
      }));
    } catch (err) {
      console.error("[Supabase] fetchClients failed:", err);
      return [];
    }
  },

  /**
   * Fetch projects - optionally filtered by client ID for strict tenant isolation
   */
  async fetchProjects(filterClientId?: string): Promise<ClientProject[]> {
    const supabase = getSupabaseClient();
    if (!supabase) return [];

    try {
      let projectsQuery = supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (filterClientId) {
        projectsQuery = projectsQuery.eq("client_id", filterClientId);
      }

      const { data: projectsData, error: projErr } = await projectsQuery;

      if (projErr || !projectsData) {
        console.warn("[Supabase] Error fetching projects:", projErr?.message);
        return [];
      }

      const targetProjectIds = projectsData.map((p) => p.id);

      // Fetch related records in parallel, bounded by target project IDs when filtered
      let milestonesQuery = supabase.from("milestones").select("*").order("sort_order", { ascending: true });
      let urlsQuery = supabase.from("live_urls").select("*");
      let invoicesQuery = supabase.from("invoices").select("*").order("created_at", { ascending: false });
      let commentsQuery = supabase.from("comments").select("*").order("created_at", { ascending: true });
      let ratingsQuery = supabase.from("ratings").select("*");
      let ticketsQuery = supabase.from("support_tickets").select("*").order("created_at", { ascending: false });
      let referralsQuery = supabase.from("referrals").select("*").order("created_at", { ascending: false });

      if (filterClientId && targetProjectIds.length > 0) {
        milestonesQuery = milestonesQuery.in("project_id", targetProjectIds);
        urlsQuery = urlsQuery.in("project_id", targetProjectIds);
        invoicesQuery = invoicesQuery.in("project_id", targetProjectIds);
        commentsQuery = commentsQuery.in("project_id", targetProjectIds);
        ratingsQuery = ratingsQuery.in("project_id", targetProjectIds);
        ticketsQuery = ticketsQuery.in("project_id", targetProjectIds);
        referralsQuery = referralsQuery.in("referrer_project_id", targetProjectIds);
      }

      const [milestonesRes, urlsRes, invoicesRes, commentsRes, ratingsRes, ticketsRes, referralsRes] = await Promise.all([
        milestonesQuery,
        urlsQuery,
        invoicesQuery,
        commentsQuery,
        ratingsQuery,
        ticketsQuery,
        referralsQuery,
      ]);

      const allMilestones = milestonesRes.data || [];
      const allUrls = urlsRes.data || [];
      const allInvoices = invoicesRes.data || [];
      const allComments = commentsRes.data || [];
      const allRatings = ratingsRes.data || [];
      const allTickets = ticketsRes.data || [];
      const allReferrals = referralsRes.data || [];

      return projectsData.map((p): ClientProject => {
        let milestones: ProjectMilestone[] = allMilestones
          .filter((m) => m.project_id === p.id)
          .map((m) => ({
            id: m.id,
            title: m.title,
            description: m.description || "",
            notes: m.description || "",
            status: m.status,
            progress: Number(m.progress) || 0,
            dueDate: m.due_date,
            completedDate: m.completed_date || undefined,
            deliverables: m.deliverables || [],
          }));

        // If no milestones found or legacy sprint titles linger, map to canonical 6 stages
        if (milestones.length === 0 || milestones.some((m) => m.title?.toLowerCase().includes("sprint"))) {
          const overall = Number(p.overall_progress) || 0;
          milestones = CANONICAL_6_STAGES.map((tmpl, idx) => {
            const existing = milestones[idx];
            const isCompleted = overall >= (idx + 1) * 16.6 || existing?.status === "completed";
            const isInProgress = !isCompleted && (overall >= idx * 16.6 || existing?.status === "in_progress" || idx === 0);
            return {
              id: existing?.id?.startsWith("m-") ? existing.id : `m-${p.id}-${idx + 1}`,
              title: tmpl.title,
              description: existing?.description || tmpl.description,
              notes: existing?.notes || existing?.description || tmpl.description,
              status: isCompleted ? "completed" : isInProgress ? "in_progress" : "pending",
              progress: isCompleted ? 100 : isInProgress ? (existing?.progress || (idx === 0 ? 30 : 15)) : 0,
              dueDate: existing?.dueDate || (idx === 5 ? (p.target_launch_date || "Launch Handover") : `Target: Week ${(idx + 1) * 2}`),
              completedDate: isCompleted ? (existing?.completedDate || p.start_date || "Completed") : undefined,
              deliverables: tmpl.deliverables,
            };
          });
        }

        const liveUrls: ProjectLiveUrl[] = allUrls
          .filter((u) => u.project_id === p.id)
          .map((u) => ({
            id: u.id,
            label: u.label,
            url: u.url,
            type: u.type,
            status: u.status,
            uptime: u.uptime || "99.9%",
            lastDeployed: u.last_deployed || "Recently",
            notes: u.notes || undefined,
          }));

        const payments: ClientPayment[] = allInvoices
          .filter((inv) => inv.project_id === p.id)
          .map((inv) => ({
            id: inv.id,
            invoiceNumber: inv.invoice_number,
            milestoneTitle: inv.milestone_title,
            amount: Number(inv.amount),
            currency: "INR",
            gstSacCode: inv.gst_sac || "998314",
            issueDate: inv.issue_date,
            dueDate: inv.due_date,
            paidDate: inv.paid_date || undefined,
            status: inv.status,
            paymentMethod: inv.payment_method || undefined,
          }));

        const comments: ProjectComment[] = allComments
          .filter((c) => c.project_id === p.id)
          .map((c) => ({
            id: c.id,
            authorName: c.author_name,
            authorRole: c.author_role || "client",
            authorAvatar: c.author_avatar,
            message: c.message,
            timestamp: c.created_at ? new Date(c.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) + " IST" : "Just now",
            isPinned: Boolean(c.is_pinned),
            attachments: c.attachments || [],
          }));

        const ratings: ClientRating[] = allRatings
          .filter((r) => r.project_id === p.id)
          .map((r) => ({
            id: r.id,
            overallScore: r.overall_score,
            categories: {
              engineeringQuality: r.engineering_quality,
              communication: r.communication,
              velocity: r.velocity,
              uiUxDesign: r.ui_ux_design,
            },
            feedbackText: r.feedback_text,
            authorName: r.author_name,
            submittedAt: r.created_at ? new Date(r.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "Recently",
            clientRecommendation: Boolean(r.client_recommendation),
          }));

        const supportTickets: SupportTicket[] = allTickets
          .filter((t) => t.project_id === p.id)
          .map((t) => ({
            id: t.id,
            ticketNumber: t.ticket_number,
            title: t.title,
            description: t.description,
            category: t.category,
            priority: t.priority,
            status: t.status,
            assignedEngineer: t.assigned_engineer || "OOMA Labs Team (Lead Systems Architect)",
            createdAt: t.created_at ? new Date(t.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "Recently",
            updatedAt: "Recently",
            attachments: t.attachments || (t.updates?.[0]?.attachments) || [],
            deviceInfo: t.device_info || (t.updates?.[0]?.deviceInfo) || undefined,
            updates: t.updates || [],
          }));

        // Hydrate real referral leads from public.referrals using permanent projects.referral_code
        const cleanCompany = (p.company || "CLIENT").replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase() || "CLNT";
        const generatedCode =
          typeof p.referral_code === "string" && p.referral_code.trim()
            ? p.referral_code.trim().toUpperCase()
            : `OOMA-${cleanCompany}-${p.id.slice(-4).toUpperCase()}`;
        const projectReferralRows = allReferrals.filter((r) => r.referrer_project_id === p.id);
        const referralHistory = projectReferralRows.map((r) => ({
          id: r.id,
          contactName: r.referee_name || "Lead",
          companyName: r.referee_company || "",
          email: r.referee_email || "",
          phone: r.referee_phone || "",
          requirementBrief: r.requirement_brief || "",
          status: (r.status || "under_vetting") as "under_vetting" | "requirement_verified" | "advance_paid" | "verified_client" | "rejected",
          advancePaidINR: Number(r.advance_paid_inr) || 0,
          rewardAmount: Number(r.reward_amount) || 1000,
          date: r.created_at ? new Date(r.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "",
        }));
        const verifiedCount = referralHistory.filter((l) => l.status === "verified_client" || l.status === "advance_paid").length;
        const isUnlocked = verifiedCount >= 5;
        const referrals: ClientReferralData = {
          referralCode: generatedCode,
          shareableUrl: `https://www.oomalabs.com/invite/${encodeURIComponent(generatedCode)}`,
          totalReferrals: referralHistory.length,
          verifiedClientsCount: verifiedCount,
          requiredForUnlock: 5,
          isCouponUnlocked: isUnlocked,
          isCardUnlocked: isUnlocked,
          creditCardAmountINR: 5000,
          cardholderName: p.company || "VIP Client Partner",
          unlockedCouponCode: isUnlocked ? `OOMA-VIP-${p.id.slice(-6).toUpperCase()}` : "",
          discountPercentage: 20,
          totalEarnings: verifiedCount * 1000,
          pendingPayout: 0,
          history: referralHistory,
        };

        return {
          id: p.id,
          title: p.title,
          clientId: p.client_id,
          company: p.company,
          summary: p.summary || "",
          tier: p.tier || "Strategic Engineering",
          overallProgress: Number(p.overall_progress) || 0,
          status: p.status,
          startDate: p.start_date,
          targetLaunchDate: p.target_launch_date,
          techStack: p.tech_stack || [],
          dedicatedLead: {
            name: p.lead_name || "OOMA Labs Team",
            role: p.lead_role || "Lead Systems Architect (OOMA Labs Hyderabad)",
            avatar: sanitizeAvatarUrl(p.lead_avatar),
            email: p.lead_email || "hello@oomalabs.com",
            status: "Available at Hyderabad Tech Center",
          },
          milestones,
          liveUrls,
          ratings,
          comments,
          payments,
          supportTickets,
          referrals,
        };
      });
    } catch (err) {
      console.error("[Supabase] fetchProjects error:", err);
      return [];
    }
  },

  /**
   * Update Project in Supabase
   */
  async updateProject(projectId: string, updates: Partial<ClientProject>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.overallProgress !== undefined) payload.overall_progress = updates.overallProgress;
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.summary !== undefined) payload.summary = updates.summary;
      if (updates.targetLaunchDate !== undefined) payload.target_launch_date = updates.targetLaunchDate;
      if (updates.techStack !== undefined) payload.tech_stack = updates.techStack;
      if (updates.tier !== undefined) payload.tier = updates.tier;
      if (updates.dedicatedLead) {
        if (updates.dedicatedLead.name) payload.lead_name = updates.dedicatedLead.name;
        if (updates.dedicatedLead.role) payload.lead_role = updates.dedicatedLead.role;
        if (updates.dedicatedLead.email) payload.lead_email = updates.dedicatedLead.email;
        if (updates.dedicatedLead.avatar) payload.lead_avatar = updates.dedicatedLead.avatar;
      }

      const { error } = await supabase.from("projects").update(payload).eq("id", projectId);
      if (error) {
        console.warn("[Supabase] updateProject error:", error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error("[Supabase] updateProject failed:", err);
      return false;
    }
  },

  /**
   * Delete Project in Supabase
   */
  async deleteProject(projectId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("projects").delete().eq("id", projectId);
      return !error;
    } catch (err) {
      console.error("[Supabase] deleteProject error:", err);
      return false;
    }
  },

  /**
   * Provision new Client & Project in Supabase via a single transactional RPC.
   * RLS no longer allows clients to write directly to admin-managed tables.
   */
  async createClientAndProject(client: ClientUser, project: ClientProject): Promise<{ success: boolean; error?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: "Database connection unavailable." };

    try {
      const { error } = await supabase.rpc("provision_client_workspace", {
        p_client: {
          id: client.id,
          name: client.name,
          email: client.email,
          company: client.company,
          title: client.title,
          phone: client.phone,
          avatar: client.avatar,
          role: "client",
          onboarded: client.onboarded ?? false,
        },
        p_project: {
          id: project.id,
          client_id: client.id,
          title: project.title,
          company: project.company,
          summary: project.summary,
          tier: project.tier,
          overall_progress: project.overallProgress,
          status: project.status,
          start_date: project.startDate,
          target_launch_date: project.targetLaunchDate,
          tech_stack: project.techStack,
          referral_code: project.referrals?.referralCode || null,
          lead_name: project.dedicatedLead?.name,
          lead_role: project.dedicatedLead?.role,
          lead_email: project.dedicatedLead?.email,
          lead_avatar: project.dedicatedLead?.avatar,
        },
        p_milestones: project.milestones.map((m, idx) => ({
          id: m.id,
          title: m.title,
          description: m.notes || m.description,
          status: m.status,
          progress: m.progress,
          due_date: m.dueDate,
          completed_date: m.completedDate || null,
          deliverables: m.deliverables || [],
          sort_order: idx + 1,
        })),
        p_invoices: project.payments.map((p) => ({
          id: p.id,
          invoice_number: p.invoiceNumber,
          milestone_title: p.milestoneTitle,
          amount: p.amount,
          currency: p.currency || "INR",
          gst_sac: p.gstSacCode || "998314",
          issue_date: p.issueDate,
          due_date: p.dueDate,
          paid_date: p.paidDate || null,
          status: p.status,
          payment_method: p.paymentMethod || null,
          razorpay_payment_id: p.razorpayPaymentId || null,
        })),
        p_live_urls: project.liveUrls.map((u) => ({
          id: u.id,
          label: u.label,
          url: u.url,
          type: u.type,
          status: u.status,
          uptime: u.uptime,
          last_deployed: u.lastDeployed,
          notes: u.notes,
        })),
        p_comments: (project.comments || []).map((c) => ({
          id: c.id,
          author_name: c.authorName,
          author_role: c.authorRole,
          author_avatar: c.authorAvatar || null,
          message: c.message,
          is_pinned: Boolean(c.isPinned),
          attachments: c.attachments || [],
        })),
      });

      if (error) {
        console.error("[Supabase] createClientAndProject RPC error:", error.message);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error("[Supabase] createClientAndProject failed:", err);
      const message = err instanceof Error ? err.message : "Failed to provision workspace.";
      return { success: false, error: message };
    }
  },

  /**
   * Create Milestone in Supabase
   */
  async createMilestone(projectId: string, milestone: ProjectMilestone | Omit<ProjectMilestone, "id">): Promise<string | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const id = "id" in milestone && milestone.id ? milestone.id : `m-${Date.now()}`;
      const { error } = await supabase.from("milestones").insert({
        id,
        project_id: projectId,
        title: milestone.title,
        description: milestone.notes || milestone.description || "",
        status: milestone.status || "pending",
        progress: milestone.progress || 0,
        due_date: milestone.dueDate,
        completed_date: milestone.completedDate || null,
        deliverables: milestone.deliverables || [],
      });
      if (error) {
        console.warn("[Supabase] createMilestone error:", error.message);
        return null;
      }
      return id;
    } catch (err) {
      console.error("[Supabase] createMilestone failed:", err);
      return null;
    }
  },

  /**
   * Update Milestone in Supabase
   */
  async updateMilestone(milestoneId: string, updates: Partial<ProjectMilestone>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {};
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.notes !== undefined || updates.description !== undefined) {
        payload.description = updates.notes || updates.description;
      }
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.progress !== undefined) payload.progress = updates.progress;
      if (updates.dueDate !== undefined) payload.due_date = updates.dueDate;
      if (updates.completedDate !== undefined) payload.completed_date = updates.completedDate;
      if (updates.deliverables !== undefined) payload.deliverables = updates.deliverables;

      const { error } = await supabase.from("milestones").update(payload).eq("id", milestoneId);
      if (error) {
        console.warn("[Supabase] updateMilestone error:", error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.error("[Supabase] updateMilestone error:", e);
      return false;
    }
  },

  /**
   * Delete Milestone in Supabase
   */
  async deleteMilestone(milestoneId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("milestones").delete().eq("id", milestoneId);
      return !error;
    } catch (e) {
      console.error("[Supabase] deleteMilestone error:", e);
      return false;
    }
  },

  /**
   * Create Invoice in Supabase
   */
  async createInvoice(projectId: string, invoice: ClientPayment | Omit<ClientPayment, "id">): Promise<string | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const id = "id" in invoice && invoice.id ? invoice.id : `inv-${Date.now()}`;
      const { error } = await supabase.from("invoices").insert({
        id,
        project_id: projectId,
        invoice_number: invoice.invoiceNumber,
        milestone_title: invoice.milestoneTitle,
        amount: invoice.amount,
        currency: invoice.currency || "INR",
        gst_sac: invoice.gstSacCode || "998314",
        issue_date: invoice.issueDate,
        due_date: invoice.dueDate,
        paid_date: invoice.paidDate || null,
        status: invoice.status || "pending",
        payment_method: invoice.paymentMethod || null,
      });
      if (error) {
        console.warn("[Supabase] createInvoice error:", error.message);
        return null;
      }
      return id;
    } catch (err) {
      console.error("[Supabase] createInvoice failed:", err);
      return null;
    }
  },

  /**
   * Update Invoice in Supabase
   */
  async updateInvoice(invoiceId: string, updates: Partial<ClientPayment>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {};
      if (updates.status !== undefined) payload.status = updates.status;
      if ("paidDate" in updates) payload.paid_date = updates.paidDate || null;
      if (updates.invoiceNumber !== undefined) payload.invoice_number = updates.invoiceNumber;
      if (updates.milestoneTitle !== undefined) payload.milestone_title = updates.milestoneTitle;
      if (updates.amount !== undefined) payload.amount = updates.amount;
      if (updates.dueDate !== undefined) payload.due_date = updates.dueDate;
      if (updates.gstSacCode !== undefined) payload.gst_sac = updates.gstSacCode;
      if (updates.paymentMethod !== undefined) payload.payment_method = updates.paymentMethod;

      const { error } = await supabase.from("invoices").update(payload).eq("id", invoiceId);
      if (error) {
        console.warn("[Supabase] updateInvoice error:", error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.error("[Supabase] updateInvoice error:", e);
      return false;
    }
  },

  /**
   * Delete Invoice in Supabase
   */
  async deleteInvoice(invoiceId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
      return !error;
    } catch (e) {
      console.error("[Supabase] deleteInvoice error:", e);
      return false;
    }
  },

  /**
   * Create Live URL in Supabase
   */
  async createLiveUrl(projectId: string, url: ProjectLiveUrl | Omit<ProjectLiveUrl, "id">): Promise<string | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const id = "id" in url && url.id ? url.id : `url-${Date.now()}`;
      const { error } = await supabase.from("live_urls").insert({
        id,
        project_id: projectId,
        label: url.label,
        url: url.url,
        type: url.type,
        status: url.status || "live",
        uptime: url.uptime || "99.98%",
        last_deployed: url.lastDeployed || "Recently",
        notes: url.notes || null,
      });
      if (error) {
        console.warn("[Supabase] createLiveUrl error:", error.message);
        return null;
      }
      return id;
    } catch (err) {
      console.error("[Supabase] createLiveUrl failed:", err);
      return null;
    }
  },

  /**
   * Update Live URL in Supabase
   */
  async updateLiveUrl(urlId: string, updates: Partial<ProjectLiveUrl>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {};
      if (updates.label !== undefined) payload.label = updates.label;
      if (updates.url !== undefined) payload.url = updates.url;
      if (updates.type !== undefined) payload.type = updates.type;
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.uptime !== undefined) payload.uptime = updates.uptime;
      if (updates.lastDeployed !== undefined) payload.last_deployed = updates.lastDeployed;
      if (updates.notes !== undefined) payload.notes = updates.notes;

      const { error } = await supabase.from("live_urls").update(payload).eq("id", urlId);
      return !error;
    } catch (e) {
      console.error("[Supabase] updateLiveUrl error:", e);
      return false;
    }
  },

  /**
   * Delete Live URL in Supabase
   */
  async deleteLiveUrl(urlId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("live_urls").delete().eq("id", urlId);
      return !error;
    } catch (e) {
      console.error("[Supabase] deleteLiveUrl error:", e);
      return false;
    }
  },

  /**
   * Create Comment in Supabase
   */
  async createComment(projectId: string, comment: ProjectComment): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("comments").insert({
        id: comment.id,
        project_id: projectId,
        author_name: comment.authorName,
        author_role: comment.authorRole,
        author_avatar: comment.authorAvatar || null,
        message: comment.message,
        is_pinned: Boolean(comment.isPinned),
        attachments: comment.attachments || [],
      });
      return !error;
    } catch (err) {
      console.error("[Supabase] createComment failed:", err);
      return false;
    }
  },

  /**
   * Update Comment (e.g. Pin/Unpin) in Supabase
   */
  async updateComment(commentId: string, updates: Partial<ProjectComment>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {};
      if (updates.isPinned !== undefined) payload.is_pinned = updates.isPinned;
      if (updates.message !== undefined) payload.message = updates.message;

      const { error } = await supabase.from("comments").update(payload).eq("id", commentId);
      return !error;
    } catch (err) {
      console.error("[Supabase] updateComment failed:", err);
      return false;
    }
  },

  /**
   * Delete Comment in Supabase
   */
  async deleteComment(commentId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      return !error;
    } catch (err) {
      console.error("[Supabase] deleteComment failed:", err);
      return false;
    }
  },

  /**
   * Create Support Ticket in Supabase
   */
  async createSupportTicket(projectId: string, ticket: SupportTicket): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("support_tickets").insert({
        id: ticket.id,
        project_id: projectId,
        ticket_number: ticket.ticketNumber,
        title: ticket.title,
        description: ticket.description,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status || "open",
        assigned_engineer: ticket.assignedEngineer || "OOMA Labs Team (Lead Systems Architect)",
        updates: ticket.updates || [],
      });
      return !error;
    } catch (err) {
      console.error("[Supabase] createSupportTicket failed:", err);
      return false;
    }
  },

  /**
   * Append a reply to a support ticket (clients cannot update status/assignee).
   */
  async appendTicketUpdate(ticketId: string, message: string, attachments?: TicketAttachment[]): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.rpc("append_ticket_update", {
        p_ticket_id: ticketId,
        p_message: message,
        p_attachments: attachments && attachments.length > 0 ? attachments : null,
      });
      if (error) {
        console.error("[Supabase] appendTicketUpdate error:", error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error("[Supabase] appendTicketUpdate failed:", err);
      return false;
    }
  },

  /**
   * Update Support Ticket in Supabase (admins only)
   */
  async updateSupportTicket(ticketId: string, updates: Partial<SupportTicket>): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.priority !== undefined) payload.priority = updates.priority;
      if (updates.updates !== undefined) payload.updates = updates.updates;
      if (updates.assignedEngineer !== undefined) payload.assigned_engineer = updates.assignedEngineer;

      const { error } = await supabase.from("support_tickets").update(payload).eq("id", ticketId);
      return !error;
    } catch (err) {
      console.error("[Supabase] updateSupportTicket failed:", err);
      return false;
    }
  },

  /**
   * Create Client Rating in Supabase
   */
  async createRating(projectId: string, rating: ClientRating): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("ratings").insert({
        id: rating.id,
        project_id: projectId,
        overall_score: rating.overallScore,
        engineering_quality: rating.categories.engineeringQuality,
        communication: rating.categories.communication,
        velocity: rating.categories.velocity,
        ui_ux_design: rating.categories.uiUxDesign,
        feedback_text: rating.feedbackText,
        author_name: rating.authorName,
        client_recommendation: rating.clientRecommendation,
      });
      return !error;
    } catch (err) {
      console.error("[Supabase] createRating failed:", err);
      return false;
    }
  },

  /**
   * Fetch Referrals for a project from Supabase
   */
  async fetchReferrals(projectId: string): Promise<ClientReferralData | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const { data, error } = await supabase
        .from("referrals")
        .select("*")
        .eq("referrer_project_id", projectId)
        .order("created_at", { ascending: false });

      if (error || !data) return null;

      const rows = data as unknown as SupabaseReferralRecord[];
      const leads: ReferralLead[] = rows.map((r) => ({
        id: r.id,
        contactName: r.referee_name || "",
        companyName: r.referee_company || "",
        email: r.referee_email || "",
        phone: r.referee_phone || "",
        requirementBrief: r.requirement_brief || "",
        status: r.status || "under_vetting",
        advancePaidINR: r.advance_paid_inr || 0,
        rewardAmount: r.reward_amount || 1000,
        date: r.created_at ? new Date(r.created_at).toISOString().split("T")[0] : "",
      }));

      const verifiedCount = leads.filter((l) => l.status === "verified_client").length;
      const isUnlocked = verifiedCount >= 5;

      return {
        referralCode: `OOMA-${projectId.slice(0, 4).toUpperCase()}`,
        shareableUrl: `https://oomalabs.com/onboard?ref=${projectId}`,
        totalReferrals: leads.length,
        verifiedClientsCount: verifiedCount,
        requiredForUnlock: 5,
        isCouponUnlocked: isUnlocked,
        isCardUnlocked: isUnlocked,
        creditCardAmountINR: 5000,
        cardholderName: "Verified Partner",
        unlockedCouponCode: isUnlocked ? `OOMA-VIP-${projectId.slice(-6).toUpperCase()}` : "",
        discountPercentage: 20,
        totalEarnings: verifiedCount * 1000,
        pendingPayout: 0,
        history: leads,
      };
    } catch (err) {
      console.error("[Supabase] fetchReferrals failed:", err);
      return null;
    }
  },

  /**
   * Create Referral lead in Supabase
   */
  async createReferralLead(projectId: string, lead: {
    referrerName: string;
    referrerEmail: string;
    refereeName: string;
    refereeEmail: string;
    refereeCompany?: string;
    refereePhone?: string;
  }): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { error } = await supabase.from("referrals").insert({
        referrer_project_id: projectId,
        referrer_name: lead.referrerName,
        referrer_email: lead.referrerEmail,
        referee_name: lead.refereeName,
        referee_email: lead.refereeEmail,
        referee_company: lead.refereeCompany || "",
        referee_phone: lead.refereePhone || "",
        status: "under_vetting",
      });
      return !error;
    } catch (err) {
      console.error("[Supabase] createReferralLead failed:", err);
      return false;
    }
  },

  /**
   * Automatically credit a referral lead under the original client's project
   * using their permanent referral code (runs via SECURITY DEFINER RPC with
   * self-referral and duplicate-email protection).
   */
  async recordReferralByCode(params: {
    referralCode: string;
    refereeName: string;
    refereeCompany?: string;
    refereeEmail: string;
    refereePhone?: string;
    requirementBrief?: string;
  }): Promise<{ ok: boolean; reason?: string; referralId?: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { ok: false, reason: "unconfigured" };

    const cleanCode = params.referralCode.trim().toUpperCase();
    const cleanEmail = params.refereeEmail.trim().toLowerCase();
    if (!cleanCode || !cleanEmail) {
      return { ok: false, reason: "missing_fields" };
    }

    try {
      const { data, error } = await supabase.rpc("record_referral_from_code", {
        p_ref_code: cleanCode,
        p_referee_name: params.refereeName.trim(),
        p_referee_company: (params.refereeCompany || "").trim(),
        p_referee_email: cleanEmail,
        p_referee_phone: (params.refereePhone || "").trim(),
        p_requirement_brief: (params.requirementBrief || "").trim(),
      });

      if (error) {
        console.warn("[Supabase] record_referral_from_code RPC error:", error.message);
        return { ok: false, reason: error.message };
      }

      const result = (data || {}) as { ok?: boolean; reason?: string; referral_id?: string };
      return {
        ok: Boolean(result.ok),
        reason: result.reason,
        referralId: result.referral_id,
      };
    } catch (err) {
      console.error("[Supabase] recordReferralByCode failed:", err);
      return { ok: false, reason: "exception" };
    }
  },

  /**
   * Update Referral Lead status in Supabase
   */
  async updateReferralStatus(referralId: string, status: string, advancePaidINR?: number): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const payload: Record<string, unknown> = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (typeof advancePaidINR === "number") {
        payload.advance_paid_inr = advancePaidINR;
      }
      const { error } = await supabase.from("referrals").update(payload).eq("id", referralId);
      return !error;
    } catch (err) {
      console.error("[Supabase] updateReferralStatus failed:", err);
      return false;
    }
  },

  /**
   * Upload all local memory/localStorage clients and projects to Supabase (1-Click migration)
   */
  async uploadLocalDataToSupabase(clients: ClientUser[], projects: ClientProject[]): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, message: "Supabase client not configured." };
    }

    try {
      let migratedCount = 0;
      for (const client of clients) {
        const clientProjects = projects.filter((p) => p.clientId === client.id);
        for (const proj of clientProjects) {
          const result = await this.createClientAndProject(client, proj);
          if (!result.success) {
            throw new Error(result.error || "Failed to migrate a project.");
          }
          migratedCount++;
        }
      }

      return {
        success: true,
        message: `Successfully synchronized ${clients.length} clients and ${migratedCount} projects to Supabase PostgreSQL!`,
      };
    } catch (err: unknown) {
      const error = err as Error;
      return { success: false, message: error.message || "Failed to upload to Supabase." };
    }
  },
};
