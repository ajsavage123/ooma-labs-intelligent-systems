import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { evaluateSubmissionGuard, BotCheckResult } from "@/lib/botProtection";

interface UseFormBotGuardOptions {
  minInteractionMs?: number;
  cooldownMs?: number;
  maxSubmissionsPerWindow?: number;
  windowMs?: number;
}

/**
 * React hook pairing an invisible honeypot field with timing and rate-limit checks.
 */
export function useFormBotGuard(formId: string, options?: UseFormBotGuardOptions) {
  const [honeypotValue, setHoneypotValue] = useState("");
  const openedAtRef = useRef<number>(Date.now());

  const resetTimer = useCallback(() => {
    openedAtRef.current = Date.now();
  }, []);

  const verifyHuman = useCallback(
    (messageText?: string): BotCheckResult =>
      evaluateSubmissionGuard({
        formId,
        honeypotValue,
        mountedAtMs: openedAtRef.current,
        messageText,
        ...options,
      }),
    [formId, honeypotValue, options]
  );

  /**
   * Runs anti-bot validation and handles toast/silent-drop behavior uniformly.
   * Returns true only when the submission should proceed to network/API calls.
   */
  const assertHuman = useCallback(
    (onSilentBotDrop?: () => void, messageText?: string): boolean => {
      const result = verifyHuman(messageText);
      if (result.allowed) return true;

      if (result.silentDrop) {
        setHoneypotValue("");
        onSilentBotDrop?.();
        return false;
      }

      if (result.userMessage) {
        toast.error(result.userMessage);
      }
      return false;
    },
    [verifyHuman]
  );

  return {
    honeypotValue,
    setHoneypotValue,
    resetTimer,
    verifyHuman,
    assertHuman,
  };
}
