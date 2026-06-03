# Onboarding 模块

## 概述

首次启动向导，在桌宠窗口之前展示。sentinel 文件缺失或过期时触发。

## 流程（v0.8.1+ 三阶段）

| 步骤 | ID | 内容 |
| --- | --- | --- |
| 1 | env-check | 磁盘空间、网络、平台检查 |
| 2 | model | 在线下载 **或** 选择本地 `.gguf`；同页内联 warmup |
| 3 | ready | 完成，handoff 到桌宠窗口 |

> 早期版本为 5 步；加速器选手动步骤已退役，sidecar 自动选择 backend（mac Metal / 其他 CUDA·CPU）。

## 文件职责

| 文件 | 层 | 职责 |
| --- | --- | --- |
| `minicpm-onboarding.js` | 主进程 | BrowserWindow、IPC、sentinel 读写 |
| `minicpm-onboarding.html` | 静态 | Panel 结构 |
| `minicpm-onboarding.css` | 样式 | 暗/亮主题 |
| `minicpm-onboarding-renderer.js` | 渲染 | 步骤切换、进度、SSE |
| `preload-minicpm-onboarding.js` | preload | `window.onboarding` API |
| `minicpm-model-download.js` | 主进程 | HF / ModelScope 下载 |

## Sentinel

路径：`<userData>/minicpm-onboarding.json`

```json
{
  "complete": true,
  "version": 1,
  "completedAt": "<iso8601>",
  "device": "<picked-or-auto>"
}
```

### 开发者操作

```bash
# 强制重显（macOS/Linux）
MINICPM_FORCE_ONBOARDING=1 ./go.sh start

# 删除 sentinel（路径因平台而异）
# macOS: ~/Library/Application Support/Clawd on Desk/minicpm-onboarding.json
```

## Sidecar API 依赖

- `GET /api/onboarding` — 模型/设备/stage_hint
- `POST /api/warmup` — 预热
- `GET /api/update-check` + `POST /api/update-apply` — 在线下载

## 主进程接入

`main.js` → `app.whenReady()` 中 `_minicpmOnboarding.shouldShow()` 决定先弹向导还是直接启动桌宠。

## Devtools 调试

```javascript
await window.onboarding.listDevices()
await window.onboarding.checkDisk()
await window.onboarding.warmup()
```
