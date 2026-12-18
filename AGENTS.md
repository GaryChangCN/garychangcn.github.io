# 在这里维护 Gary Chang 的个人网站

站点是 https://garychang.cn/ 。这个公共仓库同时保存可编辑的内容和可直接发布的静态文件。网站包括个人介绍、作品和文章。读者点作品可直接到独立官网，没有官网时才以公开仓库为主入口。作品与文章可分别更新，也可以在写一篇开发记录时一起更新。

## 从一段对话开始

1. 查看 `git status -sb`，保留用户其他改动。先读对应目录里类似的稿件，检查有没有同一作品、同名文件或已发布的路径。
2. 用户给了口述、链接或仓库时，先整理材料。能从公开官网、README、现有素材确定的信息直接核实。缺少核心结论、公开地址或个人经历时才询问。不要虚构上线时间、下载量、应用能力、评价或作者经历。注意区分开发中和已上线。
3. “写一篇”“加个作品”默认完成本地修改、生成、检查和预览。“先写草稿”放到被 Git 忽略的 `drafts/`，不要放进 content。所有跟踪文件都可能公开，包括 Markdown、脚本、Git 历史和图片元数据。不要写入密钥、个人账号数据、私有代码或聊天原文。不要直接拷贝第三方页面里的脚本。
4. 作者使用中文时，保持第一人称和自然口吻，保留具体做法、选择理由和踩过的坑，不编造感受。文章可以写技术也可以写生活。不要擅自润色历史文章。
5. 完成后告诉作者改了哪些文件，给出预览路径、验证结果和发布状态。用户明确说“发布”“上线”“推到 Pages”时才执行发布步骤。已授权的同一次发布无需重复确认。

## 新增或更新作品

复制 `templates/project.md` 到 `content/projects/<slug>.md`，选择稳定的英文小写短名，单词间用短横线。一个作品一份文件，升级就在原文件更新。

- `title` 用官方名称。`date` 填收录或项目创建日期，格式为 YYYY-MM-DD，按日期倒序展示。不要用它推断产品正式发布日期。
- `platform` 填一个主要平台，优先沿用 HarmonyOS、Web 等现有写法。平台筛选自动生成。
- `site` 填可公开访问的 HTTPS 官网，`repo` 填公开仓库，至少保留一项。同时有两者时，卡片前往官网，作品页另有 GitHub 入口。只有官网时无需公布私有源码。核实链接实际落点，尤其是从 GitHub Pages 跳到自定义域名的情况。
- `icon` 用站内绝对路径，指向 `assets/projects/` 中的方形图标。优先用项目已公开的原图，建议 256 或 512 像素 WebP 或审阅过的 SVG。没有图标可删掉字段，统一用默认图标。正文只写一段简明介绍，建议 25 至 50 个汉字，讲清谁能用它做什么。卡片按纯文本展示。
- 首页只放三个作品。`featured` 为可选正整数，越小越靠前，同序号按日期从新到旧排列，空位由最近作品补齐。普通收录省略该字段。要求放到首页时，调整已有精选的顺序，取消被替换项的精选，让顺序直观。
- 首页介绍区只写「Gary 的自留地」，下方依次展示精选作品和最近文章。导航标志和浏览器图标沿用旧站的 /favicon.ico，分享图和触控图标使用同款 /favicon.png。三款精选作品并排展示，作品页保留独立目录。精选作品填写一句用途 `summary` 和配色 `accent`（ember、indigo、sky 或默认 slate）。不填 summary 时使用正文简介。
- 精选图片写在 `screens` 数组中，可填一张宽图，或三张带边框的竖屏图，顺序为中间、左侧、右侧。请用已公开的真实产品素材，采用演示数据，放在 `assets/showcase/` 并填写 `alt`。没有合适图片就省略。参考 `content/projects/shiyao.md` 和 `content/projects/harmosail.md`。主视觉下沿会裁切，关键信息放在上部。
- 作品数、平台数、公开仓库数和筛选选项自动生成。作品目录中的“独立官网”匹配 site，“公开仓库”匹配 repo。
- 发布前在作品页检查筛选、图标、官网及源码跳转。如果作者还要写开发过程，另建文章并在正文链接到官网。

## 写文章

复制 `templates/post.md` 到 `content/posts/<slug>.md`，新稿默认路径为 `/posts/<slug>/`。发布后不要修改文件名。标题和正文可以改。旧稿的 `permalink` 与文件名都要保留，即使日期和网址相差一天。不要通过修改 `content/legacy.json` 绕过历史路径检查。

