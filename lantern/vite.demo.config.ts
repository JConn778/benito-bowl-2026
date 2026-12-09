// Builds the static showcase demo into lantern/site/demo/.
//   npx vite build --config lantern/vite.demo.config.ts
// The real app code is used as-is; only the Supabase client and a few images
// (league/brand logos and photos) are swapped for demo stand-ins.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const root = path.resolve(__dirname, "..");
const src = (p: string) => path.resolve(root, "src", p);

export default defineConfig({
  root,
  base: "./",
  plugins: [react()],
  define: {
    "import.meta.env.VITE_DEMO": JSON.stringify("true"),
    // The real client is never bundled, but keep these empty for safety
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(""),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(""),
    "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(""),
  },
  envDir: path.resolve(__dirname, "no-env"), // never read the repo's .env
  resolve: {
    alias: [
      { find: "@/integrations/supabase/client", replacement: src("demo/supabaseDemo.ts") },
      { find: "@/assets/login-background.png", replacement: src("demo/assets/login-background.svg") },
      { find: "@/assets/betting-slip-background.png", replacement: src("demo/assets/betting-slip-background.svg") },
      { find: "@/assets/seahawks.svg", replacement: src("demo/assets/team-sea.svg") },
      { find: "@/assets/patriots.svg", replacement: src("demo/assets/team-ne.svg") },
      { find: "@/assets/bad-bunny-shrek.png", replacement: src("demo/assets/bunny.svg") },
      { find: "@/assets/coqui-reference.gif", replacement: src("demo/assets/coqui.svg") },
      { find: "@", replacement: path.resolve(root, "src") },
    ],
  },
  build: {
    outDir: path.resolve(__dirname, "site/demo"),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
});
