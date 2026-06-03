# ADR-0002：Settings 经 settings-controller 唯一写入

## 状态

已采纳

## 背景

桌宠有大量持久化偏好（主题、语言、agent 开关、MiniCPM adapter 等）。多处直接写 prefs 会导致竞态、迁移遗漏和 UI 不同步。

## 决策

设置写入**必须**经过：

`prefs.js` → `settings-controller.js` → `settings-store.js`

Side effects（重启 sidecar、hook 同步等）统一在 `settings-actions.js`。

## 备选方案

- 各模块直接 `fs.writeFileSync` prefs — 拒绝（历史 bug 来源）
- Redux 式全局 store 无 controller — 拒绝（clawd 已选定 controller 模式）

## 后果

- 新增设置项：schema（prefs）+ controller API + actions effect + UI tab
- 测试：`settings-controller.test.js` 必须覆盖

## 相关文件

- `clawd-on-desk/src/settings-controller.js`
- `docs/03-模块说明/Settings与MiniCPM设置.md`
