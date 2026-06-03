# MiniCPM Desk Pet — 项目文档索引

本目录是 **MiniCPM Desk Pet** 的 Obsidian Vault 与长期知识库。

> 可用 Obsidian 直接打开本文件夹：`I:\cursorProjects\MiniCPM-Desk-Pet\docs`

## ⭐ 新手必读

- [[00-项目总览/AI协作快速上手指南]] — 5 分钟建立 AI + 文档 + CodeGraph 协作习惯
- [[02-架构设计/模块依赖图-CodeGraph]] — CodeGraph 生成的模块依赖 Mermaid 图

## 目录结构

| 目录 | 用途 |
| --- | --- |
| `00-项目总览/` | 项目定位、规则约束、长期记忆、CodeGraph 协作 |
| `01-需求与计划/` | 开发计划、技术方案、阶段索引 |
| `02-架构设计/` | 双进程架构、Electron、Sidecar、Agent、依赖图 |
| `03-模块说明/` | 各核心模块职责与文件 |
| `04-数据存储/` | 本地 JSON、模型、runtime 配置 |
| `05-接口文档/` | Sidecar HTTP API、Clawd HTTP API |
| `06-问题排查/` | 排障记录、Windows 手册 |
| `07-开发日志/` | 阶段性开发记录 |
| `08-发布记录/` | 版本发布 |
| `09-ADR架构决策/` | 架构决策记录 |
| `_templates/` | ADR / 计划模板 |
| `development.md` | 开发者快速上手（原有） |

## 工具链

| 工具 | 用途 |
| --- | --- |
| **CodeGraph** | 本地代码图谱（`.codegraph/`）；MCP 见项目 `.cursor/mcp.json` |
| **Obsidian MCP** | `minicpm-obsidian-vault` → 本目录；`twrpa-obsidian-vault` → TWRPA |
| **cursor-memory** | 全局 MCP：`/memo`、`/recall` 快速召回 |

## 快速导航

### 入门
- [[00-项目总览/AI协作快速上手指南]]
- [[00-项目总览/MiniCPM-Desk-Pet 项目总览]]
- [[development]]（开发者命令）
- [[00-项目总览/CodeGraph与AI协作说明]]
- [[00-项目总览/Cursor记忆协作说明]]

### 架构
- [[02-架构设计/架构总览]]
- [[02-架构设计/模块依赖图-CodeGraph]]
- [[02-架构设计/打包与资源布局]]
- [[02-架构设计/Electron宿主方案]]
- [[02-架构设计/Sidecar推理方案]]
- [[02-架构设计/Agent集成方案]]

### 模块
- [[03-模块说明/模块索引]]
- [[03-模块说明/Settings与MiniCPM设置]]
- [[03-模块说明/Onboarding模块]]
- [[03-模块说明/MiniCPM聊天模块]]
- [[03-模块说明/Clawd-Agent运行时]]

### 计划与决策
- [[01-需求与计划/开发计划]]
- [[01-需求与计划/BASE-跨期-01-产品路线图]]
- [[01-需求与计划/技术计划方案]]

### 数据与接口
- [[04-数据存储/数据存储说明]]
- [[05-接口文档/Sidecar-API索引]]
- [[05-接口文档/Clawd-HTTP-API索引]]

### ADR
- [[09-ADR架构决策/ADR-0001-双进程-Electron-plus-llama-sidecar]]
- [[09-ADR架构决策/ADR-0005-使用-Obsidian-管理项目文档]]

### 排障
- [[06-问题排查/问题排查记录]]
- [[06-问题排查/Windows调试手册]]

## 维护规则

1. 重要代码变更 → 同步 `03-模块说明` 或 `07-开发日志`
2. 技术取舍 → 新增 ADR
3. 长期规则 → `00-项目总览/项目规则约束.md` + `CLAUDE.md`
4. 改高风险模块前 → `codegraph impact <symbol>`
5. 索引异常 → `codegraph index` 全量重建
