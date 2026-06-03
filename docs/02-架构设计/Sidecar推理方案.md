# Sidecar 推理方案

## 设计原则

- **无 PyTorch**：gateway 仅 FastAPI + httpx + uvicorn
- **推理在 llama-server**：官方 llama.cpp release 二进制
- **dev vs packaged**：
  - dev：`Sidecar` 用 Python/uv 跑 gateway 源码
  - packaged：`electron-builder extraResources` 内置 `minicpm-sidecar[.exe]`

## 核心类：Sidecar

位置：`clawd-on-desk/src/minicpm-chat.js:373`

职责：

- 解析 `sidecarDir`（源码）或 `sidecarBin`（预构建）
- `ensureRunning()` 启动子进程，传递 `MINICPM_ADAPTER_DIR`、`MINICPM_ACTIVE_ADAPTER`
- stdout/stderr 写入 `<userData>/logs/sidecar.log`
- 与 gateway HTTP 通信（默认 `127.0.0.1:18765`）

## Gateway：`build_app()`

位置：`minicpm-sidecar/gateway/server.py:263`

初始化流程（CodeGraph callees 分析）：

1. `get_logger()` — 日志
2. `_resolve_adapter_root()` — LoRA 扫描根目录
3. `_default_model_roots()` — 模型发现路径
4. 注册全部 `/api/*` 路由
5. 启动/管理 `LlamaServer` 子进程

### 设备后端

`llama_client.detect_backend()` 按 OS 报告可用后端：

- macOS arm64 → Metal（推荐）
- Windows → CPU 稳定，Vulkan 实验性
- Linux → 依环境检测 CUDA 等

### LoRA 策略

- 启动时仅加载 `MINICPM_ACTIVE_ADAPTER` 指定的 `.gguf`
- 默认不预加载磁盘上所有 LoRA
- 切换 adapter 可能触发 llama-server 重启

## 构建

```bash
cd minicpm-sidecar && ./scripts/build-all.sh   # fetch llama-server + PyInstaller gateway
./go.sh build                                   # 完整打包
```

## 测试

```bash
cd minicpm-sidecar && uv run pytest -q
```

## 调试

```bash
curl -s http://127.0.0.1:18765/api/health
curl -s http://127.0.0.1:18765/api/onboarding
curl -X POST http://127.0.0.1:18765/api/warmup
```

详见 [[../05-接口文档/Sidecar-API索引]]。
