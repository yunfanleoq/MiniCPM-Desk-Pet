# Electron 宿主方案

## 主进程入口

`clawd-on-desk/src/main.js` 负责：

- Electron 应用生命周期
- 双窗口（渲染 + 输入）创建与管理
- IPC 路由
- 启动 `server.js` HTTP 服务
- 组装 Sidecar、Onboarding、Settings、Updater 等上下文

## 核心模块链

### 事件与状态

```
server.js          ← HTTP 入口，hook 自动同步，端口发现
  └─ state.js      ← 状态机、多会话、优先级、睡眠/DND
       └─ renderer.js  ← 动画、SVG、眼球追踪
```

`state.js` 自 main.js 拆分，导出 `initState(ctx)` 工厂（约 1400+ 行，含 session snapshot、hitbox、theme binding）。

### 设置系统（不可 bypass）

```
prefs.js              ← schema、load/save/migrate
  └─ settings-controller.js   ← 唯一写入者
       └─ settings-store.js   ← 不可变 snapshot
settings-actions.js   ← validators、effects、agent flags
settings-renderer.js  ← Settings UI
```

### MiniCPM 集成层

| 文件 | 职责 |
| --- | --- |
| `minicpm-chat.js` | `Sidecar` 类：spawn、日志、adapter env |
| `minicpm-onboarding.js` | Onboarding 窗口 + IPC |
| `minicpm-onboarding-renderer.js` | 5 步 UI 逻辑 |
| `minicpm-i18n.js` | MiniCPM 相关多语言 |

### Agent 门控

`agent-gate.js` 控制各 agent 启用状态、权限气泡、wait-for-input 通知。

## 窗口模型

- **渲染窗口**：透明、置顶、只显示桌宠 SVG
- **输入窗口**：接收 pointer、拖拽、连击
- **Dashboard / Session HUD**：多会话 UI
- **Settings / Onboarding / Chat bubble**：独立 BrowserWindow

## 测试

```bash
cd clawd-on-desk && npm test
```

测试覆盖 main、settings-controller、state、hooks 协议等。

## CodeGraph 关联符号

- `main.js` — 主进程胶水（大量 require 与 IPC）
- `settings-controller.js` — 设置写入核心
- `state.js` — 与 hooks 中 `sendState` 等间接关联
