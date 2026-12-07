import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = path.resolve(__dirname, '..');
export const THEMES_DIR = path.join(PLUGIN_ROOT, 'themes');
export const SCRIPTS_DIR = path.join(PLUGIN_ROOT, 'scripts');
export const RUNTIME_DIR = path.join(SCRIPTS_DIR, 'runtime');
export const CONFIG_PATH = path.join(THEMES_DIR, 'theme-config.json');

export const DEFAULT_CONFIG = {
  enabled: true,
  sidecarEnabled: true,
  leftEnabled: true,
  centerEnabled: true,
  rightEnabled: true,
  acrylicEnabled: true,
  acrylicBlur: 28,
  centerMode: 'cutout',
  leftOpacity: 0.92,
  centerOpacity: 0.95,
  rightOpacity: 0.88,
  centerWallpaperOpacity: 0.35,
  centerWallpaper: 'wallpaper.png',
  leftPosition: 'center bottom 20px',
  centerPosition: 'right 30px bottom 95px',
  rightPosition: 'center bottom 20px',
  leftSize: '230px auto',
  centerSize: '340px auto',
  rightSize: '260px auto',
  currentTheme: 'antigravity-acrylic-light.css',
  wallpapers: {
    left: 'wallpaper-left.png',
    center: 'wallpaper-center.png',
    right: 'wallpaper-right.png'
  },
  wallpaperLibrary: [
    { id: 'wallpaper.png', name: '星空大壁纸', file: 'wallpaper.png' },
    { id: 'preview_white_blend.jpg', name: '柔光白景', file: 'preview_white_blend.jpg' }
  ]
};

export function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        wallpapers: { ...DEFAULT_CONFIG.wallpapers, ...(parsed.wallpapers || {}) }
      };
    }
  } catch {}
  return { ...DEFAULT_CONFIG, wallpapers: { ...DEFAULT_CONFIG.wallpapers } };
}

export function saveConfig(partial = {}) {
  const current = loadConfig();
  const updated = {
    ...current,
    ...partial,
    wallpapers: { ...current.wallpapers, ...(partial.wallpapers || {}) }
  };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(updated, null, 2) + '\n', 'utf-8');
  return updated;
}

export function resolveSafeThemePath(filename) {
  if (!filename || typeof filename !== 'string') return null;
  const resolved = path.resolve(THEMES_DIR, path.basename(filename));
  if (!resolved.startsWith(THEMES_DIR + path.sep)) return null;
  return resolved;
}

export function getDevToolsPort() {
  try {
    const appData = process.env.APPDATA || '';
    const portFile = path.join(appData, 'Antigravity', 'DevToolsActivePort');
    if (fs.existsSync(portFile)) {
      const port = parseInt(fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/)[0], 10);
      if (Number.isInteger(port) && port > 0 && port <= 65535) return port;
    }
  } catch {}
  return null;
}

async function scanAntigravityTcpPorts() {
  if (process.platform !== 'win32') return [];
  try {
    const psCmd = [
      "$ids = (Get-Process -Name 'Antigravity' -ErrorAction SilentlyContinue).Id;",
      "if ($ids) { (Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess -and $_.LocalAddress -eq '127.0.0.1' }).LocalPort }"
    ].join(' ');
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-Command', psCmd],
      { windowsHide: true, timeout: 4000 }
    );
    return stdout
      .split(/\r?\n/)
      .map(s => parseInt(s.trim(), 10))
      .filter(n => Number.isInteger(n) && n > 0 && n <= 65535);
  } catch {
    return [];
  }
}

export async function getDevToolsCandidatePorts(includeProcessScan = false) {
  const ports = [];
  const primary = getDevToolsPort();
  if (primary) ports.push(primary);
  if (includeProcessScan) {
    const scanned = await scanAntigravityTcpPorts();
    for (const p of scanned) {
      if (!ports.includes(p)) ports.push(p);
    }
  }
  return ports;
}

