import fs from 'node:fs'
import { dirname } from 'node:path'
import { collection, readFile, origin, esc, taxonomy } from './content.js'
import { layout, hero, cards, rows, heading, postBody, bio } from './ui.js'

const posts = collection('posts')
const projects = collection('projects')
const about = readFile('content/about.md')
const outputs = new Map()
const pages = []
const check = process.argv.includes('--check')
const articles = '/archives/'
const works = '/projects/'
const featured = projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured)
const picks = [...new Set([...featured, ...projects])].slice(0, 3)

function emit(file, text) {
  if (
    [...outputs.keys()].some((existing) => existing.toLowerCase() === file.toLowerCase()) ||
    file.startsWith('/') ||
    file.includes('..')
  )
    throw Error('重复或非法路径 ' + file)
  outputs.set(file, text)
}
function page(url, title, body, active = articles, desc, article = false) {
  pages.push(url)
  emit(decodeURI(url.slice(1)) + 'index.html', layout({ url, title, body, active, desc, article }))
}
page(
  '/',
  '',
  hero() +
    heading('精选作品', 'grid', works, '全部作品') +
    cards(picks) +
    heading('最近文章', 'pen', articles, '全部文章') +
    rows(posts.slice(0, 5)),
  '/',
  bio,
)

const allPlatforms = [...new Set(projects.map((p) => p.platform))]
const filters = ['全部', ...allPlatforms]
  .map((t, i) => `<button aria-pressed="${i === 0}" data-filter="${i ? esc(t) : ''}">${esc(t)}</button>`)
  .join('')
page(
  works,
  '作品',
  `<div class="title"><h1>作品</h1><div class="filters glass">${filters}</div></div>` +
    cards(projects, true),
  works,
)
page(
  '/about/',
  about.title,
  `<article class="paper glass"><h1>${esc(about.title)}</h1><div class="prose">${about.html}</div></article>`,
  '/about/',
  about.text,
)
posts.forEach((post, i) =>
  page(post.url, post.title, postBody(post, posts[i - 1], posts[i + 1]), articles, post.text, true),
)

function archive(url, title, body) {
  const tabs = [
    [articles, '时间'],
    ['/tags/', '标签'],
    ['/categories/', '分类'],
  ]
  const nav = tabs
    .map(
      ([href, label]) =>
        `<a href="${href}" ${url.startsWith(href) ? 'aria-current="page"' : ''}>${label}</a>`,
    )
    .join('')
  page(
    url,
    title,
    `<div class="title"><h1>${esc(title)}</h1><div class="filters glass">${nav}</div></div>${body}`,
  )
}
const years = [...new Set(posts.map((p) => p.day.slice(0, 4)))]
archive(
  articles,
  '文章',
  years
    .map((year) => `<h2 class="year">${year}</h2>` + rows(posts.filter((p) => p.day.startsWith(year))))
    .join(''),
)
for (const group of ['tags', 'categories']) {
  const names = [...new Set(posts.flatMap((p) => p[group]))]
  const chips = names
    .map((name) => {
      const matches = posts.filter((p) => p[group].includes(name))
      const url = taxonomy(group, name)
      archive(url, (group === 'tags' ? '# ' : '') + name, rows(matches))
      return { name, url, count: matches.length }
    })
    .sort((a, b) => b.count - a.count)
  archive(
    '/' + group + '/',
    group === 'tags' ? '标签' : '分类',
    `<div class="chips">${chips.map((t) => `<a class="glass" href="${t.url}">${esc(t.name)} <small>${t.count}</small></a>`).join('')}</div>`,
  )
}

// Hexo's numbered pages now point into the complete, unpaginated collections.
for (const [base, end] of [
  ['/', 7],
  ['/archives/', 7],
  ['/categories/javascript/', 3],
  ['/categories/作品/', 2],
  ['/tags/javascript/', 4],
]) {
  for (let i = 2; i <= end; i++) {
    const target = encodeURI(base === '/' ? articles : base)
    emit(
      base.slice(1) + 'page/' + i + '/index.html',
      `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>文章</title><link rel="canonical" href="${origin}${target}"><meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">查看文章</a></html>`,
    )
  }
}
emit(
  '404.html',
  layout({
    url: '/404.html',
    title: '找不到页面',
    body: '<section class="paper glass"><h1>找不到页面</h1><a href="/">返回首页</a> · <a href="/archives/">浏览全部文章</a></section>',
  }),
)
const search = [...projects, ...posts].map(({ url, title, text, tags, platform }) => ({
  url,
  title,
  text,
  tags,
  platform,
}))
emit('content.json', JSON.stringify(search))
emit(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((url) => `<url><loc>${origin}${url}</loc></url>`).join('\n')}
</urlset>`,
)
emit(
  'feed.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Gary Chang · 文章</title><link>${origin}/</link><description>${bio}</description>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${origin}${p.url}</link><guid>${origin}${p.url}</guid><pubDate>${new Date(p.day + 'T' + (p.date.slice(11) || '00:00:00') + '+08:00').toUTCString()}</pubDate><description>${esc(p.text.slice(0, 180))}</description></item>`).join('\n')}
</channel></rss>`,
)

for (const url of JSON.parse(fs.readFileSync('content/legacy.json'))) {
  if (!posts.some((p) => decodeURI(p.url) === url)) throw Error('丢失历史文章 ' + url)
}
if (fs.readFileSync('CNAME', 'utf8').trim() !== 'garychang.cn' || !fs.existsSync('.nojekyll'))
  throw Error('请检查 Pages 设置')
for (const [file, html] of outputs) {
  if (!file.endsWith('.html')) continue
  const ids = new Set(Array.from(html.matchAll(/ id="([^"]+)"/g), (m) => m[1]))
  for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) {
    if (!ids.has(decodeURIComponent(hash))) throw Error(file + ' → #' + hash)
  }
  for (const [, link] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const path = decodeURIComponent(link.split(/[?#]/)[0]).slice(1)
    const target = !path || path.endsWith('/') ? path + 'index.html' : path
    if (!outputs.has(target) && !(/^(assets|images|show)\//.test(target) && fs.existsSync(target)))
      throw Error(file + ' → ' + link)
  }
}
const manifest = 'scripts/generated.json'
const previous = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest)) : []
for (const f of previous) {
  if (outputs.has(f) || !fs.existsSync(f)) continue
  if (
    check ||
    !/^(posts|tags|categories)\/[^/]+\/index\.html$/.test(f) ||
    f.includes('..') ||
    !fs.readFileSync(f, 'utf8').includes('<link rel="canonical" href="' + origin + '/')
  )
    throw Error('检查旧页面 ' + f)
  fs.unlinkSync(f)
}
emit(manifest, JSON.stringify([...outputs.keys()].sort(), null, 2) + '\n')
for (const [file, body] of outputs) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === body) continue
  if (check) throw Error('需重新生成 ' + file)
  fs.mkdirSync(dirname(file), { recursive: true })
  fs.writeFileSync(file, body)
}
console.log(
  `${check ? '校验通过' : '已生成'} · ${projects.length} 个作品 · ${posts.length} 篇文章 · ${pages.length} 个页面`,
)
