import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import {
  THEMES_DIR,
  loadConfig,
  saveConfig,
  resolveSafeThemePath,
  injectThemeDirectly,
  checkThemeHealth
} from '../../scripts/node-themer-injector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SIDECAR_JSON_PATH = join(HERE, 'sidecar.json');
const SIDECAR_DISABLED_PATH = join(HERE, 'sidecar.json.disabled');
const VALID_POSITIONS = new Set(['left', 'center', 'right']);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const STATIC_FILES = {
  '/': { file: 'index.html', contentType: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', contentType: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', contentType: 'application/javascript; charset=utf-8' }
};

export function parseImageDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') throw new Error('Missing dataUrl');
  const matches = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!matches) throw new Error('Invalid or unsupported image dataUrl (allowed: png, jpg, webp)');
  const rawType = matches[1].toLowerCase();
  const ext = rawType === 'jpeg' || rawType === 'jpg' ? 'jpg' : rawType;
  const buffer = Buffer.from(matches[2].replace(/\s+/g, ''), 'base64');
  if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image size out of bounds (max 15MB)');
  }
  return { ext, buffer };
}

export function handleSidecarToggle(enabled) {
  const isEnabled = Boolean(enabled);
  saveConfig({ sidecarEnabled: isEnabled });

  if (!isEnabled) {
    if (existsSync(SIDECAR_JSON_PATH)) renameSync(SIDECAR_JSON_PATH, SIDECAR_DISABLED_PATH);
  } else {
    if (existsSync(SIDECAR_DISABLED_PATH)) renameSync(SIDECAR_DISABLED_PATH, SIDECAR_JSON_PATH);
  }
  return { success: true, sidecarEnabled: isEnabled };
}

export function handleReplaceCharacter(pos, dataUrl) {
  if (!VALID_POSITIONS.has(pos)) throw new Error('Invalid position');
  const { ext, buffer } = parseImageDataUrl(dataUrl);
  const filename = `custom-${pos}.${ext}`;
  const targetPath = resolveSafeThemePath(filename);
  if (!targetPath) throw new Error('Invalid target filename');
  writeFileSync(targetPath, buffer);

  saveConfig({ wallpapers: { [pos]: filename } });
  return { success: true, filename, pos };
}

export function handleResetCharacter(pos) {
  if (!VALID_POSITIONS.has(pos)) throw new Error('Invalid position');
  const filename = `wallpaper-${pos}.png`;
  saveConfig({ wallpapers: { [pos]: filename } });
  return { success: true, pos, filename };
}

export function handleSaveWallpaper(dataUrl) {
  const { ext, buffer } = parseImageDataUrl(dataUrl);
  const filename = `custom-wallpaper-cropped.${ext}`;
  const targetPath = resolveSafeThemePath(filename);
  if (!targetPath) throw new Error('Invalid target filename');
  writeFileSync(targetPath, buffer);

  saveConfig({ centerWallpaper: filename, centerMode: 'wallpaper' });
  return { success: true, filename };
}

export function getWallpaperBuffer(position, customFile = null) {
  const cfg = loadConfig();
  let filename = customFile;
  if (!filename) {
    if (position === 'wallpaper') {
      filename = cfg.centerWallpaper || 'wallpaper.png';
    } else if (VALID_POSITIONS.has(position)) {
      filename = cfg.wallpapers?.[position] || `wallpaper-${position}.png`;
    } else {
      return null;
    }
  }
  const filePath = resolveSafeThemePath(filename);
  if (!filePath || !existsSync(filePath)) return null;

  const ext = extname(filePath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg' : 'image/webp';
  return { buffer: readFileSync(filePath), mime };
}

async function triggerInjection(config) {
  const cfg = config || loadConfig();
  try {
    const res = await injectThemeDirectly(cfg, { scanPorts: true });
    if (res.success) {
      return { success: true, log: `CDP injection OK (${res.target})` };
    }
    return { success: false, error: res.error || 'Injection did not mount' };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function dispatchApi(pathname, method, params = {}, body = {}) {
  if (pathname === '/api/status' && method === 'GET') {
    return {
      status: 200,
      json: {
        status: 'online',
        sidecarEnabled: existsSync(SIDECAR_JSON_PATH),
        config: loadConfig(),
        uptime: Math.round(process.uptime())
      }
    };
  }

  if (pathname === '/api/config' && method === 'GET') {
    return { status: 200, json: loadConfig() };
  }

  if (pathname === '/api/config' && method === 'POST') {
    return { status: 200, json: { success: true, config: saveConfig(body) } };
  }

  if (pathname === '/api/apply' && method === 'POST') {
    if (body && Object.keys(body).length > 0) saveConfig(body);
    return { status: 200, json: await triggerInjection() };
  }

  if (pathname === '/api/toggle-sidecar' && method === 'POST') {
    return { status: 200, json: handleSidecarToggle(body.enabled) };
  }

  if (pathname === '/api/replace-character' && method === 'POST') {
    const res = handleReplaceCharacter(body.pos, body.dataUrl);
    await triggerInjection();
    return { status: 200, json: res };
  }

  if (pathname === '/api/reset-character' && method === 'POST') {
    const res = handleResetCharacter(body.pos);
    await triggerInjection();
    return { status: 200, json: res };
  }

  if (pathname === '/api/save-wallpaper' && method === 'POST') {
    const res = handleSaveWallpaper(body.dataUrl);
    await triggerInjection();
    return { status: 200, json: res };
  }

  if (pathname === '/api/wallpaper' && method === 'GET') {
    const wp = getWallpaperBuffer(params.pos || 'center', params.file || null);
    if (!wp) return { status: 404, text: 'Not Found' };
    return { status: 200, binary: wp.buffer, contentType: wp.mime };
  }

  return { status: 404, text: 'Not Found' };
}

async function readJsonBody(req, maxBytes = 20 * 1024 * 1024) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > maxBytes) throw new Error('Request body too large');
  }
  return raw ? JSON.parse(raw) : {};
}

