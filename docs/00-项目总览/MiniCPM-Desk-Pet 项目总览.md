# MiniCPM Desk Pet 项目总览

## 项目定位

MiniCPM Desk Pet 是一款 **本地优先（local-first）** 的桌面宠物应用：在 Electron 桌宠（fork 自 clawd-on-desk）之上集成 MiniCPM 推理能力，用户完成首次模型下载后，日常对话与桌宠反应均在本地运行。

核心能力：

- 浮动聊天气泡，与 MiniCPM 本地对话
- 5 步 Onboarding：环境检查 → 模型下载 → 预热 → 就绪
- 感知多种 AI 编程 Agent（Cursor、Claude Code、Codex、Gemini 等）并播放像素动画
- LoRA 人格适配器切换（Settings → MiniCPM）

## 双仓库层次

```
MiniCPM-Desk-Pet/          ← 本仓库（集成层 + sidecar + 文档）
├── clawd-on-desk/         ← Electron 桌宠（AGPL-3.0 vendored fork）
├── minicpm-sidecar/       ← llama-server + FastAPI gateway
├── adapters/              ← LoRA .gguf
├── models/                ← GGUF 模型（gitignored）
└── go.sh                  ← 开发者一键启动
```

## 平台与发布

| 平台 | 状态 | 备注 |
| --- | --- | --- |
| macOS Apple Silicon | 主要测试平台 | dmg 安装包 |
| Windows x64 | 支持 | Vulkan 实验性 GPU |
| Linux | 构建脚本存在 | 需审慎 review |

## CodeGraph 索引概况（2026-05-29）

| 指标 | 数值 |
| --- | --- |
| 已索引文件 | 409 |
| 符号节点 | 5,949 |
| 关系边 | 13,924 |
| 主要语言 | JavaScript 384、Python 20 |

## 关键入口

| 路径 | 职责 |
| --- | --- |
| `go.sh` | dev 依赖安装 + Electron 启动 |
| `clawd-on-desk/src/main.js` | Electron 主进程 |
| `clawd-on-desk/src/server.js` | HTTP 事件入口、hook 同步 |
| `clawd-on-desk/src/state.js` | 状态机 |
| `clawd-on-desk/src/minicpm-chat.js` | Sidecar 进程管理 |
| `minicpm-sidecar/gateway/server.py` | FastAPI 网关 |

## 相关文档

- 开发者快速上手：`../development.md`
- Agent 约束：`../../clawd-on-desk/AGENTS.md`
- AI 协作指南：`../../CLAUDE.md`
