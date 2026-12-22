/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import {
  ClientUser,
  ClientProject,
  ProjectMilestone,
  ProjectLiveUrl,
  ClientRating,
  ProjectComment,
  ClientPayment,
  SupportTicket,
  SupportTicketUpdate,
  TicketAttachment,
  ClientReferralData,
} from "../types";
import { isSupabaseConfigured, getSupabaseClient } from "../lib/supabase";
import { supabaseService } from "../lib/supabaseService";
import { computeProjectProgress } from "../lib/progressCalculator";
import { WHATSAPP_DEFAULT_AVATAR, sanitizeAvatarUrl } from "../components/portal/WhatsAppAvatar";
import { sendTransactionalEmail } from "../lib/emailService";

// Helper for formatting Indian currency (INR / ₹)
export const formatINR = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

// Helper for standardized human-readable date formatting (e.g. "15 Nov 2026")
export const formatPortalDate = (dateStr?: string): string => {
  if (!dateStr) return "N/A";
  if (/[a-zA-Z]/.test(dateStr)) return dateStr.replace(/^(Target:\s*)+/i, "");
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// ==============================================================================
// CANONICAL 6 DELIVERY STAGES & EDITABLE NOTES (CLEAN - NO CLUTTER)
// ==============================================================================
export const CANONICAL_6_STAGES: { stage: number; title: string; defaultNotes: string; deliverables: string[] }[] = [
  {
    stage: 1,
    title: "1. Getting Started",
    defaultNotes: "We collect your brand assets, logos, logins, and goals so we can kick off smoothly.",
    deliverables: [
      "Share logos, colors, and content",
      "Connect domain and required accounts",
      "Agree on project goals and timeline",
    ],
  },
  {
    stage: 2,
    title: "2. Planning & Features",
    defaultNotes: "We list every page and feature we are building so everything is clear before design starts.",
    deliverables: [
      "Finalize feature list and project plan",
      "Map out how users move through the app",
      "Sign off on scope and milestones",
    ],
  },
  {
    stage: 3,
    title: "3. Design (UI/UX)",
    defaultNotes: "We design the look and feel of your website or app for both mobile and desktop.",
    deliverables: [
      "Mobile and desktop screen designs",
      "Clickable preview to test the flow",
      "Your feedback and design approval",
    ],
  },
  {
    stage: 4,
    title: "4. Building Your App",
    defaultNotes: "Our team builds your screens, backend features, database, and third-party integrations.",
    deliverables: [
      "Build screens and user interactions",
      "Set up backend, database, and logins",
      "Connect payments, emails, or APIs",
    ],
  },
  {
    stage: 5,
    title: "5. Testing & Review",
    defaultNotes: "We test everything across phones and browsers and fix any issues before launch.",
    deliverables: [
      "Check on mobile, tablet, and desktop",
      "Test security, speed, and key flows",
      "Your final review and approval",
    ],
  },
  {
    stage: 6,
    title: "6. Launch & Support",
    defaultNotes: "We publish your project live on your domain and keep monitoring it for smooth performance.",
    deliverables: [
      "Publish live on your custom domain",
      "Set up HTTPS security and backups",
      "Handover and ongoing support",
    ],
  },
];

export const CANONICAL_6_PHASES = CANONICAL_6_STAGES.map((s) => ({
  title: s.title,
  description: s.defaultNotes,
  deliverables: s.deliverables,
}));

export function ensure6PhaseMilestones(project: {
  id?: string;
  milestones?: ProjectMilestone[];
  overallProgress?: number;
  startDate?: string;
  targetLaunchDate?: string;
}): ProjectMilestone[] {
  const current = project.milestones || [];

  // Check if compliant: strictly 6 items, clean stage titles, no 'sprint' keyword
  const isStrictlyCompliant =
    current.length === 6 &&
    current.every(
      (m) =>
        m.title &&
        !m.title.toLowerCase().includes("sprint") &&
        !m.description?.toLowerCase().includes("initial database schemas, authentication")
    );

  const isLegacyJargon = (text?: string) => {
    if (!text) return true;
    return /intake of all client assets|formal scope of work \(sow\)|figma wireframes, design tokens|fullstack engineering implementation|security penetration audits|production cloud launch \(aws\/gcp\)|brand identity & design tokens|entity-relationship \(er\) schemas|ssl tls 1\.3/i.test(text);
  };

  if (isStrictlyCompliant) {
    return current.map((m, idx) => {
      const stage = CANONICAL_6_STAGES[idx];
      const cleanNote = isLegacyJargon(m.notes || m.description) ? (stage?.defaultNotes || "") : (m.notes || m.description || "");
      const hasLegacyDeliverable = (m.deliverables || []).some((d) => isLegacyJargon(d));
      return {
        ...m,
        title: stage?.title || m.title,
        notes: cleanNote,
        description: cleanNote,
        deliverables: m.deliverables && m.deliverables.length > 0 && !hasLegacyDeliverable
          ? m.deliverables
          : (stage?.deliverables || []),
      };
    });
  }

  // Generate standard 6 stages, preserving progress and custom notes
  const overall = project.overallProgress ?? 0;
  return CANONICAL_6_STAGES.map((stage, idx) => {
    const existing = current[idx];
    const isCompleted = overall >= (idx + 1) * 16.6 || existing?.status === "completed";
    const isInProgress = !isCompleted && (overall >= idx * 16.6 || existing?.status === "in_progress" || idx === 0);
    const progress = isCompleted ? 100 : isInProgress ? (existing?.progress || (idx === 0 ? 30 : 15)) : 0;
    const status: "completed" | "in_progress" | "pending" = isCompleted ? "completed" : isInProgress ? "in_progress" : "pending";
    const noteText =
      existing?.notes ||
      (existing?.description && !existing.description.toLowerCase().includes("initial database schemas")
        ? existing.description
        : stage.defaultNotes);

    return {
      id: existing?.id?.startsWith("m-") ? existing.id : `m-${project.id || "proj"}-${idx + 1}`,
      title: stage.title,
      description: noteText,
      notes: noteText,
      status,
      progress,
      dueDate: existing?.dueDate
        ? existing.dueDate.replace(/^(Target:\s*)+/i, "")
        : (idx === 5 ? (project.targetLaunchDate?.replace(/^(Target:\s*)+/i, "") || "Target Handover") : `Week ${(idx + 1) * 2}`),
      completedDate: isCompleted ? (existing?.completedDate || project.startDate || "Completed") : undefined,
      deliverables: existing?.deliverables && existing.deliverables.length > 0 ? existing.deliverables : (stage.deliverables || []),
    };
  });
}

// Production Clients (populated from PostgreSQL / Supabase)
export const MOCK_CLIENTS: ClientUser[] = [];

export const INITIAL_PROJECTS: ClientProject[] = [];

export const EMPTY_PROJECT_PLACEHOLDER: ClientProject = {
  id: "proj-placeholder",
  title: "New Client Workspace",
  clientId: "",
  company: "Enterprise Partner",
  summary: "Your dedicated engineering workspace is being prepared.",
  tier: "Strategic Engineering",
  overallProgress: 0,
  status: "in_development",
  startDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
  targetLaunchDate: "Scheduled Handover",
  techStack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
  dedicatedLead: {
    name: "OOMA Labs Team",
    role: "Lead Systems Architect (OOMA Labs Hyderabad)",
    avatar: WHATSAPP_DEFAULT_AVATAR,
    email: "hello@oomalabs.com",
    status: "Available at Hyderabad Tech Center",
  },
  milestones: [],
  liveUrls: [],
  ratings: [],
  comments: [],
  payments: [],
  supportTickets: [],
    referrals: {
    referralCode: "",
    shareableUrl: "https://oomalabs.com/referrals",
    totalReferrals: 0,
    verifiedClientsCount: 0,
    requiredForUnlock: 5,
    isCouponUnlocked: false,
    isCardUnlocked: false,
    creditCardAmountINR: 5000,
    discountPercentage: 20,
    totalEarnings: 0,
    pendingPayout: 0,
    history: [],
  },
};

export interface SpreadsheetRow {
  projectId: string;
  projectTitle: string;
  company: string;
  clientName: string;
  clientEmail: string;
  stageName: string;
  stageStatus: "completed" | "in_progress" | "pending";
  stageProgress: number;
  stageDueDate: string;
  overallProgress: number;
  primaryUrl: string;
  totalBudgetINR: number;
  paidINR: number;
  pendingINR: number;
}

interface ClientPortalContextType {
  clientUser: ClientUser | null;
  projects: ClientProject[];
  activeProject: ClientProject;
  availableClients: ClientUser[];
  selectProject: (id: string) => void;
  logoutClient: () => void;
  addComment: (message: string, attachments?: { name: string; url: string; size: string }[]) => void;
  submitRating: (data: {
    overallScore: number;
    categories: { engineeringQuality: number; communication: number; velocity: number; uiUxDesign: number };
    feedbackText: string;
    clientRecommendation: boolean;
  }) => void;
  payInvoice: (invoiceId: string, appliedCouponCode?: string, discountAmountINR?: number) => void;
  submitReferral: (data: {
    contactName: string;
    companyName: string;
    email: string;
    phone?: string;
    requirementBrief?: string;
  }) => void;
  verifyReferralRequirement: (projectId: string, referralId: string) => void;
  confirmReferralAdvancePaid: (projectId: string, referralId: string, advancePaidINR: number) => void;
  submitQuotationRequest: (data: {
    referralCode?: string;
    contactName: string;
    companyName: string;
    email: string;
    phone: string;
    projectCategory: string;
    requirementScope: string;
    budgetRange: string;
    timeline: string;
  }) => { success: boolean; leadId: string };
  createSupportTicket: (data: {
    title: string;
    description: string;
    category: SupportTicket["category"];
    priority: SupportTicket["priority"];
    attachments?: TicketAttachment[];
    deviceInfo?: SupportTicket["deviceInfo"];
  }) => void;
  addTicketReply: (ticketId: string, message: string, attachments?: TicketAttachment[]) => void;

  // --- ADMIN & SPREADSHEET PORTAL CONTROLS ---
  updateTicketStatus: (projectId: string, ticketId: string, status: SupportTicket["status"], assignedEngineer?: string) => void;
  adminReplyToTicket: (projectId: string, ticketId: string, message: string) => void;
  adminPostComment: (projectId: string, message: string, isPinned?: boolean) => void;
  togglePinComment: (projectId: string, commentId: string) => void;
  deleteComment: (projectId: string, commentId: string) => void;
  updateProjectDetails: (projectId: string, updates: Partial<ClientProject>) => void;
  updateMilestone: (projectId: string, milestoneId: string, updates: Partial<ProjectMilestone>) => void;
  advanceProjectStage: (projectId: string) => void;
  setProjectStageIndex: (projectId: string, stageIndex: number) => void;
  addMilestone: (projectId: string, milestone: Omit<ProjectMilestone, "id">) => void;
  deleteMilestone: (projectId: string, milestoneId: string) => void;
  updateLiveUrl: (projectId: string, urlId: string, updates: Partial<ProjectLiveUrl>) => void;
  addLiveUrl: (projectId: string, url: Omit<ProjectLiveUrl, "id">) => void;
  deleteLiveUrl: (projectId: string, urlId: string) => void;
  addInvoice: (projectId: string, invoice: Omit<ClientPayment, "id">) => void;
  updateInvoice: (projectId: string, invoiceId: string, updates: Partial<ClientPayment>) => void;
  deleteInvoice: (projectId: string, invoiceId: string) => void;
  createClientAndProject: (
    clientData: { name: string; email: string; company: string; phone?: string; title?: string },
    projectData: {
      title: string;
      summary: string;
      targetLaunchDate: string;
      techStack: string[];
      milestones: { title: string; description: string; dueDate: string }[];
      invoices: { milestoneTitle: string; amount: number; dueDate: string }[];
      liveUrls: { label: string; url: string; type: ProjectLiveUrl["type"] }[];
    }
  ) => string;
  deleteProject: (projectId: string) => void;
  exportToSpreadsheetCSV: () => void;
  importFromSpreadsheetCSV: (csvString: string) => { success: boolean; message: string; rowsCount?: number };
  getSpreadsheetRows: () => SpreadsheetRow[];
  saveSpreadsheetRow: (row: SpreadsheetRow) => void;

  // Supabase Cloud Integration
  supabaseStatus: "connected" | "unconfigured" | "connecting" | "error";
  syncSupabase: () => Promise<{ success: boolean; message: string }>;
  uploadLocalToSupabase: () => Promise<{ success: boolean; message: string }>;

  // Auth & Session Verification (P0-1, P0-2, P1-1)
  authLoading: boolean;
  userProjects: ClientProject[];
  signInWithPassword: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signUpWithPassword: (params: {
    name: string;
    company: string;
    email: string;
    phone?: string;
    password: string;
    referralCode?: string;
  }) => Promise<{ success: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  resendVerificationEmail: (email: string, referralCode?: string) => Promise<{ success: boolean; error?: string }>;
  signInWithOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  signInWithOAuth: (provider: "google" | "facebook", nextPath?: string) => Promise<{ success: boolean; error?: string; isProviderDisabled?: boolean }>;
  completeOnboarding: (data: {
    name: string;
    company: string;
    title: string;
    phone: string;
    projectTitle: string;
    projectCategory: string;
    requirementScope: string;
    timeline: string;
    budgetRange: string;
    referralCode?: string;
  }) => Promise<void>;
  purgeAllDemoData: () => Promise<{ success: boolean; count: number }>;
  addProjectComment: (projectId: string, message: string) => void;
}

const ClientPortalContext = createContext<ClientPortalContextType | undefined>(undefined);

const lastActionTimestamps = new Map<string, number>();
const allowClientAction = (actionKey: string, cooldownMs = 3000): boolean => {
  const now = Date.now();
  const prev = lastActionTimestamps.get(actionKey) || 0;
  if (now - prev < cooldownMs) {
    return false;
  }
  lastActionTimestamps.set(actionKey, now);
  return true;
};

export const ClientPortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured());

  // P0-2: Security Hardening - Purge multi-client leaked blobs on mount
  useEffect(() => {
    try {
      localStorage.removeItem("ooma_all_clients_inr");
      localStorage.removeItem("ooma_cached_clients");
      localStorage.removeItem("ooma_client_projects_inr");
      localStorage.removeItem("ooma_cached_projects");
    } catch {
      // ignore
    }
  }, []);

  const [clients, setClients] = useState<ClientUser[]>([]);

  const [clientUser, setClientUser] = useState<ClientUser | null>(() => {
    try {
      const savedUser = localStorage.getItem("ooma_client_user_inr") || localStorage.getItem("ooma_real_client_user");
      if (savedUser) {
        const parsed: ClientUser = JSON.parse(savedUser);
        const isMock =
          parsed.id?.startsWith("client-bharatlogistics") ||
          parsed.id?.startsWith("client-swasthyacare") ||
          parsed.company?.includes("BharatLogistics") ||
          parsed.company?.includes("SwasthyaCare");
        if (!isMock) {
          return {
            ...parsed,
            avatar: sanitizeAvatarUrl(parsed.avatar),
            // Never trust cached portalRole from localStorage before Supabase session/profile verification
            portalRole: "client",
            onboarded: Boolean(parsed.onboarded),
          };
        }
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [projects, setProjects] = useState<ClientProject[]>([]);

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem("ooma_active_project_id_inr");
      if (
        savedId &&
        !savedId.startsWith("proj-bharatlogistics") &&
        !savedId.startsWith("proj-swasthyacare")
      ) {
        return savedId;
      }
    } catch (e) {
      console.error(e);
    }
    return "";
  });

  useEffect(() => {
    if (clientUser) {
      localStorage.setItem("ooma_client_user_inr", JSON.stringify(clientUser));
    } else {
      localStorage.removeItem("ooma_client_user_inr");
      localStorage.removeItem("ooma_real_client_user");
    }
  }, [clientUser]);

  useEffect(() => {
    if (activeProjectId) {
      localStorage.setItem("ooma_active_project_id_inr", activeProjectId);
    } else {
      localStorage.removeItem("ooma_active_project_id_inr");
    }
  }, [activeProjectId]);

  // Supabase Cloud State & Sync
  const [supabaseStatus, setSupabaseStatus] = useState<"connected" | "unconfigured" | "connecting" | "error">(
    isSupabaseConfigured() ? "connecting" : "unconfigured"
  );

  const syncSupabase = async (): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured()) {
      setSupabaseStatus("unconfigured");
      return { success: false, message: "Supabase URL and Anon Key are not configured." };
    }
    setSupabaseStatus("connecting");
    try {
      const supabase = getSupabaseClient();
      const { data: { session } } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };

      if (!supabase || !session?.user) {
        setSupabaseStatus("connected");
        return {
          success: false,
          message: "No active session. Sign in to sync your client portal workspace.",
        };
      }

      const { data: rpcIsAdmin, error: rpcError } = await supabase.rpc("is_admin");
      const isServerAdmin = !rpcError && rpcIsAdmin === true;
      const targetClientId = isServerAdmin ? undefined : session.user.id;

      const [remoteProjects, remoteClients] = await Promise.all([
        supabaseService.fetchProjects(targetClientId),
        supabaseService.fetchClients(targetClientId),
      ]);

      const sanitizedRemote = remoteProjects.map((p) => ({
        ...p,
        milestones: ensure6PhaseMilestones(p),
      }));
      setProjects(sanitizedRemote);
      setActiveProjectId((prev) => {
        if (sanitizedRemote.length === 0) return "";
        if (!prev || !sanitizedRemote.some((p) => p.id === prev)) {
          return sanitizedRemote[0].id;
        }
        return prev;
      });
      setClients(remoteClients);
      setSupabaseStatus("connected");
      return {
        success: true,
        message: `Connected to Supabase! Loaded ${remoteProjects.length} projects and ${remoteClients.length} clients from PostgreSQL.`,
      };
    } catch (err: unknown) {
      setSupabaseStatus("error");
      const error = err as Error;
      return { success: false, message: error.message || "Failed to sync from Supabase." };
    }
  };

  const uploadLocalToSupabase = async (): Promise<{ success: boolean; message: string }> => {
    return await supabaseService.uploadLocalDataToSupabase(clients, projects);
  };

  // Immediate sanitization on mount to wipe any lingering sprint data
  useEffect(() => {
    setProjects((prev) => {
      let modified = false;
      const sanitized = prev.map((p) => {
        const clean = ensure6PhaseMilestones(p);
        const hasLegacySprint = (p.milestones || []).length !== 6 || (p.milestones || []).some((m) => m.title?.toLowerCase().includes("sprint"));
        if (hasLegacySprint) {
          modified = true;
          return { ...p, milestones: clean };
        }
        return p;
      });
      if (modified) {
        try {
          localStorage.setItem("ooma_client_projects_inr", JSON.stringify(sanitized));
        } catch (e) {
          console.error(e);
        }
        return sanitized;
      }
      return prev;
    });
  }, []);

  // P1-1: Verify active Supabase session on boot (localStorage cannot spoof session)
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      if (!isSupabaseConfigured()) {
        setAuthLoading(false);
        return;
      }

      const client = getSupabaseClient();
      if (!client) {
        setAuthLoading(false);
        return;
      }

      try {
        const { data: { session }, error: sessionError } = await client.auth.getSession();
        if (sessionError || !session?.user) {
          // No active session: wipe display cache
          if (isMounted) {
            setClientUser(null);
            localStorage.removeItem("ooma_client_user_inr");
            localStorage.removeItem("ooma_real_client_user");
          }
        } else {
          // Valid authenticated session: load real profile by user.id
          const { data: profile } = await client
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .maybeSingle();

          const loadedUser: ClientUser = profile ? {
            id: profile.id,
            name: profile.full_name || profile.name || session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Client",
            email: profile.email || session.user.email || "",
            company: profile.company_name || profile.company || "",
            title: profile.title || "Project Director",
            avatar: sanitizeAvatarUrl(profile.avatar_url || profile.avatar),
            joinedDate: profile.created_at ? new Date(profile.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
            portalRole: profile.role || "client",
            onboarded: Boolean(profile.onboarded),
          } : {
            id: session.user.id,
            name: session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Client",
            email: session.user.email || "",
            company: session.user.user_metadata?.company || "",
            title: "Project Director",
            avatar: sanitizeAvatarUrl(session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture) || WHATSAPP_DEFAULT_AVATAR,
            joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
            portalRole: "client",
            onboarded: false,
          };

          if (isMounted) {
            setClientUser(loadedUser);
            localStorage.setItem("ooma_client_user_inr", JSON.stringify(loadedUser));
            localStorage.setItem("ooma_real_client_user", JSON.stringify(loadedUser));
          }
        }
      } catch (e) {
        console.error("[Session verification error]", e);
        if (isMounted) setClientUser(null);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  // Initial fetch and Realtime sync listener
  useEffect(() => {
    if (isSupabaseConfigured()) {
      syncSupabase();

      const client = getSupabaseClient();
      if (client) {
        const { data: authListener } = client.auth.onAuthStateChange(async (event, session) => {
          if (event === "SIGNED_OUT") {
            setClientUser(null);
            localStorage.removeItem("ooma_client_user_inr");
            localStorage.removeItem("ooma_real_client_user");
          } else if (session?.user && (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED")) {
            const { data: profile } = await client
              .from("profiles")
              .select("*")
              .eq("id", session.user.id)
              .maybeSingle();

            const updatedUser: ClientUser = profile ? {
              id: profile.id,
              name: profile.full_name || profile.name || session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Client",
              email: profile.email || session.user.email || "",
              company: profile.company_name || profile.company || "Enterprise Client",
              title: profile.title || "Project Director",
              avatar: sanitizeAvatarUrl(profile.avatar_url || profile.avatar),
              joinedDate: profile.created_at ? new Date(profile.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
              portalRole: profile.role || "client",
              onboarded: profile.onboarded ?? false,
            } : {
              id: session.user.id,
              name: session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Client",
              email: session.user.email || "",
              company: session.user.user_metadata?.company || "",
              title: "Project Director",
              avatar: sanitizeAvatarUrl(session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture) || WHATSAPP_DEFAULT_AVATAR,
              joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
              portalRole: "client",
              onboarded: false,
            };

            setClientUser(updatedUser);
            localStorage.setItem("ooma_client_user_inr", JSON.stringify(updatedUser));
            localStorage.setItem("ooma_real_client_user", JSON.stringify(updatedUser));

            if (event === "SIGNED_IN" && !profile && updatedUser.email) {
              const welcomeKey = `ooma_welcomed_${session.user.id}`;
              if (!localStorage.getItem(welcomeKey)) {
                localStorage.setItem(welcomeKey, "1");
                void sendTransactionalEmail("onboarding_welcome", {
                  email: updatedUser.email,
                  name: updatedUser.name,
                });
              }
            }
          }
        });

        let isMounted = true;
        let channel: ReturnType<typeof client.channel> | null = null;
        let realtimeDebounceTimer: ReturnType<typeof setTimeout> | null = null;
        let isRefreshing = false;

        const handleRealtimeUpdate = (payload?: { table?: string; eventType?: string }) => {
          // Live admin toast on new client submissions
          if (payload?.eventType === "INSERT" && typeof window !== "undefined") {
            const path = window.location.pathname;
            if (path.includes("oomaadmin")) {
              const labels: Record<string, string> = {
                support_tickets: "New support ticket received",
                comments: "New client message posted",
                referrals: "New referral submitted",
                ratings: "New client review submitted",
                projects: "New client project created",
              };
              const msg = payload.table ? labels[payload.table] : undefined;
              if (msg) {
                import("sonner").then(({ toast }) => toast.info(msg)).catch(() => undefined);
              }
            }
          }

          if (realtimeDebounceTimer) clearTimeout(realtimeDebounceTimer);
          realtimeDebounceTimer = setTimeout(async () => {
            if (isRefreshing || !isMounted) return;
            isRefreshing = true;
            try {
              const { data: { session } } = await client.auth.getSession();
              if (!session?.user) return;
              const { data: rpcIsAdmin, error: rpcError } = await client.rpc("is_admin");
              const targetClientId = !rpcError && rpcIsAdmin === true ? undefined : session.user.id;
              const [projs, cls] = await Promise.all([
                supabaseService.fetchProjects(targetClientId),
                supabaseService.fetchClients(targetClientId),
              ]);
              if (!isMounted) return;
              const sanitized = projs.map((p) => ({
                ...p,
                milestones: ensure6PhaseMilestones(p),
              }));
              setProjects(sanitized);
              setActiveProjectId((prev) => {
                if (sanitized.length === 0) return "";
                if (!prev || !sanitized.some((p) => p.id === prev)) {
                  return sanitized[0].id;
                }
                return prev;
              });
              setClients(cls);
            } catch (err) {
              console.warn("[Realtime] Sync note:", err);
            } finally {
              isRefreshing = false;
            }
          }, 250);
        };

        const startRealtimeIfAuthenticated = async () => {
          const { data: { session } } = await client.auth.getSession();
          if (!isMounted || !session?.user || channel) return;

          channel = client
            .channel("realtime-portal-sync")
            .on("postgres_changes", { event: "*", schema: "public", table: "milestones" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "live_urls" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "ratings" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "referrals" }, handleRealtimeUpdate)
            .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, handleRealtimeUpdate)
            .subscribe((status) => {
              if (!isMounted) return;
              if (status === "SUBSCRIBED") {
                setSupabaseStatus("connected");
              } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
                setSupabaseStatus("error");
              }
            });
        };

        void startRealtimeIfAuthenticated();

        // Also start realtime when user signs in without a full page reload
        const { data: realtimeAuthWatcher } = client.auth.onAuthStateChange((event) => {
          if (event === "SIGNED_IN") {
            void startRealtimeIfAuthenticated();
          } else if (event === "SIGNED_OUT" && channel) {
            try {
              client.removeChannel(channel);
            } catch {
              // ignore
            }
            channel = null;
          }
        });

        return () => {
          isMounted = false;
          if (realtimeDebounceTimer) clearTimeout(realtimeDebounceTimer);
          if (channel) {
            try {
              client.removeChannel(channel);
            } catch {
              // ignore
            }
          }
          realtimeAuthWatcher?.subscription?.unsubscribe();
          authListener?.subscription?.unsubscribe();
        };
      }
    } else {
      setSupabaseStatus("unconfigured");
    }
  }, []);

  // Client-isolated projects: strictly return only the logged in client's own projects
  const userProjects = useMemo(() => {
    if (!clientUser) return [];
    if (clientUser.portalRole === "admin") return projects;
    return projects.filter((p) => p.clientId === clientUser.id);
  }, [projects, clientUser]);

  const rawActiveProject =
    projects.find(
      (p) =>
        p.id === activeProjectId &&
        (clientUser?.portalRole === "admin" || p.clientId === clientUser?.id)
    ) ||
    userProjects[0] ||
    (clientUser?.portalRole === "admin" ? projects[0] : null) ||
    EMPTY_PROJECT_PLACEHOLDER;

  const activeProject: ClientProject = useMemo(() => {
    const cleanMilestones = ensure6PhaseMilestones(rawActiveProject);
    const { overallProgress } = computeProjectProgress(cleanMilestones);
    return {
      ...rawActiveProject,
      overallProgress,
      milestones: cleanMilestones,
    };
  }, [rawActiveProject]);

  const resolveProjectClientEmail = (projectId: string): string | undefined => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return clientUser?.email;
    const owner = clients.find((c) => c.id === proj.clientId);
    return owner?.email || clientUser?.email;
  };

  const logoutClient = () => {
    setClientUser(null);
    Object.keys(localStorage)
      .filter((key) => key.startsWith("ooma_"))
      .forEach((key) => localStorage.removeItem(key));
    sessionStorage.clear();
    const client = getSupabaseClient();
    if (client) {
      client.auth.signOut().catch(console.error);
    }
  };

  const selectProject = (id: string) => {
    setActiveProjectId(id);
  };

  // ----------------------------------------------------
  // AUTHENTICATION & SESSION MANAGEMENT (P0-1, P0-2, P1-1)
  // ----------------------------------------------------

  // P0-1: Strictly enforce password verification without fallback to profiles
  const signInWithPassword = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const supabase = getSupabaseClient();

    if (!supabase) {
      return { success: false, error: "Authentication service unavailable. Verify Supabase environment configuration." };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: pass,
    });

    // P0-1: STRICT - RETURN FAILURE IMMEDIATELY ON ERROR! NO PROFILES FALLBACK!
    if (error || !data.user) {
      return {
        success: false,
        error: error?.message || "Invalid email or password. Please verify your credentials.",
      };
    }

    // Success! Load user profile strictly by user.id
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .maybeSingle();

    const client: ClientUser = profile ? {
      id: profile.id,
      name: profile.full_name || profile.name || data.user.user_metadata?.full_name || cleanEmail.split("@")[0],
      email: profile.email || cleanEmail,
      company: profile.company_name || profile.company || "",
      title: profile.title || "Project Director",
      avatar: sanitizeAvatarUrl(profile.avatar_url || profile.avatar),
      joinedDate: profile.created_at ? new Date(profile.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      portalRole: profile.role || "client",
      onboarded: Boolean(profile.onboarded),
    } : {
      id: data.user.id,
      name: data.user.user_metadata?.full_name || cleanEmail.split("@")[0],
      email: cleanEmail,
      company: data.user.user_metadata?.company || "",
      title: "Project Director",
      avatar: WHATSAPP_DEFAULT_AVATAR,
      joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      portalRole: "client",
      onboarded: false,
    };

    setClientUser(client);
    localStorage.setItem("ooma_client_user_inr", JSON.stringify(client));
    localStorage.setItem("ooma_real_client_user", JSON.stringify(client));

    try {
      const targetFilter = client.portalRole === "admin" ? undefined : data.user.id;
      const remoteProjects = await supabaseService.fetchProjects(targetFilter);
      if (remoteProjects.length > 0) {
        const sanitized = remoteProjects.map((p) => ({ ...p, milestones: ensure6PhaseMilestones(p) }));
        setProjects(sanitized);
        const userProj = sanitized.find((p) => p.clientId === client.id);
        if (userProj) {
          setActiveProjectId(userProj.id);
          localStorage.setItem("ooma_active_project_id_inr", userProj.id);
        }
      }
    } catch (e) {
      console.warn("Could not load user projects:", e);
    }

    return { success: true };
  };

  // P0-2: Strict sign-up with error propagation and 429 rate limit handling
  const signUpWithPassword = async (params: {
    name: string;
    company: string;
    email: string;
    phone?: string;
    password: string;
    referralCode?: string;
  }): Promise<{ success: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
    const cleanEmail = params.email.trim().toLowerCase();
    const supabase = getSupabaseClient();

    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: {
          full_name: params.name,
          company: params.company,
          phone: params.phone,
          referral_code: params.referralCode,
        },
      },
    });

    // P0-2: Surface errors without masking or creating mock IDs
    if (authError) {
      let msg = authError.message;
      if (authError.status === 429 || msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("too many")) {
        msg = "Too many sign-up requests. Please wait a minute before trying again.";
      }
      return { success: false, error: msg };
    }

    if (!authData?.user) {
      return { success: false, error: "Could not create client account." };
    }

    const userId = authData.user.id;
    const client: ClientUser = {
      id: userId,
      name: params.name,
      email: cleanEmail,
      company: params.company,
      title: "Project Director",
      avatar: WHATSAPP_DEFAULT_AVATAR,
      joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      portalRole: "client",
      onboarded: false,
    };

    try {
      await supabase.from("profiles").upsert(
        {
          id: userId,
          email: cleanEmail,
          name: params.name,
          company: params.company,
          phone: params.phone || null,
          role: "client",
          onboarded: false,
        },
        { onConflict: "id", ignoreDuplicates: true }
      );
    } catch (err) {
      console.warn("[SignUp] Profile upsert error:", err);
    }

    if (!authData.session) {
      // P0-4: Email confirmation required by Supabase Auth - do not auto-login or create orphan projects
      return {
        success: true,
        needsEmailConfirmation: true,
      };
    }

    setClients((prev) => [...prev.filter((c) => c.id !== userId), client]);
    setClientUser(client);
    localStorage.setItem("ooma_client_user_inr", JSON.stringify(client));
    localStorage.setItem("ooma_real_client_user", JSON.stringify(client));

    return {
      success: true,
      needsEmailConfirmation: false,
    };
  };

  const resendVerificationEmail = async (email: string, referralCode?: string): Promise<{ success: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: "Database connection unavailable." };
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (e: unknown) {
      const err = e as Error;
      return { success: false, error: err.message };
    }
  };

  const signInWithOtp = async (email: string): Promise<{ success: boolean; error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: "Database connection unavailable." };
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/portal`,
        },
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (e: unknown) {
      const err = e as Error;
      return { success: false, error: err.message };
    }
  };

  const signInWithOAuth = async (provider: "google" | "facebook", nextPath?: string): Promise<{ success: boolean; error?: string; isProviderDisabled?: boolean }> => {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, error: "Database connection unavailable." };
    const safeNext = nextPath && /^\/[^/]/.test(nextPath) ? nextPath : "/portal";
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}${safeNext}`,
        },
      });
      if (error) {
        const isProviderDisabled = error.message.toLowerCase().includes("provider is not enabled") || error.message.toLowerCase().includes("unsupported");
        return { success: false, error: error.message, isProviderDisabled };
      }
      return { success: true };
    } catch (e: unknown) {
      const err = e as Error;
      return { success: false, error: err.message };
    }
  };

  const completeOnboarding = async (data: {
    name: string;
    company: string;
    title: string;
    phone: string;
    projectTitle: string;
    projectCategory: string;
    requirementScope: string;
    timeline: string;
    budgetRange: string;
    referralCode?: string;
  }): Promise<void> => {
    if (!clientUser?.id) {
      throw new Error("Authenticated client session is required to complete onboarding.");
    }
    const client = clientUser;

    const newProjectId = `proj-${Date.now()}`;
    const newMilestones = ensure6PhaseMilestones({
      id: newProjectId,
      overallProgress: 10,
    });

    const newProject: ClientProject = {
      ...EMPTY_PROJECT_PLACEHOLDER,
      id: newProjectId,
      clientId: client.id,
      company: data.company,
      title: data.projectTitle,
      summary: data.requirementScope || "Production engineering implementation roadmap.",
      tier: "Enterprise AI Suite",
      targetLaunchDate: data.timeline || "Within 60 Days",
      overallProgress: 10,
      techStack: ["React 19", "TypeScript", "Node.js", "PostgreSQL", "TailwindCSS", "AWS Cloud"],
      milestones: newMilestones,
      liveUrls: [
        {
          id: `url-s-${Date.now()}`,
          label: "Development Staging",
          url: "https://staging.oomalabs.com",
          type: "staging",
          status: "live",
          uptime: "99.9%",
          lastDeployed: "Just now",
        },
      ],
      payments: [
        {
          id: `inv-${Date.now()}`,
          invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          milestoneTitle: "Discovery & Objective Scope Formalization",
          amount: 150000,
          currency: "INR",
          issueDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
          dueDate: new Date(Date.now() + 7 * 86400000).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
          status: "pending",
          gstSacCode: "SAC-998314",
        },
      ],
      comments: [
        {
          id: `c-init-${Date.now()}`,
          authorName: "OOMA Labs Team",
          authorRole: "lead_architect",
          authorAvatar: WHATSAPP_DEFAULT_AVATAR,
          message: `Welcome ${data.name}! We have provisioned your architecture dashboard for ${data.projectTitle}. Feel free to drop comments or questions here directly.`,
          timestamp: "Just now",
          isPinned: true,
        },
      ],
      ratings: [],
      supportTickets: [],
      referrals: {
        referralCode: `OOMA-${data.company.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "REWARD"}-${Math.floor(1000 + Math.random() * 9000)}`,
        shareableUrl: "https://oomalabs.com/portal/login?mode=signup&ref=OOMA-REWARD",
        totalReferrals: 0,
        totalEarnings: 0,
        pendingPayout: 0,
        requiredForUnlock: 5,
        verifiedClientsCount: 0,
        isCouponUnlocked: false,
        isCardUnlocked: false,
        creditCardAmountINR: 5000,
        cardholderName: data.name,
        unlockedCouponCode: "",
        discountPercentage: 20,
        history: [],
      },
    };

    const updatedClient: ClientUser = {
      ...client,
      name: data.name,
      company: data.company,
      title: data.title,
      phone: data.phone,
      onboarded: true,
    };

    setClients((prev) => [...prev.filter((c) => c.id !== client.id), updatedClient]);
    setClientUser(updatedClient);
    localStorage.setItem("ooma_client_user_inr", JSON.stringify(updatedClient));
    localStorage.setItem("ooma_real_client_user", JSON.stringify(updatedClient));
    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newProjectId);

    void sendTransactionalEmail("onboarding_welcome", {
      email: client.email,
      name: data.name,
      company: data.company,
      projectTitle: data.projectTitle,
      projectCategory: data.projectCategory,
      timeline: data.timeline,
      referralCode: newProject.referrals.referralCode,
    });

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        supabase
          .from("profiles")
          .update({
            name: data.name,
            company: data.company,
            title: data.title,
            phone: data.phone,
            onboarded: true,
          })
          .eq("id", client.id)
          .then(
            ({ error }) => {
              if (error) console.error("[Onboarding] profiles update failed:", error.message);
            },
            (err) => console.error(err)
          );
      }
      supabaseService.createClientAndProject(updatedClient, newProject).catch(console.error);
    }
  };

  const purgeAllDemoData = async (): Promise<{ success: boolean; count: number }> => {
    const demoProjectIds = ["proj-bharatlogistics-01", "proj-swasthyacare-01", "proj-swasthyacare-02"];
    const demoClientIds = ["client-bharatlogistics", "client-swasthyacare"];
    const demoIds = [...demoClientIds, ...demoProjectIds];
    let count = 0;

    setProjects((prev) => {
      const filtered = prev.filter((p) => {
        const isDemo = demoIds.includes(p.id) || demoIds.includes(p.clientId) || p.company.includes("BharatLogistics") || p.company.includes("SwasthyaCare");
        if (isDemo) count++;
        return !isDemo;
      });
      localStorage.setItem("ooma_client_projects_inr", JSON.stringify(filtered));
      return filtered;
    });

    setClients((prev) => {
      const filtered = prev.filter((c) => {
        const isDemo = demoIds.includes(c.id) || c.company.includes("BharatLogistics") || c.company.includes("SwasthyaCare");
        return !isDemo;
      });
      localStorage.setItem("ooma_all_clients_inr", JSON.stringify(filtered));
      return filtered;
    });

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: rpcIsAdmin, error: rpcError } = await supabase.rpc("is_admin");
        if (!rpcError && rpcIsAdmin === true) {
          await supabase.from("projects").delete().in("id", demoProjectIds);
          await supabase.from("profiles").delete().in("id", demoClientIds);
        }
      }
    }

    return { success: true, count };
  };

  // P1-6: Dedicated Project Comment Thread
  const addProjectComment = (projectId: string, message: string) => {
    if (!message.trim()) return;
    if (!allowClientAction(`comment:${projectId}`, 2000)) return;
    const newComment: ProjectComment = {
      id: `c-${Date.now()}`,
      authorName: clientUser?.name || "Client",
      authorRole: "client",
      authorAvatar: sanitizeAvatarUrl(clientUser?.avatar),
      message: message.trim(),
      timestamp: "Just now",
      isPinned: false,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            comments: [...(proj.comments || []), newComment],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createComment(projectId, newComment).catch(console.error);
    }
  };

  const addComment = (message: string, attachments?: { name: string; url: string; size: string }[]) => {
    if (!clientUser) return;
    const newComment: ProjectComment = {
      id: `c-${Date.now()}`,
      authorName: clientUser.name,
      authorRole: "client",
      authorAvatar: clientUser.avatar,
      message,
      timestamp: "Just now",
      attachments,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          return {
            ...proj,
            comments: [...proj.comments, newComment],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createComment(activeProject.id, newComment).catch(console.error);
    }
  };

  const submitRating = (data: {
    overallScore: number;
    categories: { engineeringQuality: number; communication: number; velocity: number; uiUxDesign: number };
    feedbackText: string;
    clientRecommendation: boolean;
  }) => {
    if (!clientUser) return;
    const newRating: ClientRating = {
      id: `rat-${Date.now()}`,
      overallScore: data.overallScore,
      categories: data.categories,
      feedbackText: data.feedbackText,
      authorName: clientUser.name,
      submittedAt: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
      clientRecommendation: data.clientRecommendation,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          return {
            ...proj,
            ratings: [newRating, ...proj.ratings],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createRating(activeProject.id, newRating).catch(console.error);
    }

    void sendTransactionalEmail("rating_submitted", {
      clientName: clientUser.name,
      company: activeProject.company,
      overallScore: data.overallScore,
      feedbackText: data.feedbackText,
      clientRecommendation: data.clientRecommendation,
    });
  };

  const payInvoice = (invoiceId: string, appliedCouponCode?: string, discountAmountINR?: number) => {
    // UI-only simulation: clients must never mutate public.invoices or trigger payment receipts directly.
    // Verified settlement happens exclusively via server-side payment webhook (service_role) or admin console.
    const now = new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          return {
            ...proj,
            payments: proj.payments.map((p) =>
              p.id === invoiceId
                ? {
                    ...p,
                    status: "paid",
                    paidDate: now,
                    appliedCouponCode: appliedCouponCode || undefined,
                    appliedDiscountINR: discountAmountINR || 0,
                    netPayableINR: Math.max(0, p.amount - (discountAmountINR || 0)),
                  }
                : p
            ),
          };
        }
        return proj;
      })
    );
  };

  const submitReferral = (data: {
    contactName: string;
    companyName: string;
    email: string;
    phone?: string;
    requirementBrief?: string;
  }) => {
    if (!allowClientAction("submitReferral", 3000)) return;
    const newLead = {
      id: `ref-${Date.now()}`,
      contactName: data.contactName,
      companyName: data.companyName,
      email: data.email,
      phone: data.phone || "",
      requirementBrief: data.requirementBrief || "Custom software engineering requirement",
      status: "under_vetting" as const,
      advancePaidINR: 0,
      rewardAmount: 50000,
      date: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          const currentRef = proj.referrals;
          return {
            ...proj,
            referrals: {
              ...currentRef,
              totalReferrals: (currentRef.totalReferrals || 0) + 1,
              history: [newLead, ...currentRef.history],
            },
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured() && activeProject?.id) {
      void supabaseService.createReferralLead(activeProject.id, {
        referrerName: clientUser?.name || "Client",
        referrerEmail: clientUser?.email || "",
        refereeName: data.contactName,
        refereeEmail: data.email,
        refereeCompany: data.companyName,
        refereePhone: data.phone || "",
      }).catch(console.error);
    }

    void sendTransactionalEmail("referral_submitted", {
      referrerName: clientUser?.name || "Client",
      referrerEmail: clientUser?.email || "",
      refereeName: data.contactName,
      refereeEmail: data.email,
      refereeCompany: data.companyName,
      refereePhone: data.phone || "",
      requirementBrief: data.requirementBrief || "",
    });
  };

  const verifyReferralRequirement = (projectId: string, referralId: string) => {
    const targetProj = projects.find((p) => p.id === projectId);
    const targetLead = targetProj?.referrals.history.find((item) => item.id === referralId);
    const referrerEmail = resolveProjectClientEmail(projectId);

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const currentRef = proj.referrals;
          return {
            ...proj,
            referrals: {
              ...currentRef,
              history: currentRef.history.map((item) =>
                item.id === referralId
                  ? { ...item, status: "requirement_verified" as const }
                  : item
              ),
            },
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      void supabaseService.updateReferralStatus(referralId, "requirement_verified").catch(console.error);
    }

    if (referrerEmail && targetLead) {
      void sendTransactionalEmail("referral_verified", {
        email: referrerEmail,
        refereeName: targetLead.contactName,
        refereeCompany: targetLead.companyName,
      });
    }
  };

  const confirmReferralAdvancePaid = (projectId: string, referralId: string, advancePaidINR: number) => {
    const targetProj = projects.find((p) => p.id === projectId);
    const targetLead = targetProj?.referrals.history.find((item) => item.id === referralId);
    const referrerEmail = resolveProjectClientEmail(projectId);
    const prevCount = targetProj?.referrals.verifiedClientsCount || 0;
    const alreadyVerified = targetLead?.status === "verified_client" || targetLead?.status === "advance_paid";
    const computedVerifiedCount = alreadyVerified ? prevCount : prevCount + 1;
    const unlockedVip = !alreadyVerified && computedVerifiedCount >= (targetProj?.referrals.requiredForUnlock || 5) && prevCount < (targetProj?.referrals.requiredForUnlock || 5);

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const currentRef = proj.referrals;
          let wasAlreadyVerified = false;

          const updatedHistory = currentRef.history.map((item) => {
            if (item.id === referralId) {
              if (item.status === "verified_client" || item.status === "advance_paid") {
                wasAlreadyVerified = true;
              }
              return {
                ...item,
                status: "verified_client" as const,
                advancePaidINR: advancePaidINR || 100000,
              };
            }
            return item;
          });

          const currentCount = currentRef.verifiedClientsCount || 0;
          const newVerifiedCount = wasAlreadyVerified ? currentCount : currentCount + 1;
          const isNowUnlocked = newVerifiedCount >= (currentRef.requiredForUnlock || 5);

          return {
            ...proj,
            referrals: {
              ...currentRef,
              verifiedClientsCount: newVerifiedCount,
              isCouponUnlocked: isNowUnlocked,
              isCardUnlocked: isNowUnlocked,
              creditCardAmountINR: currentRef.creditCardAmountINR || 5000,
              cardholderName: currentRef.cardholderName || clientUser?.name || "Reward Partner",
              unlockedCouponCode: isNowUnlocked
                ? (currentRef.unlockedCouponCode || `OOMA-REWARD-${proj.id.slice(-6).toUpperCase()}`)
                : "",
              totalEarnings: (currentRef.totalEarnings || 0) + 50000,
              history: updatedHistory,
            },
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      void supabaseService.updateReferralStatus(referralId, "verified_client", advancePaidINR || 100000).catch(console.error);
    }

    if (referrerEmail && targetLead) {
      void sendTransactionalEmail("referral_advance_paid", {
        email: referrerEmail,
        refereeName: targetLead.contactName,
        refereeCompany: targetLead.companyName,
        verifiedCount: computedVerifiedCount,
        advancePaidINR: advancePaidINR || 100000,
      });
      if (unlockedVip) {
        void sendTransactionalEmail("vip_card_unlocked", {
          email: referrerEmail,
          couponCode: `OOMA-REWARD-${activeProject.id.slice(-6).toUpperCase()}`,
        });
      }
    }
  };

  const submitQuotationRequest = (data: {
    referralCode?: string;
    contactName: string;
    companyName: string;
    email: string;
    phone: string;
    projectCategory: string;
    requirementScope: string;
    budgetRange: string;
    timeline: string;
  }) => {
    const leadId = `ref-quo-${Date.now()}`;
    const newLead = {
      id: leadId,
      contactName: data.contactName,
      companyName: data.companyName,
      email: data.email,
      phone: data.phone,
      requirementBrief: `[${data.projectCategory}] ${data.requirementScope} (Timeline: ${data.timeline}, Budget: ${data.budgetRange})`,
      status: "under_vetting" as const,
      advancePaidINR: 0,
      rewardAmount: 50000,
      date: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
    };

    void sendTransactionalEmail("quotation_request", {
      contactName: data.contactName,
      companyName: data.companyName,
      email: data.email,
      phone: data.phone,
      projectCategory: data.projectCategory,
      requirementScope: data.requirementScope,
      budgetRange: data.budgetRange,
      timeline: data.timeline,
    });

    setProjects((prev) =>
      prev.map((proj) => {
        const matchesRef =
          data.referralCode &&
          (proj.referrals.referralCode?.toLowerCase() === data.referralCode.toLowerCase() ||
            proj.id.toLowerCase() === data.referralCode.toLowerCase());

        if (matchesRef || (!data.referralCode && proj.id === activeProject.id)) {
          const currentRef = proj.referrals;
          return {
            ...proj,
            referrals: {
              ...currentRef,
              totalReferrals: (currentRef.totalReferrals || 0) + 1,
              history: [newLead, ...currentRef.history],
            },
          };
        }
        return proj;
      })
    );

    try {
      const existing = JSON.parse(localStorage.getItem("ooma_quotations_list") || "[]");
      existing.unshift({
        ...data,
        id: leadId,
        submittedAt: new Date().toISOString(),
        status: "pending_review",
      });
      localStorage.setItem("ooma_quotations_list", JSON.stringify(existing));
    } catch (e) {
      console.error(e);
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        void supabase.from("quotations").insert({
          id: leadId,
          contact_name: data.contactName,
          company_name: data.companyName,
          email: data.email,
          phone: data.phone,
          project_category: data.projectCategory,
          requirement_scope: data.requirementScope,
          budget_range: data.budgetRange,
          timeline: data.timeline,
          referral_code: data.referralCode || "",
          status: "pending_review",
        });
      }
    }

    return { success: true, leadId };
  };

  const createSupportTicket = (data: {
    title: string;
    description: string;
    category: SupportTicket["category"];
    priority: SupportTicket["priority"];
    attachments?: TicketAttachment[];
    deviceInfo?: SupportTicket["deviceInfo"];
  }) => {
    if (!clientUser) return;
    if (!allowClientAction("createSupportTicket", 3000)) return;
    const initialUpdate: SupportTicketUpdate = {
      id: `up-${Date.now()}`,
      sender: clientUser.name,
      senderRole: "client",
      message: data.description,
      time: "Just now",
      attachments: data.attachments || [],
    };

    const newTicket: SupportTicket = {
      id: `tick-${Date.now()}`,
      ticketNumber: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: "open",
      createdAt: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
      updatedAt: "Just now",
      assignedEngineer: "OOMA Labs Team (Lead Systems Architect)",
      attachments: data.attachments || [],
      deviceInfo: data.deviceInfo,
      updates: [initialUpdate],
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          return {
            ...proj,
            supportTickets: [newTicket, ...(proj.supportTickets || [])],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createSupportTicket(activeProject.id, newTicket).catch(console.error);
    }

    if (clientUser?.email) {
      void sendTransactionalEmail("ticket_created", {
        email: clientUser.email,
        clientName: clientUser.name,
        company: activeProject.company,
        ticketNumber: newTicket.ticketNumber,
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
      });
    }
  };

  const addTicketReply = (ticketId: string, message: string, attachments?: TicketAttachment[]) => {
    if (!clientUser) return;
    const newUpdate: SupportTicketUpdate = {
      id: `up-${Date.now()}`,
      sender: clientUser.name,
      senderRole: "client",
      message,
      time: "Just now",
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === activeProject.id) {
          return {
            ...proj,
            supportTickets: proj.supportTickets.map((t) => {
              if (t.id === ticketId) {
                const updatedUpdates = [...t.updates, newUpdate];
                if (isSupabaseConfigured()) {
                  supabaseService.updateSupportTicket(ticketId, { updates: updatedUpdates }).catch(console.error);
                }
                return {
                  ...t,
                  updatedAt: "Just now",
                  updates: updatedUpdates,
                };
              }
              return t;
            }),
          };
        }
        return proj;
      })
    );
    if (clientUser.email) {
      const ticketMeta = activeProject.supportTickets.find((t) => t.id === ticketId);
      if (ticketMeta) {
        void sendTransactionalEmail("ticket_client_reply", {
          email: clientUser.email,
          clientName: clientUser.name,
          company: activeProject.company,
          ticketNumber: ticketMeta.ticketNumber,
          title: ticketMeta.title,
          message,
        });
      }
    }
  };

  // ----------------------------------------------------
  // ADMIN ACTIONS: SUPPORT TICKETS, DISCUSSIONS & SETTINGS
  // ----------------------------------------------------

  const updateTicketStatus = (projectId: string, ticketId: string, status: SupportTicket["status"], assignedEngineer?: string) => {
    let targetTicket: SupportTicket | undefined;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            supportTickets: proj.supportTickets.map((t) => {
              if (t.id === ticketId) {
                const sysUpdate = {
                  id: `up-${Date.now()}`,
                  sender: "OOMA Admin Operations",
                  message: `Ticket marked as ${status.toUpperCase().replace(/_/g, ' ')}${assignedEngineer ? ` (Assigned: ${assignedEngineer})` : ""}`,
                  time: "Just now",
                };
                const updatedTicket: SupportTicket = {
                  ...t,
                  status,
                  assignedEngineer: assignedEngineer || t.assignedEngineer,
                  updatedAt: "Just now",
                  updates: [...t.updates, sysUpdate],
                };
                targetTicket = updatedTicket;
                return updatedTicket;
              }
              return t;
            }),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured() && targetTicket) {
      supabaseService.updateSupportTicket(ticketId, {
        status,
        assignedEngineer: assignedEngineer || targetTicket.assignedEngineer,
        updates: targetTicket.updates,
      }).catch(console.error);
    }

    const clientEmail = resolveProjectClientEmail(projectId);
    const ticketMeta = projects.find((p) => p.id === projectId)?.supportTickets.find((t) => t.id === ticketId);
    if (clientEmail && ticketMeta) {
      void sendTransactionalEmail("ticket_updated", {
        email: clientEmail,
        ticketNumber: ticketMeta.ticketNumber,
        title: ticketMeta.title,
        status,
      });
    }
  };

  const adminReplyToTicket = (projectId: string, ticketId: string, message: string) => {
    let targetTicketUpdates: SupportTicket["updates"] | undefined;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            supportTickets: proj.supportTickets.map((t) => {
              if (t.id === ticketId) {
                const newReply = {
                  id: `up-${Date.now()}`,
                  sender: "OOMA Labs Team (Lead Systems Architect)",
                  message,
                  time: "Just now",
                };
                targetTicketUpdates = [...t.updates, newReply];
                return {
                  ...t,
                  updatedAt: "Just now",
                  updates: targetTicketUpdates,
                };
              }
              return t;
            }),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured() && targetTicketUpdates) {
      supabaseService.updateSupportTicket(ticketId, {
        updates: targetTicketUpdates,
      }).catch(console.error);
    }

    const clientEmail = resolveProjectClientEmail(projectId);
    const ticketMeta = projects.find((p) => p.id === projectId)?.supportTickets.find((t) => t.id === ticketId);
    if (clientEmail && ticketMeta) {
      void sendTransactionalEmail("ticket_updated", {
        email: clientEmail,
        ticketNumber: ticketMeta.ticketNumber,
        title: ticketMeta.title,
        status: ticketMeta.status,
        replyMessage: message,
      });
    }
  };

  const adminPostComment = (projectId: string, message: string, isPinned = false) => {
    const newComment: ProjectComment = {
      id: `c-${Date.now()}`,
      authorName: "OOMA Labs Team",
      authorRole: "lead_architect",
      authorAvatar: WHATSAPP_DEFAULT_AVATAR,
      message,
      timestamp: "Just now",
      isPinned: Boolean(isPinned),
    };

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            comments: [...proj.comments, newComment],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createComment(projectId, newComment).catch(console.error);
    }
  };

  const togglePinComment = (projectId: string, commentId: string) => {
    let newPinned = false;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            comments: proj.comments.map((c) => {
              if (c.id === commentId) {
                newPinned = !c.isPinned;
                return { ...c, isPinned: newPinned };
              }
              return c;
            }),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.updateComment(commentId, { isPinned: newPinned }).catch(console.error);
    }
  };

  const deleteComment = (projectId: string, commentId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            comments: proj.comments.filter((c) => c.id !== commentId),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.deleteComment(commentId).catch(console.error);
    }
  };

  const updateProjectDetails = (projectId: string, updates: Partial<ClientProject>) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            ...updates,
            dedicatedLead: updates.dedicatedLead
              ? { ...proj.dedicatedLead, ...updates.dedicatedLead }
              : proj.dedicatedLead,
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.updateProject(projectId, updates).catch(console.error);
    }
  };

  // ----------------------------------------------------
  // ADMIN ACTIONS: MILESTONES & STAGES MANAGEMENT
  // ----------------------------------------------------

  const updateMilestone = (projectId: string, milestoneId: string, updates: Partial<ProjectMilestone>) => {
    let newOverallProgress = 0;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const updatedMilestones = proj.milestones.map((m) =>
            m.id === milestoneId ? { ...m, ...updates } : m
          );

          // Auto-recalculate project overall progress
          const totalProgress = updatedMilestones.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = updatedMilestones.length > 0 ? Math.round(totalProgress / updatedMilestones.length) : 0;
          newOverallProgress = newOverall;

          return {
            ...proj,
            milestones: updatedMilestones,
            overallProgress: newOverall,
            status: newOverall === 100 ? "live_deployed" : "in_development",
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.updateMilestone(milestoneId, updates).catch(console.error);
      supabaseService.updateProject(projectId, {
        overallProgress: newOverallProgress,
        status: newOverallProgress === 100 ? "live_deployed" : "in_development",
      }).catch(console.error);
    }
  };

  const advanceProjectStage = (projectId: string) => {
    const targetProj = projects.find((p) => p.id === projectId);
    const targetMilestones = targetProj?.milestones || [];
    let activeIdx = targetMilestones.findIndex((m) => m.status === "in_progress");
    if (activeIdx === -1) {
      activeIdx = targetMilestones.map((m) => m.status).lastIndexOf("completed");
    }
    const completedStage = targetMilestones[activeIdx >= 0 ? activeIdx : 0];
    const clientEmail = resolveProjectClientEmail(projectId);

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const milestones = proj.milestones || [];
          let currentActiveIdx = milestones.findIndex((m) => m.status === "in_progress");
          if (currentActiveIdx === -1) {
            const lastCompleted = milestones.map((m) => m.status).lastIndexOf("completed");
            currentActiveIdx = lastCompleted !== -1 ? lastCompleted : -1;
          }
          const nextIdx = currentActiveIdx + 1;
          if (nextIdx >= milestones.length) {
            const allDone = milestones.map((m) => ({
              ...m,
              status: "completed" as const,
              progress: 100,
              completedDate: m.completedDate || "Completed",
            }));

            if (isSupabaseConfigured()) {
              allDone.forEach((m) => {
                supabaseService.updateMilestone(m.id, {
                  status: m.status,
                  progress: m.progress,
                  completedDate: m.completedDate,
                }).catch(console.error);
              });
              supabaseService.updateProject(projectId, {
                overallProgress: 100,
                status: "live_deployed",
              }).catch(console.error);
            }

            return {
              ...proj,
              milestones: allDone,
              overallProgress: 100,
              status: "live_deployed",
            };
          }

          const updatedMilestones = milestones.map((m, idx) => {
            if (idx < nextIdx) {
              return {
                ...m,
                status: "completed" as const,
                progress: 100,
                completedDate: m.completedDate || "Completed",
              };
            } else if (idx === nextIdx) {
              return {
                ...m,
                status: "in_progress" as const,
                progress: 50,
              };
            } else {
              return {
                ...m,
                status: "pending" as const,
                progress: 0,
              };
            }
          });

          const totalProgress = updatedMilestones.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = Math.round(totalProgress / updatedMilestones.length);

          if (isSupabaseConfigured()) {
            updatedMilestones.forEach((m) => {
              supabaseService.updateMilestone(m.id, {
                status: m.status,
                progress: m.progress,
                completedDate: m.completedDate,
              }).catch(console.error);
            });
            supabaseService.updateProject(projectId, {
              overallProgress: newOverall,
              status: newOverall === 100 ? "live_deployed" : "in_development",
            }).catch(console.error);
          }

          return {
            ...proj,
            milestones: updatedMilestones,
            overallProgress: newOverall,
            status: newOverall === 100 ? "live_deployed" : "in_development",
          };
        }
        return proj;
      })
    );

    if (clientEmail && completedStage && targetProj) {
      const nextProgress = Math.min(100, Math.round(((Math.max(0, activeIdx) + 1) / Math.max(1, targetMilestones.length)) * 100));
      void sendTransactionalEmail("stage_completed", {
        email: clientEmail,
        projectTitle: targetProj.title,
        stageTitle: completedStage.title,
        overallProgress: nextProgress,
      });
    }
  };

  const setProjectStageIndex = (projectId: string, stageIndex: number) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const milestones = proj.milestones || [];
          if (stageIndex < 0 || stageIndex >= milestones.length) return proj;

          const updatedMilestones = milestones.map((m, idx) => {
            if (idx < stageIndex) {
              return {
                ...m,
                status: "completed" as const,
                progress: 100,
                completedDate: m.completedDate || "Completed",
              };
            } else if (idx === stageIndex) {
              return {
                ...m,
                status: "in_progress" as const,
                progress: 50,
              };
            } else {
              return {
                ...m,
                status: "pending" as const,
                progress: 0,
              };
            }
          });

          const totalProgress = updatedMilestones.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = Math.round(totalProgress / updatedMilestones.length);

          if (isSupabaseConfigured()) {
            updatedMilestones.forEach((m) => {
              supabaseService.updateMilestone(m.id, {
                status: m.status,
                progress: m.progress,
                completedDate: m.completedDate,
              }).catch(console.error);
            });
            supabaseService.updateProject(projectId, {
              overallProgress: newOverall,
              status: newOverall === 100 ? "live_deployed" : "in_development",
            }).catch(console.error);
          }

          return {
            ...proj,
            milestones: updatedMilestones,
            overallProgress: newOverall,
            status: newOverall === 100 ? "live_deployed" : "in_development",
          };
        }
        return proj;
      })
    );
  };

  const addMilestone = (projectId: string, milestone: Omit<ProjectMilestone, "id">) => {
    const newId = `m-${Date.now()}`;
    const fullMilestone: ProjectMilestone = { ...milestone, id: newId };
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const updated = [...proj.milestones, fullMilestone];
          const totalProgress = updated.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = Math.round(totalProgress / updated.length);

          if (isSupabaseConfigured()) {
            supabaseService.createMilestone(projectId, fullMilestone).catch(console.error);
            supabaseService.updateProject(projectId, { overallProgress: newOverall }).catch(console.error);
          }

          return {
            ...proj,
            milestones: updated,
            overallProgress: newOverall,
          };
        }
        return proj;
      })
    );
  };

  const deleteMilestone = (projectId: string, milestoneId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const updated = proj.milestones.filter((m) => m.id !== milestoneId);
          const totalProgress = updated.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = updated.length > 0 ? Math.round(totalProgress / updated.length) : 0;

          if (isSupabaseConfigured()) {
            supabaseService.deleteMilestone(milestoneId).catch(console.error);
            supabaseService.updateProject(projectId, { overallProgress: newOverall }).catch(console.error);
          }

          return {
            ...proj,
            milestones: updated,
            overallProgress: newOverall,
          };
        }
        return proj;
      })
    );
  };

  // ----------------------------------------------------
  // ADMIN ACTIONS: LIVE URLS MANAGEMENT
  // ----------------------------------------------------

  const updateLiveUrl = (projectId: string, urlId: string, updates: Partial<ProjectLiveUrl>) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            liveUrls: proj.liveUrls.map((u) => (u.id === urlId ? { ...u, ...updates } : u)),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.updateLiveUrl(urlId, updates).catch(console.error);
    }
  };

  const addLiveUrl = (projectId: string, url: Omit<ProjectLiveUrl, "id">) => {
    const newId = `url-${Date.now()}`;
    const fullUrl: ProjectLiveUrl = { ...url, id: newId };
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            liveUrls: [...proj.liveUrls, fullUrl],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createLiveUrl(projectId, fullUrl).catch(console.error);
    }

    const clientEmail = resolveProjectClientEmail(projectId);
    const projTitle = projects.find((p) => p.id === projectId)?.title || "Your Project";
    if (clientEmail) {
      void sendTransactionalEmail("live_url_published", {
        email: clientEmail,
        projectTitle: projTitle,
        label: fullUrl.label,
        url: fullUrl.url,
        envType: fullUrl.type,
      });
    }
  };

  const deleteLiveUrl = (projectId: string, urlId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            liveUrls: proj.liveUrls.filter((u) => u.id !== urlId),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.deleteLiveUrl(urlId).catch(console.error);
    }
  };

  // ----------------------------------------------------
  // ADMIN ACTIONS: INVOICES & BILLING MANAGEMENT
  // ----------------------------------------------------

  const addInvoice = (projectId: string, invoice: Omit<ClientPayment, "id">) => {
    const newId = `inv-${Date.now()}`;
    const fullInvoice: ClientPayment = { ...invoice, id: newId };
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            payments: [...proj.payments, fullInvoice],
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.createInvoice(projectId, fullInvoice).catch(console.error);
    }

    const clientEmail = resolveProjectClientEmail(projectId);
    const projTitle = projects.find((p) => p.id === projectId)?.title || "Your Project";
    if (clientEmail) {
      void sendTransactionalEmail("invoice_issued", {
        email: clientEmail,
        projectTitle: projTitle,
        invoiceNumber: fullInvoice.invoiceNumber,
        milestoneTitle: fullInvoice.milestoneTitle,
        amount: fullInvoice.amount,
        dueDate: fullInvoice.dueDate,
        gstSacCode: fullInvoice.gstSacCode || "SAC-998314",
      });
    }
  };

  const updateInvoice = (projectId: string, invoiceId: string, updates: Partial<ClientPayment>) => {
    const targetProject = projects.find((p) => p.id === projectId);
    const targetInvoice = targetProject?.payments.find((p) => p.id === invoiceId);
    const wasAlreadyPaid = targetInvoice?.status === "paid";

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            payments: proj.payments.map((p) => (p.id === invoiceId ? { ...p, ...updates } : p)),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.updateInvoice(invoiceId, updates).catch(console.error);
    }

    // Verified billing loop: send receipt email ONLY when admin transitions an invoice to paid
    if (!wasAlreadyPaid && updates.status === "paid" && targetProject && targetInvoice) {
      const clientEmail = clients.find((c) => c.id === targetProject.clientId)?.email;
      if (clientEmail) {
        void sendTransactionalEmail("payment_receipt", {
          email: clientEmail,
          company: targetProject.company,
          invoiceNumber: targetInvoice.invoiceNumber,
          milestoneTitle: targetInvoice.milestoneTitle,
          amountPaid: updates.netPayableINR ?? targetInvoice.netPayableINR ?? targetInvoice.amount,
          couponCode: updates.appliedCouponCode || targetInvoice.appliedCouponCode || undefined,
        });
      }
    }
  };

  const deleteInvoice = (projectId: string, invoiceId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            payments: proj.payments.filter((p) => p.id !== invoiceId),
          };
        }
        return proj;
      })
    );

    if (isSupabaseConfigured()) {
      supabaseService.deleteInvoice(invoiceId).catch(console.error);
    }
  };

  // ----------------------------------------------------
  // ADMIN ACTIONS: NEW CLIENT & PROJECT CREATION
  // ----------------------------------------------------

  const createClientAndProject = (
    clientData: { name: string; email: string; company: string; phone?: string; title?: string },
    projectData: {
      title: string;
      summary: string;
      targetLaunchDate: string;
      techStack: string[];
      milestones: { title: string; description: string; dueDate: string }[];
      invoices: { milestoneTitle: string; amount: number; dueDate: string }[];
      liveUrls: { label: string; url: string; type: ProjectLiveUrl["type"] }[];
    }
  ): string => {
    const newClientId = `client-${Date.now()}`;
    const newProjectId = `proj-${Date.now()}`;

    const newClient: ClientUser = {
      id: newClientId,
      name: clientData.name,
      email: clientData.email,
      company: clientData.company,
      title: clientData.title || "Project Director",
      phone: clientData.phone || "+91 98000 00000",
      joinedDate: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      portalRole: "client_admin",
      avatar: WHATSAPP_DEFAULT_AVATAR,
    };

    const newMilestones: ProjectMilestone[] = CANONICAL_6_PHASES.map((phase, idx) => {
      const custom = projectData.milestones?.[idx];
      return {
        id: `m-${newProjectId}-${idx + 1}`,
        title: phase.title,
        description: custom?.description || phase.description,
        status: idx === 0 ? "in_progress" : "pending",
        progress: idx === 0 ? 30 : 0,
        dueDate: custom?.dueDate || (idx === 5 ? projectData.targetLaunchDate : `Within ${(idx + 1) * 2} Weeks`),
        deliverables: phase.deliverables,
      };
    });

    const newInvoices: ClientPayment[] = projectData.invoices.map((inv, idx) => ({
      id: `inv-${Date.now()}-${idx}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      milestoneTitle: inv.milestoneTitle,
      amount: inv.amount,
      currency: "INR",
      issueDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
      dueDate: inv.dueDate,
      status: "pending",
    }));

    const newUrls: ProjectLiveUrl[] = projectData.liveUrls.map((u, idx) => ({
      id: `url-${Date.now()}-${idx}`,
      label: u.label,
      url: u.url,
      type: u.type,
      status: "live",
      uptime: "99.98%",
      lastDeployed: "Initial setup",
    }));

    const initialOverall = newMilestones.length > 0 ? Math.round(newMilestones[0].progress / newMilestones.length) : 0;

    const newProject: ClientProject = {
      id: newProjectId,
      clientId: newClientId,
      company: clientData.company,
      title: projectData.title,
      summary: projectData.summary,
      tier: "Strategic Engineering",
      overallProgress: initialOverall,
      status: "in_development",
      startDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
      targetLaunchDate: projectData.targetLaunchDate,
      techStack: projectData.techStack.length > 0 ? projectData.techStack : ["React", "Node.js", "PostgreSQL"],
      dedicatedLead: {
        name: "OOMA Labs Team",
        role: "Lead Systems Architect (OOMA Labs Hyderabad)",
        avatar: WHATSAPP_DEFAULT_AVATAR,
        email: "hello@oomalabs.com",
        status: "Assigned Lead",
      },
      milestones: newMilestones,
      liveUrls: newUrls,
      ratings: [],
      comments: [
        {
          id: `c-${Date.now()}`,
          authorName: "OOMA Labs Team",
          authorRole: "lead_architect",
          authorAvatar: WHATSAPP_DEFAULT_AVATAR,
          message: `Namaste ${clientData.name}! Welcome to your dedicated OOMA LABS Client Portal for ${projectData.title}. We have initialized your 6-phase engineering lifecycle and project timeline below.`,
          timestamp: "Just now",
          isPinned: true,
        },
      ],
      payments: newInvoices,
      supportTickets: [],
      referrals: {
        referralCode: `OOMA-${clientData.name.split(" ")[0].toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        shareableUrl: `https://oomalabs.com/refer?client=${newClientId}`,
        totalReferrals: 0,
        verifiedClientsCount: 0,
        requiredForUnlock: 5,
        isCouponUnlocked: false,
        isCardUnlocked: false,
        creditCardAmountINR: 5000,
        cardholderName: clientData.company,
        unlockedCouponCode: "",
        discountPercentage: 20,
        totalEarnings: 0,
        pendingPayout: 0,
        history: [],
      },
    };

    setClients((prev) => [...prev, newClient]);
    setProjects((prev) => [newProject, ...prev]);
    setClientUser(newClient);
    setActiveProjectId(newProjectId);
    if (typeof window !== "undefined") localStorage.setItem("ooma_real_active_project_id", newProjectId);

    if (isSupabaseConfigured()) {
      supabaseService.createClientAndProject(newClient, newProject).catch(console.error);
    }

    void sendTransactionalEmail("project_assigned", {
      email: clientData.email,
      name: clientData.name,
      company: clientData.company,
      projectTitle: projectData.title,
      leadName: newProject.dedicatedLead.name,
      targetLaunchDate: projectData.targetLaunchDate,
    });

    return newProjectId;
  };

  const deleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    const remaining = projects.filter((p) => p.id !== projectId);
    if (remaining.length > 0) {
      setActiveProjectId(remaining[0].id);
    }
    if (isSupabaseConfigured()) {
      supabaseService.deleteProject(projectId).catch(console.error);
    }
  };

  // ----------------------------------------------------
  // SPREADSHEETS (GOOGLE SHEETS & EXCEL CSV EXPORT / IMPORT)
  // ----------------------------------------------------

  const getSpreadsheetRows = (): SpreadsheetRow[] => {
    const rows: SpreadsheetRow[] = [];
    projects.forEach((proj) => {
      const client = clients.find((c) => c.id === proj.clientId);
      const totalBudget = proj.payments.reduce((a, b) => a + b.amount, 0);
      const paid = proj.payments.filter((p) => p.status === "paid").reduce((a, b) => a + b.amount, 0);
      const pending = proj.payments.filter((p) => p.status !== "paid").reduce((a, b) => a + b.amount, 0);
      const primaryUrl = proj.liveUrls.find((u) => u.type === "production")?.url || proj.liveUrls[0]?.url || "";
      const stagingUrl = proj.liveUrls.find((u) => u.type === "staging")?.url || "";

      if (proj.milestones.length === 0) {
        rows.push({
          projectId: proj.id,
          projectTitle: proj.title,
          company: proj.company,
          clientName: client?.name || "",
          clientEmail: client?.email || "",
          stageName: "Initial Setup",
          stageStatus: "in_progress",
          stageProgress: proj.overallProgress,
          stageDueDate: proj.targetLaunchDate,
          overallProgress: proj.overallProgress,
          primaryUrl,
          totalBudgetINR: totalBudget,
          paidINR: paid,
          pendingINR: pending,
        });
      } else {
        proj.milestones.forEach((m) => {
          rows.push({
            projectId: proj.id,
            projectTitle: proj.title,
            company: proj.company,
            clientName: client?.name || "",
            clientEmail: client?.email || "",
            stageName: m.title,
            stageStatus: m.status,
            stageProgress: m.progress,
            stageDueDate: m.dueDate,
            overallProgress: proj.overallProgress,
            primaryUrl,
            totalBudgetINR: totalBudget,
            paidINR: paid,
            pendingINR: pending,
          });
        });
      }
    });
    return rows;
  };

  const saveSpreadsheetRow = (updatedRow: SpreadsheetRow) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === updatedRow.projectId) {
          let matchedMilestone: ProjectMilestone | undefined;
          const updatedMilestones = proj.milestones.map((m) => {
            if (m.title.toLowerCase() === updatedRow.stageName.toLowerCase()) {
              matchedMilestone = {
                ...m,
                status: updatedRow.stageStatus,
                progress: Number(updatedRow.stageProgress) || 0,
                dueDate: updatedRow.stageDueDate,
              };
              return matchedMilestone;
            }
            return m;
          });

          const totalProg = updatedMilestones.reduce((acc, curr) => acc + (curr.progress || 0), 0);
          const newOverall = updatedMilestones.length > 0 ? Math.round(totalProg / updatedMilestones.length) : proj.overallProgress;

          if (isSupabaseConfigured()) {
            if (matchedMilestone) {
              supabaseService.updateMilestone(matchedMilestone.id, {
                status: matchedMilestone.status,
                progress: matchedMilestone.progress,
                dueDate: matchedMilestone.dueDate,
              }).catch(console.error);
            }
            supabaseService.updateProject(proj.id, {
              overallProgress: newOverall,
              title: updatedRow.projectTitle || proj.title,
            }).catch(console.error);
          }

          return {
            ...proj,
            title: updatedRow.projectTitle || proj.title,
            company: updatedRow.company || proj.company,
            milestones: updatedMilestones,
            overallProgress: newOverall,
          };
        }
        return proj;
      })
    );
  };

  const sanitizeCsvCell = (value: string | number): string => {
    const str = String(value ?? "");
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const exportToSpreadsheetCSV = () => {
    const rows = getSpreadsheetRows();
    const headers = [
      "Project ID",
      "Project Title",
      "Client Company",
      "Client Name",
      "Client Email",
      "Stage / Milestone Name",
      "Stage Status",
      "Stage Progress %",
      "Stage Due Date",
      "Overall Project %",
      "Live Production URL",
      "Total SOW Budget (INR)",
      "Paid (INR)",
      "Pending (INR)",
    ];

    const csvLines = [headers.join(",")];

    rows.forEach((r) => {
      const line = [
        sanitizeCsvCell(r.projectId),
        sanitizeCsvCell(r.projectTitle),
        sanitizeCsvCell(r.company),
        sanitizeCsvCell(r.clientName),
        sanitizeCsvCell(r.clientEmail),
        sanitizeCsvCell(r.stageName),
        sanitizeCsvCell(r.stageStatus),
        r.stageProgress,
        sanitizeCsvCell(r.stageDueDate),
        r.overallProgress,
        sanitizeCsvCell(r.primaryUrl),
        r.totalBudgetINR,
        r.paidINR,
        r.pendingINR,
      ];
      csvLines.push(line.join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent(csvLines.join("\n"));
    const link = document.createElement("a");
    link.setAttribute("href", csvContent);
    link.setAttribute("download", `ooma_client_projects_spreadsheet_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const importFromSpreadsheetCSV = (csvString: string): { success: boolean; message: string; rowsCount?: number } => {
    try {
      const lines = csvString.trim().split("\n");
      if (lines.length < 2) {
        return { success: false, message: "CSV does not contain sufficient rows." };
      }

      let updatedCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;

        // basic CSV parser taking into account quotes
        const match = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
        const parts = line.split(",").map((s) => s.replace(/^"|"$/g, "").trim());

        if (parts.length >= 8) {
          const [projId, projTitle, comp, cName, cEmail, stName, stStatus, stProg, stDue] = parts;

          if (projId && stName) {
            setProjects((prev) =>
              prev.map((proj) => {
                if (proj.id === projId || proj.title.toLowerCase() === projTitle?.toLowerCase()) {
                  const updatedMilestones = proj.milestones.map((m) => {
                    if (m.title.toLowerCase().includes(stName.toLowerCase())) {
                      return {
                        ...m,
                        status: (stStatus === "completed" || stStatus === "in_progress" || stStatus === "pending"
                          ? stStatus
                          : m.status) as ProjectMilestone["status"],
                        progress: Number(stProg) >= 0 ? Number(stProg) : m.progress,
                        dueDate: stDue || m.dueDate,
                      };
                    }
                    return m;
                  });

                  const totalProg = updatedMilestones.reduce((acc, curr) => acc + (curr.progress || 0), 0);
                  const newOverall = updatedMilestones.length > 0 ? Math.round(totalProg / updatedMilestones.length) : proj.overallProgress;

                  updatedCount++;
                  return {
                    ...proj,
                    milestones: updatedMilestones,
                    overallProgress: newOverall,
                  };
                }
                return proj;
              })
            );
          }
        }
      }

      return { success: true, message: `Successfully updated ${updatedCount} milestone stage records from CSV!`, rowsCount: updatedCount };
    } catch (e: unknown) {
      const err = e as Error;
      return { success: false, message: err.message || "Failed to parse CSV spreadsheet." };
    }
  };

  return (
    <ClientPortalContext.Provider
      value={{
        clientUser,
        projects,
        activeProject,
        availableClients: clients,
        selectProject,
        logoutClient,
        addComment,
        submitRating,
        payInvoice,
        submitReferral,
        verifyReferralRequirement,
        confirmReferralAdvancePaid,
        submitQuotationRequest,
        createSupportTicket,
        addTicketReply,

        // Admin & Spreadsheet operations
        updateTicketStatus,
        adminReplyToTicket,
        adminPostComment,
        togglePinComment,
        deleteComment,
        updateProjectDetails,
        updateMilestone,
        advanceProjectStage,
        setProjectStageIndex,
        addMilestone,
        deleteMilestone,
        updateLiveUrl,
        addLiveUrl,
        deleteLiveUrl,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        createClientAndProject,
        deleteProject,
        exportToSpreadsheetCSV,
        importFromSpreadsheetCSV,
        getSpreadsheetRows,
        saveSpreadsheetRow,

        // Supabase Cloud State & Methods
        supabaseStatus,
        syncSupabase,
        uploadLocalToSupabase,

        // Auth & Project Comments
        authLoading,
        userProjects,
        signInWithPassword,
        signUpWithPassword,
        resendVerificationEmail,
        signInWithOtp,
        signInWithOAuth,
        completeOnboarding,
        purgeAllDemoData,
        addProjectComment,
      }}
    >
      {children}
    </ClientPortalContext.Provider>
  );
};

export const useClientPortal = () => {
  const context = useContext(ClientPortalContext);
  if (!context) {
    throw new Error("useClientPortal must be used within a ClientPortalProvider");
  }
  return context;
};

