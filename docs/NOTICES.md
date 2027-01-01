# 第三方说明

StarDaily 自有代码和绘制的图形采用项目根目录的 MIT 许可。以下依赖保留各自的许可。

| 组件 | 作用 | 许可 |
| --- | --- | --- |
| React、React DOM、Scheduler | 浏览器界面 | MIT |
| Drizzle ORM | SQLite 查询 | Apache-2.0 |
| esbuild、对应平台的 @esbuild 二进制包 | 静态构建 | MIT |
| TypeScript、Playwright Core | 类型检查和浏览器测试 | Apache-2.0 |
| @types/node、@types/react、@types/react-dom、csstype、undici-types | 类型定义 | MIT |

浏览器脚本与单文件预览内保留项目自身的完整 MIT 许可、版权声明及打包依赖的许可文本。开发工具通过 npm 独立安装。完整版本和校验值见 [package-lock.json](../package-lock.json)。

## 图形、截图与示例

- 仓库首页使用[山景日出标志](images/sunrise.svg)，应用页签使用 [mark.svg](../public/mark.svg)。页首插画由 [landscape.ts](../src/landscape.ts) 使用浏览器 Canvas 在本地绘制。字体取自用户系统，源码包不分发字体文件。
- [浅色桌面](images/desktop.png)、[深色桌面](images/desktop-dark.png)、[浅色窄屏](images/mobile.png)和[深色窄屏](images/mobile-dark.png)均取自正式构建的服务版演示。
- [三期演示](../examples/issues.ts)使用预设中文示例和固定统计数据，展示 15 个公开仓库的名称、Star 数、语言和许可标签。数字和许可标签可能过时，不能代替各仓库的许可原文。各仓库代码、名称和商标归相应权利人所有，未将示例仓库源码打包。
