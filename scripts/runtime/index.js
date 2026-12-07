const BOOT = __AGY_BOOT_JSON__;
const ASSETS = BOOT.assets || {};

let currentConfig = {
    enabled: true,
    sidecarOpen: false,
    leftEnabled: true,
    centerEnabled: true,
    rightEnabled: true,
    acrylicEnabled: true,
    centerMode: 'cutout',
    centerWallpaper: 'wallpaper.png',
    currentTheme: 'antigravity-acrylic-light.css',
    leftVal: 92,
    centerCutoutVal: 95,
    centerWpVal: 35,
    rightVal: 88,
    blurVal: 28,
    ...BOOT.config
};

// Apply theme-config.json authoritative values; only use localStorage if no boot config was supplied
if (!BOOT.config) {
    try {
        const saved = localStorage.getItem('agy_themer_v6_config');
        if (saved) currentConfig = Object.assign(currentConfig, JSON.parse(saved));
    } catch {}
}

function injectStyle() {
    let styleEl = document.getElementById('agy-custom-theme');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'agy-custom-theme';
        const parent = document.head || document.documentElement || document.body;
        if (parent) parent.appendChild(styleEl);
    }
    if (styleEl && styleEl.dataset.agyHash !== BOOT.hash) {
        styleEl.textContent = BOOT.css;
        styleEl.dataset.agyHash = BOOT.hash;
    }
}

function injectPopoverStyle() {
    let popStyle = document.getElementById('agy-themer-popover-style');
    if (!popStyle) {
        popStyle = document.createElement('style');
        popStyle.id = 'agy-themer-popover-style';
        const parent = document.head || document.documentElement || document.body;
        if (parent) parent.appendChild(popStyle);
    }
    if (popStyle && popStyle.dataset.agyHash !== BOOT.popoverStyleHash) {
        popStyle.textContent = BOOT.popoverCss;
        popStyle.dataset.agyHash = BOOT.popoverStyleHash;
    }
}

function applyVisualVariables() {
    const docStyle = document.documentElement.style;
    docStyle.setProperty('--agy-wallpaper-left-opacity', (currentConfig.leftVal / 100).toFixed(2));
    docStyle.setProperty('--agy-wallpaper-right-opacity', (currentConfig.rightVal / 100).toFixed(2));
    const centerOp = currentConfig.centerMode === 'wallpaper'
        ? currentConfig.centerWpVal / 100
        : currentConfig.centerCutoutVal / 100;
    docStyle.setProperty('--agy-wallpaper-center-opacity', centerOp.toFixed(2));
    docStyle.setProperty('--agy-acrylic-blur', currentConfig.blurVal + 'px');
}

function applyVisualMode() {
    const leftLayer = document.getElementById('agy-bg-left');
    const centerLayer = document.getElementById('agy-bg-center');
    const rightLayer = document.getElementById('agy-bg-right');

    if (leftLayer && ASSETS.left && ASSETS.left !== 'none') {
        leftLayer.style.setProperty('background-image', ASSETS.left, 'important');
    }
    if (rightLayer && ASSETS.right && ASSETS.right !== 'none') {
        rightLayer.style.setProperty('background-image', ASSETS.right, 'important');
    }

    const popover = document.getElementById('agy-themer-popover');
    const segCutout = document.getElementById('agy-seg-cutout');
    const segWallpaper = document.getElementById('agy-seg-wallpaper');
    const secCutout = document.getElementById('agy-sec-cutout');
    const secWallpaper = document.getElementById('agy-sec-wallpaper');

    if (currentConfig.centerMode === 'wallpaper') {
        segWallpaper?.classList.add('active');
        segCutout?.classList.remove('active');
        if (secWallpaper) secWallpaper.style.display = 'block';
        if (secCutout) secCutout.style.display = 'none';

        if (centerLayer) {
            const wpUri = ASSETS[currentConfig.centerWallpaper] || currentConfig.customWpUri || ASSETS['wallpaper.png'];
            centerLayer.style.setProperty('background-image', wpUri, 'important');
            centerLayer.style.setProperty('background-position', 'center center', 'important');
            centerLayer.style.setProperty('background-size', 'cover', 'important');
            centerLayer.style.setProperty('filter', 'none', 'important');
            centerLayer.style.setProperty('opacity', (currentConfig.centerWpVal / 100).toFixed(2), 'important');
        }
    } else {
        segCutout?.classList.add('active');
        segWallpaper?.classList.remove('active');
        if (secCutout) secCutout.style.display = 'block';
        if (secWallpaper) secWallpaper.style.display = 'none';

        if (centerLayer) {
            centerLayer.style.setProperty('background-image', ASSETS.cutout, 'important');
            centerLayer.style.setProperty('background-position', 'right 30px bottom 95px', 'important');
            centerLayer.style.setProperty('background-size', '340px auto', 'important');
            centerLayer.style.setProperty('filter', 'drop-shadow(0 6px 20px var(--agy-drop-shadow-tint)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.14))', 'important');
            centerLayer.style.setProperty('opacity', (currentConfig.centerCutoutVal / 100).toFixed(2), 'important');
        }
    }

    if (popover) {
        popover.querySelectorAll('.agy-wp-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.wpid === currentConfig.centerWallpaper);
        });
    }
}

