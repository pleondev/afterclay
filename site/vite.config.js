import { defineConfig } from 'vite'; import { fileURLToPath } from 'node:url'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path';
import { TABLE, polish } from './src/lang.js';
const at = (f) => fileURLToPath(new URL(f, import.meta.url)), HOME = 'https://pleondev.github.io/afterclay/';
/** Structured data: what this is, in the words of schema.org. The questions are read from the page itself, so they never drift apart. */
function facts(html, fr) {
  const url = HOME + (fr ? 'fr/' : ''), text = (s) => s.replace(/<[^>]+>/g, '').trim(), pick = (r) => text(r.exec(html)[1]), about = /name="description" content="([^"]+)"/.exec(html)[1], who = { '@type': 'Organization', name: 'pleondev', url: 'https://github.com/pleondev' };
  const qa = [...html.matchAll(/<summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p>/g)].map(([, q, a]) => ({ '@type': 'Question', name: text(q), acceptedAnswer: { '@type': 'Answer', text: text(a) } }));
  const graph = [{ '@type': 'WebSite', '@id': HOME + '#site', name: 'Afterclay', url: HOME, inLanguage: ['en', 'fr'], publisher: who }, { '@type': 'WebPage', '@id': url, url, name: pick(/<title>([\s\S]*?)<\/title>/), description: about, inLanguage: fr ? 'fr' : 'en', isPartOf: { '@id': HOME + '#site' }, primaryImageOfPage: HOME + 'og.jpg' },
    { '@type': 'SoftwareSourceCode', '@id': HOME + '#code', name: 'Afterclay', description: about, url: HOME, codeRepository: 'https://github.com/pleondev/afterclay', license: 'https://www.apache.org/licenses/LICENSE-2.0', programmingLanguage: ['JavaScript', 'GLSL', 'Python'], runtimePlatform: ['three.js', 'Blender'], image: HOME + 'og.jpg', isAccessibleForFree: true, author: who }, { '@type': 'FAQPage', '@id': url + '#faq', inLanguage: fr ? 'fr' : 'en', mainEntity: qa }];
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}
/** The French page: same file, already translated, at its own address. Search engines and readers without scripts get real French. */
function french(html) {
  const T = (s) => { const t = s.trim(), f = TABLE[t]; return f ? s.replace(t, () => polish(f).replace(/&/g, '&amp;').replace(/"/g, '&quot;')) : s; };
  return html.replace(/<html lang="en">/, '<html lang="fr">').replace(/>([^<>]+)</g, (_, s) => '>' + T(s) + '<').replace(/ (content|aria-label|alt)="([^"]+)"/g, (_, k, s) => ` ${k}="${T(s)}"`).replace(`rel="canonical" href="${HOME}"`, `rel="canonical" href="${HOME}fr/"`).replace(`og:url" content="${HOME}"`, `og:url" content="${HOME}fr/"`).replace('content="en_US"', 'content="fr_FR"');
}
const pages = { name: 'pages', apply: 'build', writeBundle(o) {
  const f = join(o.dir, 'index.html'), en = readFileSync(f, 'utf8'), fr = french(en), put = (h, l) => h.replace('</head>', facts(h, l) + '</head>'); writeFileSync(f, put(en, false)); mkdirSync(join(o.dir, 'fr'), { recursive: true }); writeFileSync(join(o.dir, 'fr/index.html'), put(fr, true));
  const day = new Date().toISOString().slice(0, 10), alt = [['en', ''], ['fr', 'fr/'], ['x-default', '']].map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${HOME}${p}"/>`).join(''); writeFileSync(join(o.dir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${['', 'fr/'].map((p) => `<url><loc>${HOME}${p}</loc><lastmod>${day}</lastmod>${alt}</url>`).join('\n')}\n</urlset>\n`);
} };
export default defineConfig({ plugins: [pages], worker: { format: 'es' }, base: process.env.BASE || '/', build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: { index: at('index.html'), demo: at('demo.html') } } } });
