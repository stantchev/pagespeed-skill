#!/usr/bin/env node
// PageSpeed Insights v5 → compact JSON summary for an agent.
// Usage: node psi.mjs <url> [--strategy mobile|desktop|both] [--out file.json] [--raw file.json]
// Key: $GOOGLE_PAGESPEED_API_KEY, else .env next to this skill, else ../speed-fix/.env, else anonymous.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
let url = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!url) { console.error('usage: node psi.mjs <url> [--strategy mobile|desktop|both] [--out f.json] [--raw f.json]'); process.exit(2); }
if (!/^https?:\/\//.test(url)) url = 'https://' + url;
const strategy = opt('strategy', 'mobile');

function key() {
  if (process.env.GOOGLE_PAGESPEED_API_KEY) return process.env.GOOGLE_PAGESPEED_API_KEY;
  for (const f of [join(here, '..', '.env'), join(here, '..', '..', 'speed-fix', '.env')]) {
    if (!existsSync(f)) continue;
    const m = readFileSync(f, 'utf8').match(/^\s*GOOGLE_PAGESPEED_API_KEY\s*=\s*["']?([^"'\s]+)/m);
    if (m) return m[1];
  }
  return null;
}

async function run(strat) {
  const p = new URLSearchParams({ url, strategy: strat });
  for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) p.append('category', c);
  const k = key(); if (k) p.set('key', k);
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' + p, { signal: AbortSignal.timeout(120000) });
      const j = await r.json();
      if (j.error) throw new Error(`${j.error.code} ${j.error.message}`);
      return j;
    } catch (e) { lastErr = e; await new Promise(s => setTimeout(s, 3000 * attempt)); }
  }
  throw lastErr;
}

const ms = v => v == null ? null : Math.round(v);
function field(le, scope) {
  if (!le?.metrics) return null;
  const m = le.metrics, g = n => m[n] ? { p75: m[n].percentile, cat: m[n].category } : undefined;
  return {
    scope: le.origin_fallback ? 'origin(fallback)' : scope, overall: le.overall_category,
    LCP_ms: g('LARGEST_CONTENTFUL_PAINT_MS'), INP_ms: g('INTERACTION_TO_NEXT_PAINT'),
    CLS_x100: g('CUMULATIVE_LAYOUT_SHIFT_SCORE'), FCP_ms: g('FIRST_CONTENTFUL_PAINT_MS'),
    TTFB_ms: g('EXPERIMENTAL_TIME_TO_FIRST_BYTE'),
  };
}
function summarize(j) {
  const lh = j.lighthouseResult, A = lh.audits;
  const num = id => A[id]?.numericValue;
  const perfRefs = lh.categories.performance.auditRefs;
  const failing = Object.values(A)
    .filter(a => a.score !== null && a.score < 0.9 && !['manual','notApplicable','informative'].includes(a.scoreDisplayMode))
    .map(a => {
      const ref = perfRefs.find(r => r.id === a.id);
      const items = (Array.isArray(a.details?.items) ? a.details.items : []).slice(0, 6).map(it => {
        const o = {};
        for (const [k2, v] of Object.entries(it)) {
          if (v == null || typeof v === 'object' && !v.type) continue;
          if (typeof v === 'object') { if (v.type === 'node') o[k2] = (v.selector || '') + ' ' + (v.snippet || '').slice(0, 160); else if (v.url) o[k2] = v.url; else if (v.value) o[k2] = v.value; continue; }
          o[k2] = typeof v === 'number' ? Math.round(v) : String(v).slice(0, 200);
        }
        return o;
      });
      return { id: a.id, title: a.title, score: a.score, display: a.displayValue,
        savings_ms: ms(a.metricSavings ? Math.max(a.metricSavings.LCP || 0, a.metricSavings.FCP || 0, a.metricSavings.TBT || 0) : a.details?.overallSavingsMs),
        savings_kb: a.details?.overallSavingsBytes ? Math.round(a.details.overallSavingsBytes / 1024) : undefined,
        metrics: a.metricSavings ? Object.keys(a.metricSavings).filter(x => a.metricSavings[x] > 0) : ref?.relevantAudits, weight: ref?.weight, items };
    })
    .sort((a, b) => (b.savings_ms || 0) - (a.savings_ms || 0) || (b.savings_kb || 0) - (a.savings_kb || 0));
  const findNode = o => { if (!o || typeof o !== 'object') return null; if (o.type === 'node' && o.selector) return o; for (const v of Object.values(o)) { const f = findNode(v); if (f) return f; } return null; };
  const lcpEl = findNode(A['largest-contentful-paint-element']?.details) || findNode(A['lcp-breakdown-insight']?.details) || findNode(A['lcp-discovery-insight']?.details);
  const lcpPhases = A['lcp-breakdown-insight']?.details?.items?.[0]?.items?.map(i => `${i.subpart}:${ms(i.duration)}`).join(' ');
  const third = (A['third-parties-insight'] || A['third-party-summary'])?.details?.items?.slice(0, 8).map(i => ({ entity: i.entity?.text || i.entity, kb: Math.round((i.transferSize || 0) / 1024), mainThread_ms: ms(i.mainThreadTime) }));
  return {
    strategy: lh.configSettings.formFactor, fetched: lh.fetchTime, finalUrl: lh.finalDisplayedUrl || lh.finalUrl,
    lighthouse: lh.lighthouseVersion,
    scores: Object.fromEntries(Object.entries(lh.categories).map(([k2, c]) => [k2, Math.round(c.score * 100)])),
    lab: { FCP_ms: ms(num('first-contentful-paint')), LCP_ms: ms(num('largest-contentful-paint')), TBT_ms: ms(num('total-blocking-time')), CLS: num('cumulative-layout-shift')?.toFixed(3), SI_ms: ms(num('speed-index')), TTFB_ms: ms(num('server-response-time')) },
    field_page: field(j.loadingExperience, 'page'), field_origin: field(j.originLoadingExperience, 'origin'),
    lcp_phases: lcpPhases,
    lcp_element: lcpEl ? `${lcpEl.selector} ${lcpEl.snippet?.slice(0, 200)}` : null,
    third_parties: third,
    total_kb: A['total-byte-weight'] ? Math.round(num('total-byte-weight') / 1024) : null,
    failing,
  };
}

const strats = strategy === 'both' ? ['mobile', 'desktop'] : [strategy];
const out = { url, keyUsed: !!key(), results: [] };
const raws = [];
const settled = await Promise.allSettled(strats.map(run));
settled.forEach((r, i) => { if (r.status === 'fulfilled') { raws.push(r.value); out.results.push(summarize(r.value)); } else out.results.push({ strategy: strats[i], error: String(r.reason?.message || r.reason) }); });
if (!raws.length) { console.error(JSON.stringify(out)); process.exit(1); }
const txt = JSON.stringify(out, null, args.includes('--pretty') ? 1 : 0);
if (opt('out')) writeFileSync(opt('out'), txt);
if (opt('raw')) writeFileSync(opt('raw'), JSON.stringify(raws));
console.log(txt);