async function fetchJsonWithTimeout(url, timeoutMs = 1500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getWorkspaceTarget(port, includeProcessScan = false) {
  const candidatePorts = port ? [port] : await getDevToolsCandidatePorts(includeProcessScan);
  for (const p of candidatePorts) {
    const targets = await fetchJsonWithTimeout(`http://127.0.0.1:${p}/json/list`, 1500);
    if (!Array.isArray(targets)) continue;
    const validPages = targets.filter(t =>
      t.type === 'page' &&
      t.webSocketDebuggerUrl &&
      t.url &&
      !t.url.startsWith('about:blank') &&
      !t.url.startsWith('data:') &&
      !t.url.startsWith('devtools:') &&
      /^https?:\/\/127\.0\.0\.1/.test(t.url)
    );
    if (!validPages.length) continue;

    const workspace =
      validPages.find(t => t.url.includes('/c/')) ||
      validPages.find(t => !/^https?:\/\/127\.0\.0\.1:\d+\/?$/.test(t.url) && t.title && t.title !== 'Antigravity') ||
      validPages[0];
    if (workspace) return { ...workspace, port: p };
  }
  return null;
}

function getImageDataUri(filename, fallback) {
  let filePath = resolveSafeThemePath(filename);
  if ((!filePath || !fs.existsSync(filePath)) && fallback) {
    filePath = resolveSafeThemePath(fallback);
  }
  if (filePath && fs.existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg' : 'image/webp';
    const b64 = fs.readFileSync(filePath).toString('base64');
    return `url('data:${mime};base64,${b64}')`;
  }
  return 'none';
}

function readThemeCss(themeFile) {
  const target = resolveSafeThemePath(themeFile || 'antigravity-acrylic-light.css');
  if (target && fs.existsSync(target)) {
    return fs.readFileSync(target, 'utf-8');
  }
  return '';
}

function composeThemeCss(config, uris) {
  const baseLayersPath = path.join(THEMES_DIR, 'base-layers.css');
  const baseLayerCss = fs.existsSync(baseLayersPath) ? fs.readFileSync(baseLayersPath, 'utf-8') : '';
  const lightTokensCss = readThemeCss('antigravity-acrylic-light.css');
  const darkTokensCss = readThemeCss('antigravity-acrylic-dark.css');

  let selectedCss = readThemeCss(config.currentTheme || 'antigravity-acrylic-light.css');
  // If selected theme is token-only (no #agy-bg-left rules), prepend tokens before base-layers.css
  let cssContent = selectedCss.includes('#agy-bg-left')
    ? selectedCss
    : `${selectedCss}\n${baseLayerCss}`;

  const curLeftOp = Math.round((config.leftOpacity ?? 0.92) * 100) / 100;
  const curCenterOp = Math.round((config.centerOpacity ?? 0.95) * 100) / 100;
  const curRightOp = Math.round((config.rightOpacity ?? 0.88) * 100) / 100;
  const curBlur = Math.max(0, Math.min(100, parseInt(config.acrylicBlur ?? 28, 10) || 0));
  const initialCenterUri = (config.centerMode || 'cutout') === 'wallpaper' ? uris.wallpaperFull : uris.centerCutout;

  const varOverrides = `
:root {
  --agy-acrylic-blur: ${curBlur}px;
  --agy-wallpaper-left: ${uris.left};
  --agy-wallpaper-left-opacity: ${curLeftOp};
  --agy-wallpaper-center: ${initialCenterUri};
  --agy-wallpaper-center-opacity: ${curCenterOp};
  --agy-wallpaper-right: ${uris.right};
  --agy-wallpaper-right-opacity: ${curRightOp};
}
`;
  cssContent = `${cssContent}\n${varOverrides}`;

  return {
    cssContent,
    baseLayerCss: `${baseLayerCss}\n${varOverrides}`,
    lightTokensCss,
    darkTokensCss
  };
}

function sha256Short(text) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

export function buildInjectedScript(customConfig) {
  const config = customConfig ? { ...DEFAULT_CONFIG, ...customConfig } : loadConfig();

  const uris = {
    left: getImageDataUri(config.wallpapers?.left || 'wallpaper-left.png', 'wallpaper-left.png'),
    centerCutout: getImageDataUri(config.wallpapers?.center || 'wallpaper-center.png', 'wallpaper-center.png'),
    right: getImageDataUri(config.wallpapers?.right || 'wallpaper-right.png', 'wallpaper-right.png'),
    wallpaperFull: getImageDataUri(config.centerWallpaper || 'wallpaper.png', 'wallpaper.png'),
    whiteBlend: getImageDataUri('preview_white_blend.jpg', 'preview_white_blend.png')
  };

  const { cssContent, baseLayerCss, lightTokensCss, darkTokensCss } = composeThemeCss(config, uris);
  const popoverCssPath = path.join(RUNTIME_DIR, 'popover-styles.css');
  const popoverCss = fs.existsSync(popoverCssPath) ? fs.readFileSync(popoverCssPath, 'utf-8') : '';

  const bootPayload = {
    hash: sha256Short(cssContent),
    popoverStyleHash: sha256Short(popoverCss),
    css: cssContent,
    baseLayerCss,
    lightTokensCss,
    darkTokensCss,
    popoverCss,
    assets: {
      left: uris.left,
      cutout: uris.centerCutout,
      right: uris.right,
      'wallpaper.png': uris.wallpaperFull,
      'preview_white_blend.jpg': uris.whiteBlend
    },
    config: {
      enabled: config.enabled !== false,
      sidecarEnabled: Boolean(config.sidecarEnabled),
      leftEnabled: config.leftEnabled !== false,
      centerEnabled: config.centerEnabled !== false,
      rightEnabled: config.rightEnabled !== false,
      acrylicEnabled: config.acrylicEnabled !== false,
      centerMode: config.centerMode || 'cutout',
      centerWallpaper: config.centerWallpaper || 'wallpaper.png',
      currentTheme: config.currentTheme || 'antigravity-acrylic-light.css',
      leftVal: Math.round((config.leftOpacity ?? 0.92) * 100),
      centerCutoutVal: Math.round((config.centerOpacity ?? 0.95) * 100),
      centerWpVal: Math.round((config.centerWallpaperOpacity ?? 0.35) * 100),
      rightVal: Math.round((config.rightOpacity ?? 0.88) * 100),
      blurVal: parseInt(config.acrylicBlur ?? 28, 10) || 0
    }
  };

  const runtimeParts = ['sidecar-bridge.js', 'popover-view.js', 'index.js'].map(file =>
    fs.readFileSync(path.join(RUNTIME_DIR, file), 'utf-8')
  );

  const combinedBody = runtimeParts
    .join('\n\n')
    .replace('__AGY_BOOT_JSON__', () => JSON.stringify(bootPayload));

  return `(() => {\n  try {\n${combinedBody}\n  } catch (e) {\n    return JSON.stringify({ mounted: false, error: e.message });\n  }\n})()`;
}

export function buildRemoveScript() {
  return `(() => {
    if (window.__agy_theme_interval) {
      clearInterval(window.__agy_theme_interval);
      window.__agy_theme_interval = null;
    }
    if (window.__agy_theme_observer) {
      try { window.__agy_theme_observer.disconnect(); } catch {}
      window.__agy_theme_observer = null;
    }
    if (window.__agy_themer_message_listener) {
      window.removeEventListener('message', window.__agy_themer_message_listener);
      window.__agy_themer_message_listener = null;
    }
    ['agy-custom-theme', 'agy-bg-left', 'agy-bg-center', 'agy-bg-right', 'agy-themer-trigger', 'agy-themer-popover', 'agy-themer-popover-style', 'agy-themer-tab-button'].forEach(id => {
      document.getElementById(id)?.remove();
    });
    document.documentElement.classList.remove(
      'agy-theming-disabled', 'agy-left-disabled', 'agy-center-disabled', 'agy-right-disabled', 'agy-acrylic-disabled', 'agy-dark-theme'
    );
    document.querySelectorAll('.agy-sidebar-left').forEach(el => el.classList.remove('agy-sidebar-left'));
    document.querySelectorAll('.agy-workspace-center').forEach(el => el.classList.remove('agy-workspace-center'));
    document.querySelectorAll('.agy-sidebar-right').forEach(el => el.classList.remove('agy-sidebar-right'));
    return JSON.stringify({ removed: true });
  })()`;
}

async function withCdpEvaluate(wsUrl, expression, timeoutMs = 8000) {
  const ws = new WebSocket(wsUrl);
  let timer = null;

  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('CDP WebSocket timeout')), timeoutMs);
      ws.onopen = resolve;
      ws.onerror = (evt) => reject(new Error(evt?.message || 'WebSocket connection failed'));
    });

    const result = await new Promise((resolve, reject) => {
      const id = 1;
      const onMessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.id === id) {
            ws.removeEventListener('message', onMessage);
            if (data.error) reject(new Error(data.error.message || JSON.stringify(data.error)));
            else resolve(data.result?.result?.value);
          }
        } catch (err) {
          reject(err);
        }
      };
      ws.addEventListener('message', onMessage);
      ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    });
    return result;
  } finally {
    if (timer) clearTimeout(timer);
    try { ws.close(); } catch {}
  }
}

