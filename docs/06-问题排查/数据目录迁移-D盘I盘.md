# 数据目录：使用 D 盘或 I 盘（避开 C 盘）

## 问题

Onboarding「环境检查」默认探测 `%APPDATA%`（C 盘）剩余空间。模型、配置、日志默认也在 C 盘 userData，C 盘较小时不够用。

## 推荐方案（Windows 开发）

使用仓库内脚本，把**全部应用数据**和**模型**放到 I 盘或 D 盘：

```powershell
cd I:\cursorProjects\MiniCPM-Desk-Pet

# 默认 I 盘（与仓库同目录）
.\scripts\go.ps1

# 或指定 D 盘
.\scripts\go.ps1 -Drive D
```

### 路径对照

| 内容 | I 盘（默认） | D 盘 |
| --- | --- | --- |
| 用户数据 | `I:\cursorProjects\MiniCPM-Desk-Pet\userData` | `D:\MiniCPM-Desk-Pet\userData` |
| 模型 GGUF | `I:\cursorProjects\MiniCPM-Desk-Pet\models` | `D:\MiniCPM-Desk-Pet\models` |
| 环境变量 | `MINICPM_MODEL_DIR` | 同上 |
| Electron | `--user-data-dir=...` | 同上 |

## Onboarding 第二步

- **在线下载**：会下载到上表中的 `models` 目录（非 C 盘）
- **选择本地模型**：可选手动放在 D:/I: 的 `.gguf` 文件或目录

## 手动启动（等价命令）

```powershell
$env:MINICPM_SIDECAR_DIR="I:\cursorProjects\MiniCPM-Desk-Pet\minicpm-sidecar"
$env:MINICPM_PYTHON="I:\cursorProjects\MiniCPM-Desk-Pet\minicpm-sidecar\.venv\Scripts\python.exe"
$env:MINICPM_MODEL_DIR="I:\cursorProjects\MiniCPM-Desk-Pet\models"
cd I:\cursorProjects\MiniCPM-Desk-Pet\clawd-on-desk
npm start -- "--user-data-dir=I:\cursorProjects\MiniCPM-Desk-Pet\userData"
```

## 注意

- 换盘后需**关闭旧桌宠窗口**再用 `go.ps1` 重启，否则会仍占用 C 盘旧 userData。
- 安装包（exe）用户若需换盘：Settings → MiniCPM → 更改模型路径；或设置 `MINICPM_MODEL_DIR` 后重装/重启。

## 相关

- [[../04-数据存储/数据存储说明]]
- [[AI协作快速上手指南]]