function startWatchdog() {
  let isHealing = false;
  const runWatchdog = async () => {
    if (isHealing) return;
    try {
      const currentCfg = loadConfig();
      if (currentCfg.enabled === false) return;

      const health = await checkThemeHealth();
      if (!health.healthy && health.reason !== 'no-target') {
        isHealing = true;
        console.log('[Themer:Watchdog] Antigravity reload / DOM loss detected, re-injecting...');
        const healRes = await injectThemeDirectly(currentCfg);
        console.log('[Themer:Watchdog] Auto-heal result:', healRes.success ? 'SUCCESS' : healRes.error);
      }
    } catch {
    } finally {
      isHealing = false;
    }
  };

  setTimeout(runWatchdog, 800);
  const fastTimer = setInterval(runWatchdog, 2500);
  setTimeout(() => {
    clearInterval(fastTimer);
    setInterval(runWatchdog, 8000);
  }, 30000);
}

async function startSidecarMode() {
  const { SidecarApp, Response } = await import('sidecar_sdk');
  const app = new SidecarApp();
  const noCacheHeaders = {
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache'
  };

  for (const [route, meta] of Object.entries(STATIC_FILES)) {
    app.page(route, () => new Response(readFileSync(join(HERE, meta.file), 'utf-8'), {
      contentType: meta.contentType,
      headers: noCacheHeaders
    }));
  }

  const registerApi = (route, method) => {
    app.api(route, async (data) => {
      try {
        const result = await dispatchApi(route, method, data || {}, data || {});
        if (result.binary) return new Response(result.binary, { contentType: result.contentType });
        if (result.text !== undefined) return new Response(result.text, { status: result.status });
        return result.json;
      } catch (err) {
        return { success: false, error: err.message };
      }
    }, method);
  };

  registerApi('/api/status', 'GET');
  registerApi('/api/config', 'GET');
  registerApi('/api/config', 'POST');
  registerApi('/api/apply', 'POST');
  registerApi('/api/toggle-sidecar', 'POST');
  registerApi('/api/replace-character', 'POST');
  registerApi('/api/reset-character', 'POST');
  registerApi('/api/save-wallpaper', 'POST');
  registerApi('/api/wallpaper', 'GET');

  await app.run();
  console.log('[Themer:Sidecar] Antigravity Sidecar Web Panel mounted successfully.');
  startWatchdog();
}

export function startStandaloneServer(port = 18899) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const staticEntry = STATIC_FILES[url.pathname];
    if (staticEntry && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': staticEntry.contentType });
      res.end(readFileSync(join(HERE, staticEntry.file), 'utf-8'));
      return;
    }

    try {
      const body = req.method === 'POST' ? await readJsonBody(req) : {};
      const params = Object.fromEntries(url.searchParams.entries());
      const result = await dispatchApi(url.pathname, req.method, params, body);

      if (result.binary) {
        res.writeHead(result.status, { 'Content-Type': result.contentType });
        res.end(result.binary);
      } else if (result.json !== undefined) {
        res.writeHead(result.status, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(result.json));
      } else {
        res.writeHead(result.status, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(result.text || '');
      }
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[Themer:Sidecar] Standalone preview listening on http://127.0.0.1:${port}`);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.ANTIGRAVITY_SIDECAR_WEB_PORT) {
    await startSidecarMode();
  } else {
    startStandaloneServer();
  }
}
