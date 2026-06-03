# ADR-0001：采用双进程架构（Electron + llama.cpp Sidecar）

## 状态

已采纳（v0.9 当前架构）

## 背景

MiniCPM Desk Pet 需要：

1. 桌面宠物 UI、多 Agent 动画、设置、权限气泡（成熟 Electron 生态）
2. 本地 GGUF 推理，避免 PyTorch 依赖与用户环境复杂度

v0.7 曾使用 PyTorch sidecar，体积大、打包复杂。

## 决策

采用 **双进程** 架构：

- **Electron 宿主**（`clawd-on-desk`）：UI + Agent 集成 + 业务逻辑
- **Sidecar**（`minicpm-sidecar`）：瘦 FastAPI gateway + 官方 `llama-server` 二进制

两者通过 localhost HTTP（`:18765`）通信；Electron 负责 spawn/kill sidecar 子进程。

## 理由

| 因素 | 说明 |
| --- | --- |
| 依赖 | gateway 无 torch，sidecar 二进制自包含 |
| 复用 | clawd-on-desk 已有完整 Agent hook 体系 |
| 升级 | llama.cpp release 可独立更新二进制 |
| 隔离 | 推理崩溃不必然拖垮 Electron 主进程 |

## 后果

### 正面

- 打包体积与启动路径简化
- dev 模式可用 Python gateway + release llama-server 快速迭代

### 负面

- 需维护进程生命周期（`minicpm-chat.js` Sidecar 类）
- LoRA 切换可能重启 llama-server，有短暂不可用窗口
- 双端口调试（23333 Clawd + 18765 Sidecar）

## 相关文件

- `clawd-on-desk/src/minicpm-chat.js`
- `minicpm-sidecar/gateway/server.py`
- `docs/02-架构设计/架构总览.md`
