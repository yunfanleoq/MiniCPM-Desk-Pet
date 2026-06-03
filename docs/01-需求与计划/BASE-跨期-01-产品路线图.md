# BASE-跨期-01-产品路线图

## 愿景

本地优先的 MiniCPM 桌面伙伴：零配置上手、可感知 AI 编程活动、可切换人格，数据不出本机。

## 跨期能力矩阵

| 能力域 | 当前 | 下一里程碑 | 远期 |
| --- | --- | --- | --- |
| 推理 | llama.cpp GGUF | 多量化档可选 | 更大模型可选下载 |
| 平台 | mac 主测 + win 安装包 | Linux 官方支持 | 自动更新稳定 |
| Agent | 10+ agent hooks | Copilot 自动同步 | 统一 permission UX |
| 人格 | LoRA 文件管理 | 导入向导 + 校验 | 社区 adapter 索引 |
| 文档 | Obsidian docs/ | MCP 全自动维护 | 与上游 clawd docs 合并策略 |

## 里程碑依赖

```mermaid
gantt
    title MiniCPM Desk Pet 路线图
    dateFormat YYYY-MM
    section 核心
    M0 MVP           :done, m0, 2025-01, 2026-03
    M1 多平台打包     :active, m1, 2026-03, 2026-08
    section 体验
    M2 下载与运维     :m2, 2026-06, 2026-10
    section 性能
    M3 推理优化       :m3, 2026-09, 2027-01
    section 生态
    M4 扩展           :m4, 2027-01, 2027-06
```

## 与上游 clawd-on-desk 的关系

- **吸收**：Agent 集成、主题、状态机、Settings 框架
- **扩展**：MiniCPM 层（chat、onboarding、sidecar、LoRA）
- **合并策略**：定期 cherry-pick 上游 fix；MiniCPM 文件保持前缀 `minicpm-*`

## 文档同步点

每个里程碑关闭时更新：

- [[开发计划]]
- [[../08-发布记录/发布记录]]
- [[../00-项目总览/项目长期记忆]]
