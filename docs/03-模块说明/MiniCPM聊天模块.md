# MiniCPM 聊天模块

## 组件

| 文件 | 职责 |
| --- | --- |
| `minicpm-chat.js` | 主进程：`Sidecar` 类、spawn、日志 |
| `minicpm-chat-renderer.js` | 聊天气泡 UI、SSE 消费 |
| `minicpm-voice.js` | 语音 I/O：Web Speech API 听写 + TTS |
| `preload-minicpm-chat.js` | contextBridge |
| `minicpm-i18n.js` | 多语言字符串 |

## 语音对话

默认**全自动**：打开聊天气泡后自动开始麦克风聆听，**连续说话时不会打断**；停顿约 0.85 秒后自动识别并提交；模型回复完成后 TTS 朗读，然后自动恢复聆听。

- 说话时：识别文字**实时显示**在输入框（紫色）
- 停止说话：约 0.85s 后自动发送并等待回复
- 气泡右下角 **🎤**：点击关闭语音；再次点击恢复
- 偏好项：`minicpm-prefs.json` → `voice_muted`（默认 `false`）
- STT：`/api/voice/transcribe` + 本地 **whisper.cpp**（默认 `-l zh` 中文识别）
- 安装二进制：`minicpm-sidecar/scripts/fetch-whisper-release.ps1`（Windows）或 `.sh`（mac/linux）
- 回退引擎：环境变量 `MINICPM_STT_ENGINE=vosk`（需 `uv sync --extra voice-vosk`）
- TTS：Chromium `speechSynthesis`
- Electron 内置 Web Speech API **不可用**，已改用上述本地方案

## Sidecar 生命周期

`Sidecar` 类（`minicpm-chat.js:373`）：

1. 解析 `sidecarBin`（打包）或 `sidecarDir`（dev 源码）
2. `ensureRunning()` — spawn gateway，注入环境变量：
   - `MINICPM_ADAPTER_DIR`
   - `MINICPM_ACTIVE_ADAPTER`
3. stdout/stderr → `<userData>/logs/sidecar.log`（带轮转）
4. HTTP 客户端对接 `127.0.0.1:18765`

## Chat API

`POST /api/chat` — 请求体 `ChatRequest`：

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `messages` | — | 对话历史 |
| `stream` | `true` | SSE 流式 |
| `thinking` | `false` | 暴露 reasoning |
| `silent` | `false` | 不推送桌宠状态（旁白用） |
| `disable_adapter` | `false` | 本次请求禁用 LoRA |

### SSE 事件（桌宠协议）

gateway 将 llama-server 的 OpenAI SSE 翻译为：

`start` → `delta` / `think` → `end` / `error`

同时经 `ClawdBridge` 推送桌宠状态：`thinking` → `working` → `attention`。

## 快捷键

- macOS：`Cmd+Shift+M` 开关气泡；`Cmd+Shift+T` thinking 模式
- Windows：`Ctrl+Shift+M` / `Ctrl+Shift+T`

## LoRA  per-request 逻辑

`_lora_arr_for(req)`（gateway）：

- `disable_adapter=true` → 空数组，强制 base
- 有 active adapter → `[{id, scale: 1.0}]`
- 无 adapter → 空数组（显式 base，不依赖 startup scale）

## 调试

```bash
curl -X POST http://127.0.0.1:18765/api/chat \
  -H "content-type: application/json" \
  -d '{"messages":[{"role":"user","content":"hello"}],"stream":false}'
```
