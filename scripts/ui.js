import { origin, esc, taxonomy } from './content.js'

const symbols = {
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="3.5"/><path d="m3 6.5 9 7 9-7"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
  moon: '<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  out: '<path d="M6 18 18 6M7 6h11v11"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  github:
    '<path stroke="none" fill="currentColor" d="M12 .8a11.5 11.5 0 0 0-3.63 22.4c.58.11.79-.25.79-.55v-2.14c-3.22.7-3.9-1.38-3.9-1.38-.52-1.34-1.29-1.69-1.29-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.04 1.77 2.71 1.26 3.37.96.1-.74.41-1.25.74-1.54-2.57-.29-5.27-1.28-5.27-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.19-1.49 3.16-1.18 3.16-1.18.64 1.59.24 2.76.12 3.05a4.46 4.46 0 0 1 1.18 3.1c0 4.43-2.7 5.41-5.28 5.69.42.36.79 1.07.79 2.16v3.16c0 .3.2.67.8.55A11.5 11.5 0 0 0 12 .8Z"/>',
  pen: '<path d="M13 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6M10 11l8-8a2.2 2.2 0 0 1 3 3l-8 8-4 1Z"/>',
  terminal: '<path d="m4 6 6 6-6 6m9 0h7"/>',
}
export const icon = (name) =>
  `<svg class="i ${name}" viewBox="0 0 24 24" aria-hidden="true">${symbols[name]}</svg>`
const nav = { '/': '首页', '/projects/': '作品', '/archives/': '文章', '/about/': '关于' }
export const bio = '我做 Web 和移动应用，也写开发工具，最近在折腾 AI Agent。'
const github = 'https://github.com/GaryChangCN'

