---
name: theme
description: Antigravity 视觉与立绘美化定制。支持 /theme 斜杠命令、调整立绘透明度与毛玻璃虚化、切换浅白/暗夜主题与预设风格、以及开启或关闭侧边栏控制面板。
---

# Antigravity Themer (视觉与立绘美化定制)

本技能提供 Antigravity 视觉定制能力，专为三栏独立立绘与亚克力毛玻璃效果设计。

## 适用场景
- 用户输入 `/theme` 或询问美化、立绘、主题设置。
- 用户要求调整立绘透明度（如“把中间立绘调暗一点”、“右侧立绘透明度设为 0.7”）。
- 用户要求调节毛玻璃虚化强度（如“模糊度加大一点”、“毛玻璃设为 30px”）。
- 用户要求切换主题或预设风格（如“切换到深邃暗夜主题”、“切换到专注模式”、“切换到鲜明模式”）。
- 用户要求开关侧边栏面板（如“关闭侧边栏面板”、“开启侧边栏控制中心”）。

---

## 核心路径与资产
- **插件根目录**：`%USERPROFILE%\.gemini\config\plugins\agy-themer\`
- **配置文件**：`themes\theme-config.json`
- **Node CDP 注入引擎**：`scripts\node-themer-injector.mjs`
- **PowerShell 包装脚本**：`scripts\inject-theme.ps1`
- **侧边栏面板配置**：`sidecars\panel\sidecar.json`（禁用标记：`sidecar.json.disabled`）

---

## 交互与执行指引

### 1. 处理 `/theme` 命令
当用户输入 `/theme` 或请求查看美化控制卡片时：
1. 读取插件目录下 `themes\theme-config.json` 获取最新的参数（透明度、模糊度、当前主题、侧边栏开关状态）。
2. 在当前对话的 Artifact 目录生成交互式 Generative UI 卡片 `themer_card.html`：
   - 使用官方指定的 Tailwind 脚本 `<script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>`。
   - 使用 `--card`、`--foreground`、`--muted-foreground` 等语义化设计变量。
   - 控制高度在 450px 以内（适配 500px 嵌入视口）。
3. 在回复中使用 `<agent-embed>` 标签嵌入该卡片：
   ```html
   <agent-embed src="file:///<artifact_path>/themer_card.html"></agent-embed>
   ```
4. 如果侧边栏控制面板处于开启状态，附带提供一键唤起侧边栏的 Pill 链接：
   ```markdown
   [🎨 打开美化控制中心](sidecar://agy-themer/panel/)
   ```

### 2. 调整透明度、毛玻璃与主题
当用户通过自然语言指定数值或期望效果时：
1. 计算目标数值（透明度 `0.1 ~ 1.0`、模糊度 `0 ~ 40`、`currentTheme` 可选 `antigravity-acrylic-light.css` 或 `antigravity-acrylic-dark.css`）。
2. 执行 Node CDP 注入引擎（推荐）或 PowerShell 包装脚本并持久化：
   ```powershell
   node "$env:USERPROFILE\.gemini\config\plugins\agy-themer\scripts\node-themer-injector.mjs" --apply --left <left> --center <center> --right <right> --blur <blur>
   ```
   *(若需切换暗夜/浅白主题，可附加 `--theme antigravity-acrylic-dark.css` 或 `antigravity-acrylic-light.css`。)*
3. 检查执行输出，向用户确认修改已实时注入完成，并展示当前生效的参数。

### 3. 开关侧边栏控制面板
当用户要求开启或关闭侧边栏常驻控制中心时，可执行 `scripts\toggle-sidecar.ps1 -Disable` / `-Enable`（或手动切换 `sidecar.json` / `sidecar.json.disabled` 并更新 `theme-config.json` 中的 `sidecarEnabled`）：
- **关闭**：告知用户侧边栏常驻面板已关闭，下次启动不会自动挂载，仍可通过顶部栏「美化」按钮或 `/theme` 调参。
- **开启**：告知用户已开启，点击 `[🎨 打开美化控制中心](sidecar://agy-themer/panel/)` 即可在右侧边栏展开。

---

## 常用预设参数
- **🌌 默认透亮 (Default)**：左栏 `0.92`, 中栏 `0.95`, 右栏 `0.88`, 模糊 `28px`
- **🌸 高清鲜明 (Vivid)**：左栏 `1.00`, 中栏 `1.00`, 右栏 `0.98`, 模糊 `20px`
- **🌙 专注暗色 (Focus)**：左栏 `0.35`, 中栏 `0.30`, 右栏 `0.40`, 模糊 `32px`