export async function injectThemeDirectly(customConfig, options = {}) {
  const target = await getWorkspaceTarget(null, Boolean(options.scanPorts));
  if (!target) return { success: false, error: 'No workspace target ready' };

  const script = buildInjectedScript(customConfig);
  try {
    const raw = await withCdpEvaluate(target.webSocketDebuggerUrl, script, options.timeoutMs || 10000);
    let parsed = raw;
    if (typeof raw === 'string') {
      try { parsed = JSON.parse(raw); } catch {}
    }
    return {
      success: Boolean(parsed?.mounted !== false),
      target: target.title,
      port: target.port,
      result: parsed
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function removeThemeDirectly(options = {}) {
  const target = await getWorkspaceTarget(null, Boolean(options.scanPorts));
  if (!target) return { success: false, error: 'No workspace target ready' };

  try {
    const raw = await withCdpEvaluate(target.webSocketDebuggerUrl, buildRemoveScript(), 8000);
    return { success: true, target: target.title, result: raw };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function checkThemeHealth() {
  const target = await getWorkspaceTarget();
  if (!target) return { healthy: false, reason: 'no-target' };

  try {
    const val = await withCdpEvaluate(
      target.webSocketDebuggerUrl,
      `(() => {
        const hasTrigger = !!document.getElementById('agy-themer-trigger');
        const hasLeftBg = !!document.getElementById('agy-bg-left');
        const hasCenterBg = !!document.getElementById('agy-bg-center');
        const hasStyle = !!document.getElementById('agy-custom-theme');
        return { hasTrigger, hasLeftBg, hasCenterBg, hasStyle, url: window.location.href };
      })()`,
      5000
    );
    const state = typeof val === 'object' && val ? val : {};
    const isHealthy = Boolean(state.hasTrigger && state.hasLeftBg && state.hasCenterBg && state.hasStyle);
    return { healthy: isHealthy, state, target: target.title };
  } catch (err) {
    return { healthy: false, error: err.message };
  }
}

function parseCliArgs(argv) {
  const opts = { action: 'apply', waitSeconds: 0, overrides: {} };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--remove') opts.action = 'remove';
    else if (arg === '--status') opts.action = 'status';
    else if (arg === '--apply') opts.action = 'apply';
    else if (arg === '--wait' && argv[i + 1]) opts.waitSeconds = parseInt(argv[++i], 10) || 0;
    else if (arg === '--left' && argv[i + 1]) opts.overrides.leftOpacity = parseFloat(argv[++i]);
    else if (arg === '--center' && argv[i + 1]) opts.overrides.centerOpacity = parseFloat(argv[++i]);
    else if (arg === '--right' && argv[i + 1]) opts.overrides.rightOpacity = parseFloat(argv[++i]);
    else if (arg === '--blur' && argv[i + 1]) opts.overrides.acrylicBlur = parseInt(argv[++i], 10);
    else if (arg === '--theme' && argv[i + 1]) opts.overrides.currentTheme = path.basename(argv[++i]);
  }
  return opts;
}

async function runCli() {
  const opts = parseCliArgs(process.argv.slice(2));

  if (opts.action === 'status') {
    const health = await checkThemeHealth();
    console.log(JSON.stringify(health, null, 2));
    process.exit(health.healthy ? 0 : 1);
  }

  if (opts.action === 'remove') {
    const res = await removeThemeDirectly({ scanPorts: true });
    console.log(res.success ? `[agy-themer] Removed theme from: ${res.target}` : `[agy-themer] Remove failed: ${res.error}`);
    process.exit(res.success ? 0 : 1);
  }

  // Apply CLI overrides if provided
  const cleanOverrides = {};
  if (Number.isFinite(opts.overrides.leftOpacity) && opts.overrides.leftOpacity >= 0 && opts.overrides.leftOpacity <= 1) {
    cleanOverrides.leftOpacity = opts.overrides.leftOpacity;
  }
  if (Number.isFinite(opts.overrides.centerOpacity) && opts.overrides.centerOpacity >= 0 && opts.overrides.centerOpacity <= 1) {
    cleanOverrides.centerOpacity = opts.overrides.centerOpacity;
  }
  if (Number.isFinite(opts.overrides.rightOpacity) && opts.overrides.rightOpacity >= 0 && opts.overrides.rightOpacity <= 1) {
    cleanOverrides.rightOpacity = opts.overrides.rightOpacity;
  }
  if (Number.isInteger(opts.overrides.acrylicBlur) && opts.overrides.acrylicBlur >= 0 && opts.overrides.acrylicBlur <= 100) {
    cleanOverrides.acrylicBlur = opts.overrides.acrylicBlur;
  }
  if (opts.overrides.currentTheme) {
    cleanOverrides.currentTheme = opts.overrides.currentTheme;
  }

  const cfg = Object.keys(cleanOverrides).length ? saveConfig(cleanOverrides) : loadConfig();
  const deadline = Date.now() + Math.max(0, opts.waitSeconds) * 1000;

  while (true) {
    const res = await injectThemeDirectly(cfg, { scanPorts: true });
    if (res.success && res.result?.mounted) {
      console.log(`[agy-themer] Injected successfully into '${res.target}' (port ${res.port}, panes: ${res.result.panesCount})`);
      process.exit(0);
    }
    if (Date.now() >= deadline) {
      console.error(`[agy-themer] Injection failed: ${res.error || JSON.stringify(res.result)}`);
      process.exit(1);
    }
    await new Promise(r => setTimeout(r, 600));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
