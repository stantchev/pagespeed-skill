#!/usr/bin/env node
// Detect platform from a live URL and/or a local project dir.
// Usage: node detect.mjs [url] [--dir path]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const di = args.indexOf('--dir');
const dir = di >= 0 ? args[di + 1] : null;
let url = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--dir');
const out = { remote: null, local: null };

if (url) {
  if (!/^https?:\/\//.test(url)) url = 'https://' + url;
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (pagespeed-skill)' }, signal: AbortSignal.timeout(20000) });
    const h = await r.text(), H = Object.fromEntries(r.headers);
    const sig = [];
    if (/cdn\.shopify\.com|Shopify\.theme|shopify-section/.test(h) || H['x-shopid'] || H['x-shopify-stage']) sig.push('shopify');
    if (/\/wp-content\/|\/wp-includes\/|wp-json/.test(h) || /wordpress/i.test(H['x-powered-by'] || '') || H['link']?.includes('wp-json')) sig.push('wordpress');
    if (/\/_next\/static|__NEXT_DATA__|self\.__next_f/.test(h) || /next\.js/i.test(H['x-powered-by'] || '')) sig.push('nextjs');
    const theme = h.match(/Shopify\.theme\s*=\s*(\{[^;]+\})/)?.[1];
    const wpGen = h.match(/<meta name="generator" content="(WordPress[^"]*)"/)?.[1];
    const plugins = [...new Set([...h.matchAll(/wp-content\/plugins\/([\w-]+)/g)].map(m => m[1]))];
    const wpTheme = h.match(/wp-content\/themes\/([\w-]+)/)?.[1];
    out.remote = {
      status: r.status, platform: sig, server: H['server'], cache: H['cf-cache-status'] || H['x-cache'] || H['x-vercel-cache'] || H['x-litespeed-cache'] || null,
      shopify_theme: theme ? theme.slice(0, 200) : undefined, wp: wpGen, wp_theme: wpTheme, wp_plugins: plugins.length ? plugins : undefined,
      next_router: /self\.__next_f/.test(h) ? 'app' : /__NEXT_DATA__/.test(h) ? 'pages' : undefined,
      html_kb: Math.round(h.length / 1024), scripts: (h.match(/<script\b/g) || []).length,
      third_party_hosts: [...new Set([...h.matchAll(/<script[^>]+src="(?:https?:)?\/\/([^/"]+)/g)].map(m => m[1]))].slice(0, 25),
    };
  } catch (e) { out.remote = { error: String(e.message || e) }; }
}

if (dir) {
  const f = p => existsSync(join(dir, p));
  const loc = { dir, platform: [] };
  let pkg = null;
  try { pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')); } catch {}
  const deps = pkg ? { ...pkg.dependencies, ...pkg.devDependencies } : {};
  if (deps.next) { loc.platform.push('nextjs'); loc.next = deps.next; loc.router = f('app') || f('src/app') ? 'app' : f('pages') || f('src/pages') ? 'pages' : '?'; loc.next_config = readdirSync(dir).find(x => /^next\.config\./.test(x)); }
  if (f('config/settings_schema.json') && f('layout/theme.liquid')) { loc.platform.push('shopify-theme'); }
  if (f('shopify.app.toml') || deps['@shopify/hydrogen']) loc.platform.push(deps['@shopify/hydrogen'] ? 'shopify-hydrogen' : 'shopify-app');
  if (f('wp-config.php') || f('wp-content')) loc.platform.push('wordpress-root');
  if (f('style.css') && /Theme Name:/i.test(readFileSync(join(dir, 'style.css'), 'utf8').slice(0, 2000))) loc.platform.push(f('theme.json') ? 'wordpress-block-theme' : 'wordpress-classic-theme');
  try { if (readdirSync(dir).some(x => x.endsWith('.php') && /Plugin Name:/i.test(readFileSync(join(dir, x), 'utf8').slice(0, 2000)))) loc.platform.push('wordpress-plugin'); } catch {}
  if (!loc.platform.length) { for (const [d, n] of [['vite','vite'],['astro','astro'],['nuxt','nuxt'],['@sveltejs/kit','sveltekit'],['gatsby','gatsby']]) if (deps[d]) loc.platform.push(n); if (!loc.platform.length && f('index.html')) loc.platform.push('static-html'); }
  loc.pm = f('pnpm-lock.yaml') ? 'pnpm' : f('yarn.lock') ? 'yarn' : f('bun.lockb') || f('bun.lock') ? 'bun' : pkg ? 'npm' : null;
  loc.scripts = pkg?.scripts ? Object.keys(pkg.scripts) : undefined;
  out.local = loc;
}
console.log(JSON.stringify(out, null, 1));
