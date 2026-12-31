import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const built = await readFile(new URL(`../${config.outputDirectory}/index.html`, import.meta.url), 'utf8');
assert.match(built, /sayit-release/);
assert.match(built, /id="app"/);
assert.match(built, /我的日记/);
assert.doesNotMatch(built, /<script[^>]+src="(?:app|ai-client|galaxy)\.js"/);
assert.doesNotMatch(built, /<(?:script|link)[^>]+(?:src|href)="https?:/);
assert.ok(built.indexOf('window.sayitPosthogOptions =') < built.indexOf('posthog.init('));
const legacy=await readFile(new URL('../dist/vercel/legacy/index.html',import.meta.url),'utf8');
assert.match(legacy, /<div id="root"><\/div>/);
assert.match(legacy, /data-sayit-app/);
assert.ok(!config.rewrites.some(r=>r.source.includes('(.*)')), 'API must not be rewritten to HTML');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--config', 'vite.vercel.config.ts', '--host', '127.0.0.1', '--port', '4187', '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Preview did not start')), 15000);
    server.once('error', e => { clearTimeout(timeout); reject(e); });
    server.once('exit', code => { clearTimeout(timeout); reject(new Error(`Preview exited: ${code}`)); });
    server.stdout.on('data', data => {
      if (data.toString().includes('http://127.0.0.1:4187/')) { clearTimeout(timeout); resolve(); }
    });
  });
  const base = 'http://127.0.0.1:4187';
  for (const path of ['/', '/#diary', '/#quotes', '/#prep', '/#me']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.equal(await response.text(), built, path);
  }
  const assets = [...built.matchAll(/(?:src|href)="(\/assets\/[^"<>]+)"/g)].map(m => m[1]);
  assert.equal(assets.length, 0);
  const editionAssets=[...built.matchAll(/href="(\/edition\/[^"<>]+\.webp)"/g)].map(m=>m[1]);
  assert.equal(editionAssets.length,0);
  assert.ok(built.indexOf('class="startup"') < built.indexOf('/* Blue-ink edition'));
  assert.match(built,/data:font\/woff2;base64,/);
  const artPaths=[...new Set([...built.matchAll(/\/edition\/[a-f0-9]+\/(?:guitar-printed|printed-cover)\.webp/g)].map(m=>m[0]))];
  assert.equal(artPaths.length,2);editionAssets.push(...artPaths);
  for (const path of [...assets, ...editionAssets, '/favicon.svg', '/fonts/huiwen-ui-v1.woff2']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.arrayBuffer()).byteLength > 0, path);
    assert.ok(!response.headers.get('content-type')?.includes('text/html'), path);
  }
  const old=await fetch(base+'/legacy/index.html');assert.equal(old.status,200);assert.equal(await old.text(),legacy);console.log('Vercel smoke passed: new homepage, legacy page, assets and hash entry points.');
} finally {
  server.kill('SIGTERM');
}
