# Settings 与 MiniCPM 设置 Tab

## 设置系统主链路

```
prefs.js（schema / load / save / migrate）
    ↓
settings-controller.js（唯一写入者）
    ↓
settings-store.js（不可变 snapshot）
    ↓
settings-actions.js（validators / effects / commands）
    ↓
settings-renderer.js + 各 tab 模块
```

**红线**：任何新设置项必须走 `settings-controller`，禁止直接写 prefs 文件。

## MiniCPM Tab

文件：`clawd-on-desk/src/settings-tab-minicpm.js`

### 页面结构（自上而下）

1. **页头** — 标题 + Sidecar 健康状态 pill（右侧）
2. **行为 / Behavior** — 旁白开关、默认 thinking 模式
3. **模型 / Model** — 固定展示 `MiniCPM5 0.9B` + 路径截断 + 操作按钮
4. **高级 / Advanced**（默认折叠）— 重启 Sidecar、打开日志目录

### Sidecar 健康轮询

- 常态：最多 60s 轮询一次 `/api/health`
- 冷启动：前 6 次 5s 间隔（`HEALTH_FAST_ATTEMPTS`）
- **仅更新页头 pill**，避免整页 re-mount 导致交互闪烁

### 与 Sidecar 的交互

| 用户操作 | 调用 |
| --- | --- |
| 切换 LoRA | `POST /api/load-adapter` |
| 重启 Sidecar | 主进程 `minicpm-chat.js` respawn |
| 查看日志 | 打开 `<userData>/logs/sidecar.log` |

### 相关 preload

- `preload-settings.js` — Settings 窗口 IPC
- `preload-minicpm-chat.js` — 聊天气泡 IPC

## CodeGraph 入口

```bash
npx @colbymchenry/codegraph query "settings-controller"
npx @colbymchenry/codegraph impact "persist"
```

## 测试

`clawd-on-desk/test/settings-controller.test.js`
