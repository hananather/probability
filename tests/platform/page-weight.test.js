import { gzipSync } from 'node:zlib';
import { afterEach, expect, it, vi } from 'vitest';
import { initialScripts, reportPageWeights, sizeWarnings } from '../../scripts/page-weight.mjs';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('counts each initial modern script once and ignores preloads, examples and remote sources', () => {
  const scripts = initialScripts(`
    <link rel="preload" as="script" href="/_next/static/chunks/later.js">
    <script src="/_next/static/chunks/base.js?build=123" async></script>
    <script src="/_next/static/chunks/base.js"></script>
    <script src="/_next/static/chunks/polyfills-f0.js"></script>
    <script nomodule src="/_next/static/chunks/legacy.js"></script>
    <script src="https://example.org/third-party.js"></script>
    <script src="/_next/static/../../api/auth/session"></script>
    <script>let example = '<script src="/_next/static/inline.js">';</script>
    <script defer src="/_next/static/chunks/lesson.js"></script>
  `);
  expect([...scripts]).toEqual(['/_next/static/chunks/base.js', '/_next/static/chunks/lesson.js']);
});

it('charges the shared chunk to each page but only fetches it once', async () => {
  const read = vi.fn(async url => new Response(url.pathname.endsWith('.js')
    ? 'shared' : '<html><body><script src="/_next/static/shared.js"></script></body></html>'));
  vi.stubGlobal('fetch', read);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const table = vi.spyOn(console, 'table').mockImplementation(() => {});
  await reportPageWeights('http://127.0.0.1:3100');
  const [rows] = table.mock.calls[0];
  expect(rows.length).toBeGreaterThan(1);
  expect(read.mock.calls.filter(([url]) => url.pathname.endsWith('shared.js'))).toHaveLength(1);
  expect(rows.every(row => row.js === gzipSync('shared', { level: 6 }).length)).toBe(true);
});

it('flags the earlier eager loads while allowing small changes in the build', () => {
  const reference = ['/chapter4/central-limit-theorem', 200132, 6857];
  const row = { route: reference[0], js: 200360, html: 6851 };
  expect(sizeWarnings(row, reference)).toEqual([]);
  expect(sizeWarnings({ ...row, js: 267760 }, reference)).toEqual([expect.stringContaining('JavaScript')]);
  const sampling = ['/chapter4/sampling-distributions', 201861, 6500];
  expect(sizeWarnings({ route: sampling[0], js: 276525, html: 6500 }, sampling))
    .toEqual([expect.stringContaining('JavaScript')]);
  const sampleSize = ['/chapter5/sample-size', 315139, 7905];
  expect(sizeWarnings({ route: sampleSize[0], js: 318996, html: 12279 }, sampleSize))
    .toEqual([expect.stringContaining('HTML')]);
});
