import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PAGES,
  buildCanonicalUrl,
  buildPath,
  buildStructuredData,
  getAllStaticRoutes,
  parseRoute,
} from '../src/config/routes.ts';
import { filterPreviewColumns } from '../src/utils/workerClient.ts';

test('1. Route parser resolves English, Chinese, and trailing-slash URLs accurately', () => {
  assert.deepEqual(parseRoute('/'), {
    pageId: 'home',
    language: 'en',
    pathname: '/',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/zh/'), {
    pageId: 'home',
    language: 'zh',
    pathname: '/zh',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/jsonl-to-excel/'), {
    pageId: 'jsonl-to-excel',
    language: 'en',
    pathname: '/jsonl-to-excel',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/zh/jsonl-to-csv'), {
    pageId: 'jsonl-to-csv',
    language: 'zh',
    pathname: '/zh/jsonl-to-csv',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/privacy'), {
    pageId: 'privacy',
    language: 'en',
    pathname: '/privacy',
    isNotFound: false,
  });

  const unknown = parseRoute('/non-existent-route');
  assert.equal(unknown.isNotFound, true);
  assert.equal(unknown.pageId, 'home');
});

test('2. Static routes list covers all pages in EN and ZH with valid canonicals and JSON-LD', () => {
  const routes = getAllStaticRoutes();
  assert.equal(routes.length, PAGES.length * 2);

  const uniquePaths = new Set(routes.map((r) => r.path));
  assert.equal(uniquePaths.size, routes.length);

  assert.equal(buildPath('about', 'en'), '/about');
  assert.equal(buildPath('about', 'zh'), '/zh/about');
  assert.equal(
    buildCanonicalUrl('jsonl-to-excel', 'en'),
    'https://snapkitlab.com/jsonl-to-excel'
  );

  const jsonlLd = buildStructuredData('jsonl-to-excel', 'en');
  assert.ok(jsonlLd.some((item) => item['@type'] === 'SoftwareApplication'));
  assert.ok(jsonlLd.some((item) => item['@type'] === 'FAQPage'));
  assert.ok(jsonlLd.some((item) => item['@type'] === 'BreadcrumbList'));

  // Guides & nested paths + TechArticle JSON-LD
  assert.equal(parseRoute('/guides/openai-batch-jsonl-to-excel').pageId, 'guide-openai-batch-jsonl');
  assert.equal(parseRoute('/zh/guides/fix-excel-csv-utf8-bom-encoding').language, 'zh');
  assert.equal(parseRoute('/openai-batch-jsonl-to-excel').pageId, 'openai-batch-jsonl-to-excel');
  const guideLd = buildStructuredData('guide-openai-batch-jsonl', 'en');
  assert.ok(guideLd.some((item) => item['@type'] === 'TechArticle'));

  // Column selector filtering preserves selected column order and row values
  const filtered = filterPreviewColumns(
    {
      columns: ['a', 'b', 'c'],
      rows: [
        { a: 1, b: 2, c: 3 },
        { a: 4, b: 5, c: 6 },
      ],
      rawRowCount: 2,
    },
    ['a', 'c']
  );
  assert.deepEqual(filtered.columns, ['a', 'c']);
  assert.deepEqual(filtered.rows, [
    { a: 1, c: 3 },
    { a: 4, c: 6 },
  ]);
});

test('3. AI-hallucinated and shorthand route aliases resolve to exact canonical pages', () => {
  assert.deepEqual(parseRoute('/zh/openai-batch-jsonl-excel'), {
    pageId: 'openai-batch-jsonl-to-excel',
    language: 'zh',
    pathname: '/zh/openai-batch-jsonl-to-excel',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/openai-batch-jsonl-excel/'), {
    pageId: 'openai-batch-jsonl-to-excel',
    language: 'en',
    pathname: '/openai-batch-jsonl-to-excel',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/anthropic-batch-jsonl-to-excel'), {
    pageId: 'openai-batch-jsonl-to-excel',
    language: 'en',
    pathname: '/openai-batch-jsonl-to-excel',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/excel-diff'), {
    pageId: 'excel-csv-diff',
    language: 'en',
    pathname: '/excel-csv-diff',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/zh-CN/excel-diff'), {
    pageId: 'excel-csv-diff',
    language: 'zh',
    pathname: '/zh/excel-csv-diff',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/xls-to-json'), {
    pageId: 'excel-to-json',
    language: 'en',
    pathname: '/excel-to-json',
    isNotFound: false,
  });
  assert.deepEqual(parseRoute('/en/guides/openai-batch-jsonl-excel'), {
    pageId: 'guide-openai-batch-jsonl',
    language: 'en',
    pathname: '/guides/openai-batch-jsonl-to-excel',
    isNotFound: false,
  });
});