function applySubToggles(sync = false, persist = false) {
    const docEl = document.documentElement;
    docEl.classList.toggle('agy-left-disabled', !currentConfig.leftEnabled);
    docEl.classList.toggle('agy-center-disabled', !currentConfig.centerEnabled);
    docEl.classList.toggle('agy-right-disabled', !currentConfig.rightEnabled);
    docEl.classList.toggle('agy-acrylic-disabled', !currentConfig.acrylicEnabled);

    const toggles = [
        ['agy-switch-left', 'agy-range-left', currentConfig.leftEnabled],
        ['agy-switch-right', 'agy-range-right', currentConfig.rightEnabled],
        ['agy-switch-center', 'agy-range-center', currentConfig.centerEnabled],
        [null, 'agy-range-center-wp', currentConfig.centerEnabled],
        ['agy-switch-acrylic', 'agy-range-blur', currentConfig.acrylicEnabled]
    ];
    for (const [swId, rngId, enabled] of toggles) {
        const sw = swId ? document.getElementById(swId) : null;
        const rng = rngId ? document.getElementById(rngId) : null;
        if (sw) sw.checked = Boolean(enabled);
        if (rng) {
            rng.disabled = !enabled;
            rng.style.opacity = enabled ? '1' : '0.45';
        }
    }

    if (persist) persistLocalPrefs();
    if (sync) {
        syncToSidecars('AGY_THEME_SYNC_STATE', {
            enabled: currentConfig.enabled,
            leftEnabled: currentConfig.leftEnabled,
            centerEnabled: currentConfig.centerEnabled,
            rightEnabled: currentConfig.rightEnabled,
            acrylicEnabled: currentConfig.acrylicEnabled
        });
    }
}

function ensureOrigThemeSnapshot() {
    if (!window.__agy_orig_theme && document.body) {
        const html = document.documentElement;
        const body = document.body;
        window.__agy_orig_theme = {
            hadHtmlDark: html.classList.contains('dark'),
            hadBodyThemeLight: body.classList.contains('theme-light'),
            hadBodyThemeDark: body.classList.contains('theme-dark')
        };
    }
    return window.__agy_orig_theme || { hadHtmlDark: false, hadBodyThemeLight: true, hadBodyThemeDark: false };
}

function syncHostThemeClasses() {
    const orig = ensureOrigThemeSnapshot();
    const html = document.documentElement;
    const body = document.body;
    const useDark = Boolean(currentConfig.enabled) && currentConfig.currentTheme === 'antigravity-acrylic-dark.css';

    html.classList.toggle('agy-dark-theme', useDark);
    if (useDark) {
        html.classList.add('dark');
        if (body) {
            body.classList.remove('theme-light');
            body.classList.add('theme-dark');
        }
    } else {
        html.classList.toggle('dark', Boolean(orig.hadHtmlDark));
        if (body) {
            body.classList.toggle('theme-light', Boolean(orig.hadBodyThemeLight));
            body.classList.toggle('theme-dark', Boolean(orig.hadBodyThemeDark));
        }
    }
}

function updateMasterUI(enabled, persist = false) {
    currentConfig.enabled = enabled;
    const tBtn = document.getElementById('agy-themer-trigger');
    const statusText = document.getElementById('agy-master-status');
    const customThemeStyle = document.getElementById('agy-custom-theme');
    const switchMaster = document.getElementById('agy-switch-master');

    if (switchMaster) switchMaster.checked = enabled;

    if (enabled) {
        document.documentElement.classList.remove('agy-theming-disabled');
        tBtn?.classList.remove('disabled-state');
        if (statusText) {
            statusText.textContent = '已生效';
            statusText.classList.remove('disabled');
        }
        if (customThemeStyle) customThemeStyle.disabled = false;
        syncHostThemeClasses();
        applySubToggles(false, false);
        applyVisualVariables();
        applyVisualMode();
    } else {
        document.documentElement.classList.add('agy-theming-disabled');
        tBtn?.classList.add('disabled-state');
        if (statusText) {
            statusText.textContent = '原生模式';
            statusText.classList.add('disabled');
        }
        if (customThemeStyle) customThemeStyle.disabled = true;
        syncHostThemeClasses();
    }

    if (persist) persistLocalPrefs();
    syncToSidecars('AGY_THEME_SYNC_STATE', {
        enabled,
        leftEnabled: currentConfig.leftEnabled,
        centerEnabled: currentConfig.centerEnabled,
        rightEnabled: currentConfig.rightEnabled,
        acrylicEnabled: currentConfig.acrylicEnabled
    });
}

