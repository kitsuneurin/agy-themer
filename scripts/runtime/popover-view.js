const POPOVER_VERSION = 'v13';

const PRESETS = {
    default: { left: 92, center: 95, centerWp: 35, right: 88, blur: 28 },
    vivid: { left: 100, center: 100, centerWp: 55, right: 98, blur: 20 },
    focus: { left: 35, center: 30, centerWp: 20, right: 40, blur: 32 }
};

function persistLocalPrefs() {
    try {
        const lightCopy = { ...currentConfig };
        delete lightCopy.customWpUri;
        localStorage.setItem('agy_themer_v6_config', JSON.stringify(lightCopy));
    } catch {}
}

function pushConfigToSidecar() {
    syncToSidecars('AGY_THEME_HOST_CONFIG_UPDATE', {
        enabled: currentConfig.enabled,
        leftEnabled: currentConfig.leftEnabled,
        centerEnabled: currentConfig.centerEnabled,
        rightEnabled: currentConfig.rightEnabled,
        acrylicEnabled: currentConfig.acrylicEnabled,
        centerMode: currentConfig.centerMode,
        centerWallpaper: currentConfig.centerWallpaper === 'custom' ? undefined : currentConfig.centerWallpaper,
        currentTheme: currentConfig.currentTheme,
        leftOpacity: Number((currentConfig.leftVal / 100).toFixed(2)),
        centerOpacity: Number((currentConfig.centerCutoutVal / 100).toFixed(2)),
        centerWallpaperOpacity: Number((currentConfig.centerWpVal / 100).toFixed(2)),
        rightOpacity: Number((currentConfig.rightVal / 100).toFixed(2)),
        acrylicBlur: currentConfig.blurVal
    });
}

function positionPopover(popover, triggerBtn) {
    if (!popover || !triggerBtn) return;
    const r = triggerBtn.getBoundingClientRect();
    const winH = window.innerHeight;
    const winW = window.innerWidth;
    const leftVal = Math.min(winW - 342, Math.max(16, Math.round(r.right - 326)));
    popover.style.left = leftVal + 'px';

    if (r.top < winH * 0.5) {
        const topVal = Math.max(36, Math.min(winH - 120, Math.round(r.bottom + 8)));
        popover.style.top = topVal + 'px';
        popover.style.bottom = 'auto';
    } else {
        const bottomVal = Math.max(36, Math.min(winH - 120, Math.round(winH - r.top + 8)));
        popover.style.bottom = bottomVal + 'px';
        popover.style.top = 'auto';
    }
}

function applyThemeChoice(themeName) {
    currentConfig.currentTheme = themeName;
    const isDark = themeName === 'antigravity-acrylic-dark.css';

    const tokenCss = isDark ? BOOT.darkTokensCss : BOOT.lightTokensCss;
    if (tokenCss && BOOT.baseLayerCss) {
        const nextCss = tokenCss + '\n' + BOOT.baseLayerCss;
        const nextHash = BOOT.hash + ':' + themeName;
        BOOT.css = nextCss;
        BOOT.hash = nextHash;
        const styleEl = document.getElementById('agy-custom-theme');
        if (styleEl) {
            styleEl.textContent = nextCss;
            styleEl.dataset.agyHash = nextHash;
        }
    }

    if (typeof syncHostThemeClasses === 'function') {
        syncHostThemeClasses();
    } else {
        document.documentElement.classList.toggle('agy-dark-theme', isDark);
    }

    document.querySelectorAll('#agy-themer-popover .agy-theme-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.theme === themeName);
    });
}

function syncPopoverControls() {
    const popover = document.getElementById('agy-themer-popover');
    if (!popover) return;

    const setChecked = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.checked = Boolean(val);
    };
    const setRange = (id, labelId, val, unit) => {
        const el = document.getElementById(id);
        const lbl = document.getElementById(labelId);
        if (el) el.value = val;
        if (lbl) lbl.textContent = val + unit;
    };

    setChecked('agy-switch-master', currentConfig.enabled);
    setChecked('agy-switch-sidecar-panel', currentConfig.sidecarOpen);
    setChecked('agy-switch-left', currentConfig.leftEnabled);
    setChecked('agy-switch-center', currentConfig.centerEnabled);
    setChecked('agy-switch-right', currentConfig.rightEnabled);
    setChecked('agy-switch-acrylic', currentConfig.acrylicEnabled);

    setRange('agy-range-left', 'agy-val-left', currentConfig.leftVal, '%');
    setRange('agy-range-right', 'agy-val-right', currentConfig.rightVal, '%');
    setRange('agy-range-center', 'agy-val-center', currentConfig.centerCutoutVal, '%');
    setRange('agy-range-center-wp', 'agy-val-center-wp', currentConfig.centerWpVal, '%');
    setRange('agy-range-blur', 'agy-val-blur', currentConfig.blurVal, 'px');

    popover.querySelectorAll('.agy-theme-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.theme === currentConfig.currentTheme);
    });
}

