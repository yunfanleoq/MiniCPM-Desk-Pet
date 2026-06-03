# Cursor 记忆协作说明

## 三层知识来源

| 层级 | 工具 | 范围 | 用途 |
| --- | --- | --- | --- |
| 代码图谱 | CodeGraph MCP / CLI | 当前仓库 | 符号、调用链、影响分析 |
| 用户层 | `cursor-memory` MCP | 全局，按仓库隔离 | `/memo`、`/recall` 快速召回 |
| 项目层 | `docs/` Obsidian Vault | MiniCPM-Desk-Pet | 正式文档、ADR、计划（可 Git） |

## docs/ Obsidian Vault

- **路径**：`I:\cursorProjects\MiniCPM-Desk-Pet\docs`
- **MCP 名称**：`minicpm-obsidian-vault`（已配置于 `~/.cursor/mcp.json`）
- **TWRPA 交叉索引**：`D:\cursorProjects\TWRPA\docs\00-项目总览\外部项目索引-MiniCPM-Desk-Pet.md`

在 Obsidian 中「打开文件夹作为库」即可图形化管理。

## CodeGraph

```bash
# 同步索引
npx @colbymchenry/codegraph sync

# 任务上下文
npx @colbymchenry/codegraph context "你的任务描述"

# 改动影响
npx @colbymchenry/codegraph impact "symbolName"
```

项目级 MCP：`.cursor/mcp.json` 中 `codegraph` 服务（打开本仓库时生效）。

详见 [[CodeGraph与AI协作说明]]。

## cursor-memory

- 全局 MCP：`cursor-memory`
- 命令：`/memo`、`/recall`、`/forget`
- 数据：本机 SQLite，**不入 Git**

### 协作流程

1. 讨论中达成结论 → `/memo` 备忘
2. 若影响架构/规则 → 写入 `docs/` 对应目录（必要时 ADR）
3. 新对话 → AI 可 `search_memory` 或手动 `/recall`

**正式文档以 `docs/` 为准**，cursor-memory 不能替代 Obsidian。

## AI 工作流建议

```
开始任务
  → 读 docs/ 相关章节
  → codegraph context / impact
  → 编码
  → 更新 docs/ + 开发日志
  → 可选 /memo
```

## MCP 重启

修改 `~/.cursor/mcp.json` 或 `.cursor/mcp.json` 后，**完全退出并重启 Cursor** 使 MCP 生效。

```bash
cursor-memory status   # 检查 cursor-memory
npx @colbymchenry/codegraph status   # 检查 CodeGraph 索引
```
