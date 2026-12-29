export interface SheetSubmitResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Submits form data to a Google Sheet via a Google Apps Script Web App URL.
 * Uses a simple `text/plain` request to avoid CORS preflight (Apps Script does
 * not answer OPTIONS), then validates the JSON status returned by the script.
 */
export async function submitToGoogleSheets(
  formType: string,
  data: Record<string, unknown>
): Promise<SheetSubmitResult> {
  const scriptUrl = String(import.meta.env.VITE_GOOGLE_SCRIPT_URL || "").trim();
  if (!scriptUrl) {
    if (import.meta.env.DEV) {
      console.warn(`[Google Sheets] VITE_GOOGLE_SCRIPT_URL is not configured; "${formType}" was not submitted.`);
    }
    return { ok: false, skipped: true, error: "Form service is not configured." };
  }

  try {
    const response = await fetch(scriptUrl, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        formType,
        ...data,
      }),
    });

    if (!response.ok) {
      return { ok: false, error: `Form service returned HTTP ${response.status}` };
    }

    let parsed: { status?: string; message?: string } | null = null;
    try {
      parsed = (await response.json()) as { status?: string; message?: string };
    } catch {
      // Some Apps Script deployments return opaque/empty bodies on success.
    }

    if (parsed && typeof parsed.status === "string" && parsed.status !== "success") {
      return { ok: false, error: parsed.message || "Form service rejected the submission" };
    }

    return { ok: true };
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error(`[Google Sheets] Failed to submit "${formType}":`, error);
    }
    return { ok: false, error: "Network error while submitting the form" };
  }
}
