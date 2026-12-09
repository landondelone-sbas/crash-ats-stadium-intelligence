import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const pkg = path.join(root, 'node_modules', 'cesium');
const engine = path.join(pkg, 'Build', 'Cesium');

await mkdir(dist, {recursive: true});
await mkdir(path.join(dist,'verification'), {recursive:true});
for (const file of ['index.html', 'sofi.html', 'style.css', 'assets', 'src', 'data', 'notices', 'verification/backtest.json']) {
  await cp(path.join(root, file), path.join(dist, file), {recursive: true});
}
for (const file of ['Cesium.js', 'Assets', 'Widgets', 'Workers', 'ThirdParty']) {
  await cp(path.join(engine, file), path.join(dist, 'cesium', file), {recursive: true});
}
for (const file of ['LICENSE.md', 'ThirdParty.json', 'ThirdParty.extra.json']) {
  await cp(path.join(pkg, file), path.join(dist, 'notices', 'cesium-' + file));
}
// Pages caches assets independently. Tie the HTML references to the copied files
// so a fresh page cannot combine new markup with an older stylesheet or entrypoint.
const fingerprint = async file => createHash('sha256').update(await readFile(path.join(dist, file))).digest('hex').slice(0, 12);
let html = await readFile(path.join(dist, 'index.html'), 'utf8');
for (const [file, reference] of [['style.css', 'href'], ['src/app.js', 'src'], ['assets/stadium-intelligence-logo.webp', 'src'], ['assets/stadium-intelligence-favicon.png', 'href'], ['assets/apple-touch-icon.png', 'href']]) {
  const original = `${reference}="./${file}"`;
  if (!html.includes(original)) throw new Error(`Missing ${file} reference in index.html`);
  html = html.replace(original, `${reference}="./${file}?v=${await fingerprint(file)}"`);
}
await writeFile(path.join(dist, 'index.html'), html);
const tourPath = path.join(dist, 'sofi.html');
let tour = await readFile(tourPath, 'utf8');
for (const [file, reference] of [['assets/stadium-intelligence-logo.webp', 'src'], ['assets/stadium-intelligence-favicon.png', 'href'], ['assets/apple-touch-icon.png', 'href']]) {
  const original = `${reference}="./${file}"`;
  if (!tour.includes(original)) throw new Error(`Missing ${file} reference in sofi.html`);
  tour = tour.replace(original, `${reference}="./${file}?v=${await fingerprint(file)}"`);
}
await writeFile(tourPath, tour);
const games = JSON.parse(await readFile(path.join(dist, 'data/games.json')));
console.log('Built dist/index.html with local Cesium 1.138.0 and ' + games.length + ' games.');

