import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link, Navigate } from "react-router-dom";
import { useClientPortal } from "../../context/ClientPortalContext";
import { PortalPayModal } from "../../components/portal/PortalPayModal";
import { PortalRatingModal } from "../../components/portal/PortalRatingModal";
import { PortalSupportDeskModal } from "../../components/portal/PortalSupportDeskModal";
import { PortalMobileView, MobileTabKey } from "../../components/portal/PortalMobileView";
import { OomaLogo, OomaLogoGlyph } from "../../components/OomaLogo";
import { AppleSpinner } from "../../components/AppleSpinner";
import { Button } from "@/components/ui/button";
import { ClientPayment, ClientUser } from "../../types";
import { ArrowRight, LogOut, Eye } from "lucide-react";

export const ClientPortal: React.FC = () => {
  const {
    clientUser,
    authLoading,
    activeProject,
    projects,
    selectProject,
    logoutClient,
    payInvoice,
    submitRating,
    supabaseStatus,
  } = useClientPortal();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tabFromQuery = (searchParams.get("tab") as MobileTabKey) || "home";
  const isPreviewMode = searchParams.get("preview") === "true";
  const projectIdParam = searchParams.get("project");

  useEffect(() => {
    if (projectIdParam && projects.some((p) => p.id === projectIdParam)) {
      selectProject(projectIdParam);
    }
  }, [projectIdParam, projects, selectProject]);

  // If in admin preview mode without client session, generate preview persona
  const effectiveUser: ClientUser | null =
    clientUser ||
    (isPreviewMode && activeProject
      ? {
          id: activeProject.clientId || "preview-client",
          name: "Admin Preview (Client View)",
          email: "preview@oomalabs.com",
          company: activeProject.company || "OOMA LABS Engineering",
          phone: "+91 98000 00000",
          title: "Lead Stakeholder",
          joinedDate: new Date().toISOString(),
          portalRole: "client_admin",
          onboarded: true,
        }
      : null);

  // Modals state
  const [payModalPayment, setPayModalPayment] = useState<ClientPayment | null>(null);
  const [payModalMethod, setPayModalMethod] = useState<"upi" | "netbanking" | "neft" | "card">("upi");
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  // 1. Loading State (only display full-screen blocker if no cached user session exists to render immediately)
  if (authLoading && !effectiveUser) {
    return (
      <div className="min-h-[100dvh] bg-[#050505] flex items-center justify-center p-4">
        <AppleSpinner size={24} label="Loading" />
      </div>
    );
  }

  // 2. Authentication Required - Auto-redirect directly to login once auth verification finishes
  if (!effectiveUser && !authLoading) {
    return <Navigate to="/portal/login" replace />;
  }

  // activeProject falls back to EMPTY_PROJECT_PLACEHOLDER (id: "proj-placeholder") in context,
  // so check for a real persisted project owned by this user (or any real project for admins).
  const hasRealProject = Boolean(
    activeProject &&
    activeProject.id &&
    activeProject.id !== "proj-placeholder" &&
    (effectiveUser?.portalRole === "admin" || activeProject.clientId === effectiveUser?.id)
  );

  // 2b. Authenticated but has not completed onboarding (blocks email/password, OAuth, magic link & refresh bypasses)
  if (
    effectiveUser &&
    !isPreviewMode &&
    !authLoading &&
    effectiveUser.portalRole !== "admin" &&
    effectiveUser.onboarded !== true &&
    !hasRealProject
  ) {
    const pendingRef = localStorage.getItem("ooma_pending_ref_code") || "";
    const onboardingPath = pendingRef
      ? `/portal/onboarding?ref=${encodeURIComponent(pendingRef)}`
      : "/portal/onboarding";
    return <Navigate to={onboardingPath} replace />;
  }

  // 3. Still loading projects from Supabase -> show single clean iPhone-style spinner (no flashing welcome card)
  if (!hasRealProject && supabaseStatus === "connecting") {
    return (
      <div className="min-h-[100dvh] bg-[#050505] flex items-center justify-center p-4">
        <AppleSpinner size={24} label="Loading" />
      </div>
    );
  }

  // 3b. Authenticated, loaded, and genuinely has zero projects
  if (!hasRealProject) {
    return (
      <div className="min-h-[100dvh] bg-[#050505] text-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm bg-[#121316] border border-[#27272a] rounded-2xl p-6 text-center space-y-5 shadow-2xl">
          <div className="flex justify-center">
            <OomaLogo linkTo="/" variant="dark" size="sm" subtitle="CLIENT PORTAL" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">No active project yet</h1>
            <p className="text-xs text-zinc-400">
              Complete your project setup to open your portal.
            </p>
          </div>
          <div className="space-y-2.5">
            <Button
              onClick={() => navigate("/portal/onboarding")}
              className="w-full bg-white hover:bg-zinc-200 text-black font-semibold text-xs h-10 rounded-xl"
            >
              Set Up Project
            </Button>
            {effectiveUser.portalRole === "admin" && (
              <Button
                variant="outline"
                onClick={() => navigate("/oomaadmin")}
                className="w-full bg-[#18181b] hover:bg-[#27272a] border-[#27272a] text-purple-300 text-xs h-10 rounded-xl"
              >
                Open Admin Console
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => logoutClient()}
              className="w-full text-zinc-400 hover:text-white text-xs h-9 rounded-xl gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Authenticated & Active Project Present
  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* Admin Preview Mode Banner */}
      {isPreviewMode && (
        <div className="bg-[#18181b] border-b border-[#27272a] text-zinc-200 px-4 py-2 text-xs flex items-center justify-between shadow-md sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <Eye className="w-4 h-4 text-emerald-400" />
            <span>Viewing in <strong>Admin Client Preview Mode</strong> — {activeProject.title} ({activeProject.company})</span>
          </div>
          <Link to="/oomaadmin" className="bg-[#27272a] hover:bg-[#3f3f46] text-white font-bold px-3 py-1 rounded-md text-[11px] flex items-center gap-1 border border-[#3f3f46] transition-colors">
            <span>Exit Preview</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
      {/* =======================================================================
          UNIFIED CLIENT PROJECT DASHBOARD (MOBILE & DESKTOP PARITY)
          Backed by 100% Real-Time Supabase WebSocket database synchronisation.
         ======================================================================= */}
      <PortalMobileView
        initialTab={["home", "stages", "billing", "rewards", "hub"].includes(tabFromQuery) ? tabFromQuery : "home"}
        onOpenPayModal={(payment, initialMethod) => {
          setPayModalPayment(payment);
          if (initialMethod) setPayModalMethod(initialMethod);
          setIsPayModalOpen(true);
        }}
        onOpenRatingModal={() => setIsRatingModalOpen(true)}
        onOpenTicketModal={() => setIsTicketModalOpen(true)}
      />

      {/* Global Shared Modals (conditionally mounted to eliminate upfront DOM nodes and layout cost) */}
      {isPayModalOpen && (
        <PortalPayModal
          payment={payModalPayment}
          isOpen={isPayModalOpen}
          initialMethod={payModalMethod}
          onClose={() => setIsPayModalOpen(false)}
          onConfirmPay={() => {}}
        />
      )}

      {isRatingModalOpen && (
        <PortalRatingModal
          isOpen={isRatingModalOpen}
          onClose={() => setIsRatingModalOpen(false)}
          onSubmitRating={submitRating}
        />
      )}

      {isTicketModalOpen && (
        <PortalSupportDeskModal
          isOpen={isTicketModalOpen}
          onClose={() => setIsTicketModalOpen(false)}
        />
      )}
    </div>
  );
};

export default ClientPortal;