export function layout({ url, active, title, body, desc = bio, article = false }) {
  const name = title ? esc(title) + ' · Gary Chang' : 'Gary Chang · 个人网站'
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<meta name="description" content="${esc(desc.slice(0, 155))}">
<link rel="canonical" href="${origin}${url}">
<meta property="og:title" content="${name}">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:url" content="${origin}${url}">
<meta property="og:image" content="${origin}/assets/brand.png">
<link rel="icon" href="/assets/g.svg">
<link rel="apple-touch-icon" href="/assets/brand.png">
<link rel="alternate" type="application/rss+xml" title="Gary Chang" href="/feed.xml">
<script>try{document.documentElement.dataset.theme=localStorage.theme||'dark'}catch{}</script>
<link rel="stylesheet" href="/assets/site.css">
<script defer src="/assets/site.js"></script>
</head>
<body class="${url === '/' ? 'home' : 'inner'}">
<header class="bar"><div class="wrap bar-inner">
<a href="/" class="brand" aria-label="Gary Chang 首页"><img src="/assets/g.svg" width="36" height="36" alt="">GaryChang</a>
<nav aria-label="主导航">${Object.entries(nav)
    .map(
      ([href, label]) =>
        `<a href="${href}" ${active === href ? 'aria-current="page"' : ''}>${label}</a>`,
    )
    .join('')}</nav>
<div class="actions"><button class="circle" id="find" aria-label="搜索作品和文章" title="搜索（/）">${icon('search')}</button>
<button class="circle" id="theme" aria-label="切换深色模式" title="切换明暗主题">${icon('moon')}${icon('sun')}</button></div>
</div></header>
<main class="${url === '/' || url === '/projects/' ? 'full' : 'wrap'}">${body}</main>
<footer class="wrap"><span>© 2016–2026 Gary Chang</span><a href="${github}">GitHub</a><a href="/feed.xml">RSS</a><a href="mailto:garychangcn@hotmail.com">联系我</a></footer>
<dialog aria-label="搜索作品和文章"><div class="query">${icon('search')}<input aria-label="搜索" type="search" placeholder="搜索作品、文章、标签…" autofocus><button aria-label="关闭搜索">${icon('close')}</button></div><div id="results" aria-live="polite"></div></dialog>
</body>
</html>
`
}

function productIcon(p) {
  return p.icon
    ? `<img class="app-icon" src="${p.icon}" width="72" height="72" alt="">`
    : `<span class="app-icon fallback">${icon('terminal')}</span>`
}

export function introduction(about, postCount) {
  return `<section class="intro wrap" aria-labelledby="name">
    <div>
      <p class="hello">你好，我是</p>
      <h1 id="name" lang="en">Gary Chang<span>.</span></h1>
      <p class="bio">${esc(about.intro || bio)}</p>
      <p class="since">从 2016 年写到现在，这里有 <a href="/archives/">${postCount} 篇文章</a>。</p>
      <div class="social">
        <a href="${github}">${icon('github')}GitHub</a>
        <a href="mailto:garychangcn@hotmail.com">${icon('mail')}联系我</a>
        ${about.city ? `<span>${icon('pin')}${esc(about.city)}</span>` : ''}
      </div>
    </div>
    <img class="desk" src="/assets/desk.svg" width="540" height="314" alt="">
  </section>`
}

function showcase(p) {
  const pictures = p.screens || []
  const artwork = pictures
    .map((src, i) => `<img src="${src}" alt="${i ? '' : esc(p.alt || p.title)}">`)
    .join('')
  return `<a class="showcase ${p.accent || 'slate'}" href="${esc(p.url)}" target="_blank" rel="noopener">
    <h3>${productIcon(p)}${esc(p.title)}${icon('out')}</h3>
    <p>${esc(p.summary || p.text)}</p>
    ${artwork ? `<div class="art ${pictures.length === 3 ? 'phones' : 'wide'}">${artwork}</div>` : ''}
  </a>`
}

export function highlights(items) {
  if (!items.length) return ''
  return `<section class="work wrap">
    ${heading('精选作品', 'grid', '/projects/', '全部作品')}
    <div class="previews">${items.map(showcase).join('')}</div>
  </section>`
}

function projectCard(p) {
  return `<article class="card" data-platform="${esc(p.platform)}" data-link="${p.site ? 'site' : ''} ${p.repo ? 'repo' : ''}">
    ${productIcon(p)}
    <div><h3><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}${icon('out')}</a></h3>
    <p>${esc(p.text)}</p>
    <div class="badges"><span>${esc(p.platform)}</span>${p.site ? '<span>官网</span>' : ''}
    ${p.repo ? `<a href="${esc(p.repo)}" target="_blank" rel="noopener" aria-label="${esc(p.title)} 的 GitHub 仓库">${icon('github')}GitHub</a>` : ''}</div></div>
  </article>`
}

export function catalog(projects, picks) {
  const platforms = [...new Set(projects.map((p) => p.platform))].sort()
  const options = [
    ['', '全部'],
    ...platforms.map((name) => ['platform:' + name, name]),
    ['site', '独立官网'],
    ['repo', '公开仓库'],
  ]
  const filters = options
    .map(
      ([value, label], i) =>
        `<button data-filter="${esc(value)}" aria-pressed="${i === 0}">${esc(label)}</button>`,
    )
    .join('')
  const group = (title, items) =>
    items.length
      ? `<section class="group"><h2>${title}</h2><div class="cards">${items.map(projectCard).join('')}</div></section>`
      : ''
  return `<div class="catalog wrap">
    <div class="catalog-title"><h1>我的作品</h1>
    <p>${projects.length} 个作品 <span>·</span> ${platforms.length} 个平台 <span>·</span> ${projects.filter((p) => p.repo).length} 个公开仓库</p>
    <div class="filters" role="group" aria-label="筛选作品">${filters}</div></div>
    <p role="status" class="status" hidden></p>
    ${group('精选作品', picks)}${group(
      '更多作品',
      projects.filter((p) => !picks.includes(p)),
    )}
  </div>`
}

export function rows(items) {
  return `<div class="rows">${items.map((p) => `<a href="${p.url}"><strong>${esc(p.title)}</strong><span>${esc(p.tags.slice(0, 2).join(' · '))}</span><time>${p.day}</time>${icon('next')}</a>`).join('')}</div>`
}

export function heading(title, symbol, link, more) {
  return `<div class="head"><h2>${icon(symbol)}${title}</h2><a href="${link}">${more}${icon('arrow')}</a></div>`
}

export function postBody(post, newer, older) {
  const toc =
    post.toc.length < 3
      ? ''
      : `<details><summary>文章目录</summary>${post.toc.map((t) => `<a href="#${encodeURIComponent(t.id)}">${esc(t.label)}</a>`).join('')}</details>`
  const links = (group, names) =>
    names
      .map((t) => `<a href="${taxonomy(group, t)}">${group === 'tags' ? '# ' : ''}${esc(t)}</a>`)
      .join('')
  return `<article class="paper">
    <a class="back" href="/archives/">← 全部文章</a>
    <h1>${esc(post.title)}</h1>
    <div class="meta"><time>${post.day}</time>${links('categories', post.categories)}${links('tags', post.tags)}</div>
    ${toc}<div class="prose">${post.html}</div>
    <div class="related">${newer ? `<a href="${newer.url}">← ${esc(newer.title)}</a>` : ''}${older ? `<a href="${older.url}">${esc(older.title)} →</a>` : ''}</div>
  </article>`
}
