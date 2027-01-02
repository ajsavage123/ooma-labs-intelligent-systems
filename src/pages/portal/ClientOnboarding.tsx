import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useClientPortal } from "../../context/ClientPortalContext";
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
  Tag,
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

  const hasHydratedProfileRef = useRef(false);

  useEffect(() => {
    if (!clientUser || hasHydratedProfileRef.current) return;
    hasHydratedProfileRef.current = true;
    if (
      clientUser.company &&
      !clientUser.company.includes("Solutions") &&
      !/^enterprise\s+(client|partner)$/i.test(clientUser.company.trim())
    ) {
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

      toast.success("Welcome! Your project workspace is ready.");
      navigate("/portal");
    } catch (err: unknown) {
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
        <OomaLogo linkTo="/" variant="dark" size="sm" subtitle="Client Portal" />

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
            
            {/* Mobile Header: character beside the title */}
            {step !== 3 && (
              <div className="sm:hidden flex items-center justify-center w-full gap-3 mb-2.5 px-1">
                <img
                  src="/onboarding-character.png"
                  alt="Welcome"
                  className="w-[72px] shrink-0 h-auto object-contain select-none pointer-events-none drop-shadow-xl z-10"
                />
                <div className="text-left min-w-0">
                  <h1 className="text-[1.7rem] font-extrabold text-[#EBDBFF] tracking-tight leading-[1.08]">
                    {step === 1 ? (
                      <>
                        Get started
                        <span className="block text-[1.45rem] text-[#D8B4FE]">with Ooma Labs</span>
                      </>
                    ) : (
                      "Project Setup"
                    )}
                  </h1>
                  <p className="text-xs text-purple-200/75 leading-snug mt-1">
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
                      placeholder="e.g. Your Company Name"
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
                      placeholder="Enter 10-digit mobile number"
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

            {/* STEP 3: Minimal Loading State */}
            {step === 3 && (
              <div className="w-full flex items-center justify-center py-12">
                <AppleSpinner size={24} label="Setting up your workspace..." />
              </div>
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