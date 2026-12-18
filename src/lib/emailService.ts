import { getSupabaseClient } from "./supabase";
import type { EmailEventType } from "../../api/emailTemplates";

export interface SendEmailResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Dispatches a transactional email through the server-side `/api/send-email` Vercel function.
 * Never throws so UI workflows continue cleanly even if offline or daily free-tier quota is reached.
 */
export async function sendTransactionalEmail(
  event: EmailEventType,
  payload: Record<string, unknown>,
  honeypot = ""
): Promise<SendEmailResult> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
    }

    const response = await fetch("/api/send-email", {
      method: "POST",
      headers,
      body: JSON.stringify({ event, payload, honeypot }),
    });

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: errData.error || `HTTP ${response.status}` };
    }

    return (await response.json()) as SendEmailResult;
  } catch (err: unknown) {
    if (import.meta.env.DEV) {
      console.warn("[emailService] Failed to reach /api/send-email:", err);
    }
    return { ok: false, skipped: true };
  }
}
