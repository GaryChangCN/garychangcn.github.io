# Gary Chang 的个人网站

[首页](https://garychang.cn/) · [作品](https://garychang.cn/projects/) · [文章](https://garychang.cn/archives/) · [关于](https://garychang.cn/about/)

在这个仓库里打开 Codex、Claude Code 或其他编程助手，按 [AGENTS.md](AGENTS.md) 开始对话即可。下面是几种常见请求。

- “把这个官网收录到作品里，用官网图标，放在首页第二个，先给我预览。”
- “我想写一篇做这个应用的经历，先跟我聊聊，等我说完再整理成 Markdown。”
- “检查上次改动，把确认过的版本发布到 garychang.cn。”

文章、作品和个人介绍都放在 [content](content/)，示例模板在 [templates](templates/)。本地使用 Node.js 22+，执行 `npm ci` 和 `npm run preview`，然后打开 http://127.0.0.1:4173/ 。内容改动后运行 `npm run build` 和 `npm test`。

这个仓库同时跟踪静态页面。GitHub Pages 直接从 master 根目录发布，访客无需运行构建工具。只有打算公开的内容才放进仓库。

## 历史内容

65 篇旧稿来自 [blog-source-code](https://github.com/GaryChangCN/blog-source-code/tree/225a6842a1a4ddf7e0b6c355440561fc893887ef/source)，原始路径来自 [旧站](https://github.com/GaryChangCN/garychangcn.github.io/tree/5c5e81981ab2dda22ee25e055bc265360c93652d)。文章日期采用原稿时间，永久链接沿用发布时的路径。旧图、PDF 和演示保存在 images 和 show。部分演示依赖当年的后端、传感器或第三方资源，仅供回顾。
