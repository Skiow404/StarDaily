# StarDaily

A daily shortlist of five public GitHub repositories based on topics you choose. Use feedback to tune future issues. No model subscription or API token required. The interface is in Simplified Chinese.

[中文说明](README.md) · [Selection](docs/SELECTION.md) · [Privacy](docs/PRIVACY.md)

![Desktop preview using offline examples](docs/images/desktop.png)

## Start locally

Install Node.js 24+ with npm and run these commands from the source directory.

```sh
npm ci
npm run dev
```

Visit [local mode](http://127.0.0.1:49377/local). Choose **调整方向** to edit search terms, then **生成今日日报** to generate the issue. Each day can have one issue. Save projects with the bookmark icon. Choose **有用** to favor related topics, **少推** to hide a project from future issues, and click the same button again to undo. **导出日报** downloads the full issue as Markdown.

For a walkthrough, visit [demo mode](http://127.0.0.1:49377/demo) or run `Start.cmd` on Windows. `npm run build` also creates a standalone `dist/demo.html`. Reloading the standalone file resets its state. The server keeps demo and personal records in separate SQLite files.

## What happens on your machine

The server binds to IPv4 loopback on port 49377. Set `STARDAILY_PORT` to override it. This is a single-user local app without public authentication. Keep it off public networks. Preferences, history and feedback live in `data/library.sqlite`. The demo uses `data/examples.sqlite`. Stop the server before moving or backing up either file.

Generation sends enabled search terms to the [GitHub repository search API](https://docs.github.com/en/rest/search/search#search-repositories). Use public technical keywords only. Maintenance checks send the selected repository name. Public API rate limits apply. Existing issues remain readable offline. The optional daily timer runs inside the server process, uses local time and defaults to off.

StarDaily aims for three focus projects, one workflow tool and one discovery. It excludes the previous 14 issues, checks license metadata and reduces topic repetition. Results include original repository descriptions and rule-based explanations. AI summaries and multi-user hosting are outside this preview.

See [contributing](CONTRIBUTING.md), [third-party notices](docs/NOTICES.md) and the [MIT license](LICENSE).
