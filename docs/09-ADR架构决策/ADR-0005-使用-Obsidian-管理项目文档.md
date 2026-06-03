# ADR-0005：使用 Obsidian 管理项目长期文档

## 状态

已采纳（2026-05-29）

## 背景

MiniCPM Desk Pet 需要可 Git 管理、可 Obsidian 图形化浏览的长期文档，涵盖架构、计划、ADR、排障与 AI 协作规则。已有 `development.md` 与 `CLAUDE.md`，但缺少结构化知识库。

## 决策

- 在 `docs/` 建立 Obsidian Vault，目录结构与 TWRPA 项目对齐
- 通过 `@modelcontextprotocol/server-filesystem` 暴露为 Cursor MCP `minicpm-obsidian-vault`
- 与 CodeGraph（代码结构）、cursor-memory（会话召回）组成三层协作

## 备选方案

- 仅 README/CLAUDE.md — 拒绝（难以维护长期记忆）
- 全部放 TWRPA Vault — 拒绝（独立仓库、独立发布线）
- Notion — 拒绝（用户已标准化 Obsidian + MCP）

## 后果

- 重要变更需同步更新 `docs/` 对应分类
- `.obsidian/` 工作区状态不入 Git；`app.json` / `core-plugins.json` 可提交
- 项目级 Cursor 规则 `.cursor/rules/00-project-documentation-memory.mdc` 强制 AI 读 docs

## 验证

- Obsidian 打开 `docs/` 可浏览图谱与双链
- Cursor MCP `list_allowed_directories` 包含本 Vault 路径
