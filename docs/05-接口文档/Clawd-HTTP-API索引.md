# Clawd HTTP API 索引

Clawd 桌宠 HTTP 服务由 `clawd-on-desk/src/server.js` 提供，供 Agent hook 脚本上报状态与权限。

## 连接信息

| 项 | 值 |
| --- | --- |
| Host | `127.0.0.1` |
| 端口 | `23333`–`23337`（首个可用） |
| 运行时配置 | `~/.clawd/runtime.json` |
| Server ID | `clawd-on-desk` |
| Header | `x-clawd-server: clawd-on-desk` |

Hook 脚本通过 `hooks/server-config.js` 解析端口。

## 端点

### GET /state

健康检查 + 当前端口。

**响应 200**：

```json
{
  "ok": true,
  "app": "clawd-on-desk",
  "port": 23333
}
```

### POST /state

Agent 上报工作状态，驱动桌宠动画。

**Body 上限**：4096 字节（`MAX_STATE_BODY_BYTES`）

**核心字段**：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `state` | string | 主题定义的状态名（须在 `STATE_SVGS` 内） |
| `event` | string | 可选事件名 |
| `agent_id` | string | 如 `claude-code`、`cursor`、`codex` |
| `session_id` | string | 会话 ID |
| `cwd` | string | 工作目录 |
| `session_title` | string | 会话标题 |
| `display_svg` | string/null | 覆盖动画 SVG |
| `source_pid` | number | 来源进程 |
| `permission_suspect` | boolean | 权限相关标记 |

**响应**：

| 码 | 含义 |
| --- | --- |
| 200 | 已处理 |
| 204 | agent 被禁用（gate）或 Codex 事件被丢弃 |
| 413 | body 过大 |

处理函数：`server-route-state.js` → `handleStatePost()`

### POST /permission

阻塞式权限审批（Claude Code、CodeBuddy、Codex 等）。

Hook 长连接等待用户决策后返回 sanitized 响应。详见 `server.js` + `permission.js`。

## 数据流

```
hook 脚本
  → POST /state 或 /permission
  → server.js
  → state.js / permission.js
  → IPC → renderer.js
```

## Agent 门控

若 `agent-gate.js` 判定 agent 已禁用，`POST /state` 返回 **204**，hook 视为成功 no-op。

## 调试

```bash
# 健康（端口以 runtime.json 为准）
curl -s http://127.0.0.1:23333/state

# 模拟 working 状态
curl -X POST http://127.0.0.1:23333/state \
  -H "content-type: application/json" \
  -d '{"state":"working","agent_id":"cursor","session_id":"test"}'
```

## 与 Sidecar 的区别

| 服务 | 端口 | 用途 |
| --- | --- | --- |
| Clawd HTTP | 23333+ | Agent 事件 → 动画 |
| Sidecar API | 18765 | MiniCPM 推理 / 模型 |

二者独立进程、独立端口，勿混淆。

## 相关文档

- [[../02-架构设计/Agent集成方案]]
- [[../03-模块说明/Clawd-Agent运行时]]
- `clawd-on-desk/docs/guides/state-mapping.md` — 状态 → 动画权威表
