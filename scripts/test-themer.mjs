import assert from 'node:assert/strict';
import { once } from 'node:events';
import { join } from 'node:path';
import {
  PLUGIN_ROOT,
  buildInjectedScript,
  buildRemoveScript,
  loadConfig,
  resolveSafeThemePath
} from './node-themer-injector.mjs';
import {
  dispatchApi,
  getWallpaperBuffer,
  parseImageDataUrl,
  startStandaloneServer
} from '../sidecars/panel/main.mjs';

async function runTests() {
  console.log('[test-themer] 1. Checking config & safe path resolution...');
  const cfg = loadConfig();
  assert.equal(typeof cfg.acrylicBlur, 'number');
  assert.ok(['cutout', 'wallpaper'].includes(cfg.centerMode));

  const safePath = resolveSafeThemePath('wallpaper.png');
  assert.ok(safePath && safePath.endsWith(join('themes', 'wallpaper.png')));
  // Traversal payloads are stripped to basename and stay confined to themes/
  const traversalPath = resolveSafeThemePath('..\\..\\package.json');
  assert.ok(traversalPath && traversalPath.startsWith(join(PLUGIN_ROOT, 'themes')));
  assert.equal(getWallpaperBuffer('center', '..\\..\\package.json'), null);
  assert.equal(getWallpaperBuffer('invalid-pos'), null);

  console.log('[test-themer] 2. Checking image DataURL validator...');
  const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const parsedImg = parseImageDataUrl(samplePng);
  assert.equal(parsedImg.ext, 'png');
  assert.ok(parsedImg.buffer.length > 0);
  assert.throws(() => parseImageDataUrl('data:text/html;base64,PHNjcmlwdD4='));

  console.log('[test-themer] 3. Checking Light & Dark CSS composition & JS syntax...');
  for (const theme of ['antigravity-acrylic-light.css', 'antigravity-acrylic-dark.css']) {
    const script = buildInjectedScript({ ...cfg, currentTheme: theme, acrylicBlur: 24 });
    // Validate syntactically as JS function body
    new Function(script);
    assert.ok(script.includes('--agy-acrylic-blur: 24px;'));
    if (theme.includes('dark')) {
      assert.ok(script.includes('#0b0f19'));
    } else {
      assert.ok(script.includes('#fdfdfd'));
    }
  }
  new Function(buildRemoveScript());

  console.log('[test-themer] 4. Checking standalone HTTP server API...');
  const server = startStandaloneServer(0);
  await once(server, 'listening');
  const { port } = server.address();

  try {
      const statusRes = await fetch(`http://127.0.0.1:${port}/api/status`);
      assert.equal(statusRes.status, 200);
      const statusJson = await statusRes.json();
      assert.equal(statusJson.status, 'online');

      const wpRes = await fetch(`http://127.0.0.1:${port}/api/wallpaper?pos=left`);
      assert.equal(wpRes.status, 200);
      assert.equal(wpRes.headers.get('content-type'), 'image/png');

      const badWpRes = await fetch(`http://127.0.0.1:${port}/api/wallpaper?file=../../plugin.json`);
      assert.equal(badWpRes.status, 404);

      const pageRes = await fetch(`http://127.0.0.1:${port}/`);
      assert.equal(pageRes.status, 200);
      const html = await pageRes.text();
      assert.ok(html.includes('美化控制中心'));

      const apiDirect = await dispatchApi('/api/config', 'GET');
      assert.equal(apiDirect.status, 200);
      assert.ok(apiDirect.json.wallpapers.left);
    } finally {
      server.close();
    }
    console.log('[test-themer] ALL TESTS PASSED');
}

async function main() {
  await runTests();
}

await main();
