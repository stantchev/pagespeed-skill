<div align="center">

# ⚡ PageSpeed Skill — AI PageSpeed & Core Web Vitals Fixer

### Fix your Google PageSpeed Insights score and Core Web Vitals with one command — for Next.js, Shopify and WordPress

**From 64 to 99 on mobile.** An open-source [Claude Code](https://claude.com/claude-code) skill that runs PageSpeed Insights, finds what's slowing your site down, fixes it in your code, and re-audits.

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Claude Code Skill](https://img.shields.io/badge/Claude%20Code-Skill-d97757)](https://docs.claude.com/en/docs/claude-code/skills)
[![Core Web Vitals](https://img.shields.io/badge/Core%20Web%20Vitals-LCP%20%C2%B7%20INP%20%C2%B7%20CLS-4285F4)](https://web.dev/articles/vitals)
[![Next.js](https://img.shields.io/badge/Next.js-black?logo=nextdotjs)](skills/pagespeed/references/nextjs.md)
[![Shopify](https://img.shields.io/badge/Shopify-95BF47?logo=shopify&logoColor=white)](skills/pagespeed/references/shopify.md)
[![WordPress](https://img.shields.io/badge/WordPress-21759B?logo=wordpress&logoColor=white)](skills/pagespeed/references/wordpress.md)

</div>

---

## Before → After

Real result on a production site, PageSpeed Insights, **mobile**:

| Before | After |
|:---:|:---:|
| <img src="assets/before-pagespeed-64.jpg" alt="PageSpeed Insights mobile score before optimization: Performance 64, Accessibility 68, Best Practices 73, SEO 61" width="420"> | <img src="assets/after-pagespeed-99.png" alt="PageSpeed Insights mobile score after optimization with Claude PageSpeed Skill: Performance 99, Accessibility 96, Best Practices 100, SEO 100" width="420"> |

| Category | Before | After | Change |
|---|:---:|:---:|:---:|
| **Performance** | 🟠 64 | 🟢 **99** | **+35** |
| **Accessibility** | 🟠 68 | 🟢 **96** | +28 |
| **Best Practices** | 🟠 73 | 🟢 **100** | +27 |
| **SEO** | 🟠 61 | 🟢 **100** | +39 |
| **Agentic Browsing** | 3/3 | 3/3 | — |

### Next.js site with a live 3D hero: 61 → 100

[delgadocafe.vercel.app](https://delgadocafe.vercel.app/), a pizzeria site with a three.js pizza on the homepage. Fixed with Claude Code using the same audit → plan → fix → verify workflow, **with the 3D and its animations kept**.

| | Before | After |
|:---:|:---:|:---:|
| **Mobile** | <img src="assets/delgado-before-mobile-63.png" alt="PageSpeed Insights mobile score before optimization: Performance 63, Accessibility 100, Best Practices 100, SEO 100" width="420"> | <img src="assets/delgado-after-mobile-100.png" alt="PageSpeed Insights mobile score after optimization: Performance 100, Accessibility 100, Best Practices 100, SEO 100" width="420"> |
| **Desktop** | <img src="assets/delgado-before-desktop-61.png" alt="PageSpeed Insights desktop score before optimization: Performance 61, Accessibility 100, Best Practices 100, SEO 100" width="420"> | <img src="assets/delgado-after-desktop-100.png" alt="PageSpeed Insights desktop score after optimization: Performance 100, Accessibility 100, Best Practices 100, SEO 100" width="420"> |

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|:---:|:---:|:---:|:---:|
| **Performance** | 🟠 63 | 🟢 **100** | 🟠 61 | 🟢 **100** |
| **Total Blocking Time** | 32,390 ms | **0 ms** | 26,750 ms | **0 ms** |
| **Speed Index** | 7.6 s | **1.2 s** | 4.2 s | **0.6 s** |

**What fixed it:** a still image paints first and the 3D starts on the first interaction (or about 10 s after load), devices without a working graphics card keep the still, and the fonts were cut to half their size. Lab scores don't include the 3D, because it starts after the test has finished measuring.

---

## Why this skill

Most "PageSpeed tools" give you a report. This one **changes your code**.

- 🔍 **Measures for real.** Google PageSpeed Insights API, lab data (Lighthouse 13) **and** CrUX field data from real Chrome users, mobile and desktop in parallel.
- 🧭 **Detects your stack.** Next.js (App/Pages Router), Shopify (Liquid themes, Hydrogen), WordPress (block/classic themes, plugins, WooCommerce) — from the live URL and from your local project.
- 🎯 **Finds the root cause.** Breaks LCP into phases (TTFB / load delay / render delay), names the LCP element, ranks every failing audit by milliseconds saved, lists heavy third-party scripts.
- 🛠️ **Fixes it in your code.** Platform-specific playbooks: `next/image` priority & `sizes`, `next/font`, `next/script`, Liquid `image_tag` with `fetchpriority`, deferred theme scripts, `wp_enqueue_script` `strategy => defer`, per-page asset dequeueing, and more.
- ✅ **Plan first, safe by default.** Shows a ranked plan and waits for your approval. Never pushes to a live Shopify theme or edits wp-admin. Outside-the-code issues (apps, hosting, CDN) go to a separate "owner actions" list.
- 📈 **Verifies.** Re-runs PageSpeed after deploy and shows before → after.
- 📄 **Client report.** Optional plain-language HTML report for clients or your boss.

## What it fixes

| Core Web Vital / audit | Typical fixes applied |
|---|---|
| **LCP** — Largest Contentful Paint | LCP image discoverable + `fetchpriority="high"`, no lazy-load on hero, responsive `srcset`/`sizes`, AVIF/WebP, preload only when needed, critical CSS, server/edge caching |
| **INP / TBT** — Interaction to Next Paint | Code splitting, dynamic imports, delaying chat/review/pixel scripts, removing legacy polyfills, barrel-import cleanup, `startTransition` |
| **CLS** — Cumulative Layout Shift | `width`/`height` or `aspect-ratio` on media, reserved space for banners & app blocks, font fallback metrics |
| **FCP / render-blocking** | `defer`/`async` scripts, async non-critical CSS, self-hosted fonts with `font-display: swap`, fewer origins |
| **TTFB** | Static/ISR in Next.js, Liquid loop cleanup, WordPress page cache, autoload & query diagnostics via WP-CLI |
| **Accessibility / SEO / Best Practices** | Contrast, alt text, link names, meta tags, viewport, console errors |

## Install

**Option 1 — Claude Code plugin marketplace**

```bash
/plugin marketplace add stantchev/pagespeed-skill
/plugin install pagespeed@pagespeed-skill
```

**Option 2 — copy the skill**

```bash
git clone https://github.com/stantchev/pagespeed-skill.git
cp -r pagespeed-skill/skills/pagespeed ~/.claude/skills/pagespeed
```

Requires Node.js 18+. No npm dependencies.

### API key (optional, recommended)

Works without a key, but anonymous requests are rate-limited. Get a free key in [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → *Create credentials* → *API key* → restrict to **PageSpeed Insights API**.

```bash
export GOOGLE_PAGESPEED_API_KEY=your_key
# or
echo 'GOOGLE_PAGESPEED_API_KEY=your_key' > ~/.claude/skills/pagespeed/.env
```

## Usage

Open Claude Code in your project folder:

```bash
/pagespeed https://example.com                    # mobile audit + fix plan
/pagespeed https://example.com --strategy both    # mobile + desktop
/pagespeed https://example.com --apply            # apply fixes without waiting
/pagespeed https://example.com --report           # + client-facing HTML report
```

Or just ask: *"Why is my Shopify store slow on mobile?"*, *"Fix LCP on the homepage"*, *"Get PageSpeed to 90+"*.

The scripts also work standalone, without Claude:

```bash
node skills/pagespeed/scripts/psi.mjs example.com --strategy both --pretty
node skills/pagespeed/scripts/detect.mjs example.com --dir ./my-project
```

<details>
<summary>Example <code>psi.mjs</code> output (trimmed)</summary>

```json
{
  "strategy": "mobile",
  "scores": { "performance": 79, "accessibility": 90, "best-practices": 96, "seo": 92 },
  "lab": { "FCP_ms": 2552, "LCP_ms": 2552, "TBT_ms": 449, "CLS": "0.097" },
  "field_origin": { "overall": "SLOW", "LCP_ms": { "p75": 3035, "cat": "AVERAGE" }, "INP_ms": { "p75": 201, "cat": "AVERAGE" } },
  "lcp_phases": "timeToFirstByte:3 elementRenderDelay:551",
  "third_parties": [{ "entity": "Google Tag Manager", "kb": 293, "mainThread_ms": 277 }],
  "failing": [
    { "id": "render-blocking-insight", "savings_ms": 1600, "metrics": ["LCP", "FCP"] },
    { "id": "unused-css-rules", "savings_ms": 900, "savings_kb": 141 }
  ]
}
```
</details>

## How it works

```
 /pagespeed <url>
     │
     ├─ 1. Measure    psi.mjs  → PageSpeed Insights API (Lighthouse lab + CrUX field)
     │                detect.mjs → Next.js / Shopify / WordPress / other
     ├─ 2. Diagnose   references/audits.md + platform playbook
     ├─ 3. Plan       ranked table: problem · evidence · fix · files · impact · risk
     ├─ 4. Apply      after your OK · build / theme check / php -l
     ├─ 5. Verify     re-run PageSpeed → before vs after
     └─ 6. Report     optional HTML report
```

```
skills/pagespeed/
├── SKILL.md                 # workflow Claude follows
├── scripts/
│   ├── psi.mjs              # PageSpeed Insights → compact JSON (≈15 KB instead of 1 MB)
│   └── detect.mjs           # platform & stack detection (URL + local folder)
└── references/
    ├── audits.md            # Lighthouse audit id → root cause → fix
    ├── nextjs.md            # Next.js playbook
    ├── shopify.md           # Shopify playbook
    └── wordpress.md         # WordPress playbook
```

## FAQ

**Does it work with Cursor, Codex or other AI agents?**
The skill follows the open [Agent Skills](https://agentskills.io) format (`SKILL.md` + scripts), so any agent that supports skills can use it. The scripts are plain Node.js.

**Will it guarantee a 100 score?**
No honest tool can — lab scores vary ±5–10 between runs, and third-party scripts you don't control matter. It fixes the named failing audits and shows the measured difference.

**Lab score vs. field data — which one matters for SEO?**
Google ranks on **field data** (CrUX, 75th percentile of real users over 28 days). The skill prioritizes failing field metrics when they exist, and reminds you that field data needs time to update after a deploy.

**Can it audit localhost or a staging site behind a password?**
PageSpeed Insights only reaches public URLs. For private URLs the skill falls back to local Lighthouse (`npx lighthouse`).

**Is my site data sent anywhere?**
Only the URL is sent to Google's PageSpeed Insights API. Your code stays on your machine.

## Credits

Built on ideas from the best open-source work on web performance:
[vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) (React & Next.js best practices) ·
[addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) (Core Web Vitals methodology) ·
[WordPress/agent-skills](https://github.com/WordPress/agent-skills) (WordPress performance) ·
[Shopify Theme Check](https://shopify.dev/docs/storefronts/themes/tools/theme-check) ·
[web.dev](https://web.dev/articles/vitals).

## License

[MIT](LICENSE) — free for personal and commercial use. If this skill helped your PageSpeed score, a ⭐ helps others find it.

---

<sub>Keywords: PageSpeed Insights, Google PageSpeed score, Core Web Vitals, LCP, INP, CLS, Lighthouse, website speed optimization, page speed, Next.js performance, Shopify speed optimization, WordPress speed optimization, Claude Code skill, AI agent skill, technical SEO.</sub>
