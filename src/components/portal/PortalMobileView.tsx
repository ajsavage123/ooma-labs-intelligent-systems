import React, { useState, useMemo, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  ExternalLink,
  PhoneCall,
  Star,
  X,
  Clock,
  Receipt,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { OomaLogo } from "../OomaLogo";
import { WhatsAppAvatar } from "./WhatsAppAvatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PortalVipCard } from "./PortalVipCard";
import { ReferFriendsBottomSheet } from "./ReferFriendsBottomSheet";
import { AppleFitnessFriendsAvatars } from "./AppleFitnessFriendsAvatars";
import { SkeuoIcon } from "./SkeuoIcon";
import { ScratchCardOverlay } from "./ScratchCardOverlay";
import { getPaymentConfig } from "../../lib/paymentConfig";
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
  onOpenPayModal?: (payment: ClientPayment, initialMethod?: "upi" | "neft") => void;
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
  const [referSheetOpen, setReferSheetOpen] = useState<boolean>(false);
  const rewardScratchKey = `ooma_reward_scratched_${clientUser?.id || "guest"}`;
  const [hasScratchedReward, setHasScratchedReward] = useState<boolean>(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("previewScratch") === "1"
    ) {
      return false;
    }
    try {
      return localStorage.getItem(rewardScratchKey) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("previewScratch") === "1"
    ) {
      setHasScratchedReward(false);
      return;
    }
    try {
      setHasScratchedReward(localStorage.getItem(rewardScratchKey) === "1");
    } catch {
      // ignore storage errors
    }
  }, [rewardScratchKey]);

  useEffect(() => {
    const qTab = searchParams.get("tab") as MobileTabKey;
    if (qTab && ["home", "stages", "billing", "rewards", "hub"].includes(qTab) && qTab !== activeTab) {
      setActiveTabState(qTab);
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

  const [expandedStageId, setExpandedStageId] = useState<string | null>(null);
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

  // Copy states
  const paymentConfig = getPaymentConfig();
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
    (clientUser?.name ? `OOMA-${clientUser.name.split(" ")[0].toUpperCase()}-5X` : "UNLOCK-AT-5");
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
      text: `Hi ${clientUser?.name?.split(" ")[0] || "there"}, tap a topic below or type a question about ${projectDisplayTitle}.`,
      time: "Just now",
    },
  ]);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [chatInput, setChatInput] = useState("");

  const getLiveBotReply = (userText: string): string => {
    const lower = userText.toLowerCase();
    const paidCount = activeProject.payments.filter((p) => p.status === "paid").length;
    const paidTotal = activeProject.payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
    const openTickets = (activeProject.supportTickets || []).filter((t) => t.status !== "resolved");
    const invitesLeft = Math.max(0, requiredReferrals - verifiedReferrals);

    if (lower.includes("invoice") || lower.includes("pay") || lower.includes("bill") || lower.includes("due")) {
      if (pendingPayments.length === 0) {
        return `All caught up! You have 0 pending invoices for ${projectDisplayTitle}. Paid so far: ${paidCount} invoice(s) totaling ${formatINR(paidTotal)}.`;
      }
      const nextDue = pendingPayments[0];
      return `You have ${pendingPayments.length} pending invoice(s) totaling ${formatINR(totalPending)}. Next due: ${nextDue.invoiceNumber || nextDue.milestoneTitle} (${formatINR(nextDue.amount)}). Paid so far: ${formatINR(paidTotal)}.`;
    }
    if (lower.includes("current stage") || lower.includes("deliverable")) {
      const delivs = currentStage?.deliverables?.length || 0;
      return `Stage ${currentStageIdx + 1}: ${currentStageName} is currently at ${currentStageProgress}% (${currentStage?.status === "completed" ? "Completed" : currentStage?.status === "in_progress" ? "In Progress" : "Upcoming"}). Target: ${currentStageTarget}. Deliverables tracked: ${delivs}.`;
    }
    if (lower.includes("stage") || lower.includes("progress") || lower.includes("timeline") || lower.includes("overall")) {
      return `${projectDisplayTitle} is at ${overallProgress}% overall (${completedMilestones}/${totalMilestones} stages complete). Current active stage: Stage ${currentStageIdx + 1} · ${currentStageName} (${currentStageProgress}%).`;
    }
    if (lower.includes("launch") || lower.includes("deadline") || lower.includes("target")) {
      const remaining = Math.max(0, totalMilestones - completedMilestones);
      return `Target launch for ${projectDisplayTitle}: ${activeProject.targetLaunchDate || currentStageTarget}. Remaining stages: ${remaining} of ${totalMilestones}.`;
    }
    if (lower.includes("live") || lower.includes("url") || lower.includes("link") || lower.includes("deploy")) {
      return primaryLiveUrl
        ? `Your live deployment URL for ${projectDisplayTitle} is ${primaryLiveUrl}`
        : `No live deployment URL has been published yet for ${projectDisplayTitle}. It will appear on the Home tab once deployed.`;
    }
    if (lower.includes("ticket") || lower.includes("support") || lower.includes("issue") || lower.includes("bug")) {
      if (openTickets.length === 0) {
        return `You have 0 open support tickets for ${projectDisplayTitle}. You can raise a new request anytime from the Support tab.`;
      }
      const latest = openTickets[0];
      return `You have ${openTickets.length} open ticket(s). Latest: ${latest.ticketNumber} — "${latest.title}" (${latest.status}).`;
    }
    if (lower.includes("reward") || lower.includes("referral") || lower.includes("credit")) {
      return isCardUnlocked
        ? `Your ${formatINR(creditAmountINR)} Reward Card is UNLOCKED (${verifiedReferrals}/${requiredReferrals} verified clients). Use code ${referralCode} on eligible milestone invoices.`
        : `Reward Card progress: ${verifiedReferrals}/${requiredReferrals} verified clients (${invitesLeft} invite${invitesLeft === 1 ? "" : "s"} left to unlock ${formatINR(creditAmountINR)} credit). Your invite code: ${referralCode}.`;
    }
    if (lower.includes("whatsapp") || lower.includes("call") || lower.includes("contact") || lower.includes("lead")) {
      return "You can reach OOMA Labs directly on WhatsApp at +91 94928 27058 or email hello@oomalabs.com.";
    }
    return `Here's a live snapshot for ${projectDisplayTitle}: ${overallProgress}% complete (${completedMilestones}/${totalMilestones} stages), ${pendingPayments.length} pending invoice(s) (${formatINR(totalPending)}), and ${openTickets.length} open ticket(s). Tap any keyword below for details!`;
  };

  const sendChatText = (text: string) => {
    const userText = text.trim();
    if (!userText) return;
    const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setChatMessages((prev) => [...prev, { sender: "user", text: userText, time: timeNow }]);
    setChatInput("");
    setIsBotTyping(true);
    setTimeout(() => {
      const botReply = getLiveBotReply(userText);
      const replyTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setChatMessages((prev) => [...prev, { sender: "bot", text: botReply, time: replyTime }]);
      setIsBotTyping(false);
    }, 1200);
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    sendChatText(chatInput);
  };

  const handleCopyGst = async () => {
    if (!paymentConfig.companyGstin) {
      toast.error("GSTIN is not configured.");
      return;
    }
    const ok = await safeCopyToClipboard(paymentConfig.companyGstin, "GSTIN copied to clipboard!");
    if (ok) {
      setCopiedGst(true);
      setTimeout(() => setCopiedGst(false), 2000);
    }
  };

  const shareableInviteUrl = `https://www.oomalabs.com/invite/${encodeURIComponent(referralCode)}`;

  const handleCopyReferral = async (overrideText?: string) => {
    const textToCopy = overrideText || shareableInviteUrl;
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

  const handlePayClick = (payment: ClientPayment, initialMethod?: "upi" | "neft") => {
    if (onOpenPayModal) {
      onOpenPayModal(payment, initialMethod);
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
        description: latestTicket.description || `Ticket is currently in ${latestTicket.status}. Assigned engineer: ${latestTicket.assignedEngineer || "OOMA Labs Team"}.`,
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

    // 5. Reward Card Referral Status
    if (referrals) {
      list.push({
        id: `notif-reward-${activeProject.id}`,
        type: "reward",
        title: isCardUnlocked ? "Reward Card Unlocked" : "Reward Program Active",
        description: isCardUnlocked
          ? `Congratulations! ${verifiedReferrals}/${requiredReferrals} clients verified. Your ${formatINR(creditAmountINR)} credit and 20% lifetime discount are ready to apply.`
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

  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`ooma_dismissed_notifs_${activeProject.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");

  const visibleNotifications = useMemo(
    () => notificationsList.filter((n) => !dismissedNotificationIds.includes(n.id)),
    [notificationsList, dismissedNotificationIds]
  );

  const filteredNotifications = useMemo(
    () =>
      notifFilter === "unread"
        ? visibleNotifications.filter((n) => !readNotificationIds.includes(n.id))
        : visibleNotifications,
    [visibleNotifications, readNotificationIds, notifFilter]
  );

  const dismissNotification = (id: string) => {
    setDismissedNotificationIds((prev) => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      try {
        localStorage.setItem(`ooma_dismissed_notifs_${activeProject.id}`, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const clearAllNotifications = () => {
    const allIds = notificationsList.map((n) => n.id);
    setDismissedNotificationIds(allIds);
    try {
      localStorage.setItem(`ooma_dismissed_notifs_${activeProject.id}`, JSON.stringify(allIds));
    } catch (e) {
      console.error(e);
    }
    toast.success("Notifications cleared");
  };

  const unreadCount = useMemo(() => {
    return visibleNotifications.filter((n) => !readNotificationIds.includes(n.id)).length;
  }, [visibleNotifications, readNotificationIds]);

  return (
    <div className="w-full h-[100dvh] bg-[#09090b] text-white font-sans flex flex-col select-none overflow-hidden">
      {/* =========================================================================
          TOP HEADER - UNIFIED RESPONSIVE (MOBILE & DESKTOP)
          Mobile: Sleek dark bar, logo, notification bell, avatar, hamburger menu
          Desktop: Sleek dark bar, logo, project dropdown, 5 top navigation tabs,
                   admin manager, notification bell, user profile dropdown
         ========================================================================= */}
      <header className="shrink-0 z-30 bg-[#121316]/95 border-b border-[#27272a] backdrop-blur-md px-4 lg:px-8 py-3 shadow-md">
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
                to="/oomaadmin"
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

                <DropdownMenuItem
                  onClick={() => { if (primaryLiveUrl) window.open(primaryLiveUrl, "_blank"); }}
                  className={`text-xs flex items-center gap-2 p-2 rounded-xl ${!primaryLiveUrl ? "text-zinc-500 cursor-not-allowed hover:bg-transparent" : "text-zinc-300 hover:text-white hover:bg-[#27272a] cursor-pointer"}`}
                >
                  <Globe className={`w-3.5 h-3.5 ${!primaryLiveUrl ? "text-zinc-500" : "text-emerald-400"}`} />
                  <span>Launch Live App ↗</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => window.open("https://wa.me/919492827058?text=Hi%20OOMA%20Labs,%20checking%20in%20from%20the%20Client%20Portal.", "_blank")}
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
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Request New Quote</span>
                  </Link>
                </DropdownMenuItem>

                {clientUser?.portalRole === "admin" && (
                  <DropdownMenuItem asChild>
                    <Link
                      to="/oomaadmin"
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
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] px-4 pt-4 lg:pt-6 pb-20 lg:pb-12 max-w-xl lg:max-w-4xl xl:max-w-5xl mx-auto w-full space-y-4 lg:space-y-6">
        {/* =======================================================================
            TAB 1: HOME / PROJECT OVERVIEW (1:1 CLONE OF SCREENSHOT 1 & SCREENSHOT 5)
           ======================================================================= */}
        {activeTab === "home" && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Title & Subtitle - Display user name AND business name */}
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
                {clientUser?.name ? `Hi, ${clientUser.name}` : "Project overview"}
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
              {/* Header: High-Tech Project Glyph + Title + Active/Live Badge (taps to Stages) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab("stages")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveTab("stages");
                  }
                }}
                className="flex items-start gap-3 cursor-pointer active:scale-[0.99] transition-transform"
              >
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
                      "Track your project stages, team updates, live links, and invoices in one place."}
                  </p>
                </div>
              </div>

              {/* Overall Progress Block (taps to Stages) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab("stages")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveTab("stages");
                  }
                }}
                className="pt-1 cursor-pointer group active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 mb-1">
                  <span>Overall progress</span>
                  <span className="text-emerald-400/90 group-hover:text-emerald-300 transition-colors">
                    View stages →
                  </span>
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

              {/* Stage Progress Item (taps to Stages) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab("stages")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveTab("stages");
                  }
                }}
                className="pt-2 border-t border-[#27272a] space-y-1.5 cursor-pointer active:scale-[0.99] transition-transform"
              >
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
                  href={primaryLiveUrl || "#"}
                  target={primaryLiveUrl ? "_blank" : undefined}
                  rel={primaryLiveUrl ? "noopener noreferrer" : undefined}
                  onClick={(e) => {
                    if (!primaryLiveUrl) {
                      e.preventDefault();
                      toast.info("Your live app link isn't published yet. We'll notify you once it's live.");
                    }
                  }}
                  className={`bg-white ${!primaryLiveUrl ? "opacity-60 hover:bg-white/90" : "hover:bg-zinc-200"} text-black font-extrabold text-xs py-2.5 px-3 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]`}
                >
                  <Globe className={`w-3.5 h-3.5 ${!primaryLiveUrl ? "opacity-50" : ""}`} />
                  <span>Launch app</span>
                  <span className="text-[11px]">↗</span>
                </a>

                <a
                  href="https://wa.me/919492827058?text=Hi%20OOMA%20Labs,%20checking%20in%20on%20my%20project."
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
                  <SkeuoIcon icon={FileText} tone="amber" size="md" />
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

              {/* Card 2: Reward */}
              <div
                onClick={() => setActiveTab("rewards")}
                className="bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-md hover:border-[#3f3f46] cursor-pointer active:scale-[0.98] transition-all flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <SkeuoIcon icon={Gift} tone="emerald" size="md" />
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </div>
                <div className="mt-2.5">
                  <span className="text-[11px] font-medium text-zinc-400 block">
                    Reward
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
                  <SkeuoIcon icon={Layers} tone="slate" size="md" />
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
                  <SkeuoIcon icon={Globe} tone="sky" size="md" />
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
                <SkeuoIcon icon={CreditCard} tone="amber" size="md" />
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
                    <Clock className="w-4 h-4 text-zinc-400" />
                  </div>
                  <h4 className="text-xs font-bold text-zinc-200">No activity yet</h4>
                  <p className="text-[11px] text-zinc-400 max-w-xs mx-auto leading-relaxed">
                    Stage updates, invoices, and team messages will appear here as your project progresses.
                  </p>
                </div>
              ) : (
                dynamicActivities.slice(0, 3).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      if (act.icon === "invoice") {
                        setActiveTab("billing");
                      } else if (act.icon === "message") {
                        setTeamDiscussionOpen(true);
                      } else if (act.icon === "url") {
                        if (primaryLiveUrl) {
                          window.open(primaryLiveUrl, "_blank", "noopener,noreferrer");
                        } else {
                          setActiveTab("hub");
                        }
                      } else {
                        setActiveTab("stages");
                      }
                    }}
                    className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border border-[#27272a] shadow-sm hover:border-[#3f3f46] active:scale-[0.99] transition-all flex items-start gap-3 cursor-pointer"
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
                  </button>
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
                <h3 className="text-sm font-bold text-white">
                  Overall progress
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {completedMilestones} of {totalMilestones} stages complete
                </p>
                {currentStageName && completedMilestones < totalMilestones && (
                  <p className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
                    Current: Stage {currentStageIdx + 1} · {currentStageName}
                  </p>
                )}
              </div>
            </div>

            {/* VERTICAL TIMELINE */}
            <div className="relative pl-8 space-y-2.5">
              {/* Vertical connector line */}
              <div className="absolute left-[11px] top-5 bottom-5 w-0.5 bg-zinc-800" />

              {[...milestones]
                .sort((a, b) => ((a as ProjectMilestone & { sortOrder?: number }).sortOrder ?? 0) - ((b as ProjectMilestone & { sortOrder?: number }).sortOrder ?? 0))
                .map((milestone, idx) => {
                const isCompleted = milestone.status === "completed";
                const isInProgress = milestone.status === "in_progress";
                const stageKey = milestone.id || `stage-${idx}`;
                const isExpanded = expandedStageId === stageKey || (expandedStageId === null && isInProgress);
                const fallback = CANONICAL_6_STAGES[idx];
                const stageCleanTitle = milestone.title
                  ? milestone.title.replace(/^\d+\.\s*/, "")
                  : (fallback ? fallback.title.replace(/^\d+\.\s*/, "") : `Stage ${idx + 1}`);
                const stageNote = milestone.notes || milestone.description || fallback?.defaultNotes || "";
                const stageDate = isCompleted
                  ? (milestone.completedDate || "Completed")
                  : (milestone.dueDate ? milestone.dueDate.replace(/^(Target:\s*)+/i, "") : "Scheduled");
                const progressVal = milestone.progress ?? (isCompleted ? 100 : isInProgress ? 40 : 0);

                return (
                  <div key={stageKey} className="relative">
                    {/* Single Timeline Node Circle with Number or Checkmark */}
                    <div
                      className={`absolute -left-8 top-3.5 w-6 h-6 rounded-full flex items-center justify-center ring-4 ring-[#09090b] z-10 shrink-0 text-[10px] font-bold ${isCompleted
                        ? "bg-emerald-500 text-black"
                        : isInProgress
                          ? "bg-teal-400 text-black ring-teal-950 animate-pulse"
                          : "bg-[#18181b] border border-zinc-700 text-zinc-400"
                        }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                    </div>

                    {/* Expandable Stage Card */}
                    <button
                      type="button"
                      onClick={() => setExpandedStageId(isExpanded ? "__none__" : stageKey)}
                      className={`w-full text-left bg-[#18181b] rounded-2xl p-3.5 sm:p-4 border transition-colors touch-manipulation ${
                        isExpanded ? "border-zinc-600/80" : "border-[#27272a] hover:border-[#3f3f46]"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-[13px] font-bold text-white truncate">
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
                              {isCompleted ? "Done" : isInProgress ? `${progressVal}%` : "Upcoming"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[10.5px] text-zinc-500 mt-1 font-medium">
                            <span>{stageDate}</span>
                            {isInProgress && (
                              <>
                                <span>·</span>
                                <span className="text-teal-300">Active</span>
                              </>
                            )}
                          </div>

                          {isInProgress && (
                            <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-2">
                              <div
                                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                                style={{ width: `${progressVal}%` }}
                              />
                            </div>
                          )}

                          {stageNote && (
                            <p className={`text-[11.5px] text-zinc-400 mt-1.5 leading-relaxed ${isExpanded ? "" : "line-clamp-1"}`}>
                              {stageNote}
                            </p>
                          )}

                          {isExpanded && milestone.deliverables && milestone.deliverables.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-white/[0.06] space-y-1.5">
                              <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block">
                                Deliverables
                              </span>
                              <div className="space-y-1.5">
                                {milestone.deliverables.map((deliv, dIdx) => (
                                  <div key={dIdx} className="flex items-start gap-2 text-[11.5px] text-zinc-300 leading-snug">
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

                        <ChevronDown
                          className={`w-4 h-4 text-zinc-500 shrink-0 mt-0.5 transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-zinc-300" : ""
                          }`}
                        />
                      </div>
                    </button>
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
            {paymentConfig.companyGstin && (
              <div className="bg-[#18181b] border border-[#27272a] rounded-xl p-3 sm:p-3.5 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-zinc-300">
                    GSTIN: {paymentConfig.companyGstin}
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
            )}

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
                              <span>Payment Details</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold px-2.5 py-1 rounded-lg mt-1">
                              <Check className="w-3 h-3" />
                              Paid
                            </span>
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
                  Payments verified by our billing team and credited to OOMA LABS Intelligent Systems.
                </p>
              </div>
            )}

            {billingSubTab === "documents" && (
              <div className="bg-[#18181b] rounded-2xl p-4 sm:p-5 border border-[#27272a] shadow-sm text-center space-y-2">
                <FileText className="w-8 h-8 text-emerald-400 mx-auto" />
                <h4 className="text-xs font-bold text-white">Tax Documents & SOW Agreement</h4>
                <p className="text-[11px] text-zinc-400">
                  Your signed SOW, MSA and GST invoices are available on request — email hello@oomalabs.com.
                </p>
              </div>
            )}

            {/* PAYMENT METHODS SECTION */}
            {payments.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Payment Methods
                  </h3>
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full">
                    Manual Verification
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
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
                    <span className="text-[11px] font-bold text-zinc-300 group-hover:text-white mt-1">UPI / QR</span>
                  </button>

                  {/* 2. NEFT / RTGS */}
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
                </div>
              </div>
            )}

            {/* GST INVOICES BANNER (taps to Invoices list) */}
            <button
              type="button"
              onClick={() => {
                setBillingSubTab("invoices");
                toast.info("Invoices issued by our billing team are emailed to your registered address.");
              }}
              className="w-full text-left bg-[#18181b] border border-[#27272a] hover:border-[#3f3f46] active:scale-[0.99] rounded-2xl p-3.5 sm:p-4 flex items-center justify-between shadow-sm transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <SkeuoIcon icon={FileText} tone="emerald" size="md" />
                <div>
                  <h4 className="text-xs font-bold text-white">
                    GST Invoices
                  </h4>
                  <p className="text-[10px] text-zinc-400 leading-tight mt-0.5">
                    Invoices issued by our billing team are emailed to your registered address. GST as applicable (SAC 998314).
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>
          </div>
        )}

        {/* =======================================================================
            TAB 4: REWARDS — NEW REWARD CARD FIRST -> GET STARTED OPENS POPUP
           ======================================================================= */}
        {activeTab === "rewards" && (
          <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-12rem)] py-3 sm:py-6 px-1 sm:px-2 text-center animate-in fade-in duration-200">
            <AppleFitnessFriendsAvatars className="mb-3 sm:mb-5 scale-90 sm:scale-100" />

            <div className="space-y-1 sm:space-y-1.5 mb-4 sm:mb-6 max-w-[290px] sm:max-w-xs">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                Oomalabs Reward Card
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-snug sm:leading-relaxed">
                Refer {requiredReferrals} verified clients to unlock {formatINR(creditAmountINR)} in milestone credits.
              </p>
            </div>

            <ScratchCardOverlay
              userId={clientUser?.id}
              amountLabel={formatINR(creditAmountINR)}
              onReveal={() => setHasScratchedReward(true)}
              className="w-full max-w-[300px] sm:max-w-[380px] aspect-[1000/629] rounded-2xl overflow-hidden shadow-[0_20px_50px_-15px_rgba(124,58,237,0.55)] border border-white/10 mb-4 sm:mb-6 transition-transform duration-300 hover:scale-[1.02]"
            >
              <img
                src="/ooma-vip-card.png"
                alt="Oomalabs ₹5,000 Reward Card"
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
              />
            </ScratchCardOverlay>

            <AnimatePresence>
              {hasScratchedReward && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="w-full max-w-[300px] sm:max-w-[360px] space-y-3 sm:space-y-4"
                >
                  <div className="px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-400 font-medium">
                        {isCardUnlocked ? "Card status" : "Verified progress"}
                      </span>
                      <span className={`text-xs font-semibold tabular-nums ${isCardUnlocked ? "text-emerald-400" : "text-white"}`}>
                        {isCardUnlocked ? "Unlocked (5 / 5)" : `${verifiedReferrals} / ${requiredReferrals} Verified`}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          isCardUnlocked
                            ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                            : "bg-gradient-to-r from-violet-500 to-emerald-400"
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${referralPercent}%` }}
                        transition={{ duration: 0.55, ease: "easeOut" }}
                      />
                    </div>
                  </div>

                  {isCardUnlocked && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("billing")}
                      className="w-full min-h-[46px] h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-black text-[13.5px] font-bold transition-all shadow-lg touch-manipulation"
                    >
                      Apply on Invoice ({referrals?.unlockedCouponCode || "20% Off"})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setReferSheetOpen(true)}
                    className="w-full min-h-[48px] h-12 rounded-full bg-[#D8D8DC] hover:bg-white active:scale-[0.98] text-[#0A0A0C] text-[14px] font-semibold transition-all shadow-lg touch-manipulation"
                  >
                    {isCardUnlocked ? "Invite More Friends" : "Get Started"}
                  </button>

                  <div className="flex items-center justify-center gap-3 pt-1 text-[11.5px] font-medium text-zinc-400">
                    <button
                      type="button"
                      onClick={() => setIsRewardsHowModalOpen(true)}
                      className="hover:text-white underline-offset-4 hover:underline transition-colors touch-manipulation"
                    >
                      How it works
                    </button>
                    <span className="text-zinc-600" aria-hidden="true">•</span>
                    <button
                      type="button"
                      onClick={() => setIsRewardsTermsModalOpen(true)}
                      className="hover:text-white underline-offset-4 hover:underline transition-colors touch-manipulation"
                    >
                      Terms &amp; Conditions
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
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
                  className={`bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm ${!primaryLiveUrl ? "opacity-65 border-zinc-800/60" : "hover:border-[#3f3f46]"} active:scale-[0.98] flex flex-col justify-between transition-all cursor-pointer`}
                >
                  <div className="flex items-start justify-between">
                    <SkeuoIcon icon={Globe} tone="sky" size="md" className={!primaryLiveUrl ? "opacity-60" : ""} />
                    <ChevronRight className={`w-4 h-4 ${!primaryLiveUrl ? "opacity-50" : "text-zinc-500"}`} />
                  </div>
                  <div className="mt-3">
                    <span className={`text-xs font-bold ${!primaryLiveUrl ? "text-zinc-500" : "text-white"} block`}>
                      Launch App
                    </span>
                    <span className={`text-[10px] ${!primaryLiveUrl ? "text-zinc-500" : "text-zinc-400"} block mt-0.5`}>
                      {primaryLiveUrl ? "Open live application" : "Deployment in progress"}
                    </span>
                  </div>
                </a>

                <a
                  href="https://wa.me/919492827058?text=Hi%20OOMA%20Labs,%20checking%20in%20from%20the%20Client%20Portal."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#18181b] hover:bg-[#27272a] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex flex-col justify-between transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <SkeuoIcon icon={MessageSquare} tone="emerald" size="md" />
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
                    <SkeuoIcon icon={MessageSquare} tone="violet" size="md" />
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
                    <SkeuoIcon icon={FileText} tone="amber" size="md" />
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
                  toast.info("OOMA Labs Engineering Team · hello@oomalabs.com · +91 94928 27058")
                }
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <SkeuoIcon icon={Users} tone="blue" size="md" />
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
                  <SkeuoIcon icon={Calendar} tone="slate" size="md" />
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
                    window.open("https://wa.me/919492827058?text=Hi%20OOMA%20LABS%20Support,%20I%20need%20assistance%20with%20my%20project.", "_blank");
                  }
                }}
                className="w-full text-left bg-[#18181b] rounded-2xl p-3.5 border border-[#27272a] shadow-sm hover:border-[#3f3f46] flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3">
                  <SkeuoIcon icon={Headphones} tone="emerald" size="md" />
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
                  <SkeuoIcon icon={ShieldCheck} tone="amber" size="md" />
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
                  <SkeuoIcon icon={Info} tone="sky" size="md" />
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
      <nav className="shrink-0 z-40 bg-[#121316]/95 border-t border-[#27272a] backdrop-blur-md px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around w-full lg:hidden shadow-xl">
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

        {/* Tab 4: Sharing / Rewards (Reward Card -> Get Started Popup) */}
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
          <span className="text-[10px] mt-0.5 tracking-tight">Rewards</span>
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
          HAMBURGER / CLIENT DRAWER — NATIVE BOTTOM SHEET ON MOBILE
         ========================================================================= */}
      <AnimatePresence>
        {menuOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace menu"
          >
            {/* Dimmed backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            />

            {/* Sheet container */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 340 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.4 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100 || info.velocity.y > 500) {
                  setMenuOpen(false);
                }
              }}
              className="relative z-10 w-full max-w-[440px] max-h-[84dvh] rounded-t-[28px] sm:rounded-[28px] bg-[#141416] border-t border-x sm:border border-white/[0.08] shadow-[0_-20px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
            >
              {/* Drag handle (mobile) */}
              <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0 touch-none">
                <div className="w-10 h-1 rounded-full bg-white/20" />
              </div>

              {/* Compact single-row header with client identity + close button */}
              <div className="flex items-center gap-3 px-4 sm:px-5 pt-2 pb-3.5 border-b border-white/[0.06] shrink-0">
                <WhatsAppAvatar
                  src={clientUser?.avatar}
                  alt="Client"
                  sizeClassName="w-10 h-10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white truncate leading-tight">
                    {clientUser?.name || "Client"}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate leading-tight mt-0.5">
                    {clientUser?.company || activeProject.company}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-zinc-300 transition-colors shrink-0 touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable grouped body */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4">
                {/* 1. Active Project Status / Switcher */}
                {clientRelatedProjects.length > 1 ? (
                  <div className="space-y-1.5">
                    <div className="px-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      Your Projects
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] divide-y divide-white/[0.06] overflow-hidden">
                      {clientRelatedProjects.map((proj) => {
                        const isSelected = proj.id === activeProject.id;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => {
                              selectProject(proj.id);
                              setMenuOpen(false);
                              toast.success(`Switched to ${proj.title}`);
                            }}
                            className={`w-full min-h-[46px] px-3.5 py-2.5 text-left text-[13px] font-semibold flex items-center justify-between transition-colors touch-manipulation ${isSelected
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "text-zinc-200 hover:bg-white/[0.04]"
                              }`}
                          >
                            <span className="truncate pr-2">{proj.title}</span>
                            <span className="text-[11px] font-mono opacity-80 shrink-0">{proj.overallProgress}%</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="px-3.5 py-3 rounded-2xl bg-white/[0.04] border border-white/[0.06] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-white truncate">{activeProject.title}</span>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full shrink-0">
                        {activeProject.overallProgress}%
                      </span>
                    </div>
                    <div className="w-full bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${overallProgress}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-zinc-400 block">
                      Stage {currentStageIdx + 1}: {currentStageName}
                    </span>
                  </div>
                )}

                {/* 2. Portal Sections (grouped iOS-style list) */}
                <div className="space-y-1.5">
                  <div className="px-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Navigation
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] divide-y divide-white/[0.06] overflow-hidden">
                    {[
                      { key: "home" as MobileTabKey, label: "Overview & Metrics", icon: Home },
                      { key: "stages" as MobileTabKey, label: "Sprint Stages", icon: Layers, badge: `${completedMilestones}/${totalMilestones}` },
                      { key: "billing" as MobileTabKey, label: "Billing & Invoices", icon: CreditCard, badge: pendingPayments.length > 0 ? "Due" : undefined },
                      { key: "rewards" as MobileTabKey, label: "Reward Program", icon: Gift, badge: "₹5,000" },
                      { key: "hub" as MobileTabKey, label: "Team & Support", icon: Headphones },
                    ].map(({ key, label, icon: ItemIcon, badge }) => {
                      const isActive = activeTab === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setActiveTab(key);
                            setMenuOpen(false);
                          }}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium flex items-center justify-between transition-colors touch-manipulation active:bg-white/[0.08] ${isActive ? "bg-white/[0.06] text-white font-semibold" : "text-zinc-200 hover:bg-white/[0.04]"
                            }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <ItemIcon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-emerald-400" : "text-zinc-400"}`} />
                            <span className="truncate">{label}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {badge && (
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge === "Due"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-white/[0.08] text-zinc-300"
                                  }`}
                              >
                                {badge}
                              </span>
                            )}
                            <ChevronRight className="w-4 h-4 text-zinc-600" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Quick Actions (grouped list) */}
                <div className="space-y-1.5">
                  <div className="px-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    Quick Actions
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] divide-y divide-white/[0.06] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => { if (primaryLiveUrl) { window.open(primaryLiveUrl, "_blank"); setMenuOpen(false); } }}
                      disabled={!primaryLiveUrl}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium flex items-center justify-between transition-colors touch-manipulation ${!primaryLiveUrl ? "text-zinc-500 opacity-60 cursor-not-allowed" : "text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08]"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <Globe className={`w-[18px] h-[18px] ${!primaryLiveUrl ? "text-zinc-500" : "text-emerald-400"}`} />
                        <span>Launch Live App</span>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-600" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (onOpenTicketModal) onOpenTicketModal();
                      }}
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                    >
                      <div className="flex items-center gap-3">
                        <Headphones className="w-[18px] h-[18px] text-emerald-400" />
                        <span>Support Desk & Tickets</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setTeamDiscussionOpen(true);
                      }}
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                    >
                      <div className="flex items-center gap-3">
                        <MessageSquare className="w-[18px] h-[18px] text-purple-400" />
                        <span>Chat with Engineering</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600" />
                    </button>

                    <a
                      href="https://wa.me/919492827058?text=Hi%20OOMA%20Labs,%20checking%20in%20from%20the%20Client%20Portal."
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                    >
                      <div className="flex items-center gap-3">
                        <PhoneCall className="w-[18px] h-[18px] text-emerald-400" />
                        <span>WhatsApp Support</span>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-600" />
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (onOpenRatingModal) onOpenRatingModal();
                      }}
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                    >
                      <div className="flex items-center gap-3">
                        <Star className="w-[18px] h-[18px] text-amber-400" />
                        <span>Rate Team & Quality</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-600" />
                    </button>
                  </div>
                </div>

                {/* 4. Workspace & Links */}
                <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] divide-y divide-white/[0.06] overflow-hidden">
                  <Link
                    to="/free-quotation"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-200 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-[18px] h-[18px] text-emerald-400" />
                      <span>Request New Quote</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-600" />
                  </Link>

                  {clientUser?.portalRole === "admin" && (
                    <Link
                      to="/oomaadmin"
                      onClick={() => setMenuOpen(false)}
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-semibold text-purple-300 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                    >
                      <div className="flex items-center gap-3">
                        <Building className="w-[18px] h-[18px] text-purple-400" />
                        <span>Admin Manager & Live Sync</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-purple-400" />
                    </Link>
                  )}

                  <Link
                    to="/"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-zinc-300 hover:bg-white/[0.04] active:bg-white/[0.08] flex items-center justify-between transition-colors touch-manipulation"
                  >
                    <div className="flex items-center gap-3">
                      <Globe className="w-[18px] h-[18px] text-zinc-400" />
                      <span>Visit OOMA LABS Site</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-600" />
                  </Link>
                </div>

                {/* 5. Sign Out */}
                <button
                  type="button"
                  onClick={() => {
                    logoutClient();
                    setMenuOpen(false);
                    toast.info("Signed out of client workspace");
                    navigate("/portal/login");
                  }}
                  className="w-full min-h-[48px] rounded-2xl bg-red-500/10 hover:bg-red-500/20 active:scale-[0.99] text-red-400 font-semibold text-[14px] flex items-center justify-center gap-2 transition-all border border-red-500/25 touch-manipulation"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          NATIVE NOTIFICATION CENTER — BOTTOM SHEET ON MOBILE
         ========================================================================= */}
      <AnimatePresence>
        {notificationsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
          >
            {/* Dimmed backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setNotificationsOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            />

            {/* Bottom Sheet Container */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 340 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.4 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100 || info.velocity.y > 500) {
                  setNotificationsOpen(false);
                }
              }}
              className="relative z-10 w-full max-w-[460px] max-h-[82dvh] rounded-t-[28px] sm:rounded-[28px] bg-[#141416] border-t border-x sm:border border-white/[0.08] shadow-[0_-20px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
            >
              {/* Mobile drag handle */}
              <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0 touch-none">
                <div className="w-10 h-1 rounded-full bg-white/20" />
              </div>

              {/* Header */}
              <div className="px-4 sm:px-5 pt-2 pb-3 border-b border-white/[0.06] shrink-0 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-[16px] font-bold text-white tracking-tight">
                      Notifications
                    </h2>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 tabular-nums">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    aria-label="Close notifications"
                    className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-zinc-300 transition-colors shrink-0 touch-manipulation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Segmented Filter + Bulk Actions */}
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center p-0.5 rounded-full bg-white/[0.05] border border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setNotifFilter("all")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors touch-manipulation ${notifFilter === "all" ? "bg-white text-[#09090b]" : "text-zinc-400 hover:text-white"
                        }`}
                    >
                      All ({visibleNotifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifFilter("unread")}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors touch-manipulation ${notifFilter === "unread" ? "bg-white text-[#09090b]" : "text-zinc-400 hover:text-white"
                        }`}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsAsRead}
                        className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors touch-manipulation"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark read</span>
                      </button>
                    )}
                    {visibleNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllNotifications}
                        className="text-[11px] font-semibold text-zinc-400 hover:text-red-400 transition-colors touch-manipulation"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Actionable Feed (Tap to read & jump, swipe left or tap × to dismiss) */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 py-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-2">
                {filteredNotifications.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-2 text-zinc-500">
                    <div className="w-12 h-12 rounded-full bg-white/[0.06] flex items-center justify-center text-emerald-400">
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <p className="text-sm font-semibold text-zinc-200">
                      {notifFilter === "unread" ? "No unread alerts" : "All caught up"}
                    </p>
                    <p className="text-xs text-zinc-500 max-w-[240px]">
                      {notifFilter === "unread"
                        ? "You have read every notification for this project."
                        : "New billing, stage, and support updates will appear here."}
                    </p>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {filteredNotifications.map((notif) => {
                      const isRead = readNotificationIds.includes(notif.id);
                      const IconComponent = notif.icon;
                      return (
                        <motion.div
                          key={notif.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -240, transition: { duration: 0.2 } }}
                          drag="x"
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={{ left: 0.5, right: 0.05 }}
                          onDragEnd={(_, info) => {
                            if (info.offset.x < -85 || info.velocity.x < -450) {
                              dismissNotification(notif.id);
                            }
                          }}
                          className={`group relative w-full rounded-2xl border p-3.5 text-left transition-colors flex items-start gap-3 cursor-pointer select-none touch-pan-y ${isRead
                            ? "bg-white/[0.025] border-white/[0.05] text-zinc-300"
                            : "bg-white/[0.06] border-emerald-500/35 text-white"
                            }`}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            setNotificationsOpen(false);
                            notif.onNavigate();
                          }}
                        >
                          {/* Icon tile */}
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${notif.type === "billing"
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              : notif.type === "stage"
                                ? "bg-teal-500/15 text-teal-300 border-teal-500/30"
                                : notif.type === "message"
                                  ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
                                  : notif.type === "reward"
                                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                    : "bg-sky-500/15 text-sky-300 border-sky-500/30"
                              }`}
                          >
                            <IconComponent className="w-[18px] h-[18px]" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0 pr-5">
                            <div className="flex items-center gap-2 mb-0.5">
                              {!isRead && (
                                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-label="Unread" />
                              )}
                              <h4 className={`text-[13px] leading-tight truncate ${isRead ? "font-semibold text-zinc-300" : "font-bold text-white"}`}>
                                {notif.title}
                              </h4>
                            </div>
                            <p className="text-[12px] text-zinc-400 leading-snug line-clamp-2 mt-0.5">
                              {notif.description}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5 text-[10.5px] text-zinc-500">
                              <span className="font-semibold text-zinc-400">{notif.badge}</span>
                              <span>·</span>
                              <span>{notif.time}</span>
                            </div>
                          </div>

                          {/* Dismiss button */}
                          <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notif.id);
                            }}
                            className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full hover:bg-white/[0.1] flex items-center justify-center text-zinc-500 hover:text-white transition-colors touch-manipulation"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}

                {visibleNotifications.length > 0 && (
                  <p className="text-[10.5px] text-zinc-600 text-center pt-1 pb-1 sm:hidden">
                    Swipe left on an alert to dismiss
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
          INVITE TO OOMALABS — HALF-SCREEN BOTTOM SHEET POPUP
         ========================================================================= */}
      <ReferFriendsBottomSheet
        open={referSheetOpen}
        onClose={() => setReferSheetOpen(false)}
        verifiedReferrals={verifiedReferrals}
        requiredReferrals={requiredReferrals}
        referralUrl={shareableInviteUrl}
        referralCode={referralCode}
        copiedLink={copiedLink}
        onCopyInvite={() => handleCopyReferral()}
        onFallbackShare={() => setInviteModalOpen(true)}
      />

      {/* =========================================================================
          INVITE PARTNERS REFERRAL MODAL (From Share Fallback)
         ========================================================================= */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="max-w-xs sm:max-w-sm rounded-3xl p-5 bg-[#18181b] text-white border border-[#27272a] shadow-2xl">
          <DialogHeader className="text-left space-y-1 pb-2 border-b border-[#27272a]">
            <DialogTitle className="text-base font-black text-white flex items-center gap-2">
              <Share2 className="w-4 h-4 text-emerald-400" />
              Invite Business Partners
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
                Share your Reward referral link to unlock your {formatINR(creditAmountINR)} reward card!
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
                  `Hi! Want to build an app, website, or AI project? Check out OOMA Labs. Use my referral code ${referralCode} to get started: ${shareableInviteUrl}`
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
                    Direct messaging with OOMA Labs Team and OOMA engineering team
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
          <DialogHeader className="text-left space-y-0.5 pb-3 border-b border-white/[0.07]">
            <DialogTitle className="text-[15px] font-bold text-white flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              Project Help
            </DialogTitle>
            <DialogDescription className="text-[11px] text-zinc-400">
              Live status for {projectDisplayTitle}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1 text-xs">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${msg.sender === "user"
                    ? "bg-emerald-500/20 text-emerald-50 border border-emerald-500/30 font-medium rounded-tr-sm"
                    : "bg-white/[0.04] text-zinc-200 rounded-tl-sm border border-white/[0.08]"
                    }`}
                >
                  {msg.text}
                </div>
                <span className="text-[9.5px] text-zinc-500 mt-1 px-1">{msg.time}</span>
              </div>
            ))}
            {isBotTyping && (
              <div className="flex items-start">
                <div className="bg-white/[0.04] text-zinc-200 rounded-2xl rounded-tl-sm border border-white/[0.08] px-3.5 py-2.5">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Topics */}
          {chatMessages[chatMessages.length - 1]?.sender === "bot" && (
            <div className="pb-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar scrollbar-hide">
                {[
                  { label: "Progress", prompt: "What is my overall project progress?", icon: Layers },
                  { label: "Stage", prompt: "What is the status of my current stage?", icon: ChevronRight },
                  { label: "Invoices", prompt: "Show my pending and paid invoices", icon: Receipt },
                  { label: "Live URL", prompt: "What is my live deployment URL?", icon: Globe },
                  { label: "Tickets", prompt: "Do I have any open support tickets?", icon: HelpCircle },
                  { label: "Rewards", prompt: "Check my VIP referral progress", icon: Gift },
                  { label: "Launch", prompt: "What is my target launch date?", icon: Clock },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => sendChatText(item.prompt)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.08] hover:border-emerald-500/40 hover:bg-white/[0.09] text-zinc-200 text-[11px] font-medium whitespace-nowrap transition-all active:scale-95 shrink-0 touch-manipulation"
                    >
                      <Icon className="w-3 h-3 text-emerald-400 shrink-0" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
              <span>How Reward Program Works</span>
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
                  Each verified peer unlocks ₹1,000 credit (20% progress toward your Reward Card reveal).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-[#451a03]/30 border border-amber-800/80">
              <div className="w-6 h-6 rounded-full bg-amber-500 text-black font-black flex items-center justify-center text-xs shrink-0 mt-0.5">
                4
              </div>
              <div>
                <h4 className="font-bold text-amber-300">₹5,000 Reward Card Unlock</h4>
                <p className="text-[11px] text-amber-200/90 mt-0.5">
                  After 5 verified clients, your physical-grade ₹5,000 Reward Card unlocks with your unique server-verified Reward coupon code, valid for 20% instant deduction on your invoices.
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
            <DialogTitle className="text-base font-black text-white flex items-center gap-2.5">
              <SkeuoIcon icon={FileText} tone="emerald" size="sm" />
              <span>Reward Program Terms &amp; Conditions</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              OOMA Labs Intelligent Systems • Gachibowli, Hyderabad
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-[11.5px] text-zinc-300/90 leading-relaxed">
            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">1. Eligibility</h4>
              <p className="text-zinc-400">
                Open to registered OOMA Labs Client Portal users with an active or completed account. Referred contacts must be new clients who have never previously engaged with or signed up at OOMA Labs.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">2. How a Referral Counts as Verified</h4>
              <p className="text-zinc-400">
                Submitting a name, link click, or free-quote request alone does not count. A referral is marked <strong className="text-zinc-200">Verified</strong> only after our team confirms: (a) project requirements are approved, (b) an agreement/SOW is signed, and (c) the initial project advance payment is received and verified.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">3. Reward Unlock &amp; Credit Value</h4>
              <p className="text-zinc-400">
                Once <strong className="text-zinc-200">5 referred clients</strong> are verified in your portal, your Oomalabs Reward Card unlocks automatically with your unique coupon code (<code className="text-emerald-400">OOMA-VIP-XXXXXX</code>). Unlocked rewards provide a <strong className="text-zinc-200">₹5,000 milestone credit</strong> (or <strong className="text-zinc-200">20% discount</strong>, as displayed on your active reward card) on eligible upcoming invoices. Rewards cannot be redeemed for cash, bank transfers, or refunded against paid invoices.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">4. How to Redeem</h4>
              <p className="text-zinc-400">
                Go to <strong className="text-zinc-200">Billing</strong>, open an eligible pending invoice, apply your unique code, and include it when sending payment proof via WhatsApp. Our billing team verifies the unlock server-side (<code className="text-zinc-300">verified_clients_count &gt;= 5</code>) before issuing the final invoice. Only one reward coupon may be applied per invoice.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">5. Fair Use &amp; Disqualification</h4>
              <p className="text-zinc-400">
                Self-referrals, duplicate accounts, fake inquiries, or referrals using the same email, phone, or company entity are invalid and will be rejected. If a referred client cancels or receives an advance refund before kickoff, that referral is deducted from your verified count.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white text-xs mb-0.5">6. Taxes, Changes &amp; Jurisdiction</h4>
              <p className="text-zinc-400">
                Discounts apply to the pre-GST base amount; applicable 18% GST (SAC: 998314) is calculated on the net payable amount under Indian tax law. Reward codes are non-transferable. OOMA Labs reserves the right to modify, pause, or end the program with prior notice while honoring already-unlocked valid codes. Governed by the laws of India with jurisdiction in Hyderabad, Telangana.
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
