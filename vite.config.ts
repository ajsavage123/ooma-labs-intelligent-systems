import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import path from "path";
import fs from "fs";

const MEDIA_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

/**
 * Windows junction workaround: Vite dev resolves symlinked `src/assets/*`
 * imports to `/@fs/D:/...`, which can fall through to the SPA `index.html`.
 */
const serveSymlinkedAssetsPlugin = () => ({
  name: "serve-symlinked-assets",
  apply: "serve" as const,
  configureServer(server: import("vite").ViteDevServer) {
    const projectRealRoot = fs.realpathSync(process.cwd()).replace(/\\/g, "/").toLowerCase();
    server.middlewares.use((req, res, next) => {
      const rawUrl = req.url || "";
      if (!rawUrl.startsWith("/@fs/") || rawUrl.includes("?")) return next();
      const filePath = decodeURIComponent(rawUrl.slice("/@fs/".length));
      const ext = path.extname(filePath).toLowerCase();
      const mime = MEDIA_MIME[ext];
      if (!mime) return next();
      const normalized = filePath.replace(/\\/g, "/").toLowerCase();
      if (!normalized.startsWith(projectRealRoot + "/")) return next();
      if (!fs.existsSync(filePath)) return next();
      res.setHeader("Content-Type", mime);
      fs.createReadStream(filePath).pipe(res);
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => ({
  ...(command === "build" ? { root: __dirname } : {}),
  server: {
    host: "0.0.0.0",
    port: 8080,
    hmr: {
      overlay: false,
    },
    fs: {
      strict: false,
    },
  },
  plugins: [
    serveSymlinkedAssetsPlugin(),
    react(),
    sentryVitePlugin({
      org: "oomalabs",
      project: "ooma-labs-web",
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ].filter(Boolean),
  resolve: {
    preserveSymlinks: true,
    dedupe: ["react", "react-dom", "three"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-router-dom",
      "framer-motion",
      "lucide-react",
      "@radix-ui/react-checkbox",
      "@radix-ui/react-dialog",
      "@radix-ui/react-tooltip",
      "three",
      "@react-three/fiber",
      "@react-three/drei",
      "recharts",
      "qrcode.react",
    ],
  },
  build: {
    target: "esnext",
    minify: "esbuild",
    cssMinify: true,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-motion": ["framer-motion"],
          "vendor-icons": ["lucide-react"],
          "vendor-supabase": ["@supabase/supabase-js"],
        },
      },
    },
  },
}));
