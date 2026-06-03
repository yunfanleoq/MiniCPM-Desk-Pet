# Windows 调试手册

## 环境

- 推荐 Windows 10/11 x64
- Node 18+（`go.sh` / fnm 或手动安装）
- uv（gateway Python 依赖）
- Vulkan：实验性 GPU 加速，不稳定时退回 CPU

## 开发启动

```powershell
cd I:\cursorProjects\MiniCPM-Desk-Pet

# 模型放到 models\ 下
mkdir models -Force
# 复制或链接 minicpm5 gguf

# Git Bash 或 WSL 跑 go.sh；或手动：
cd minicpm-sidecar ; .\scripts\fetch-llama-release.ps1
cd ..\clawd-on-desk ; npm install ; npm start
```

## 构建

```powershell
cd clawd-on-desk
npm run build:win:x64
# ARM64 单独：npm run build:win:arm64
```

`nsis.buildUniversalInstaller: false` — x64 与 ARM64 **不可**合并 universal 包。

## Sidecar 后端

```powershell
curl http://127.0.0.1:18765/api/devices
curl -X POST http://127.0.0.1:18765/api/set-device -H "content-type: application/json" -d "{\"device\":\"cpu\"}"
```

Windows 默认推荐 `cpu`；`vulkan` 在 `/api/devices` 的 `experimental` 列表中。

## 日志位置

```
%APPDATA%\Clawd on Desk\logs\main.log
%APPDATA%\Clawd on Desk\logs\sidecar.log
```

（应用名可能为 **MiniCPM Desk Pet**，以实际 userData 目录为准。）

## 常见 Windows 特有问题

| 问题 | 说明 |
| --- | --- |
| Claude hook MODULE_NOT_FOUND | 需 `shell: "powershell"` 注册（clawd v0.6.1+ 已修） |
| wmic 废弃 | 已改用 PowerShell `Get-CimInstance` |
| 任务栏幽灵图标 | Explorer 重启后 `setSkipTaskbar` 重断言 |
| Codex hooks | 新版本已 primary；旧版仍 JSONL fallback |

## 完全重置

```powershell
Remove-Item -Recurse -Force "$env:APPDATA\Clawd on Desk"
# 或 MiniCPM Desk Pet 对应目录
```

⚠️ 会删除模型与对话历史。
