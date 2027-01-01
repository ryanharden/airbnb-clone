// Fails the build when the link-preview image URL isn't absolute, e.g. if Vercel's
// VERCEL_PROJECT_PRODUCTION_URL was missing at build time. Usage: node check-preview-tags.js build/index.html
const fs = require('fs');

const file = process.argv[2];
const html = fs.readFileSync(file, 'utf8');
const match = html.match(/<meta property="og:image" content="([^"]*)"/);
const url = match ? match[1] : '(missing)';

if (!/^https:\/\/[^/%\s]+\/og-image\.jpg$/.test(url)) {
  console.error(`check-preview-tags: og:image is "${url}" in ${file}. ` +
    'Set REACT_APP_SITE_URL (on Vercel it comes from VERCEL_PROJECT_PRODUCTION_URL; enable system environment variables).');
  process.exit(1);
}
console.log(`check-preview-tags: og:image ${url}`);
