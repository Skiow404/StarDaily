import {localDay} from '../src/types.ts'
import type {Issue, Project, Lane} from '../src/types.ts'

// Curated, offline walkthrough. Metadata is illustrative; no live service or account is needed.
const rows:[string,string,number,string,string,string,string,string][]=[
 ['astral-sh/uv','Rust',94038,'Apache-2.0','Python 环境','用一个工具管理 Python 版本、虚拟环境和项目依赖，省去在多个命令之间切换的麻烦。','适合需要在多个 Python 项目间切换的开发者。把依赖锁定在项目里，换一台电脑也容易恢复环境。','在临时目录试用 uv init、uv add 和 uv run，观察锁文件的变化。'],
 ['immich-app/immich','TypeScript',124725,'AGPL-3.0','照片管理','把手机里的照片和视频备份到自己的服务器，按时间、地点和人物整理回忆。','适合想自己掌握相册存储位置的用户。部署前需要预留磁盘和独立备份。','先阅读硬件需求，用少量测试照片体验时间线，保留原始文件。'],
 ['duckdb/duckdb','C++',44618,'MIT','数据分析','直接用 SQL 查询 CSV、JSON 和 Parquet 文件，无需单独启动数据库服务。','适合快速探索本地文件，减少把数据导入独立服务的准备工作。','先在示例 CSV 上用 SELECT 读取前十行，再尝试分组统计。'],
 ['jesseduffield/lazygit','Go',84801,'MIT','版本管理','在终端里浏览提交、拆分暂存区和切换分支，直观看到每一次 Git 操作。','把文件、分支、提交与差异放在同一画面，适合频繁分批提交的开发流程。','在练习仓库中修改两处文本，只暂存其中一段并检查结果。'],
 ['excalidraw/excalidraw','TypeScript',138298,'MIT','协作白板','用手绘风格的线条绘制架构图、草图和流程图，和同伴一起梳理想法。','试着把一个功能画成三步流程，比较白板草图和纯文字的差别。','绘制三个节点并导出 SVG，检查嵌入文档后的清晰度。'],
 ['rustdesk/rustdesk','Rust',138382,'AGPL-3.0','远程协助','为不同设备提供可自行部署的远程桌面工具。','便于在自己的设备之间切换工作环境。','先阅读连接设置和权限说明。'],
 ['sharkdp/bat','Rust',61973,'Apache-2.0','终端阅读','在终端中用语法高亮和行号快速阅读代码。','查看代码时可以直接看到 Git 行级改动提示。','查看一个短文件，比较行号与颜色显示。'],
 ['vitejs/vite','TypeScript',85125,'MIT','前端构建','提供开发服务器、模块热更新和面向生产环境的前端构建工具。','适合快速尝试浏览器端的交互原型。','比较开发预览和生产构建的输出。'],
 ['BurntSushi/ripgrep','Rust',71373,'Unlicense','代码搜索','跨目录快速搜索文本，默认遵循 Git 忽略规则。','适合在大型源码仓库里定位同一个标识符。','比较文件过滤条件对搜索范围的影响。'],
 ['mermaid-js/mermaid','TypeScript',91690,'MIT','图表','用纯文本描述时序图和流程图，让图表与代码一起维护。','图表可以随文档一起参与版本审查。','用两个参与者写一段简单的调用关系。'],
 ['sindresorhus/awesome','Markdown',560615,'CC0-1.0','资源索引','按主题汇集由社区维护的开源资源清单。','适合进入一个陌生领域时寻找起点。','从一个细分目录筛出两份有用的资料。'],
 ['neovim/neovim','Vim Script',104646,'许可待核实','文本编辑','提供高度可定制的终端代码编辑体验。','适合希望使用键盘完成编辑与导航的开发者。','先使用默认设置体验基础移动。'],
 ['pola-rs/polars','Rust',40946,'MIT','数据表','用表达式操作数据表，在本地完成数据清洗和聚合。','适合尝试惰性查询和列式处理。','选取一份示例表，按时间分组聚合。'],
 ['cli/cli','Go',47902,'MIT','代码协作','直接从命令行查看 GitHub 上的议题和拉取请求。','减少浏览器与终端之间的切换。','阅读只读查询命令的帮助。'],
 ['d3/d3','JavaScript',114288,'ISC','数据可视化','在浏览器中把数据映射成可交互的图形。','适合希望精细控制比例尺和布局的项目。','尝试用五个数字绘制一张条形图。']
]
export function examples(now=new Date()):Issue[]{
  return [0,1,2].map(n=>{
    const t=new Date(now); t.setDate(t.getDate()-n)
    const items=rows.slice(5*n,5*n+5).map(([repo,lang,stars,license,topic,summary,reason,tip],i):Project=>({
      repo,lang,stars,license,topic,summary,reason,tip,lane:(['focus','focus','focus','workflow','explore'] as Lane[])[i],
      keyword:['developer-tools','self-hosted','database','cli','visualization'][i],pushed:''
    }))
    return {day:localDay(t),created:t.toISOString(),items,source:'demo'}
  })
}
