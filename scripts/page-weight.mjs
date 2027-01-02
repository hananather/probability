import { gzipSync } from 'node:zlib';
import { JSDOM } from 'jsdom';

// Gzip bytes from the local production build at 0d36d3f. Keep a fixed comparison
// across releases so a series of small additions is visible in the same report.
const baseline = [
  // Route, initial Next.js scripts, initial HTML
  ['/', 193858, 8101],
  ['/progress', 197409, 4823],
  ['/overview', 299719, 14248],
  ['/chapter1/11-monty-hall-masterclass', 303711, 4600],
  ['/chapter4/central-limit-theorem', 200132, 6857],
  ['/chapter4/sampling-distributions', 201861, 6500],
  ['/chapter5/sample-size', 315139, 7905],
  // First measurements of these additional lessons at f3e928a.
  ['/chapter2/binomial-distribution', 202645, 4498],
  ['/chapter3/introduction', 203026, 4491],
  ['/chapter4', 253378, 11050],
  ['/chapter6/test-mean-known-variance', 204103, 5297],
  ['/chapter7/simple-linear-regression', 283302, 6630],
];

const gzipBytes = body => gzipSync(body, { level: 6 }).length;

export function initialScripts(html) {
  const document = JSDOM.fragment(html);
  const paths = new Set();
  for (const tag of document.querySelectorAll('script[src]:not([nomodule])')) {
    const src = tag.getAttribute('src');
    if (!src.startsWith('/_next/static/')) continue;
    const { pathname } = new URL(src, 'http://localhost');
    if (pathname.startsWith('/_next/static/') && pathname.endsWith('.js') && !pathname.includes('/polyfills-')) {
      paths.add(pathname);
    }
  }
  return paths;
}

export function sizeWarnings({ route, js, html }, reference) {
  const [, previousJS, previousHTML] = reference;
  const warnings = [];
  if (js > previousJS * 1.1) warnings.push(`${route} initial JavaScript grew from ${previousJS} to ${js} gzip bytes.`);
  if (html > previousHTML * 1.25) warnings.push(`${route} HTML grew from ${previousHTML} to ${html} gzip bytes.`);
  return warnings;
}

export async function reportPageWeights(origin) {
  const cache = new Map();
  const rows = [];
  const warnings = [];
  async function load(path) {
    const response = await fetch(new URL(path, origin), { redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status} while measuring ${path}`);
    return Buffer.from(await response.arrayBuffer());
  }

  for (const reference of baseline) {
    const [route] = reference;
    const page = await load(route);
    const paths = initialScripts(page.toString('utf8'));
    if (!paths.size) {
      warnings.push(`${route} has no initial Next.js scripts. Check the asset format before comparing sizes.`);
      continue;
    }
    let js = 0;
    for (const path of paths) {
      if (!cache.has(path)) cache.set(path, gzipBytes(await load(path)));
      js += cache.get(path);
    }
    const row = { route, js, html: gzipBytes(page), scripts: paths.size };
    rows.push(row);
    warnings.push(...sizeWarnings(row, reference));
  }
  console.log('Initial Next.js scripts and HTML in gzip bytes per page');
  console.table(rows);
  for (const warning of warnings) {
    console.warn(process.env.GITHUB_ACTIONS ? `::warning title=Page size review::${warning}` : warning);
  }
}