function findTriggerMount() {
    // Primary: top-right workspace titlebar action group, directly to the left of More Actions (⋮)
    const moreActionsBtn = document.querySelector('[data-testid="titlebar-more-actions"]');
    if (moreActionsBtn?.parentElement) {
        return { container: moreActionsBtn.parentElement, beforeEl: moreActionsBtn, floating: false };
    }
    // Secondary: top-right aux sidebar header button group (when on Home / New Conversation)
    const auxBtn = document.querySelector('[data-testid="toggle-aux-sidebar"]');
    if (auxBtn?.parentElement) {
        return { container: auxBtn.parentElement, beforeEl: auxBtn.parentElement.firstChild, floating: false };
    }
    return { container: document.body, beforeEl: null, floating: true };
}

function mountTrigger() {
    const mount = findTriggerMount();
    if (!mount.container) return;

    let btn = document.getElementById('agy-themer-trigger');
    const needsMove = !btn || !btn.isConnected ||
        btn.parentElement !== mount.container ||
        (!mount.floating && mount.beforeEl && btn.nextElementSibling !== mount.beforeEl);

    if (needsMove) {
        if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'agy-themer-trigger';
            btn.textContent = '美化';
        }
        if (mount.beforeEl && mount.beforeEl.parentElement === mount.container) {
            mount.container.insertBefore(btn, mount.beforeEl);
        } else {
            mount.container.appendChild(btn);
        }
    }

    if (btn.classList.contains('floating-pill') !== mount.floating) {
        btn.classList.toggle('floating-pill', mount.floating);
    }

    if (btn.dataset.agyVersion !== POPOVER_VERSION) {
        btn.dataset.agyVersion = POPOVER_VERSION;
        btn.onclick = (e) => {
            e.stopPropagation();
            const p = ensurePopover();
            const willOpen = !p.classList.contains('open');
            if (willOpen) {
                positionPopover(p, btn);
                p.classList.add('open');
                btn.classList.add('active');
            } else {
                p.classList.remove('open');
                btn.classList.remove('active');
            }
        };
    }
}

function bindGlobalListeners() {
    if (window.__agy_themer_message_listener) {
        window.removeEventListener('message', window.__agy_themer_message_listener);
    }
    window.__agy_themer_message_listener = (event) => {
        if (!event.data || typeof event.data !== 'object') return;
        const { type, payload } = event.data;
        if (type === 'AGY_THEME_CLOSE_SIDECAR') {
            closeSidecarPanel();
        } else if (type === 'AGY_THEME_TOGGLE_MASTER') {
            updateMasterUI(Boolean(payload?.enabled), true);
        } else if (type === 'AGY_THEME_TOGGLE_SUB' && payload && typeof payload === 'object') {
            if (typeof payload.leftEnabled === 'boolean') currentConfig.leftEnabled = payload.leftEnabled;
            if (typeof payload.centerEnabled === 'boolean') currentConfig.centerEnabled = payload.centerEnabled;
            if (typeof payload.rightEnabled === 'boolean') currentConfig.rightEnabled = payload.rightEnabled;
            if (typeof payload.acrylicEnabled === 'boolean') currentConfig.acrylicEnabled = payload.acrylicEnabled;
            applySubToggles(false, true);
        }
    };
    window.addEventListener('message', window.__agy_themer_message_listener);

    if (!window.__agy_themer_doc_click_bound) {
        window.__agy_themer_doc_click_bound = true;
        document.addEventListener('click', (e) => {
            const p = document.getElementById('agy-themer-popover');
            const tBtn = document.getElementById('agy-themer-trigger');
            if (p?.classList.contains('open') && !p.contains(e.target) && e.target !== tBtn && !tBtn?.contains(e.target)) {
                p.classList.remove('open');
                tBtn?.classList.remove('active');
            }
        });
    }

    if (!window.__agy_themer_resize_bound) {
        window.__agy_themer_resize_bound = true;
        window.addEventListener('resize', () => {
            const p = document.getElementById('agy-themer-popover');
            const tBtn = document.getElementById('agy-themer-trigger');
            if (p?.classList.contains('open') && tBtn) {
                positionPopover(p, tBtn);
            }
            if (currentConfig.sidecarOpen) {
                const slot = findBestThemerSlot();
                if (slot && slot.style.display !== 'none') positionThemerSlot(slot);
            }
        });
    }
}

