// Renders cover.html to ../site/cover.png. Expects cover-*.png phone screenshots
// next to cover.html (copy them from ../site/img/screen-*.png).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const dir = process.argv[2] || __dirname;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 750 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(dir, 'cover.html'));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.resolve(__dirname, '../site/cover.png') });
  await b.close();
})();
