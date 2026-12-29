const readEnv = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export interface PaymentConfig {
  beneficiaryName: string;
  upiId: string;
  upiPayeeName: string;
  bankAccount: string;
  bankIfsc: string;
  bankBranch: string;
  companyGstin: string;
}

export const getPaymentConfig = (): PaymentConfig => {
  const env = import.meta.env;
  return {
    beneficiaryName: readEnv(env.VITE_PAYMENT_BENEFICIARY_NAME) || "OOMA LABS INTELLIGENT SYSTEMS PVT LTD",
    upiId: readEnv(env.VITE_PAYMENT_UPI_ID),
    upiPayeeName: readEnv(env.VITE_PAYMENT_UPI_NAME) || "OOMA LABS",
    bankAccount: readEnv(env.VITE_PAYMENT_BANK_ACCOUNT),
    bankIfsc: readEnv(env.VITE_PAYMENT_BANK_IFSC).toUpperCase(),
    bankBranch: readEnv(env.VITE_PAYMENT_BANK_BRANCH),
    companyGstin: readEnv(env.VITE_COMPANY_GSTIN).toUpperCase(),
  };
};

const UPI_ID_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

export const isValidUpiId = (upiId: string): boolean => UPI_ID_PATTERN.test(upiId.trim());

export const hasUpiPaymentDetails = (config: PaymentConfig): boolean => isValidUpiId(config.upiId);

export const hasBankTransferDetails = (config: PaymentConfig): boolean =>
  Boolean(config.bankAccount && config.bankIfsc);

export const buildUpiPaymentUri = (options: {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
}): string | null => {
  const upiId = options.upiId.trim();
  if (!isValidUpiId(upiId)) return null;

  const amount = Number.isFinite(options.amount) && options.amount > 0 ? options.amount.toFixed(2) : "";
  const payeeName = options.payeeName.trim() || "OOMA LABS";
  const parts = [`pa=${encodeURIComponent(upiId)}`, `pn=${encodeURIComponent(payeeName)}`];
  if (amount) parts.push(`am=${amount}`);
  parts.push("cu=INR");
  if (options.note) parts.push(`tn=${encodeURIComponent(options.note.slice(0, 50))}`);
  return `upi://pay?${parts.join("&")}`;
};
