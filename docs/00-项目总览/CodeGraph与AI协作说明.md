# CodeGraph 与 AI 协作说明

## 什么是 CodeGraph

CodeGraph（`@colbymchenry/codegraph`）在本项目根目录维护 `.codegraph/` SQLite 知识图谱，通过 tree-sitter 解析符号、调用关系、导入结构，供 AI 快速查询而非反复 grep。

用户本地另有源码仓库：`I:\cursorProjects\codegraph`。

## 初始化与维护

```bash
cd I:\cursorProjects\MiniCPM-Desk-Pet

# 首次（已完成可跳过）
npx @colbymchenry/codegraph init -i

# 文件变更后同步
npx @colbymchenry/codegraph sync

# 查看索引状态
npx @colbymchenry/codegraph status
```

## 常用 CLI 命令

| 命令 | 用途 |
| --- | --- |
| `codegraph context "<任务描述>"` | 组装任务相关入口点与代码片段 |
| `codegraph query "<符号名>"` | 全文/符号搜索 |
| `codegraph callers <symbol>` | 谁调用了该符号 |
| `codegraph callees <symbol>` | 该符号调用了谁 |
| `codegraph impact <symbol>` | 修改影响面分析 |
| `codegraph files` | 索引内文件结构 |

## 作为 Cursor MCP 使用

```bash
# 注册到 Cursor（用户级一次）
npx @colbymchenry/codegraph install

# 启动 MCP 服务（通常由 Cursor 自动拉起）
npx @colbymchenry/codegraph serve
```

MCP 工具包括：`codegraph_context`、`codegraph_explore`、`codegraph_search`、`codegraph_callers`、`codegraph_callees`、`codegraph_impact` 等。

## 与本项目文档的配合

1. **探索阶段**：`codegraph context` 定位入口
2. **改动前**：`codegraph impact` 评估风险
3. **结论沉淀**：写入 `docs/00-项目总览/项目长期记忆.md` 或 ADR
4. **Obsidian**：正式方案写入 `docs/02-架构设计`

## 本项目分析示例（2026-05-29）

查询「整体架构」时 CodeGraph 返回的关键入口：

- `onboarding()` — `minicpm-sidecar/gateway/server.py:425`
- `Sidecar` class — `clawd-on-desk/src/minicpm-chat.js:373`
- `build_app()` — `minicpm-sidecar/gateway/server.py:263`
- `HOOKS` — `clawd-on-desk/hooks/hermes-plugin/__init__.py:51`

索引统计：409 文件、5,949 节点、13,924 边。
