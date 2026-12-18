import fs from 'node:fs'
import { parse } from 'yaml'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/common'

export const origin = 'https://garychang.cn'
export const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const plain = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
export const list = (value) => [
  ...new Set(
    [value ?? []]
      .flat()
      .map((t) => String(t).trim())
      .filter(Boolean),
  ),
]
export const slug = (s) => s.replace(/[^\p{L}\d_-]+/gu, '-').replace(/^-+|-+$/g, '')
export const taxonomy = (group, name) => '/' + group + '/' + encodeURIComponent(slug(name)) + '/'

// Only repository authors can add Markdown. Legacy articles include HTML links and local demos.
const md = new MarkdownIt({
  html: true,
  linkify: true,
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang))
      return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
    return ''
  },
})
md.renderer.rules.heading_open = (tokens, i, options, env, renderer) => {
  const label = plain(tokens[i + 1].content).replaceAll('`', '')
  const base = slug(label) || 'section'
  let id = base,
    n = 1
  while (env.ids.has(id)) id = base + '-' + ++n
  env.ids.add(id)
  tokens[i].attrSet('id', id)
  if (['h1', 'h2'].includes(tokens[i].tag)) env.toc.push({ label, id })
  return renderer.renderToken(tokens, i, options)
}

export function readFile(file) {
  const match = fs.readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]+?)\r?\n---\s*\n([\s\S]*)$/)
  if (!match) throw Error('缺少 YAML 头部 ' + file)
  const data = parse(match[1])
  if (typeof data.title !== 'string' || !data.title.trim() || !match[2].trim())
    throw Error('缺少标题或正文 ' + file)
  const toc = []
  const html = md.render(match[2], { toc, ids: new Set() })
  return { ...data, html, toc, text: plain(html) }
}

export function collection(type) {
  return fs
    .readdirSync('content/' + type)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((file) => {
      const item = readFile('content/' + type + '/' + file)
      const day = String(item.date).slice(0, 10)
      if (
        !/^\d{4}-\d\d-\d\d( ([01]\d|2[0-3]):[0-5]\d:[0-5]\d)?$/.test(item.date) ||
        new Date(day).toISOString().slice(0, 10) !== day
      )
        throw Error('日期有误 ' + file)
      const name = file.slice(0, -3)
      if (type === 'posts') {
        if (!item.permalink && !/^[a-z0-9-]+$/.test(name)) throw Error('请使用英文短文件名 ' + file)
        const url = item.permalink || '/posts/' + name + '/'
        if (!/^\/(?:posts|\d{4}\/\d\d\/\d\d)\/[\p{L}0-9 _-]+\/$/u.test(url))
          throw Error('非法路径 ' + url)
        return {
          ...item,
          day,
          url: encodeURI(url),
          tags: list(item.tags),
          categories: list(item.category),
        }
      }
      if (!item.platform || !(item.site || item.repo)) throw Error('缺少平台、官网或仓库 ' + file)
      for (const url of [item.site, item.repo].filter(Boolean)) {
        if (new URL(url).protocol !== 'https:') throw Error('请用 HTTPS ' + file)
      }
      if (item.icon && !/^\/assets\/projects\/[\w.-]+$/.test(item.icon))
        throw Error('图标位置有误 ' + file)
      if (
        item.screens &&
        (!Array.isArray(item.screens) ||
          ![1, 3].includes(item.screens.length) ||
          item.screens.some(
            (src) => !/^\/assets\/showcase\/[\w.-]+$/.test(src) || !fs.existsSync('.' + src),
          ))
      )
        throw Error('请提供一张宽图或三张手机截图 ' + file)
      if (item.accent && !['ember', 'indigo', 'sky', 'slate'].includes(item.accent))
        throw Error('展示配色有误 ' + file)
      if (item.featured != null && (!Number.isInteger(item.featured) || item.featured < 1))
        throw Error('精选顺序有误 ' + file)
      return { ...item, day, url: item.site || item.repo }
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
}
