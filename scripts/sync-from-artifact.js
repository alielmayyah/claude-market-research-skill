#!/usr/bin/env node
/*
 * sync-from-artifact.js
 *
 * Keeps assets/template.html in step with the product research page it was
 * derived from (default: ../../artifact/bidup-research.html), so design and
 * infrastructure improvements made there flow into the generic template.
 *
 * Syncs from SOURCE into TARGET:
 *   1. The <style> block contents, with the template's conventions applied:
 *      - #FE8601 / #303683 become var(--brand-orange) / var(--brand-indigo),
 *        except as values of custom-property definitions (--x: #FE8601;)
 *      - "/* REPLACE: brand colors *\/" marker kept before --brand-orange
 *      - ".heat th img {" -> ".heat th .thicon {", ".seenin img {" -> ".seenin .seenicon {"
 *      - the template's letter-badge CSS block kept right before "footer {"
 *      - the template's own first (layout) comment line kept
 *   2. The <script> prefix (theme switch, icon map P, ic(), platform icons ...)
 *      up to "/* ---------- Competitors ---------- *\/", with:
 *      - localStorage key bidup-theme -> research-theme
 *      - "// REPLACE: platform icons" kept before the #plats assignment
 *      - BidUP -> {{PRODUCT}}
 *
 * Never touches: the template's header comment, logo <symbol>, page markup
 * and placeholders, or anything in the script from the Competitors marker on
 * (generic COMPS / MOCKS / FLOWS / MODS and their render code).
 *
 * Usage: node scripts/sync-from-artifact.js [--check] [--source <file>] [--target <file>]
 *   --check  report whether TARGET is in sync; write nothing; exit 1 if not.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const MARKER = '/* ---------- Competitors ---------- */';
const BADGE_FALLBACK = `/* Letter badge when a competitor has no icon */
.lbadge { display: inline-grid; place-items: center; background: var(--brand-indigo); color: #fff; font-family: var(--font-display); font-weight: 700; }
.heat th .lbadge { font-size: 0.9rem; }
.seenin .lbadge { font-size: 0.7rem; }`;

// ---- args ----
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : def; };
const CHECK = argv.includes('--check');
const SOURCE = opt('--source', path.resolve(__dirname, '../../artifact/bidup-research.html'));
const TARGET = opt('--target', path.resolve(__dirname, '../assets/template.html'));

const die = (msg) => { console.error('sync-from-artifact: ' + msg); process.exit(2); };
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { die(`cannot read ${f}: ${e.message}`); } };

// Locate [start, end) of a section's inner text in an LF-normalised document.
function styleRange(doc, label) {
  const s = doc.indexOf('<style>'), e = doc.indexOf('</style>');
  if (s < 0 || e < s) die(`${label}: <style> block not found`);
  return [s + '<style>'.length, e];
}
function scriptPrefixRange(doc, label) {
  const s = doc.indexOf('<script>'), m = doc.indexOf(MARKER, s);
  if (s < 0 || m < 0) die(`${label}: <script> or Competitors marker not found`);
  return [s + '<script>'.length, m];
}
const slice = (doc, [a, b]) => doc.slice(a, b);