function mountLayers() {
    injectStyle();
    injectPopoverStyle();

    const rootPanes = document.querySelectorAll('div.relative.flex.w-full.h-full.outline-none');
    if (rootPanes.length < 1) return false;

    let leftCol = null;
    let centerCol = null;
    let rightCol = null;

    if (rootPanes.length >= 2) {
        leftCol = rootPanes[0].children[0];
        const prevSingleCenter = rootPanes[0].children[2];
        if (prevSingleCenter?.classList.contains('agy-workspace-center')) {
            prevSingleCenter.classList.remove('agy-workspace-center');
        }
        centerCol = rootPanes[1].children[0];
        rightCol = rootPanes[1].children[2];
    } else {
        leftCol = rootPanes[0].children[0];
        centerCol = rootPanes[0].children[2] ||
                    document.querySelector('[data-main-content-body]')?.parentElement ||
                    rootPanes[0].children[1];
    }

    if (leftCol && !leftCol.classList.contains('agy-sidebar-left')) leftCol.classList.add('agy-sidebar-left');
    if (rightCol && !rightCol.classList.contains('agy-sidebar-right')) rightCol.classList.add('agy-sidebar-right');
    if (centerCol && !centerCol.classList.contains('agy-workspace-center')) {
        centerCol.classList.add('agy-workspace-center');
        let cur = centerCol;
        while (cur && cur !== document.body) {
            if (cur !== leftCol && cur !== rightCol) {
                cur.style.removeProperty('backdrop-filter');
                cur.style.removeProperty('-webkit-backdrop-filter');
            }
            cur = cur.parentElement;
        }
    }

    const ensureLayer = (col, id) => {
        if (!col) return;
        let el = document.getElementById(id);
        if (!el || el.parentElement !== col) {
            if (!el) {
                el = document.createElement('div');
                el.id = id;
            }
            col.style.position = 'relative';
            col.insertBefore(el, col.firstChild);
        }
    };

    ensureLayer(leftCol, 'agy-bg-left');
    ensureLayer(centerCol, 'agy-bg-center');
    if (rightCol) ensureLayer(rightCol, 'agy-bg-right');

    mountTrigger();
    return true;
}

window.__agy_themer_openSidecarPanel = openSidecarPanel;
window.__agy_themer_closeSidecarPanel = closeSidecarPanel;

syncHostThemeClasses();

bindGlobalListeners();
const existingTrigger = document.getElementById('agy-themer-trigger');
if (existingTrigger) delete existingTrigger.dataset.agyVersion;
document.getElementById('agy-themer-popover')?.remove();
const mounted = mountLayers();
ensurePopover();
syncPopoverControls();
updateMasterUI(currentConfig.enabled, false);

if (window.__agy_theme_interval) clearInterval(window.__agy_theme_interval);
window.__agy_theme_interval = setInterval(mountLayers, 2000);

if (window.__agy_theme_observer) {
    try { window.__agy_theme_observer.disconnect(); } catch {}
}
if (window.MutationObserver) {
    let debounceTimer = null;
    const observer = new MutationObserver(() => {
        if (debounceTimer) return;
        debounceTimer = setTimeout(() => {
            debounceTimer = null;
            mountLayers();
        }, 150);
    });
    const targetNode = document.body || document.documentElement;
    if (targetNode) observer.observe(targetNode, { childList: true, subtree: true });
    window.__agy_theme_observer = observer;
}
window.__agy_theme_watcher = true;

const rootPanes = document.querySelectorAll('div.relative.flex.w-full.h-full.outline-none');
const hasLeftBg = !!document.getElementById('agy-bg-left');
const hasCenterBg = !!document.getElementById('agy-bg-center');
const hasRightBg = !!document.getElementById('agy-bg-right');

return JSON.stringify({
    mounted: mounted && hasLeftBg && hasCenterBg,
    panesCount: rootPanes.length,
    hasRightBg,
    hash: BOOT.hash,
    title: document.title,
    url: location.href
});
