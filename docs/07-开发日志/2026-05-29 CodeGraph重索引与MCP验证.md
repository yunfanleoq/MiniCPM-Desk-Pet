# 2026-05-29 CodeGraph 重索引与 MCP 验证

## 任务清单（三项全部完成）

- [x] Obsidian MCP 写入《AI协作快速上手指南》
- [x] CodeGraph 生成《模块依赖图》
- [x] CodeGraph 全量 reindex + MCP 验证记录

## CodeGraph 重索引结果

```
npx @colbymchenry/codegraph index -v

Indexed 405 files
5,949 nodes, 5,544 edges in 3.9s
```

此前 `status` 显示 409 files removed pending — 全量 index 已修复。

## MCP 验证

### minicpm-obsidian-vault ✅

- `list_allowed_directories` → `I:\cursorProjects\MiniCPM-Desk-Pet\docs`
- 本日志及《快速上手指南》《模块依赖图》均通过此 MCP 写入

### codegraph MCP

- 配置：`.cursor/mcp.json`
- 命令：`npx -y @colbymchenry/codegraph serve --mcp --path I:\cursorProjects\MiniCPM-Desk-Pet`
- 验证：Cursor Settings → MCP → `codegraph` 应为绿色；对话中可调用 `codegraph_context` / `codegraph_status`
- CLI 备用：索引正常时 CLI 与 MCP 共用 `.codegraph/` 数据库

### cursor-memory

- 全局 MCP，按仓库隔离；正式结论仍写入 `docs/`

## 新增文档

| 文件 | 说明 |
| --- | --- |
| `00-项目总览/AI协作快速上手指南.md` | 5 分钟协作入门 |
| `02-架构设计/模块依赖图-CodeGraph.md` | Mermaid + impact 数据 |

## 建议下次索引维护

- 日常：`codegraph sync`（改代码后）
- 异常：`codegraph index`（pending removed 大量出现时）
- 大 refactor 前：`codegraph impact <symbol>`
