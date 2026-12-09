import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('both public pages use the supplied logo and favicon assets', async () => {
  const base = new URL('../', import.meta.url);
  for (const path of ['index.html', 'sofi.html']) {
    const html = await readFile(new URL(path, base), 'utf8');
    assert.match(html, /<link rel="icon" type="image\/png" sizes="64x64" href="\.\/assets\/stadium-intelligence-favicon\.png">/);
    assert.match(html, /<img class="brand-logo" src="\.\/assets\/stadium-intelligence-logo\.webp"/);
  }
  const favicon = await readFile(new URL('assets/stadium-intelligence-favicon.png', base));
  assert.equal(favicon.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(favicon.readUInt32BE(16), 64);
  assert.equal(favicon.readUInt32BE(20), 64);
  const logo = await readFile(new URL('assets/stadium-intelligence-logo.webp', base));
  assert.equal(logo.toString('ascii', 8, 12), 'WEBP');
  assert.equal(logo.toString('ascii', 12, 16), 'VP8X');
  assert.ok(logo[20] & 0x10, 'header logo carries an alpha channel');
});

test('both public pages declare an opaque 180px Apple Touch icon', async () => {
  const base = new URL('../', import.meta.url);
  for (const path of ['index.html', 'sofi.html']) {
    const html = await readFile(new URL(path, base), 'utf8');
    assert.match(html, /<link rel="apple-touch-icon" sizes="180x180" href="\.\/assets\/apple-touch-icon\.png">/);
  }
  const icon = await readFile(new URL('assets/apple-touch-icon.png', base));
  assert.equal(icon.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(icon.readUInt32BE(16), 180);
  assert.equal(icon.readUInt32BE(20), 180);
  assert.equal(icon[25], 2, 'icon uses opaque RGB');
});
