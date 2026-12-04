import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const pkg = path.join(root, 'node_modules', 'cesium');
const engine = path.join(pkg, 'Build', 'Cesium');

await mkdir(dist, {recursive: true});
await mkdir(path.join(dist,'verification'), {recursive:true});
for (const file of ['index.html', 'sofi.html', 'style.css', 'src', 'data', 'notices', 'verification/backtest.json']) {
  await cp(path.join(root, file), path.join(dist, file), {recursive: true});
}
for (const file of ['Cesium.js', 'Assets', 'Widgets', 'Workers', 'ThirdParty']) {
  await cp(path.join(engine, file), path.join(dist, 'cesium', file), {recursive: true});
}
for (const file of ['LICENSE.md', 'ThirdParty.json', 'ThirdParty.extra.json']) {
  await cp(path.join(pkg, file), path.join(dist, 'notices', 'cesium-' + file));
}
const games = JSON.parse(await readFile(path.join(dist, 'data/games.json')));
console.log('Built dist/index.html with local Cesium 1.138.0 and ' + games.length + ' games.');

