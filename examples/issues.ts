import {localDay} from '../src/types.ts'
import type {Issue, Project, Lane} from '../src/types.ts'

// Curated, offline walkthrough. Metadata is illustrative; no live service or account is needed.
const rows:[string,string,number,string,string,string,string,string,string,string,string?][]=[
 ["astral-sh/uv","Rust",94038,"Apache-2.0","Python 环境","给每个 Python 项目留一份可还原的环境。","项目目录里有个虚拟环境，复制到另一台电脑却跑不起来。uv 让你带走项目清单和锁文件，在新机器上重新装出一套环境。","有现成的 uv 项目，可以在副本里试试。","uv","换电脑时，怎么搬走开发环境？","uv sync --locked"],
 ["immich-app/immich","TypeScript",124725,"AGPL-3.0","照片管理","把手机里的照片存回自己的服务器。","照片多的时候，按时间、地点和人物翻找，比记住文件夹名容易得多。Immich 把这些整理工作留在你自己的服务器上。","先导入一小组测试照片，看看时间线和搜索。记得给原图另留一份备份。","Immich","自己的相册，自己保管"],
 ["duckdb/duckdb","C++",44618,"MIT","数据分析","用 SQL 直接读 CSV、JSON 和 Parquet 文件。","收到一份几百兆的订单表，只想看看列名和前几行。在 DuckDB 里，把表名换成文件名就能查。","先读当前目录里 orders.csv 的前十行。","DuckDB","查一份表，不必先建库","SELECT * FROM 'orders.csv' LIMIT 10;"],
 ["jesseduffield/lazygit","Go",84801,"MIT","版本管理","同一个文件里的两处改动，分开提交。","改完一处错误，顺手又整理了几行注释。lazygit 把差异和暂存区放在一起，你可以先挑出修复的那几行。","在练习仓库里改两处文字，只暂存其中一段，再核对暂存区的差异。","lazygit","一次改了两件事，分两次交","git diff --cached"],
 ["excalidraw/excalidraw","TypeScript",138298,"MIT","协作白板","画一张可以和同伴一起改的手绘草图。","讲一段请求流程时，先把浏览器、服务和数据库摆在画布上。画到哪条箭头说不清楚，就停在那里讨论。","把图导出成 SVG 放进项目文档，再留一份可编辑的原稿。","Excalidraw","把没讲清楚的那一步画出来"],
 ["rustdesk/rustdesk","Rust",138382,"AGPL-3.0","远程协助","从另一台设备连回桌面。","便于在自己的设备之间切换工作环境。","先阅读连接设置和权限说明。","RustDesk","远程协助，连接交给谁？"],
 ["sharkdp/bat","Rust",61973,"Apache-2.0","终端阅读","在终端里看带行号和高亮的代码。","查看代码时可以直接看到 Git 行级改动提示。","查看一个短文件，比较行号与颜色显示。","bat","在终端里读一小段代码"],
 ["vitejs/vite","TypeScript",85125,"MIT","前端构建","在浏览器里随改随看。","适合快速尝试浏览器端的交互原型。","比较开发预览和生产构建的输出。","Vite","改一行，就看到页面变化"],
 ["BurntSushi/ripgrep","Rust",71373,"Unlicense","代码搜索","在整个项目里找一句话。","适合在大型源码仓库里定位同一个标识符。","比较文件过滤条件对搜索范围的影响。","ripgrep","只查想看的那些文件"],
 ["mermaid-js/mermaid","TypeScript",91690,"MIT","图表","把时序图写在项目文档里。","图表可以随文档一起参与版本审查。","用两个参与者写一段简单的调用关系。","Mermaid","让图跟着代码一起改"],
 ["sindresorhus/awesome","Markdown",560615,"CC0-1.0","资源索引","顺着主题索引找到开源资料。","适合进入一个陌生领域时寻找起点。","从一个细分目录筛出两份有用的资料。","awesome","一个主题，从哪里开始读？"],
 ["neovim/neovim","Vim Script",104646,"许可待核实","文本编辑","用键盘在文本里移动和编辑。","适合希望使用键盘完成编辑与导航的开发者。","先使用默认设置体验基础移动。","Neovim","从空白配置开始"],
 ["pola-rs/polars","Rust",40946,"MIT","数据表","从一张大表中筛选、分组和统计。","适合尝试惰性查询和列式处理。","选取一份示例表，按时间分组聚合。","Polars","几十列数据，先取需要的几列"],
 ["cli/cli","Go",47902,"MIT","代码协作","在命令行里翻看项目议题。","减少浏览器与终端之间的切换。","阅读只读查询命令的帮助。","GitHub CLI","不用离开终端的代码审阅"],
 ["d3/d3","JavaScript",114288,"ISC","数据可视化","把一组数字变成网页上的图形。","适合希望精细控制比例尺和布局的项目。","尝试用五个数字绘制一张条形图。","D3","五个数字能画出什么？"]
]
export function examples(now=new Date()):Issue[]{
  return [0,1,2].map(n=>{
    const t=new Date(now); t.setDate(t.getDate()-n)
    const items=rows.slice(5*n,5*n+5).map(([repo,lang,stars,license,topic,summary,reason,tip,name,headline,code],i):Project=>({
      repo,lang,stars,license,topic,summary,reason,tip,example:{name,headline,code},
      lane:(['focus','focus','focus','workflow','explore'] as Lane[])[i],
      keyword:['developer-tools','self-hosted','database','cli','visualization'][i],pushed:''
    }))
    return {day:localDay(t),created:t.toISOString(),items,source:'demo'}
  })
}