- YAML 头部的 `title`、`date` 必填，标题遇到冒号、井号请加引号。日期使用北京时间，支持 YYYY-MM-DD 和 YYYY-MM-DD HH:mm:ss。没有指定日期时取当前北京时间。未来日期不会定时发布。
- `tags` 用数组，优先复用已有标签，注意大小写。`category` 通常填一个分类。新标签、分类会自动建页。正文从二级标题开始，代码围栏声明语言，长文自动生成目录。
- 图片放在 `images/<slug>/`，写成 `![说明](/images/<slug>/图名.webp)`。站内链接使用从根目录开始的路径，目录末尾加斜杠。外链优先 HTTPS。需要交互演示时，文件放 `show/` 并提供普通链接或带标题和 sandbox 的本地 iframe。
- 文章正文允许可信 HTML 以兼容老稿。新稿优先标准 Markdown，不用 Hexo 标签。个人介绍维护在 `content/about.md`，其中 `intro` 用于首页的描述元数据，正文用于关于页。导航和首页结构看 `scripts/ui.js`。

## 生成和验收

在仓库根目录使用 Node.js 22 或更新版本，npm 只在本地生成和检查时使用。首次进入仓库或锁文件更新时执行 `npm ci`。

```sh
npm run build
npm test
npm run preview
```

- 预览默认在 http://127.0.0.1:4173/ 。已有服务时复用，端口冲突可用 `PORT=4174 npm run preview`。改 Markdown 或模板后重新执行 `npm run build` 再刷新。预览只服务公开页面与素材。
- 构建由 `scripts/content.js` 解析 Markdown，`scripts/ui.js` 定义共用页面，`scripts/build.js` 输出静态 HTML、首页、作品页、归档、标签、分类、相邻文章链接、搜索索引、RSS 和站点地图。生成清单在 `scripts/generated.json`，清单及产物都要进 Git。不要手工修改生成文件。无须安装 Hexo 或为每篇文章单做一套页面。
- `npm run check` 比对全部产物与源数据，校验历史 URL、站内链接和资源。`npm test` 还会在临时目录模拟新增和撤下内容。外站需另行验证。若测试失败，先修源文件再重新构建。
- 浏览器优先 ego-browser。看桌面和手机布局、明暗主题、作品筛选、搜索、文章图文和代码。样式与交互在 `assets/site.css` 和 `assets/site.js`。默认深色。仅顶部导航使用液态玻璃。首页的实机图仅用于介绍下方的精选区，作品页用不透明的双栏目录和筛选器，移动端改为单栏。保持文章阅读区清晰，不要加回背景壁纸或装饰时钟。
- 检查 `git status --short` 和 `git diff --stat`。注意新增的文件不会出现在普通 diff 中。检查未跟踪的稿件、资源、页面和应删除的旧输出。不要把测试数据和无关改动带入提交。

## 授权发布到 GitHub Pages

1. 执行 `git remote -v`、`git fetch origin master` 和 `git status -sb`，核对 origin 为 GaryChangCN/garychangcn.github.io。先同步远端，保留协作者改动。遇到分叉先处理差异，禁止强推。不要更改域名、DNS、HTTPS 或其他项目的 Pages 设置。
2. 保持根目录 `CNAME` 内容为 garychang.cn，保留空文件 `.nojekyll`。执行生成和验收步骤。按改动范围暂存源稿、图片、模板及生成物，包括新增、修改与删除。用 `git diff --cached --stat` 核对后提交。不要一键暂存无关文件。
3. Pages 使用 `master` 分支根目录。核对 `git log --oneline origin/master..HEAD`，确认其中只有获准上线的内容。若当前分支含完整的待发布提交且基于远端最新版本，可执行以下命令。若分支保护要求 PR，按仓库规则执行。

```sh
git merge-base --is-ancestor origin/master HEAD && git push origin HEAD:master
gh api repos/GaryChangCN/garychangcn.github.io/pages/builds/latest --jq '{status,commit,error}'
```

4. 等待最新构建的 commit 和本次提交一致且 status 为 built，再验证首页、目标链接、搜索和 RSS 的实际内容。发布失败时报告具体原因。需要回滚时，用 `git revert` 撤销对应发布提交并按同一流程检查和推送，不改写历史。不要自动删除或归档旧源码仓库。
