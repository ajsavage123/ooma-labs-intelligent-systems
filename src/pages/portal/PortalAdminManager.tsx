import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useClientPortal, formatINR, formatPortalDate } from "../../context/ClientPortalContext";
import {
  Plus,
  Layers,
  CreditCard,
  Globe,
  Gift,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  Trash2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Eye,
  Save,
  Building,
  User,
  ExternalLink,
  RefreshCw,
  Database,
  Edit,
  Check,
  Copy,
  ShieldCheck,
  AlertCircle,
  Lock,
  Star,
  MessageSquare,
  Headphones,
  Send,
  Pin,
  Settings,
  Inbox,
  ThumbsUp,
  Sparkles,
  Filter,
  LifeBuoy,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { WhatsAppAvatar, sanitizeAvatarUrl } from "../../components/portal/WhatsAppAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ProjectLiveUrl, TicketStatus, ClientProject, TicketAttachment, ClientPayment } from "../../types";
import { PortalImageLightbox } from "../../components/portal/PortalImageLightbox";
import { OomaLogo } from "../../components/OomaLogo";
import { AppleSpinner } from "../../components/AppleSpinner";
import { getSupabaseClient, isSupabaseConfigured, testSupabaseConnection } from "../../lib/supabase";

const getDefaultFutureDate = (days: number): string => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
};

type AdminTab =
  | "client"
  | "stages"
  | "billing"
  | "referrals"
  | "urls"
  | "tickets"
  | "messages"
  | "reviews"
  | "quotations"
  | "settings"
  | "spreadsheet"
  | "supabase";

interface QuotationLead {
  id: string;
  contactName: string;
  companyName: string;
  email: string;
  phone: string;
  projectCategory: string;
  requirementScope: string;
  budgetRange: string;
  timeline: string;
  submittedAt: string;
  status: string;
}

