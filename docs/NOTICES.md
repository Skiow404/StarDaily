# 第三方说明

StarDaily 自有代码和绘制的图形采用项目根目录的 MIT 许可。以下依赖保留各自的许可。

| 组件 | 作用 | 许可 |
| --- | --- | --- |
| React、React DOM、Scheduler | 浏览器界面 | MIT |
| Lucide React | 界面图标 | ISC，包含 Feather 的 MIT 声明 |
| Drizzle ORM | SQLite 查询 | Apache-2.0 |
| esbuild、对应平台的 @esbuild 二进制包 | 静态构建 | MIT |
| TypeScript、Playwright Core | 类型检查和浏览器测试 | Apache-2.0 |
| @types/node、@types/react、@types/react-dom、csstype、undici-types | 类型定义 | MIT |

浏览器脚本与单文件预览内保留项目自身的完整 MIT 许可、版权声明及打包依赖的许可文本。开发工具通过 npm 独立安装。完整版本和校验值见 [package-lock.json](../package-lock.json)。

## 图形、截图与示例

- 项目标记见 [mark.svg](../public/mark.svg)。页首插画由 [landscape.mjs](../scripts/landscape.mjs) 在构建时生成。字体取自用户系统，源码包不分发字体文件。
- [桌面截图](images/desktop.png)和[移动布局截图](images/mobile.png)展示演示模式。界面按钮和项目卡片图标使用 Lucide React，含部分源自 Feather 的图标。下方随附该版本的完整声明。
- [三期演示](../examples/issues.ts)使用预设中文示例和固定统计数据，展示 15 个公开仓库的名称、Star 数、语言和许可标签。数字和许可标签可能过时，不能代替各仓库的许可原文。各仓库代码、名称和商标归相应权利人所有，未将示例仓库源码打包。

## Lucide React 1.31.0 / Feather

以下内容来自锁定依赖 `lucide-react/LICENSE`。

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
