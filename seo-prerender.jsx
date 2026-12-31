import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFile, writeFile, copyFile, readdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import App from './App.jsx';

// Build the actual React content into the initial HTML for users and crawlers.
// The browser mounts the interactive application as before, including its intro.
const dist = resolve('dist');
const markup = renderToStaticMarkup(<App prerender />);
const htmlPath = resolve(dist, 'index.html');
let html = await readFile(htmlPath, 'utf8');
if (!html.includes('<div id="root"></div>')) {
  throw new Error('Cannot locate the Vite HTML root for prerendering.');
}

// Vite's SSR and client builds may use different base paths. Map image names
// to the real hashed client assets; this also validates every referenced file.
const assets = (await readdir(resolve(dist, 'assets'))).filter(name => name.endsWith('.webp'));
let valid = 0;
const safeMarkup = markup.replace(/(?:\.\/|\/)?assets\/([a-z]+)-[^"\s]+\.webp/g, (match, name) => {
  const asset = assets.find(file => file.startsWith(name + '-'));
  if (!asset) throw new Error('Missing prerendered asset: ' + match);
  valid++;
  return './assets/' + asset;
});
if (valid < 7) throw new Error('Expected portrait and project images in rendered HTML.');
html = html.replace('<div id="root"></div>', '<div id="root">' + safeMarkup + '</div>');
await writeFile(htmlPath, html);
await Promise.all([
  copyFile('robots.txt', resolve(dist, 'robots.txt')),
  copyFile('sitemap.xml', resolve(dist, 'sitemap.xml')),
  copyFile('portrait.webp', resolve(dist, 'og-image.webp')),
]);
await rm(resolve('.seo-build'), {recursive: true, force: true});
console.log('Prerendered React portfolio; sitemap, robots.txt and social image ready.');
