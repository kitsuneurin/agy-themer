document.addEventListener('DOMContentLoaded', async () => {
  // 1. 同步宿主浅色/深色模式
  try {
    if (window.parent && window.parent !== window) {
      const pDoc = window.parent.document;
      const isDark = pDoc.documentElement.classList.contains('dark') || pDoc.body.classList.contains('dark');
      document.documentElement.classList.toggle('dark', isDark);
    }
  } catch (e) { }

  // 2. DOM 元素引用
  const leftRange = document.getElementById('leftRange');
  const centerRange = document.getElementById('centerRange');
  const centerWpRange = document.getElementById('centerWpRange');
  const rightRange = document.getElementById('rightRange');
  const blurRange = document.getElementById('blurRange');

  const leftVal = document.getElementById('leftVal');
  const centerVal = document.getElementById('centerVal');
  const centerWpVal = document.getElementById('centerWpVal');
  const rightVal = document.getElementById('rightVal');
  const blurVal = document.getElementById('blurVal');

  const segBtnCutout = document.getElementById('segBtnCutout');
  const segBtnWallpaper = document.getElementById('segBtnWallpaper');
  const modeCutoutSection = document.getElementById('modeCutoutSection');
  const modeWallpaperSection = document.getElementById('modeWallpaperSection');

  const themeBtnLight = document.getElementById('themeBtnLight');
  const themeBtnDark = document.getElementById('themeBtnDark');
  const sidecarToggle = document.getElementById('sidecarToggle');
  const sidecarDesc = document.getElementById('sidecarDesc');
  const btnCloseSidecar = document.getElementById('btnCloseSidecar');
  const sidecarMasterToggle = document.getElementById('sidecarMasterToggle');
  const masterDesc = document.getElementById('masterDesc');
  const toggleLeftEnabled = document.getElementById('toggleLeftEnabled');
  const toggleCenterEnabled = document.getElementById('toggleCenterEnabled');
  const toggleRightEnabled = document.getElementById('toggleRightEnabled');
  const toggleAcrylicEnabled = document.getElementById('toggleAcrylicEnabled');
  const btnApply = document.getElementById('btnApply');
  const btnReset = document.getElementById('btnReset');
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');

  function applyThemeUI(themeFile) {
    const chosen = themeFile || 'antigravity-acrylic-light.css';
    currentConfig.currentTheme = chosen;
    const isDark = chosen === 'antigravity-acrylic-dark.css';
    themeBtnLight?.classList.toggle('active', !isDark);
    themeBtnDark?.classList.toggle('active', isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }

  function updateMasterDesc(enabled) {
    if (!masterDesc) return;
    if (enabled) {
      masterDesc.textContent = '已生效：三栏立绘与透亮毛玻璃视觉正常呈现';
      masterDesc.style.color = '#10b981';
    } else {
      masterDesc.textContent = '原生模式：100% 还原 Antigravity 原厂默认纯净白界面';
      masterDesc.style.color = 'var(--text-muted)';
    }
  }

  function applySubToggleStates() {
    if (toggleLeftEnabled) toggleLeftEnabled.checked = currentConfig.leftEnabled !== false;
    if (toggleCenterEnabled) toggleCenterEnabled.checked = currentConfig.centerEnabled !== false;
    if (toggleRightEnabled) toggleRightEnabled.checked = currentConfig.rightEnabled !== false;
    if (toggleAcrylicEnabled) toggleAcrylicEnabled.checked = currentConfig.acrylicEnabled !== false;

    if (leftRange) { leftRange.disabled = currentConfig.leftEnabled === false; leftRange.style.opacity = currentConfig.leftEnabled === false ? '0.45' : '1'; }
    if (rightRange) { rightRange.disabled = currentConfig.rightEnabled === false; rightRange.style.opacity = currentConfig.rightEnabled === false ? '0.45' : '1'; }
    if (centerRange) { centerRange.disabled = currentConfig.centerEnabled === false; centerRange.style.opacity = currentConfig.centerEnabled === false ? '0.45' : '1'; }
    if (centerWpRange) { centerWpRange.disabled = currentConfig.centerEnabled === false; centerWpRange.style.opacity = currentConfig.centerEnabled === false ? '0.45' : '1'; }
    if (blurRange) { blurRange.disabled = currentConfig.acrylicEnabled === false; blurRange.style.opacity = currentConfig.acrylicEnabled === false ? '0.45' : '1'; }
  }

  async function handleSubToggleChange() {
    currentConfig.leftEnabled = toggleLeftEnabled ? toggleLeftEnabled.checked : true;
    currentConfig.centerEnabled = toggleCenterEnabled ? toggleCenterEnabled.checked : true;
    currentConfig.rightEnabled = toggleRightEnabled ? toggleRightEnabled.checked : true;
    currentConfig.acrylicEnabled = toggleAcrylicEnabled ? toggleAcrylicEnabled.checked : true;
    applySubToggleStates();

    const subPayload = {
      leftEnabled: currentConfig.leftEnabled,
      centerEnabled: currentConfig.centerEnabled,
      rightEnabled: currentConfig.rightEnabled,
      acrylicEnabled: currentConfig.acrylicEnabled
    };
    window.parent.postMessage({ type: 'AGY_THEME_TOGGLE_SUB', payload: subPayload }, '*');
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subPayload)
      });
    } catch (e) {}
  }

  if (toggleLeftEnabled) toggleLeftEnabled.addEventListener('change', handleSubToggleChange);
  if (toggleCenterEnabled) toggleCenterEnabled.addEventListener('change', handleSubToggleChange);
  if (toggleRightEnabled) toggleRightEnabled.addEventListener('change', handleSubToggleChange);
  if (toggleAcrylicEnabled) toggleAcrylicEnabled.addEventListener('change', handleSubToggleChange);

  // 关闭面板 / 返回侧边工作区 (Review / Terminal)
  if (btnCloseSidecar) {
    btnCloseSidecar.addEventListener('click', () => {
      window.parent.postMessage({ type: 'AGY_THEME_CLOSE_SIDECAR' }, '*');
    });
  }

  // 美化总开关
  if (sidecarMasterToggle) {
    sidecarMasterToggle.addEventListener('change', async () => {
      const enabled = sidecarMasterToggle.checked;
      updateMasterDesc(enabled);
      window.parent.postMessage({ type: 'AGY_THEME_TOGGLE_MASTER', payload: { enabled } }, '*');
      try {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled })
        });
      } catch(e) {}
      showToast(enabled ? '美化已启用并生效' : '已还原为反重力原生纯净界面');
    });
  }

  // 接收来自宿主窗口的同步消息
  window.addEventListener('message', async (event) => {
    if (!event.data || typeof event.data !== 'object') return;
    const { type, payload } = event.data;
    if (type === 'AGY_THEME_SYNC_STATE' && payload) {
      if (typeof payload.enabled === 'boolean' && sidecarMasterToggle) {
        sidecarMasterToggle.checked = payload.enabled;
        updateMasterDesc(payload.enabled);
      }
      if (typeof payload.leftEnabled === 'boolean') currentConfig.leftEnabled = payload.leftEnabled;
      if (typeof payload.centerEnabled === 'boolean') currentConfig.centerEnabled = payload.centerEnabled;
      if (typeof payload.rightEnabled === 'boolean') currentConfig.rightEnabled = payload.rightEnabled;
      if (typeof payload.acrylicEnabled === 'boolean') currentConfig.acrylicEnabled = payload.acrylicEnabled;
      applySubToggleStates();
    } else if (type === 'AGY_THEME_HOST_CONFIG_UPDATE' && payload && typeof payload === 'object') {
      const clean = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined));
      currentConfig = Object.assign(currentConfig, clean);
      if (typeof clean.enabled === 'boolean' && sidecarMasterToggle) {
        sidecarMasterToggle.checked = clean.enabled;
        updateMasterDesc(clean.enabled);
      }
      if (clean.leftOpacity !== undefined) leftRange.value = Math.round(clean.leftOpacity * 100);
      if (clean.centerOpacity !== undefined) centerRange.value = Math.round(clean.centerOpacity * 100);
      if (clean.centerWallpaperOpacity !== undefined) centerWpRange.value = Math.round(clean.centerWallpaperOpacity * 100);
      if (clean.rightOpacity !== undefined) rightRange.value = Math.round(clean.rightOpacity * 100);
      if (clean.acrylicBlur !== undefined) blurRange.value = clean.acrylicBlur;
      updateSliderLabels();
      if (clean.centerMode) applyModeUI(clean.centerMode);
      if (clean.currentTheme) applyThemeUI(clean.currentTheme);
      applySubToggleStates();
      try {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(clean)
        });
      } catch {}
    }
  });

  // 裁切器相关
  const cropperModal = document.getElementById('cropperModal');
  const btnCloseCropper = document.getElementById('btnCloseCropper');
  const btnCancelCrop = document.getElementById('btnCancelCrop');
  const btnConfirmCrop = document.getElementById('btnConfirmCrop');
  const cropCanvas = document.getElementById('cropCanvas');
  const cropCtx = cropCanvas.getContext('2d');
  const cropTriggerZone = document.getElementById('cropTriggerZone');
  const wpFileInput = document.getElementById('wpFileInput');
  const zoomRange = document.getElementById('zoomRange');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const btnZoomReset = document.getElementById('btnZoomReset');
  const chipCustomWp = document.getElementById('chipCustomWp');

  let currentConfig = {
    enabled: true,
    sidecarEnabled: true,
    leftEnabled: true,
    centerEnabled: true,
    rightEnabled: true,
    acrylicEnabled: true,
    centerMode: 'cutout',
    centerWallpaper: 'wallpaper.png',
    leftOpacity: 0.92,
    centerOpacity: 0.95,
    rightOpacity: 0.88,
    centerWallpaperOpacity: 0.35,
    acrylicBlur: 28,
    wallpapers: {
      left: 'wallpaper-left.png',
      center: 'wallpaper-center.png',
      right: 'wallpaper-right.png'
    }
  };

  function showToast(msg, isError = false) {
    toastMsg.textContent = msg;
    toast.style.borderColor = isError ? '#ef4444' : '#10b981';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  }

  function updateSliderLabels() {
    leftVal.textContent = `${leftRange.value}%`;
    centerVal.textContent = `${centerRange.value}%`;
    centerWpVal.textContent = `${centerWpRange.value}%`;
    rightVal.textContent = `${rightRange.value}%`;
    blurVal.textContent = `${blurRange.value}px`;
  }

  leftRange.addEventListener('input', updateSliderLabels);
  centerRange.addEventListener('input', updateSliderLabels);
  centerWpRange.addEventListener('input', updateSliderLabels);
  rightRange.addEventListener('input', updateSliderLabels);
  blurRange.addEventListener('input', updateSliderLabels);

  function applyModeUI(mode) {
    currentConfig.centerMode = mode;
    if (mode === 'wallpaper') {
      segBtnWallpaper.classList.add('active');
      segBtnCutout.classList.remove('active');
      modeWallpaperSection.style.display = 'block';
      modeCutoutSection.style.display = 'none';
    } else {
      segBtnCutout.classList.add('active');
      segBtnWallpaper.classList.remove('active');
      modeCutoutSection.style.display = 'block';
      modeWallpaperSection.style.display = 'none';
    }
    // 同步壁纸芯片选中态
    document.querySelectorAll('.wp-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.wp === currentConfig.centerWallpaper);
    });
  }

  // 3. 读取初始配置
  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      const cfg = await res.json();
      currentConfig = Object.assign(currentConfig, cfg);

      leftRange.value = Math.round((cfg.leftOpacity ?? 0.92) * 100);
      centerRange.value = Math.round((cfg.centerOpacity ?? 0.95) * 100);
      centerWpRange.value = Math.round((cfg.centerWallpaperOpacity ?? 0.35) * 100);
      rightRange.value = Math.round((cfg.rightOpacity ?? 0.88) * 100);
      blurRange.value = cfg.acrylicBlur ?? 28;
      updateSliderLabels();

      applyModeUI(cfg.centerMode || 'cutout');
      applyThemeUI(cfg.currentTheme || 'antigravity-acrylic-light.css');

      if (typeof cfg.enabled === 'boolean' && sidecarMasterToggle) {
        sidecarMasterToggle.checked = cfg.enabled;
        updateMasterDesc(cfg.enabled);
      }

      applySubToggleStates();

      if (typeof cfg.sidecarEnabled === 'boolean' && sidecarToggle) {
        sidecarToggle.checked = cfg.sidecarEnabled;
        updateSidecarDesc(cfg.sidecarEnabled);
      }
    }
  } catch (e) {
    console.warn('[Themer:Sidecar] 读取配置失败:', e);
  }

  function updateSidecarDesc(enabled) {
    if (!sidecarDesc) return;
    if (enabled) {
      sidecarDesc.textContent = '已开启：随反重力自启侧边栏，支持常驻调参';
      sidecarDesc.style.color = '#10b981';
    } else {
      sidecarDesc.textContent = '已关闭：仅在对话交互中可用，重启后侧边栏不自动加载';
      sidecarDesc.style.color = 'var(--text-muted)';
    }
  }

  // 4. 三角色立绘替换与恢复
  const posNames = { left: '左栏 · 捧书猫娘', center: '中栏 · 溶图半身', right: '右栏 · 全身立绘' };

  ['left', 'center', 'right'].forEach(pos => {
    const capitalized = pos.charAt(0).toUpperCase() + pos.slice(1);
    const fileInput = document.getElementById(`fileInput${capitalized}`);
    const card = document.getElementById(`card${capitalized}`);
    const thumb = document.getElementById(`thumb${capitalized}`);

    // 点击更换立绘
    card?.querySelector('.btn-replace')?.addEventListener('click', () => {
      fileInput?.click();
    });

    // 选择文件
    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) await uploadCharacter(pos, file, thumb);
    });

    // 拖拽支持
    card?.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.style.borderColor = '#6366f1';
    });
    card?.addEventListener('dragleave', () => {
      card.style.borderColor = '';
    });
    card?.addEventListener('drop', async (e) => {
      e.preventDefault();
      card.style.borderColor = '';
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        await uploadCharacter(pos, file, thumb);
      }
    });

    // 点击恢复默认
    card?.querySelector('.btn-reset')?.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/reset-character', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pos })
        });
        const d = await res.json();
        if (d.success) {
          thumb.src = `/api/wallpaper?pos=${pos}&t=${Date.now()}`;
          showToast(`已恢复 ${posNames[pos]} 为官方默认立绘！`);
        }
      } catch (err) {
        showToast('恢复默认立绘失败: ' + err.message, true);
      }
    });
  });

  async function uploadCharacter(pos, file, thumbEl) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target.result;
      try {
        showToast(`正在注入 ${posNames[pos]}...`);
        const res = await fetch('/api/replace-character', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pos, dataUrl })
        });
        const d = await res.json();
        if (d.success) {
          thumbEl.src = dataUrl;
          showToast(`✨ ${posNames[pos]} 立绘替换成功！`);
        } else {
          showToast('替换失败: ' + (d.error || '未知错误'), true);
        }
      } catch (err) {
        showToast('上传失败: ' + err.message, true);
      }
    };
    reader.readAsDataURL(file);
  }

  // 5. 主工作区模式切换
  segBtnCutout.addEventListener('click', async () => {
    applyModeUI('cutout');
    await saveAndApply();
  });

  segBtnWallpaper.addEventListener('click', async () => {
    applyModeUI('wallpaper');
    await saveAndApply();
  });

  // 预设壁纸芯片点击
  document.querySelectorAll('.wp-chip[data-wp]').forEach(chip => {
    chip.addEventListener('click', async () => {
      currentConfig.centerWallpaper = chip.dataset.wp;
      applyModeUI('wallpaper');
      await saveAndApply();
    });
  });

  // 6. 交互式 Canvas 图片裁切引擎
  let cropImg = new Image();
  let cropState = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    ratio: 16 / 9 // 宽/高
  };

  cropTriggerZone.addEventListener('click', () => wpFileInput.click());

  wpFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        cropImg = new Image();
        cropImg.onload = () => {
          openCropper();
        };
        cropImg.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

  function openCropper() {
    cropperModal.classList.add('open');
    cropState.scale = 1;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    zoomRange.value = 1;
    renderCropCanvas();
  }

  function closeCropper() {
    cropperModal.classList.remove('open');
    wpFileInput.value = '';
  }

  btnCloseCropper.addEventListener('click', closeCropper);
  btnCancelCrop.addEventListener('click', closeCropper);

  // 比例切换
  document.querySelectorAll('.ratio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const r = btn.dataset.ratio;
      if (r === '16:9') cropState.ratio = 16 / 9;
      else if (r === '16:10') cropState.ratio = 16 / 10;
      else cropState.ratio = null; // 自由/全画幅
      renderCropCanvas();
    });
  });

  // 缩放控制
  zoomRange.addEventListener('input', () => {
    cropState.scale = parseFloat(zoomRange.value);
    renderCropCanvas();
  });
  btnZoomIn.addEventListener('click', () => {
    zoomRange.value = Math.min(3, parseFloat(zoomRange.value) + 0.15);
    cropState.scale = parseFloat(zoomRange.value);
    renderCropCanvas();
  });
  btnZoomOut.addEventListener('click', () => {
    zoomRange.value = Math.max(1, parseFloat(zoomRange.value) - 0.15);
    cropState.scale = parseFloat(zoomRange.value);
    renderCropCanvas();
  });
  btnZoomReset.addEventListener('click', () => {
    zoomRange.value = 1;
    cropState.scale = 1;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    renderCropCanvas();
  });

  // 拖动平移
  cropCanvas.addEventListener('mousedown', (e) => {
    cropState.isDragging = true;
    cropState.dragStartX = e.clientX - cropState.offsetX;
    cropState.dragStartY = e.clientY - cropState.offsetY;
  });
  window.addEventListener('mousemove', (e) => {
    if (!cropState.isDragging) return;
    cropState.offsetX = e.clientX - cropState.dragStartX;
    cropState.offsetY = e.clientY - cropState.dragStartY;
    renderCropCanvas();
  });
  window.addEventListener('mouseup', () => {
    cropState.isDragging = false;
  });

  function renderCropCanvas() {
    if (!cropImg.width || !cropImg.height) return;
    const cw = (cropCanvas.width = 390);
    const ch = (cropCanvas.height = 200);

    cropCtx.clearRect(0, 0, cw, ch);
    cropCtx.fillStyle = '#0f172a';
    cropCtx.fillRect(0, 0, cw, ch);

    // 计算裁切框区域 (居中)
    let boxW, boxH;
    if (cropState.ratio) {
      if (cw / ch > cropState.ratio) {
        boxH = ch - 24;
        boxW = boxH * cropState.ratio;
      } else {
        boxW = cw - 24;
        boxH = boxW / cropState.ratio;
      }
    } else {
      boxW = cw - 24;
      boxH = ch - 24;
    }
    const boxX = (cw - boxW) / 2;
    const boxY = (ch - boxH) / 2;

    // 绘制图片 (包含缩放与平移)
    cropCtx.save();
    // 裁剪只在当前画布展示
    const baseScale = Math.max(boxW / cropImg.width, boxH / cropImg.height);
    const drawW = cropImg.width * baseScale * cropState.scale;
    const drawH = cropImg.height * baseScale * cropState.scale;
    const drawX = (cw - drawW) / 2 + cropState.offsetX;
    const drawY = (ch - drawH) / 2 + cropState.offsetY;

    cropCtx.drawImage(cropImg, drawX, drawY, drawW, drawH);

    // 绘制暗色半透明遮罩
    cropCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    // 上
    cropCtx.fillRect(0, 0, cw, boxY);
    // 下
    cropCtx.fillRect(0, boxY + boxH, cw, ch - (boxY + boxH));
    // 左
    cropCtx.fillRect(0, boxY, boxX, boxH);
    // 右
    cropCtx.fillRect(boxX + boxW, boxY, cw - (boxX + boxW), boxH);

    // 绘制裁切边框
    cropCtx.strokeStyle = '#6366f1';
    cropCtx.lineWidth = 2;
    cropCtx.strokeRect(boxX, boxY, boxW, boxH);

    // 绘制九宫格辅助线
    cropCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    cropCtx.lineWidth = 1;
    cropCtx.beginPath();
    cropCtx.moveTo(boxX + boxW / 3, boxY);
    cropCtx.lineTo(boxX + boxW / 3, boxY + boxH);
    cropCtx.moveTo(boxX + (boxW * 2) / 3, boxY);
    cropCtx.lineTo(boxX + (boxW * 2) / 3, boxY + boxH);
    cropCtx.moveTo(boxX, boxY + boxH / 3);
    cropCtx.lineTo(boxX + boxW, boxY + boxH / 3);
    cropCtx.moveTo(boxX, boxY + (boxH * 2) / 3);
    cropCtx.lineTo(boxX + boxW, boxY + (boxH * 2) / 3);
    cropCtx.stroke();

    cropCtx.restore();
  }

  // 确认裁切并导出
  btnConfirmCrop.addEventListener('click', async () => {
    btnConfirmCrop.disabled = true;
    btnConfirmCrop.textContent = '⏳ 正在导出...';

    try {
      const cw = 390;
      const ch = 200;
      let boxW, boxH;
      if (cropState.ratio) {
        if (cw / ch > cropState.ratio) {
          boxH = ch - 24;
          boxW = boxH * cropState.ratio;
        } else {
          boxW = cw - 24;
          boxH = boxW / cropState.ratio;
        }
      } else {
        boxW = cw - 24;
        boxH = ch - 24;
      }
      const boxX = (cw - boxW) / 2;
      const boxY = (ch - boxH) / 2;

      const baseScale = Math.max(boxW / cropImg.width, boxH / cropImg.height);
      const totalScale = baseScale * cropState.scale;
      const drawX = (cw - cropImg.width * totalScale) / 2 + cropState.offsetX;
      const drawY = (ch - cropImg.height * totalScale) / 2 + cropState.offsetY;

      // 映射到原始图片坐标
      const srcX = Math.max(0, (boxX - drawX) / totalScale);
      const srcY = Math.max(0, (boxY - drawY) / totalScale);
      const srcW = Math.min(cropImg.width - srcX, boxW / totalScale);
      const srcH = Math.min(cropImg.height - srcY, boxH / totalScale);

      // 高清离屏 Canvas (最大 1920 宽)
      const targetW = 1920;
      const targetH = Math.round((srcH / srcW) * targetW);
      const offCanvas = document.createElement('canvas');
      offCanvas.width = targetW;
      offCanvas.height = targetH;
      const offCtx = offCanvas.getContext('2d');
      offCtx.imageSmoothingQuality = 'high';
      offCtx.drawImage(cropImg, srcX, srcY, srcW, srcH, 0, 0, targetW, targetH);

      const croppedDataUrl = offCanvas.toDataURL('image/jpeg', 0.92);

      // 保存至服务器并应用
      const res = await fetch('/api/save-wallpaper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: croppedDataUrl })
      });
      const data = await res.json();
      if (data.success) {
        currentConfig.centerWallpaper = data.filename;
        currentConfig.centerMode = 'wallpaper';
        chipCustomWp.style.display = 'inline-block';
        chipCustomWp.dataset.wp = data.filename;
        applyModeUI('wallpaper');
        closeCropper();
        showToast('✨ 裁切壁纸已成功应用至主工作区！');
      } else {
        showToast('保存壁纸失败: ' + (data.error || '未知错误'), true);
      }
    } catch (err) {
      showToast('裁切过程发生异常: ' + err.message, true);
    } finally {
      btnConfirmCrop.disabled = false;
      btnConfirmCrop.textContent = '确认裁切并应用';
    }
  });

  // 7. 风格预设
  const presets = {
    default: { left: 92, center: 95, centerWp: 35, right: 88, blur: 28 },
    vivid: { left: 100, center: 100, centerWp: 55, right: 98, blur: 20 },
    focus: { left: 35, center: 30, centerWp: 20, right: 40, blur: 32 }
  };

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const p = presets[btn.dataset.preset];
      if (p) {
        leftRange.value = p.left;
        centerRange.value = p.center;
        centerWpRange.value = p.centerWp;
        rightRange.value = p.right;
        blurRange.value = p.blur;
        updateSliderLabels();
        await saveAndApply();
      }
    });
  });

  // 8. 侧边栏常驻开关
  if (sidecarToggle) {
    sidecarToggle.addEventListener('change', async () => {
      const enabled = sidecarToggle.checked;
      updateSidecarDesc(enabled);
      try {
        const res = await fetch('/api/toggle-sidecar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled })
        });
        if (res.ok) {
          showToast(enabled ? '侧边栏控制面板已常驻开启' : '侧边栏面板已折叠关闭');
        }
      } catch (e) {
        showToast('切换侧边栏状态失败', true);
      }
    });
  }

  [themeBtnLight, themeBtnDark].forEach(btn => {
    btn?.addEventListener('click', async () => {
      applyThemeUI(btn.dataset.theme);
      await saveAndApply();
    });
  });

  // 9. 统一保存并触发注入
  async function saveAndApply() {
    btnApply.disabled = true;
    btnApply.textContent = '⏳ 正在注入...';

    const payload = {
      leftEnabled: toggleLeftEnabled ? toggleLeftEnabled.checked : true,
      centerEnabled: toggleCenterEnabled ? toggleCenterEnabled.checked : true,
      rightEnabled: toggleRightEnabled ? toggleRightEnabled.checked : true,
      acrylicEnabled: toggleAcrylicEnabled ? toggleAcrylicEnabled.checked : true,
      centerMode: currentConfig.centerMode,
      centerWallpaper: currentConfig.centerWallpaper,
      currentTheme: currentConfig.currentTheme || 'antigravity-acrylic-light.css',
      leftOpacity: Number((leftRange.value / 100).toFixed(2)),
      centerOpacity: Number((centerRange.value / 100).toFixed(2)),
      centerWallpaperOpacity: Number((centerWpRange.value / 100).toFixed(2)),
      rightOpacity: Number((rightRange.value / 100).toFixed(2)),
      acrylicBlur: parseInt(blurRange.value, 10)
    };

    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast('⚡ 美化样式已实时注入 Antigravity！');
      } else {
        showToast('注入完成，等待重绘', false);
      }
    } catch (e) {
      showToast('通讯失败: ' + e.message, true);
    } finally {
      btnApply.disabled = false;
      btnApply.innerHTML = '<span>⚡ 立即刷新应用</span>';
    }
  }

  btnApply.addEventListener('click', saveAndApply);

  btnReset.addEventListener('click', async () => {
    const p = presets.default;
    leftRange.value = p.left;
    centerRange.value = p.center;
    centerWpRange.value = p.centerWp;
    rightRange.value = p.right;
    blurRange.value = p.blur;
    currentConfig.leftEnabled = true;
    currentConfig.centerEnabled = true;
    currentConfig.rightEnabled = true;
    currentConfig.acrylicEnabled = true;
    applySubToggleStates();
    updateSliderLabels();
    applyModeUI('cutout');
    applyThemeUI('antigravity-acrylic-light.css');
    currentConfig.centerWallpaper = 'wallpaper.png';
    await saveAndApply();
    showToast('已重置所有设置与模式为默认值！');
  });
});
