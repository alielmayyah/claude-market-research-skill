# Market Research Skill for Claude

A [Claude skill](https://docs.claude.com/en/docs/claude-code/skills) for **Phase 1 product research** on any app or website. You describe a product, and Claude delivers **one visual, branded HTML page** with:

- **Competitors:** each one's key features, app icon, platforms and real App Store screenshots, with a tap-to-enlarge gallery
- **Feature checklist:** a who-has-what grid with icons
- **Screen mockups:** phone screens in your brand colors (sign in with Google/Apple, 4-digit OTP, home, detail + main action, payments), with numbered notes
- **Core flows:** sign-up/login and your product's main action, step by step with icons
- **Feature modules:** everything to build, grouped by module, with a small example preview and a one-line technical note for each feature
- **Light / Dark / Auto theme switch**, full-width layout, your logo and colors

It focuses on **product and technical features**, not business reports: no market-size or fee tables unless you ask.

## Works for any kind of product

| Product | Example prompt |
|---|---|
| Marketplace | "Do market research for **TradeHub**, a second-hand marketplace for furniture and electronics. Web and Flutter. Logo is in `./logo.svg`." |
| E-commerce website | "Phase 1 research for **Lumen**, an online fashion store. Compare the competitors' features and show their screens." |
| Mobile phone store | "Market research for **PhoneZone**, a mobile phone and accessories store with trade-in and instalments. Android, iOS and web." |
| Food delivery | "Competitor research for **Bite**, a food delivery app. Visualize features and flows." |
| Booking app | "Research the competitors for **CourtTime**, an app to book padel courts." |
| Auctions | "Market research for **BidUP**, a general auction app, web + Flutter." |

## Install

**Claude Code:** clone into your skills folder.

```bash
git clone https://github.com/alielmayyah/claude-market-research-skill ~/.claude/skills/market-research
```

On Windows (PowerShell):

```powershell
git clone https://github.com/alielmayyah/claude-market-research-skill "$env:USERPROFILE\.claude\skills\market-research"
```

**Claude.ai:** zip this folder and upload it under *Settings → Capabilities → Skills*.

## How it works

1. Claude asks a few questions: product name, category, platforms, logo, and whether it's a revamp.
2. It picks 5-8 competitors and researches their features.
3. With your OK, `scripts/fetch_appstore_media.js` downloads each competitor's App Store icon and up to 8 screenshots. Claude reviews every image and updates the feature lists from what the screens show.
4. It fills `assets/template.html` with your product, colors, competitors, mockups, flows and modules.
5. It publishes a single page and keeps updating the same link as you ask for changes.

### Fetch script

Needs Node 18+.

```bash
node scripts/fetch_appstore_media.js ./img ebay=282614216 "noon=search:noon shopping@ae"
```

Each argument is `key=<App Store id>` or `key=search:<term>[@country]`. Files are saved as `<key>-icon.png` and `<key>-1.jpg` ... `<key>-8.jpg`, and the script prints a JSON summary.

## Files

```
SKILL.md                         instructions Claude follows
assets/template.html             generic page with {{PLACEHOLDERS}} and REPLACE blocks
scripts/fetch_appstore_media.js  App Store icon + screenshot downloader
scripts/export_pdf.js            page -> PDF with headless Edge/Chrome (uses the page's print styles)
scripts/sync-from-artifact.js    pulls design updates from a product page back into the template
```

### Export a PDF

```bash
node scripts/export_pdf.js ./research.html ./research.pdf
```

### Keep the template in sync with a real project

If you improve a product's research page, you can push its styling and shared code (theme, icons, logos) back into the template. Product data is never copied.

```bash
node scripts/sync-from-artifact.js --source ../artifact/my-research.html --check   # preview
node scripts/sync-from-artifact.js --source ../artifact/my-research.html           # apply
```

## Defaults you can override in your prompt

- One deliverable page only
- Features, not business numbers
- No launch-market or region strategy
- Login and sign-up first; 4-digit OTP; Google and Apple sign-in
- Stops after Phase 1. The later phases (SRS → UI/UX → sprint plan) run only when you ask.

## Notes

Competitor screenshots and icons belong to their owners. They're downloaded for internal research, so check the stores' terms before publishing them more widely.

## License

MIT