function ensurePopover() {
    let popover = document.getElementById('agy-themer-popover');
    if (popover && popover.getAttribute('data-version') !== POPOVER_VERSION) {
        popover.remove();
        popover = null;
    }
    if (popover) return popover;

    popover = document.createElement('div');
    popover.id = 'agy-themer-popover';
    popover.setAttribute('data-version', POPOVER_VERSION);
    popover.innerHTML = `
        <div class="agy-pop-header">
            <span class="agy-pop-title">美化总控设置</span>
            <button class="agy-pop-close" id="agy-pop-close">✕</button>
        </div>

        <div class="agy-switches-card">
            <div class="agy-switch-row agy-master-row">
                <div class="agy-switch-text-group">
                    <span class="agy-switch-title">美化总开关</span>
                    <span class="agy-switch-subtitle" id="agy-master-status">${currentConfig.enabled ? '已生效' : '原生模式'}</span>
                </div>
                <label class="agy-toggle">
                    <input type="checkbox" id="agy-switch-master">
                    <span class="agy-toggle-slider"></span>
                </label>
            </div>
            <div class="agy-switch-hr"></div>
            <div class="agy-switch-row">
                <div class="agy-switch-text-group">
                    <span class="agy-switch-title">侧边栏控制中心</span>
                    <button id="agy-btn-open-sidecar" class="agy-pill-link" title="在右侧常驻展开控制中心">进入详细设置 ↗</button>
                </div>
                <label class="agy-toggle agy-toggle-sm">
                    <input type="checkbox" id="agy-switch-sidecar-panel">
                    <span class="agy-toggle-slider"></span>
                </label>
            </div>
        </div>

        <div class="agy-segment-row">
            <span class="agy-segment-title">界面风格</span>
            <div class="agy-segment-group">
                <button class="agy-seg-btn agy-theme-chip" data-theme="antigravity-acrylic-light.css">浅白透亮</button>
                <button class="agy-seg-btn agy-theme-chip" data-theme="antigravity-acrylic-dark.css">深邃暗夜</button>
            </div>
        </div>

        <div class="agy-pop-group">
            <div class="agy-pop-item">
                <div class="agy-pop-label-row">
                    <span>左栏 · 捧书猫娘 (立绘)</span>
                    <div class="agy-pop-right-ctrl">
                        <span class="agy-pop-val" id="agy-val-left">${currentConfig.leftVal}%</span>
                        <label class="agy-toggle agy-toggle-sm" title="独立开关左栏立绘">
                            <input type="checkbox" id="agy-switch-left">
                            <span class="agy-toggle-slider"></span>
                        </label>
                    </div>
                </div>
                <input type="range" class="agy-pop-slider" id="agy-range-left" min="10" max="100" value="${currentConfig.leftVal}">
            </div>
            <div class="agy-pop-item">
                <div class="agy-pop-label-row">
                    <span>右栏 · 全身立绘 (立绘)</span>
                    <div class="agy-pop-right-ctrl">
                        <span class="agy-pop-val" id="agy-val-right">${currentConfig.rightVal}%</span>
                        <label class="agy-toggle agy-toggle-sm" title="独立开关右栏立绘">
                            <input type="checkbox" id="agy-switch-right">
                            <span class="agy-toggle-slider"></span>
                        </label>
                    </div>
                </div>
                <input type="range" class="agy-pop-slider" id="agy-range-right" min="10" max="100" value="${currentConfig.rightVal}">
            </div>
        </div>

        <div class="agy-segment-row">
            <div class="agy-pop-right-ctrl" style="padding-left: 6px;">
                <span class="agy-segment-title" style="padding-left: 2px;">主页视觉</span>
                <label class="agy-toggle agy-toggle-sm" title="独立开关主页中栏背景">
                    <input type="checkbox" id="agy-switch-center">
                    <span class="agy-toggle-slider"></span>
                </label>
            </div>
            <div class="agy-segment-group">
                <button class="agy-seg-btn" id="agy-seg-cutout">半身立绘</button>
                <button class="agy-seg-btn" id="agy-seg-wallpaper">全背景图</button>
            </div>
        </div>

        <div class="agy-pop-group" id="agy-sec-cutout">
            <div class="agy-pop-item">
                <div class="agy-pop-label-row">
                    <span>主页 · 溶图半身立绘</span>
                    <span class="agy-pop-val" id="agy-val-center">${currentConfig.centerCutoutVal}%</span>
                </div>
                <input type="range" class="agy-pop-slider" id="agy-range-center" min="10" max="100" value="${currentConfig.centerCutoutVal}">
            </div>
        </div>

        <div id="agy-sec-wallpaper" style="display: none;">
            <div class="agy-wp-selector-box">
                <div class="agy-wp-preset-row">
                    <button class="agy-wp-chip" data-wpid="wallpaper.png">星空大壁纸</button>
                    <button class="agy-wp-chip" data-wpid="preview_white_blend.jpg">柔光雅致</button>
                    <button class="agy-wp-chip" id="agy-wp-chip-custom" style="display:none;">自定义大图</button>
                </div>
                <div class="agy-drop-zone" id="agy-drop-zone" title="如需交互式裁切构图，推荐点击上方「进入详细设置 ↗」">
                    <span>📁 拖入图片更换壁纸 (或点击选择)</span>
                    <input type="file" id="agy-file-input" accept="image/*" style="display: none;">
                </div>
            </div>
            <div class="agy-pop-group">
                <div class="agy-pop-item">
                    <div class="agy-pop-label-row">
                        <span>主页 · 全背景图浓度</span>
                        <span class="agy-pop-val" id="agy-val-center-wp">${currentConfig.centerWpVal}%</span>
                    </div>
                    <input type="range" class="agy-pop-slider" id="agy-range-center-wp" min="10" max="100" value="${currentConfig.centerWpVal}">
                </div>
            </div>
        </div>

        <div class="agy-pop-group">
            <div class="agy-pop-item">
                <div class="agy-pop-label-row">
                    <span>毛玻璃模糊强度</span>
                    <div class="agy-pop-right-ctrl">
                        <span class="agy-pop-val" id="agy-val-blur">${currentConfig.blurVal}px</span>
                        <label class="agy-toggle agy-toggle-sm" title="独立开关两侧毛玻璃效果">
                            <input type="checkbox" id="agy-switch-acrylic">
                            <span class="agy-toggle-slider"></span>
                        </label>
                    </div>
                </div>
                <input type="range" class="agy-pop-slider" id="agy-range-blur" min="0" max="40" value="${currentConfig.blurVal}">
            </div>
        </div>

        <div class="agy-pop-presets">
            <button class="agy-pop-preset-btn" data-preset="default">默认透亮</button>
            <button class="agy-pop-preset-btn" data-preset="vivid">高清鲜明</button>
            <button class="agy-pop-preset-btn" data-preset="focus">专注暗色</button>
        </div>

        <button class="agy-pop-save-btn" id="agy-pop-save">⚡ 即时生效并同步</button>
    `;
    document.body.appendChild(popover);

    const switchMaster = document.getElementById('agy-switch-master');
    const switchSidecarPanel = document.getElementById('agy-switch-sidecar-panel');
    const btnOpenSidecar = document.getElementById('agy-btn-open-sidecar');
    const switchLeft = document.getElementById('agy-switch-left');
    const switchCenter = document.getElementById('agy-switch-center');
    const switchRight = document.getElementById('agy-switch-right');
    const switchAcrylic = document.getElementById('agy-switch-acrylic');
    const rangeLeft = document.getElementById('agy-range-left');
    const rangeRight = document.getElementById('agy-range-right');
    const rangeCenter = document.getElementById('agy-range-center');
    const rangeCenterWp = document.getElementById('agy-range-center-wp');
    const rangeBlur = document.getElementById('agy-range-blur');
    const dropZone = document.getElementById('agy-drop-zone');
    const fileInput = document.getElementById('agy-file-input');
    const chipCustom = document.getElementById('agy-wp-chip-custom');

    function updateFromSliders(commit = false) {
        currentConfig.leftVal = parseInt(rangeLeft.value, 10);
        currentConfig.rightVal = parseInt(rangeRight.value, 10);
        currentConfig.centerCutoutVal = parseInt(rangeCenter.value, 10);
        currentConfig.centerWpVal = parseInt(rangeCenterWp.value, 10);
        currentConfig.blurVal = parseInt(rangeBlur.value, 10);
        syncPopoverControls();
        applyVisualVariables();
        applyVisualMode();
        if (commit) {
            persistLocalPrefs();
            pushConfigToSidecar();
        }
    }

    switchMaster.onchange = () => {
        updateMasterUI(switchMaster.checked, true);
        pushConfigToSidecar();
    };

    const bindSubSwitch = (el, key) => {
        if (!el) return;
        el.onchange = () => {
            currentConfig[key] = el.checked;
            applySubToggles(true, true);
            pushConfigToSidecar();
        };
    };
    bindSubSwitch(switchLeft, 'leftEnabled');
    bindSubSwitch(switchCenter, 'centerEnabled');
    bindSubSwitch(switchRight, 'rightEnabled');
    bindSubSwitch(switchAcrylic, 'acrylicEnabled');

    btnOpenSidecar.onclick = (e) => {
        e.stopPropagation();
        openSidecarPanel();
        popover.classList.remove('open');
        document.getElementById('agy-themer-trigger')?.classList.remove('active');
    };

    switchSidecarPanel.onchange = () => {
        if (switchSidecarPanel.checked) openSidecarPanel();
        else closeSidecarPanel();
    };

    popover.querySelectorAll('.agy-theme-chip').forEach(chip => {
        chip.onclick = () => {
            applyThemeChoice(chip.dataset.theme);
            persistLocalPrefs();
            pushConfigToSidecar();
        };
    });

    document.getElementById('agy-seg-cutout').onclick = () => {
        currentConfig.centerMode = 'cutout';
        applyVisualMode();
        persistLocalPrefs();
        pushConfigToSidecar();
    };
    document.getElementById('agy-seg-wallpaper').onclick = () => {
        currentConfig.centerMode = 'wallpaper';
        applyVisualMode();
        persistLocalPrefs();
        pushConfigToSidecar();
    };

    popover.querySelectorAll('.agy-wp-chip[data-wpid]').forEach(chip => {
        chip.onclick = () => {
            currentConfig.centerWallpaper = chip.dataset.wpid;
            applyVisualMode();
            persistLocalPrefs();
            pushConfigToSidecar();
        };
    });

    function handleImageFile(file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            currentConfig.customWpUri = "url('" + ev.target.result + "')";
            currentConfig.centerWallpaper = 'custom';
            chipCustom.style.display = 'inline-block';
            chipCustom.dataset.wpid = 'custom';
            chipCustom.onclick = () => {
                currentConfig.centerWallpaper = 'custom';
                applyVisualMode();
            };
            dropZone.querySelector('span').textContent = '✅ 已载入: ' + file.name.substring(0, 16);
            applyVisualMode();
        };
        reader.readAsDataURL(file);
    }

    dropZone.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) handleImageFile(file);
    };
    dropZone.ondragover = (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    };
    dropZone.ondragleave = () => dropZone.classList.remove('dragover');
    dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) handleImageFile(file);
    };

    [rangeLeft, rangeRight, rangeCenter, rangeCenterWp, rangeBlur].forEach(r => {
        r.oninput = () => updateFromSliders(false);
        r.onchange = () => updateFromSliders(true);
    });

    popover.querySelectorAll('.agy-pop-preset-btn').forEach(pBtn => {
        pBtn.onclick = () => {
            const p = PRESETS[pBtn.dataset.preset];
            if (!p) return;
            rangeLeft.value = p.left;
            rangeCenter.value = p.center;
            rangeCenterWp.value = p.centerWp;
            rangeRight.value = p.right;
            rangeBlur.value = p.blur;
            updateFromSliders(true);
        };
    });

    document.getElementById('agy-pop-save').onclick = () => {
        const saveBtn = document.getElementById('agy-pop-save');
        persistLocalPrefs();
        pushConfigToSidecar();
        saveBtn.textContent = '✨ 已实时生效并同步';
        setTimeout(() => {
            saveBtn.textContent = '⚡ 即时生效并同步';
            popover.classList.remove('open');
            document.getElementById('agy-themer-trigger')?.classList.remove('active');
        }, 550);
    };

    document.getElementById('agy-pop-close').onclick = (e) => {
        e.stopPropagation();
        popover.classList.remove('open');
        document.getElementById('agy-themer-trigger')?.classList.remove('active');
    };

    popover.onclick = (e) => e.stopPropagation();
    syncPopoverControls();
    return popover;
}
