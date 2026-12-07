# Antigravity Themer (`agy-themer`)

**简体中文** | [English](README.en.md)

专为 **Google Antigravity** 打造的三栏独立高清立绘、亚克力毛玻璃与实时调参美化插件。基于 Chrome DevTools Protocol (CDP) 零侵入动态注入，不修改官方二进制或核心源码文件，免疫版本更新。

> 🚀 **启动动画伴侣**：可与 [**反重力动画启动器 (AgyBoot)**](https://github.com/kitsuneurin/AgyBoot)（Windows DWM 启动引导器）无缝配合——AgyBoot 在拉起 Antigravity 时自动附加 `--remote-debugging-port=0` 调试端口，实现开机动画到运行中美化的平滑过渡。

---

## 核心特性

1. **三栏独立高清立绘与亚克力毛玻璃**：
   - **左栏**：捧书猫娘立绘（`wallpaper-left.png`）+ 独立毛玻璃虚化
   - **中栏**：工作区溶图半身立绘（`wallpaper-center.png`）或全背景大壁纸模式，支持交互式裁切与拖拽换图
   - **右栏**：全身看板立绘（`wallpaper-right.png`）+ 独立毛玻璃虚化
2. **双主题风格（浅白透亮 / 深邃暗夜）**：
   - 内置 `antigravity-acrylic-light.css` 与 `antigravity-acrylic-dark.css` 两套完整配色变量，支持零延迟即时切换。
3. **三端联动交互界面**：
   - **顶部标题栏「美化」浮窗**：位于工作区右上角操作区，随时开关总控、调整各栏透明度/模糊度与风格预设；
   - **侧边栏常驻控制中心**（`sidecars/panel`）：提供立绘管理、上传替换、Canvas 交互式壁纸裁切与自愈心跳守护（页面重载/服务重启自动恢复注入）；
   - **对话内 `/theme` 技能**：在聊天中输入 `/theme` 或自然语言（如“模糊度设为 30px”、“切换深邃暗夜主题”）即可调出卡片或执行调参。

---

## 快速安装与使用

### 1. 挂载插件到 Antigravity
需要 **Node.js >= 20**（以及 Antigravity 以开启远程调试端口模式启动，例如配合 `AgyBoot`）。

在仓库根目录执行安装脚本（通过目录联接挂载至 `%USERPROFILE%\.gemini\config\plugins\agy-themer`，源码修改即时生效）：

```powershell
.\Install-Plugin.ps1 -Action Install
```

查看挂载状态或卸载：
```powershell
.\Install-Plugin.ps1 -Action Status
.\Install-Plugin.ps1 -Action Uninstall
```

### 2. 手动 CLI 注入 / 移除 / 健康检查
```powershell
# 注入或刷新当前主题配置
node .\scripts\node-themer-injector.mjs --apply

# 通过参数覆盖并持久化
node .\scripts\node-themer-injector.mjs --apply --left 0.92 --center 0.95 --right 0.88 --blur 28 --theme antigravity-acrylic-dark.css

# 检查注入状态
node .\scripts\node-themer-injector.mjs --status

# 一键还原 Antigravity 原厂样式
node .\scripts\node-themer-injector.mjs --remove
```

*(也保留了 PowerShell 入口 `.\scripts\inject-theme.ps1`，支持 `-Remove`、`-LeftOpacity`、`-CenterOpacity`、`-RightOpacity`、`-AcrylicBlur` 与单实例锁。)*

### 3. 本地测试与预览面板
```powershell
# 运行自动化测试（语法、CSS 组装、路径穿越校验与 API 闭环）
node .\scripts\test-themer.mjs

# 独立启动控制中心网页预览（http://127.0.0.1:18899）
node .\sidecars\panel\main.mjs
```

---

## 项目结构

```text
agy-themer/
├── plugin.json                     # Antigravity 插件清单
├── Install-Plugin.ps1              # 本地插件目录联接安装/卸载脚本
├── assets/logo.svg                 # 插件图标
├── scripts/
│   ├── node-themer-injector.mjs    # 核心 CDP 注入/移除/健康检查引擎与 CLI
│   ├── inject-theme.ps1            # PowerShell 单实例包装入口
│   ├── toggle-sidecar.ps1          # 侧边栏常驻开关脚本
│   ├── test-themer.mjs             # 自动化测试套件
│   └── runtime/                    # 浏览器端注入运行时模块
│       ├── index.js                # 顶栏触发器挂载与轻量 DOM 守护
│       ├── popover-view.js         # 浮窗控制面板视图与事件同步
│       ├── popover-styles.css      # 浮窗浅/深色自适应样式
│       └── sidecar-bridge.js       # 侧边栏 Tab 挂载与 postMessage 通信桥
├── sidecars/panel/                 # 侧边栏 Web 控制中心
│   ├── sidecar.json                # Sidecar 声明配置
│   ├── main.mjs                    # Sidecar / 本地预览统一服务端与自愈守护
│   ├── index.html / styles.css / app.js
├── skills/theme/SKILL.md           # `/theme` 斜杠命令技能指引
└── themes/
    ├── theme-config.json           # 持久化视觉配置
    ├── base-layers.css             # 公共三栏亚克力与立绘层规则
    ├── antigravity-acrylic-light.css   # 浅白透亮主题配色变量
    ├── antigravity-acrylic-dark.css    # 深邃暗夜主题配色变量
    └── wallpaper*.png / preview_white_blend.jpg  # 默认基础立绘与壁纸资产
```

---

## 致谢与贡献 (Credits & Contributors)

- **[@kitsuneurin](https://github.com/kitsuneurin)** — 项目发起人、视觉体验设计、立绘排版与方向主导
- **Gemini** — 架构重构、运行时模块化、CDP 引擎与工程维护

---

## License & 免责声明

- **代码协议**：本项目源代码基于 [MIT License](LICENSE) 开源。
- **基础立绘与壁纸素材**：仓库 `themes/` 目录内附带的默认立绘与壁纸资源（`wallpaper-left.png`、`wallpaper-center.png`、`wallpaper-right.png`、`wallpaper.png`、`preview_white_blend.jpg`）作为基础展示素材随项目保留，仅用于开源演示与个人学习美化用途，其原版权归对应权利人所有，不随代码一并授予商业使用或二次倒卖许可；您也可以随时在控制中心替换为自有图片。
- **非官方声明**：本项目为独立的第三方社区插件，与 Google LLC 及 Google Antigravity 官方团队无任何隶属、合作或官方背书关系。使用本插件所涉及的风险由使用者自行承担。
