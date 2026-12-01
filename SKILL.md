---
name: market-research
description: Phase 1 product research for any app or web product, new or a revamp (marketplaces, e-commerce sites, mobile phone or electronics stores, delivery, booking, auctions, SaaS and more). It covers competitor features, real App Store screenshots and icons, a who-has-what checklist, branded screen mockups, core user flows, and a feature list by module with technical notes, all delivered as ONE visual, branded HTML artifact with light/dark mode. Use when the user asks for market research, competitor research or analysis, a feature comparison, "phase 1" of a product, or wants competitor screenshots and features visualized.
---

# Market research (Phase 1, feature-focused)

Produce one visual research page for any product idea: what competitors do, what their screens look like, and which features the new product should build. The page is about product and technical features, not a business report.

`assets/template.html` is a generic, working page with placeholder data. Copy it into the project and fill it in for the new product.

## Defaults (follow unless the user asks otherwise)

- **One deliverable.** A single published HTML artifact. No extra Doc, memo or second page. Republish to the same file path so the link stays the same.
- **Features, not business.** Leave out market size, growth, revenue, fees, pricing tables and positioning maps unless asked.
- **No target-market decision.** Don't add launch-country or region strategy unless asked. A competitor's own home country can appear as a fact.
- **Stay in scope.** Phase 1 is research and features. The usual later phases are 2) SRS, 3) UI/UX, 4) implementation plan with sprints. Start them only when asked.
- **Visual first.** Put an icon on every feature, step and module. Use real screenshots, phone mockups and small example previews. Keep feature lists short and simple.
- **Branded.** Use the user's logo as an inline SVG `<symbol>` and its colors as tokens. Use the full page width and a Light / Dark / Auto switch.
- **Platforms.** Show the product's platforms as icons in the hero (e.g. Web, Flutter, Android, iOS, desktop).
- **Accounts first.** Login and sign-up come first in feature lists and flows. Use a 4-digit OTP, and show Google and Apple logos for social sign-in.

## Workflow

1. **Ask the basics** (one AskUserQuestion call, only what you can't infer):
   - product name and one-line description
   - product category, picking the sub-type when it changes who the competitors are
   - platforms
   - logo file (if there's none, pick a 2-color palette and use a wordmark)
   - whether it's a revamp of an existing product
2. **Pick 5-8 competitors:** 2-3 large established products, plus smaller or niche apps in the same category. Search the web for each one's features.
3. **Get real images** (ask once before downloading, giving the source, count and rough size):
   ```
   node scripts/fetch_appstore_media.js <outDir>/img key1=<appId> "key2=search:<term>@<country>"
   ```
   - It writes `<key>-icon.png` and `<key>-1.jpg` to `<key>-8.jpg`, and prints a JSON summary with each app's screenshot count.
   - For web-only competitors, skip screenshots and use a letter badge, unless the user supplies images.
4. **Look at every image before using it** (Read each file).
   - Screenshots often show features the store text doesn't. Update the feature lists and checklist from what you actually see.
   - If an app isn't found, keep it with a letter badge and a "not listed on the App Store" note.
5. **Build the page** from `assets/template.html`:
   - Replace the placeholders `{{PRODUCT}}`, `{{CATEGORY}}`, `{{N}}` (number of competitors) and `{{DATE}}`.
   - Fill in every block marked `REPLACE`:

   | Block | What to put there |
   |---|---|
   | `<symbol id="logo">` | The user's logo paths, replacing the placeholder mark. Use `fill="currentColor"` for parts that must flip in dark mode. |
   | CSS tokens | The two brand colors in `--brand-orange` and `--brand-indigo` (the names are just slots). Also update `--indigo`, `--indigo-ink`, `--logo-spark` and `--hero-bg`. |
   | `plats` | Platform icons. |
   | `COMPS` | Competitors. Each has `k` (the image key, or `null` for a letter badge), `shots` (screenshot count) and features as `[iconKey, text]`. |
   | Checklist `F` / `M` | Features × competitors (keyed by competitor name). Use 1 only where verified. |
   | `TABS` | The mockups' bottom tabs. |
   | `MOCKS` | 5-6 phone screens for this product: sign in, 4-digit OTP, home/browse, the main detail + action screen, one signature screen, and payments/settings. Each gets numbered notes and a "Pattern seen in" row of competitor icons. |
   | `FLOWS` | Sign-up/login first, then the product's core action (e.g. place a bid, book a slot, place an order). App steps are orange; server steps are indigo. |
   | `MODS` | Feature modules for this domain, each with an `ex` example preview and features as `[icon, feature, technical note]`. |

   Icons live in the `P` map as 24×24 stroke paths. Add any you need.
6. **Check and publish:**
   - Extract the `<script>` block and run `node --check` on it.
   - Publish with the Artifact tool, passing every `img/*` file in `files` on the first publish. Later publishes only need new or changed files.
7. **Export a PDF** next to the page when the user wants one: `node scripts/export_pdf.js <page.html> <out.pdf>`. The template's `@media print` rules handle the layout. Re-export it after every change to the page.
8. **Feed improvements back into the skill.** If you improved the design or shared code on a real project's page, run `node scripts/sync-from-artifact.js --source <page.html>`. It copies styles and the script code before the Competitors marker. Render code after that marker, such as a new panel or button, has to be ported into `template.html` by hand.
9. **Report briefly:** the link, what changed, and what wasn't verified (e.g. "I haven't viewed the rendered page", "smaller apps are from store listings").

## Page sections (in order)

1. Sticky top bar: logo, section links, Light / Dark / Auto switch (saved in localStorage inside try/catch).
2. Hero: large logo, one-line title, platform icons.
3. Competitors: one row per app with its icon, feature count, platform badges (Apple / Android / globe logos) and icon feature list, plus a sideways-scrolling strip of every screenshot with a tap-to-enlarge lightbox (arrow keys page through). A "View details" button opens a panel with all of that app's features, its checklist results, links and every screenshot in a grid.
   - Mockups use real product photos where possible: freely licensed images from Wikimedia Commons (CC0 / CC BY / CC BY-SA), credited in the footer.
4. Feature checklist: app icons in the header, feature icons in the rows, ✓ / – cells.
5. Screen mockups: phone frames in brand colors with numbered notes.
6. Core flows: icon steps, mini visuals (social logos, 4 OTP boxes) and arrows.
7. Feature modules: icon header, example preview, features with technical notes.
8. Footer: competitor screenshots and icons belong to their owners.
