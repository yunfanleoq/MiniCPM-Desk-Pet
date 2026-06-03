# ADR-0004：LoRA 启动时 opt-in 加载

## 状态

已采纳

## 背景

磁盘上可能存在多个 LoRA `.gguf`。若在 llama-server 启动时加载全部，内存占用高且 persona 不可预期。

## 决策

- 启动时**仅**加载环境变量 `MINICPM_ACTIVE_ADAPTER` 指向的单个 LoRA
- 默认无 env → 纯 Base 模型
- 切换 LoRA → `reload_adapters`，可能重启 llama-server
- 单次 chat 可通过 `disable_adapter: true` 强制 base（旁白场景）

## 后果

- Settings 切换 adapter 后需持久化路径并可能触发 sidecar 重启
- `_lora_arr_for()` 对每请求显式传 `lora: []` 或 `[{id, scale}]`，避免隐式 scale 泄漏

## 相关文件

- `minicpm-sidecar/gateway/server.py` — `build_app`, `_lora_arr_for`
- `clawd-on-desk/src/minicpm-chat.js` — spawn env
