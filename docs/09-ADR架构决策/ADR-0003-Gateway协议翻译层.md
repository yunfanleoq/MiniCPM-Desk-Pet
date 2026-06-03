# ADR-0003：Gateway 作为 OpenAI SSE 与桌宠 SSE 的协议翻译层

## 状态

已采纳

## 背景

`llama-server` 暴露 OpenAI 兼容 SSE（`choices[].delta.content`）。Electron 聊天气泡与 Onboarding 消费的是自定义 SSE（`event: start|delta|think|end|error`），且需要 `<think>` 块拆分与桌宠状态桥接。

## 决策

保留独立 **gateway**（FastAPI），不修改 Electron 客户端协议：

```
Electron ──桌宠 SSE──► gateway ──OpenAI SSE──► llama-server
```

gateway 还负责：`/api/update-*`、模型目录扫描、adapter 管理。

## 备选方案

- Electron 直接连 llama-server — 拒绝（需重写全部 UI 与状态桥接）
- 在 llama-server 打 patch — 拒绝（升级 release 成本高）

## 后果

- 双端口：18765（桌宠 API）、18766（内部 OpenAI）
- 打包两个二进制：gateway + llama-server
- `think_filter.py`、`clawd_state.py` 为必需组件

## 相关文件

- `minicpm-sidecar/gateway/server.py`
- `minicpm-sidecar/README.md`
