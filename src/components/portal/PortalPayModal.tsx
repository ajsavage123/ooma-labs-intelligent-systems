import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClientPayment } from "../../types";
import { useClientPortal, formatINR } from "../../context/ClientPortalContext";
import {
  buildUpiPaymentUri,
  getPaymentConfig,
  hasBankTransferDetails,
  hasUpiPaymentDetails,
} from "../../lib/paymentConfig";
import {
  CheckCircle2,
  Building,
  Smartphone,
  ShieldCheck,
  Copy,
  Check,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

export type PaymentGatewayMethod = "upi" | "neft";

interface PortalPayModalProps {
  payment: ClientPayment | null;
  isOpen: boolean;
  onClose: () => void;
  initialMethod?: PaymentGatewayMethod;
}

export const PortalPayModal: React.FC<PortalPayModalProps> = ({
  payment,
  isOpen,
  onClose,
  initialMethod = "upi",
}) => {
  const { activeProject } = useClientPortal();
  const [method, setMethod] = useState<PaymentGatewayMethod>(initialMethod);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Coupon / Discount State
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponStatusMessage, setCouponStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (isOpen && initialMethod) setMethod(initialMethod);
  }, [isOpen, initialMethod]);

  useEffect(() => {
    setCouponInput("");
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponStatusMessage(null);
  }, [payment?.id]);

  if (!payment) return null;

  const { referrals } = activeProject;
  const paymentConfig = getPaymentConfig();
  const upiConfigured = hasUpiPaymentDetails(paymentConfig);
  const bankConfigured = hasBankTransferDetails(paymentConfig);

  const isReferralUnlocked =
    Boolean(referrals?.isCouponUnlocked) &&
    (referrals?.verifiedClientsCount || 0) >= (referrals?.requiredForUnlock || 5);
  const unlockedCode = (referrals?.unlockedCouponCode || "").trim().toUpperCase();

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) {
      const msg = "Please enter a coupon code";
      setCouponStatusMessage({ type: "error", text: msg });
      toast.error(msg);
      return;
    }

    if (unlockedCode && code === unlockedCode) {
      if (!isReferralUnlocked) {
        const msg = `Reward credit locked (${referrals?.verifiedClientsCount || 0}/${referrals?.requiredForUnlock || 5} verified referrals). 5 referrals must verify & pay advance to unlock your ₹5,000 milestone credit.`;
        setCouponStatusMessage({ type: "error", text: msg });
        toast.error(msg);
        return;
      }

      const maxCredit = referrals?.creditCardAmountINR || 5000;
      const discount = Math.min(payment.amount, maxCredit);
      setAppliedCoupon(code);
      setDiscountAmount(discount);
      const msg = `₹5,000 milestone credit selected (${formatINR(discount)} on this invoice). It will be applied after our team verifies your transfer.`;
      setCouponStatusMessage({ type: "success", text: msg });
      toast.success(`Milestone credit selected — ${formatINR(discount)} applied after verification.`);
    } else {
      const msg = `Invalid coupon code "${code}". Only active Reward referral codes are accepted.`;
      setCouponStatusMessage({ type: "error", text: msg });
      toast.error(msg);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponInput("");
    setCouponStatusMessage(null);
    toast.info("Coupon removed.");
  };

  const netPayable = Math.max(0, payment.amount - discountAmount);
  const upiUri = upiConfigured
    ? buildUpiPaymentUri({
        upiId: paymentConfig.upiId,
        payeeName: paymentConfig.upiPayeeName,
        amount: netPayable,
        note: `Invoice ${payment.invoiceNumber}`,
      })
    : null;

  const handleCopy = async (field: string, text: string) => {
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
      setCopiedField(field);
      toast.success(`${field} copied to clipboard!`);
      window.setTimeout(() => setCopiedField((current) => (current === field ? null : current)), 2000);
    } catch {
      toast.error(`Could not copy ${field}. Please copy it manually.`);
    }
  };

  const handleSendPaymentProof = () => {
    const couponLine = appliedCoupon ? ` (Reward Coupon: ${appliedCoupon}, estimated discount: ${formatINR(discountAmount)})` : "";
    const methodLabel = method === "upi" ? "UPI" : "Bank Transfer (NEFT/IMPS/RTGS)";
    const message = `Hi OOMA Labs, I am sharing payment proof for Invoice #${payment.invoiceNumber} — ${payment.milestoneTitle}. Amount: ${formatINR(netPayable)}${couponLine}. Paid via: ${methodLabel}. Please verify and update my portal.`;
    window.open(`https://wa.me/919492827058?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg bg-white border border-slate-200 text-slate-900 rounded-3xl p-0 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Payment Details</DialogTitle>
          <DialogDescription>
            Pay a milestone invoice via UPI or bank transfer. Payments are verified manually by our billing team.
          </DialogDescription>
        </DialogHeader>

        {/* Header */}
        <div className="shrink-0 bg-[#0c2340] text-white p-5 sm:p-6 rounded-t-3xl relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 opacity-10 pointer-events-none">
            <svg viewBox="0 0 100 100" className="w-full h-full fill-white">
              <path d="M50 0 L90 20 L90 60 L50 100 L10 60 L10 20 Z" />
            </svg>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#00BAF2] flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#0c2340]">
                  <path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5zm-1 15l-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z" />
                </svg>
              </div>
              <div>
                <span className="text-xs font-black tracking-wider uppercase block text-white">
                  Payment Details
                </span>
                <span className="text-[10px] text-sky-200 font-medium">
                  Direct UPI / Bank Transfer · Manually Verified
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white/10 text-sky-100 border border-white/20 px-2.5 py-1 rounded-full text-[10px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
              <span>Manual Verification</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-sky-200 tracking-wider block">
                Invoice #{payment.invoiceNumber}
              </span>
              <h2 className="text-sm font-bold text-white line-clamp-1">
                {payment.milestoneTitle}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-sky-200 tracking-wider block">
                {appliedCoupon ? "Estimated Payable" : "Amount Due"}
              </span>
              <div className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {formatINR(netPayable)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-white">
          {/* Settlement flow */}
          <div className="p-3.5 bg-blue-50 border border-blue-200/90 rounded-2xl flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 border border-blue-300/60 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-blue-950">How settlement works</div>
              <p className="text-[11px] text-blue-800/90 leading-tight mt-0.5">
                Pay via UPI or NEFT/IMPS/RTGS, then tap <strong>Send Payment Proof (WhatsApp)</strong>. Your invoice is marked Paid only after our billing team confirms the credit.
              </p>
            </div>
          </div>

          {/* Amount Breakdown Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Agreed Milestone Fee
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-black text-slate-900">
                  {formatINR(netPayable)}
                </span>
                {appliedCoupon && (
                  <span className="text-xs line-through text-slate-400">
                    {formatINR(payment.amount)}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-500">
                {appliedCoupon
                  ? "Estimated after coupon verification · SAC 998314"
                  : "SAC 998314 · GST as applicable"}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Due Date
              </span>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                {payment.dueDate}
              </span>
            </div>
          </div>

          {/* Reward Referral Coupon */}
          <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                Have a Reward Referral Coupon?
              </span>
              {isReferralUnlocked ? (
                <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                  {referrals?.requiredForUnlock || 5}/{referrals?.requiredForUnlock || 5} Verified Clients ✓
                </span>
              ) : (
                <span className="text-[10px] text-emerald-700 font-medium">
                  {referrals?.verifiedClientsCount || 0}/{referrals?.requiredForUnlock || 5} Verified
                </span>
              )}
            </div>

            {isReferralUnlocked && !appliedCoupon && (
              <div className="p-2.5 rounded-xl bg-white border border-emerald-300 flex items-center justify-between gap-2 shadow-xs">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Reward Coupon: {unlockedCode}
                  </span>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    20% estimated discount (-{formatINR(Math.round(payment.amount * 0.2))}) · applied after verification
                  </span>
                </div>
                <Button
                  size="sm"
                  type="button"
                  onClick={() => handleApplyCoupon(unlockedCode)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-7 px-3 rounded-lg font-bold shadow-xs min-h-[44px]"
                >
                  Apply
                </Button>
              </div>
            )}

            {!appliedCoupon && !isReferralUnlocked && (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponStatusMessage) setCouponStatusMessage(null);
                    }}
                    placeholder="Enter your Reward referral coupon code"
                    className="bg-white border-emerald-200 text-slate-900 text-base sm:text-xs h-9 sm:h-8 font-mono placeholder:font-sans uppercase"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleApplyCoupon()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 sm:h-8 px-4 shrink-0 font-bold min-h-[36px]"
                  >
                    Apply
                  </Button>
                </div>

                {couponStatusMessage && (
                  <div
                    className={`text-[11px] p-2 rounded-lg font-medium ${
                      couponStatusMessage.type === "success"
                        ? "bg-emerald-100/90 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {couponStatusMessage.text}
                  </div>
                )}
              </div>
            )}

            {appliedCoupon && (
              <div className="space-y-1 text-xs pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-700 font-bold">
                    Coupon {appliedCoupon} selected (-{formatINR(discountAmount)})
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-red-500 hover:text-red-700 text-[11px] font-semibold underline min-h-[32px] px-1"
                  >
                    Remove
                  </button>
                </div>
                <p className="text-[10px] text-emerald-800/80 leading-relaxed">
                  The discount is confirmed by our billing team along with your payment.
                </p>
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <Label className="text-xs font-bold text-slate-800 mb-2 block">
              Select Payment Mode
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod("upi")}
                className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center transition-all ${
                  method === "upi"
                    ? "bg-blue-50/80 border-blue-600 text-blue-700 shadow-xs font-bold ring-2 ring-blue-500/20"
                    : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                }`}
              >
                <svg viewBox="0 0 32 32" className="w-5 h-5 my-0.5">
                  <path d="M12 3 L20 14 L4 28 Z" fill="#00A859" />
                  <path d="M20 3 L28 14 L12 28 Z" fill="#F37021" />
                </svg>
                <span className="text-[11px] mt-1">UPI / QR</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod("neft")}
                className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center transition-all ${
                  method === "neft"
                    ? "bg-blue-50/80 border-blue-600 text-blue-700 shadow-xs font-bold ring-2 ring-blue-500/20"
                    : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                }`}
              >
                <Building className="w-5 h-5 text-emerald-600 my-0.5" />
                <span className="text-[11px] mt-1">NEFT / RTGS</span>
              </button>
            </div>
          </div>

          {/* UPI */}
          {method === "upi" && (
            upiUri ? (
              <div className="space-y-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center shrink-0">
                    <div className="w-28 h-28 bg-white border border-slate-200 p-1.5 rounded-xl flex items-center justify-center">
                      <QRCodeSVG value={upiUri} size={100} level="M" />
                    </div>
                    <span className="text-[10px] text-slate-600 font-bold mt-1.5">
                      Scan with any UPI app
                    </span>
                  </div>

                  <div className="space-y-2.5 w-full text-xs">
                    <span className="text-[11px] font-bold text-slate-700 block uppercase tracking-wider">
                      Pay via UPI
                    </span>

                    <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-500 block">UPI ID</span>
                        <span className="font-mono text-xs font-bold text-slate-900 truncate block">
                          {paymentConfig.upiId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy("UPI ID", paymentConfig.upiId)}
                        className="text-slate-400 hover:text-slate-700 p-1 shrink-0"
                        aria-label="Copy UPI ID"
                      >
                        {copiedField === "UPI ID" ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Amount</span>
                        <span className="font-bold text-slate-900">{formatINR(netPayable)}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">INR</span>
                    </div>

                    <a
                      href={upiUri}
                      className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 px-3 py-2 transition-colors"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Open UPI App</span>
                    </a>

                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      Opens the UPI app installed on this device. On desktop, scan the QR code or copy the UPI ID into your banking app.
                      {appliedCoupon ? " The coupon discount is applied after our team verifies the transfer." : ""}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 bg-slate-50/70 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600">
                <p className="font-bold text-slate-800">UPI details are not available right now.</p>
                <p className="leading-relaxed">
                  {bankConfigured
                    ? "Switch to NEFT / RTGS to pay using bank transfer, or "
                    : "Please "}
                  message us on WhatsApp or email{" "}
                  <a href="mailto:hello@oomalabs.com" className="font-semibold text-blue-700 underline">
                    hello@oomalabs.com
                  </a>{" "}
                  to receive verified payment details for invoice #{payment.invoiceNumber}.
                </p>
              </div>
            )
          )}

          {/* NEFT / RTGS */}
          {method === "neft" && (
            bankConfigured ? (
              <div className="space-y-2.5 bg-slate-50/70 p-4 rounded-2xl border border-slate-200 text-xs">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200">
                  <span className="font-bold text-slate-900">
                    Bank Transfer Details
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    NEFT / IMPS / RTGS
                  </span>
                </div>

                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-sans text-xs shrink-0">Beneficiary:</span>
                    <span className="text-slate-900 font-bold font-sans text-right">
                      {paymentConfig.beneficiaryName}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-sans text-xs shrink-0">Account Number:</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-blue-700 font-bold truncate">{paymentConfig.bankAccount}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy("Account Number", paymentConfig.bankAccount)}
                        className="text-slate-400 hover:text-slate-700 p-1 shrink-0"
                        aria-label="Copy account number"
                      >
                        {copiedField === "Account Number" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-sans text-xs shrink-0">IFSC Code:</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-amber-700 font-bold truncate">{paymentConfig.bankIfsc}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy("IFSC", paymentConfig.bankIfsc)}
                        className="text-slate-400 hover:text-slate-700 p-1 shrink-0"
                        aria-label="Copy IFSC code"
                      >
                        {copiedField === "IFSC" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {paymentConfig.bankBranch && (
                    <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 font-sans text-xs shrink-0">Bank & Branch:</span>
                      <span className="text-slate-800 font-sans text-[11px] text-right">
                        {paymentConfig.bankBranch}
                      </span>
                    </div>
                  )}

                  {paymentConfig.companyGstin && (
                    <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 font-sans text-xs shrink-0">Company GSTIN:</span>
                      <span className="text-slate-700 font-sans text-[11px] text-right">
                        {paymentConfig.companyGstin}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-sans text-xs shrink-0">Amount:</span>
                    <span className="text-slate-900 font-sans font-bold">{formatINR(netPayable)}</span>
                  </div>

                  <div className="flex justify-between items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-sans text-xs shrink-0">Payment Reference:</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-slate-800 font-bold truncate">{payment.invoiceNumber}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy("Payment Reference", payment.invoiceNumber)}
                        className="text-slate-400 hover:text-slate-700 p-1 shrink-0"
                        aria-label="Copy payment reference"
                      >
                        {copiedField === "Payment Reference" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 pt-1 leading-relaxed">
                  Include invoice #{payment.invoiceNumber} in the transfer reference/remarks. Transfers are verified manually by our billing team; this invoice stays pending until the credit is confirmed.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 bg-slate-50/70 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600">
                <p className="font-bold text-slate-800">Bank transfer details are not available right now.</p>
                <p className="leading-relaxed">
                  {upiConfigured
                    ? "Switch to UPI / QR to pay using UPI, or "
                    : "Please "}
                  message us on WhatsApp or email{" "}
                  <a href="mailto:hello@oomalabs.com" className="font-semibold text-blue-700 underline">
                    hello@oomalabs.com
                  </a>{" "}
                  to receive verified payment details for invoice #{payment.invoiceNumber}.
                </p>
              </div>
            )
          )}

          {/* Trust Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 px-1 pt-1">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Manual verification by our billing team</span>
            </span>
            <span>Receipt emailed after verification</span>
          </div>
        </div>

        {/* Sticky Bottom Actions Bar */}
        <div className="shrink-0 bg-white border-t border-slate-200 p-4 z-20 shadow-lg flex flex-col gap-2">
          <div className="flex gap-2.5">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 bg-white hover:bg-slate-100 border-slate-300 text-slate-700 text-xs h-11 rounded-xl font-bold"
            >
              Close Breakdown
            </Button>
            <Button
              onClick={handleSendPaymentProof}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-11 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              <span>Send Payment Proof (WhatsApp)</span>
            </Button>
          </div>
          <p className="text-[10px] text-slate-500 text-center leading-relaxed">
            We verify every UPI/bank transfer before marking invoice #{payment.invoiceNumber} as <strong>Paid</strong> and emailing your receipt.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PortalPayModal;
