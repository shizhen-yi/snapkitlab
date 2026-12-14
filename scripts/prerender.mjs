import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SSR_DIR = path.join(ROOT_DIR, '.ssr-temp');

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function replaceMetaByName(html, name, content) {
  const regex = new RegExp(
    `(<meta\\s+[^>]*name="${name}"[^>]*content=")[^"]*("[^>]*>)`,
    'i'
  );
  if (regex.test(html)) {
    return html.replace(regex, `$1${escapeHtml(content)}$2`);
  }
  const reverseRegex = new RegExp(
    `(<meta\\s+[^>]*content=")[^"]*("[^>]*name="${name}"[^>]*>)`,
    'i'
  );
  return html.replace(reverseRegex, `$1${escapeHtml(content)}$2`);
}

function replaceMetaByProperty(html, property, content) {
  const regex = new RegExp(
    `(<meta\\s+[^>]*property="${property}"[^>]*content=")[^"]*("[^>]*>)`,
    'i'
  );
  if (regex.test(html)) {
    return html.replace(regex, `$1${escapeHtml(content)}$2`);
  }
  const reverseRegex = new RegExp(
    `(<meta\\s+[^>]*content=")[^"]*("[^>]*property="${property}"[^>]*>)`,
    'i'
  );
  return html.replace(reverseRegex, `$1${escapeHtml(content)}$2`);
}

function injectPageHtml(template, options) {
  let html = template;
  const htmlLang = options.language === 'zh' ? 'zh-CN' : 'en';
  html = html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${htmlLang}"`);
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(options.title)}</title>`
  );

  html = replaceMetaByName(html, 'description', options.description);
  html = replaceMetaByName(html, 'keywords', options.keywords);
  html = replaceMetaByName(html, 'robots', options.robots ?? 'index, follow');

  html = replaceMetaByProperty(html, 'og:url', options.canonicalUrl);
  html = replaceMetaByProperty(html, 'og:title', options.title);
  html = replaceMetaByProperty(html, 'og:description', options.description);
  html = replaceMetaByProperty(
    html,
    'og:locale',
    options.language === 'zh' ? 'zh_CN' : 'en_US'
  );
  html = replaceMetaByProperty(
    html,
    'og:locale:alternate',
    options.language === 'zh' ? 'en_US' : 'zh_CN'
  );

  html = replaceMetaByName(html, 'twitter:title', options.title);
  html = replaceMetaByName(html, 'twitter:description', options.description);

  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(options.canonicalUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="en"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(options.enUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="zh-Hans"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="zh-Hans" href="${escapeHtml(options.zhUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(options.enUrl)}" />`
  );

  html = html.replace(
    /<script id="snapkitlab-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="snapkitlab-jsonld" type="application/ld+json">${escapeJsonLd(options.structuredData)}</script>`
  );

  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${options.appHtml}</div>`
  );

  return html;
}

function buildSitemapXml(routes, buildCanonicalUrl) {
  const today = new Date().toISOString().slice(0, 10);
  const urlNodes = routes
    .map((route) => {
      const enUrl = buildCanonicalUrl(route.pageId, 'en');
      const zhUrl = buildCanonicalUrl(route.pageId, 'zh');
      return [
        '  <url>',
        `    <loc>${escapeHtml(route.canonicalUrl)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${route.priority}</priority>`,
        `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
        `    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeHtml(zhUrl)}" />`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}

async function main() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  const template = await fs.readFile(templatePath, 'utf8');

  const ssrEntryUrl = pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href;
  const serverModule = await import(ssrEntryUrl);
  const { renderPage, PAGE_MAP, buildCanonicalUrl, buildStructuredData, getAllStaticRoutes } =
    serverModule;

  const routes = getAllStaticRoutes();

  for (const route of routes) {
    const pageDef = PAGE_MAP[route.pageId];
    const copy = pageDef.copy[route.language];
    const appHtml = renderPage(route.path);
    const enUrl = buildCanonicalUrl(route.pageId, 'en');
    const zhUrl = buildCanonicalUrl(route.pageId, 'zh');
    const structuredData = buildStructuredData(route.pageId, route.language);

    const fullHtml = injectPageHtml(template, {
      language: route.language,
      title: copy.title,
      description: copy.description,
      keywords: copy.keywords,
      canonicalUrl: route.canonicalUrl,
      enUrl,
      zhUrl,
      structuredData,
      appHtml,
    });

    const outPath =
      route.path === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, route.path.replace(/^\/+/, ''), 'index.html');

    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, fullHtml, 'utf8');
  }

  // Generate clean 404.html for Cloudflare Pages (avoids soft-404s)
  const homeCopy = PAGE_MAP.home.copy.en;
  const notFoundHtml = injectPageHtml(template, {
    language: 'en',
    title: 'Page Not Found | SnapKitLab',
    description: homeCopy.description,
    keywords: homeCopy.keywords,
    robots: 'noindex, follow',
    canonicalUrl: buildCanonicalUrl('home', 'en'),
    enUrl: buildCanonicalUrl('home', 'en'),
    zhUrl: buildCanonicalUrl('home', 'zh'),
    structuredData: [],
    appHtml: renderPage('/'),
  });
  await fs.writeFile(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Generate complete sitemap.xml into both dist/ and public/
  const sitemapXml = buildSitemapXml(routes, buildCanonicalUrl);
  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // Remove temporary SSR bundle directory
  await fs.rm(SSR_DIR, { recursive: true, force: true });

  console.log(
    `[prerender] Generated ${routes.length} static HTML pages + 404.html + sitemap.xml`
  );
}

main().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
