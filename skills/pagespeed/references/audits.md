# Lighthouse audit → cause → fix (Lighthouse 12/13, insight IDs + legacy IDs)

Thresholds (p75, field): LCP ≤2.5s · INP ≤200ms · CLS ≤0.1 · FCP ≤1.8s · TTFB ≤0.8s.
Lab score weights (perf): TBT 30%, LCP 25%, CLS 25%, FCP 10%, SI 10%.

## LCP (loading)

| Audit id | Cause | Generic fix |
|---|---|---|
| `lcp-breakdown-insight` (`largest-contentful-paint-element`) | Read phases: TTFB / load delay / load duration / render delay | Fix the biggest phase first |
| `lcp-discovery-insight` (`prioritize-lcp-image`) | LCP image not in initial HTML, lazy-loaded, or no priority | Real `<img>` in server HTML, **no** `loading="lazy"`, add `fetchpriority="high"`; preload only if it's a CSS background or discovered late |
| `document-latency-insight` (`server-response-time`, `redirects`) | Slow TTFB, redirects, no compression | Page caching / CDN edge cache, remove redirect chains, gzip/brotli |
| `render-blocking-insight` (`render-blocking-resources`) | Sync CSS/JS in `<head>` | `defer`/`async` scripts; inline critical CSS, load the rest async; drop unused stylesheets per page |
| `network-dependency-tree-insight` (`critical-request-chains`, `uses-rel-preconnect`) | Long chains (CSS → font → …) | `preconnect` to ≤3 critical origins; self-host fonts; flatten @import |
| `image-delivery-insight` (`uses-optimized-images`, `modern-image-formats`, `uses-responsive-images`, `offscreen-images`) | Oversized / non-AVIF/WebP / wrong size / eager offscreen | Responsive `srcset`+`sizes`, AVIF/WebP, quality ~75, `loading="lazy"` below the fold only |
| `font-display-insight` (`font-display`) | Invisible text while fonts load | `font-display: swap` (or `optional`), preload 1-2 critical woff2, subset |
| `unused-css-rules`, `unminified-css` | Big global CSS | Split per route/template; purge; minify |
| `cache-insight` (`uses-long-cache-ttl`) | Short cache on static assets | `Cache-Control: public, max-age=31536000, immutable` for hashed assets |
| `uses-text-compression` | No gzip/brotli | Enable at server/CDN |

## TBT / INP (main thread)

| Audit id | Cause | Generic fix |
|---|---|---|
| `bootup-time`, `mainthread-work-breakdown` | Too much JS executed | Find top scripts in items; code-split, remove, or delay |
| `unused-javascript`, `unminified-javascript`, `duplicated-javascript-insight` (`duplicated-javascript`) | Ship less JS | Dynamic import, tree-shake, remove duplicate libs |
| `legacy-javascript-insight` (`legacy-javascript`) | Polyfills/transpile for old browsers | Modern browserslist; drop core-js polyfills |
| `third-parties-insight` (`third-party-summary`) | Chat, analytics, pixels, A/B, reviews widgets | Load after interaction / idle (facade pattern for chat & video), remove unused tags in GTM, consolidate pixels |
| `long-tasks`, `forced-reflow-insight`, `dom-size-insight` (`dom-size`) | Long tasks, layout thrash, huge DOM | Break up work (`scheduler.yield`/`setTimeout`), batch DOM reads/writes, paginate / virtualize, fewer nested wrappers |
| `interaction-to-next-paint-insight` / field INP poor | Slow event handlers | Do UI update first, defer heavy work; debounce input; avoid sync layout in handlers |

## CLS (visual stability)

| Audit id | Cause | Generic fix |
|---|---|---|
| `cls-culprits-insight` (`layout-shifts`, `unsized-images`) | Images/iframes without size, injected banners, late fonts | `width`/`height` or `aspect-ratio` on all media & embeds; reserve space (min-height) for ads/banners/cookie bars; fallback font with `size-adjust` |
| `non-composited-animations` | Animating top/left/height | Animate `transform`/`opacity` only |

## Other often-failing
- `viewport-insight` • missing `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- `errors-in-console`, `inspector-issues` • best-practices score; fix 404 assets, mixed content.
- Accessibility/SEO audits (`color-contrast`, `image-alt`, `link-name`, `meta-description`) • cheap, fix if in code.

## Third-party decision rule
For each item in `third_parties`: needed? → keep. Needed but not above the fold (chat, reviews, social, heatmaps) → delay until first interaction or `requestIdleCallback`. Analytics → keep but `async`/via server-side or GTM with consolidated tags. Not used → remove (with owner OK).
