// Renders mockups-html/*.html to ../screens/*.png at 390x844, 2x.  Run after `python3 mockups.py`.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const dir = path.join(__dirname, 'mockups-html'); const out = path.join(__dirname, '..', 'screens');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
    await p.goto('file://' + path.join(dir, f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const over = await p.evaluate(() => { const c = document.querySelector('.content'); return c.scrollHeight - c.clientHeight; });
    await p.screenshot({ path: path.join(out, f.replace('.html', '.png')) });
    console.log(f, over > 2 ? 'OVERFLOW ' + over : 'ok');
  }
  await b.close();
})();
