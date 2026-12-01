#!/usr/bin/env node
// Download App Store icons and screenshots for competitor research.
//
// Usage:
//   node fetch_appstore_media.js <outDir> key=<appId>[@country] key=search:<term>[@country] ...
// Examples:
//   node fetch_appstore_media.js ./img ebay=282614216 whatnot=1488269261 "catawiki=search:catawiki@nl"
//
// Writes <outDir>/<key>-icon.png (256px) and <key>-1.jpg ... <key>-8.jpg (300x650 box),
// then prints a JSON summary: { key: { name, id, shots } }. Needs Node 18+ (built-in fetch).

const fs = require('fs');
const path = require('path');

const MAX_SHOTS = 8;
const [outDir, ...specs] = process.argv.slice(2);
if (!outDir || !specs.length) {
  console.error('Usage: node fetch_appstore_media.js <outDir> key=<appId>[@country] key=search:<term>[@country] ...');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} for ${url}`);
  return r.json();
}

async function download(url, file) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} for ${url}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

async function findApp(value) {
  let [query, country = 'us'] = value.split('@');
  if (query.startsWith('search:')) {
    const term = encodeURIComponent(query.slice(7));
    const d = await getJson(`https://itunes.apple.com/search?term=${term}&entity=software&country=${country}&limit=1`);
    return d.results[0];
  }
  // Try the given country first, then a few common stores.
  for (const c of [country, 'us', 'sa', 'ae', 'eg', 'gb']) {
    const d = await getJson(`https://itunes.apple.com/lookup?id=${query}&country=${c}`);
    if (d.results && d.results[0]) return d.results[0];
  }
  return null;
}

(async () => {
  const summary = {};
  for (const spec of specs) {
    const eq = spec.indexOf('=');
    const key = spec.slice(0, eq), value = spec.slice(eq + 1);
    try {
      const app = await findApp(value);
      if (!app) { summary[key] = { error: 'not found on the App Store' }; continue; }
      const icon = app.artworkUrl512.replace(/\/[0-9]+x[0-9]+bb\.(jpg|png)$/, '/256x256bb.png');
      await download(icon, path.join(outDir, `${key}-icon.png`));
      const shots = (app.screenshotUrls || []).slice(0, MAX_SHOTS);
      for (let i = 0; i < shots.length; i++) {
        const url = shots[i].replace(/\/[0-9]+x[0-9]+bb\.(jpg|png)$/, '/300x650bb.jpg');
        await download(url, path.join(outDir, `${key}-${i + 1}.jpg`));
      }
      summary[key] = { name: app.trackName, id: app.trackId, seller: app.sellerName, shots: shots.length };
    } catch (e) {
      summary[key] = { error: String(e.message || e) };
    }
  }
  console.log(JSON.stringify(summary, null, 2));
})();
