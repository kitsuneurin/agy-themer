# Antigravity Themer (`agy-themer`)

[简体中文](README.md) | **English**

A zero-intrusive visual customization plugin for **Google Antigravity**, featuring independent three-column character illustrations, acrylic glass blur, and live theme tuning. Built on top of the Chrome DevTools Protocol (CDP), it injects dynamically at runtime without modifying official binaries or core source files, staying resilient across updates.

> 🚀 **Boot Animation Companion**: Pairs seamlessly with [**Antigravity Boot Launcher (AgyBoot)**](https://github.com/kitsuneurin/AgyBoot) (Windows DWM startup launcher) — AgyBoot automatically appends `--remote-debugging-port=0` when launching Antigravity for a smooth transition from startup video to themed UI.

---

## Key Features

1. **Three-Column Independent Illustrations & Acrylic Glass Blur**:
   - **Left Column**: Book-holding catgirl illustration (`wallpaper-left.png`) + independent acrylic blur
   - **Center Column**: Workspace blended half-body illustration (`wallpaper-center.png`) or full-background wallpaper mode, with interactive cropping and drag-and-drop image replacement
   - **Right Column**: Full-body character showcase (`wallpaper-right.png`) + independent acrylic blur
2. **Dual Theme Presets (Acrylic Light / Acrylic Dark)**:
   - Ships with `antigravity-acrylic-light.css` and `antigravity-acrylic-dark.css` complete token sets for instant zero-latency switching.
3. **Three Synchronized Control Surfaces**:
   - **Top Titlebar "Themer" Popover**: Quick master toggle, per-column opacity/blur sliders, and preset switching right in the top-right workspace bar;
   - **Sidebar Persistent Control Center** (`sidecars/panel`): Illustration management, upload/replace, interactive Canvas wallpaper cropper, and self-healing heartbeat daemon (automatically re-injects after reloads or service restarts);
   - **In-Chat `/theme` Skill**: Type `/theme` or natural language requests (e.g., "set blur to 30px", "switch to acrylic dark theme") in chat to open the panel or apply parameters.

---

## Quick Installation & Usage

### 1. Mount the Plugin into Antigravity
Requires **Node.js >= 20** (and Antigravity launched with remote debugging enabled, e.g., via `AgyBoot`).

Run the installer script in the repository root (creates a directory junction at `%USERPROFILE%\.gemini\config\plugins\agy-themer` so source edits take effect immediately):

```powershell
.\Install-Plugin.ps1 -Action Install
```

Check mount status or uninstall:
```powershell
.\Install-Plugin.ps1 -Action Status
.\Install-Plugin.ps1 -Action Uninstall
```

### 2. Manual CLI Inject / Remove / Health Check
```powershell
# Inject or refresh the current theme configuration
node .\scripts\node-themer-injector.mjs --apply

# Override parameters and persist to config
node .\scripts\node-themer-injector.mjs --apply --left 0.92 --center 0.95 --right 0.88 --blur 28 --theme antigravity-acrylic-dark.css

# Check injection status
node .\scripts\node-themer-injector.mjs --status

# One-click restore to stock Antigravity UI
node .\scripts\node-themer-injector.mjs --remove
```

*(A PowerShell wrapper `.\scripts\inject-theme.ps1` is also included with `-Remove`, `-LeftOpacity`, `-CenterOpacity`, `-RightOpacity`, `-AcrylicBlur`, and single-instance locking.)*

### 3. Local Tests & Preview Panel
```powershell
# Run automated tests (syntax, CSS assembly, path traversal checks, and API round-trip)
node .\scripts\test-themer.mjs

# Launch standalone web preview of the control center (http://127.0.0.1:18899)
node .\sidecars\panel\main.mjs
```

---

## Project Structure

```text
agy-themer/
├── plugin.json                     # Antigravity plugin manifest
├── Install-Plugin.ps1              # Local directory-junction install/uninstall script
├── assets/logo.svg                 # Plugin icon
├── scripts/
│   ├── node-themer-injector.mjs    # Core CDP inject/remove/health-check engine & CLI
│   ├── inject-theme.ps1            # Single-instance PowerShell wrapper
│   ├── toggle-sidecar.ps1          # Persistent sidebar toggle script
│   ├── test-themer.mjs             # Automated test suite
│   └── runtime/                    # In-browser injected runtime modules
│       ├── index.js                # Titlebar trigger mount & lightweight DOM observer
│       ├── popover-view.js         # Popover control panel UI & event sync
│       ├── popover-styles.css      # Adaptive light/dark popover styles
│       └── sidecar-bridge.js       # Sidebar tab mount & postMessage bridge
├── sidecars/panel/                 # Sidebar web control center
│   ├── sidecar.json                # Sidecar manifest
│   ├── main.mjs                    # Sidecar / standalone preview server & self-heal loop
│   ├── index.html / styles.css / app.js
├── skills/theme/SKILL.md           # `/theme` slash command skill instructions
└── themes/
    ├── theme-config.json           # Persisted visual configuration
    ├── base-layers.css             # Shared three-column acrylic & illustration layer rules
    ├── antigravity-acrylic-light.css   # Acrylic Light theme variables
    ├── antigravity-acrylic-dark.css    # Acrylic Dark theme variables
    └── wallpaper*.png / preview_white_blend.jpg  # Bundled default illustrations & wallpapers
```

---

## Credits & Contributors

- **[@kitsuneurin](https://github.com/kitsuneurin)** — Project initiator, visual UX design, illustration layout, and direction
- **Gemini** — Architectural refactoring, runtime modularization, CDP engine, and engineering maintenance

---

## License & Disclaimer

- **Code License**: Source code in this repository is licensed under the [MIT License](LICENSE).
- **Default Illustrations & Wallpapers**: Bundled illustrations and wallpapers under `themes/` (`wallpaper-left.png`, `wallpaper-center.png`, `wallpaper-right.png`, `wallpaper.png`, `preview_white_blend.jpg`) are included as sample assets strictly for open-source demonstration and personal customization. Original copyrights remain with their respective rights holders and are not granted for commercial use or redistribution; you can replace them with your own images anytime in the control center.
- **Unofficial Notice**: This is an independent third-party community plugin and is not affiliated with, endorsed by, or sponsored by Google LLC or the official Google Antigravity team. Use at your own risk.
