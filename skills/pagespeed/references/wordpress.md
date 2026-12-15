# WordPress playbook

Sources: WordPress/agent-skills `wp-performance` (official), WP core performance team (Performance Lab), web.dev. Two layers — always check which one is failing via `lcp_phases` / `TTFB_ms`:
- **Backend** (TTFB > 0.8s): caching, PHP, DB, plugins.
- **Frontend** (render delay, JS, images): theme + plugin assets.

## What we can touch
`detect.mjs` → `wp_theme`, `wp_plugins` from live HTML; locally `wordpress-root` / theme / plugin. Edit only the theme (prefer a **child theme** if it's a third-party theme — updates overwrite edits) or a small site-specific plugin / `mu-plugins`. Never edit third-party plugin files. WP-CLI on staging if available.

## Backend / TTFB
1. **Page cache** missing (no `x-cache`/`cf-cache-status: HIT`/`x-litespeed-cache` headers on repeat request, `curl -sI` twice) → biggest win. Owner action: host cache, LiteSpeed Cache, WP Rocket, W3TC, or Cloudflare APO. Logged-out pages must be HIT.
2. With WP-CLI: `wp doctor check autoload-options-size constant-savequeries-falsy constant-wp-debug-falsy`, `wp profile stage --url=<url>` (packages `wp-cli/doctor-command`, `wp-cli/profile-command`). Autoload > ~800 KB → find big options: `wp option list --autoload=on --fields=option_name,size_bytes --orderby=size_bytes --order=desc | head`.
3. Persistent object cache (Redis/Memcached) for WooCommerce/membership sites; PHP 8.2+; WP-Cron → real cron on busy sites.
4. Slow queries in theme: `WP_Query` with `posts_per_page => -1`, `meta_query` on unindexed meta, `orderby => rand` → limit, cache with transients, `no_found_rows => true` when no pagination, `update_post_meta_cache => false` when unused.

## Frontend
1. **Plugin assets everywhere** (contact form, sliders, page builders load CSS/JS on every page): in theme `functions.php` dequeue per page:
   ```php
   add_action('wp_enqueue_scripts', function () {
     if (!is_page('contact')) { wp_dequeue_script('contact-form-7'); wp_dequeue_style('contact-form-7'); }
   }, 100);
   ```
   Find handles via `wp_scripts()->queue` or in HTML `id="<handle>-js"`.
2. **Defer scripts** (WP 6.3+ API):
   ```php
   wp_enqueue_script('theme-main', get_theme_file_uri('js/main.js'), [], $ver, ['strategy' => 'defer', 'in_footer' => true]);
   ```
   For third-party handles: `wp_script_add_data($handle, 'strategy', 'defer')`. jQuery-dependent inline scripts break if jQuery is deferred — test.
3. **LCP image:** WP core (6.3+) auto-adds `fetchpriority="high"` to the first content image and skips lazy loading — but page builders, sliders and CSS background heroes bypass this. Fix in template: `wp_get_attachment_image($id, 'full', false, ['fetchpriority' => 'high', 'loading' => 'eager', 'sizes' => '100vw'])`. Remove `loading="lazy"` from the hero. Replace hero sliders (Revolution Slider etc.) with a static first image when possible (owner OK).
4. **Images:** WebP/AVIF via core (Performance Lab "Modern Image Formats") or an image plugin/CDN; ensure `srcset`/`sizes` (use `wp_get_attachment_image`, not hardcoded `<img src>`); regenerate thumbnails after adding sizes.
5. **Fonts:** self-host (`theme.json` `fontFace` for block themes, or local woff2 + `font-display: swap`); remove duplicate Google Fonts loaded by theme + builder + plugins.
6. **Block themes:** core loads block CSS on demand — keep `should_load_separate_core_block_assets` true; remove unused `wp-block-library` styles only if no blocks used on frontend; disable emoji script (`remove_action('wp_head','print_emoji_detection_script',7)`), oEmbed if unused.
7. **Page builders (Elementor/Divi/WPBakery):** enable their built-in "improved asset loading / optimized DOM / CSS print method external" experiments; these settings are owner actions in wp-admin.
8. **Optimization plugin present** (WP Rocket, LiteSpeed, Autoptimize, Perfmatters, FlyingPress): tune its settings rather than duplicating in code — delay JS execution for third parties, remove unused CSS, lazy-load iframes. List concrete settings for the owner.
9. **WooCommerce:** cart fragments AJAX (`wc-cart-fragments`) on non-shop pages → dequeue outside shop/cart if mini-cart not used in header.

## Verify
`php -l` on changed files; load the page logged-out; check no JS console errors (deferred jQuery is the classic breakage).
