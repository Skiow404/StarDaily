<p align="center"><img src="docs/images/sunrise.svg" width="76" alt="StarDaily"></p>

<h1 align="center">StarDaily</h1>

A daily shortlist of five public GitHub repositories based on topics you choose. Use feedback to tune future issues. No model subscription or API token required. The interface is in Simplified Chinese.

[中文说明](README.md) · [Selection](docs/SELECTION.md) · [Privacy](docs/PRIVACY.md)

**[Download the offline demo (HTML)](https://github.com/Skiow404/StarDaily/releases/download/v0.2.0/StarDaily-v0.2.0-demo.html)**<br>
[Install locally](#start-locally) · [Release notes](https://github.com/Skiow404/StarDaily/releases/tag/v0.2.0)

Open the downloaded HTML file in your browser to explore three preset issues offline without Node.js (reloading clears bookmarks and feedback). To generate issues from your own keywords, install StarDaily locally.

<a href="docs/images/desktop-dark.png#gh-dark-mode-only"><img src="docs/images/desktop-dark.png" alt="Dark theme with five projects on the left and repository details on the right"></a><a href="docs/images/desktop.png#gh-light-mode-only"><img src="docs/images/desktop.png" alt="Light theme with five projects on the left and repository details on the right"></a>

[Light desktop](docs/images/desktop.png) · [Dark desktop](docs/images/desktop-dark.png) · [Light mobile](docs/images/mobile.png) · [Dark mobile](docs/images/mobile-dark.png)

**New in v0.2.0** — Pick a project on the left to read its notes on the right. On narrow screens, tap the name to expand or collapse it in place. The theme follows the system until you select **关灯** (dark) or **开灯** (light) next to search. Your reading position, selection, filter and query stay in place. Your choice lasts for the tab or just the page if browser storage is blocked.

Use **全部项目** to filter, **往期** to browse by date and **搜索** to search locally across issues. Press J/K or the arrow keys to move, S to bookmark, / to search, Esc to return and ? for help. Enter opens the first search hit or the selected repository when its row has focus on desktop.

The three demo issues use preset examples in Chinese and fixed statistics. Live issues keep each repository’s original description and explain each recommendation using the matched keyword and the date of the most recent push. Generate manually or enable the timer while the local server is running.

**Upgrading from v0.1.0** — Stop the old server and back up the entire `data` directory. Extract the new version into a fresh directory and copy the backed-up data folder into its root. The database format is unchanged. Install as below. To inspect records with automatic searches paused, start with `npm run demo` and switch to local mode. Never share a live database between versions.

## Start locally

Install Node.js 24.0.0 or later with npm and run these commands from the source directory. A first install normally needs access to the npm registry.

```sh
npm ci
npm run dev
```

Visit [local mode](http://127.0.0.1:49377/local). Choose **调整方向** to edit search terms, then **生成今日日报** to generate the issue. GitHub receives the enabled terms, so use public technical keywords only. Each day can have one issue. Save projects with **收藏**. **导出本期** downloads the full issue as Markdown.

Choose **有用** to favor related topics or **少推** to lower their ranking. StarDaily also skips the marked repository while its **少推** entry remains among your 250 most recent feedback entries. Each repository has one vote associated with the topic in the issue where you voted. Click the same button again to undo. License checks compare the most recently recorded license and flag differences with the open issue.

For a walkthrough, run `npm run demo` and visit [demo mode](http://127.0.0.1:49377/demo), or run `Start.cmd` on Windows. At the bottom of the page, choose **演示模式 → 进入本地模式** to switch to local mode. These demo launches pause automatic searches even if the local timer was previously enabled. Switching to local mode still allows manual generation. To resume the timer, save local preferences with **定时生成** checked, or stop the demo server and run `npm run dev` with the timer enabled. A due issue can trigger a GitHub search when scheduling resumes. Visiting the demo page on an already running local server does not pause its timer.

`npm run build` also creates a standalone `dist/demo.html` with project and bundled dependency licenses. Reloading the standalone file resets its state. The server keeps demo and personal records in separate SQLite files. Upgrading keeps old demo records. To see the new sample stories, open the standalone demo or reset the server demo via **演示模式 → 重置演示**. Resetting erases demo bookmarks and votes.

## What happens on your machine

The server binds to IPv4 loopback on port 49377. Set `STARDAILY_PORT` to override it. This is a single-user local app without public authentication. Keep it off public networks. Preferences, history and feedback live in `data/library.sqlite`. The demo uses `data/examples.sqlite`. Stop the server before moving or backing up either file.

Generation sends enabled search terms to the [GitHub repository search API](https://docs.github.com/en/rest/search/search#search-repositories). Use public technical keywords only. Maintenance checks send the selected repository name. Public API rate limits apply. Existing issues remain readable offline. The optional daily timer runs inside the server process, uses local time and defaults to off.

StarDaily aims for three focus projects, one workflow tool and one discovery. It excludes the previous 14 issues, checks license metadata and reduces topic repetition. Results include original repository descriptions and rule-based explanations. AI summaries and multi-user hosting are outside this preview.

## Runtime and test coverage

The declared minimum is Node.js 24.0.0. Testing for v0.2.0 used Windows x64, Node.js 26.13.1, npm 11.20.0 and Microsoft Edge 159. Browser regression tests use simulated responses. Separate anonymous GitHub requests covered generation and maintenance checks. Mobile screenshots use desktop browser viewports. Other operating systems, physical mobile devices and long-running schedules remain unverified.

See the [contributing guide](CONTRIBUTING.md) to report issues, add tests, or improve the selection rules.

## Development notes

StarDaily is a personal project. OpenAI Codex was used to help write code, design the interface, prepare demo content, write documentation, and run tests.

This version selects projects using predefined rules. It makes no AI model calls at runtime and requires neither Codex nor an AI API key.

The project code is licensed under the [MIT License](LICENSE). [Third-party dependencies and assets](docs/NOTICES.md) are subject to their respective licenses.
