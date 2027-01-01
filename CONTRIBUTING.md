# 参与开发

使用 Node.js 24 或更高版本。请给出复现步骤、预期行为、实际结果和系统版本。分享截图前遮盖真实搜索词和收藏。请勿附上数据库。

```sh
npm ci
npm run check
npm run build
npm test
npm run test:ui
npm run check:release
```

- 类型检查使用 TypeScript。`npm test` 会先构建，再运行算法、数据库、定时和 HTTP 集成测试。
- 浏览器测试使用 Playwright Core，默认使用已安装的 Microsoft Edge。使用 Chrome 时将环境变量 `BROWSER_CHANNEL` 设为 `chrome`。接口使用本地模拟数据，测试在临时文件夹里运行。
- 需要更新演示截图时，在构建后运行 `node tests/browser.mjs --screenshots`。只使用固定示例。检查深浅主题的桌面与手机布局后再提交。
- 修改排序请补充边界用例，并同步更新[推荐规则](docs/SELECTION.md)。修改持久化逻辑前请设计备份和迁移方案。
- 提交前检查差异，确保无本机路径、凭据、真实收藏、运行产物及安装目录。
