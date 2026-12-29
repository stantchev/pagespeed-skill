---
name: pagespeed
description: |
  Universal website speed audit + fix for Next.js, Shopify and WordPress (works on any site).
  Runs Google PageSpeed Insights (lab + CrUX field data), detects the platform from the URL and/or the
  local project, maps failing Lighthouse audits to platform-specific fixes, applies approved fixes, and
  re-audits. Use when the user says "PageSpeed", "speed up the site", "Core Web Vitals", "LCP/INP/CLS",
  "Lighthouse score", "slow site", "/pagespeed". Plan-first: never edits files without approval unless --apply.
user-invocable: true
---

# /pagespeed

```
/pagespeed <url>                    mobile audit + plan (default)
/pagespeed <url> --strategy both    mobile + desktop
/pagespeed <url> --apply            apply the plan without waiting, then re-audit
/pagespeed <url> --report           also write a client-facing HTML report (Bulgarian unless asked otherwise)
/pagespeed                          no URL → infer from the project (package.json homepage, vercel/netlify config, shopify.theme.toml store, WP siteurl) or ask
```

Skill dir: `${CLAUDE_SKILL_DIR}` (below: `$S`). If that is not a real path, `$S` is the folder that contains this SKILL.md. Scripts need Node 18+.

## Workflow

### 1. Measure (never guess)
Run in parallel:
- `node $S/scripts/psi.mjs <url> --strategy <s> --out <scratch>/psi-before.json` → compact JSON: scores, lab metrics, CrUX field (page + origin), LCP element + phases, third parties, `failing[]` sorted by savings.
- `node $S/scripts/detect.mjs <url> --dir <cwd>` → platform from the live HTML (shopify / wordpress / nextjs, theme, plugins, router, CDN cache) and from the local folder.

Key: `$GOOGLE_PAGESPEED_API_KEY`, else `$S/.env`, else `../speed-fix/.env`, else anonymous (rate-limited; script retries 3×). PSI only works on public URLs; for localhost/staging behind auth use `npx lighthouse <url> --output=json --only-categories=performance --form-factor=mobile --chrome-flags="--headless"`.

Lab scores swing ±5-10 between runs. If the score is borderline or a claim matters, run PSI 3× and use the median.

### 2. Diagnose
Read `references/audits.md` (audit id → root cause → fix). Then read ONLY the playbook for the detected platform:
- Next.js → `references/nextjs.md`
- Shopify (theme / Hydrogen) → `references/shopify.md`
- WordPress (theme / plugin / site root) → `references/wordpress.md`
- anything else → `audits.md` generic fixes are enough.

Rules for diagnosis:
- **Field data beats lab data.** If CrUX exists, the failing field metric decides the priority (Google ranks on field p75). INP has no lab equivalent • TBT is the proxy.
- Use `lcp_phases`: big TTFB → server/cache; big resource load delay → LCP image discovered late; big render delay → render-blocking CSS/JS or client-side rendering.
- Separate what is **in the code you have** from what is **outside** (third-party apps, hosting, CDN, plugin settings in wp-admin, Shopify apps). Outside items go to a "needs owner action" list, not into edits.

### 3. Plan
Show a table, ranked by expected impact (savings_ms on the failing metric, then effort):

| # | Problem (audit) | Evidence | Fix | File(s) | Impact | Risk |

Then a "needs owner action" list. Stop and wait for approval unless `--apply`.

### 4. Apply
- Smallest correct diff; follow the project's existing style. Never change visual design or remove features/tracking without explicit OK • defer/delay them instead.
- Never add new dependencies/plugins without asking.
- After edits run the project's checks: Next.js `<pm> run build` (+ lint/typecheck if present); Shopify `shopify theme check` (if CLI installed); WordPress `php -l` on changed files.

### 5. Verify
Changes are only measurable after deploy. If the user deploys (or there is a preview URL), re-run `psi.mjs ... --out psi-after.json` and show before → after for scores, lab metrics, and each fixed audit. Say plainly that CrUX field data updates over ~28 days, so field improvements are not visible immediately.

### 6. Report (`--report` or on request)
A single self-contained HTML page: summary in plain language, score/metric before→after, what was fixed, what remains + who must act. No jargon without a one-line explanation.

## Hard rules
- Don't claim a metric fails without PSI/Lighthouse/CrUX evidence.
- Don't promise a specific score. Promise fixes for named audits.
- Don't touch `.env` or secrets; never print the API key.
- Don't edit production WordPress/Shopify directly (no live theme push, no wp-admin changes) • work in the local copy / unpublished theme / staging and tell the user how to publish.
