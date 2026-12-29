import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

import("./sentry.client")
  .then(({ initSentryClient }) => {
    const win = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout?: number }) => number;
    };
    if (typeof win.requestIdleCallback === "function") {
      win.requestIdleCallback(() => void initSentryClient(), { timeout: 3000 });
    } else {
      window.setTimeout(() => void initSentryClient(), 1200);
    }
  })
  .catch(() => undefined);
