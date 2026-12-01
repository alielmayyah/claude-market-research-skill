#!/usr/bin/env node
// Export a research page to PDF with headless Edge or Chrome.
// Usage: node export_pdf.js <page.html> <out.pdf>
// The page's own @media print rules handle the layout; this script adds a doctype,
// forces the light theme, prints, and removes its temporary copy. The source is never modified.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const [srcArg, outArg] = process.argv.slice(2);
if (!srcArg || !outArg) { console.error('Usage: node export_pdf.js <page.html> <out.pdf>'); process.exit(1); }
const src = path.resolve(srcArg), out = path.resolve(outArg);
const tmp = path.join(path.dirname(src), '_print.html'); // same folder so relative img/ paths resolve

const browsers = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];
const browser = browsers.find(p => fs.existsSync(p));
if (!browser) { console.error('Edge or Chrome not found.'); process.exit(1); }

const html = fs.readFileSync(src, 'utf8').replace(/ loading="lazy"/g, '');
fs.writeFileSync(tmp,
  '<!doctype html>\n<html lang="en" data-theme="light">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
  html + '\n<script>document.documentElement.setAttribute("data-theme","light");</script>\n');

try {
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    '--virtual-time-budget=15000', '--run-all-compositor-stages-before-draw',
    `--print-to-pdf=${out}`, 'file:///' + tmp.replace(/\\/g, '/').replace(/^\//, ''),
  ], { stdio: 'ignore', timeout: 120000 });
} finally {
  fs.rmSync(tmp, { force: true });
}
console.log(`PDF written: ${out} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
