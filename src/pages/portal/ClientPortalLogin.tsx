import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useClientPortal } from "../../context/ClientPortalContext";
import { getSupabaseClient } from "../../lib/supabase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Lock,
  ArrowLeft,
  Mail,
  Building,
  User,
  Phone,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  UserPlus,
  Award,
  ArrowRight,
  Send,
  HelpCircle,
  AlertCircle,
  X,
  Key,
} from "lucide-react";
import { toast } from "sonner";
import { authError } from "@/lib/auth-toast";
import { OomaLogo } from "../../components/OomaLogo";
import { useFormBotGuard } from "@/hooks/useFormBotGuard";
import HoneypotField from "@/components/HoneypotField";

const validateStrongPassword = (password: string): { valid: boolean; message?: string } => {
  if (password.length < 12) {
    return { valid: false, message: "Password must be at least 12 characters long." };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: "Password must include uppercase, lowercase, number, and special character.",
    };
  }
  return { valid: true };
};

export const ClientPortalLogin: React.FC = () => {
  const {
    signInWithPassword,
    signUpWithPassword,
    resendVerificationEmail,
    signInWithOtp,
    signInWithOAuth,
    clientUser,
  } = useClientPortal();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get("ref") || "";
  const modeParam = searchParams.get("mode");
  const rawNext = searchParams.get("next") || "";
  const safeNextPath = /^\/[^/]/.test(rawNext) ? rawNext : "/portal";
  const [pendingRefCode, setPendingRefCode] = useState<string>("");

  // Mode: "signin" | "signup" | "magic" | "recovery"
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "magic" | "recovery">("signin");
  const authBotGuard = useFormBotGuard("portal_auth_email", {
    cooldownMs: 15_000,
    maxSubmissionsPerWindow: 6,
  });
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [showResendPrompt, setShowResendPrompt] = useState(false);
  const expiredParam = searchParams.get("expired") === "true";

  useEffect(() => {
    const saved = localStorage.getItem("ooma_pending_ref_code") || "";
    const activeRef = refParam || saved;
    if (activeRef) {
      setPendingRefCode(activeRef);
      try {
        localStorage.setItem("ooma_pending_ref_code", activeRef);
      } catch (e) {
        console.error(e);
      }
    }

    if (modeParam === "recovery" || window.location.hash.includes("type=recovery")) {
      setAuthMode("recovery");
    } else if (modeParam === "signin") {
      setAuthMode("signin");
    } else if (modeParam === "signup" || refParam) {
      setAuthMode("signup");
    }
  }, [modeParam, refParam]);

  // Sign In fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Sign Up fields
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password & state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(null);
  const [providerDisabledModal, setProviderDisabledModal] = useState<{
    open: boolean;
    provider: "google" | "facebook";
    message: string;
  } | null>(null);

  const [resetSent, setResetSent] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Notice: Do not force-redirect away from the authentication page so the user can freely view/use sign-in and sign-up
  // Instead, if already logged in, offer a quick banner to go to portal or sign out

  // Preload both auth characters so mode switching animates smoothly on first interaction
  useEffect(() => {
    const urls = ["/auth-signin-character.png", "/auth-signup-character.png"];
    const imgs = urls.map((url) => {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      return img;
    });
    return () => {
      imgs.forEach((img) => {
        img.src = "";
      });
    };
  }, []);

  // Load remembered email if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem("ooma_remembered_email");
      if (saved) {
        setEmail(saved);
        setForgotEmail(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleOAuth = async (provider: "google" | "facebook") => {
    setOauthLoading(provider);
    try {
      const res = await signInWithOAuth(provider, safeNextPath);
      if (res?.isProviderDisabled || res?.error?.toLowerCase().includes("provider is not enabled")) {
        setProviderDisabledModal({
          open: true,
          provider,
          message: res.error || "Provider is not enabled in your Supabase project dashboard.",
        });
      } else if (res?.error) {
        authError(`${provider === "google" ? "Google" : "Facebook"} Sign-in error: ${res.error}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to initiate ${provider} authentication`;
      authError(msg);
    } finally {
      setOauthLoading(null);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) {
      authError("Please enter your registered work email above first.");
      return;
    }
    setIsResendingVerification(true);
    try {
      const res = await resendVerificationEmail(email.trim(), pendingRefCode || undefined);
      if (res.success) {
        toast.success(`Fresh verification link sent to ${email.trim()}! Please check your inbox.`);
        setShowResendPrompt(false);
      } else {
        const msg = res.error || "Failed to send verification link.";
        if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
          authError("Too many email requests. Please wait 60 seconds before trying again.");
        } else {
          authError(msg);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error resending verification email.";
      if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
        authError("Too many email requests. Please wait 60 seconds before trying again.");
      } else {
        authError(msg);
      }
    } finally {
      setIsResendingVerification(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authBotGuard.honeypotValue.trim()) return;
    if (!email.trim() || !password) {
      authError("Please enter both email and password.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await signInWithPassword(email.trim(), password);
      if (res.success) {
        if (rememberMe) {
          localStorage.setItem("ooma_remembered_email", email.trim());
        } else {
          localStorage.removeItem("ooma_remembered_email");
        }
        toast.success("Welcome back! Redirecting...");
        navigate(safeNextPath);
      } else {
        const msg = res.error || "Authentication failed. Please verify your credentials.";
        if (msg.toLowerCase().includes("email not confirmed")) {
          setShowResendPrompt(true);
          authError("Your email has not been confirmed yet. Please verify your email or click resend below.");
        } else if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
          authError("Too many sign in attempts. Please wait 60 seconds before trying again.");
        } else {
          authError(msg);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred during sign in.";
      if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
        authError("Too many sign in attempts. Please wait 60 seconds before trying again.");
      } else {
        authError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !companyName.trim() || !email.trim() || !signUpPassword) {
      authError("Please fill in all required fields.");
      return;
    }

    const passwordCheck = validateStrongPassword(signUpPassword);
    if (!passwordCheck.valid) {
      authError(passwordCheck.message || "Password does not meet security requirements.");
      return;
    }

    if (signUpPassword !== confirmPassword) {
      authError("Passwords do not match. Please re-enter.");
      return;
    }

    if (!agreedTerms) {
      authError("Please agree to the Terms of Service and Privacy Policy to create an account.");
      return;
    }

    if (!authBotGuard.assertHuman()) return;

    setIsSubmitting(true);
    try {
      const res = await signUpWithPassword({
        name: fullName.trim(),
        company: companyName.trim(),
        email: email.trim(),
        password: signUpPassword,
        phone: phone.trim() || undefined,
        referralCode: pendingRefCode || undefined,
      });

      if (res.success) {
        if (res.needsEmailConfirmation) {
          toast.success("Account created! Please check your email to verify your account.", {
            duration: 7000,
          });
          setAuthMode("signin");
        } else {
          toast.success("Account created! Let's set up your project dashboard.");
          const targetUrl = pendingRefCode ? `/portal/onboarding?ref=${encodeURIComponent(pendingRefCode)}` : "/portal/onboarding";
          navigate(targetUrl);
        }
      } else {
        const msg = res.error || "Failed to create account.";
        if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
          authError("Too many signup requests. Please wait 60 seconds before trying again.");
        } else {
          authError(msg);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred while creating your account.";
      if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
        authError("Too many signup requests. Please wait 60 seconds before trying again.");
      } else {
        authError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      authError("Please enter your email address.");
      return;
    }
    if (!authBotGuard.assertHuman()) return;

    setIsSubmitting(true);
    try {
      const res = await signInWithOtp(email.trim());
      if (res.success) {
        toast.success(`Magic sign-in link sent to ${email.trim()}! Check your inbox.`);
        setResetSent(true);
      } else {
        const msg = res.error || "Failed to send magic sign-in link.";
        if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
          authError("Too many magic link requests. Please wait 60 seconds before trying again.");
        } else {
          authError(msg);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error sending magic link.";
      if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
        authError("Too many magic link requests. Please wait 60 seconds before trying again.");
      } else {
        authError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (forgotEmail || email).trim();
    if (!targetEmail) {
      authError("Please enter your work email to receive a password reset link.");
      return;
    }
    if (!authBotGuard.assertHuman()) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      authError("Database connection unavailable.");
      return;
    }

    setIsResetting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/portal/login?mode=recovery`,
      });
      if (error) {
        const msg = error.message || "Failed to send password reset link.";
        if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
          authError("Too many password reset requests. Please wait 60 seconds before trying again.");
        } else {
          authError(msg);
        }
      } else {
        toast.success(`Password reset instructions dispatched to ${targetEmail}. Please check your inbox.`);
        setShowForgotModal(false);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to send password reset link.";
      if (msg.toLowerCase().includes("rate limit") || msg.includes("429")) {
        authError("Too many password reset requests. Please wait 60 seconds before trying again.");
      } else {
        authError(msg);
      }
    } finally {
      setIsResetting(false);
    }
  };



  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateStrongPassword(newPassword);
    if (!check.valid) {
      authError(check.message || "Password does not meet security requirements.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      authError("Passwords do not match. Please re-enter.");
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      authError("Database connection unavailable.");
      return;
    }
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        authError(error.message || "Reset link expired or invalid. Please request a new reset link.");
      } else {
        toast.success("Password updated successfully! Opening your portal...");
        setNewPassword("");
        setConfirmNewPassword("");
        navigate("/portal", { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] bg-[#000000] text-white font-sans flex flex-col selection:bg-[#059669] selection:text-white relative overflow-x-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 12%, rgba(16, 185, 129, 0.13) 0%, rgba(0, 0, 0, 0) 60%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.05) 0%, rgba(0, 0, 0, 0) 50%)",
      }}
    >
      {/* Top Header */}
      <header className="shrink-0 px-3 py-2 sm:px-8 sm:py-4 flex items-center justify-between max-w-5xl mx-auto w-full border-b border-white/5 relative z-20 gap-2">
        <OomaLogo linkTo="/" variant="dark" size="sm" subtitle="CLIENT PORTAL" />

        <Link
          to="/"
          className="text-xs text-emerald-400/65 hover:text-white flex items-center gap-1.5 transition-colors font-medium shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden min-[360px]:inline">Back to Site</span>
          <span className="min-[360px]:hidden">Back</span>
        </Link>
      </header>

      {/* Main Container - scrollable so tall Get Started form fits with full-size character */}
      <main className="flex-1 flex flex-col items-center px-3 py-2 sm:p-4 sm:my-6 relative z-10 w-full min-w-0 min-h-0 overflow-y-auto">
        {/* Card Container */}
        <div className="w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md relative my-auto shrink-0 pb-2">
          
          {/* 3D Character Sitting on Top - smooth swap; same size across modes */}
          <motion.div
            layout
            transition={{ layout: { type: "spring", stiffness: 380, damping: 32 } }}
            className="relative z-30 flex justify-center pointer-events-none -mb-1 sm:-mb-3 px-1 sm:px-2 shrink-0"
          >
            <AnimatePresence mode="wait" initial={false}>
              {(() => {
                const isSignin = authMode === "signin";
                const charKey = isSignin ? "signin" : "signup";
                return (
                  <motion.img
                    key={charKey}
                    src={isSignin ? "/auth-signin-character.png" : "/auth-signup-character.png"}
                    alt={isSignin ? "Welcome Back" : "Get Started Free"}
                    initial={{ opacity: 0, y: 14, scale: 0.94, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, scale: 1.03, filter: "blur(3px)" }}
                    transition={{
                      duration: 0.28,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="w-auto h-[96px] min-[380px]:h-[116px] sm:h-auto sm:max-w-[380px] drop-shadow-[0_14px_26px_rgba(16,185,129,0.22)] object-contain select-none will-change-transform"
                  />
                );
              })()}
            </AnimatePresence>
          </motion.div>

          {/* Main Glowing Neon Glass Card */}
          <div className="neon-glass-card p-4 min-[380px]:p-5 sm:p-7 space-y-3 sm:space-y-4 relative z-20">
            {/* Ambient 3D Glowing Purple Orbs (Sampled from Reference Image) */}
            <div className="absolute top-20 -left-2 sm:-left-3.5 w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-[#059669] to-[#047857] shadow-[0_0_12px_rgba(16,185,129,0.35)] pointer-events-none" />
            <div className="absolute top-28 -right-1.5 sm:-right-3 w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-[#10b981] to-[#047857] shadow-[0_0_10px_rgba(16,185,129,0.35)] pointer-events-none" />
            <div className="absolute top-44 -right-1 sm:-right-1.5 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-gradient-to-br from-[#059669] to-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.3)] pointer-events-none" />

            {/* Mode Switcher Tabs */}
            <div className="flex items-center justify-center p-1 bg-white/[0.04] border border-emerald-500/20 rounded-full text-xs font-semibold text-emerald-400/65">
              <button
                type="button"
                onClick={() => setAuthMode("signin")}
                className={`flex-1 py-2.5 px-3 rounded-full transition-all cursor-pointer min-h-[38px] ${
                  authMode === "signin" || authMode === "magic"
                    ? "bg-gradient-to-r from-[#059669] to-[#10b981] text-white font-bold shadow-[0_2px_10px_rgba(16,185,129,0.28)]"
                    : "hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("signup")}
                className={`flex-1 py-1.5 px-3 rounded-full transition-all cursor-pointer ${
                  authMode === "signup"
                    ? "bg-gradient-to-r from-[#059669] to-[#10b981] text-white font-bold shadow-[0_2px_10px_rgba(16,185,129,0.28)]"
                    : "hover:text-white"
                }`}
              >
                Get Started
              </button>
            </div>

            {/* Card Header Title */}
            <div>
              {authMode === "signin" && (
                <>
                  <h1 className="text-xl min-[380px]:text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                    Welcome Back!
                  </h1>
                  <p className="text-xs text-emerald-400/65 mt-1 leading-snug">
                    Welcome back, we missed you
                  </p>
                </>
              )}
              {authMode === "signup" && (
                <>
                  <h1 className="text-xl min-[380px]:text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Get Started{" "}
                    <span className="bg-gradient-to-r from-[#059669] via-[#10b981] to-[#047857] bg-clip-text text-transparent">
                      Free
                    </span>
                  </h1>
                  <p className="text-xs text-emerald-400/65 mt-1 leading-snug">
                    Free Forever. No Credit Card Needed.
                  </p>
                </>
              )}
              {authMode === "magic" && (
                <>
                  <h1 className="text-xl min-[380px]:text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Passwordless{" "}
                    <span className="bg-gradient-to-r from-[#059669] to-[#047857] bg-clip-text text-transparent">
                      Login
                    </span>
                  </h1>
                  <p className="text-xs text-emerald-400/65 mt-1 leading-snug">
                    Instant secure magic link to your work inbox
                  </p>
                </>
              )}
              {authMode === "recovery" && (
                <>
                  <h1 className="text-xl min-[380px]:text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Set New{" "}
                    <span className="bg-gradient-to-r from-[#059669] to-[#047857] bg-clip-text text-transparent">
                      Password
                    </span>
                  </h1>
                  <p className="text-xs text-emerald-400/65 mt-1 leading-snug">
                    Choose a strong 12+ character password for your portal account
                  </p>
                </>
              )}
            </div>

            {/* Expired Link Banner */}
            {(expiredParam || showResendPrompt) && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 space-y-2 text-xs">
                <div className="font-semibold text-white flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {expiredParam ? "Email Verification Link Expired" : "Email Confirmation Required"}
                  </span>
                </div>
                <p className="text-zinc-300 leading-relaxed text-[11px]">
                  {expiredParam
                    ? "Supabase security tokens expire after a limited duration or if pre-scanned by email security filters. Enter your work email and request a fresh link below."
                    : "Your account was created, but your email address has not been verified yet."}
                </p>
                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={isResendingVerification}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10b981] hover:text-[#059669] underline underline-offset-4 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isResendingVerification ? (
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 border-2 border-green-400/30 border-t-green-400 rounded-full animate-spin" />
                        Sending verification email...
                      </span>
                    ) : (
                      "Resend Verification Link →"
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Referral Invitation Banner */}
            {pendingRefCode && (
              <div className="p-3 bg-green-900/30 border border-green-500/30 rounded-2xl flex items-start gap-2.5 text-xs text-green-400">
                <Award className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white flex items-center gap-1.5 flex-wrap">
                    <span>Referral Invitation</span>
                    <code className="text-green-300 font-mono text-[11px] bg-green-900/30 px-1.5 py-0.5 rounded">
                      {pendingRefCode}
                    </code>
                  </div>
                  <p className="text-[11px] text-emerald-400/70 mt-1 leading-snug">
                    Create your account to get started with your project workspace.
                  </p>
                </div>
              </div>
            )}

            {/* Already Signed In Indicator Banner */}
            {clientUser && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl flex items-center justify-between text-xs text-emerald-200">
                <div>
                  <span className="font-semibold text-white">Signed in as {clientUser.name}</span>
                  <div className="text-[11px] text-emerald-400/65">{clientUser.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/portal"
                    className="neon-btn-pill px-3 py-1 text-white text-xs font-semibold transition-all"
                  >
                    Go to Portal
                  </Link>
                </div>
              </div>
            )}

            {/* FORM: Sign In */}
            <HoneypotField
              value={authBotGuard.honeypotValue}
              onChange={authBotGuard.setHoneypotValue}
              fieldId="portal_ext_ref"
            />
            {authMode === "signin" && (
              <form onSubmit={handleSignIn} className="space-y-3 sm:space-y-3.5">
                {/* Email */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Email</span>
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="signin-email"
                      name="signin_email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className="neon-input h-12 pl-10 pr-4 text-xs font-medium placeholder:text-green-300/40"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-white mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>Password</span>
                    </div>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="signin-password"
                      name="signin_password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="neon-input h-11 sm:h-12 pl-10 pr-12 text-xs font-medium placeholder:text-green-300/40 tracking-widest"
                      required
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-[#10b981]">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="hover:text-white transition-colors p-1 cursor-pointer"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 sm:pt-1.5">
                    <label
                      htmlFor="signin-remember-me"
                      className="flex items-center gap-1.5 cursor-pointer text-[11px] text-emerald-400/65 select-none"
                    >
                      <Checkbox
                        id="signin-remember-me"
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                        className="rounded border-green-400/40 data-[state=checked]:bg-[#10b981] data-[state=checked]:border-[#10b981] "
                      />
                      <span>Remember me</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setShowForgotModal(true);
                      }}
                      className="text-xs text-green-300/80 hover:text-white transition-colors cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="neon-btn-pill w-full h-11 sm:h-12 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing In...
                    </span>
                  ) : (
                    <span>Sign in</span>
                  )}
                </button>
              </form>
            )}

            {/* FORM: Sign Up */}
            {authMode === "signup" && (
              <form onSubmit={handleSignUp} className="space-y-2 sm:space-y-3">
                {/* Email Address */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                    <Mail className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                    <span>Email</span>
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="signup-email"
                      name="signup_email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className="neon-input h-10 sm:h-11 pl-10 pr-4 text-xs font-medium placeholder:text-green-300/40"
                      required
                    />
                  </div>
                </div>

                {/* Your Name & Business Name */}
                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                      <User className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                      <span>Name</span>
                    </div>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#10b981] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="signup-fullname"
                        name="signup_fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        autoComplete="name"
                        className="neon-input h-10 sm:h-11 pl-8 sm:pl-10 pr-2 sm:pr-3 text-xs font-medium placeholder:text-green-300/40"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                      <Building className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                      <span>Business</span>
                    </div>
                    <div className="relative">
                      <Building className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#10b981] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="signup-company"
                        name="signup_company"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Company"
                        autoComplete="organization"
                        className="neon-input h-10 sm:h-11 pl-8 sm:pl-10 pr-2 sm:pr-3 text-xs font-medium placeholder:text-green-300/40"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Phone (Optional) */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                    <Phone className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                    <span>Phone <span className="text-green-300/50 font-normal">(optional)</span></span>
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="signup-phone"
                      name="signup_phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      autoComplete="tel"
                      className="neon-input h-10 sm:h-11 pl-10 pr-3 text-xs font-medium placeholder:text-green-300/40"
                    />
                  </div>
                </div>

                {/* Password & Confirm - stacked on mobile, side by side on sm+ */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Key className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                        <span>Password</span>
                      </div>
                      {validateStrongPassword(signUpPassword).valid ? (
                        <span className="text-[10px] font-semibold text-emerald-400 hidden sm:inline">Strong</span>
                      ) : signUpPassword.length > 0 ? (
                        <span className="text-[10px] font-medium text-amber-300 hidden sm:inline">12+ chars, A-z, 0-9, symbol</span>
                      ) : null}
                    </div>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#10b981] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="signup-password"
                        name="signup_password"
                        type={showPassword ? "text" : "password"}
                        value={signUpPassword}
                        onChange={(e) => setSignUpPassword(e.target.value)}
                        placeholder="Min. 12 characters"
                        autoComplete="new-password"
                        className="neon-input h-10 sm:h-11 pl-8 sm:pl-10 pr-9 text-xs font-medium placeholder:text-green-300/40 tracking-widest"
                        required
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center text-[#10b981]">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="hover:text-white transition-colors p-0.5 cursor-pointer"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-white mb-1 sm:mb-1.5">
                      <Lock className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#10b981]" />
                      <span>Confirm</span>
                    </div>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#10b981] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="signup-confirm-password"
                        name="signup_confirm_password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••"
                        autoComplete="new-password"
                        className="neon-input h-10 sm:h-11 pl-8 sm:pl-10 pr-9 text-xs font-medium placeholder:text-green-300/40 tracking-widest"
                        required
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center text-[#10b981]">
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="hover:text-white transition-colors p-0.5 cursor-pointer"
                          aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        >
                          {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Terms Checkbox */}
                <div className="flex items-start gap-2 pt-0.5 text-xs text-emerald-400/65">
                  <input
                    type="checkbox"
                    id="agreeTermsPortalSignUp"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-green-400/30 bg-[#1A1433] text-[#10b981] focus:ring-[#10b981] cursor-pointer shrink-0"
                    required
                  />
                  <label htmlFor="agreeTermsPortalSignUp" className="cursor-pointer leading-tight text-[10px] sm:text-[11px]">
                    I agree to{" "}
                    <Link to="/terms-of-service" target="_blank" className="text-[#10b981] hover:underline">
                      Terms
                    </Link>{" "}
                    &{" "}
                    <Link to="/privacy-policy" target="_blank" className="text-[#10b981] hover:underline">
                      Privacy Policy
                    </Link>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || !agreedTerms}
                  className="neon-btn-pill w-full h-11 sm:h-12 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-0.5"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    <span>Sign up →</span>
                  )}
                </button>
              </form>
            )}

            {/* FORM: Magic Link */}
            {authMode === "magic" && (
              <form onSubmit={handleMagicLink} className="space-y-3 sm:space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Email Address</span>
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="magic-email"
                      name="magic_email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      className="neon-input h-11 sm:h-12 pl-10 pr-4 text-xs font-medium placeholder:text-green-300/40"
                      required
                    />
                  </div>
                </div>

                {resetSent && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-xs text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      A secure sign-in link has been sent to <strong>{email}</strong>. Please check your inbox.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="neon-btn-pill w-full h-11 sm:h-12 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending Magic Link...
                    </span>
                  ) : (
                    <span>Send Magic Link →</span>
                  )}
                </button>

                <div className="text-center text-xs text-emerald-400/65 pt-1">
                  <button
                    type="button"
                    onClick={() => setAuthMode("signin")}
                    className="text-emerald-400/65 hover:text-white transition-colors cursor-pointer"
                  >
                    ← Back to standard password login
                  </button>
                </div>
              </form>
            )}

            {/* RECOVERY / SET NEW PASSWORD FORM */}
            {authMode === "recovery" && (
              <form onSubmit={handleUpdatePassword} className="space-y-3 sm:space-y-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-white mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>New Password</span>
                    </div>
                    {validateStrongPassword(newPassword).valid ? (
                      <span className="text-[10px] font-semibold text-emerald-400">Strong</span>
                    ) : newPassword.length > 0 ? (
                      <span className="text-[10px] font-medium text-amber-300">12+ chars, A-z, 0-9, symbol</span>
                    ) : null}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="recovery-new-password"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 12 characters"
                      autoComplete="new-password"
                      className="neon-input h-10 sm:h-11 pl-10 pr-10 text-xs font-medium placeholder:text-green-300/40 tracking-widest"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10b981] hover:text-white cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Confirm New Password</span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#10b981] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="recovery-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="neon-input h-10 sm:h-11 pl-10 pr-10 text-xs font-medium placeholder:text-green-300/40 tracking-widest"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10b981] hover:text-white cursor-pointer"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="neon-btn-pill w-full h-11 sm:h-12 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Updating Password...
                    </span>
                  ) : (
                    <span>Update Password &amp; Continue →</span>
                  )}
                </button>
              </form>
            )}

            {authMode !== "recovery" && (
              <>
            {/* Divider - compact on mobile */}
            <div className="relative my-2 sm:my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-emerald-500/20" />
              </div>
              <div className="relative flex justify-center text-[11px]">
                <span className="bg-[#120B24] px-3 text-green-400/60 font-medium">
                  Or continue with
                </span>
              </div>
            </div>

            {/* Social OAuth */}
            <div>
              <button
                type="button"
                disabled={oauthLoading !== null || isSubmitting}
                onClick={() => handleOAuth("google")}
                className="neon-oauth-tile w-full h-11 sm:h-12 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 text-xs font-semibold text-white"
                title="Continue with Google"
                aria-label="Continue with Google"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{oauthLoading === "google" ? "Connecting to Google..." : "Continue with Google"}</span>
              </button>
            </div>
              </>
            )}

            {/* Magic Link Switcher for Sign In mode */}
            {authMode === "signin" && (
              <div className="pt-1 text-center text-xs text-green-400/60 flex items-center justify-center gap-1.5">
                <span>Want to sign in without password?</span>
                <button
                  type="button"
                  onClick={() => setAuthMode("magic")}
                  className="text-[#10b981] hover:underline font-semibold cursor-pointer"
                >
                  Use Magic Link →
                </button>
              </div>
            )}

            {/* Already have an account link for Sign Up mode */}
            {authMode === "signup" && (
              <div className="text-center text-xs text-emerald-400/65 pt-1">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setAuthMode("signin")}
                  className="text-[#10b981] hover:underline font-semibold cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Security Notice - hidden on small mobile to save space */}
            <div className="pt-1 text-center text-[11px] text-green-300/50 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-400/60" />
              <span>256-Bit SSL Encrypted Project Dashboard</span>
            </div>
          </div>
        </div>
      </main>

      {/* Provider Disabled Modal */}
      {providerDisabledModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md neon-glass-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                {providerDisabledModal.provider === "google" ? "Google" : "Facebook"} Provider Status
              </h2>
              <button
                type="button"
                onClick={() => setProviderDisabledModal(null)}
                className="text-[#10b981] hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-emerald-400/70 leading-relaxed">
              Single Sign-On via {providerDisabledModal.provider === "google" ? "Google" : "Facebook"}{" "}
              requires OAuth credentials to be configured in your Supabase Authentication settings.
            </p>

            <div className="p-3 bg-white/[0.04] border border-emerald-500/20 rounded-2xl text-xs text-green-400 space-y-1">
              <span className="font-bold block text-white">Recommended Sign-In:</span>
              <span className="text-[11px] text-emerald-400/70">
                Please register or sign in with your work email and password above, or use the passwordless
                Magic Link option for instant access.
              </span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setProviderDisabledModal(null)}
                className="neon-btn-pill w-full text-white text-xs h-11 font-bold cursor-pointer"
              >
                Continue with Work Email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm neon-glass-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-[#10b981]" />
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-[#10b981] hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-emerald-400/65">
              Enter your registered work email and we will send you secure password reset instructions.
            </p>

            <form onSubmit={handleForgotPassword} className="space-y-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white mb-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Email Address</span>
                </div>
                <Input
                  id="forgot-email"
                  name="forgot_email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="email"
                  className="neon-input h-11 pl-3 text-xs font-medium placeholder:text-green-300/40"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 h-11 rounded-full bg-white/[0.05] border border-emerald-500/20 text-green-400 hover:text-white text-xs font-semibold cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="neon-btn-pill flex-1 text-white text-xs h-11 font-bold cursor-pointer disabled:opacity-50"
                >
                  {isResetting ? "Sending..." : "Send Reset Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer - compact/hidden feel on very small screens to save space */}
      <footer className="shrink-0 px-3 py-2 sm:p-5 text-center text-xs text-green-300/40 border-t border-white/5 relative z-20 leading-tight">
        © {new Date().getFullYear()} Ooma Labs. All rights reserved.
      </footer>
    </div>
  );
};

export default ClientPortalLogin;
