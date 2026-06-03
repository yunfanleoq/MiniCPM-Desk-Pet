# Clawd Agent 运行时

> 继承 clawd-on-desk 能力；MiniCPM 层不修改 hook 协议。

## 事件主路径

```
hook / log monitor / plugin
  → POST /state 或 /permission
  → server.js
  → state.js（多会话合并、优先级）
  → IPC → renderer.js
```

## 核心文件

| 文件 | 职责 |
| --- | --- |
| `server.js` | HTTP 服务、端口、hook 自动同步 |
| `state.js` | 状态机（~1400 行，含 session snapshot） |
| `agent-gate.js` | 各 agent 启用/禁用 |
| `permission.js` | 权限气泡 |
| `agents/registry.js` | agent 元数据 |

## 状态优先级

由 `state-priority.js` 与主题 binding 决定最终展示动画。多 session 时 `resolveDisplayStateFromSessions` 选取最高优先级状态。

## Hook 约束

- 脚本仅 Node 内置 + `server-config.js` 等共享模块
- Claude hooks：**append only**
- Codex PermissionRequest：长连接 `POST /permission`

## 自动同步

启动时 `server.js` 为已启用 agent 安装缺失 hooks/plugins。Copilot **不**自动同步（需手动 `~/.copilot/hooks/hooks.json`）。

## 上游文档

- `clawd-on-desk/AGENTS.md`
- `clawd-on-desk/docs/project/agent-runtime-architecture.md`
- `clawd-on-desk/docs/guides/state-mapping.md`
