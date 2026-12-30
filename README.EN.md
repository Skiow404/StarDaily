# StarDaily

A daily shortlist of five public GitHub repositories based on topics you choose. Use feedback to tune future issues. No model subscription or API token required. The interface is in Simplified Chinese.

[中文说明](README.md) · [Selection](docs/SELECTION.md) · [Privacy](docs/PRIVACY.md)

**[Download the offline demo (HTML)](https://github.com/Skiow404/StarDaily/releases/download/v0.1.0/StarDaily-v0.1.0-demo.html)**<br>
[Install locally](#start-locally) · [Release notes](https://github.com/Skiow404/StarDaily/releases/tag/v0.1.0)

Open the downloaded HTML file in your browser to explore three preset issues offline without Node.js (reloading clears bookmarks and feedback). To generate issues from your own keywords, install StarDaily locally.

![Desktop preview using offline examples](docs/images/desktop.png)

The three demo issues use preset examples in Chinese and fixed statistics. Live issues keep each repository’s original description and explain each recommendation using the matched keyword and the date of the most recent push. Generate manually or enable the timer while the local server is running.

## Start locally

Install Node.js 24.0.0 or later with npm and run these commands from the source directory. A first install normally needs access to the npm registry.

```sh
npm ci
npm run dev
```

Visit [local mode](http://127.0.0.1:49377/local). Choose **调整方向** to edit search terms, then **生成今日日报** to generate the issue. GitHub receives the enabled terms, so use public technical keywords only. Each day can have one issue. Save projects with the bookmark icon. **导出日报** downloads the full issue as Markdown.

Choose **有用** to favor related topics or **少推** to lower their ranking. StarDaily also skips the marked repository while its **少推** entry remains among your 250 most recent feedback entries. Click the same button again to undo.

For a walkthrough, run `npm run demo` and visit [demo mode](http://127.0.0.1:49377/demo), or run `Start.cmd` on Windows. These demo launches pause automatic searches even if the local timer was previously enabled. Switching to local mode still allows manual generation. To resume the timer, save local preferences with **定时生成** checked, or stop the demo server and run `npm run dev` with the timer enabled. A due issue can trigger a GitHub search when scheduling resumes. Visiting the demo page on an already running local server does not pause its timer.

`npm run build` also creates a standalone `dist/demo.html` with project and bundled dependency licenses. Reloading the standalone file resets its state. The server keeps demo and personal records in separate SQLite files.

## What happens on your machine

The server binds to IPv4 loopback on port 49377. Set `STARDAILY_PORT` to override it. This is a single-user local app without public authentication. Keep it off public networks. Preferences, history and feedback live in `data/library.sqlite`. The demo uses `data/examples.sqlite`. Stop the server before moving or backing up either file.

Generation sends enabled search terms to the [GitHub repository search API](https://docs.github.com/en/rest/search/search#search-repositories). Use public technical keywords only. Maintenance checks send the selected repository name. Public API rate limits apply. Existing issues remain readable offline. The optional daily timer runs inside the server process, uses local time and defaults to off.

StarDaily aims for three focus projects, one workflow tool and one discovery. It excludes the previous 14 issues, checks license metadata and reduces topic repetition. Results include original repository descriptions and rule-based explanations. AI summaries and multi-user hosting are outside this preview.

## Runtime and test coverage

The declared minimum is Node.js 24.0.0. Both configurations below used a clean install from the lockfile on Windows x64 with Microsoft Edge 159. Browser tests use simulated responses and desktop viewports for mobile layouts.

| Node.js | npm | Build, type checks, tests, browser and release checks | Anonymous GitHub API |
| --- | --- | --- | --- |
| 24.0.0 | 11.3.0 | Passed | Untested |
| 26.13.1 | 11.20.0 | Passed | Passed generation of five picks, persistence after restart, same-day deduplication and a maintenance check |

Node.js 24.0.0 reports experimental warnings for TypeScript type stripping and SQLite. Other version combinations, Linux, WSL, macOS and physical mobile devices remain unverified. If GitHub rate-limits an anonymous search, retry manually later.

See the [contributing guide](CONTRIBUTING.md) to report issues, add tests, or improve the selection rules.

## Development notes

StarDaily is a personal project. OpenAI Codex was used to help write code, design the interface, prepare demo content, write documentation, and run tests.

This version selects projects using predefined rules. It makes no AI model calls at runtime and requires neither Codex nor an AI API key.

The project code is licensed under the [MIT License](LICENSE). [Third-party dependencies and assets](docs/NOTICES.md) are subject to their respective licenses.
