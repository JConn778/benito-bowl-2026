// Builds the Lantern Bay version of the app into lantern/site/ (served at
// /projects/benito-bowl/).
//   npx vite build --config lantern/vite.config.ts
// It is the same app as the main build; only a few images (league and brand
// logos, photos) are swapped for original artwork so the public copy is clean.
import { defineConfig, type Plugin } from "vite";
import fs from "fs";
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
  closeBundle() {
    fs.mkdirSync(path.join(site, "demo"), { recursive: true });
    fs.writeFileSync(
      path.join(site, "demo", "index.html"),
      `<!doctype html><meta charset="utf-8"><title>Benito Bowl</title>
<meta name="robots" content="noindex">
<script>location.replace("../" + location.hash);</script>
<meta http-equiv="refresh" content="0; url=../">
<a href="../">Open Benito Bowl</a>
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
      { find: "@/assets/login-background.png", replacement: src("game/assets/login-background.svg") },
      { find: "@/assets/betting-slip-background.png", replacement: src("game/assets/betting-slip-background.svg") },
      { find: "@/assets/seahawks.svg", replacement: src("game/assets/team-sea.svg") },
      { find: "@/assets/patriots.svg", replacement: src("game/assets/team-ne.svg") },
      { find: "@/assets/bad-bunny-shrek.png", replacement: src("game/assets/bunny.svg") },
      { find: "@/assets/coqui-reference.gif", replacement: src("game/assets/coqui.svg") },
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
