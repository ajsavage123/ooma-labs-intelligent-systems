import React, { useState, useMemo, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useClientPortal, formatINR, CANONICAL_6_STAGES } from "../../context/ClientPortalContext";
import { ClientPayment, ProjectMilestone } from "../../types";
import {
  Home,
  Layers,
  CreditCard,
  Gift,
  Bell,
  Menu,
  ChevronRight,
  ChevronDown,
  Copy,
  Check,
  CheckCircle2,
  CheckCheck,
  Globe,
  MessageSquare,
  Share2,
  ShieldCheck,
  Calendar,
  Users,
  Headphones,
  Info,
  FileText,
  Bot,
  Send,
  Building,
  LogOut,
  Sparkles,
  ExternalLink,
  PhoneCall,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { OomaLogo } from "../OomaLogo";
import { WhatsAppAvatar } from "./WhatsAppAvatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PortalVipCard } from "./PortalVipCard";
import { AppleFitnessSharingView } from "./AppleFitnessSharingView";
import { OomaCardShowcaseView } from "./OomaCardShowcaseView";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type MobileTabKey = "home" | "stages" | "billing" | "rewards" | "hub";

interface PortalMobileViewProps {
  initialTab?: MobileTabKey;
  onOpenPayModal?: (payment: ClientPayment, initialMethod?: "upi" | "netbanking" | "neft" | "card") => void;
  onOpenRatingModal?: () => void;
  onOpenTicketModal?: () => void;
}

export const PortalMobileView: React.FC<PortalMobileViewProps> = ({
  initialTab = "home",
  onOpenPayModal,
  onOpenRatingModal,
  onOpenTicketModal,
}) => {
  const {
    clientUser,
    activeProject,
    projects,
    userProjects,
    selectProject,
    logoutClient,
    payInvoice,
    addProjectComment,
  } = useClientPortal();

  // Client-isolated projects: never show other companies' projects to this client
  const clientRelatedProjects = useMemo(() => {
    if (clientUser?.portalRole === "admin") return projects;
    if (userProjects && userProjects.length > 0) return userProjects;
    return activeProject ? [activeProject] : [];
  }, [clientUser, projects, userProjects, activeProject]);

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromQuery = (searchParams.get("tab") as MobileTabKey) || initialTab;

  // Tab navigation state
  const [activeTab, setActiveTabState] = useState<MobileTabKey>(
    ["home", "stages", "billing", "rewards", "hub"].includes(tabFromQuery) ? tabFromQuery : "home"
  );

  useEffect(() => {
    const qTab = searchParams.get("tab") as MobileTabKey;
    if (qTab && ["home", "stages", "billing", "rewards", "hub"].includes(qTab) && qTab !== activeTab) {
      setActiveTabState(qTab);
    }
    const qView = searchParams.get("view");
    if (qView === "invite" || qView === "card") {
      setRewardsSubView(qView);
    }
  }, [searchParams, activeTab]);

  const setActiveTab = React.useCallback((tab: MobileTabKey) => {
    setActiveTabState(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      return next;
    });
  }, [setSearchParams]);

  const [billingSubTab, setBillingSubTab] = useState<"invoices" | "payments" | "documents">("invoices");

  // Interactive drawers and dialogs
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [engineeringLogOpen, setEngineeringLogOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [teamDiscussionOpen, setTeamDiscussionOpen] = useState(false);
  const [discussionInput, setDiscussionInput] = useState("");
  const [isPostingDiscussion, setIsPostingDiscussion] = useState(false);

  // Rewards Modals (H-7)
  const [isRewardsHowModalOpen, setIsRewardsHowModalOpen] = useState(false);
  const [isRewardsTermsModalOpen, setIsRewardsTermsModalOpen] = useState(false);

  // Rewards Subview: "card" (Showcase 1:1 with inspiration image) or "invite" (Refer Your Friends)
  const viewFromQuery = searchParams.get("view");
  const [rewardsSubView, setRewardsSubView] = useState<"card" | "invite">(
    viewFromQuery === "invite" ? "invite" : "card"
  );

  const handleSetRewardsSubView = (subView: "card" | "invite") => {
    setRewardsSubView(subView);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", "rewards");
      next.set("view", subView);
      return next;
    });
  };

  // Copy states
  const [copiedGst, setCopiedGst] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCodeOnly, setCopiedCodeOnly] = useState(false);

  // P2-2: Robust safe copy to clipboard with fallback
  const safeCopyToClipboard = async (text: string, successMessage?: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (e) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (fallbackErr) {
        toast.error("Could not copy to clipboard. Please copy manually.");
        return false;
      }
    }
  };

  // Dynamic calculations from activeProject
  const milestones = activeProject.milestones || [];
  const completedMilestones = milestones.filter((m) => m.status === "completed").length;
  const totalMilestones = milestones.length || 6;
  const overallProgress = activeProject.overallProgress ?? 82;

  // Find active / in-progress stage dynamically
  const inProgressIdx = milestones.findIndex((m) => m.status === "in_progress");
  const currentStageIdx = inProgressIdx !== -1 ? inProgressIdx : Math.min(completedMilestones, totalMilestones - 1);
  const currentStage: ProjectMilestone | undefined = milestones[currentStageIdx] || milestones[0];
  const canonicalFallback = CANONICAL_6_STAGES[currentStageIdx] || CANONICAL_6_STAGES[0];
  const currentStageName = currentStage?.title
    ? currentStage.title.replace(/^\d+\.\s*/, "")
    : canonicalFallback.title.replace(/^\d+\.\s*/, "");
  const currentStageProgress = currentStage?.progress ?? (currentStage?.status === "completed" ? 100 : 40);
  const currentStageNote = currentStage?.notes || currentStage?.description || canonicalFallback.defaultNotes;
  const rawTarget = currentStage?.dueDate || activeProject.targetLaunchDate || "In Schedule";
  const currentStageTarget = rawTarget.replace(/^(Target:\s*)+/i, "");

  // Financial calculations from activeProject.payments dynamically (H-1)
  const payments = useMemo(() => activeProject.payments || [], [activeProject.payments]);
  const totalContract = useMemo(
    () => payments.reduce((acc, p) => acc + (p.amount || 0), 0),
    [payments]
  );
  const totalPaid = useMemo(
    () => payments.filter((p) => p.status === "paid").reduce((acc, p) => acc + (p.amount || 0), 0),
    [payments]
  );
  const pendingPayments = useMemo(
    () => payments.filter((p) => p.status !== "paid"),
    [payments]
  );
  const totalPending = useMemo(
    () => pendingPayments.reduce((acc, p) => acc + (p.amount || 0), 0),
    [pendingPayments]
  );
  const paidPercent = totalContract > 0 ? Math.round((totalPaid / totalContract) * 100) : 0;

  // Referral calculations from activeProject.referrals dynamically (H-9)
  const referrals = activeProject?.referrals;
  const verifiedReferrals = referrals?.verifiedClientsCount ?? 0;
  const requiredReferrals = referrals?.requiredForUnlock ?? 5;
  const referralPercent = Math.min(100, Math.round((verifiedReferrals / requiredReferrals) * 100));
  const creditAmountINR = referrals?.creditCardAmountINR ?? 5000;
  const referralCode =
    referrals?.referralCode ||
    (clientUser?.name ? `OOMA-${clientUser.name.split(" ")[0].toUpperCase()}-5X` : "OOMA-VERIFIED-5X");
  const isCardUnlocked = referrals?.isCardUnlocked || verifiedReferrals >= requiredReferrals;

  // Dynamic live URLs
  const liveUrls = activeProject.liveUrls || [];
  const primaryLiveUrl =
    liveUrls.find((u) => u.type === "production")?.url || liveUrls[0]?.url || "";

  // Dynamic honest activity stream (H-1)
  const dynamicActivities = useMemo(() => {
    const list: Array<{
      id: string;
      icon: "check" | "message" | "invoice" | "url";
      title: string;
      desc: string;
      date: string;
    }> = [];

    // Completed milestones
    (activeProject.milestones || []).forEach((m) => {
      if (m.status === "completed" || m.progress === 100) {
        list.push({
          id: `m-${m.id}`,
          icon: "check",
          title: `${m.title.replace(/^\d+\.\s*/, "")} completed`,
          desc: m.description || "Milestone deliverables approved",
          date: m.completedDate || m.dueDate?.replace(/^(Target:\s*)+/i, "") || "Completed",
        });
      }
    });

    // Project comments / team threads
    (activeProject.comments || []).slice(0, 3).forEach((c) => {
      list.push({
        id: `c-${c.id}`,
        icon: "message",
        title: `Note from ${c.authorName || "Engineering"}`,
        desc: c.message,
        date: c.timestamp ? new Date(c.timestamp).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) : "Recently",
      });
    });

    // Invoices
    (activeProject.payments || []).forEach((p) => {
      list.push({
        id: `p-${p.id}`,
        icon: "invoice",
        title: `Invoice #${p.invoiceNumber} ${p.status === "paid" ? "Settled" : "Issued"}`,
        desc: `${p.milestoneTitle} (${formatINR(p.amount)})`,
        date: p.paidDate || p.issueDate || "Recently",
      });
    });

    // Live URLs
    (activeProject.liveUrls || []).forEach((u) => {
      list.push({
        id: `u-${u.id}`,
        icon: "url",
        title: `${u.label} deployed`,
        desc: u.url,
        date: u.lastDeployed || "Recently",
      });
    });

    return list;
  }, [activeProject]);

  // Dynamic Project Short Title
  const projectDisplayTitle =
    activeProject.title && activeProject.title.length > 25
      ? activeProject.title.includes("Dispatch Portal")
        ? "Dispatch Portal"
        : activeProject.title.split(":")[0].trim()
      : activeProject.title || "Dispatch Portal";

  // Chat conversation state for the floating AI assistant
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "bot" | "user"; text: string; time: string }>>([
    {
      sender: "bot",
      text: `Namaste ${clientUser?.name?.split(" ")[0] || "there"}! I'm your OOMA LABS Project Assistant. How can I help you today with ${projectDisplayTitle}?`,
      time: "Just now",
    },
  ]);
  const [chatInput, setChatInput] = useState("");

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    const userText = chatInput.trim();
    const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setChatMessages((prev) => [...prev, { sender: "user", text: userText, time: timeNow }]);
    setChatInput("");

    setTimeout(() => {
      let botReply = `Our engineering team has logged your message. Lead architect Arjun Mehta will follow up on ${projectDisplayTitle}!`;
      const lower = userText.toLowerCase();
      if (lower.includes("invoice") || lower.includes("pay") || lower.includes("bill")) {
        botReply = `You currently have ${pendingPayments.length} pending invoice(s) totaling ${formatINR(totalPending)}. You can settle via UPI, NetBanking, or Cards in the Billing tab.`;
      } else if (lower.includes("stage") || lower.includes("timeline") || lower.includes("progress")) {
        botReply = `Overall project is at ${overallProgress}%. We are in Stage ${currentStageIdx + 1}: ${currentStageName} (${currentStageProgress}%). Target completion is ${currentStageTarget}.`;
      } else if (lower.includes("whatsapp") || lower.includes("call")) {
        botReply = "You can connect with our lead architect directly on WhatsApp at +91 98490 21345.";
      } else if (lower.includes("reward") || lower.includes("referral")) {
        botReply = `Invite 5 verified clients using your code ${referralCode} to unlock your ${formatINR(creditAmountINR)} VIP Partner Credit!`;
      }
      setChatMessages((prev) => [...prev, { sender: "bot", text: botReply, time: "Just now" }]);
    }, 500);
  };

  const handleCopyGst = async () => {
    const ok = await safeCopyToClipboard("36AAFCO7891K1Z8", "GSTIN copied to clipboard!");
    if (ok) {
      setCopiedGst(true);
      setTimeout(() => setCopiedGst(false), 2000);
    }
  };

  const handleCopyReferral = async (overrideText?: string) => {
    const textToCopy = overrideText || `https://oomalabs.com/free-quotation?ref=${referralCode}`;
    const isCode = !textToCopy.startsWith("http");
    const ok = await safeCopyToClipboard(textToCopy, isCode ? "Referral code copied!" : "Referral invitation link copied!");
    if (ok) {
      if (isCode) {
        setCopiedCodeOnly(true);
        setTimeout(() => setCopiedCodeOnly(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    }
  };

  const handlePostDiscussion = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!discussionInput.trim()) return;
    const msg = discussionInput.trim();
    setIsPostingDiscussion(true);
    if (addProjectComment) {
      addProjectComment(activeProject.id, msg);
    }
    setDiscussionInput("");
    setIsPostingDiscussion(false);
    toast.success("Message posted to team discussion!");
  };

  const handlePayClick = (payment: ClientPayment, initialMethod?: "upi" | "netbanking" | "neft" | "card") => {
    if (onOpenPayModal) {
      onOpenPayModal(payment, initialMethod);
    } else {
      payInvoice(payment.id);
      toast.success(`Payment initiated for ${payment.invoiceNumber}`);
    }
  };

  // =========================================================================
  // NATIVE INTERACTIVE NOTIFICATIONS (ACTIONABLE HYPERLINKS)
  // =========================================================================
  const notificationsList = useMemo(() => {
    const list: Array<{
      id: string;
      type: "billing" | "stage" | "message" | "support" | "reward";
      title: string;
      description: string;
      time: string;
      badge: string;
      badgeColor: string;
      icon: React.ComponentType<{ className?: string }>;
      onNavigate: () => void;
    }> = [];

    // 1. Pending Invoices (High-Priority Actionable Link)
    if (pendingPayments.length > 0) {
      pendingPayments.forEach((p) => {
        list.push({
          id: `notif-inv-${p.id}`,
          type: "billing",
          title: `Milestone Invoice ${p.invoiceNumber} Due`,
          description: `Amount ${formatINR(p.amount)} awaiting settlement for ${p.milestoneTitle || "milestone"}. Click to view & pay.`,
          time: p.dueDate ? `Due ${p.dueDate}` : "Action Required",
          badge: "Billing Action",
          badgeColor: "text-amber-700 bg-amber-50 border-amber-200",
          icon: CreditCard,
          onNavigate: () => {
            setActiveTab("billing");
            if (onOpenPayModal) {
              onOpenPayModal(p);
            }
          },
        });
      });
    }

    // 2. Active Development Stage & Next Milestone
    if (currentStage) {
      list.push({
        id: `notif-stage-${currentStage.id || currentStageIdx}`,
        type: "stage",
        title: `Stage ${currentStageIdx + 1}: ${currentStageName}`,
        description: `Current sprint is ${currentStageProgress}% complete. Target delivery: ${currentStageTarget}. Click to review deliverables.`,
        time: "Live Development",
        badge: "Milestone Update",
        badgeColor: "text-blue-700 bg-blue-50 border-blue-200",
        icon: Layers,
        onNavigate: () => {
          setActiveTab("stages");
        },
      });
    }

    // 3. Latest Team Discussion Thread Message
    if (activeProject.comments && activeProject.comments.length > 0) {
      const latestComment = activeProject.comments[activeProject.comments.length - 1];
      list.push({
        id: `notif-comment-${latestComment.id}`,
        type: "message",
        title: `Message from ${latestComment.authorName}`,
        description: latestComment.message || "New message posted in project thread.",
        time: latestComment.timestamp || "Recent update",
        badge: "Team Chat",
        badgeColor: "text-purple-700 bg-purple-50 border-purple-200",
        icon: MessageSquare,
        onNavigate: () => {
          setTeamDiscussionOpen(true);
        },
      });
    }

    // 4. Support Tickets
    if (activeProject.supportTickets && activeProject.supportTickets.length > 0) {
      const latestTicket = activeProject.supportTickets[0];
      list.push({
        id: `notif-ticket-${latestTicket.id}`,
        type: "support",
        title: `Ticket ${latestTicket.ticketNumber}: ${latestTicket.title}`,
        description: latestTicket.description || `Ticket is currently in ${latestTicket.status}. Assigned engineer: ${latestTicket.assignedEngineer || "Arjun Mehta"}.`,
        time: latestTicket.updatedAt || latestTicket.createdAt || "Active",
        badge: "Support Ticket",
        badgeColor: "text-indigo-700 bg-indigo-50 border-indigo-200",
        icon: Headphones,
        onNavigate: () => {
          setActiveTab("hub");
          if (onOpenTicketModal) {
            onOpenTicketModal();
          }
        },
      });
    }

    // 5. VIP Partner Referral Reward Status
    if (referrals) {
      list.push({
        id: `notif-reward-${activeProject.id}`,
        type: "reward",
        title: isCardUnlocked ? "VIP Partner Card Unlocked! ✨" : "VIP Partner Program Active",
        description: isCardUnlocked
          ? `Congratulations! 4/4 clients verified. Your ${formatINR(creditAmountINR)} credit and 20% lifetime discount are ready to apply.`
          : `You have ${verifiedReferrals} of ${requiredReferrals} peer clients verified. Share your invite link to unlock your ${formatINR(creditAmountINR)} card!`,
        time: "Rewards Perk",
        badge: isCardUnlocked ? "Reward Unlocked" : "Partner Credit",
        badgeColor: "text-emerald-700 bg-emerald-50 border-emerald-200",
        icon: Gift,
        onNavigate: () => {
          setActiveTab("rewards");
        },
      });
    }

    return list;
  }, [
    pendingPayments,
    currentStage,
    currentStageIdx,
    currentStageName,
    currentStageProgress,
    currentStageTarget,
    activeProject,
    referrals,
    isCardUnlocked,
    creditAmountINR,
    verifiedReferrals,
    requiredReferrals,
    onOpenPayModal,
    onOpenTicketModal,
    setActiveTab,
  ]);

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`ooma_read_notifs_${activeProject.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const markNotificationAsRead = (id: string) => {
    setReadNotificationIds((prev) => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      try {
        localStorage.setItem(`ooma_read_notifs_${activeProject.id}`, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const markAllNotificationsAsRead = () => {
    const allIds = notificationsList.map((n) => n.id);
    setReadNotificationIds(allIds);
    try {
      localStorage.setItem(`ooma_read_notifs_${activeProject.id}`, JSON.stringify(allIds));
    } catch (e) {
      console.error(e);
    }
    toast.success("All notifications marked as read");
  };

  const unreadCount = useMemo(() => {
    return notificationsList.filter((n) => !readNotificationIds.includes(n.id)).length;
  }, [notificationsList, readNotificationIds]);

  return (
    <div className="w-full min-h-screen bg-[#09090b] text-white font-sans flex flex-col pb-24 select-none">
      {/* =========================================================================
          TOP HEADER - UNIFIED RESPONSIVE (MOBILE & DESKTOP)
          Mobile: Sleek dark bar, logo, notification bell, avatar, hamburger menu
          Desktop: Sleek dark bar, logo, project dropdown, 5 top navigation tabs,
                   admin manager, notification bell, user profile dropdown
         ========================================================================= */}
      <header className="sticky top-0 z-30 bg-[#121316]/95 border-b border-[#27272a] backdrop-blur-md px-4 lg:px-8 py-3 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          {/* Brand Logo & Client Workspace + (Desktop Project Switcher) */}
          <div className="flex items-center gap-4 sm:gap-6">
            <OomaLogo linkTo="/" variant="dark" size="md" subtitle="CLIENT WORKSPACE" />

            {/* Desktop Project Selector - strictly client-related projects only */}
            <div className="hidden lg:block">
              {clientRelatedProjects.length > 1 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] text-xs font-semibold text-zinc-200 transition-colors">
                      <Building className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="max-w-[200px] truncate">{activeProject.title}</span>
                      <ChevronDown className="w-3 h-3 text-zinc-400" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-[#18181b] border-[#27272a] text-white min-w-[260px] shadow-2xl">
                    <DropdownMenuLabel className="text-xs text-zinc-400 uppercase">
                      Your Projects
                    </DropdownMenuLabel>
                    {clientRelatedProjects.map((proj) => (
                      <DropdownMenuItem
                        key={proj.id}
                        onClick={() => selectProject(proj.id)}
                        className={`text-xs cursor-pointer flex items-center justify-between hover:bg-[#27272a] ${proj.id === activeProject.id ? "bg-[#27272a] text-emerald-400 font-bold" : "text-zinc-300"
                          }`}
                      >
                        <span className="truncate">{proj.title}</span>
                        <span className="text-xs text-zinc-400">{proj.overallProgress}%</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#18181b] border border-[#27272a] text-xs font-semibold text-zinc-200">
                  <Building className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="max-w-[200px] truncate">{activeProject.title}</span>
                </div>
              )}
            </div>
          </div>

          {/* Center (Desktop only): 5 Desktop Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#18181b] border border-[#27272a] p-1 rounded-xl">
            {[
              { key: "home" as MobileTabKey, label: "Home", icon: Home },
              { key: "stages" as MobileTabKey, label: "Stages", icon: Layers, badge: `${completedMilestones}/${totalMilestones}` },
              { key: "billing" as MobileTabKey, label: "Billing", icon: CreditCard, badge: pendingPayments.length > 0 ? "Due" : undefined },
              { key: "rewards" as MobileTabKey, label: "Rewards", icon: Gift, badge: "₹5,000" },
              { key: "hub" as MobileTabKey, label: "Team & Support", icon: Headphones },
            ].map(({ key, label, icon: TabIcon, badge }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${isActive
                    ? "bg-[#27272a] text-white shadow-sm font-bold border border-[#3f3f46]"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                >
                  <TabIcon className={`w-3.5 h-3.5 ${isActive ? "stroke-[2.5] text-emerald-400" : "stroke-[2]"}`} />
                  <span>{label}</span>
                  {badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${isActive
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : badge === "Due"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-zinc-800 text-zinc-300"
                        }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons: Admin Link, Bell with Red Dot, Avatar with Business Name, Hamburger (Mobile) */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Admin Manager visible strictly to users with portalRole === 'admin' */}
            {clientUser?.portalRole === "admin" && (
              <Link
                to="/portal/admin"
                className="hidden lg:flex items-center gap-1 text-xs font-semibold text-zinc-300 hover:text-white px-3 py-1.5 rounded-xl bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] transition-colors"
              >
                <span>Admin Manager</span>
              </Link>
            )}

            {/* Bell with actionable notification badge */}
            <button
              onClick={() => setNotificationsOpen(true)}
              className="w-9 h-9 rounded-xl bg-[#18181b] border border-[#27272a] flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#27272a] transition-colors relative"
              title={`Notifications (${unreadCount} unread)`}
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white font-black text-[9px] flex items-center justify-center ring-2 ring-[#121316] shadow-xs animate-in zoom-in-50 duration-150">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* User Profile Avatar */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 p-1 rounded-full border border-[#27272a] hover:border-[#3f3f46] transition-colors shrink-0"
                  title={clientUser?.name || "Client Profile"}
                >
                  <WhatsAppAvatar
                    src={clientUser?.avatar}
                    alt={clientUser?.name || "User"}
                    sizeClassName="w-8 h-8"
                  />
                  <div className="hidden lg:flex flex-col text-left pr-2 leading-tight">
                    <span className="text-xs font-bold text-white">
                      {clientUser?.name || "Client"}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-medium truncate max-w-[140px]">
                      {clientUser?.company || activeProject.company}
                    </span>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-[#18181b] border-[#27272a] text-white min-w-[220px] shadow-2xl p-1.5 rounded-2xl">
                <DropdownMenuLabel className="p-2">
                  <div className="text-xs font-bold text-white">{clientUser?.name}</div>
                  <div className="text-[11px] text-zinc-400 font-medium truncate">{clientUser?.email}</div>
                  <div className="text-[10px] text-emerald-400 font-semibold">{clientUser?.company || activeProject.company}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#27272a]" />

                <DropdownMenuItem
                  onClick={() => {
                    if (onOpenTicketModal) onOpenTicketModal();
                  }}
                  className="text-xs text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                >
                  <Headphones className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Support Desk & Tickets</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => setTeamDiscussionOpen(true)}
                  className="text-xs text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                  <span>Chat with Team</span>
                </DropdownMenuItem>

                {primaryLiveUrl && (
                  <DropdownMenuItem
                    onClick={() => window.open(primaryLiveUrl, "_blank")}
                    className="text-xs text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Launch Live App ↗</span>
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  onClick={() => window.open("https://wa.me/919849021345?text=Hi%20Arjun,%20checking%20in%20from%20OOMA%20LABS.", "_blank")}
                  className="text-xs text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp Lead Architect</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-[#27272a]" />

                <DropdownMenuItem asChild>
                  <Link
                    to="/free-quotation"
                    className="text-xs text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Request New Scope / SOW</span>
                  </Link>
                </DropdownMenuItem>

                {clientUser?.portalRole === "admin" && (
                  <DropdownMenuItem asChild>
                    <Link
                      to="/portal/admin"
                      className="text-xs text-purple-400 hover:text-purple-300 hover:bg-[#27272a] font-semibold cursor-pointer flex items-center gap-2 p-2 rounded-xl"
                    >
                      <Building className="w-3.5 h-3.5 text-purple-400" />
                      <span>Admin Manager</span>
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator className="bg-[#27272a]" />

                <DropdownMenuItem
                  onClick={() => {
                    logoutClient();
                    navigate("/portal/login");
                  }}
                  className="text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40 cursor-pointer flex items-center gap-2 p-2 rounded-xl font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Hamburger Menu Toggle (Mobile only) */}
            <button
              onClick={() => setMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-[#18181b] border border-[#27272a] flex items-center justify-center text-zinc-300 hover:text-white hover:bg-[#27272a] transition-colors active:scale-95"
              title="Menu"
            >
              <Menu className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================================
          MAIN TAB CONTENT AREA (Responsive max-w-xl on mobile, max-w-4xl on desktop)
         ========================================================================= */}
      <main className={`flex-1 ${activeTab === "rewards" ? "p-0 max-w-xl lg:max-w-2xl mx-auto w-full flex flex-col" : "px-4 pt-4 lg:pt-6 pb-24 lg:pb-12 max-w-xl lg:max-w-4xl xl:max-w-5xl mx-auto w-full space-y-4 lg:space-y-6"}`}>
        {/* =======================================================================
            TAB 1: HOME / PROJECT OVERVIEW (1:1 CLONE OF SCREENSHOT 1 & SCREENSHOT 5)
           ======================================================================= */}
        {activeTab === "home" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Title & Subtitle - Display user name AND business name */}
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
                {clientUser?.name ? `Hi, ${clientUser.name}! 👋` : "Project overview"}
              </h1>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                {(clientUser?.company || activeProject.company) ? (
                  <span className="font-semibold text-zinc-200">{clientUser?.company || activeProject.company} • </span>
                ) : null}
                Here's what's happening with your project dashboard.
              </p>
            </div>

            {/* PROJECT CARD - High-Tech Project Glyph */}
            <div className="bg-[#18181b] rounded-2xl p-4 sm:p-5 border border-[#27272a] shadow-xl hover:border-[#3f3f46] transition-all space-y-3.5">
              {/* Header: High-Tech Project Glyph + Title + Active/Live Badge */}
              <div className="flex items-start gap-3">
                <div className="w-[72px] h-[52px] rounded-xl bg-gradient-to-br from-zinc-800 via-zinc-900 to-black flex items-center justify-center text-white shadow-md border border-zinc-700/60 shrink-0 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(#ffffff20_1px,transparent_1px)] [background-size:6px_6px] opacity-40" />
                  <div className="relative flex flex-col items-center justify-center">
                    <Globe className="w-5 h-5 text-emerald-400 animate-pulse" />
                    <span className="text-[8px] font-black tracking-widest text-emerald-400/90 uppercase mt-0.5">
                      LIVE
                    </span>
                  </div>
                </div>

                {/* Project Title & Active Pill */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-white truncate">
                        {projectDisplayTitle}
                      </h2>
                      <span className="bg-emerald-500 text-black text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
                        Active
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5 line-clamp-2">
                    {activeProject.summary ||
                      "Enterprise logistics platform tracking 1,200+ inter-city transport trucks across India with live GPS, automated alerts, and analytics."}
                  </p>
                </div>
              </div>

              {/* Overall Progress Block */}
              <div className="pt-1">
                <div className="text-[11px] font-semibold text-zinc-400 mb-1">
                  Overall progress
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-3xl font-black text-white leading-none">
                    {overallProgress}%
                  </span>
                  <div className="flex-1">
                    <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden border border-zinc-700/50">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-700"
                        style={{ width: `${overallProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {completedMilestones} of {totalMilestones} stages complete
                </div>
              </div>

              {/* Stage Progress Item */}
              <div className="pt-2 border-t border-[#27272a] space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white truncate max-w-[200px]">
                      Stage {currentStageIdx + 1} · {currentStageName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-zinc-800 h-2 rounded-full overflow-hidden border border-zinc-700/50">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full"
                        style={{ width: `${currentStageProgress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-white">
                      {currentStageProgress}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="truncate max-w-[210px]">{currentStageNote}</span>
                  <span className="text-zinc-500 font-medium shrink-0 ml-2">
                    Target: {currentStageTarget}
                  </span>
                </div>
              </div>

              {/* Dual Action Buttons: Launch App (White CTA) & Contact Team (Emerald Accent) */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <a
                  href={primaryLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white hover:bg-zinc-200 text-black font-extrabold text-xs py-2.5 px-3 rounded-xl shadow-md flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Launch app</span>
                  <span className="text-[11px]">↗</span>
                </a>

                <a
                  href="https://wa.me/919849021345?text=Hi%20Arjun,%20checking%20in%20on%20my%20OOMA%20LABS%20project."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#064e3b]/80 hover:bg-[#064e3b] text-emerald-300 font-semibold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all border border-emerald-700/60"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Contact team</span>
                </a>
              </div>
            </div>

            {/* METRIC CARDS GRID */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
              {/* Card 1: Pending invoices */}
              <div
                onClick={() => setActiveTab("billing")}
                className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] cursor-pointer active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-amber-950/60 text-amber-400 flex items-center justify-center border border-amber-800/50">
                    <FileText className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="mt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Pending invoices
                  </span>
                  <div className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                    {formatINR(totalPending)}
                  </div>
                  <span className="text-[10px] font-semibold text-amber-400 block mt-0.5">
                    {pendingPayments.length} milestone invoice(s) due
                  </span>
                </div>
              </div>

              {/* Card 2: VIP reward */}
              <div
                onClick={() => setActiveTab("rewards")}
                className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] cursor-pointer active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-emerald-950/60 text-emerald-400 flex items-center justify-center border border-emerald-800/50">
                    <Gift className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="mt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    VIP reward
                  </span>
                  <div className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                    {formatINR(creditAmountINR)}
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-400 block mt-0.5">
                    {verifiedReferrals} / {requiredReferrals} verified
                  </span>
                </div>
              </div>

              {/* Card 3: Project stages */}
              <div
                onClick={() => setActiveTab("stages")}
                className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] cursor-pointer active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center border border-zinc-700">
                    <Layers className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="mt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Project stages
                  </span>
                  <div className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                    {completedMilestones} / {totalMilestones}
                  </div>
                  <span className="text-[10px] font-semibold text-zinc-300 block mt-0.5">
                    View timeline
                  </span>
                </div>
              </div>

              {/* Card 4: Live App Links */}
              <div
                onClick={() => {
                  if (primaryLiveUrl) {
                    window.open(primaryLiveUrl, "_blank");
                  } else {
                    setActiveTab("hub");
                  }
                }}
                className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] cursor-pointer active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <div className="w-8 h-8 rounded-xl bg-sky-950/60 text-sky-400 flex items-center justify-center border border-sky-800/50">
                    <Globe className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="mt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Live app links
                  </span>
                  <div className="text-base sm:text-lg font-black text-white tracking-tight mt-0.5">
                    {liveUrls.length || 2} active
                  </div>
                  <span className="text-[10px] font-semibold text-sky-400 block mt-0.5">
                    Open preview ↗
                  </span>
                </div>
              </div>
            </div>

            {/* ALERT CARD: Next action */}
            <div
              onClick={() => setActiveTab("billing")}
              className="bg-[#1c1917] border border-amber-500/40 hover:border-amber-500/70 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-500 text-black flex items-center justify-center font-black text-base shrink-0 shadow-sm">
                  !
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                    Next action
                  </span>
                  <div className="text-xs sm:text-sm font-bold text-white">
                    Review pending invoices
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {pendingPayments.length} milestone invoice(s) need attention.
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-400 shrink-0" />
            </div>

            {/* RECENT ACTIVITY SECTION */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Recent activity
                </h3>
                <button
                  onClick={() => setActiveTab("hub")}
                  className="text-xs font-semibold text-emerald-400 flex items-center gap-0.5 hover:underline"
                >
                  View all →
                </button>
              </div>

              {/* Dynamic Honest Activity Feed */}
              {dynamicActivities.length === 0 ? (
                <div className="bg-[#18181b] rounded-2xl p-5 border border-[#27272a] shadow-sm text-center space-y-2">
                  <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto">
                    <Sparkles className="w-4 h-4 text-zinc-400" />
                  </div>
                  <h4 className="text-xs font-bold text-zinc-200">Workspace Initialized</h4>
                  <p className="text-[11px] text-zinc-400 max-w-xs mx-auto leading-relaxed">
                    Welcome to your project workspace. As milestones are achieved, invoices issued, or team notes posted, your real-time activity stream will appear here.
                  </p>
                </div>
              ) : (
                dynamicActivities.slice(0, 3).map((act) => (
                  <div
                    key={act.id}
                    className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-sm hover:border-[#3f3f46] transition-all flex items-start gap-3"
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 shadow-sm ${act.icon === "check"
                        ? "bg-emerald-500 text-black"
                        : act.icon === "message"
                          ? "bg-purple-600 text-white"
                          : act.icon === "invoice"
                            ? "bg-amber-500 text-black"
                            : "bg-sky-600 text-white"
                        }`}
                    >
                      {act.icon === "check" && <Check className="w-4 h-4 stroke-[2.5]" />}
                      {act.icon === "message" && <MessageSquare className="w-3.5 h-3.5" />}
                      {act.icon === "invoice" && <FileText className="w-3.5 h-3.5" />}
                      {act.icon === "url" && <Globe className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white truncate pr-2">
                          {act.title}
                        </h4>
                        <span className="text-[10px] text-zinc-500 font-medium shrink-0">
                          {act.date}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">
                        {act.desc}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* =======================================================================
            TAB 2: STAGES / TIMELINE (1:1 CLONE OF SCREENSHOT 2)
           ======================================================================= */}
        {activeTab === "stages" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Title & Subtitle */}
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
                Project stages
              </h1>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Track progress from discovery to launch.
              </p>
            </div>

            {/* OVERALL PROGRESS CARD (With circular gauge) */}
            <div className="bg-[#18181b] rounded-2xl p-4 sm:p-5 border border-[#27272a] shadow-md flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-zinc-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-emerald-400"
                    strokeDasharray={`${Number(overallProgress) || 0}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute text-xs font-black text-white">
                  {overallProgress}%
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-xs font-bold text-white">
                  Overall progress
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5 mb-2">
                  {completedMilestones} of {totalMilestones} stages complete
                </p>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden border border-zinc-700/50">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-700"
                    style={{ width: `${overallProgress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* VERTICAL TIMELINE */}
            <div className="relative pl-7 space-y-3">
              {/* Vertical connector line */}
              <div className="absolute left-3 top-5 bottom-5 w-0.5 bg-zinc-800" />

              {milestones.map((milestone, idx) => {
                const isCompleted = milestone.status === "completed";
                const isInProgress = milestone.status === "in_progress";
                const fallback = CANONICAL_6_STAGES[idx] || CANONICAL_6_STAGES[0];
                const stageCleanTitle = milestone.title ? milestone.title.replace(/^\d+\.\s*/, "") : fallback.title.replace(/^\d+\.\s*/, "");
                const stageNote = milestone.notes || milestone.description || fallback.defaultNotes;
                const stageDate = isCompleted
                  ? (milestone.completedDate || "Completed")
                  : (milestone.dueDate ? milestone.dueDate.replace(/^(Target:\s*)+/i, "") : "In Schedule");
                const progressVal = milestone.progress ?? (isCompleted ? 100 : isInProgress ? 40 : 0);

                return (
                  <div key={milestone.id || idx} className="relative group cursor-pointer">
                    {/* Timeline Node Circle on the stem */}
                    <div
                      className={`absolute -left-7 top-4 w-6 h-6 rounded-full flex items-center justify-center ring-4 ring-[#09090b] z-10 shrink-0 ${isCompleted
                        ? "bg-emerald-500 text-black"
                        : isInProgress
                          ? "bg-teal-400 text-black ring-teal-950"
                          : "bg-[#18181b] border-2 border-zinc-700 text-zinc-500"
                        }`}
                    >
                      {isCompleted ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : isInProgress ? (
                        <div className="w-2 h-2 rounded-full bg-black animate-pulse" />
                      ) : (
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                      )}
                    </div>

                    {/* Individual Dark Rounded Card */}
                    <div className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] flex items-start gap-3 transition-all">
                      {/* Number badge */}
                      <div
                        className={`w-7 h-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 ${isCompleted
                          ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50"
                          : isInProgress
                            ? "bg-teal-950/60 text-teal-300 border border-teal-800/50"
                            : "bg-zinc-800 text-zinc-400 border border-zinc-700/50"
                          }`}
                      >
                        {idx + 1}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-white truncate">
                            {stageCleanTitle}
                          </h4>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${isCompleted
                              ? "text-emerald-400 bg-emerald-950/60"
                              : isInProgress
                                ? "text-teal-300 bg-teal-950/60"
                                : "text-zinc-400 bg-zinc-800"
                              }`}
                          >
                            {isCompleted ? "Completed" : isInProgress ? "In Progress" : "Upcoming"}
                          </span>
                        </div>

                        {/* Date shown right under title/badge */}
                        <div className="text-[10px] text-zinc-500 mt-0.5 font-medium">
                          {stageDate}
                        </div>

                        {/* In-progress progress bar */}
                        {isInProgress && (
                          <div className="flex items-center gap-2 mt-2 mb-1">
                            <div className="flex-1 bg-zinc-800 h-2 rounded-full overflow-hidden border border-zinc-700/50">
                              <div
                                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                                style={{ width: `${progressVal}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-white">
                              {progressVal}%
                            </span>
                          </div>
                        )}

                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                          {stageNote}
                        </p>

                        {/* Deliverables Checklist */}
                        {milestone.deliverables && milestone.deliverables.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-[#27272a] space-y-1.5">
                            <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block">
                              Deliverables Checklist:
                            </span>
                            <div className="space-y-1">
                              {milestone.deliverables.map((deliv, dIdx) => (
                                <div key={dIdx} className="flex items-start gap-1.5 text-[11px] text-zinc-300 leading-tight">
                                  {isCompleted ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  ) : isInProgress ? (
                                    <div className="w-3.5 h-3.5 rounded-full border border-teal-400 flex items-center justify-center shrink-0 mt-0.5 text-[8px] text-teal-300 font-bold">
                                      {dIdx + 1}
                                    </div>
                                  ) : (
                                    <div className="w-3.5 h-3.5 rounded-full border border-zinc-700 shrink-0 mt-0.5" />
                                  )}
                                  <span className={isCompleted ? "line-through text-zinc-500" : ""}>{deliv}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <ChevronRight className="w-4 h-4 text-zinc-500 self-center shrink-0 ml-1" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Button: View engineering log */}
            <button
              onClick={() => setEngineeringLogOpen(true)}
              className="w-full bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] rounded-2xl p-3.5 sm:p-4 flex items-center justify-between text-zinc-200 hover:text-white font-bold text-xs shadow-sm transition-colors active:scale-[0.99]"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>View engineering log</span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>
          </div>
        )}

        {/* =======================================================================
            TAB 3: BILLING & INVOICES (1:1 CLONE OF SCREENSHOT 3)
           ======================================================================= */}
        {activeTab === "billing" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Title & Subtitle */}
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
                Billing & invoices
              </h1>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Track payments and download invoices.
              </p>
            </div>

            {/* TOTAL CONTRACT VALUE CARD */}
            <div className="bg-[#18181b] border border-[#27272a] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 shadow-md">
              <div className="w-11 h-11 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0 border border-zinc-700/60">
                <FileText className="w-6 h-6 stroke-[2]" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-zinc-400 block">
                  Total Contract Value
                </span>
                <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {formatINR(totalContract)}
                </div>
                <span className="text-[10px] text-zinc-400 block mt-0.5">
                  Agreed total SOW budget
                </span>
              </div>
            </div>

            {/* 2 SIDE-BY-SIDE METRIC CARDS */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
              {/* Paid & Settled */}
              <div className="bg-[#064e3b]/30 border border-emerald-800/80 rounded-2xl p-3.5 sm:p-4 shadow-sm">
                <span className="text-[11px] font-bold text-emerald-400 block">
                  Paid & Settled
                </span>
                <div className="text-xl sm:text-2xl font-black text-emerald-300 tracking-tight mt-1">
                  {formatINR(totalPaid)}
                </div>
                <span className="text-[10px] text-zinc-400 block mt-1">
                  {paidPercent}% of milestone fees paid
                </span>
              </div>

              {/* Pending Balance */}
              <div
                className={`border rounded-2xl p-3.5 sm:p-4 shadow-sm ${totalPending === 0
                  ? "bg-emerald-950/30 border-emerald-800/80 text-emerald-300"
                  : "bg-[#451a03]/30 border-amber-800/80 text-amber-300"
                  }`}
              >
                <span
                  className={`text-[11px] font-bold block ${totalPending === 0 ? "text-emerald-400" : "text-amber-400"
                    }`}
                >
                  Pending Balance
                </span>
                <div
                  className={`text-xl sm:text-2xl font-black tracking-tight mt-1 ${totalPending === 0 ? "text-emerald-300" : "text-amber-300"
                    }`}
                >
                  {formatINR(totalPending)}
                </div>
                <span className="text-[10px] text-zinc-400 block mt-1">
                  {totalPending === 0 ? "All milestone invoices settled ✓" : `${pendingPayments.length} invoice(s) due`}
                </span>
              </div>
            </div>

            {/* GSTIN VERIFICATION BANNER */}
            <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-3 sm:p-3.5 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-semibold text-zinc-300">
                  GSTIN: 36AAFCO7891K1Z8 (Telangana)
                </span>
              </div>
              <button
                onClick={handleCopyGst}
                className="text-zinc-400 hover:text-white p-1 transition-colors"
                title="Copy GSTIN"
              >
                {copiedGst ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            {/* TABS SWITCHER: Invoices | Payments | Documents */}
            <div className="flex border-b border-[#27272a]">
              <button
                onClick={() => setBillingSubTab("invoices")}
                className={`flex-1 pb-2 text-xs font-bold transition-colors relative ${billingSubTab === "invoices"
                  ? "text-emerald-400 border-b-2 border-emerald-400"
                  : "text-zinc-500 hover:text-zinc-300"
                  }`}
              >
                Invoices ({payments.length})
              </button>
              <button
                onClick={() => setBillingSubTab("payments")}
                className={`flex-1 pb-2 text-xs font-bold transition-colors relative ${billingSubTab === "payments"
                  ? "text-emerald-400 border-b-2 border-emerald-400"
                  : "text-zinc-500 hover:text-zinc-300"
                  }`}
              >
                Payments
              </button>
              <button
                onClick={() => setBillingSubTab("documents")}
                className={`flex-1 pb-2 text-xs font-bold transition-colors relative ${billingSubTab === "documents"
                  ? "text-emerald-400 border-b-2 border-emerald-400"
                  : "text-zinc-500 hover:text-zinc-300"
                  }`}
              >
                Documents
              </button>
            </div>

            {/* DYNAMIC INVOICES LIST */}
            {billingSubTab === "invoices" && (
              <div className="space-y-2.5">
                {payments.map((payment) => {
                  const isPaid = payment.status === "paid";
                  return (
                    <div
                      key={payment.id}
                      className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-sm hover:border-[#3f3f46] transition-all flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isPaid ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50" : "bg-red-950/60 text-red-400 border border-red-800/50"
                            }`}
                        >
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">
                            {payment.invoiceNumber}
                          </h4>
                          <p className="text-[10px] text-zinc-400 truncate">
                            {payment.milestoneTitle}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            {isPaid ? (
                              <span className="inline-block bg-emerald-950/60 text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded border border-emerald-800/50">
                                Paid on {payment.paidDate || "Settled"}
                              </span>
                            ) : (
                              <span className="inline-block bg-red-950/60 text-red-400 text-[9px] font-bold px-2 py-0.5 rounded border border-red-800/50">
                                Due {payment.dueDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-xs sm:text-sm font-bold text-white block">
                            {formatINR(payment.amount)}
                          </span>
                          {!isPaid ? (
                            <button
                              onClick={() => handlePayClick(payment)}
                              className="bg-white hover:bg-zinc-200 text-black text-[10px] font-extrabold px-3 py-1.5 rounded-lg mt-1 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
                            >
                              <CreditCard className="w-3 h-3 text-black" />
                              <span>Pay Now</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handlePayClick(payment)}
                              className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/60 text-zinc-300 text-[10px] font-bold px-2.5 py-1 rounded-lg mt-1 transition-colors"
                            >
                              View Receipt
                            </button>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-zinc-500" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {billingSubTab === "payments" && (
              <div className="bg-[#18181b] rounded-2xl p-4 sm:p-5 border border-[#27272a] shadow-sm text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <h4 className="text-xs font-bold text-white">Total Settled: {formatINR(totalPaid)}</h4>
                <p className="text-[11px] text-zinc-400">
                  Payments verified and credited to OOMA LABS intelligent systems retainer escrow.
                </p>
              </div>
            )}

            {billingSubTab === "documents" && (
              <div className="bg-[#18181b] rounded-2xl p-4 sm:p-5 border border-[#27272a] shadow-sm text-center space-y-2">
                <FileText className="w-8 h-8 text-emerald-400 mx-auto" />
                <h4 className="text-xs font-bold text-white">Tax Documents & SOW Agreement</h4>
                <p className="text-[11px] text-zinc-400">
                  Master Services Agreement (MSA) signed Jan 08, 2025. 18% GST tax invoices available on request.
                </p>
              </div>
            )}

            {/* PAYMENT METHODS SECTION */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Payment Methods
                </h3>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Online Gateway Coming Soon
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {/* 1. UPI */}
                <button
                  type="button"
                  onClick={() => handlePayClick(pendingPayments[0] || payments[0], "upi")}
                  className="bg-[#18181b] rounded-2xl p-3 sm:p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-95 group"
                >
                  <div className="w-8 h-8 flex items-center justify-center my-0.5">
                    <svg viewBox="0 0 32 32" className="w-6 h-6 transform group-hover:scale-110 transition-transform">
                      <path d="M12 3 L20 14 L4 28 Z" fill="#00A859" />
                      <path d="M20 3 L28 14 L12 28 Z" fill="#F37021" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-300 group-hover:text-white mt-1">UPI</span>
                </button>

                {/* 2. NetBanking */}
                <button
                  type="button"
                  onClick={() => handlePayClick(pendingPayments[0] || payments[0], "netbanking")}
                  className="bg-[#18181b] rounded-2xl p-3 sm:p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-95 group"
                >
                  <div className="w-8 h-8 flex items-center justify-center my-0.5">
                    <svg viewBox="0 0 24 24" className="w-6 h-6 fill-[#38bdf8] transform group-hover:scale-110 transition-transform">
                      <path d="M12 2L2 7v2h20V7L12 2zm-8 8v8h3v-8H4zm6 0v8h3v-8h-3zm6 0v8h3v-8h-3zm-14 10v2h20v-2H2z" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-300 group-hover:text-white mt-1">NetBanking</span>
                </button>

                {/* 3. NEFT / RTGS */}
                <button
                  type="button"
                  onClick={() => handlePayClick(pendingPayments[0] || payments[0], "neft")}
                  className="bg-[#18181b] rounded-2xl p-3 sm:p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-95 group"
                >
                  <div className="w-8 h-8 flex items-center justify-center my-0.5">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6 fill-none stroke-[#34d399] stroke-[2.2] stroke-linecap-round stroke-linejoin-round transform group-hover:scale-110 transition-transform"
                    >
                      <rect x="3" y="4" width="18" height="16" rx="3" />
                      <path d="M16 9l-4-3-4 3" />
                      <path d="M8 15l4 3 4-3" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-300 group-hover:text-white mt-1">NEFT / RTGS</span>
                </button>

                {/* 4. Cards */}
                <button
                  type="button"
                  onClick={() => handlePayClick(pendingPayments[0] || payments[0], "card")}
                  className="bg-[#18181b] rounded-2xl p-3 sm:p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col items-center justify-center text-center transition-all cursor-pointer active:scale-95 group"
                >
                  <div className="w-8 h-8 flex items-center justify-center my-0.5">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6 fill-none stroke-[#c084fc] stroke-[2.2] stroke-linecap-round stroke-linejoin-round transform group-hover:scale-110 transition-transform"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="3" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                      <circle cx="6" cy="15" r="1" fill="#c084fc" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-bold text-zinc-300 group-hover:text-white mt-1">Cards</span>
                </button>
              </div>
            </div>

            {/* GST INVOICES BANNER */}
            <div className="bg-[#18181b] border border-[#27272a] rounded-2xl p-3.5 sm:p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-950/60 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-800">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">
                    GST Invoices
                  </h4>
                  <p className="text-[10px] text-zinc-400 leading-tight mt-0.5">
                    Invoices are automatically generated with 18% GST and sent to your registered email.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
          </div>
        )}

        {/* =======================================================================
            TAB 4: REWARDS / OOMA VIP CARD SHOWCASE & APPLE FITNESS REFERRALS
           ======================================================================= */}
        {activeTab === "rewards" && (
          rewardsSubView === "card" ? (
            <OomaCardShowcaseView
              verifiedReferrals={verifiedReferrals}
              requiredReferrals={requiredReferrals}
              creditAmountINR={creditAmountINR}
              clientName={clientUser?.name || "Client"}
              companyName={clientUser?.company || activeProject.company}
              referralCode={referralCode}
              isCardUnlocked={isCardUnlocked}
              onGetStarted={() => handleSetRewardsSubView("invite")}
              onSkip={() => setActiveTab("home")}
              onOpenDetailsModal={() => setIsRewardsHowModalOpen(true)}
            />
          ) : (
            <AppleFitnessSharingView
              verifiedReferrals={verifiedReferrals}
              requiredReferrals={requiredReferrals}
              creditAmountINR={creditAmountINR}
              referralCode={referralCode}
              referralPercent={referralPercent}
              isCardUnlocked={isCardUnlocked}
              clientName={clientUser?.name || "Client"}
              companyName={clientUser?.company || activeProject.company}
              onOpenInviteModal={() => setInviteModalOpen(true)}
              onOpenHowModal={() => setIsRewardsHowModalOpen(true)}
              onOpenTermsModal={() => setIsRewardsTermsModalOpen(true)}
              onApplyCredit={() => setActiveTab("billing")}
              handleCopyReferral={handleCopyReferral}
              copiedLink={copiedLink}
              onBackToCard={() => handleSetRewardsSubView("card")}
            />
          )
        )}

        {/* =======================================================================
            TAB 5: HUB / QUICK ACTIONS (1:1 CLONE OF SCREENSHOT 5 RIGHT)
           ======================================================================= */}
        {activeTab === "hub" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Title & Subtitle */}
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
                Team & Support
              </h1>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Direct team access, project actions, and dedicated support.
              </p>
            </div>

            {/* RECENT ACTIVITY */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Recent Activity
                </h3>
                <span className="text-xs font-semibold text-emerald-400">
                  View All &gt;
                </span>
              </div>

              <div className="bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] space-y-3 transition-colors">
                {dynamicActivities.length === 0 ? (
                  <div className="py-3 text-center space-y-1">
                    <div className="text-xs font-bold text-zinc-200">No activity logged yet</div>
                    <div className="text-[10px] text-zinc-500">Team sprints and milestones will appear here in real-time.</div>
                  </div>
                ) : (
                  dynamicActivities.slice(0, 3).map((act) => (
                    <div key={act.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${act.icon === "check"
                            ? "bg-emerald-500 text-black"
                            : act.icon === "message"
                              ? "bg-purple-600 text-white"
                              : act.icon === "invoice"
                                ? "bg-amber-500 text-black"
                                : "bg-sky-600 text-white"
                            }`}
                        >
                          {act.icon === "check" && <Check className="w-3.5 h-3.5" />}
                          {act.icon === "message" && <MessageSquare className="w-3.5 h-3.5" />}
                          {act.icon === "invoice" && <FileText className="w-3.5 h-3.5" />}
                          {act.icon === "url" && <Globe className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{act.title}</div>
                          <div className="text-[10px] text-zinc-400 truncate">{act.desc}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-medium shrink-0">{act.date}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* QUICK ACTIONS 2x2 GRID */}
            <div className="space-y-2 pt-1">
              <h3 className="text-sm font-bold text-white">
                Quick Actions
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={primaryLiveUrl || "#"}
                  target={primaryLiveUrl ? "_blank" : undefined}
                  rel={primaryLiveUrl ? "noopener noreferrer" : undefined}
                  onClick={(e) => {
                    if (!primaryLiveUrl) {
                      e.preventDefault();
                      toast.info("Live deployment environment is being provisioned by our DevOps team.");
                    }
                  }}
                  className="bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col justify-between transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-xl bg-sky-950/60 text-sky-400 border border-sky-800/50 flex items-center justify-center shadow-sm">
                      <Globe className="w-4 h-4" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xs font-bold text-white block">
                      Launch App
                    </span>
                    <span className="text-[10px] text-zinc-400 block mt-0.5">
                      {primaryLiveUrl ? "Open live application" : "Deployment in progress"}
                    </span>
                  </div>
                </a>

                <a
                  href="https://wa.me/919849021345?text=Hi%20Arjun,%20checking%20in%20from%20OOMA%20LABS%20Hub."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col justify-between transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 flex items-center justify-center shadow-sm">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xs font-bold text-white block">
                      WhatsApp
                    </span>
                    <span className="text-[10px] text-zinc-400 block mt-0.5">
                      Chat with team
                    </span>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={() => setTeamDiscussionOpen(true)}
                  className="w-full text-left bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-xl bg-purple-950/60 text-purple-400 border border-purple-800/50 flex items-center justify-center shadow-sm">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold text-purple-400 bg-purple-950/80 border border-purple-800/60 px-1.5 py-0.5 rounded-full">
                      {activeProject.comments?.length || 0}
                    </span>
                  </div>
                  <div className="mt-3">
                    <span className="text-xs font-bold text-white block">
                      Team Discussion
                    </span>
                    <span className="text-[10px] text-zinc-400 block mt-0.5">
                      Chat with Team
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("billing")}
                  className="w-full text-left bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col justify-between cursor-pointer transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-8 h-8 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-800/50 flex items-center justify-center shadow-sm">
                      <FileText className="w-4 h-4" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xs font-bold text-white block">
                      View Invoices
                    </span>
                    <span className="text-[10px] text-zinc-400 block mt-0.5">
                      Check & pay invoices
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* INTERACTIVE LIST CARDS */}
            <div className="space-y-2 pt-1">
              {/* Project Team */}
              <button
                type="button"
                onClick={() =>
                  toast.info("Engineering Team: Arjun Mehta (Lead Architect), Sneha Rao (Fullstack), Vikram Joshi (DevOps)")
                }
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0 border border-zinc-700">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Project Team</h4>
                    <p className="text-[10px] text-zinc-400">Contact your dedicated team.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2 overflow-hidden">
                    <WhatsAppAvatar sizeClassName="inline-block h-6 w-6" className="ring-2 ring-zinc-900 shrink-0" alt="Lead Architect" />
                    <WhatsAppAvatar sizeClassName="inline-block h-6 w-6" className="ring-2 ring-zinc-900 shrink-0" alt="Fullstack Engineer" />
                    <WhatsAppAvatar sizeClassName="inline-block h-6 w-6" className="ring-2 ring-zinc-900 shrink-0" alt="DevOps Specialist" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
              </button>

              {/* Key Dates */}
              <button
                type="button"
                onClick={() => setActiveTab("stages")}
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0 border border-zinc-700">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Key Dates</h4>
                    <p className="text-[10px] text-zinc-400">Target Completion</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white">{currentStageTarget}</span>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
              </button>

              {/* Support & Engineering Tickets */}
              <button
                type="button"
                onClick={() => {
                  if (onOpenTicketModal) {
                    onOpenTicketModal();
                  } else {
                    window.open("https://wa.me/919849021345?text=Hi%20OOMA%20LABS%20Support,%20I%20need%20assistance%20with%20my%20project.", "_blank");
                  }
                }}
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0 border border-zinc-700">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">Engineering Support & Tickets</h4>
                      {activeProject.supportTickets?.length > 0 && (
                        <span className="text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 font-bold px-1.5 py-0.2 rounded-full">
                          {activeProject.supportTickets.length}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-400">Raise bugs, change requests, or track active tickets</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>

              {/* Rate Engineering Team & Feedback */}
              <button
                type="button"
                onClick={() => {
                  if (onOpenRatingModal) {
                    onOpenRatingModal();
                  } else {
                    toast.success("Thank you for your feedback! You can rate the delivery anytime.");
                  }
                }}
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-950/60 text-amber-400 flex items-center justify-center shrink-0 border border-amber-800/50">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Rate Engineering Team & Quality</h4>
                    <p className="text-[10px] text-zinc-400">Submit official CSAT rating for Lead Architect & Team</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-800/60">
                    {activeProject.ratings && activeProject.ratings.length > 0
                      ? `${(activeProject.ratings.reduce((acc, r) => acc + (r.overallScore || 5), 0) / activeProject.ratings.length).toFixed(1)} ★`
                      : "Rate Now"}
                  </span>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
              </button>

              {/* About This Project */}
              <button
                type="button"
                onClick={() =>
                  toast.info(
                    `${activeProject.title}: Dedicated SOW tier "${activeProject.tier || "Strategic"}". Built by OOMA LABS engineering team.`
                  )
                }
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center shrink-0 border border-zinc-700">
                    <Info className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">About This Project</h4>
                    <p className="text-[10px] text-zinc-400 line-clamp-1">
                      {activeProject.summary || "Dedicated custom software build by OOMA LABS."}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* =========================================================================
          FLOATING PURPLE GRADIENT CHATBOT BUTTON
         ========================================================================= */}
      <button
        onClick={() => setAiChatOpen(true)}
        className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-gradient-to-r from-[#AA34F8] to-[#DC33CE] text-white shadow-xl shadow-purple-500/30 flex items-center justify-center hover:opacity-95 active:scale-95 transition-all"
        title="OOMA LABS AI Assistant"
      >
        <Bot className="w-6 h-6 lg:w-7 lg:h-7" />
      </button>

      {/* =========================================================================
          BOTTOM STICKY NAVIGATION BAR (MOBILE ONLY, lg:hidden)
          Home, Stages, Billing, Rewards, Hub
         ========================================================================= */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#121316]/95 border-t border-[#27272a] backdrop-blur-md px-2 py-1.5 flex items-center justify-around max-w-xl mx-auto lg:hidden shadow-xl">
        {/* Tab 1: Home */}
        <button
          onClick={() => setActiveTab("home")}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${activeTab === "home" ? "text-emerald-400 font-bold" : "text-zinc-400 hover:text-white font-medium"
            }`}
        >
          <Home className={`w-5 h-5 ${activeTab === "home" ? "stroke-[2.5]" : "stroke-[1.8]"}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Home</span>
          {activeTab === "home" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-0.5" />}
        </button>

        {/* Tab 2: Stages */}
        <button
          onClick={() => setActiveTab("stages")}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${activeTab === "stages" ? "text-emerald-400 font-bold" : "text-zinc-400 hover:text-white font-medium"
            }`}
        >
          <Layers className={`w-5 h-5 ${activeTab === "stages" ? "stroke-[2.5]" : "stroke-[1.8]"}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Stages</span>
          {activeTab === "stages" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-0.5" />}
        </button>

        {/* Tab 3: Billing */}
        <button
          onClick={() => setActiveTab("billing")}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${activeTab === "billing" ? "text-emerald-400 font-bold" : "text-zinc-400 hover:text-white font-medium"
            }`}
        >
          <div className="relative">
            <CreditCard className={`w-5 h-5 ${activeTab === "billing" ? "stroke-[2.5]" : "stroke-[1.8]"}`} />
            {pendingPayments.length > 0 && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">Billing</span>
          {activeTab === "billing" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-0.5" />}
        </button>

        {/* Tab 4: Sharing / Rewards (Apple Fitness 1:1) */}
        <button
          onClick={() => setActiveTab("rewards")}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${activeTab === "rewards"
            ? "text-[#30D158] font-bold"
            : "text-zinc-400 hover:text-white font-medium"
            }`}
        >
          <Users
            className={`w-5 h-5 ${activeTab === "rewards" ? "stroke-[2.5] text-[#30D158]" : "stroke-[1.8]"
              }`}
          />
          <span className="text-[10px] mt-0.5 tracking-tight">Sharing</span>
          {activeTab === "rewards" && <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] mt-0.5" />}
        </button>

        {/* Tab 5: Support */}
        <button
          onClick={() => setActiveTab("hub")}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${activeTab === "hub" ? "text-emerald-400 font-bold" : "text-zinc-400 hover:text-white font-medium"
            }`}
        >
          <Headphones className={`w-5 h-5 ${activeTab === "hub" ? "stroke-[2.5]" : "stroke-[1.8]"}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Support</span>
          {activeTab === "hub" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-0.5" />}
        </button>
      </nav>

      {/* =========================================================================
          HAMBURGER / CLIENT DRAWER MODAL
         ========================================================================= */}
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl max-h-[92vh] flex flex-col">
          {/* Header */}
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a] shrink-0">
            <div className="flex items-center justify-between">
              <OomaLogo variant="dark" size="sm" subtitle="CLIENT WORKSPACE" />
            </div>
            <DialogTitle className="text-base font-black text-white">
              Workspace & Navigation
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {clientUser?.name} · {clientUser?.company || activeProject.company}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 pt-2 pr-1">
            {/* 1. Client Identity Card */}
            <div className="bg-[#121316] p-3 rounded-2xl flex items-center gap-3 border border-[#27272a] shadow-sm">
              <WhatsAppAvatar
                src={clientUser?.avatar}
                alt="Client"
                sizeClassName="w-10 h-10"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{clientUser?.name}</div>
                <div className="text-[11px] text-zinc-400 truncate">{clientUser?.email}</div>
                <div className="text-[10px] text-emerald-400 font-semibold truncate">{clientUser?.company || activeProject.company}</div>
              </div>
            </div>

            {/* 2. Active Project Status & Switcher */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                {clientRelatedProjects.length > 1 ? "Your Projects" : "Current Project"}
              </div>

              {clientRelatedProjects.length > 1 ? (
                <div className="space-y-1">
                  {clientRelatedProjects.map((proj) => {
                    const isSelected = proj.id === activeProject.id;
                    return (
                      <button
                        key={proj.id}
                        onClick={() => {
                          selectProject(proj.id);
                          setMenuOpen(false);
                          toast.success(`Switched to ${proj.title}`);
                        }}
                        className={`w-full p-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors ${isSelected
                          ? "bg-[#27272a] text-emerald-400 font-bold border border-emerald-500/40 shadow-xs"
                          : "bg-[#121316] text-zinc-300 hover:bg-[#27272a] border border-[#27272a]"
                          }`}
                      >
                        <span className="truncate">{proj.title}</span>
                        <span className="text-[10px] opacity-80 font-mono">{proj.overallProgress}%</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-[#121316] border border-[#27272a] text-left space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white truncate max-w-[180px]">{activeProject.title}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.2 rounded-full border border-emerald-800/50">{activeProject.overallProgress}%</span>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500" style={{ width: `${overallProgress}%` }} />
                  </div>
                  <span className="text-[10px] text-zinc-400 font-medium block">
                    Stage {currentStageIdx + 1}: {currentStageName}
                  </span>
                </div>
              )}
            </div>

            {/* 3. Main Portal Navigation Jump Links */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                Portal Sections
              </div>
              {[
                { key: "home" as MobileTabKey, label: "Overview & Metrics", icon: Home },
                { key: "stages" as MobileTabKey, label: "Sprint Stages", icon: Layers, badge: `${completedMilestones}/${totalMilestones}` },
                { key: "billing" as MobileTabKey, label: "Billing & Invoices", icon: CreditCard, badge: pendingPayments.length > 0 ? "Due" : undefined },
                { key: "rewards" as MobileTabKey, label: "VIP Partner Rewards", icon: Gift, badge: "₹5,000" },
                { key: "hub" as MobileTabKey, label: "Team & Support", icon: Headphones },
              ].map(({ key, label, icon: ItemIcon, badge }) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setActiveTab(key);
                      setMenuOpen(false);
                    }}
                    className={`w-full p-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors ${isActive
                      ? "bg-[#27272a] text-white font-bold border border-[#3f3f46]"
                      : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <ItemIcon className={`w-4 h-4 ${isActive ? "text-emerald-400" : "text-zinc-500"}`} />
                      <span>{label}</span>
                    </div>
                    {badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-zinc-800 text-zinc-300">
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4. Quick Actions */}
            <div className="space-y-1 pt-1 border-t border-[#27272a]">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                Quick Actions
              </div>

              {primaryLiveUrl && (
                <button
                  onClick={() => {
                    window.open(primaryLiveUrl, "_blank");
                    setMenuOpen(false);
                  }}
                  className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-emerald-400" />
                    <span>Launch Live App</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                </button>
              )}

              <button
                onClick={() => {
                  setMenuOpen(false);
                  if (onOpenTicketModal) onOpenTicketModal();
                }}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Headphones className="w-4 h-4 text-emerald-400" />
                  <span>Support Desk & Tickets</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              </button>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  setTeamDiscussionOpen(true);
                }}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                  <span>Chat with Engineering</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              </button>

              <a
                href="https://wa.me/919849021345?text=Hi%20Arjun,%20checking%20in%20from%20OOMA%20LABS."
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp Lead Architect</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
              </a>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  if (onOpenRatingModal) onOpenRatingModal();
                }}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 text-amber-400" />
                  <span>Rate Team & Quality</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              </button>
            </div>

            {/* 5. Agency Scope & Admin */}
            <div className="space-y-1 pt-1 border-t border-[#27272a]">
              <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                Workspace & Scope
              </div>

              <Link
                to="/free-quotation"
                onClick={() => setMenuOpen(false)}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-300 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Request New Scope / AI SOW</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              </Link>

              {clientUser?.portalRole === "admin" && (
                <Link
                  to="/portal/admin"
                  onClick={() => setMenuOpen(false)}
                  className="w-full p-2 rounded-xl text-left text-xs font-semibold text-purple-400 hover:text-purple-300 hover:bg-[#27272a] flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Building className="w-4 h-4 text-purple-400" />
                    <span>Admin Manager & Live Sync</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
                </Link>
              )}

              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="w-full p-2 rounded-xl text-left text-xs font-semibold text-zinc-400 hover:text-white hover:bg-[#27272a] flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-zinc-500" />
                  <span>Visit OOMA LABS Site</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              </Link>
            </div>

            {/* 6. Sign Out Button */}
            <button
              onClick={() => {
                logoutClient();
                setMenuOpen(false);
                toast.info("Signed out of client workspace");
                navigate("/portal/login");
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-red-950/40 text-red-400 hover:bg-red-900/50 hover:text-red-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors border border-red-800/50 mt-2 shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          NATIVE ACTIONABLE NOTIFICATIONS MODAL (HYPERLINK NAVIGATION)
         ========================================================================= */}
      <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogContent className="max-w-xs sm:max-w-md rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl max-h-[85vh] flex flex-col">
          <DialogHeader className="text-left space-y-1 pb-3 border-b border-[#27272a] shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-black text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-400" />
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-800/60">
                    {unreadCount} new
                  </span>
                )}
              </DialogTitle>
              {unreadCount > 0 && (
                <button
                  onClick={markAllNotificationsAsRead}
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 hover:underline transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>
            <DialogDescription className="text-xs text-zinc-400">
              Click any notification to navigate directly to that section.
            </DialogDescription>
          </DialogHeader>

          {/* Actionable Notification Feed */}
          <div className="space-y-2 pt-2 flex-1 overflow-y-auto pr-1">
            {notificationsList.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-2 text-zinc-500">
                <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400">
                  <Check className="w-6 h-6 stroke-[2.5]" />
                </div>
                <p className="text-xs font-semibold text-zinc-300">All caught up!</p>
                <p className="text-[11px] text-zinc-500">You don't have any pending alerts right now.</p>
              </div>
            ) : (
              notificationsList.map((notif) => {
                const isRead = readNotificationIds.includes(notif.id);
                const IconComponent = notif.icon;
                return (
                  <div
                    key={notif.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      markNotificationAsRead(notif.id);
                      setNotificationsOpen(false);
                      notif.onNavigate();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        markNotificationAsRead(notif.id);
                        setNotificationsOpen(false);
                        notif.onNavigate();
                      }
                    }}
                    className={`group w-full p-3 sm:p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative select-none ${isRead
                      ? "bg-[#121316] hover:bg-[#27272a] border-[#27272a] text-zinc-300 opacity-90"
                      : "bg-[#18181b] hover:bg-[#27272a] border-emerald-500/40 text-white shadow-sm"
                      }`}
                  >
                    {/* Unread emerald dot */}
                    {!isRead && (
                      <span
                        className="absolute top-3 right-3 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#18181b]"
                        title="Unread"
                      />
                    )}

                    {/* Icon container */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${notif.type === "billing"
                        ? "bg-amber-950/60 text-amber-400 border-amber-800/50"
                        : notif.type === "stage"
                          ? "bg-teal-950/60 text-teal-300 border-teal-800/50"
                          : notif.type === "message"
                            ? "bg-purple-950/60 text-purple-400 border-purple-800/50"
                            : notif.type === "reward"
                              ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/50"
                              : "bg-sky-950/60 text-sky-400 border-sky-800/50"
                        }`}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>

                    {/* Notification content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border ${notif.badgeColor}`}
                        >
                          {notif.badge}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-medium">
                          {notif.time}
                        </span>
                      </div>
                      <h4
                        className={`text-xs font-bold truncate group-hover:text-emerald-400 transition-colors flex items-center gap-1 ${isRead ? "text-zinc-300" : "text-white font-black"
                          }`}
                      >
                        <span>{notif.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-emerald-400 inline" />
                      </h4>
                      <p className="text-[11px] text-zinc-400 leading-snug mt-0.5 line-clamp-2">
                        {notif.description}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          ENGINEERING LOG MODAL (From Stages Screen)
         ========================================================================= */}
      <Dialog open={engineeringLogOpen} onOpenChange={setEngineeringLogOpen}>
        <DialogContent className="max-w-xs sm:max-w-md rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Engineering Team Activity Log
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Direct telemetry from OOMA LABS engineering team
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2 text-xs">
            {milestones.map((m, idx) => (
              <div key={m.id || idx} className="p-3 rounded-xl bg-[#121316] border border-[#27272a] space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-white font-bold">Stage {idx + 1}: {m.title.replace(/^\d+\.\s*/, "")}</strong>
                  <span className="text-[10px] text-zinc-500">{m.completedDate || m.dueDate || "In progress"}</span>
                </div>
                <p className="text-zinc-400 text-[11px]">
                  {m.notes || m.description || "Engineering tasks executed according to SOW specification."}
                </p>
                <div className="text-[10px] text-emerald-400 font-semibold">
                  Status: {m.status === "completed" ? "Completed ✓" : m.status === "in_progress" ? `In Progress (${m.progress}%)` : "Upcoming"}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          INVITE PARTNERS REFERRAL MODAL (From Rewards Screen)
         ========================================================================= */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Share2 className="w-4 h-4 text-emerald-400" />
              Invite Business Partners
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Share your VIP referral link to unlock your {formatINR(creditAmountINR)} credit card!
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div className="bg-[#121316] p-3 rounded-xl border border-[#27272a]">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                Your Referral Code
              </span>
              <div className="text-sm font-black text-emerald-400 font-mono mt-0.5">
                {referralCode}
              </div>
            </div>

            <div className="space-y-1.5">
              <button
                onClick={() => handleCopyReferral()}
                className="w-full bg-white hover:bg-zinc-200 text-black font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md"
              >
                {copiedLink ? <Check className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4 text-black" />}
                <span>{copiedLink ? "Invitation Link Copied!" : "Copy Invitation Link"}</span>
              </button>

              <button
                onClick={() => handleCopyReferral(referralCode)}
                className="w-full bg-[#27272a] hover:bg-[#3f3f46] border border-[#3f3f46] text-zinc-200 font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                {copiedCodeOnly ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-zinc-400" />}
                <span>{copiedCodeOnly ? "Referral Code Copied!" : `Copy Code: ${referralCode}`}</span>
              </button>

              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `Namaste! Want to build an app, website, or intelligent system? Check out OOMA LABS. Use my referral code ${referralCode} to get an instant fee waiver on your project: https://oomalabs.com/free-quotation?ref=${referralCode}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#25D366] hover:bg-[#20ba59] text-black font-extrabold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <MessageSquare className="w-4 h-4 text-black" />
                <span>Share via WhatsApp</span>
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          REAL HUMAN TEAM DISCUSSION MODAL
         ========================================================================= */}
      <Dialog open={teamDiscussionOpen} onOpenChange={setTeamDiscussionOpen}>
        <DialogContent className="max-w-xs sm:max-w-lg rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl flex flex-col h-[75vh]">
          <DialogHeader className="text-left space-y-1 pb-3 border-b border-[#27272a]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-zinc-800 text-white flex items-center justify-center font-bold">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <DialogTitle className="text-sm sm:text-base font-black text-white">
                    Team Discussion
                  </DialogTitle>
                  <DialogDescription className="text-[11px] text-zinc-400 line-clamp-1">
                    Direct messaging with Arjun Mehta and OOMA engineering team
                  </DialogDescription>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-400 border border-purple-800/60">
                {activeProject.comments?.length || 0} Messages
              </span>
            </div>
          </DialogHeader>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto space-y-3 p-1">
            {(!activeProject.comments || activeProject.comments.length === 0) ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500 space-y-2">
                <MessageSquare className="w-8 h-8 text-zinc-600" />
                <p className="text-xs">No comments posted yet. Start the conversation with your engineering team below!</p>
              </div>
            ) : (
              (activeProject.comments || []).map((comment) => {
                const isClient = comment.authorRole === "client" || comment.authorName === clientUser?.name;
                return (
                  <div
                    key={comment.id}
                    className={`flex flex-col ${isClient ? "items-end" : "items-start"} space-y-1`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                      <span className="font-bold text-zinc-300">{comment.authorName}</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-zinc-800 text-zinc-300 border border-zinc-700 uppercase font-semibold">
                        {comment.authorRole === "lead_architect" ? "Lead Architect" : comment.authorRole === "client" ? "Client" : "Engineering Team"}
                      </span>
                      <span>•</span>
                      <span>{comment.timestamp || "Just now"}</span>
                    </div>
                    <div
                      className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed shadow-xs ${isClient
                        ? "bg-emerald-600 text-white rounded-tr-xs"
                        : "bg-[#121316] text-zinc-200 rounded-tl-xs border border-[#27272a]"
                        }`}
                    >
                      {comment.message}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Composer */}
          <form onSubmit={handlePostDiscussion} className="pt-2 border-t border-[#27272a] flex items-center gap-2">
            <Input
              value={discussionInput}
              onChange={(e) => setDiscussionInput(e.target.value)}
              placeholder={`Message team as ${clientUser?.name || "Client"}...`}
              className="bg-[#121316] border-[#27272a] text-white text-xs h-10 rounded-xl placeholder:text-zinc-500"
            />
            <Button
              type="submit"
              disabled={isPostingDiscussion || !discussionInput.trim()}
              className="bg-white hover:bg-zinc-200 text-black h-10 px-3.5 rounded-xl font-extrabold text-xs shrink-0"
            >
              <Send className="w-3.5 h-3.5 text-black" />
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          INTERACTIVE AI ASSISTANT CHAT MODAL
         ========================================================================= */}
      <Dialog open={aiChatOpen} onOpenChange={setAiChatOpen}>
        <DialogContent className="max-w-xs sm:max-w-md rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl flex flex-col h-[75vh]">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-r from-[#AA34F8] to-[#DC33CE] text-white flex items-center justify-center shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              OOMA LABS AI Assistant
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Live SOW, Milestones, and Engineering Support
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1 text-xs">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 leading-relaxed ${msg.sender === "user"
                    ? "bg-gradient-to-r from-[#AA34F8] to-[#DC33CE] text-white font-medium rounded-tr-sm"
                    : "bg-[#121316] text-zinc-200 rounded-tl-sm border border-[#27272a]"
                    }`}
                >
                  {msg.text}
                </div>
                <span className="text-[9px] text-zinc-500 mt-1 px-1">{msg.time}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
            <button
              onClick={() => setChatInput(`What is the status of Stage ${currentStageIdx + 1}?`)}
              className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-[10px] font-semibold whitespace-nowrap transition-colors shrink-0"
            >
              Stage Status?
            </button>
            <button
              onClick={() => setChatInput("How can I pay my pending invoices?")}
              className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-[10px] font-semibold whitespace-nowrap transition-colors shrink-0"
            >
              Pay Invoices?
            </button>
            <button
              onClick={() => setChatInput("Can I talk with lead engineer on WhatsApp?")}
              className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-[10px] font-semibold whitespace-nowrap transition-colors shrink-0"
            >
              WhatsApp Lead?
            </button>
          </div>

          <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-[#27272a]">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask anything about your project..."
              className="flex-1 bg-[#121316] border border-[#27272a] rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#AA34F8] to-[#DC33CE] text-white flex items-center justify-center hover:opacity-90 active:scale-95 transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          HOW REWARDS WORK MODAL
         ========================================================================= */}
      <Dialog open={isRewardsHowModalOpen} onOpenChange={setIsRewardsHowModalOpen}>
        <DialogContent className="max-w-xs sm:max-w-md rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-800/50 flex items-center justify-center">
                <Gift className="w-4 h-4" />
              </div>
              <span>How VIP Partner Rewards Work</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              5-Tier Verification • ₹5,000 Milestone Credit Program
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-xs">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#121316] border border-[#27272a]">
              <div className="w-6 h-6 rounded-full bg-zinc-800 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 border border-zinc-700">
                1
              </div>
              <div>
                <h4 className="font-bold text-white">Share Your Partner Invitation</h4>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Send your unique invitation link or referral code (<code className="font-mono text-emerald-400 font-bold">{referralCode}</code>) to fellow founders and enterprise leaders.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#121316] border border-[#27272a]">
              <div className="w-6 h-6 rounded-full bg-zinc-800 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 border border-zinc-700">
                2
              </div>
              <div>
                <h4 className="font-bold text-white">Client Project Verification</h4>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  When a referred peer joins OOMA LABS, completes scoping, and pays their project initiation advance, they are confirmed as a verified client.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#121316] border border-[#27272a]">
              <div className="w-6 h-6 rounded-full bg-zinc-800 text-white font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 border border-zinc-700">
                3
              </div>
              <div>
                <h4 className="font-bold text-white">₹1,000 Credit per Verified User</h4>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Each verified peer unlocks ₹1,000 credit (20% progress toward your VIP Card reveal).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#451a03]/30 border border-amber-800/80">
              <div className="w-6 h-6 rounded-full bg-amber-500 text-black font-black flex items-center justify-center text-xs shrink-0 mt-0.5">
                4
              </div>
              <div>
                <h4 className="font-bold text-amber-300">₹5,000 VIP Card Unlock</h4>
                <p className="text-[11px] text-amber-200/90 mt-0.5">
                  After 5 verified clients, your physical-grade ₹5,000 VIP Credit Card unlocks with coupon code <code className="font-mono font-bold text-amber-300">OOMA-VERIFIED-5X</code>, valid for 20% instant deduction on your invoices.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#27272a] flex justify-end">
            <Button
              type="button"
              onClick={() => setIsRewardsHowModalOpen(false)}
              className="bg-white hover:bg-zinc-200 text-black text-xs font-extrabold h-9 px-4 rounded-xl shadow-md"
            >
              Got It
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          REWARDS TERMS & CONDITIONS MODAL
         ========================================================================= */}
      <Dialog open={isRewardsTermsModalOpen} onOpenChange={setIsRewardsTermsModalOpen}>
        <DialogContent className="max-w-xs sm:max-w-md rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center justify-center">
                <FileText className="w-4 h-4 text-emerald-400" />
              </div>
              <span>VIP Referral Terms & Conditions</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              OOMA LABS Intelligent Systems • Partner Governance Policy
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-[11px] text-zinc-400 leading-relaxed">
            <div>
              <h4 className="font-bold text-white text-xs mb-1">1. Eligibility</h4>
              <p>
                The VIP Partner Rewards Program is open to all active enterprise clients of OOMA LABS with at least one active or completed Scope of Work (SOW).
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-1">2. Qualified Referral Definition</h4>
              <p>
                A referral is deemed &quot;Verified&quot; only when an organization not previously registered in the OOMA LABS database signs a formal engagement contract and completes their initial milestone advance. Self-referrals or duplicate entity registrations are strictly disqualified.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-1">3. Credit Redemption & Valuation</h4>
              <p>
                Each verified client grants ₹1,000 in credit. Upon reaching 5 verified clients (totaling ₹5,000), the VIP Card coupon code <code className="font-mono font-bold text-emerald-400">OOMA-VERIFIED-5X</code> activates. Credits may be applied toward any milestone payment or future engineering sprint.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-1">4. Tax & Governance</h4>
              <p>
                Credits are applied against the base service fee before 18% GST (SAC: 998314). All deductions are reflected transparently on final tax invoices with Input Tax Credit (ITC) compliance.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#27272a] flex justify-end">
            <Button
              type="button"
              onClick={() => setIsRewardsTermsModalOpen(false)}
              className="bg-[#27272a] hover:bg-[#3f3f46] text-white text-xs font-bold h-9 px-4 rounded-xl border border-[#3f3f46]"
            >
              Close Terms
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PortalMobileView;
