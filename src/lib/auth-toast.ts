import { toast } from "sonner";

/**
 * Render authentication error toasts as solid professional green
 * (matching the portal auth theme) instead of sonner's default red.
 */
export function authError(
  message: string,
  options?: { description?: string; duration?: number; [key: string]: unknown },
) {
  return toast.error(message, {
    ...options,
    className: "border border-[#059669]/60 shadow-lg",
    style: { backgroundColor: "#10b981", color: "#000000" } as React.CSSProperties,
  } as Parameters<typeof toast.error>[1]);
}
