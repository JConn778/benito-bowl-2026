// Builds the Lantern Bay version of the app into lantern/site/ (served at
// /projects/benito-bowl/).
//   npx vite build --config lantern/vite.config.ts
// It is the same app as the main build with its party-specific content
// swapped out: src/content/lantern.ts (a fictional game, generic trivia and a
// generic name) replaces src/content/party.ts, and the poster art is replaced
// with original artwork. Nothing from the original party ends up in here.
import { defineConfig, type Plugin } from "vite";
import fs from "fs";
import { content } from "../src/content/lantern";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const root = path.resolve(__dirname, "..");
const src = (p: string) => path.resolve(root, "src", p);
const site = path.resolve(__dirname, "site");

// lantern/site/ also holds cover.png (used by the bay), so instead of emptying
// the folder, remove only what earlier builds wrote, and leave a redirect for
// old links to demo/index.html.
const keep = new Set(["cover.png"]);
const siteFiles: Plugin = {
  name: "lantern-site-files",
  apply: "build",
  buildStart() {
    if (!fs.existsSync(site)) return;
    for (const name of fs.readdirSync(site)) {
      if (!keep.has(name)) fs.rmSync(path.join(site, name), { recursive: true, force: true });
    }
  },
  // The page title and meta tags use the generic name
  transformIndexHtml(html) {
    return html
      .replace(/Benito Bowl[^<"]*/g, (m) => (m.includes(":") ? `${content.appName}: game-day prop picks with a live leaderboard` : content.appName));
  },
  closeBundle() {
    fs.mkdirSync(path.join(site, "demo"), { recursive: true });
    fs.writeFileSync(
      path.join(site, "demo", "index.html"),
      `<!doctype html><meta charset="utf-8"><title>${content.appName}</title>
<meta name="robots" content="noindex">
<script>location.replace("../" + location.hash);</script>
<meta http-equiv="refresh" content="0; url=../">
<a href="../">Open ${content.appName}</a>
`,
    );
  },
};

export default defineConfig({
  root,
  base: "./",
  plugins: [react(), siteFiles],
  envDir: path.resolve(__dirname, "no-env"), // never read any local .env
  resolve: {
    alias: [
      { find: "@/content/party", replacement: src("content/lantern.ts") },
      { find: "@/assets/login-background.png", replacement: src("game/assets/login-background.svg") },
      { find: "@/assets/betting-slip-background.png", replacement: src("game/assets/betting-slip-background.svg") },
      { find: "@", replacement: path.resolve(root, "src") },
    ],
  },
  build: {
    outDir: site,
    emptyOutDir: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
});
