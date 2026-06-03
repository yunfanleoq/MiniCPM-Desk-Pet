# Agent 集成方案

## 集成方式概览

| Agent | 集成方式 | 安装脚本 | 备注 |
| --- | --- | --- | --- |
| Claude Code | command hook + settings watch | `hooks/install.js` | 权限走 `POST /permission` |
| Cursor | hook | `cursor-install.js` | `cursor-hook.js` |
| Codex CLI | official hooks + JSONL fallback | `codex-install.js` | PermissionRequest 长连接 |
| Gemini CLI | hook | `gemini-install.js` | hook-only 路径 |
| Copilot CLI | hook | `copilot-install.js` | **需手动**配置 hooks.json |
| CodeBuddy | hook | `codebuddy-install.js` | 阻塞权限同 Claude |
| Kiro | hook | `kiro-install.js` | |
| Kimi Code CLI | hook | `kimi-install.js` | |
| opencode | plugin | `opencode-install.js` | `hooks/opencode-plugin/` |
| Pi | extension | `pi-install.js` | |
| OpenClaw | plugin | `openclaw-install.js` | |
| Hermes | plugin | `hermes-install.js` | Python plugin |

## 事件路径

```
Agent 活动
  → hook 脚本 / log monitor / plugin
  → POST http://127.0.0.1:<clawd-port>/state
  → server.js
  → state.js（合并、优先级）
  → renderer.js（动画）
```

权限审批：

```
Agent 阻塞权限
  → POST /permission（长连接或一次性）
  → permission.js（气泡 UI）
  → 决策回传 Agent
```

## 自动同步策略

- 启动时 `server.js` 为**已启用** agent 异步同步缺失 hooks/plugins
- `agent-gate.js` 禁用 agent → 跳过同步与事件，**不卸载**已有 hooks
- Claude：`manageClaudeHooksAutomatically` 开启时 watch `~/.claude/settings.json`
- Copilot：本地不自动同步；`scripts/remote-deploy.sh` 远程部署会写入

## Hook 脚本约束

- 仅 Node 内置 + hooks 共享模块
- Claude hook 数组只 append
- Codex PermissionRequest：stdout 仅 sanitized `behavior/message`

## 注册表与 Monitor

- `agents/registry.js` — agent 元数据
- `agents/codex-log-monitor.js` — Codex JSONL fallback
- `agents/gemini-log-monitor.js` — legacy，当前 hook-only 不启动

## VS Code / Cursor 扩展

`extensions/vscode/extension.js` — terminal tab 聚焦辅助，启动时尝试自动安装。

## 进一步阅读

- `clawd-on-desk/AGENTS.md` — 运行时约束权威
- `clawd-on-desk/docs/project/agent-runtime-architecture.md` — 上游详细架构
