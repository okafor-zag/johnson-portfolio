// Writes public/sitemap.xml before each build, from the same address as .env,
// so Google gets a list of every page and the date it last changed.
const fs = require('fs');
const path = require('path');

const env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const fromFile = (env.match(/^REACT_APP_SITE_URL=(.+)$/m) || [])[1];
const SITE = (process.env.REACT_APP_SITE_URL || fromFile || 'https://johnson-portfolio-olive.vercel.app').trim().replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
const pages = [['/', '1.0'], ['/work', '0.9'], ['/writing', '0.8'], ['/designs', '0.8'], ['/sites', '0.7'], ['/about', '0.7'], ['/contact', '0.6']];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([p, pr]) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join('public', 'sitemap.xml'), xml);
fs.writeFileSync(path.join('public', 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`sitemap.xml: ${pages.length} pages at ${SITE}`);
