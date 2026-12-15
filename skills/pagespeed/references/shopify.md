# Shopify playbook (Online Store 2.0 themes; Hydrogen at the end)

Sources: Shopify theme performance docs, Theme Check rules, Dawn reference theme. Shopify controls the server, CDN, HTTP caching and compression — don't spend time on TTFB/caching audits; they're not fixable in the theme (except heavy Liquid loops).

## Get the code
Local theme folder (`layout/theme.liquid`, `sections/`, `snippets/`, `assets/`). If missing: `shopify theme pull --store <store>` (user must be logged in). Work on an **unpublished** copy: `shopify theme push --unpublished` / `shopify theme dev` — never `push` to live without approval.
Run `shopify theme check` — its performance checks map directly: `ParserBlockingScript`, `ImgWidthAndHeight`, `ImgLazyLoading`, `AssetSizeJavaScript`, `AssetSizeCSS`, `RemoteAsset`, `AssetPreload`.

## Biggest wins, in order
1. **Apps (usually #1 cause).** In `third_parties` and `<script>` tags: app embeds (reviews, chat, upsell, wishlists, popups, pixels). Uninstalled apps often leave snippets in `theme.liquid` / `snippets/` — find & remove leftovers (with owner OK). Live apps: disable app embeds not used on a template (Theme editor → App embeds), or ask the vendor for a deferred mode. Chat widgets → load on interaction.
2. **LCP image** (hero/slideshow/main product image):
   ```liquid
   {{ section.settings.image | image_url: width: 1500 | image_tag:
      loading: 'eager', fetchpriority: 'high',
      widths: '375, 550, 750, 1100, 1500', sizes: '100vw' }}
   ```
   First section image: eager + `fetchpriority: 'high'`; others `loading: 'lazy'` (use `section.index > 1` or `forloop.first`). Never `img_url` (deprecated) or full-size `image_url` without width. Avoid autoplay slideshows as hero — show the first slide statically.
3. **Render-blocking:** every `<script src>` gets `defer`; use `{{ 'x.js' | asset_url | script_tag }}` → replace with `<script src="{{ 'x.js' | asset_url }}" defer></script>`. Load section CSS only in that section (`{{ 'section-x.css' | asset_url | stylesheet_tag }}` inside the section) instead of one global bundle. Remove jQuery if only used for trivial things (ask).
4. **Fonts:** use `font_face` + `font_url` with `font_display: 'swap'`, `preload_tag` for the heading/body font only; avoid Google Fonts `<link>` (extra origin).
5. **CLS:** `image_tag` adds width/height automatically; manual `<img>` needs them. Reserve height for announcement bars, app blocks (reviews stars), and sticky headers.
6. **Liquid render time** (high TTFB only on some templates): nested `for` loops over `collections`/`all_products`, huge `limit`, many `{% render %}` in loops → reduce and paginate. Shopify's Theme Inspector for Chrome shows Liquid profile.
7. **DOM size:** mega-menus with every collection, product grids of 50+ items → paginate (`paginate by: 24`), lazy-render menus.
8. **Video:** YouTube/Vimeo embeds → facade (poster image + load iframe on click); `video_tag` with `preload: 'none'`, poster.

## Owner actions (not in code)
- Remove unused apps; review GTM / Customer Events pixels; compress uploaded images; Shopify Markets redirects.

## Hydrogen (React/Remix storefront)
Treat like a React SSR app: apply the Next.js playbook ideas (streaming with `defer`/Suspense, `<Image>` from `@shopify/hydrogen` with `sizes`, lazy third parties, cache strategies `CacheLong()`/`CacheShort()` on Storefront API queries).
