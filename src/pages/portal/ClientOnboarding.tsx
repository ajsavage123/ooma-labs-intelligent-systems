import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useClientPortal, CANONICAL_6_STAGES } from "../../context/ClientPortalContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  User,
  Building2,
  Phone,
  Layers,
  Calendar,
  IndianRupee,
  Cpu,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Tag,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { authError } from "@/lib/auth-toast";
import { OomaLogo } from "../../components/OomaLogo";
import { AppleSpinner } from "../../components/AppleSpinner";

export const ClientOnboarding: React.FC = () => {
  const { clientUser, authLoading, completeOnboarding } = useClientPortal();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get("ref") || "";
  const [referralCode, setReferralCode] = useState<string>("");

  useEffect(() => {
    if (!authLoading && !clientUser) {
      navigate("/portal/login?mode=signin", { replace: true });
    }
  }, [authLoading, clientUser, navigate]);

  useEffect(() => {
    const saved = localStorage.getItem("ooma_pending_ref_code") || "";
    const activeRef = refParam || saved;
    if (activeRef) {
      setReferralCode(activeRef);
    }
  }, [refParam]);

  // 3-step onboarding: 1 = Personal/Company, 2 = Project Details, 3 = Provisioning Setup Animation
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Personal & Business Info (start blank so users enter their preferred display name)
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");

  // Step 2: Project Scope
  const [projectTitle, setProjectTitle] = useState("");
  const [projectCategory, setProjectCategory] = useState("Website & Web Application");
  const [requirementScope, setRequirementScope] = useState("");
  const [timeline, setTimeline] = useState("1 - 2 Months (Standard Delivery)");
  const [budgetRange, setBudgetRange] = useState("Flexible / Open to Discussion");

  // Step 3: Setup Animation state
  const [provisionProgress, setProvisionProgress] = useState(15);
  const [provisionStageText, setProvisionStageText] = useState("Initializing your workspace...");
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  const hasHydratedProfileRef = useRef(false);

  useEffect(() => {
    if (!clientUser || hasHydratedProfileRef.current) return;
    hasHydratedProfileRef.current = true;
    if (clientUser.company && !clientUser.company.includes("Solutions")) {
      setCompany(clientUser.company);
    }
    if (clientUser.phone) {
      setPhone(clientUser.phone);
    }
  }, [clientUser]);

  const handleNextToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      authError("Please enter your name.");
      return;
    }
    if (!company.trim()) {
      authError("Please enter your company or business name.");
      return;
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (!digitsOnly) {
      authError("Please enter your phone or WhatsApp number.");
      return;
    }
    if (!/^\d{10}$/.test(digitsOnly)) {
      authError("Please enter a valid 10-digit phone number (numbers only).");
      return;
    }
    setStep(2);
  };

  const handleStartProvisioning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTitle.trim()) {
      authError("Please provide a name or title for your project.");
      return;
    }

    setStep(3);
    setProvisionProgress(20);
    setProvisionStageText("Saving your profile & company details...");
    setActiveStageIndex(0);

    // Setup sequence animation
    const t1 = setTimeout(() => {
      setProvisionProgress(50);
      setProvisionStageText("Setting up your 6 project stages...");
      setActiveStageIndex(2);
    }, 700);

    const t2 = setTimeout(() => {
      setProvisionProgress(78);
      setProvisionStageText("Getting your portal dashboard ready...");
      setActiveStageIndex(4);
    }, 1400);

    const t3 = setTimeout(() => {
      setProvisionProgress(92);
      setProvisionStageText("Almost there, putting the final touches in place...");
      setActiveStageIndex(5);
    }, 2000);

    try {
      await completeOnboarding({
        name: name.trim(),
        company: company.trim(),
        title: "Project Lead",
        phone: phone.trim(),
        projectTitle: projectTitle.trim(),
        projectCategory,
        requirementScope: requirementScope.trim(),
        timeline,
        budgetRange,
        referralCode: referralCode || undefined,
      });

      setTimeout(() => {
        setProvisionProgress(100);
        setProvisionStageText("Workspace ready! Opening your client portal...");
        setActiveStageIndex(6);
        toast.success("Welcome! Your project workspace is ready.");
        setTimeout(() => {
          navigate("/portal");
        }, 700);
      }, 2500);
    } catch (err: unknown) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      const errorMessage = err instanceof Error ? err.message : "Failed to create project workspace. Please try again.";
      authError(errorMessage);
      setStep(2);
    }
  };

  if (authLoading || !clientUser) {
    return (
      <div className="min-h-[100dvh] bg-[#050505] flex items-center justify-center p-4">
        <AppleSpinner size={24} label="Loading" />
      </div>
    );
  }

  return (
    <div
      className="h-[100dvh] sm:min-h-screen sm:h-auto bg-[#000000] text-white font-sans flex flex-col selection:bg-[#D946EF] selection:text-white relative overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 12%, rgba(123, 33, 209, 0.22) 0%, rgba(0, 0, 0, 0) 60%), radial-gradient(circle at 20% 80%, rgba(217, 70, 239, 0.08) 0%, rgba(0, 0, 0, 0) 50%)",
      }}
    >
      {/* Header with clean logo */}
      <header className="shrink-0 px-4 sm:px-10 py-2 sm:py-4 max-w-5xl mx-auto w-full flex items-center justify-between border-b border-white/5">
        <OomaLogo linkTo="/" variant="dark" size="sm" subtitle="CLIENT PORTAL" />

      </header>

      {/* Main Content Area - Centered Claymorphic Experience (fits single mobile viewport) */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] flex items-center justify-center px-3.5 py-2 sm:py-8 w-full">
        <div className="w-full max-w-xl flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-10">
          
          {/* 3D Character Illustration - Desktop Centered */}
          {step !== 3 && (
            <div className="hidden sm:flex shrink-0 items-center justify-center w-24 sm:w-28 md:w-32">
              <img
                src="/onboarding-character.png"
                alt="Welcome character"
                className="w-full h-auto max-h-[340px] md:max-h-[360px] object-contain select-none pointer-events-none drop-shadow-2xl"
              />
            </div>
          )}

          {/* Form Card Container - Claymorphic 3D Card */}
          <div className="w-full max-w-sm sm:max-w-md flex flex-col items-center text-center space-y-1.5 sm:space-y-3">
            
            {/* Mobile Header: character lying beside the title (compact for single-screen fit) */}
            {step !== 3 && (
              <div className="sm:hidden flex items-center justify-center w-full gap-1.5 mb-1">
                <img
                  src="/onboarding-character.png"
                  alt="Welcome"
                  className="w-[54px] shrink-0 h-auto object-contain select-none pointer-events-none drop-shadow-xl -mr-1 z-10"
                />
                <div className="text-left min-w-0">
                  <h1 className="text-[1.25rem] font-extrabold text-[#EBDBFF] tracking-tight leading-[1.06]">
                    {step === 1 ? (
                      <>
                        Get started
                        <span className="block text-[1rem] text-[#D8B4FE]">with Ooma Labs</span>
                      </>
                    ) : (
                      "Project Setup"
                    )}
                  </h1>
                  <p className="text-[10.5px] text-purple-200/70 leading-snug mt-0.5 max-w-[215px]">
                    {step === 1
                      ? "Share your details to set up your account."
                      : "Tell us what you want us to build."}
                  </p>
                </div>
              </div>
            )}

            {/* Desktop Title & Friendly Text for Steps 1 & 2 */}
            {step !== 3 && (
              <div className="hidden sm:block space-y-1.5">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-[#EBDBFF] tracking-tight leading-tight">
                  {step === 1 ? (
                    <>
                      Get started
                      <span className="block">with Ooma Labs</span>
                    </>
                  ) : (
                    "Project Setup"
                  )}
                </h1>
                <p className="text-xs sm:text-sm text-purple-200/70 max-w-sm mx-auto leading-relaxed font-normal">
                  {step === 1
                    ? "Share your details to set up your account."
                    : "Tell us what you want our engineering team to build so we can prepare your project dashboard."}
                </p>
              </div>
            )}

            {/* Referral Pill */}
            {referralCode && step !== 3 && (
              <div className="clay-pill inline-flex items-center gap-2 px-3.5 py-1 text-xs text-purple-200">
                <Tag className="w-3.5 h-3.5 text-[#DC33CE]" />
                <span>
                  Referral invite <strong className="font-semibold text-white">{referralCode}</strong> applied
                </span>
              </div>
            )}

            {/* STEP 1: PERSONAL & BUSINESS DETAILS */}
            {step === 1 && (
              <form onSubmit={handleNextToStep2} className="w-full space-y-2.5 sm:space-y-3.5 text-left pt-0.5 sm:pt-2">
                {/* Full Name */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    Name (First and Last) <span className="text-[#DC33CE]">*</span>
                  </Label>
                  <div className="relative">
                    <User className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="YOUR FULL NAME"
                      className="neon-input h-10 sm:h-12 pl-10 pr-4 text-sm font-medium placeholder:text-purple-300/40 placeholder:text-xs placeholder:tracking-wider placeholder:font-semibold"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* Company / Business */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    Business / Company Name <span className="text-[#DC33CE]">*</span>
                  </Label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="EX. ACME TECHNOLOGIES"
                      className="neon-input h-10 sm:h-12 pl-10 pr-4 text-sm font-medium placeholder:text-purple-300/40 placeholder:text-xs placeholder:tracking-wider placeholder:font-semibold"
                      required
                    />
                  </div>
                </div>

                {/* Phone / WhatsApp */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    Phone / WhatsApp Number <span className="text-[#DC33CE]">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="9876543210"
                      className="neon-input h-10 sm:h-12 pl-10 pr-4 text-sm font-medium placeholder:text-purple-300/40 placeholder:text-xs placeholder:tracking-wider"
                      required
                    />
                  </div>
                  <p className={`text-[10.5px] sm:text-[11px] mt-1 sm:mt-1.5 ${phone && phone.length < 10 ? "text-amber-300" : "text-purple-200/60"}`}>
                    {phone && phone.length < 10
                      ? `Enter ${10 - phone.length} more digit${10 - phone.length === 1 ? "" : "s"} (10 digits required).`
                      : "Enter a 10-digit mobile number (numbers only)."}
                  </p>
                </div>

                {/* Action Button */}
                <div className="pt-1 sm:pt-2">
                  <button
                    type="submit"
                    className="neon-btn-pill w-full h-11 sm:h-12 font-bold text-sm tracking-wide cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <div className="text-right text-[10.5px] sm:text-[11px] font-medium text-purple-300/60 pt-1 sm:pt-2">
                    Step 1 of 2
                  </div>
                </div>
              </form>
            )}

            {/* STEP 2: PROJECT DETAILS */}
            {step === 2 && (
              <form onSubmit={handleStartProvisioning} className="w-full space-y-2 sm:space-y-3.5 text-left pt-0.5 sm:pt-2">
                {/* Project Title */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    Project Name <span className="text-[#DC33CE]">*</span>
                  </Label>
                  <div className="relative">
                    <Layers className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="text"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      placeholder="e.g. Restaurant Ordering App, Real Estate Website, Admin Dashboard"
                      className="neon-input h-10 sm:h-12 pl-10 pr-4 text-sm font-medium placeholder:text-purple-300/40 placeholder:text-xs"
                      required
                      autoFocus
                    />
                  </div>
                  <p className="hidden sm:block text-[11px] text-purple-200/60 mt-1.5">
                    Just give it a simple name so you can recognize it easily.
                  </p>
                </div>

                {/* Solution Category */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    What type of project is this? <span className="text-[#DC33CE]">*</span>
                  </Label>
                  <div className="relative">
                    <Cpu className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={projectCategory}
                      onChange={(e) => setProjectCategory(e.target.value)}
                      className="neon-input w-full h-10 sm:h-12 pl-10 pr-4 text-xs sm:text-sm font-medium outline-none cursor-pointer"
                    >
                      <option value="Website & Web Application" className="bg-[#120826] text-white">Website or Web App</option>
                      <option value="Mobile App (Android & iOS)" className="bg-[#120826] text-white">Mobile App (Android &amp; iOS)</option>
                      <option value="E-Commerce & Online Store" className="bg-[#120826] text-white">Online Store (E-Commerce)</option>
                      <option value="Custom Software & CRM / ERP" className="bg-[#120826] text-white">Admin Panel / CRM / Internal Tool</option>
                      <option value="AI & Business Automations" className="bg-[#120826] text-white">AI &amp; Automation</option>
                      <option value="UI/UX Design & Prototyping" className="bg-[#120826] text-white">UI/UX Design</option>
                      <option value="Cloud Systems & Backend APIs" className="bg-[#120826] text-white">Backend / API / Hosting</option>
                      <option value="Fullstack Engineering (End-to-End)" className="bg-[#120826] text-white">Other / Full Build</option>
                    </select>
                  </div>
                </div>

                {/* Brief Message / Scope */}
                <div>
                  <Label className="text-[11.5px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block">
                    Brief Notes / What You Need (Optional)
                  </Label>
                  <Textarea
                    value={requirementScope}
                    onChange={(e) => setRequirementScope(e.target.value)}
                    placeholder="e.g. Customers should browse menus, place orders, and pay online. I also need an admin panel."
                    className="neon-input p-2.5 sm:p-3.5 text-xs sm:text-sm font-medium min-h-[54px] sm:min-h-[75px] placeholder:text-purple-300/40"
                    rows={2}
                  />
                  <p className="hidden sm:block text-[11px] text-purple-200/60 mt-1.5">
                    Share a quick summary of key features, goals, or any reference links — we'll finalize the details together.
                  </p>
                </div>

                {/* Timeline & Budget Grid (side-by-side even on mobile to avoid scrolling) */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <div>
                    <Label className="text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block truncate">
                      Target Timeline
                    </Label>
                    <select
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                      className="neon-input w-full h-10 sm:h-11 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium outline-none cursor-pointer"
                    >
                      <option value="Flexible / No Fixed Deadline" className="bg-[#120826] text-white">Flexible / No fixed deadline</option>
                      <option value="1 - 2 Weeks (Urgent)" className="bg-[#120826] text-white">1 - 2 Weeks (Urgent)</option>
                      <option value="2 - 4 Weeks" className="bg-[#120826] text-white">2 - 4 Weeks</option>
                      <option value="1 - 2 Months (Standard Delivery)" className="bg-[#120826] text-white">1 - 2 Months</option>
                      <option value="2 - 3 Months" className="bg-[#120826] text-white">2 - 3 Months</option>
                      <option value="3 - 6 Months" className="bg-[#120826] text-white">3 - 6 Months</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5 block truncate">
                      Estimated Budget
                    </Label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="neon-input w-full h-10 sm:h-11 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium outline-none cursor-pointer"
                    >
                      <option value="Flexible / Open to Discussion" className="bg-[#120826] text-white">Flexible / Discuss</option>
                      <option value="₹12,000 - ₹20,000" className="bg-[#120826] text-white">₹12,000 - ₹20,000</option>
                      <option value="₹20,000 - ₹35,000" className="bg-[#120826] text-white">₹20,000 - ₹35,000</option>
                      <option value="₹35,000 - ₹50,000" className="bg-[#120826] text-white">₹35,000 - ₹50,000</option>
                      <option value="₹50,000 - ₹1,00,000" className="bg-[#120826] text-white">₹50k - ₹1L</option>
                      <option value="₹1,00,000 - ₹2,50,000" className="bg-[#120826] text-white">₹1L - ₹2.5L</option>
                      <option value="₹2,50,000 - ₹5,00,000" className="bg-[#120826] text-white">₹2.5L - ₹5L</option>
                      <option value="₹5,00,000+" className="bg-[#120826] text-white">₹5L+</option>
                      <option value="Not Sure / Need Free Quote" className="bg-[#120826] text-white">Need Free Quote</option>
                    </select>
                  </div>
                </div>

                {/* Back & Submit Buttons */}
                <div className="pt-1 sm:pt-2 flex gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="clay-btn-ghost h-11 sm:h-12 text-xs font-semibold px-3.5 sm:px-4 cursor-pointer text-white flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    className="neon-btn-pill flex-1 h-11 sm:h-12 font-bold text-xs sm:text-sm tracking-wide cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Complete Registration</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-right text-[10.5px] sm:text-[11px] font-medium text-purple-300/60 pt-0.5 sm:pt-1">
                  Step 2 of 2
                </div>
              </form>
            )}

            {/* STEP 3: EDITORIAL LOADING ANIMATION (INSPIRED BY MINIMALIST ILLUSTRATION) */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="w-full bg-white text-[#1e1b4b] border border-slate-200 rounded-3xl p-4 sm:p-8 shadow-2xl space-y-3 sm:space-y-5 text-center"
              >
                {/* Animated Editorial Illustration Scene */}
                <div className="relative mx-auto w-full max-w-[235px] sm:max-w-[340px] select-none">
                  <svg
                    viewBox="0 0 360 220"
                    className="w-full h-auto overflow-visible"
                    role="img"
                    aria-label="Finalizing your workspace animation"
                  >
                    {/* Main Background Browser Window */}
                    <rect
                      x="22"
                      y="38"
                      width="248"
                      height="148"
                      rx="14"
                      fill="#ffffff"
                      stroke="#1e1b4b"
                      strokeWidth="1.5"
                    />
                    <circle cx="42" cy="56" r="4.5" fill="#c7d2fe" />
                    <circle cx="57" cy="56" r="4.5" fill="#c7d2fe" />
                    <circle cx="72" cy="56" r="4.5" fill="#c7d2fe" />
                    <line x1="22" y1="70" x2="270" y2="70" stroke="#e2e8f0" strokeWidth="1" />

                    {/* Connector line from mini loading window to hourglass to laptop */}
                    <line x1="286" y1="84" x2="286" y2="104" stroke="#1e1b4b" strokeWidth="1.3" />
                    <line x1="286" y1="152" x2="286" y2="168" stroke="#1e1b4b" strokeWidth="1.3" />

                    {/* Floating Character (Minimalist Editorial Style) */}
                    <motion.g
                      animate={{ y: [0, -3, 0] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                    >
                      {/* Hair */}
                      <path
                        d="M98 42 C98 20, 146 20, 146 42 C146 58, 152 68, 144 74 L99 74 C90 68, 98 58, 98 42 Z"
                        fill="#0f172a"
                      />
                      {/* Neck */}
                      <rect x="115" y="66" width="14" height="16" rx="4" fill="#f9b995" />
                      {/* Face */}
                      <ellipse cx="122" cy="48" rx="17" ry="20" fill="#f9b995" />
                      {/* Eyes & Smile */}
                      <circle cx="116" cy="46" r="1.8" fill="#0f172a" />
                      <circle cx="128" cy="46" r="1.8" fill="#0f172a" />
                      <path
                        d="M117 55 Q122 59 127 55"
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      {/* Soft Blush Sweater Torso */}
                      <path
                        d="M78 148 L84 96 C86 82, 98 76, 122 76 C146 76, 158 82, 160 96 L166 148 Z"
                        fill="#f8d4d2"
                      />
                      {/* Left Arm pointing up toward loading window (subtle wave) */}
                      <motion.g
                        style={{ transformOrigin: "152px 115px" }}
                        animate={{ rotate: [-3, 4, -3] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                      >
                        <path
                          d="M150 96 L190 96 L196 68 L212 72 L206 116 C204 126, 196 130, 184 130 L148 130 Z"
                          fill="#f8d4d2"
                        />
                        {/* Pointing hand */}
                        <path
                          d="M196 72 L204 54 C205 51, 209 52, 209 55 L206 71 L212 66 C214 64, 217 67, 215 70 L209 80 C206 84, 199 84, 196 79 Z"
                          fill="#f9b995"
                        />
                      </motion.g>
                      {/* Trousers */}
                      <path d="M84 146 L160 146 L160 185 L84 185 Z" fill="#5260b8" />
                      <circle cx="122" cy="154" r="3" fill="#0f172a" />
                      {/* Right Arm */}
                      <path
                        d="M84 96 L64 96 L58 178 L78 178 L84 124 Z"
                        fill="#f8d4d2"
                      />
                      <path
                        d="M61 178 C60 190, 66 196, 72 196 C78 196, 80 188, 78 178 Z"
                        fill="#f9b995"
                      />
                    </motion.g>

                    {/* Floating Mini "loading..." Browser Card */}
                    <motion.g
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <rect
                        x="202"
                        y="12"
                        width="142"
                        height="72"
                        rx="12"
                        fill="#ffffff"
                        stroke="#1e1b4b"
                        strokeWidth="1.5"
                      />
                      <circle cx="216" cy="24" r="3" fill="#c7d2fe" />
                      <circle cx="226" cy="24" r="3" fill="#c7d2fe" />
                      <circle cx="236" cy="24" r="3" fill="#c7d2fe" />
                      <line x1="202" y1="33" x2="344" y2="33" stroke="#e2e8f0" strokeWidth="1" />
                      <text
                        x="273"
                        y="51"
                        textAnchor="middle"
                        fill="#3730a3"
                        fontSize="13"
                        fontWeight="800"
                        letterSpacing="-0.3"
                      >
                        {provisionProgress >= 100 ? "ready!" : "loading..."}
                      </text>
                      {/* Progress bar track */}
                      <rect
                        x="216"
                        y="60"
                        width="114"
                        height="11"
                        rx="5.5"
                        fill="#f1f5f9"
                        stroke="#1e1b4b"
                        strokeWidth="1"
                      />
                      {/* Animated Progress fill */}
                      <motion.rect
                        x="217.5"
                        y="61.5"
                        height="8"
                        rx="4"
                        fill={provisionProgress >= 100 ? "#10b981" : "#c7d2fe"}
                        initial={{ width: 12 }}
                        animate={{ width: Math.max(12, (provisionProgress / 100) * 111) }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                      />
                    </motion.g>

                    {/* Animated Hourglass */}
                    <motion.g
                      style={{ transformOrigin: "286px 128px" }}
                      animate={provisionProgress >= 100 ? { rotate: 0 } : { rotate: [0, 0, 180, 180, 360] }}
                      transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", times: [0, 0.38, 0.5, 0.88, 1] }}
                    >
                      {/* Caps */}
                      <rect x="266" y="102" width="40" height="5" rx="2.5" fill="#4f56a8" />
                      <rect x="266" y="149" width="40" height="5" rx="2.5" fill="#4f56a8" />
                      {/* Glass bulbs */}
                      <path
                        d="M270 107 C270 120, 283 123, 283 128 C283 133, 270 136, 270 149 L302 149 C302 136, 289 133, 289 128 C289 123, 302 120, 302 107 Z"
                        fill="#ffffff"
                        stroke="#1e1b4b"
                        strokeWidth="1.2"
                      />
                      {/* Top sand */}
                      <path d="M275 117 Q286 121 297 117 Q291 124 286 126 Q281 124 275 117 Z" fill="#facc6b" />
                      {/* Falling sand stream */}
                      {provisionProgress < 100 && (
                        <motion.line
                          x1="286"
                          y1="126"
                          x2="286"
                          y2="147"
                          stroke="#facc6b"
                          strokeWidth="1.8"
                          strokeDasharray="3 3"
                          animate={{ strokeDashoffset: [0, -12] }}
                          transition={{ duration: 0.7, repeat: Infinity, ease: "linear" }}
                        />
                      )}
                      {/* Bottom sand mound */}
                      <path d="M273 148 Q286 138 299 148 Z" fill="#facc6b" />
                    </motion.g>

                    {/* Minimalist Laptop */}
                    <g>
                      <polygon
                        points="224,186 244,154 328,154 308,186"
                        fill="#c7d2fe"
                      />
                      <ellipse cx="276" cy="170" rx="5.5" ry="3.8" fill="none" stroke="#1e1b4b" strokeWidth="1.2" />
                      <rect x="200" y="185" width="110" height="4.5" rx="2.2" fill="#a5b4fc" />
                    </g>
                  </svg>
                </div>

                {/* Friendly Headline & Live Status */}
                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1e1b4b] tracking-tight">
                    {provisionProgress >= 100
                      ? "You're all set — opening your portal!"
                      : "Hold on tight — we're finalizing your workspace"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    {provisionStageText}
                  </p>
                </div>

                {/* Clean Progress Pill */}
                <div className="w-full space-y-1.5">
                  <div className="flex justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <span>Progress</span>
                    <span className={provisionProgress >= 100 ? "text-emerald-600" : "text-indigo-600"}>
                      {provisionProgress}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 border border-slate-200 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${
                        provisionProgress >= 100 ? "bg-emerald-500" : "bg-indigo-500"
                      }`}
                      initial={{ width: "10%" }}
                      animate={{ width: `${provisionProgress}%` }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                    />
                  </div>
                </div>

                {/* Compact Roadmap Checklist (2 columns on mobile too so Step 3 fits in one screen) */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 sm:p-3.5 text-left grid grid-cols-2 gap-1.5 sm:gap-2">
                  {CANONICAL_6_STAGES.map((s, idx) => {
                    const isPassed = activeStageIndex > idx || provisionProgress >= 100;
                    const isCurrent = activeStageIndex === idx && provisionProgress < 100;
                    return (
                      <div
                        key={s.stage}
                        className={`flex items-center gap-2 text-xs transition-colors duration-300 ${
                          isPassed
                            ? "text-slate-800 font-semibold"
                            : isCurrent
                            ? "text-indigo-700 font-semibold"
                            : "text-slate-400"
                        }`}
                      >
                        {isPassed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : isCurrent ? (
                          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0 ml-0.5 mr-1" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0 ml-0.5 mr-1" />
                        )}
                        <span className="truncate">{s.title}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>OOMA Labs Client Portal</span>
                </div>
              </motion.div>
            )}

          </div>

        </div>
      </main>

      {/* Footer (hidden on small mobile viewports to keep onboarding single-screen) */}
      <footer className="hidden sm:block shrink-0 p-4 text-center text-xs text-purple-300/40 border-t border-white/5">
        © {new Date().getFullYear()} OOMA LABS. All rights reserved.
      </footer>
    </div>
  );
};

export default ClientOnboarding;