export const PortalAdminManager: React.FC = () => {
  const {
    availableClients,
    projects,
    activeProject,
    clientUser,
    authLoading,
    logoutClient,
    selectProject,
    updateMilestone,
    advanceProjectStage,
    setProjectStageIndex,
    addMilestone,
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
    verifyReferralRequirement,
    confirmReferralAdvancePaid,
    supabaseStatus,
    syncSupabase,
    uploadLocalToSupabase,
    purgeAllDemoData,
    updateTicketStatus,
    adminReplyToTicket,
    adminPostComment,
    togglePinComment,
    deleteComment,
    updateProjectDetails,
  } = useClientPortal();

  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(activeProject?.id || (projects[0]?.id ?? ""));
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>("stages");

  // Enterprise Layout State (Sidebar & Navigation)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Supabase Diagnostics State (env-configured only)
  const [isTestingSupabase, setIsTestingSupabase] = useState(false);
  const [isUploadingToSupabase, setIsUploadingToSupabase] = useState(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);

  // Server-Verified Admin Gate: Requires active Supabase session + DB admin role
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [isVerifyingAdmin, setIsVerifyingAdmin] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const verifyServerAdmin = async () => {
      if (authLoading) return;

      const supabase = getSupabaseClient();
      if (!supabase) {
        if (isMounted) {
          setIsAdminVerified(false);
          setIsVerifyingAdmin(false);
        }
        return;
      }

      if (isMounted) setIsVerifyingAdmin(true);
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.user) {
          if (isMounted) setIsAdminVerified(false);
          return;
        }

        const { data: rpcIsAdmin, error: rpcError } = await supabase.rpc("is_admin");
        if (!rpcError) {
          if (isMounted) setIsAdminVerified(Boolean(rpcIsAdmin));
          return;
        }

        // Fallback if is_admin() RPC is not yet deployed: query profiles row scoped to auth.uid()
        const { data: profileRow } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

        if (isMounted) {
          setIsAdminVerified(profileRow?.role === "admin");
        }
      } catch (err) {
        console.error("[PortalAdminManager] Server admin check failed:", err);
        if (isMounted) setIsAdminVerified(false);
      } finally {
        if (isMounted) setIsVerifyingAdmin(false);
      }
    };

    verifyServerAdmin();
    return () => {
      isMounted = false;
    };
  }, [authLoading, clientUser?.id]);

  // Auto-sync projects and clients only after server-verified admin session is confirmed
  useEffect(() => {
    if (!isAdminVerified) return;
    syncSupabase().catch((e) => console.warn("[PortalAdminManager] Initial sync failed:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminVerified]);

  const handleSyncSupabase = async () => {
    setIsSyncingSupabase(true);
    try {
      const res = await syncSupabase();
      if (res?.success) {
        toast.success("Synced latest data from Supabase");
      } else {
        toast.error(res?.message || "Sync failed. Please retry.");
      }
    } catch {
      toast.error("Sync failed. Please retry.");
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  const handleAdminLogout = () => {
    setIsAdminVerified(false);
    logoutClient();
    toast.info("Signed out from admin console.");
    navigate("/portal/login?mode=signin&next=/oomaadmin");
  };

  // Create Project Modal State
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientCompany, setNewClientCompany] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("+91 ");
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectSummary, setNewProjectSummary] = useState("");
  const [newLaunchDate, setNewLaunchDate] = useState(() => getDefaultFutureDate(60));
  const [newTechStack, setNewTechStack] = useState("React, Node.js, PostgreSQL");

  // New Milestone Modal State
  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState(false);
  const [newStageTitle, setNewStageTitle] = useState("");
  const [newStageDesc, setNewStageDesc] = useState("");
  const [newStageDueDate, setNewStageDueDate] = useState(() => getDefaultFutureDate(14));

  // New Invoice Modal State
  const [isAddInvoiceOpen, setIsAddInvoiceOpen] = useState(false);
  const [newInvTitle, setNewInvTitle] = useState("");
  const [newInvAmount, setNewInvAmount] = useState<number | string>("");
  const [newInvDueDate, setNewInvDueDate] = useState(() => new Date(Date.now() + 15 * 86400000).toISOString().split("T")[0]);

  // Edit Invoice Modal State
  const [editingInvoice, setEditingInvoice] = useState<ClientPayment | null>(null);
  const [editInvTitle, setEditInvTitle] = useState("");
  const [editInvAmount, setEditInvAmount] = useState<string>("");
  const [editInvDueDate, setEditInvDueDate] = useState("");
  const [editInvGstSac, setEditInvGstSac] = useState("998314");

  // Mark as Paid Dialog State (H-3)
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<ClientPayment | null>(null);
  const [paymentRefInput, setPaymentRefInput] = useState("");
  const [paymentMethodInput, setPaymentMethodInput] = useState("NEFT / RTGS");
  const [paymentDateInput, setPaymentDateInput] = useState(() => new Date().toISOString().split("T")[0]);

  // New Live URL State
  const [isAddUrlOpen, setIsAddUrlOpen] = useState(false);
  const [newUrlLabel, setNewUrlLabel] = useState("");
  const [newUrlAddress, setNewUrlAddress] = useState("https://");
  const [newUrlType, setNewUrlType] = useState<ProjectLiveUrl["type"]>("production");


  // Project Delete & Purge Modal States
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [isPurgingDemo, setIsPurgingDemo] = useState(false);

  const handleDeleteCurrentProject = () => {
    if (!currentProject) return;
    const projectTitle = currentProject.title;
    deleteProject(currentProject.id);
    setIsDeleteProjectOpen(false);
    toast.success(`Project "${projectTitle}" has been deleted from production.`);
  };

  const handlePurgeDemoData = async () => {
    setIsPurgingDemo(true);
    try {
      const res = await purgeAllDemoData();
      toast.success(`Purged demo data successfully! ${res.count} demo record(s) cleaned.`);
    } catch (e: unknown) {
      const err = e as Error;
      toast.error(err.message || "Failed to purge demo data.");
    } finally {
      setIsPurgingDemo(false);
    }
  };

  // CSV Import State
  const [isImportCsvOpen, setIsImportCsvOpen] = useState(false);
  const [pastedCsvText, setPastedCsvText] = useState("");

  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

  // Synchronize selectedProjectId when projects list changes
  useEffect(() => {
    if (projects.length > 0) {
      if (!selectedProjectId || !projects.some((p) => p.id === selectedProjectId)) {
        setSelectedProjectId(projects[0].id);
      }
    } else {
      setSelectedProjectId("");
    }
  }, [projects, selectedProjectId]);

  // Dedicated log notes state per milestone
  const [stageNotes, setStageNotes] = useState<Record<string, string>>({});
  const [savingStageId, setSavingStageId] = useState<string | null>(null);
  const [isEditingMilestone, setIsEditingMilestone] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [selectedStageIdx, setSelectedStageIdx] = useState<number | null>(null);

  // Synchronize stage notes with currentProject milestones
  useEffect(() => {
    if (!currentProject) return;
    const notesMap: Record<string, string> = {};
    (currentProject.milestones || []).forEach((m) => {
      notesMap[m.id] = m.notes || m.description || "";
    });
    setStageNotes(notesMap);
  }, [currentProject]);

  const activeMilestoneIndex = (currentProject?.milestones || []).findIndex((m) => m.status === "in_progress");
  const currentActiveStageIdx = activeMilestoneIndex !== -1 ? activeMilestoneIndex : 0;

  const handleNextStage = () => {
    if (!currentProject) return;
    advanceProjectStage(currentProject.id);
    const nextIdx = Math.min((currentProject.milestones || []).length - 1, currentActiveStageIdx + 1);
    const nextMilestone = currentProject.milestones?.[nextIdx];
    const cleanTitle = (nextMilestone?.title || `Stage ${nextIdx + 1}`).replace(/^\d+\.\s*/, "");
    toast.success(`Advanced to Stage ${nextIdx + 1}: ${cleanTitle}! Live on client portal.`);
  };

  const handlePreviousStage = () => {
    if (!currentProject) return;
    if (currentActiveStageIdx > 0) {
      setProjectStageIndex(currentProject.id, currentActiveStageIdx - 1);
      toast.info(`Moved back to Stage ${currentActiveStageIdx}`);
    }
  };

  const handleJumpToStage = (idx: number) => {
    if (!currentProject) return;
    setProjectStageIndex(currentProject.id, idx);
    const target = currentProject.milestones?.[idx];
    const cleanTitle = (target?.title || `Stage ${idx + 1}`).replace(/^\d+\.\s*/, "");
    toast.success(`Active stage set to Stage ${idx + 1}: ${cleanTitle}! Live on client portal.`);
  };

  const handleSaveStageNote = (milestoneId: string, stageTitle: string) => {
    if (!currentProject) return;
    const note = stageNotes[milestoneId] || "";
    setSavingStageId(milestoneId);
    updateMilestone(currentProject.id, milestoneId, {
      notes: note,
      description: note,
    });
    toast.success(`Notes saved for ${stageTitle}! Immediately fetched in client portal.`);
    setTimeout(() => setSavingStageId(null), 800);
  };

  // Handle New Client + Project creation
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingProject) return;
    if (!newClientName || !newClientEmail || !newProjectTitle) {
      toast.error("Please fill in required fields (Client Name, Email, and Project Title)");
      return;
    }

    setIsCreatingProject(true);
    let createdId: string;
    try {
      createdId = await createClientAndProject(
        {
          name: newClientName,
          email: newClientEmail,
          company: newClientCompany || `${newClientName} Enterprise`,
          phone: newClientPhone,
        },
        {
          title: newProjectTitle,
          summary: newProjectSummary || "Enterprise custom engineering by OOMA LABS.",
          targetLaunchDate: newLaunchDate,
          techStack: newTechStack.split(",").map((s) => s.trim()),
          milestones: [
            {
              title: "1. Getting Started",
              description: "We collect your brand assets, logos, logins, and goals so we can kick off smoothly.",
              dueDate: "Within 2 Weeks",
            },
            {
              title: "2. Planning & Features",
              description: "We list every page and feature we are building so everything is clear before design starts.",
              dueDate: "Within 4 Weeks",
            },
            {
              title: "3. Design (UI/UX)",
              description: "We design the look and feel of your website or app for both mobile and desktop.",
              dueDate: "Within 6 Weeks",
            },
            {
              title: "4. Building Your App",
              description: "Our team builds your screens, backend features, database, and third-party integrations.",
              dueDate: "Within 10 Weeks",
            },
            {
              title: "5. Testing & Review",
              description: "We test everything across phones and browsers and fix any issues before launch.",
              dueDate: "Within 12 Weeks",
            },
            {
              title: "6. Launch & Support",
              description: "We publish your project live on your domain and keep monitoring it for smooth performance.",
              dueDate: newLaunchDate,
            },
          ],
          invoices: [
            {
              milestoneTitle: "Milestone 1: Project Initiation & Architecture",
              amount: 350000,
              dueDate: "Within 15 Days",
            },
          ],
          liveUrls: [
            {
              label: "Production Preview URL",
              url: "https://preview.oomalabs.com",
              type: "staging",
            },
          ],
        }
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create project workspace. Please try again.";
      toast.error(message);
      return;
    } finally {
      setIsCreatingProject(false);
    }

    toast.success(`New Project "${newProjectTitle}" created for ${newClientName}!`);
    setSelectedProjectId(createdId);
    setIsNewProjectModalOpen(false);

    // reset fields
    setNewClientName("");
    setNewClientEmail("");
    setNewClientCompany("");
    setNewProjectTitle("");
    setNewProjectSummary("");
  };

  // Handle adding milestone
  const handleAddMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !newStageTitle) return;

    addMilestone(currentProject.id, {
      title: newStageTitle,
      description: newStageDesc || "Engineering phase milestones and acceptance deliverables.",
      status: "pending",
      progress: 0,
      dueDate: newStageDueDate,
      deliverables: ["Specification Sign-Off", "Code Implementation & QA"],
    });

    toast.success("New engineering phase added to project!");
    setNewStageTitle("");
    setNewStageDesc("");
    setIsAddMilestoneOpen(false);
  };

  // Handle adding invoice
  const handleAddInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !newInvTitle) return;

    addInvoice(currentProject.id, {
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      milestoneTitle: newInvTitle,
      amount: Number(newInvAmount) || 100000,
      currency: "INR",
      issueDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
      dueDate: newInvDueDate,
      status: "pending",
    });

    toast.success("New milestone invoice generated!");
    setNewInvTitle("");
    setNewInvAmount("");
    setIsAddInvoiceOpen(false);
  };

  const handleOpenEditInvoice = (invoice: ClientPayment) => {
    setEditingInvoice(invoice);
    setEditInvTitle(invoice.milestoneTitle || "");
    setEditInvAmount(String(invoice.amount ?? ""));
    setEditInvDueDate(invoice.dueDate || "");
    setEditInvGstSac(invoice.gstSacCode || "998314");
  };

  const handleEditInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !editingInvoice) return;
    const parsedAmount = Number(editInvAmount);
    if (!editInvTitle.trim()) {
      toast.error("Please enter a milestone title");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid positive amount (INR)");
      return;
    }

    updateInvoice(currentProject.id, editingInvoice.id, {
      milestoneTitle: editInvTitle.trim(),
      amount: parsedAmount,
      dueDate: editInvDueDate.trim(),
      gstSacCode: editInvGstSac.trim() || "998314",
    });

    toast.success(`Invoice #${editingInvoice.invoiceNumber} updated!`);
    setEditingInvoice(null);
  };

  // Handle confirming mark as paid with reference (H-3)
  const handleConfirmMarkAsPaid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !selectedInvoiceForPayment) return;
    if (!paymentRefInput.trim()) {
      toast.error("Please enter a Payment Reference / UTR Number");
      return;
    }

    updateInvoice(currentProject.id, selectedInvoiceForPayment.id, {
      status: "paid",
      paidDate: paymentDateInput,
      paymentMethod: paymentMethodInput,
      razorpayPaymentId: paymentRefInput.trim(),
    });

    toast.success(`Invoice #${selectedInvoiceForPayment.invoiceNumber} marked as PAID & receipt queued (Ref: ${paymentRefInput.trim()})`);
    setSelectedInvoiceForPayment(null);
    setPaymentRefInput("");
  };

  // Handle adding live URL
  const handleAddUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !newUrlAddress) return;

    addLiveUrl(currentProject.id, {
      label: newUrlLabel || "Environment URL",
      url: newUrlAddress,
      type: newUrlType,
      status: "live",
      uptime: "99.98%",
      lastDeployed: "Just now",
    });

    toast.success("Live URL added to project environment list!");
    setNewUrlLabel("");
    setNewUrlAddress("https://");
    setIsAddUrlOpen(false);
  };

  // Handle CSV Import
  const handleImportCSV = () => {
    if (!pastedCsvText.trim()) {
      toast.error("Please paste CSV data or upload a file");
      return;
    }
    const result = importFromSpreadsheetCSV(pastedCsvText);
    if (result.success) {
      toast.success(result.message);
      setIsImportCsvOpen(false);
      setPastedCsvText("");
    } else {
      toast.error(result.message);
    }
  };

  // Handle CSV file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setPastedCsvText(text);
          const result = importFromSpreadsheetCSV(text);
          if (result.success) {
            toast.success(result.message);
            setIsImportCsvOpen(false);
          } else {
            toast.error(result.message);
          }
        }
      };
      reader.readAsText(file);
    }
  };

  // ----------------------------------------------------
  // ADMIN TAB STATE: SUPPORT TICKETS & SLA
  // ----------------------------------------------------
  const [ticketFilterStatus, setTicketFilterStatus] = useState<"all" | "open" | "in_progress" | "resolved">("all");
  const [ticketFilterPriority, setTicketFilterPriority] = useState<"all" | "urgent" | "high" | "medium" | "low">("all");
  const [ticketReplyText, setTicketReplyText] = useState<{ [ticketId: string]: string }>({});
  const [ticketAssignee, setTicketAssignee] = useState<{ [ticketId: string]: string }>({});
  const [adminPreviewAttachment, setAdminPreviewAttachment] = useState<TicketAttachment | null>(null);

  const handleUpdateTicketStatus = (ticketId: string, status: TicketStatus, engineerName?: string) => {
    if (!currentProject) return;
    const finalEngineer = engineerName || ticketAssignee[ticketId] || currentProject.dedicatedLead?.name || "OOMA Labs Team (Lead Systems Architect)";
    updateTicketStatus(currentProject.id, ticketId, status, finalEngineer);
    toast.success(`Ticket status updated to "${status.toUpperCase().replace(/_/g, " ")}"`);
  };

  const handleAdminReplyTicket = (ticketId: string) => {
    if (!currentProject) return;
    const msg = ticketReplyText[ticketId];
    if (!msg || !msg.trim()) {
      toast.error("Please enter a reply message.");
      return;
    }
    adminReplyToTicket(currentProject.id, ticketId, msg.trim());
    setTicketReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    toast.success("Support reply posted and notified to client!");
  };

  // ----------------------------------------------------
  // ADMIN TAB STATE: CLIENT ACTIVITY & BROADCAST
  // ----------------------------------------------------
  const [adminCommentText, setAdminCommentText] = useState("");
  const [adminCommentIsPinned, setAdminCommentIsPinned] = useState(false);

  const handlePostAdminComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject) return;
    if (!adminCommentText.trim()) {
      toast.error("Please enter a message or update for the client.");
      return;
    }
    adminPostComment(currentProject.id, adminCommentText.trim(), adminCommentIsPinned);
    setAdminCommentText("");
    setAdminCommentIsPinned(false);
    toast.success("Broadcast message posted to project feed!");
  };

  const handleTogglePinComment = (commentId: string) => {
    if (!currentProject) return;
    togglePinComment(currentProject.id, commentId);
    toast.success("Comment pin status updated.");
  };

  const handleDeleteComment = (commentId: string) => {
    if (!currentProject) return;
    deleteComment(currentProject.id, commentId);
    toast.success("Comment deleted from project feed.");
  };

  // ----------------------------------------------------
  // ADMIN TAB STATE: QUOTATIONS & LEADS PIPELINE
  // ----------------------------------------------------
  const [quotationLeads, setQuotationLeads] = useState<QuotationLead[]>([]);
  const [messageFilter, setMessageFilter] = useState<"all" | "pinned" | "client">("all");

  // Hydrate & live-sync quotation leads from Supabase public.quotations
  useEffect(() => {
    if (!isAdminVerified) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let isMounted = true;

    const loadQuotations = async () => {
      const { data, error } = await supabase
        .from("quotations")
        .select("*")
        .order("submitted_at", { ascending: false });
      if (error || !data || !isMounted) return;
      const mapped: QuotationLead[] = data.map((row) => ({
        id: row.id,
        contactName: row.contact_name || "",
        companyName: row.company_name || "",
        email: row.email || "",
        phone: row.phone || "",
        projectCategory: row.project_category || "",
        requirementScope: row.requirement_scope || "",
        budgetRange: row.budget_range || "",
        timeline: row.timeline || "",
        submittedAt: row.submitted_at || new Date().toISOString(),
        status: row.status || "pending_review",
      }));
      setQuotationLeads(mapped);
    };

    void loadQuotations();
    const channel = supabase
      .channel("admin-quotations-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, (payload) => {
        if (payload.eventType === "INSERT") {
          toast.info("New quotation lead received!");
        }
        void loadQuotations();
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel).catch(() => undefined);
    };
  }, [isAdminVerified]);

  const handleConvertQuotation = (lead: QuotationLead) => {
    setNewClientName(lead.contactName || "");
    setNewClientEmail(lead.email || "");
    setNewClientCompany(lead.companyName || "");
    setNewClientPhone(lead.phone || "+91 ");
    setNewProjectTitle(lead.projectCategory || `${lead.companyName} Intelligent System`);
    setNewProjectSummary(lead.requirementScope || "");
    setIsNewProjectModalOpen(true);
    toast.info("Pre-filled client onboarding form. Review and click Create!");
  };

  const handleDeleteQuotation = (leadId: string) => {
    setQuotationLeads((prev) => prev.filter((l) => l.id !== leadId));
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase.from("quotations").delete().eq("id", leadId);
    }
    toast.success("Quotation lead removed.");
  };

  const handleUpdateQuotationStatus = (leadId: string, status: string) => {
    setQuotationLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
    const supabase = getSupabaseClient();
    if (supabase) {
      void supabase.from("quotations").update({ status, updated_at: new Date().toISOString() }).eq("id", leadId);
    }
    toast.success(`Quotation lead marked as ${status.replace(/_/g, " ")}`);
  };

  // ----------------------------------------------------
  // ADMIN TAB STATE: PROJECT SETTINGS & ARCHITECT
  // ----------------------------------------------------
  const [settingsTitle, setSettingsTitle] = useState("");
  const [settingsCompany, setSettingsCompany] = useState("");
  const [settingsSummary, setSettingsSummary] = useState("");
  const [settingsTier, setSettingsTier] = useState<ClientProject["tier"]>("Strategic Engineering");
  const [settingsStatus, setSettingsStatus] = useState<ClientProject["status"]>("in_development");
  const [settingsStartDate, setSettingsStartDate] = useState("");
  const [settingsTargetDate, setSettingsTargetDate] = useState("");
  const [settingsTechStack, setSettingsTechStack] = useState("");
  const [leadName, setLeadName] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadAvatar, setLeadAvatar] = useState("");

  useEffect(() => {
    if (currentProject) {
      setSettingsTitle(currentProject.title || "");
      setSettingsCompany(currentProject.company || "");
      setSettingsSummary(currentProject.summary || "");
      setSettingsTier(currentProject.tier || "Strategic Engineering");
      setSettingsStatus(currentProject.status || "in_development");
      setSettingsStartDate(currentProject.startDate || "");
      setSettingsTargetDate(currentProject.targetLaunchDate || "");
      setSettingsTechStack((currentProject.techStack || []).join(", "));
      setLeadName(currentProject.dedicatedLead?.name || "OOMA Labs Team");
      setLeadRole(currentProject.dedicatedLead?.role || "Lead Systems Architect (OOMA Labs Hyderabad)");
      setLeadEmail(currentProject.dedicatedLead?.email || "");
      const rawLeadPhone = currentProject.dedicatedLead?.phone || currentProject.dedicatedLead?.status || "";
      const isActualPhone = /^[+\d\s-]+$/.test(rawLeadPhone.trim()) && rawLeadPhone.trim().length >= 7;
      setLeadPhone(isActualPhone ? rawLeadPhone.trim() : "+91 94928 27058");
      setLeadAvatar(sanitizeAvatarUrl(currentProject.dedicatedLead?.avatar));
    }
  }, [currentProject]);

  const handleSaveProjectSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject) return;

    const stackArray = settingsTechStack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateProjectDetails(currentProject.id, {
      title: settingsTitle,
      company: settingsCompany,
      summary: settingsSummary,
      tier: settingsTier,
      status: settingsStatus,
      startDate: settingsStartDate,
      targetLaunchDate: settingsTargetDate,
      techStack: stackArray,
      dedicatedLead: {
        name: leadName,
        role: leadRole,
        avatar: sanitizeAvatarUrl(leadAvatar),
        email: leadEmail,
        status: "Available",
        phone: leadPhone || "+91 94928 27058",
      },
    });

    toast.success("Project settings & Lead Architect assignment saved!");
  };

  const spreadsheetRows = getSpreadsheetRows();

  // Loading state during auth & server-side admin resolution
  if (authLoading || isVerifyingAdmin) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center font-bold text-blue-400 mb-4 animate-pulse">
          OL
        </div>
        <AppleSpinner size={22} className="mb-3" label="Verifying access" />
        <p className="text-xs text-zinc-400 font-medium">Verifying server administrator credentials...</p>
      </div>
    );
  }

  // Strictly enforce server-verified Supabase Auth admin role
  if (!isAdminVerified) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 text-white font-sans">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#121316] border border-[#27272a] shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-600/10 text-blue-400 flex items-center justify-center border border-blue-500/20 shadow-inner">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Administrator Access Required</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {clientUser?.email
                ? `Signed in as ${clientUser.email}. Server-side verification requires an account with role = 'admin' in public.profiles.`
                : "Sign in through Supabase Auth with an authorized administrator account to access the OOMA Labs Admin Console."}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <Button
              type="button"
              onClick={() => navigate("/portal/login?mode=signin&next=/oomaadmin")}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
            >
              <span>Sign In with Admin Account</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            {clientUser && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  logoutClient();
                  navigate("/portal/login?mode=signin&next=/oomaadmin");
                }}
                className="w-full bg-[#18181b] hover:bg-[#202024] border-[#27272a] text-zinc-300 hover:text-white font-medium text-xs h-10 rounded-xl"
              >
                Sign Out & Switch Account
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate("/portal")}
              className="w-full text-zinc-500 hover:text-zinc-300 text-xs h-9"
            >
              ← Back to Client Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090a10] text-zinc-100 flex flex-col font-sans selection:bg-blue-600/30">
      {/* ─── 1. TOP GLOBAL ENTERPRISE APP BAR ─── */}
      <header className="sticky top-0 z-40 h-14 bg-[#0c0d14]/95 backdrop-blur-md border-b border-[#1f202b] px-3 sm:px-6 flex items-center justify-between gap-3 shrink-0">
        {/* Left: Mobile Menu Toggle + Pod Brand + Breadcrumbs */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            aria-label="Open Navigation Drawer"
            className="lg:hidden flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg bg-[#181922] text-zinc-300 hover:text-white border border-[#272835] active:scale-95 shrink-0"
            title="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            className="hidden lg:flex p-1.5 rounded-lg bg-[#181922] text-zinc-400 hover:text-white border border-[#272835] transition-colors shrink-0"
            title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          {/* Brand Logo */}
          <OomaLogo linkTo="/portal" variant="dark" size="sm" subtitle="Admin Console" />

          <div className="h-4 w-px bg-[#272835] hidden sm:block shrink-0" />

          {/* Breadcrumbs Navigation */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-zinc-400 min-w-0">
            <span className="text-zinc-500">Workspace</span>
            <span className="text-zinc-600">/</span>
            <span className="font-semibold text-zinc-200 truncate max-w-[220px]">
              {currentProject?.company || "All Projects"}
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-blue-400 font-bold capitalize">
              {activeAdminTab === "urls" ? "Live URLs" : activeAdminTab === "spreadsheet" ? "Sheets Sync" : activeAdminTab}
            </span>
          </div>
        </div>

        {/* Center: Global Project Selector (SaaS Workspace Switcher) */}
        <div className="flex items-center gap-2 max-w-[200px] lg:max-w-[260px] xl:max-w-sm w-full mx-1.5 sm:mx-2 hidden sm:flex">
          <Select
            value={selectedProjectId || ""}
            onValueChange={(val) => {
              setSelectedProjectId(val);
              selectProject(val);
            }}
            disabled={projects.length === 0}
          >
            <SelectTrigger className="bg-[#12131b] border-[#222432] text-white font-medium text-xs h-9 w-full shadow-inner hover:border-zinc-700">
              <div className="flex items-center gap-2 truncate">
                <Building className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">
                  {currentProject ? currentProject.company : "Select Project..."}
                </span>
              </div>
            </SelectTrigger>
            <SelectContent className="bg-[#12131b] border-[#222432] text-white">
              {projects.map((proj) => {
                const openT = (proj.supportTickets || []).filter((t) => t.status !== "resolved").length;
                const unpaidI = (proj.payments || []).filter((p) => p.status !== "paid").length;
                const alerts = openT + unpaidI;
                return (
                  <SelectItem key={proj.id} value={proj.id} className="text-xs">
                    <div className="flex items-center justify-between gap-3 w-full">
                      <span className="font-semibold">{proj.company}</span>
                      <span className="flex items-center gap-1.5">
                        {alerts > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                            {alerts}
                          </span>
                        )}
                        <span className="text-zinc-500 font-mono text-[10px]">({proj.title})</span>
                      </span>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Right: Cloud DB Status + Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Cloud DB Status */}
          <button
            type="button"
            onClick={() => setActiveAdminTab("supabase")}
            className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border shrink-0 transition-colors h-9 ${supabaseStatus === "connected"
              ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/80 hover:bg-emerald-900/60"
              : supabaseStatus === "connecting"
                ? "bg-blue-950/60 text-blue-400 border-blue-800/80 hover:bg-blue-900/60"
                : "bg-zinc-800/60 text-amber-400 border-zinc-700 hover:bg-zinc-700"
              }`}
            title="Click to view Supabase Cloud Database & RLS status"
          >
            <span className={`w-2 h-2 rounded-full ${supabaseStatus === "connected" ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <Database className="w-3.5 h-3.5" />
            <span>{supabaseStatus === "connected" ? "PostgreSQL Active" : supabaseStatus === "connecting" ? "Connecting..." : "DB Setup"}</span>
          </button>

          {/* Quick Action: New Project */}
          <Button
            onClick={() => setIsNewProjectModalOpen(true)}
            size="sm"
            className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 min-h-[36px] px-3.5 gap-1.5 shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Project</span>
            <span className="sm:hidden">+ Proj</span>
          </Button>

          {/* Return to Client View */}
          <Link
            to={currentProject ? `/portal?preview=true&project=${currentProject.id}` : "/portal?preview=true"}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181922] hover:bg-[#20212d] border border-[#272835] text-xs font-medium text-zinc-300 hover:text-white"
            title="Preview Client Portal"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </Link>

          {/* Lock Console */}
          <Button
            onClick={handleAdminLogout}
            size="sm"
            variant="ghost"
            className="text-zinc-400 hover:text-white hover:bg-[#181922] h-8 w-8 p-0"
            title="Lock Admin"
          >
            <Lock className="w-3.5 h-3.5" />
          </Button>
        </div>
      </header>

      {/* ─── 2. DUAL-PANE ENTERPRISE BODY ─── */}
      <div className="flex-1 flex overflow-hidden w-full relative">
        {/* Mobile Slide-Over Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          />
        )}

        {/* ─── 2A. ENTERPRISE NAVIGATION SIDEBAR ─── */}
        <aside
          className={`
            fixed lg:static top-0 lg:top-14 bottom-0 left-0 z-50 h-full lg:h-auto
            ${isMobileSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"}
            ${isSidebarCollapsed ? "lg:w-[68px]" : "lg:w-[260px]"}
            w-[280px] bg-[#0c0d14] border-r border-[#1f202b] flex flex-col justify-between shrink-0 transition-transform duration-200 ease-in-out select-none
          `}
        >
          {/* Mobile Drawer Header with Close Button */}
          <div className="lg:hidden flex items-center justify-between p-3.5 border-b border-[#1f202b] bg-[#090a10] shrink-0">
            <OomaLogo linkTo="/oomaadmin" variant="dark" size="sm" subtitle="Admin Console" />
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              aria-label="Close Navigation Drawer"
              className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-zinc-300 hover:text-white hover:bg-[#181922] border border-[#272835]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Nav List */}
          <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
            {/* Quick Workspace Switcher on Mobile (< sm) */}
            <div className="sm:hidden mb-3">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                Active Project
              </span>
              <Select
                value={selectedProjectId || ""}
                onValueChange={(val) => {
                  setSelectedProjectId(val);
                  selectProject(val);
                }}
              >
                <SelectTrigger className="bg-[#12131b] border-[#222432] text-white text-xs h-8">
                  <SelectValue placeholder="Select project..." />
                </SelectTrigger>
                <SelectContent className="bg-[#12131b] border-[#222432] text-white">
                  {projects.map((proj) => (
                    <SelectItem key={proj.id} value={proj.id}>
                      {proj.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Navigation Groups — Ordered by daily workflow */}
            {[
              {
                group: "Project Delivery",
                items: [
                  { id: "client", label: "Client Details", icon: User, count: "Info" },
                  { id: "stages", label: "Stages & Log Notes", icon: Layers, count: currentProject ? currentProject.milestones?.length || 6 : 6 },
                  { id: "urls", label: "Live App Links", icon: Globe, count: currentProject ? currentProject.liveUrls?.length || 0 : 0 },
                ],
              },
              {
                group: "Money & Rewards",
                items: [
                  { id: "billing", label: "Billing & Invoices", icon: CreditCard, count: currentProject ? (currentProject.payments || []).filter((p) => p.status !== "paid").length || (currentProject.payments || []).length : 0 },
                  { id: "referrals", label: "Referrals & VIP Card", icon: Gift, count: currentProject ? `${currentProject.referrals?.verifiedClientsCount || 0}/5` : "0/5" },
                ],
              },
              {
                group: "Client Updates",
                items: [
                  { id: "tickets", label: "Support Tickets", icon: Headphones, count: currentProject ? (currentProject.supportTickets || []).filter((t) => t.status !== "resolved").length : 0 },
                  { id: "messages", label: "Client Chat & Updates", icon: MessageSquare, count: currentProject ? currentProject.comments?.length || 0 : 0 },
                  { id: "quotations", label: "Quotation Leads", icon: Inbox, count: quotationLeads.length },
                  { id: "reviews", label: "Client Reviews", icon: Star, count: currentProject ? currentProject.ratings?.length || 0 : 0 },
                ],
              },
              {
                group: "Admin Tools",
                items: [
                  { id: "spreadsheet", label: "Spreadsheet Export", icon: FileSpreadsheet, count: spreadsheetRows.length || 0 },
                  { id: "settings", label: "Project Settings", icon: Settings, count: 1 },
                  { id: "supabase", label: "Database Status", icon: Database, count: supabaseStatus === "connected" ? "Live" : "Sync" },
                ],
              },
            ].map((section, sIdx) => (
              <div key={sIdx} className="space-y-1">
                {!isSidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {section.group}
                  </div>
                )}
                {section.items.map(({ id, label, icon: Icon, count }) => {
                  const isActive = activeAdminTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setActiveAdminTab(id as AdminTab);
                        setIsMobileSidebarOpen(false);
                      }}
                      title={label}
                      className={`
                        w-full flex items-center ${isSidebarCollapsed ? "justify-center px-2" : "justify-between px-2.5"} py-2 rounded-lg text-xs font-medium transition-all group
                        ${isActive
                          ? "bg-blue-600/15 text-blue-400 font-semibold border border-blue-500/30 shadow-sm"
                          : "text-zinc-400 hover:text-zinc-200 hover:bg-[#161722]"
                        }
                      `}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? "text-blue-400" : "text-zinc-400 group-hover:text-zinc-200"}`} />
                        {!isSidebarCollapsed && <span className="truncate">{label}</span>}
                      </div>

                      {!isSidebarCollapsed && (
                        <span
                          className={`
                            px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0
                            ${isActive
                              ? "bg-blue-500/20 text-blue-300 font-bold"
                              : "bg-[#181922] text-zinc-500 group-hover:text-zinc-400"
                            }
                          `}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Sidebar Footer: Admin Identity Card */}
          <div className="p-3 border-t border-[#1f202b] bg-[#0a0b10]">
            <div className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"}`}>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-md">
                {clientUser?.name ? clientUser.name.charAt(0).toUpperCase() : "A"}
              </div>
              {!isSidebarCollapsed && (
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-white truncate leading-tight">
                    {clientUser?.name || "Lead Architect Admin"}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate leading-tight mt-0.5">
                    {clientUser?.email || ""}
                  </div>
                  <div className="mt-1">
                    <span className="px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[9px] font-bold font-mono">
                      SUPER ADMIN
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ─── 2B. MAIN WORKSPACE CANVAS ─── */}
        <main className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 bg-[#090a10]">
          {/* DEDICATED TOP CLIENT DETAILS QUICK BAR */}
          {currentProject && (() => {
            const topClient = (availableClients || []).find((c) => c.id === currentProject.clientId);
            return (
              <div className="bg-[#0e1017] border border-[#25283a] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-white font-bold">
                    <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {topClient?.name || currentProject.company || "Client"}
                  </span>
                  {topClient?.email && (
                    <a href={`mailto:${topClient.email}`} className="text-blue-400 hover:underline truncate max-w-[220px]">
                      {topClient.email}
                    </a>
                  )}
                  {topClient?.phone && (
                    <a href={`tel:${topClient.phone.replace(/\s+/g, "")}`} className="text-emerald-400 font-mono hover:underline">
                      {topClient.phone}
                    </a>
                  )}
                  <span className="text-zinc-400">
                    Code: <strong className="text-amber-300 font-mono">{currentProject.referrals?.referralCode || "—"}</strong>
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveAdminTab("client")}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs h-8 px-3 rounded-lg font-semibold shrink-0 w-fit"
                >
                  View Client Details
                </Button>
              </div>
            );
          })()}

          {/* DEDICATED CLIENT DETAILS TAB VIEW */}
          {currentProject && activeAdminTab === "client" && (() => {
            const c = (availableClients || []).find((cl) => cl.id === currentProject.clientId);
            return (
              <div className="space-y-4">
                <div className="bg-[#0e1017] border border-[#25283a] rounded-2xl shadow-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#1c1f2e] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <User className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Client &amp; Onboarding Details</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Full profile and project onboarding info for <strong className="text-white">{currentProject.title}</strong>.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveAdminTab("stages")}
                      className="bg-[#181a26] hover:bg-[#23263a] text-zinc-200 border border-[#2c3047] text-xs h-8 px-3 rounded-lg w-fit"
                    >
                      Back to Stages
                    </Button>
                  </div>
                  <div className="p-5 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Full Name</span>
                        <span className="text-white font-semibold text-sm">{c?.name || "—"}</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Company</span>
                        <span className="text-white font-semibold text-sm">{c?.company || currentProject.company || "—"}</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Email</span>
                        {c?.email ? (
                          <a href={`mailto:${c.email}`} className="text-blue-400 hover:underline font-medium break-all text-sm">
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Phone / WhatsApp</span>
                        {c?.phone ? (
                          <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="text-emerald-400 hover:underline font-mono font-semibold text-sm">
                            {c.phone}
                          </a>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Project Name</span>
                        <span className="text-white font-semibold">{currentProject.title || "—"}</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Target Timeline</span>
                        <span className="text-zinc-200 font-medium">{currentProject.targetLaunchDate || "—"}</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Permanent Referral Code</span>
                        <span className="text-amber-300 font-mono font-bold">{currentProject.referrals?.referralCode || "—"}</span>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#131622] border border-[#222536]">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Onboarding Notes / Scope / Category / Budget</span>
                      <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed text-sm">{currentProject.summary || "—"}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* GLOBAL ALL-PROJECTS ALERT BAR — spot client requests on ANY project */}
          {projects.length > 0 && (() => {
            const totalOpenTickets = projects.reduce((sum, p) => sum + (p.supportTickets || []).filter((t) => t.status !== "resolved").length, 0);
            const totalUnpaidInvoices = projects.reduce((sum, p) => sum + (p.payments || []).filter((p) => p.status !== "paid").length, 0);
            const totalPendingRefs = projects.reduce((sum, p) => sum + (p.referrals?.history || []).filter((r) => r.status === "under_vetting" || r.status === "requirement_verified").length, 0);
            const leadsCount = quotationLeads.length;
            return (
              <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-[#0e0f17] border border-[#1f202b]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className={`w-1.5 h-1.5 rounded-full ${supabaseStatus === "connected" ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                    {supabaseStatus === "connected" ? `Live · ${projects.length} Project${projects.length === 1 ? "" : "s"}` : "Syncing..."}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${totalOpenTickets > 0 ? "bg-red-500/10 text-red-300 border-red-500/30" : "bg-[#151621] text-zinc-400 border-[#232536]"}`}>
                    All Tickets: {totalOpenTickets}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${totalUnpaidInvoices > 0 ? "bg-amber-500/10 text-amber-300 border-amber-500/30" : "bg-[#151621] text-zinc-400 border-[#232536]"}`}>
                    All Unpaid: {totalUnpaidInvoices}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${totalPendingRefs > 0 ? "bg-purple-500/10 text-purple-300 border-purple-500/30" : "bg-[#151621] text-zinc-400 border-[#232536]"}`}>
                    All Referrals: {totalPendingRefs}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveAdminTab("quotations")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${leadsCount > 0 ? "bg-blue-500/10 text-blue-300 border-blue-500/30 hover:bg-blue-500/20" : "bg-[#151621] text-zinc-400 border-[#232536] hover:text-white"}`}
                  >
                    {leadsCount} Quote Lead{leadsCount === 1 ? "" : "s"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleSyncSupabase}
                  disabled={isSyncingSupabase}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#151621] hover:bg-[#1e2030] border border-[#272835] text-[11px] font-semibold text-zinc-200 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingSupabase ? "animate-spin" : ""}`} />
                  <span>{isSyncingSupabase ? "Syncing..." : "Refresh Now"}</span>
                </button>
              </div>
            );
          })()}

          {/* TOP KPI STATS SUMMARY ROW */}
          {currentProject && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
              {/* Stat 1: Stage Progress (clickable) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveAdminTab("stages")}
                onKeyDown={(e) => e.key === "Enter" && setActiveAdminTab("stages")}
                className="bg-[#0e0f17] border border-[#1f202b] rounded-xl p-4 flex flex-col justify-between hover:border-blue-500/50 cursor-pointer transition-colors shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Lifecycle Progress
                  </span>
                  <div className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-400 flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-white">
                      {currentProject.overallProgress ?? 0}%
                    </span>
                    <span className="text-xs font-bold text-blue-400 truncate max-w-[130px]">
                      {currentProject.milestones?.find((m) => m.status === "in_progress")?.title?.replace(/^(Phase|Sprint|Stage)\s*\d+[:\s-]*/i, "") || "Completed"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#1a1b26] rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, currentProject.overallProgress || 0))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1.5 flex items-center justify-between">
                    <span>Target: {currentProject.targetLaunchDate || "TBD"}</span>
                    <span>6 Stages Total</span>
                  </div>
                </div>
              </div>

              {/* Stat 2: Revenue & Invoices */}
              {(() => {
                const totalBilled = (currentProject.payments || []).reduce((acc, p) => acc + (p.amount || 0), 0);
                const paidBilled = (currentProject.payments || []).filter((p) => p.status === "paid").reduce((acc, p) => acc + (p.amount || 0), 0);
                const paidCount = (currentProject.payments || []).filter((p) => p.status === "paid").length;
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveAdminTab("billing")}
                    onKeyDown={(e) => e.key === "Enter" && setActiveAdminTab("billing")}
                    className="bg-[#0e0f17] border border-[#1f202b] rounded-xl p-4 flex flex-col justify-between hover:border-emerald-500/50 cursor-pointer transition-colors shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Milestone Revenue
                      </span>
                      <div className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                        <CreditCard className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-black text-white">
                          {formatINR(totalBilled || 0)}
                        </span>
                        <span className="text-xs font-bold text-emerald-400">
                          {paidCount}/{(currentProject.payments || []).length} Paid
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#1a1b26] rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${totalBilled > 0 ? Math.round((paidBilled / totalBilled) * 100) : 0}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-1.5 flex items-center justify-between">
                        <span>Paid: {formatINR(paidBilled)}</span>
                        <span>Pending: {formatINR(Math.max(0, totalBilled - paidBilled))}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Stat 3: Support Health */}
              {(() => {
                const tickets = currentProject.supportTickets || [];
                const openTickets = tickets.filter((t) => t.status !== "resolved");
                const urgentCount = openTickets.filter((t) => t.priority === "urgent").length;
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveAdminTab("tickets")}
                    onKeyDown={(e) => e.key === "Enter" && setActiveAdminTab("tickets")}
                    className="bg-[#0e0f17] border border-[#1f202b] rounded-xl p-4 flex flex-col justify-between hover:border-purple-500/50 cursor-pointer transition-colors shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Support Desk & SLA
                      </span>
                      <div className="w-6 h-6 rounded-md bg-purple-500/10 text-purple-400 flex items-center justify-center">
                        <Headphones className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-black text-white">
                          {openTickets.length}
                        </span>
                        <span className={`text-xs font-bold ${urgentCount > 0 ? "text-red-400" : "text-emerald-400"}`}>
                          {urgentCount > 0 ? `${urgentCount} Urgent` : "All Normal"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#1a1b26] rounded-full overflow-hidden mt-2">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${urgentCount > 0 ? "bg-red-500" : "bg-purple-500"}`}
                          style={{ width: `${tickets.length > 0 ? Math.round(((tickets.length - openTickets.length) / tickets.length) * 100) : 100}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-1.5 flex items-center justify-between">
                        <span>Resolved: {tickets.length - openTickets.length}</span>
                        <span>Total: {tickets.length}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Stat 4: Inbound Pipeline (clickable) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveAdminTab("quotations")}
                onKeyDown={(e) => e.key === "Enter" && setActiveAdminTab("quotations")}
                className="bg-[#0e0f17] border border-[#1f202b] rounded-xl p-4 flex flex-col justify-between hover:border-amber-500/50 cursor-pointer transition-colors shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Growth & Inbound
                  </span>
                  <div className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <Inbox className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-white">
                      {quotationLeads.length}
                    </span>
                    <span className="text-xs font-bold text-amber-400">
                      Inbound Leads
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#1a1b26] rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (quotationLeads.length / 10) * 100)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1.5 flex items-center justify-between">
                    <span>Referrals: {currentProject.referrals?.verifiedClientsCount || 0}/5</span>
                    <span>Direct WhatsApp: Live</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* ACTIVE TAB CONTENT VIEW */}
          {/* ========================================================= */}

          {/* ========================================================= */}
          {/* TAB 1: 6 DELIVERY STAGES & STAGE LOG NOTES */}
          {/* ========================================================= */}

          {!currentProject && activeAdminTab !== "supabase" && activeAdminTab !== "spreadsheet" ? (
            <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 sm:p-12 text-center max-w-xl mx-auto space-y-4 my-4 sm:my-8">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center mx-auto">
                <Building className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h3 className="text-base sm:text-xl font-bold text-white">No Client Projects in Database</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
                Your production dashboard is clean and ready. There are no demo or placeholder projects. Create a new client and project to initialize a dedicated 6-phase engineering lifecycle.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 w-full">
                <Button
                  onClick={() => setIsNewProjectModalOpen(true)}
                  className="w-full sm:w-auto bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-10 px-5 gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Client & Project</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsImportCsvOpen(true)}
                  className="w-full sm:w-auto border-[#27272a] bg-[#121316] hover:bg-[#202024] text-zinc-300 hover:text-white text-xs h-10 px-4 gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import from CSV</span>
                </Button>
              </div>
            </div>
          ) : null}

          {currentProject && activeAdminTab === "stages" && (
            <div className="space-y-5">
              {/* Stage Controls Header */}
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Stage Pipeline Controller
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#2563eb]" />
                    Stages for "{currentProject.title}"
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Click <strong>Next Stage</strong> to advance immediately. Notes saved below fetch live to the client side.
                  </p>
                </div>

                {/* Action Buttons: Prev & NEXT STAGE */}
                <div className="flex items-center gap-2.5">
                  <Button
                    onClick={handlePreviousStage}
                    disabled={currentActiveStageIdx <= 0}
                    variant="outline"
                    className="bg-[#27272a] hover:bg-[#3f3f46] text-zinc-300 disabled:opacity-40 text-xs h-9 px-3 gap-1.5 border-[#3f3f46]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </Button>

                  <Button
                    onClick={handleNextStage}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 px-4 gap-2 shadow-lg shadow-blue-500/20"
                  >
                    <span>Next Stage</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* 6-Step Horizontal Pipeline Bar (Click any stage to inspect/edit) */}
              {(() => {
                const allMilestones = currentProject.milestones || [];
                if (allMilestones.length === 0) return null;
                const focusedIdx =
                  selectedStageIdx !== null && selectedStageIdx >= 0 && selectedStageIdx < allMilestones.length
                    ? selectedStageIdx
                    : Math.max(0, Math.min(allMilestones.length - 1, currentActiveStageIdx));
                const focused = allMilestones[focusedIdx];
                const cleanName = focused.title
                  .replace(/^(Phase|Sprint|Stage)\s*\d+[:\s-]*/i, "")
                  .replace(/^\d+\.\s*/, "");
                const focusedTitle = `Stage ${focusedIdx + 1}: ${cleanName || focused.title}`;
                const isCompleted = focused.status === "completed";
                const isInProgress = focused.status === "in_progress";
                const focusedPct = focused.progress ?? (isCompleted ? 100 : isInProgress ? 40 : 0);

                return (
                  <div className="space-y-4">
                    {/* Horizontal Stepper Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {allMilestones.map((m, idx) => {
                        const done = m.status === "completed";
                        const active = m.status === "in_progress";
                        const selected = idx === focusedIdx;
                        const shortName = m.title
                          .replace(/^(Phase|Sprint|Stage)\s*\d+[:\s-]*/i, "")
                          .replace(/^\d+\.\s*/, "");
                        const pct = m.progress ?? (done ? 100 : active ? 40 : 0);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedStageIdx(idx)}
                            className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${selected
                              ? "bg-[#161b2e] border-blue-500 ring-1 ring-blue-500/40 shadow-md"
                              : done
                                ? "bg-[#0f1714] border-emerald-500/25 hover:border-emerald-500/50"
                                : "bg-[#111218] border-[#1f202b] hover:border-zinc-600"
                              }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${done
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : active
                                    ? "bg-blue-500/25 text-blue-300"
                                    : "bg-zinc-800 text-zinc-400"
                                  }`}
                              >
                                {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                              </span>
                              <span
                                className={`text-[10px] font-semibold tabular-nums ${done ? "text-emerald-400" : active ? "text-blue-400" : "text-zinc-500"
                                  }`}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div>
                              <div className="text-[11.5px] font-bold text-white leading-tight line-clamp-1">
                                {shortName}
                              </div>
                              <div className="w-full h-1 rounded-full bg-white/[0.06] overflow-hidden mt-2">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${done ? "bg-emerald-500" : active ? "bg-blue-500" : "bg-zinc-600"
                                    }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Focused Single-Stage Editor Panel */}
                    <div className="bg-[#0e0f17] border border-[#1f202b] rounded-2xl overflow-hidden shadow-lg">
                      {/* Panel Header */}
                      <div className="p-4 sm:p-5 border-b border-[#1f202b] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black shrink-0 ${isCompleted
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : isInProgress
                                ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                                : "bg-zinc-800/80 text-zinc-400 border border-zinc-700/60"
                              }`}
                          >
                            {isCompleted ? <Check className="w-5 h-5" /> : focusedIdx + 1}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-bold text-white truncate">
                                {focusedTitle}
                              </h4>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${isCompleted
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : isInProgress
                                    ? "bg-blue-500/15 text-blue-300"
                                    : "bg-zinc-800 text-zinc-400"
                                  }`}
                              >
                                {isCompleted ? "Completed" : isInProgress ? "Active Stage" : "Upcoming"}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              Target: {focused.completedDate || focused.dueDate || "Scheduled"} · Synced live to client portal
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditTitle(focused.title);
                              setEditDescription(focused.description || "");
                              setEditDueDate(focused.dueDate || "");
                              setIsEditingMilestone(true);
                            }}
                            className="border-[#272835] bg-[#151621] hover:bg-[#1e2030] text-zinc-200 text-xs h-8 px-3"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </Button>
                          {!isInProgress && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleJumpToStage(focusedIdx)}
                              className="border-[#272835] bg-[#151621] hover:bg-[#1e2030] text-zinc-200 text-xs h-8 px-3"
                            >
                              {isCompleted ? "Re-activate Stage" : "Set as Active"}
                            </Button>
                          )}
                          {!isCompleted && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                updateMilestone(currentProject.id, focused.id, {
                                  progress: 100,
                                  status: "completed",
                                  completedDate: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
                                });
                                if (focusedIdx + 1 < allMilestones.length) {
                                  setSelectedStageIdx(focusedIdx + 1);
                                }
                                toast.success(`${focusedTitle} marked complete`);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold h-8 px-3.5 gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Mark Complete</span>
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Milestone Edit Form */}
                      {isEditingMilestone && (
                        <div className="p-4 sm:p-5 border-t border-[#1f202b] bg-[#13141d] space-y-3">
                          <div className="flex items-center justify-between text-xs font-bold text-white uppercase tracking-wider">
                            <span>Edit Stage Details</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setIsEditingMilestone(false)}
                              className="text-zinc-400 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-xs text-zinc-300">Stage Title</Label>
                              <Input
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                placeholder="e.g. Planning & Features"
                                className="bg-[#18181b] border-[#27272a] text-white text-xs h-9 mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-zinc-300">Due Date</Label>
                              <Input
                                type="text"
                                value={editDueDate}
                                onChange={(e) => setEditDueDate(e.target.value)}
                                placeholder="e.g. Jan 15, 2026 or 2026-01-15"
                                className="bg-[#18181b] border-[#27272a] text-white text-xs h-9 mt-1"
                              />
                            </div>
                          </div>
                          <div>
                            <Label className="text-xs text-zinc-300">Description</Label>
                            <Textarea
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              placeholder="Describe what will be delivered in this stage..."
                              rows={3}
                              className="bg-[#18181b] border-[#27272a] text-white text-xs mt-1"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setIsEditingMilestone(false)}
                              className="text-zinc-400 hover:text-white"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                updateMilestone(currentProject.id, focused.id, {
                                  title: editTitle,
                                  description: editDescription,
                                  dueDate: editDueDate,
                                });
                                setIsEditingMilestone(false);
                                toast.success("Stage details updated");
                              }}
                              className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold h-9 px-4 gap-1.5"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save Changes</span>
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Panel Body: Progress + Log Note + Deliverables */}
                      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {/* Left 2 cols: Progress & Client-Visible Log Note */}
                        <div className="lg:col-span-2 space-y-4">
                          {/* Progress Selector */}
                          <div className="p-3.5 rounded-xl bg-[#13141d] border border-[#1f202b] space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-zinc-300 font-semibold">Stage Progress</span>
                              <span className="text-white font-black tabular-nums">{focusedPct}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${isCompleted ? "bg-emerald-500" : "bg-gradient-to-r from-blue-500 to-emerald-400"
                                  }`}
                                style={{ width: `${focusedPct}%` }}
                              />
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              {[0, 25, 50, 75, 100].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => {
                                    updateMilestone(currentProject.id, focused.id, {
                                      progress: pct,
                                      status: pct === 100 ? "completed" : pct > 0 ? "in_progress" : "pending",
                                      completedDate: pct === 100 ? new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : undefined,
                                    });
                                    toast.success(`${focusedTitle} set to ${pct}%`);
                                  }}
                                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${focusedPct === pct
                                    ? "bg-blue-600 text-white border-blue-500"
                                    : "bg-[#191b27] text-zinc-400 border-[#262838] hover:text-white hover:border-zinc-500"
                                    }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Client-Visible Log Note */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <label className="text-zinc-200 font-semibold flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-blue-400" />
                                <span>Client-Visible Log Note</span>
                              </label>
                              <span className="text-[11px] text-emerald-400 font-medium">
                                Live sync enabled
                              </span>
                            </div>
                            <Textarea
                              value={stageNotes[focused.id] ?? (focused.notes || focused.description || "")}
                              onChange={(e) =>
                                setStageNotes((prev) => ({ ...prev, [focused.id]: e.target.value }))
                              }
                              placeholder="Write a clear update for your client (what was completed, what's next, or anything needed from them)..."
                              rows={4}
                              className="bg-[#13141d] border-[#262838] text-white text-xs sm:text-sm focus:border-blue-500 rounded-xl resize-y placeholder:text-zinc-500"
                            />
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[11px] text-zinc-500">
                                Shows instantly on the client's Stages &amp; Activity Log.
                              </span>
                              <Button
                                onClick={() => handleSaveStageNote(focused.id, focusedTitle)}
                                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold h-9 px-4 gap-1.5 shrink-0"
                              >
                                {savingStageId === focused.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                                    <span>Saved!</span>
                                  </>
                                ) : (
                                  <>
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Save Note</span>
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Right col: Deliverables Summary */}
                        <div className="p-4 rounded-xl bg-[#13141d] border border-[#1f202b] space-y-3 h-fit">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                              Deliverables
                            </span>
                            <span className="text-[10px] font-mono text-zinc-500">
                              {(focused.deliverables || []).length} items
                            </span>
                          </div>
                          {(focused.deliverables || []).length > 0 ? (
                            <ul className="space-y-2.5">
                              {(focused.deliverables || []).map((item, dIdx) => (
                                <li key={dIdx} className="flex items-start gap-2.5 text-xs text-zinc-300 leading-snug">
                                  <span
                                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isCompleted
                                      ? "bg-emerald-500/20 text-emerald-400"
                                      : isInProgress
                                        ? "border border-blue-400 text-blue-300 text-[9px] font-bold"
                                        : "border border-zinc-700"
                                      }`}
                                  >
                                    {isCompleted ? <Check className="w-2.5 h-2.5" /> : isInProgress ? dIdx + 1 : null}
                                  </span>
                                  <span className={isCompleted ? "line-through text-zinc-500" : ""}>{item}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-zinc-500">No deliverables listed for this stage.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: INVOICES & PAYMENTS MANAGER (INR) */}
          {/* ========================================================= */}
          {currentProject && activeAdminTab === "billing" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Milestone Invoices & Settlements (INR)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Create new milestone invoices, mark them as paid, or update due dates.
                  </p>
                </div>

                <Button
                  onClick={() => setIsAddInvoiceOpen(true)}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold h-8 px-3 gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Invoice</span>
                </Button>
              </div>

              <div className="bg-[#18181b] border border-[#27272a] rounded-xl overflow-hidden divide-y divide-[#27272a]">
                {(currentProject.payments || []).map((invoice) => {
                  const isPaid = invoice.status === "paid";

                  return (
                    <div
                      key={invoice.id}
                      className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono font-bold text-zinc-300">
                            {invoice.invoiceNumber}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded ${isPaid ? "bg-[#064e3b] text-emerald-300" : "bg-[#78350f] text-amber-300"
                              }`}
                          >
                            {isPaid ? "Settled (Paid)" : "Pending Payment"}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{invoice.milestoneTitle}</h4>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          Issued: {formatPortalDate(invoice.issueDate)} • Due: {formatPortalDate(invoice.dueDate)}
                          {invoice.paidDate && (
                            <span className="text-emerald-400 ml-2">
                              • Settled: {formatPortalDate(invoice.paidDate)}
                              {invoice.razorpayPaymentId ? ` (Ref: ${invoice.razorpayPaymentId})` : ""}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3 border-t md:border-t-0 pt-2 md:pt-0 border-[#27272a]">
                        <span className="text-base font-bold text-white">
                          {formatINR(invoice.amount)}
                        </span>

                        {/* Toggle Paid / Pending with UTR / Reference Capture (H-3) */}
                        <Button
                          size="sm"
                          onClick={() => {
                            if (isPaid) {
                              if (window.confirm(`Revert invoice #${invoice.invoiceNumber} to PENDING status?`)) {
                                updateInvoice(currentProject.id, invoice.id, {
                                  status: "pending",
                                  paidDate: undefined,
                                });
                                toast.info(`Invoice #${invoice.invoiceNumber} reverted to PENDING`);
                              }
                            } else {
                              setSelectedInvoiceForPayment(invoice);
                              setPaymentRefInput("");
                              setPaymentDateInput(new Date().toISOString().split("T")[0]);
                            }
                          }}
                          className={`text-xs h-8 px-3 font-semibold ${isPaid
                            ? "bg-[#27272a] hover:bg-[#3f3f46] text-zinc-300"
                            : "bg-[#064e3b] hover:bg-[#047857] text-white"
                            }`}
                        >
                          {isPaid ? "Mark as Pending" : "Mark as Paid ✓"}
                        </Button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditInvoice(invoice)}
                          title="Edit Invoice"
                          aria-label="Edit Invoice"
                          className="p-1.5 rounded hover:bg-[#27272a] text-zinc-400 hover:text-white"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete invoice #${invoice.invoiceNumber}?`)) {
                              deleteInvoice(currentProject.id, invoice.id);
                              toast.success(`Invoice #${invoice.invoiceNumber} deleted`);
                            }
                          }}
                          title="Delete Invoice"
                          aria-label="Delete Invoice"
                          className="p-1.5 rounded hover:bg-red-950 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB: REFERRALS & 5-CLIENT MILESTONE VETTING CONTROLS */}
          {/* ========================================================= */}
          {currentProject && activeAdminTab === "referrals" && (
            <div className="space-y-6">
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Gift className="w-4 h-4 text-amber-400" />
                    Referral Vetting & 5-Client Milestone Control
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Manage incoming client introductions for <strong className="text-white">{currentProject.company}</strong>. Once 5 referred clients have their requirements vetted and pay their project advance, the 20% discount coupon (<code className="text-amber-400">{currentProject.referrals?.unlockedCouponCode || "Locked until 5/5"}</code>) unlocks automatically for them.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${(currentProject.referrals?.verifiedClientsCount || 0) >= 5
                      ? "bg-emerald-950 text-emerald-300 border-emerald-800"
                      : "bg-[#27272a] text-amber-300 border-[#3f3f46]"
                      }`}
                  >
                    {(currentProject.referrals?.verifiedClientsCount || 0) >= 5
                      ? "20% VIP Coupon UNLOCKED"
                      : `${Math.max(0, 5 - (currentProject.referrals?.verifiedClientsCount || 0))} More Needed for 20% Unlock`}
                  </span>
                </div>
              </div>

              {/* Quick Status Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-[#18181b] border border-[#27272a] p-4 rounded-xl">
                  <span className="text-xs uppercase text-zinc-400 font-semibold block mb-1">
                    Verified Clients Count
                  </span>
                  <div className="text-2xl font-bold text-emerald-400">
                    {currentProject.referrals?.verifiedClientsCount || 0} / 5
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">Paid project advance</span>
                </div>

                <div className="bg-[#18181b] border border-[#27272a] p-4 rounded-xl">
                  <span className="text-xs uppercase text-zinc-400 font-semibold block mb-1">
                    Total Leads Submitted
                  </span>
                  <div className="text-2xl font-bold text-white">
                    {(currentProject.referrals?.history || []).length}
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">Introductions logged</span>
                </div>

                <div className="bg-[#18181b] border border-[#27272a] p-4 rounded-xl">
                  <span className="text-xs uppercase text-zinc-400 font-semibold block mb-1">
                    VIP Coupon Code
                  </span>
                  <div className="text-base font-mono font-bold text-amber-400 mt-1">
                    {currentProject.referrals?.unlockedCouponCode || "LOCKED (0/5)"}
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">20% Milestone Invoice Waiver</span>
                </div>

                <div className="bg-[#18181b] border border-[#27272a] p-4 rounded-xl">
                  <span className="text-xs uppercase text-zinc-400 font-semibold block mb-1">
                    Credits Credited (INR)
                  </span>
                  <div className="text-xl font-bold text-white">
                    {formatINR(currentProject.referrals?.totalEarnings || 0)}
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">Total referral rewards</span>
                </div>
              </div>

              {/* Vetting Queue Table */}
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl overflow-hidden">
                <div className="p-4 border-b border-[#27272a] flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Client Introductions & Vetting Pipeline
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      Review each company's project requirement, approve technical fit, and confirm advance payments.
                    </p>
                  </div>
                  <span className="text-xs text-zinc-400 font-semibold">
                    {(currentProject.referrals?.history || []).length} Leads
                  </span>
                </div>

                {(currentProject.referrals?.history || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-400">
                    No referrals submitted yet by this client.
                  </div>
                ) : (
                  <div className="divide-y divide-[#27272a]">
                    {(currentProject.referrals?.history || []).map((lead) => {
                      const isVerified = lead.status === "verified_client" || lead.status === "advance_paid";
                      const isVetted = lead.status === "requirement_verified";

                      return (
                        <div
                          key={lead.id}
                          className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#202024] transition-colors"
                        >
                          <div className="space-y-1.5 max-w-xl">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white">{lead.contactName}</span>
                              <span className="text-xs text-zinc-400">({lead.companyName})</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${isVerified
                                  ? "bg-[#064e3b] text-emerald-300"
                                  : isVetted
                                    ? "bg-[#1e3a8a] text-blue-300"
                                    : "bg-[#78350f] text-amber-300"
                                  }`}
                              >
                                {isVerified
                                  ? "Verified Client (Counts to 5X)"
                                  : isVetted
                                    ? "Requirement Vetted (SOW Stage)"
                                    : "Under Background Vetting"}
                              </span>
                            </div>

                            <div className="text-xs text-zinc-400">
                              <span>{lead.email}</span>
                              {lead.phone && <span> • {lead.phone}</span>}
                              <span> • Introduced on {lead.date}</span>
                            </div>

                            {lead.requirementBrief && (
                              <div className="bg-[#121316] p-2.5 rounded border border-[#27272a] text-xs text-zinc-300">
                                <strong className="text-zinc-200">Commercial Requirement Brief: </strong>
                                {lead.requirementBrief}
                              </div>
                            )}

                            {lead.advancePaidINR ? (
                              <div className="text-xs text-emerald-400 font-semibold">
                                Advance Deposit Received: {formatINR(lead.advancePaidINR)}
                              </div>
                            ) : null}
                          </div>

                          {/* Founder Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {lead.status === "under_vetting" && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  verifyReferralRequirement(currentProject.id, lead.id);
                                  toast.success(`Requirement for ${lead.companyName} vetted and approved!`);
                                }}
                                className="bg-[#1e3a8a] hover:bg-[#1d4ed8] text-white text-xs h-8 px-3 gap-1"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>1. Vet Requirement</span>
                              </Button>
                            )}

                            {!isVerified && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  const amountStr = prompt(`Enter advance deposit received in INR from ${lead.companyName}:`, "100000");
                                  if (amountStr !== null) {
                                    const amt = Number(amountStr) || 100000;
                                    confirmReferralAdvancePaid(currentProject.id, lead.id, amt);
                                    toast.success(`Advance payment of ${formatINR(amt)} confirmed for ${lead.companyName}! Client verified.`);
                                  }
                                }}
                                className="bg-[#064e3b] hover:bg-[#047857] text-white text-xs font-bold h-8 px-3 gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>2. Confirm Advance Paid (Mark Verified)</span>
                              </Button>
                            )}

                            {isVerified && (
                              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064e3b]/40 border border-emerald-800 text-emerald-300 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span>Verified Client (Counted Toward 4X)</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: LIVE DEPLOYMENT URLS MANAGER */}
          {/* ========================================================= */}
          {currentProject && activeAdminTab === "urls" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Live URLs & Environments
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Update staging links, production domains, and API specs shown to the client.
                  </p>
                </div>

                <Button
                  onClick={() => setIsAddUrlOpen(true)}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold h-8 px-3 gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Environment URL</span>
                </Button>
              </div>

              <div className="space-y-3">
                {(currentProject.liveUrls || []).map((url) => (
                  <div
                    key={url.id}
                    className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 w-full max-w-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{url.label}</span>
                        <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-[#27272a] text-zinc-400">
                          {url.type}
                        </span>
                      </div>

                      <Input
                        value={url.url}
                        onChange={(e) =>
                          updateLiveUrl(currentProject.id, url.id, { url: e.target.value })
                        }
                        className="bg-[#121316] border-[#27272a] text-white font-mono text-xs h-8"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={url.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded bg-[#27272a] hover:bg-[#3f3f46] text-zinc-300 text-xs flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Test URL</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirm("Delete this URL?")) {
                            deleteLiveUrl(currentProject.id, url.id);
                            toast.success("URL deleted");
                          }
                        }}
                        title="Delete Environment URL"
                        aria-label="Delete Environment URL"
                        className="p-2 rounded hover:bg-red-950 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: SPREADSHEETS TABLE VIEW & CSV SYNC (THE USER'S REQUEST) */}
          {/* ========================================================= */}
          {activeAdminTab === "spreadsheet" && (
            <div className="space-y-4">
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                      Google Sheets & Excel Spreadsheet Sync
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Manage all your projects and stages directly in a spreadsheet. Export to CSV, open in Google Sheets, or paste back to update live!
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => exportToSpreadsheetCSV()}
                      className="bg-[#064e3b] hover:bg-[#047857] text-white text-xs font-bold h-9 px-3 gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download CSV for Google Sheets</span>
                    </Button>

                    <Button
                      onClick={() => setIsImportCsvOpen(true)}
                      className="bg-[#27272a] hover:bg-[#3f3f46] text-white text-xs font-semibold h-9 px-3 gap-1.5 border border-[#3f3f46]"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import / Paste CSV</span>
                    </Button>
                  </div>
                </div>

                {/* Instructions Callout */}
                <div className="bg-[#121316] border border-[#27272a] p-3.5 rounded-lg text-xs text-zinc-300 space-y-1">
                  <strong>How to preserve and update via Spreadsheets:</strong>
                  <ol className="list-decimal pl-4 space-y-0.5 text-zinc-400 text-[11px]">
                    <li>Click <strong>"Download CSV for Google Sheets"</strong> to get your latest project roadmap and milestone data.</li>
                    <li>Import the CSV into Google Sheets or Excel to update stage progress % or due dates with your team.</li>
                    <li>Click <strong>"Import / Paste CSV"</strong> above to sync your spreadsheet changes back into this portal in 1 second.</li>
                  </ol>
                </div>
              </div>

              {/* In-App Live Spreadsheet Grid (Editable Table) */}
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl overflow-hidden">
                <div className="p-3.5 bg-[#121316] border-b border-[#27272a] flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-white">Live In-App Spreadsheet Grid ({spreadsheetRows.length} Rows)</span>
                  <span>Double-click or edit values and click "Save Row"</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#141417] text-zinc-400 border-b border-[#27272a] font-mono text-[11px]">
                        <th className="p-3">Project Title</th>
                        <th className="p-3">Company</th>
                        <th className="p-3">Client</th>
                        <th className="p-3">Stage / Milestone</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Progress %</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3">Total SOW (INR)</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272a]">
                      {spreadsheetRows.map((row, index) => (
                        <tr key={`${row.projectId}-${index}`} className="hover:bg-[#202024] transition-colors">
                          <td className="p-3 font-semibold text-white max-w-[180px] truncate">{row.projectTitle}</td>
                          <td className="p-3 text-zinc-300 max-w-[140px] truncate">{row.company}</td>
                          <td className="p-3 text-zinc-400">{row.clientName}</td>
                          <td className="p-3 text-zinc-200 font-medium max-w-[200px] truncate">{row.stageName}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${row.stageStatus === "completed"
                                ? "bg-[#064e3b] text-emerald-300"
                                : row.stageStatus === "in_progress"
                                  ? "bg-[#1e3a8a] text-blue-300"
                                  : "bg-[#27272a] text-zinc-400"
                                }`}
                            >
                              {row.stageStatus}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-zinc-300 font-bold">{row.stageProgress}%</td>
                          <td className="p-3 text-zinc-400">{row.stageDueDate}</td>
                          <td className="p-3 font-mono text-white">{formatINR(row.totalBudgetINR)}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedProjectId(row.projectId);
                                setActiveAdminTab("stages");
                                toast.info(`Switched to editor for ${row.projectTitle}`);
                              }}
                              className="px-2 py-1 rounded bg-[#27272a] hover:bg-[#3f3f46] text-white text-[11px] font-semibold"
                            >
                              Edit Stage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: SUPABASE CLOUD DATABASE & LIVE REALTIME SYNC */}
          {/* ========================================================= */}
          {activeAdminTab === "supabase" && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>Supabase Cloud PostgreSQL Database & Realtime Hub</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Connect your free Supabase project to enable centralized cloud storage, live cross-device client synchronization, and persistent PostgreSQL tables.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={async () => {
                      setIsSyncingSupabase(true);
                      const res = await syncSupabase();
                      setIsSyncingSupabase(false);
                      if (res.success) {
                        toast.success(res.message);
                      } else {
                        toast.error(res.message);
                      }
                    }}
                    disabled={isSyncingSupabase}
                    className="bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] text-white text-xs font-semibold h-8 px-3 gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-zinc-300 ${isSyncingSupabase ? "animate-spin" : ""}`} />
                    <span>Sync from Cloud</span>
                  </Button>

                  <Button
                    onClick={async () => {
                      setIsUploadingToSupabase(true);
                      const res = await uploadLocalToSupabase();
                      setIsUploadingToSupabase(false);
                      if (res.success) {
                        toast.success(res.message);
                      } else {
                        toast.error(res.message);
                      }
                    }}
                    disabled={isUploadingToSupabase}
                    className="bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold h-8 px-3 gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Local Data to Supabase</span>
                  </Button>

                  <Button
                    type="button"
                    onClick={handlePurgeDemoData}
                    disabled={isPurgingDemo}
                    className="bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-200 text-xs font-bold h-8 px-3 gap-1.5"
                  >
                    <Trash2 className={`w-3.5 h-3.5 ${isPurgingDemo ? "animate-spin" : ""}`} />
                    <span>Purge Mock Data</span>
                  </Button>
                </div>
              </div>

              {/* Connection Status Banner */}
              <div
                className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${supabaseStatus === "connected"
                  ? "bg-[#064e3b]/30 border-[#059669]/50 text-white"
                  : supabaseStatus === "connecting"
                    ? "bg-[#1e3a8a]/30 border-[#2563eb]/50 text-white"
                    : supabaseStatus === "error"
                      ? "bg-[#7f1d1d]/30 border-[#dc2626]/50 text-white"
                      : "bg-[#18181b] border-[#27272a] text-white"
                  }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${supabaseStatus === "connected"
                      ? "bg-[#059669] text-white"
                      : supabaseStatus === "connecting"
                        ? "bg-[#2563eb] text-white"
                        : supabaseStatus === "error"
                          ? "bg-[#dc2626] text-white"
                          : "bg-[#27272a] text-amber-400"
                      }`}
                  >
                    {supabaseStatus === "connected" ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : supabaseStatus === "connecting" ? (
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    ) : supabaseStatus === "error" ? (
                      <AlertCircle className="w-5 h-5" />
                    ) : (
                      <Database className="w-5 h-5" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white">
                        {supabaseStatus === "connected"
                          ? "Supabase PostgreSQL Database: CONNECTED & LIVE"
                          : supabaseStatus === "connecting"
                            ? "Testing Connection to Supabase..."
                            : supabaseStatus === "error"
                              ? "Connection Error (Check URL / Anon Key)"
                              : "Local Storage Mode (Standby for Supabase Connection)"}
                      </h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${supabaseStatus === "connected"
                          ? "bg-[#059669] text-white"
                          : supabaseStatus === "connecting"
                            ? "bg-[#2563eb] text-white"
                            : supabaseStatus === "error"
                              ? "bg-[#dc2626] text-white"
                              : "bg-[#27272a] text-zinc-300"
                          }`}
                      >
                        {supabaseStatus}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {supabaseStatus === "connected"
                        ? "Sprints, client stages, Indian payments, and live URLs automatically replicate to your Supabase PostgreSQL cluster with live WebSockets."
                        : "Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your deployment environment (.env / Vercel) to sync across all devices."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Environment-Managed Supabase Diagnostics (No Browser Credentials Override) */}
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Lock className="w-4 h-4 text-emerald-400" />
                      <span>Environment-Locked Supabase Configuration</span>
                    </h4>
                    <p className="text-xs text-zinc-400 mt-1">
                      Credentials are read exclusively from build/runtime environment variables (<code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>) in <code>.env</code> or Vercel Settings. Browser-side credential edits are disabled.
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${isSupabaseConfigured()
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                      }`}
                  >
                    {isSupabaseConfigured() ? "Env Vars Detected" : "Env Vars Missing"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    onClick={async () => {
                      setIsTestingSupabase(true);
                      const test = await testSupabaseConnection();
                      setIsTestingSupabase(false);
                      if (test.success) {
                        toast.success(test.message);
                        await syncSupabase();
                      } else {
                        toast.error(test.message);
                      }
                    }}
                    disabled={isTestingSupabase}
                    variant="outline"
                    className="bg-[#27272a] hover:bg-[#323238] border-[#3f3f46] text-white text-xs font-semibold h-9 px-4 gap-2"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isTestingSupabase ? "animate-spin" : ""}`} />
                    <span>{isTestingSupabase ? "Verifying..." : "Test Database Reachability & Sync"}</span>
                  </Button>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: CLIENT SUPPORT TICKETS & SLA */}
          {/* ========================================================= */}
          {activeAdminTab === "tickets" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Headphones className="w-5 h-5 text-blue-400 shrink-0" />
                    <span>Support Tickets & SLA Tracking</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Manage incoming client tickets, assign lead engineers, and respond with official updates.
                  </p>
                </div>

                {currentProject && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-zinc-400">Filter Status:</span>
                    <div className="inline-flex rounded-lg bg-[#18181b] border border-[#27272a] p-0.5 text-xs">
                      {(["all", "open", "in_progress", "resolved"] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setTicketFilterStatus(st)}
                          className={`px-2.5 py-1 rounded capitalize font-medium transition-colors ${ticketFilterStatus === st
                            ? "bg-[#2563eb] text-white"
                            : "text-zinc-400 hover:text-white"
                            }`}
                        >
                          {st.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {!currentProject ? (
                <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-8 text-center text-zinc-400 text-xs">
                  Please select or create a project above to inspect support tickets.
                </div>
              ) : (() => {
                const allTickets = currentProject.supportTickets || [];
                const filteredTickets = allTickets.filter((t) => {
                  if (ticketFilterStatus !== "all" && t.status !== ticketFilterStatus) return false;
                  if (ticketFilterPriority !== "all" && t.priority !== ticketFilterPriority) return false;
                  return true;
                });

                const openCount = allTickets.filter((t) => t.status === "open").length;
                const inProgCount = allTickets.filter((t) => t.status === "in_progress").length;
                const resolvedCount = allTickets.filter((t) => t.status === "resolved").length;

                return (
                  <div className="space-y-4">
                    {/* Stats Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-3.5">
                        <span className="text-[11px] text-zinc-400 block font-medium uppercase tracking-wider">Total Tickets</span>
                        <strong className="text-lg font-bold text-white mt-0.5 block">{allTickets.length}</strong>
                      </div>
                      <div className="bg-[#18181b] border border-amber-900/30 rounded-xl p-3.5">
                        <span className="text-[11px] text-amber-400 block font-medium uppercase tracking-wider">Awaiting Action</span>
                        <strong className="text-lg font-bold text-amber-300 mt-0.5 block">{openCount}</strong>
                      </div>
                      <div className="bg-[#18181b] border border-blue-900/30 rounded-xl p-3.5">
                        <span className="text-[11px] text-blue-400 block font-medium uppercase tracking-wider">In Progress</span>
                        <strong className="text-lg font-bold text-blue-300 mt-0.5 block">{inProgCount}</strong>
                      </div>
                      <div className="bg-[#18181b] border border-emerald-900/30 rounded-xl p-3.5">
                        <span className="text-[11px] text-emerald-400 block font-medium uppercase tracking-wider">Resolved</span>
                        <strong className="text-lg font-bold text-emerald-300 mt-0.5 block">{resolvedCount}</strong>
                      </div>
                    </div>

                    {/* Priority Filters */}
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <Filter className="w-3.5 h-3.5" />
                      <span>Priority:</span>
                      {(["all", "urgent", "high", "medium", "low"] as const).map((pr) => (
                        <button
                          key={pr}
                          onClick={() => setTicketFilterPriority(pr)}
                          className={`px-2 py-0.5 rounded text-[11px] capitalize transition-colors ${ticketFilterPriority === pr
                            ? "bg-zinc-200 text-zinc-900 font-bold"
                            : "bg-[#18181b] border border-[#27272a] text-zinc-400 hover:text-white"
                            }`}
                        >
                          {pr}
                        </button>
                      ))}
                    </div>

                    {filteredTickets.length === 0 ? (
                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-10 text-center space-y-2">
                        <LifeBuoy className="w-8 h-8 text-zinc-600 mx-auto" />
                        <h4 className="text-sm font-semibold text-white">No Tickets Match Filter</h4>
                        <p className="text-xs text-zinc-500 max-w-md mx-auto">
                          There are currently no tickets matching the selected filters. When clients submit tickets through their portal support tab, they will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredTickets.map((ticket) => {
                          const isResolved = ticket.status === "resolved";
                          return (
                            <div
                              key={ticket.id}
                              className={`bg-[#18181b] border rounded-xl p-4 sm:p-5 space-y-4 transition-all ${ticket.priority === "urgent" && !isResolved
                                ? "border-red-900/60 bg-red-950/10"
                                : "border-[#27272a]"
                                }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-[#27272a]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-white bg-[#27272a] px-2 py-0.5 rounded">
                                    {ticket.ticketNumber}
                                  </span>
                                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40">
                                    {ticket.category.replace(/_/g, " ")}
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${ticket.priority === "urgent"
                                      ? "bg-red-950 text-red-400 border border-red-800/50 animate-pulse"
                                      : ticket.priority === "high"
                                        ? "bg-amber-950 text-amber-400 border border-amber-800/50"
                                        : ticket.priority === "medium"
                                          ? "bg-blue-950 text-blue-400 border border-blue-800/50"
                                          : "bg-zinc-800 text-zinc-400"
                                      }`}
                                  >
                                    {ticket.priority} priority
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${ticket.status === "resolved"
                                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800/50"
                                      : ticket.status === "in_progress"
                                        ? "bg-blue-950 text-blue-400 border border-blue-800/50"
                                        : "bg-amber-950 text-amber-400 border border-amber-800/50"
                                      }`}
                                  >
                                    {ticket.status.replace(/_/g, " ")}
                                  </span>
                                </div>

                                <span className="text-[11px] text-zinc-500">
                                  Created: {ticket.createdAt || "Recently"}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-sm sm:text-base font-bold text-white">{ticket.title}</h4>
                                <p className="text-xs text-zinc-300 mt-1.5 p-3 rounded-lg bg-[#121316] border border-[#27272a]/60 leading-relaxed whitespace-pre-wrap">
                                  {ticket.description}
                                </p>

                                {/* Attached Client Screenshots & Environment Telemetry */}
                                {ticket.attachments && ticket.attachments.length > 0 && (
                                  <div className="mt-2.5 space-y-1.5">
                                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                                      Client Screenshots ({ticket.attachments.length})
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                      {ticket.attachments.map((att) => (
                                        <button
                                          key={att.id}
                                          type="button"
                                          onClick={() => setAdminPreviewAttachment(att)}
                                          className="group rounded-lg border border-[#27272a] hover:border-blue-500 overflow-hidden bg-[#121316] p-1 flex items-center gap-2 text-left transition-colors"
                                        >
                                          <img src={att.url} alt={att.name} className="w-10 h-10 rounded object-cover" />
                                          <div className="pr-2 text-[11px]">
                                            <div className="text-zinc-200 font-medium truncate max-w-[130px]">{att.name}</div>
                                            <div className="text-blue-400 text-[10px] group-hover:underline">Click to view ↗</div>
                                          </div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {ticket.deviceInfo && (
                                  <div className="mt-2 text-[11px] text-zinc-400 font-mono">
                                    Client Telemetry: {ticket.deviceInfo.os} • {ticket.deviceInfo.browser} • {ticket.deviceInfo.screen}
                                  </div>
                                )}
                              </div>

                              {/* Assignee & Status Quick Actions */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div>
                                  <Label className="text-[11px] text-zinc-400">Assigned Engineer</Label>
                                  <div className="flex gap-2 mt-1">
                                    <Input
                                      value={
                                        ticketAssignee[ticket.id] !== undefined
                                          ? ticketAssignee[ticket.id]
                                          : ticket.assignedEngineer || "OOMA Labs Support"
                                      }
                                      onChange={(e) =>
                                        setTicketAssignee((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                                      }
                                      className="bg-[#121316] border-[#27272a] text-white text-xs h-8"
                                      placeholder="Engineer name..."
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() =>
                                        handleUpdateTicketStatus(
                                          ticket.id,
                                          ticket.status,
                                          ticketAssignee[ticket.id]
                                        )
                                      }
                                      className="h-8 px-2.5 text-xs bg-[#27272a] hover:bg-[#3f3f46] text-white"
                                    >
                                      Save
                                    </Button>
                                  </div>
                                </div>

                                <div>
                                  <Label className="text-[11px] text-zinc-400">Status Quick Actions</Label>
                                  <div className="flex flex-wrap gap-1.5 mt-1">
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleUpdateTicketStatus(ticket.id, "open")}
                                      className={`h-8 px-2.5 text-[11px] font-bold ${ticket.status === "open"
                                        ? "bg-amber-600 text-white"
                                        : "bg-[#27272a] text-zinc-300 hover:text-white"
                                        }`}
                                    >
                                      Mark Open
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleUpdateTicketStatus(ticket.id, "in_progress")}
                                      className={`h-8 px-2.5 text-[11px] font-bold ${ticket.status === "in_progress"
                                        ? "bg-blue-600 text-white"
                                        : "bg-[#27272a] text-zinc-300 hover:text-white"
                                        }`}
                                    >
                                      In Progress
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleUpdateTicketStatus(ticket.id, "resolved")}
                                      className={`h-8 px-2.5 text-[11px] font-bold ${ticket.status === "resolved"
                                        ? "bg-emerald-600 text-white"
                                        : "bg-[#27272a] text-zinc-300 hover:text-white"
                                        }`}
                                    >
                                      Mark Resolved
                                    </Button>
                                  </div>
                                </div>
                              </div>

                              {/* Updates / Thread */}
                              {ticket.updates && ticket.updates.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-[#27272a]">
                                  <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                                    Conversation & Updates Thread ({ticket.updates.length})
                                  </span>
                                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                    {ticket.updates.map((up) => (
                                      <div
                                        key={up.id}
                                        className={`p-2.5 rounded-lg text-xs leading-relaxed ${up.sender.includes("Admin") || up.sender.includes("OOMA")
                                          ? "bg-blue-950/30 border border-blue-900/40 text-blue-200"
                                          : "bg-[#121316] border border-[#27272a] text-zinc-300"
                                          }`}
                                      >
                                        <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                                          <strong className="text-white font-semibold">{up.sender}</strong>
                                          <span>{up.time}</span>
                                        </div>
                                        <p>{up.message}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Reply Input */}
                              <div className="pt-2 border-t border-[#27272a] space-y-2">
                                <div className="flex gap-2">
                                  <Input
                                    value={ticketReplyText[ticket.id] || ""}
                                    onChange={(e) =>
                                      setTicketReplyText((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                                    }
                                    placeholder="Type official engineering support update or resolution for client..."
                                    className="bg-[#121316] border-[#27272a] text-white text-xs h-9 flex-1"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        handleAdminReplyTicket(ticket.id);
                                      }
                                    }}
                                  />
                                  <Button
                                    type="button"
                                    onClick={() => handleAdminReplyTicket(ticket.id)}
                                    className="h-9 px-3.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold gap-1.5"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Send Reply</span>
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: CLIENT ACTIVITY & BROADCAST */}
          {/* ========================================================= */}
          {activeAdminTab === "messages" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-400 shrink-0" />
                    <span>Client Activity & Announcement Stream</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Broadcast official progress updates, pin high-priority announcements, and moderate client discussion.
                  </p>
                </div>
              </div>

              {!currentProject ? (
                <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-8 text-center text-zinc-400 text-xs">
                  Please select or create a project above to view discussion stream.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Broadcast Composer */}
                  <form
                    onSubmit={handlePostAdminComment}
                    className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <WhatsAppAvatar
                        src={clientUser?.avatar}
                        alt={clientUser?.name || "OOMA Labs Team"}
                        sizeClassName="w-8 h-8"
                        className="border border-blue-500/40"
                      />
                      <div>
                        <h4 className="text-xs font-bold text-white">
                          {clientUser?.name || "OOMA Labs Team"}
                        </h4>
                        <span className="text-[10px] text-blue-400 font-medium">
                          Admin · Broadcasts live to client portal
                        </span>
                      </div>
                    </div>

                    {/* Quick Update Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: "Progress Update", text: "Quick update: we've made good progress on the current stage. Check your Stages tab for the latest notes." },
                        { label: "Need Your Input", text: "We need a quick confirmation from your side to move forward. Please reply here or on WhatsApp." },
                        { label: "Ready for Review", text: "This milestone is ready for your review! Take a look and share your feedback." },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setAdminCommentText(chip.text)}
                          className="px-2.5 py-1 rounded-full bg-[#121316] border border-[#27272a] hover:border-blue-500/50 text-[11px] font-medium text-zinc-300 hover:text-white transition-colors"
                        >
                          + {chip.label}
                        </button>
                      ))}
                    </div>

                    <Textarea
                      value={adminCommentText}
                      onChange={(e) => setAdminCommentText(e.target.value)}
                      placeholder="Broadcast an official engineering update, milestone delivery notice, or message to the client..."
                      className="bg-[#121316] border-[#27272a] text-white text-xs min-h-[80px]"
                    />

                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={adminCommentIsPinned}
                          onChange={(e) => setAdminCommentIsPinned(e.target.checked)}
                          className="rounded border-[#27272a] bg-[#121316] text-[#2563eb] focus:ring-0"
                        />
                        <Pin className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pin this message as Important Announcement</span>
                      </label>

                      <Button
                        type="submit"
                        className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 px-4 gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Broadcast to Client</span>
                      </Button>
                    </div>
                  </form>

                  {/* Comment Stream Filter + List */}
                  {(() => {
                    const comments = currentProject.comments || [];
                    const filtered = comments.filter((c) => {
                      if (messageFilter === "pinned") return c.isPinned;
                      if (messageFilter === "client") return c.authorRole === "client";
                      return true;
                    });
                    const sortedComments = [...filtered].sort((a, b) => {
                      if (a.isPinned && !b.isPinned) return -1;
                      if (!a.isPinned && b.isPinned) return 1;
                      return 0;
                    });

                    const clientCount = comments.filter((c) => c.authorRole === "client").length;
                    const pinnedCount = comments.filter((c) => c.isPinned).length;

                    const filterBar = (
                      <div className="flex items-center gap-1.5">
                        {[
                          { id: "all" as const, label: `All (${comments.length})` },
                          { id: "client" as const, label: `Client (${clientCount})` },
                          { id: "pinned" as const, label: `Pinned (${pinnedCount})` },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setMessageFilter(f.id)}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${messageFilter === f.id
                              ? "bg-blue-600 text-white border-blue-500"
                              : "bg-[#18181b] text-zinc-400 border-[#27272a] hover:text-white"
                              }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    );

                    if (sortedComments.length === 0) {
                      return (
                        <div className="space-y-3">
                          {comments.length > 0 && filterBar}
                          <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-8 text-center text-zinc-500 text-xs">
                            {messageFilter === "all"
                              ? "No messages in the project feed yet. Use the composer above to post your first update."
                              : `No ${messageFilter} messages yet.`}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        {filterBar}
                        {sortedComments.map((comment) => (
                          <div
                            key={comment.id}
                            className={`bg-[#18181b] border rounded-xl p-4 sm:p-5 space-y-3 ${comment.isPinned
                              ? "border-amber-500/50 bg-amber-950/10 shadow-sm"
                              : "border-[#27272a]"
                              }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <WhatsAppAvatar
                                  src={comment.authorAvatar}
                                  alt={comment.authorName}
                                  sizeClassName="w-8 h-8"
                                  className="border border-zinc-700 shrink-0"
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h5 className="text-xs font-bold text-white">{comment.authorName}</h5>
                                    <span
                                      className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${comment.authorRole === "lead_architect" || comment.authorRole === "engineer"
                                        ? "bg-blue-950 text-blue-400 border border-blue-800/40"
                                        : "bg-zinc-800 text-zinc-300"
                                        }`}
                                    >
                                      {comment.authorRole.replace(/_/g, " ")}
                                    </span>
                                    {comment.isPinned && (
                                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800/40 flex items-center gap-1">
                                        <Pin className="w-2.5 h-2.5" />
                                        <span>Pinned</span>
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-zinc-500">{comment.timestamp}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleTogglePinComment(comment.id)}
                                  title={comment.isPinned ? "Unpin message" : "Pin message"}
                                  className={`h-8 w-8 p-0 ${comment.isPinned ? "text-amber-400" : "text-zinc-500 hover:text-white"}`}
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteComment(comment.id)}
                                  title="Delete comment"
                                  className="h-8 w-8 p-0 text-zinc-500 hover:text-red-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>

                            <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap pl-10">
                              {comment.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 6: CLIENT RATINGS & REVIEWS / NPS */}
          {/* ========================================================= */}
          {activeAdminTab === "reviews" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>Client Ratings, Reviews & NPS</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Inspect client satisfaction metrics, 4-vector delivery performance, and written testimonials.
                  </p>
                </div>
              </div>

              {!currentProject ? (
                <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-8 text-center text-zinc-400 text-xs">
                  Please select or create a project above to inspect client ratings.
                </div>
              ) : (() => {
                const ratings = currentProject.ratings || [];
                const hasRatings = ratings.length > 0;
                const avgScore = hasRatings
                  ? (ratings.reduce((acc, r) => acc + (r.overallScore || 5), 0) / ratings.length).toFixed(1)
                  : "—";

                const recommendCount = ratings.filter((r) => r.clientRecommendation !== false).length;
                const npsPercent = hasRatings ? `${Math.round((recommendCount / ratings.length) * 100)}%` : "—";

                const avgEng = hasRatings
                  ? (ratings.reduce((acc, r) => acc + (r.categories?.engineeringQuality || 5), 0) / ratings.length).toFixed(1)
                  : "—";
                const avgComm = hasRatings
                  ? (ratings.reduce((acc, r) => acc + (r.categories?.communication || 5), 0) / ratings.length).toFixed(1)
                  : "—";
                const avgVel = hasRatings
                  ? (ratings.reduce((acc, r) => acc + (r.categories?.velocity || 5), 0) / ratings.length).toFixed(1)
                  : "—";
                const avgDesign = hasRatings
                  ? (ratings.reduce((acc, r) => acc + (r.categories?.uiUxDesign || 5), 0) / ratings.length).toFixed(1)
                  : "—";

                return (
                  <div className="space-y-4">
                    {!hasRatings && (
                      <div className="bg-[#18181b] border border-amber-500/20 rounded-xl p-6 text-center space-y-2">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto mb-1">
                          <Star className="w-5 h-5 text-amber-400" />
                        </div>
                        <h4 className="text-sm font-bold text-white">No Client Reviews Submitted Yet</h4>
                        <p className="text-xs text-zinc-400 max-w-md mx-auto">
                          There are currently 0 evaluations for <strong>"{currentProject.title}"</strong>.
                          When clients rate deliverables in their portal, real scores, vector breakdowns, and written feedback will display here.
                        </p>
                      </div>
                    )}

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                          <Star className="w-6 h-6 fill-amber-400" />
                        </div>
                        <div>
                          <span className="text-[11px] text-zinc-400 uppercase tracking-wider block font-medium">Average Overall Score</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-2xl font-bold text-white">{avgScore}</span>
                            <span className="text-xs text-zinc-400">/ 5.0</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                          <ThumbsUp className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[11px] text-zinc-400 uppercase tracking-wider block font-medium">Client Recommendation Rate</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-2xl font-bold text-emerald-400">{npsPercent}</span>
                            <span className="text-xs text-zinc-400">NPS score</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[11px] text-zinc-400 uppercase tracking-wider block font-medium">Total Evaluations</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-2xl font-bold text-white">{ratings.length}</span>
                            <span className="text-xs text-zinc-400">client review(s)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vector Performance Breakdown */}
                    <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 space-y-4">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        4-Vector Delivery Performance Radar
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-300 font-medium">Engineering & Code Quality</span>
                            <span className="text-white font-bold">{avgEng} / 5.0</span>
                          </div>
                          <div className="w-full bg-[#121316] rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{ width: `${hasRatings ? (Number(avgEng) / 5) * 100 : 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-300 font-medium">Communication & Transparency</span>
                            <span className="text-white font-bold">{avgComm} / 5.0</span>
                          </div>
                          <div className="w-full bg-[#121316] rounded-full h-2">
                            <div
                              className="bg-emerald-500 h-2 rounded-full"
                              style={{ width: `${hasRatings ? (Number(avgComm) / 5) * 100 : 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-300 font-medium">Delivery Speed</span>
                            <span className="text-white font-bold">{avgVel} / 5.0</span>
                          </div>
                          <div className="w-full bg-[#121316] rounded-full h-2">
                            <div
                              className="bg-purple-500 h-2 rounded-full"
                              style={{ width: `${hasRatings ? (Number(avgVel) / 5) * 100 : 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="text-zinc-300 font-medium">UI/UX & Design Precision</span>
                            <span className="text-white font-bold">{avgDesign} / 5.0</span>
                          </div>
                          <div className="w-full bg-[#121316] rounded-full h-2">
                            <div
                              className="bg-amber-500 h-2 rounded-full"
                              style={{ width: `${hasRatings ? (Number(avgDesign) / 5) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Reviews List */}
                    {ratings.length === 0 ? (
                      <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-8 text-center text-zinc-500 text-xs">
                        No ratings submitted yet for this project. Once the client evaluates milestone deliverables in their portal, their review will appear here.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {ratings.map((rating) => (
                          <div
                            key={rating.id}
                            className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-[#27272a] text-zinc-300 flex items-center justify-center font-bold text-xs shrink-0">
                                  {rating.authorName?.charAt(0) || "C"}
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-white">{rating.authorName}</h5>
                                  <span className="text-[11px] text-zinc-500">{rating.submittedAt || "Recently"}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-0.5 text-amber-400">
                                  {[1, 2, 3, 4, 5].slice(0, Math.max(1, Math.min(5, Math.round(Number(rating.overallScore) || 5)))).map((_, i) => (
                                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                  ))}
                                </div>
                                {rating.clientRecommendation !== false && (
                                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Recommends OOMA Labs</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className="text-xs text-zinc-300 leading-relaxed italic bg-[#121316] p-3 rounded-lg border border-[#27272a]/60">
                              "{rating.feedbackText}"
                            </p>

                            <div className="flex flex-wrap gap-2 text-[10px] text-zinc-400 pt-1">
                              <span className="px-2 py-0.5 rounded bg-[#27272a]">
                                Engineering: <strong>{rating.categories?.engineeringQuality || 5}/5</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#27272a]">
                                Communication: <strong>{rating.categories?.communication || 5}/5</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#27272a]">
                                Velocity: <strong>{rating.categories?.velocity || 5}/5</strong>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#27272a]">
                                UI/UX: <strong>{rating.categories?.uiUxDesign || 5}/5</strong>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 7: QUOTATIONS & LEADS PIPELINE */}
          {/* ========================================================= */}
          {activeAdminTab === "quotations" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Inbox className="w-5 h-5 text-blue-400 shrink-0" />
                    <span>Prospective Client Quotations & Lead Pipeline</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Inquiries from the Free Quotation Calculator and AI Quote Widget. Convert qualified leads into active projects with 1 click.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setIsNewProjectModalOpen(true)}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 px-3.5 gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Onboard New Client</span>
                  </Button>
                </div>
              </div>

              {/* Inquiries List */}
              {quotationLeads.length === 0 ? (
                <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-10 text-center space-y-2">
                  <Inbox className="w-8 h-8 text-zinc-600 mx-auto" />
                  <h4 className="text-sm font-semibold text-white">No Quotation Inquiries Yet</h4>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto">
                    When potential clients request estimates or submit system specs via the website, their details appear here for immediate follow-up.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotationLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-[#18181b] border border-[#27272a] rounded-xl p-4 sm:p-5 space-y-3.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-[#27272a]">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white">{lead.contactName}</h4>
                            <span className="text-xs text-zinc-400 font-medium">({lead.companyName})</span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${lead.status === "converted"
                                ? "bg-emerald-950 text-emerald-400 border border-emerald-800/40"
                                : lead.status === "contacted"
                                  ? "bg-blue-950 text-blue-400 border border-blue-800/40"
                                  : "bg-amber-950 text-amber-400 border border-amber-800/40"
                                }`}
                            >
                              {(lead.status || "pending_review").replace(/_/g, " ")}
                            </span>
                          </div>
                          <span className="text-[11px] text-zinc-500">
                            Submitted: {new Date(lead.submittedAt || Date.now()).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleConvertQuotation(lead)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-8 px-3 gap-1.5 shadow-sm"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>1-Click Onboard Project</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteQuotation(lead.id)}
                            className="h-8 w-8 p-0 text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div className="p-2.5 rounded-lg bg-[#121316] border border-[#27272a]">
                          <span className="text-[10px] uppercase font-bold text-zinc-500 block">Contact Info</span>
                          <div className="mt-1 space-y-0.5 text-zinc-200">
                            <a href={`mailto:${lead.email}`} className="text-blue-400 hover:underline block truncate">
                              {lead.email}
                            </a>
                            <span className="block">{lead.phone}</span>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-[#121316] border border-[#27272a]">
                          <span className="text-[10px] uppercase font-bold text-zinc-500 block">Category</span>
                          <span className="font-semibold text-white block mt-1 truncate">
                            {lead.projectCategory || "Custom Intelligent System"}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-[#121316] border border-[#27272a]">
                          <span className="text-[10px] uppercase font-bold text-zinc-500 block">Budget Tier</span>
                          <span className="font-bold text-emerald-400 block mt-1">
                            {lead.budgetRange || "₹5,00,000 - ₹10,00,000"}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-[#121316] border border-[#27272a]">
                          <span className="text-[10px] uppercase font-bold text-zinc-500 block">Target Timeline</span>
                          <span className="font-medium text-zinc-300 block mt-1">
                            {lead.timeline || "4-6 Weeks"}
                          </span>
                        </div>
                      </div>

                      {lead.requirementScope && (
                        <div className="p-3 rounded-lg bg-[#121316] border border-[#27272a] text-xs text-zinc-300 leading-relaxed">
                          <strong className="text-white block mb-1">Requirement Scope:</strong>
                          {lead.requirementScope}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1 text-xs text-zinc-400">
                        <span>Status:</span>
                        {(["pending_review", "contacted", "converted"] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() => handleUpdateQuotationStatus(lead.id, st)}
                            className={`px-2 py-0.5 rounded text-[11px] capitalize transition-colors ${lead.status === st
                              ? "bg-zinc-200 text-zinc-900 font-bold"
                              : "bg-[#27272a] text-zinc-300 hover:text-white"
                              }`}
                          >
                            {st.replace(/_/g, " ")}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 8: PROJECT SETTINGS & LEAD ARCHITECT */}
          {/* ========================================================= */}
          {currentProject && activeAdminTab === "settings" && (() => {
            const currentClient = (availableClients || []).find((c) => c.id === currentProject.clientId);
            return (
              <div className="space-y-5">
                {/* Client & Onboarding Details Card */}
                <div className="bg-[#0e1017] border border-[#25283a] rounded-2xl shadow-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#1c1f2e]">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Client &amp; Onboarding Details</span>
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Saved from client account setup and Step 2 onboarding for this project.
                    </p>
                  </div>
                  <div className="p-5 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Full Name</span>
                        <span className="text-white font-semibold">{currentClient?.name || "—"}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Company</span>
                        <span className="text-white font-semibold">{currentClient?.company || currentProject.company || "—"}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Email</span>
                        {currentClient?.email ? (
                          <a href={`mailto:${currentClient.email}`} className="text-blue-400 hover:underline font-medium break-all">
                            {currentClient.email}
                          </a>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Phone / WhatsApp</span>
                        {currentClient?.phone ? (
                          <a href={`tel:${currentClient.phone.replace(/\s+/g, "")}`} className="text-emerald-400 hover:underline font-mono font-semibold">
                            {currentClient.phone}
                          </a>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Target Timeline</span>
                        <span className="text-zinc-200 font-medium">{currentProject.targetLaunchDate || "—"}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Permanent Referral Code</span>
                        <span className="text-amber-300 font-mono font-bold">{currentProject.referrals?.referralCode || "—"}</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#131622] border border-[#222536]">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block mb-1">Onboarding Notes / Scope / Category / Budget</span>
                      <p className="text-zinc-200 whitespace-pre-wrap leading-relaxed">{currentProject.summary || "—"}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Settings className="w-5 h-5 text-blue-400 shrink-0" />
                      <span>Project Configuration & Dedicated Lead Architect</span>
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Configure project metadata, tier, delivery dates, and assign the Dedicated Lead Architect.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveProjectSettings} className="space-y-5">
                  {/* Card 1: Project Metadata */}
                  <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 sm:p-6 space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Building className="w-4 h-4 text-blue-400" />
                      <span>Project Scope & Metadata</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-zinc-300">Project Title *</Label>
                        <Input
                          value={settingsTitle}
                          onChange={(e) => setSettingsTitle(e.target.value)}
                          required
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Client Organization / Company *</Label>
                        <Input
                          value={settingsCompany}
                          onChange={(e) => setSettingsCompany(e.target.value)}
                          required
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-zinc-300">Project Summary / Scope Overview</Label>
                      <Textarea
                        value={settingsSummary}
                        onChange={(e) => setSettingsSummary(e.target.value)}
                        rows={3}
                        className="bg-[#121316] border-[#27272a] text-white text-xs mt-1"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label className="text-xs text-zinc-300">Engineering Tier</Label>
                        <Select
                          value={settingsTier}
                          onValueChange={(val) => setSettingsTier(val as ClientProject["tier"])}
                        >
                          <SelectTrigger className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#18181b] border-[#27272a] text-white">
                            <SelectItem value="Strategic Engineering">Strategic Engineering</SelectItem>
                            <SelectItem value="Enterprise AI Suite">Enterprise AI Suite</SelectItem>
                            <SelectItem value="Cloud System">Cloud System</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Lifecycle Status</Label>
                        <Select
                          value={settingsStatus}
                          onValueChange={(val) => setSettingsStatus(val as ClientProject["status"])}
                        >
                          <SelectTrigger className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#18181b] border-[#27272a] text-white">
                            <SelectItem value="in_development">In Development</SelectItem>
                            <SelectItem value="in_testing">In QA / Testing</SelectItem>
                            <SelectItem value="live_deployed">Live Deployed</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="paused">Paused</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Start Date</Label>
                        <Input
                          value={settingsStartDate}
                          onChange={(e) => setSettingsStartDate(e.target.value)}
                          placeholder="e.g. Jan 15, 2026"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Target Launch Date</Label>
                        <Input
                          value={settingsTargetDate}
                          onChange={(e) => setSettingsTargetDate(e.target.value)}
                          placeholder="e.g. Mar 30, 2026"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-zinc-300">Tech Stack Tags (comma separated)</Label>
                      <Input
                        value={settingsTechStack}
                        onChange={(e) => setSettingsTechStack(e.target.value)}
                        placeholder="React, TypeScript, Node.js, PostgreSQL, TailwindCSS"
                        className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                      />
                    </div>
                  </div>

                  {/* Card 2: Dedicated Lead Architect */}
                  <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-5 sm:p-6 space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <User className="w-4 h-4 text-emerald-400" />
                      <span>Dedicated Lead Systems Architect (OOMA Labs)</span>
                    </h4>
                    <p className="text-xs text-zinc-400">
                      This architect is presented to the client as their primary contact, with direct WhatsApp hotline and SLA commitment.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-zinc-300">Architect Full Name</Label>
                        <Input
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          required
                          placeholder="OOMA Labs Team"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Official Designation</Label>
                        <Input
                          value={leadRole}
                          onChange={(e) => setLeadRole(e.target.value)}
                          required
                          placeholder="Lead Systems Architect (OOMA Labs Hyderabad)"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-zinc-300">Email Address</Label>
                        <Input
                          value={leadEmail}
                          onChange={(e) => setLeadEmail(e.target.value)}
                          placeholder="lead@company.com"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">WhatsApp Hotline / Phone</Label>
                        <Input
                          value={leadPhone}
                          onChange={(e) => setLeadPhone(e.target.value)}
                          placeholder="+91 9492827058"
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-zinc-300">Avatar Image URL</Label>
                        <Input
                          value={leadAvatar}
                          onChange={(e) => setLeadAvatar(e.target.value)}
                          placeholder="https://..."
                          className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to permanently delete "${currentProject.title}" (${currentProject.company})? This action cannot be undone.`)) {
                          handleDeleteCurrentProject();
                        }
                      }}
                      className="bg-red-950/20 hover:bg-red-950/50 text-red-400 border border-red-800/40 text-xs font-bold h-9 gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Project...</span>
                    </Button>

                    <Button
                      type="submit"
                      className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 px-6 gap-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save Project & Architect Settings</span>
                    </Button>
                  </div>
                </form>
              </div>
            );
          })()}
        </main>
      </div>

      {/* ========================================================= */}
      {/* MODAL: ONBOARD NEW CLIENT & PROJECT */}
      {/* ========================================================= */}
      <Dialog open={isNewProjectModalOpen} onOpenChange={setIsNewProjectModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-xl bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl font-bold text-white">
              Onboard New Client & Create Project
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              When a new client signs up, create their project here. They will immediately see this when logging in.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateProject} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-300">Client Contact Person Name *</Label>
                <Input
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Client full name"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">Client Work Email *</Label>
                <Input
                  type="email"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  placeholder="client@company.com"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-300">Company / Organization *</Label>
                <Input
                  value={newClientCompany}
                  onChange={(e) => setNewClientCompany(e.target.value)}
                  placeholder="e.g. Singhania Express Cargo Pvt Ltd"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">Phone / WhatsApp</Label>
                <Input
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="+91 94928 27058"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Project Title *</Label>
              <Input
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                placeholder="e.g. Warehouse Inventory & Cold Storage Tracking Platform"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Project Scope Summary</Label>
              <Textarea
                value={newProjectSummary}
                onChange={(e) => setNewProjectSummary(e.target.value)}
                placeholder="Briefly describe the deliverables, architecture, and objectives..."
                rows={2}
                className="bg-[#121316] border-[#27272a] text-white text-xs mt-1 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-300">Target Launch Date</Label>
                <Input
                  value={newLaunchDate}
                  onChange={(e) => setNewLaunchDate(e.target.value)}
                  placeholder="e.g. June 15, 2025"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">Tech Stack (comma separated)</Label>
                <Input
                  value={newTechStack}
                  onChange={(e) => setNewTechStack(e.target.value)}
                  placeholder="React, Node.js, PostgreSQL"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewProjectModalOpen(false)}
                className="flex-1 bg-[#27272a] hover:bg-[#3f3f46] text-white text-xs h-10 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreatingProject}
                className="flex-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs h-10 disabled:opacity-60"
              >
                {isCreatingProject ? "Creating Workspace..." : "Create Client & Launch Portal"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: ADD PIPELINE PHASE */}
      {/* ========================================================= */}
      <Dialog open={isAddMilestoneOpen} onOpenChange={setIsAddMilestoneOpen}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white">Add New Pipeline Phase</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddMilestoneSubmit} className="space-y-3 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Phase Title</Label>
              <Input
                value={newStageTitle}
                onChange={(e) => setNewStageTitle(e.target.value)}
                placeholder="e.g. Phase 07: Mobile App Expansion & API Scale"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Description</Label>
              <Textarea
                value={newStageDesc}
                onChange={(e) => setNewStageDesc(e.target.value)}
                placeholder="Scope details and acceptance criteria..."
                rows={3}
                className="bg-[#121316] border-[#27272a] text-white text-xs mt-1 resize-none"
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Due Date</Label>
              <Input
                value={newStageDueDate}
                onChange={(e) => setNewStageDueDate(e.target.value)}
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddMilestoneOpen(false)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#2563eb] text-white text-xs font-bold h-9">
                Save Stage
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: ADD MILESTONE INVOICE (INR) */}
      {/* ========================================================= */}
      <Dialog open={isAddInvoiceOpen} onOpenChange={setIsAddInvoiceOpen}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white">Issue Milestone Invoice (INR)</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddInvoiceSubmit} className="space-y-3 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Milestone Title</Label>
              <Input
                value={newInvTitle}
                onChange={(e) => setNewInvTitle(e.target.value)}
                placeholder="e.g. Milestone 4: Production Deployment & QA"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Amount (INR / ₹)</Label>
              <Input
                type="number"
                value={newInvAmount}
                onChange={(e) => setNewInvAmount(e.target.value)}
                placeholder="e.g. 75000"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Due Date</Label>
              <Input
                type="date"
                value={newInvDueDate}
                onChange={(e) => setNewInvDueDate(e.target.value)}
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddInvoiceOpen(false)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#2563eb] text-white text-xs font-bold h-9">
                Generate Invoice
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: EDIT MILESTONE INVOICE (INR) */}
      {/* ========================================================= */}
      <Dialog open={!!editingInvoice} onOpenChange={(open) => !open && setEditingInvoice(null)}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Edit className="w-4 h-4 text-blue-400" />
              <span>Edit Invoice #{editingInvoice?.invoiceNumber}</span>
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Update milestone details, amount, due date, or GST SAC code. Changes sync live to the client portal.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditInvoiceSubmit} className="space-y-3 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Milestone Title</Label>
              <Input
                value={editInvTitle}
                onChange={(e) => setEditInvTitle(e.target.value)}
                placeholder="e.g. Milestone 2: Backend & API Integration"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-300">Amount (INR / ₹)</Label>
                <Input
                  type="number"
                  min={1}
                  step="any"
                  value={editInvAmount}
                  onChange={(e) => setEditInvAmount(e.target.value)}
                  placeholder="e.g. 75000"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-xs text-zinc-300">GST SAC Code</Label>
                <Input
                  value={editInvGstSac}
                  onChange={(e) => setEditInvGstSac(e.target.value)}
                  placeholder="998314"
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Due Date</Label>
              <Input
                type="text"
                value={editInvDueDate}
                onChange={(e) => setEditInvDueDate(e.target.value)}
                placeholder="e.g. 2026-01-15 or Jan 15, 2026"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingInvoice(null)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold h-9 gap-1.5">
                <Save className="w-3.5 h-3.5" />
                <span>Save Invoice</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: MARK AS PAID CONFIRMATION & UTR CAPTURE (H-3) */}
      {/* ========================================================= */}
      <Dialog open={!!selectedInvoiceForPayment} onOpenChange={(open) => !open && setSelectedInvoiceForPayment(null)}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>Record Payment Settlement</span>
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Confirm bank settlement for Invoice #{selectedInvoiceForPayment?.invoiceNumber} ({formatINR(selectedInvoiceForPayment?.amount || 0)})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmMarkAsPaid} className="space-y-3.5 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Bank Reference / UTR / Transaction ID *</Label>
              <Input
                value={paymentRefInput}
                onChange={(e) => setPaymentRefInput(e.target.value)}
                placeholder="e.g. AXIS9921004 or UTR-829104"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1 font-mono"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-zinc-300">Payment Method</Label>
                <select
                  value={paymentMethodInput}
                  onChange={(e) => setPaymentMethodInput(e.target.value)}
                  className="bg-[#121316] border border-[#27272a] rounded-md text-white text-xs h-9 px-2.5 mt-1 w-full outline-none"
                >
                  <option value="NEFT / RTGS">NEFT / RTGS</option>
                  <option value="UPI">UPI / QR</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Debit / Credit Card">Debit / Credit Card</option>
                  <option value="Corporate Cheque">Corporate Cheque</option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-zinc-300">Settlement Date</Label>
                <Input
                  type="date"
                  value={paymentDateInput}
                  onChange={(e) => setPaymentDateInput(e.target.value)}
                  className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                  required
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedInvoiceForPayment(null)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 gap-1.5">
                <Check className="w-4 h-4" />
                <span>Confirm & Mark Paid</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: ADD LIVE URL */}
      {/* ========================================================= */}
      <Dialog open={isAddUrlOpen} onOpenChange={setIsAddUrlOpen}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white">Add Live Deployment URL</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddUrlSubmit} className="space-y-3 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Label</Label>
              <Input
                value={newUrlLabel}
                onChange={(e) => setNewUrlLabel(e.target.value)}
                placeholder="e.g. Staging V2 Preview"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">URL</Label>
              <Input
                value={newUrlAddress}
                onChange={(e) => setNewUrlAddress(e.target.value)}
                placeholder="https://app.clientdomain.com"
                className="bg-[#121316] border-[#27272a] text-white text-xs h-9 mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Environment Type</Label>
              <Select value={newUrlType} onValueChange={(val: "production" | "staging" | "design" | "api_docs") => setNewUrlType(val)}>
                <SelectTrigger className="bg-[#121316] border-[#27272a] text-xs h-9 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#18181b] border-[#27272a] text-white">
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="design">Figma Design</SelectItem>
                  <SelectItem value="api_docs">API Docs</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddUrlOpen(false)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[#2563eb] text-white text-xs font-bold h-9">
                Save URL
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: SPREADSHEET CSV IMPORT */}
      {/* ========================================================= */}
      <Dialog open={isImportCsvOpen} onOpenChange={setIsImportCsvOpen}>
        <DialogContent className="w-[95vw] sm:max-w-lg bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white">
              Import from Spreadsheet CSV
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Upload a .csv file exported from Google Sheets or Excel, or paste the CSV rows directly.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-xs text-zinc-300">Upload CSV File</Label>
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="bg-[#121316] border-[#27272a] text-white text-xs h-10 mt-1 cursor-pointer"
              />
            </div>

            <div>
              <Label className="text-xs text-zinc-300">Or Paste CSV Text</Label>
              <Textarea
                value={pastedCsvText}
                onChange={(e) => setPastedCsvText(e.target.value)}
                placeholder="Paste CSV rows here..."
                rows={6}
                className="bg-[#121316] border-[#27272a] text-white font-mono text-xs mt-1 resize-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setIsImportCsvOpen(false)}
                className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
              >
                Cancel
              </Button>
              <Button
                onClick={handleImportCSV}
                className="flex-1 bg-[#064e3b] hover:bg-[#047857] text-white text-xs font-bold h-9"
              >
                Apply Spreadsheet Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* MODAL: DELETE PROJECT CONFIRMATION */}
      {/* ========================================================= */}
      <Dialog open={isDeleteProjectOpen} onOpenChange={setIsDeleteProjectOpen}>
        <DialogContent className="w-[95vw] sm:max-w-md bg-[#18181b] border border-[#27272a] text-white rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>Delete Client Project</span>
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs pt-1">
              Are you sure you want to permanently delete <strong>"{currentProject?.title}"</strong>?
              This will remove all associated milestones, invoices, and live URLs from the production database.
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteProjectOpen(false)}
              className="flex-1 bg-[#27272a] text-white text-xs h-9 border-[#3f3f46]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDeleteCurrentProject}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold h-9"
            >
              Confirm Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox for inspecting client ticket screenshots */}
      <PortalImageLightbox
        attachment={adminPreviewAttachment}
        onClose={() => setAdminPreviewAttachment(null)}
      />

    </div>
  );
};

export default PortalAdminManager;
