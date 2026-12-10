// Renders cv/en.html and cv/zh.html to the PDFs the site links to.
//   node cv/build-pdf.js
// Needs Playwright with Chromium. Fonts: Inter for Latin text; for Chinese, Noto Sans SC if it is installed
// (or if FONTSOURCE_SC points at an unpacked @fontsource/noto-sans-sc package), otherwise the system's CJK font.
// No Playwright? Open the HTML in Chrome and print it (A4, margins "Default", background graphics on).
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const dir = __dirname;
const out = path.join(dir, '..', 'assets', 'files');
const jobs = [
  { src: 'en.html', pdf: 'jinzhe-liu-cv.pdf' },
  { src: 'zh.html', pdf: 'jinzhe-liu-cv-zh.pdf' },
];

function fontsourceCss() {
  const pkg = process.env.FONTSOURCE_SC;
  if (!pkg) return '';
  return ['400', '500', '600', '700'].map(w => {
    const f = path.join(pkg, `${w}.css`);
    if (!fs.existsSync(f)) return '';
    return fs.readFileSync(f, 'utf8').replace(/url\(\.\/files\//g, `url(file://${pkg}/files/`);
  }).join('\n');
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const extra = fontsourceCss();
  for (const { src, pdf } of jobs) {
    await page.goto('file://' + path.join(dir, src));
    if (extra) await page.addStyleTag({ content: extra });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(out, pdf), format: 'A4', preferCSSPageSize: true, printBackground: true });
    console.log('wrote', path.join('assets/files', pdf));
  }
  await browser.close();
})();
