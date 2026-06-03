# Sidecar API 索引

Base URL：`http://127.0.0.1:18765`

来源：`minicpm-sidecar/gateway/server.py`

## 健康与设备

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 服务健康、llama-server 状态 |
| GET | `/api/devices` | 可用推理后端列表 |
| POST | `/api/set-device` | 切换 backend（如 cpu/metal/vulkan） |

## Onboarding 与模型

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/onboarding` | 模型是否存在、device、adapter、stage_hint |
| GET | `/api/models` | 已发现 GGUF 模型列表 |
| POST | `/api/load-model` | 加载指定模型路径 |
| POST | `/api/warmup` | 预热推理（Onboarding 第 4 步） |

### onboarding 响应字段

```json
{
  "model_present": true,
  "model_dir": "/path/to/model.gguf",
  "device": "metal",
  "dtype": "gguf",
  "adapter": "/path/to/lora.gguf",
  "persona": "default",
  "stage_hint": "ready"
}
```

## LoRA 适配器

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/adapters` | 扫描 `MINICPM_ADAPTER_DIR` 下 `.gguf` |
| POST | `/api/load-adapter` | 加载/切换 LoRA（可能重启 llama-server） |

## 推理与分类

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/chat` | 聊天补全（桌宠气泡） |
| POST | `/api/classify` | 自然语言命令分类 |
| POST | `/api/state` | 桌宠状态同步到 sidecar |

## 模型更新

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/update-check` | 检查模型更新 |
| POST | `/api/update-apply` | 下载/应用更新 |

## 调试示例

```bash
# 健康检查
curl -s http://127.0.0.1:18765/api/health | python -m json.tool

# Onboarding 状态
curl -s http://127.0.0.1:18765/api/onboarding | python -m json.tool

# 切换 CPU（Windows 调试）
curl -X POST http://127.0.0.1:18765/api/set-device \
  -H "content-type: application/json" \
  -d "{\"device\":\"cpu\"}"
```

## Electron 侧调用方

- `minicpm-chat.js` — spawn + HTTP 客户端
- `minicpm-onboarding-renderer.js` — onboarding 各步骤
- Settings MiniCPM 面板 — adapter/device 切换
