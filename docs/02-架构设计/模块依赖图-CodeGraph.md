# 模块依赖图（CodeGraph 分析）

> 生成时间：2026-05-29 | 索引：405 文件、5,949 节点、5,544 边（全量 reindex 后）

## 系统级依赖

```mermaid
flowchart TB
    subgraph Agents["AI Agents"]
        Hooks["hooks/*.js"]
    end

    subgraph Electron["clawd-on-desk/src"]
        Main["main.js"]
        Server["server.js"]
        State["state.js / initState"]
        Renderer["renderer.js"]
        Settings["settings-controller.js"]
        MiniChat["minicpm-chat.js"]
        Onboard["minicpm-onboarding.js"]
        Perm["permission.js"]
    end

    subgraph Sidecar["minicpm-sidecar/gateway"]
        BuildApp["build_app()"]
        LlamaClient["llama_client.py"]
        ClawdBridge["clawd_state.py"]
        LlamaServer["llama-server 进程"]
    end

    Hooks -->|POST /state| Server
    Hooks -->|POST /permission| Server
    Main --> Server
    Main --> State
    Main --> MiniChat
    Main --> Onboard
    Main --> Settings
    Server -->|handleStatePost| State
    Server --> Perm
    State -->|IPC| Renderer
    MiniChat -->|HTTP :18765| BuildApp
    Onboard -->|HTTP| BuildApp
    BuildApp --> LlamaClient
    BuildApp --> ClawdBridge
    LlamaClient --> LlamaServer
    ClawdBridge -->|POST /api/state| BuildApp
```

## Electron 主链路（CodeGraph callers/callees）

### Agent 事件链

```
hooks/* → POST /state
  → server.js:startHttpServer
    → server-route-state.js:handleStatePost
      → state.js (onStateEvent)
        → renderer.js (动画)
```

**CodeGraph 证据**：
- `handleStatePost` callers：`startHttpServer` (server.js:188)、测试 `callStatePost`
- `startHttpServer` callers：`createWindow` (main.js:1653)、`repairRuntimeStatus` (server.js:150)

### 设置链

```
prefs.js
  → settings-controller.js (唯一写入)
    → settings-store.js
settings-actions.js (effects)
settings-tab-minicpm.js (UI)
  → window.minicpmSettings IPC
    → minicpm-chat.js
```

### MiniCPM 聊天链

```
initMinicpmChat (minicpm-chat.js:814)
  → Sidecar class (373)
    → ensureRunning → spawn gateway
  → mergeMinicpmPrefs / minicpm-prefs.json
  → HTTP chat/onboarding/warmup
```

**CodeGraph**：`initMinicpmChat` callees 20 项，含 `locateSidecarBinary`、`seedBundledAdapters`、`ensureRunning` 等。

**影响面**：修改 `Sidecar` class → **28 个关联符号**（ensureRunning、warmup、narration、IPC handlers…）

## Sidecar Gateway 内部

```
build_app (server.py:263)
  ├── get_logger (log_setup.py)
  ├── _resolve_adapter_root
  ├── _default_model_roots
  ├── _get_active_model_path
  └── ClawdBridge.post (clawd_state.py)

chat (686)
  ├── _lora_arr_for
  ├── _stream_chat / _blocking_chat
  └── bridge.post (thinking/working/attention)
```

## 高风险模块（改前必跑 impact）

| 符号 | impact 规模 | 文件 |
| --- | --- | --- |
| `Sidecar` | 28 symbols | minicpm-chat.js |
| `initState` | 2 symbols | state.js |
| `build_app` | 6 callees | gateway/server.py |
| `handleStatePost` | 2 callers | server-route-state.js |

```bash
npx @colbymchenry/codegraph impact "Sidecar"
npx @colbymchenry/codegraph impact "initState" --depth 3
```

## 端口与协议边界

| 服务 | 端口 | 消费者 |
| --- | --- | --- |
| Clawd HTTP | 23333–23337 | hooks |
| Sidecar API | 18765 | minicpm-chat、onboarding、settings |
| llama-server 内部 | 18766 | gateway only |

## 维护说明

代码结构变更后：

```bash
npx @colbymchenry/codegraph sync
# 或索引异常时
npx @colbymchenry/codegraph index
```

然后更新本文 Mermaid 图与 [[../03-模块说明/模块索引]]。

## 相关

- [[架构总览]]
- [[Sidecar推理方案]]
- [[../05-接口文档/Clawd-HTTP-API索引]]
- [[../05-接口文档/Sidecar-API索引]]
