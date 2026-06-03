# AI 协作快速上手指南

> 面向开发者与 Cursor AI：5 分钟建立「文档 + CodeGraph + MCP」协作习惯。

## 1. 打开 Obsidian Vault

```
I:\cursorProjects\MiniCPM-Desk-Pet\docs
```

Obsidian → **打开文件夹作为库** → 选择上述路径。

## 2. Cursor MCP 一览

| MCP | 作用 | 配置位置 |
| --- | --- | --- |
| `minicpm-obsidian-vault` | 读写本项目 `docs/` | `~/.cursor/mcp.json` |
| `codegraph` | 代码知识图谱查询 | 项目 `.cursor/mcp.json` |
| `cursor-memory` | 跨会话 `/memo` `/recall` | `~/.cursor/mcp.json`（全局） |

修改 MCP 后 **完全退出并重启 Cursor**。

## 3. 日常 AI 工作流

```
1. 读 docs/ 相关章节（架构、模块、ADR）
2. codegraph context "任务描述"  或 MCP codegraph_context
3. 改代码前 codegraph impact "符号名"
4. 编码 + 跑测试
5. 更新 docs/ 对应文档 + 开发日志
6. 可选 /memo 备忘
```

## 4. CodeGraph CLI 速查

```bash
cd I:\cursorProjects\MiniCPM-Desk-Pet

npx @colbymchenry/codegraph sync      # 增量同步
npx @colbymchenry/codegraph index     # 全量重建（索引异常时）
npx @colbymchenry/codegraph status    # 查看统计

npx @colbymchenry/codegraph context "Onboarding 与 sidecar 交互"
npx @colbymchenry/codegraph impact "Sidecar"
npx @colbymchenry/codegraph callers "handleStatePost"
```

## 5. 开发者启动项目

```bash
# Git Bash / WSL
./go.sh doctor   # 检查 Node 18+、uv、sidecar
./go.sh          # 安装依赖 + 启动 Electron

# Windows PowerShell 手动
 cd minicpm-sidecar ; .\scripts\fetch-llama-release.ps1
 cd ..\clawd-on-desk ; npm install ; npm start
```

模型放 `<repo>/models/` 或首次启动 Onboarding 下载。

## 6. 测试门禁

```bash
cd clawd-on-desk && npm test
cd minicpm-sidecar && uv run pytest -q
```

## 7. 文档导航（优先阅读）

| 场景 | 文档 |
| --- | --- |
| 第一次了解项目 | [[MiniCPM-Desk-Pet 项目总览]] |
| 改架构 / sidecar | [[../02-架构设计/架构总览]] |
| 改 Settings | [[../03-模块说明/Settings与MiniCPM设置]] |
| 改 hook / 动画 | [[../03-模块说明/Clawd-Agent运行时]] + `clawd-on-desk/AGENTS.md` |
| 改聊天 / LoRA | [[../03-模块说明/MiniCPM聊天模块]] |
| 排障 | [[../06-问题排查/问题排查记录]] |
| 模块依赖 | [[../02-架构设计/模块依赖图-CodeGraph]] |

## 8. 红线（AI 必须遵守）

- Settings：`settings-controller.js` 唯一写入
- MiniCPM prefs：`mergeMinicpmPrefs()` 禁止整文件覆盖
- Hooks：只 append Claude hooks；脚本仅 Node 内置 + hooks 共享模块
- Sidecar gateway：**禁止** PyTorch

详见 [[项目规则约束]] 与 `.cursor/rules/`。

## 9. 验证 MCP 是否生效

1. Cursor Settings → MCP → 确认 `minicpm-obsidian-vault`、`codegraph` 为绿色
2. 对话中让 AI 调用 `list_allowed_directories` → 应返回 `I:\cursorProjects\MiniCPM-Desk-Pet\docs`
3. 运行 `npx @colbymchenry/codegraph status` → 应显示 ~405 文件、~5900 节点

## 相关

- [[Cursor记忆协作说明]]
- [[CodeGraph与AI协作说明]]
- [[../development]]
