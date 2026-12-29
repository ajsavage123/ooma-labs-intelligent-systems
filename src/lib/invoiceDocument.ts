import type { ClientPayment, ClientProject, ClientUser } from "../types";

export interface InvoiceDocumentInput {
  invoice: ClientPayment;
  project: Pick<ClientProject, "title" | "company">;
  client?: Pick<ClientUser, "name" | "email"> | null;
  gstin?: string;
}

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatAmount = (amount: number): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `INR ${safeAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (value: string | undefined): string => value?.trim() || "—";

export const buildInvoiceDocumentHtml = ({
  invoice,
  project,
  client,
  gstin,
}: InvoiceDocumentInput): string => {
  const discount = Math.max(0, Number(invoice.appliedDiscountINR) || 0);
  const fallbackNet = Math.max(0, invoice.amount - discount);
  const netPayable = invoice.netPayableINR ?? fallbackNet;
  const isPaid = invoice.status === "paid";
  const statusLabel = isPaid ? "PAID" : invoice.status === "overdue" ? "PAYMENT OVERDUE" : "PAYMENT PENDING";
  const statusColor = isPaid ? "#047857" : "#b45309";
  const statusBackground = isPaid ? "#d1fae5" : "#fef3c7";
  const generatedOn = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const safeGstin = (gstin || "").trim().toUpperCase();

  const discountRow = discount > 0
    ? `<tr>
        <td>Referral coupon discount${invoice.appliedCouponCode ? ` (${escapeHtml(invoice.appliedCouponCode)})` : ""}</td>
        <td class="num">- ${escapeHtml(formatAmount(discount))}</td>
      </tr>`
    : "";

  const paidRows = isPaid
    ? `<tr><td>Paid on</td><td>${escapeHtml(formatDate(invoice.paidDate))}</td></tr>
       ${invoice.paymentMethod ? `<tr><td>Payment method</td><td>${escapeHtml(invoice.paymentMethod)}</td></tr>` : ""}
       ${invoice.razorpayPaymentId ? `<tr><td>Payment reference</td><td class="mono">${escapeHtml(invoice.razorpayPaymentId)}</td></tr>` : ""}`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    .sheet { max-width: 760px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 36px; }
    .top { display: flex; justify-content: space-between; gap: 24px; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .muted { color: #64748b; font-size: 12px; line-height: 1.5; }
    .status { display: inline-block; padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; color: ${statusColor}; background: ${statusBackground}; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; }
    .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; border-bottom: 1px solid #cbd5e1; padding: 8px 4px; }
    td { padding: 10px 4px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    td.num, th.num { text-align: right; white-space: nowrap; }
    .total td { font-weight: 700; font-size: 15px; border-bottom: none; padding-top: 14px; }
    .meta td { border-bottom: 1px solid #f1f5f9; }
    .note { margin-top: 22px; font-size: 11px; color: #64748b; line-height: 1.6; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    @media print { body { background: #ffffff; padding: 0; } .sheet { border: none; border-radius: 0; padding: 24px; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <h1>OOMA LABS INTELLIGENT SYSTEMS PVT LTD</h1>
        <div class="muted">hello@oomalabs.com · oomalabs.com${safeGstin ? `<br />GSTIN: ${escapeHtml(safeGstin)}` : ""}</div>
      </div>
      <div style="text-align: right;">
        <div class="label">Invoice</div>
        <div class="mono" style="font-weight: 700; margin-bottom: 8px;">${escapeHtml(invoice.invoiceNumber)}</div>
        <span class="status">${statusLabel}</span>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="label">Billed To</div>
        <div style="font-size: 13px; font-weight: 600;">${escapeHtml(project.company)}</div>
        <div class="muted">${client?.name ? `${escapeHtml(client.name)}<br />` : ""}${client?.email ? escapeHtml(client.email) : ""}</div>
      </div>
      <div>
        <div class="label">Project</div>
        <div style="font-size: 13px; font-weight: 600;">${escapeHtml(project.title)}</div>
        <div class="muted">Issued: ${escapeHtml(formatDate(invoice.issueDate))}<br />Due: ${escapeHtml(formatDate(invoice.dueDate))}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr><th>Description</th><th class="num">Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>
            ${escapeHtml(invoice.milestoneTitle)}
            <div class="muted">Milestone fee · SAC ${escapeHtml(invoice.gstSacCode || "998314")}</div>
          </td>
          <td class="num">${escapeHtml(formatAmount(invoice.amount))}</td>
        </tr>
        ${discountRow}
        <tr class="total">
          <td>${isPaid ? "Net Paid" : "Net Payable"}</td>
          <td class="num">${escapeHtml(formatAmount(netPayable))}</td>
        </tr>
      </tbody>
    </table>

    <table class="meta">
      <tbody>
        ${paidRows}
      </tbody>
    </table>

    <div class="note">
      All amounts are in Indian Rupees (INR). GST is applicable as per tax rules (SAC ${escapeHtml(invoice.gstSacCode || "998314")}).
      ${isPaid
        ? "This statement reflects a payment verified by the OOMA Labs billing team."
        : "This statement reflects a pending milestone payment. The invoice is marked paid only after the OOMA Labs billing team verifies the transfer."}
      <br />Generated on ${escapeHtml(generatedOn)} from the OOMA Labs client portal.
    </div>
  </div>
</body>
</html>`;
};

export const downloadInvoiceDocument = (input: InvoiceDocumentInput): string => {
  const html = buildInvoiceDocumentHtml(input);
  const safeNumber = String(input.invoice.invoiceNumber || "invoice").replace(/[^a-zA-Z0-9._-]/g, "_");
  const filename = `${safeNumber}.html`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
};