// ---- transforms ----
function transformCss(css, tgtCss) {
  // Brand hex -> var(), leaving custom-property definitions (--name: value) alone.
  css = css.replace(/(--[\w-]+\s*:[^;}]*)|#FE8601|#303683/gi, (m, decl) =>
    decl ? decl : m.toUpperCase() === '#FE8601' ? 'var(--brand-orange)' : 'var(--brand-indigo)');
  if (!/\/\* REPLACE: brand colors \*\/ --brand-orange:/.test(css))
    css = css.replace(/(^|\n)(\s*)--brand-orange:/, '$1$2/* REPLACE: brand colors */ --brand-orange:');
  css = css.replace(/\.heat th img \{/g, '.heat th .thicon {').replace(/\.seenin img \{/g, '.seenin .seenicon {');
  if (!css.includes('/* Letter badge when a competitor has no icon */')) {
    const m = tgtCss.match(/\/\* Letter badge when a competitor has no icon \*\/[\s\S]*?(?=\n\n|\n*$)/);
    const badge = m ? m[0] : BADGE_FALLBACK;
    if (!/\nfooter \{/.test(css)) die('SOURCE css has no "footer {" rule to anchor the letter-badge block');
    css = css.replace(/\nfooter \{/, `\n${badge}\n\nfooter {`);
  }
  // Keep the template's own first (layout) comment line.
  const firstLine = (s) => s.match(/^\n?([^\n]*)/)[1];
  const tFirst = firstLine(tgtCss), sFirst = firstLine(css);
  if (tFirst.startsWith('/*') && sFirst.startsWith('/*')) css = css.replace(sFirst, () => tFirst);
  return css.replace(/BidUP/g, '{{PRODUCT}}');
}

function transformScript(js) {
  js = js.replace(/bidup-theme/g, 'research-theme').replace(/BidUP/g, '{{PRODUCT}}');
  if (!/\/\/ REPLACE: platform icons\n\s*document\.getElementById\('plats'\)\.innerHTML =/.test(js))
    js = js.replace(/(^|\n)([ \t]*)document\.getElementById\('plats'\)\.innerHTML =/,
      "$1$2// REPLACE: platform icons\n$2document.getElementById('plats').innerHTML =");
  return js;
}

// ---- build ----
const srcDoc = read(SOURCE).replace(/\r\n/g, '\n');
const tgtRaw = read(TARGET);
const CRLF = /\r\n/.test(tgtRaw);
const tgtDoc = tgtRaw.replace(/\r\n/g, '\n');

const tStyle = styleRange(tgtDoc, 'TARGET'), tScript = scriptPrefixRange(tgtDoc, 'TARGET');
if (tStyle[1] > tScript[0]) die('TARGET: expected <style> before <script>');
const newCss = transformCss(slice(srcDoc, styleRange(srcDoc, 'SOURCE')), slice(tgtDoc, tStyle));
const newJs = transformScript(slice(srcDoc, scriptPrefixRange(srcDoc, 'SOURCE')));

const out = tgtDoc.slice(0, tStyle[0]) + newCss + tgtDoc.slice(tStyle[1], tScript[0]) + newJs + tgtDoc.slice(tScript[1]);

// Report which parts differ, by line count.
function lineDiff(a, b) {
  const A = a.split('\n'), B = b.split('\n'), setB = new Set(B), setA = new Set(A);
  return { removed: A.filter((l) => !setB.has(l)), added: B.filter((l) => !setA.has(l)) };
}
const parts = [
  ['<style> block', slice(tgtDoc, tStyle), newCss],
  ['<script> prefix (before Competitors marker)', slice(tgtDoc, tScript), newJs],
].filter(([, a, b]) => a !== b);

if (!parts.length) { console.log(`In sync: ${path.basename(TARGET)} matches ${path.basename(SOURCE)}.`); process.exit(0); }

for (const [name, a, b] of parts) {
  const { removed, added } = lineDiff(a, b);
  console.log(`${CHECK ? 'Would change' : 'Changing'} ${name}: -${removed.length} / +${added.length} lines`);
  const show = (sign, ls) => ls.slice(0, 8).forEach((l) => console.log(`  ${sign} ${l.length > 140 ? l.slice(0, 140) + '...' : l}`));
  show('-', removed); show('+', added);
  if (removed.length + added.length > 16) console.log('  ...');
}
if (CHECK) { console.log('Out of sync. Run without --check to update.'); process.exit(1); }

// Syntax-check the resulting <script> before touching TARGET.
const script = out.match(/<script>([\s\S]*?)<\/script>/)[1];
try { new vm.Script(script, { filename: 'template.html <script>' }); }
catch (e) { die(`resulting <script> does not parse, TARGET left unchanged:\n${e.stack.split('\n    at ')[0]}`); }

const tmp = TARGET + '.sync-tmp';
fs.writeFileSync(tmp, CRLF ? out.replace(/\n/g, '\r\n') : out);
fs.renameSync(tmp, TARGET);
console.log(`Updated ${TARGET}`);
