import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

// Exercise an entire editorial round trip without writing to the working site.
const dir = fs.mkdtempSync(join(tmpdir(), 'garychang-site-'))
const file = (name) => join(dir, name)
const read = (name) => fs.readFileSync(file(name), 'utf8')
const write = (name, body) => fs.writeFileSync(file(name), body)
const run = (...args) =>
  execFileSync(process.execPath, [resolve('scripts/build.js'), ...args], { cwd: dir, stdio: 'pipe' })
try {
  for (const path of [
    'content',
    'assets',
    'show',
    'images',
    'favicon.ico',
    'favicon.png',
    '.nojekyll',
    'CNAME',
  ])
    fs.cpSync(path, file(path), { recursive: true })
  run()
  run('--check')
  const before = read('scripts/generated.json')
  const initial = read('index.html')
  assert.match(initial, /<h1[^>]*>Gary 的自留地<\/h1>/)
  assert.match(initial, /<link rel="icon" href="\/favicon\.ico">/)
  assert.match(initial, /class="intro wrap"[\s\S]+class="work wrap"[\s\S]+class="writing wrap"/)
  assert.equal((initial.match(/class="showcase /g) || []).length, 4)
  assert.match(initial, /href="https:\/\/kitedock\.garychang\.cn\/"/)
  assert.match(initial, /href="mailto:garychangcn@hotmail.com"/)
  assert.match(initial, /class="brand"[^>]*><img src="\/favicon\.ico"/)
  assert.doesNotMatch(initial, /lake\.webp|class="clock/)
  assert.match(read('projects/index.html'), /data-filter="repo"/)
  assert.match(read('projects/index.html'), /data-filter="site"/)
  write(
    'content/posts/test-roundtrip.md',
    `---
title: "测试 & 验收"
date: 2099-01-01
tags: [临时标签, JavaScriptTest]
category: 例子
---
## 标题

正文只在临时目录中出现。
`,
  )
  const testProject = `---
title: 临时应用
platform: TestPlatform
date: 2099-02-01
site: https://example.org/
featured: 1
---
临时简介。
`
  write(
    'content/projects/000-check.md',
    testProject.replace('featured: 1', 'featured: 1\nscreens: [/assets/showcase/missing.webp]'),
  )
  assert.throws(() => run(), /宽图或三张手机截图/)
  write('content/projects/000-check.md', testProject)
  assert.throws(() => run('--check'))
  run()
  run('--check')
  for (const path of [
    'feed.xml',
    'sitemap.xml',
    'archives/index.html',
    'tags/临时标签/index.html',
    'categories/例子/index.html',
    'index.html',
    'content.json',
  ]) {
    assert.ok(read(path).includes('/posts/test-roundtrip/'), path)
  }
  assert.match(read('projects/index.html'), /data-filter="platform:TestPlatform"/)
  assert.match(read('posts/test-roundtrip/index.html'), /测试 &amp; 验收/)
  for (const path of ['index.html', 'projects/index.html', 'content.json'])
    assert.match(read(path), /临时应用/)
  write('content/projects/000-check.md', testProject.replace('https:', 'javascript:'))
  assert.throws(() => run())
  fs.unlinkSync(file('content/projects/000-check.md'))
  fs.unlinkSync(file('content/posts/test-roundtrip.md'))
  run()
  assert.equal(read('scripts/generated.json'), before)
  assert.equal(read('index.html'), initial)
  assert.ok(!fs.existsSync(file('tags/临时标签/index.html')))
  assert.ok(!fs.existsSync(file('posts/test-roundtrip/index.html')))
  fs.unlinkSync(file('content/posts/3Dcube.md'))
  assert.throws(() => run(), /丢失历史文章/)
  console.log('新增与撤下作品、文章、索引联动和历史路径保护均通过')
} finally {
  fs.rmSync(dir, { recursive: true, force: true })
}
