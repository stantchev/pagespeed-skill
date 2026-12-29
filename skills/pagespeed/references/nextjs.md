# Next.js playbook

Sources: Vercel `react-best-practices` (vercel-labs/agent-skills), Next.js docs. Check `next` version first (`detect.mjs` → `local.next`); App Router (13.4+) vs Pages Router changes the fix.

## Find the problem in code
- LCP element selector → grep the component that renders it.
- `unused-javascript` URLs `/_next/static/chunks/...` → run `ANALYZE=true` with `@next/bundle-analyzer` (ask before adding) or `npx next build` output "First Load JS" per route. Target < ~130 kB shared.
- Next 15+/16: `next build --debug` and `experimental.optimizePackageImports`.

## LCP
- Use `next/image` for the hero with `priority` (≤ Next 15) or `preload` (Next 16 replaces `priority`) • and correct `sizes` (e.g. `sizes="100vw"` or `"(max-width:768px) 100vw, 50vw"`). Without `sizes` a `fill` image downloads the largest variant.
- Never lazy-load the LCP image; never render the hero only on the client (`useEffect` fetch, `'use client'` + state, `dynamic(..., {ssr:false})`). Move data fetching to a Server Component / `getStaticProps`.
- Background image hero via CSS → convert to `next/image` with `fill` + `object-fit`.
- Fonts: `next/font` (google or local) instead of `<link>` to Google Fonts or CSS `@import` • self-hosts, zero layout shift, `display: 'swap'`. Limit weights/subsets.
- TTFB: prefer static/ISR (`export const revalidate = N`, `generateStaticParams`) over `force-dynamic`; check for `cookies()`/`headers()`/`searchParams` accidentally making a route dynamic; parallelize awaits (`Promise.all`), wrap slow parts in `<Suspense>` to stream.
- `images.unoptimized: true` in next.config, or `output: 'export'` without a loader → images not optimized; fix with a loader/CDN or pre-optimize.

## JS / TBT / INP
- Barrel imports (`import { X } from 'lib'` for icon/UI libs, lodash, date-fns): use direct paths or `experimental.optimizePackageImports: ['lucide-react', ...]`.
- Push `'use client'` down to the smallest leaf; keep pages/layouts Server Components. Don't pass big objects to client components (serialized into HTML).
- Heavy below-the-fold widgets (charts, maps, editors, carousels, modals) → `next/dynamic` (`ssr:false` only if not needed for SEO/LCP).
- Third parties → `next/script` with `strategy="lazyOnload"` (chat, widgets) or `afterInteractive` (analytics); `@next/third-parties` for GTM/GA/YouTube/Maps. Never `beforeInteractive` unless required.
- Legacy JS: remove `core-js`/polyfill imports; `browserslist` modern defaults.
- INP: `startTransition`/`useDeferredValue` for expensive state updates; avoid re-render cascades from context; memoize long lists or virtualize.

## CLS
- `next/image` always gets width/height (or `fill` inside a sized parent).
- `next/font` adjusts fallback metrics automatically.
- Reserve space for banners/cookie bars; skeletons for Suspense fallbacks with the same height.

## Caching / headers
- Vercel handles static assets. Self-hosted: ensure `/_next/static/*` is `immutable` and the HTML is cached at the CDN where possible.

## Verify
`<pm> run build` must pass; compare "First Load JS" per route before/after.
