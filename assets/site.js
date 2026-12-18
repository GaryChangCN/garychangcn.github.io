const $ = (selector) => document.querySelector(selector)
const page = document.documentElement
const theme = $('#theme')
const reflectTheme = () => theme.setAttribute('aria-pressed', page.dataset.theme === 'dark')
reflectTheme()
theme.onclick = () => {
  page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark'
  try {
    localStorage.theme = page.dataset.theme
  } catch {}
  reflectTheme()
}

if ($('.clock')) {
  function update() {
    const now = new Date()
    const s = now.getUTCSeconds()
    const m = now.getUTCMinutes() + s / 60
    const h = (now.getUTCHours() + 8) % 24
    $('#hour').style.transform = `rotate(${(h + m / 60) * 30}deg)`
    $('#minute').style.transform = `rotate(${m * 6}deg)`
    $('#second').style.transform = `rotate(${s * 6}deg)`
    $('.clock').ariaLabel = $('.clock').title =
      '北京时间 ' + [h, Math.floor(m), s].map((n) => String(n).padStart(2, '0')).join(':')
  }
  update()
  setInterval(update, 1000)
}

const filters = document.querySelectorAll('[data-filter]')
for (const button of filters)
  button.onclick = () => {
    for (const item of filters) item.setAttribute('aria-pressed', item === button)
    for (const card of document.querySelectorAll('.card')) {
      card.hidden = !!button.dataset.filter && card.dataset.platform !== button.dataset.filter
    }
  }

const dialog = $('dialog')
const input = $('.query input')
const results = $('#results')
let entries
function message(text) {
  const p = document.createElement('p')
  p.textContent = text
  results.replaceChildren(p)
}
function render() {
  if (!entries) return
  const terms = input.value.toLowerCase().trim().split(/\s+/)
  const matches = entries.filter((entry) => terms.every((t) => entry.index.includes(t)))
  if (!matches.length) return message('没有匹配的内容，试试其他关键词。')
  results.replaceChildren()
  for (const item of matches) {
    const a = document.createElement('a')
    a.href = item.url
    a.textContent = item.title
    const sub = document.createElement('small')
    sub.textContent = item.platform ? '作品 · ' + item.platform : ['文章', ...item.tags].join(' · ')
    a.append(sub)
    results.append(a)
  }
  results.scrollTop = 0
}
$('#find').onclick = async () => {
  dialog.showModal()
  input.select()
  if (!entries) {
    message('正在加载…')
    try {
      const response = await fetch('/content.json')
      entries = (await response.json()).map((item) => ({
        ...item,
        index: [item.title, item.text, item.platform, ...(item.tags || [])].join(' ').toLowerCase(),
      }))
    } catch {
      return message('搜索加载失败，请稍后重试。')
    }
  }
  render()
}
input.oninput = render
$('.query button').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog || e.target.closest('a')) dialog.close()
}
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !dialog.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    $('#find').click()
  }
  if (e.key === 'Enter' && document.activeElement === input) $('#results a')?.click()
})

if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
  for (const pane of document.querySelectorAll('.card,nav,.social a,.circle')) {
    pane.onpointermove = (e) => {
      const box = pane.getBoundingClientRect()
      pane.style.setProperty('--x', e.clientX - box.left + 'px')
      pane.style.setProperty('--y', e.clientY - box.top + 'px')
    }
    pane.onpointerleave = () => {
      pane.style.removeProperty('--x')
      pane.style.removeProperty('--y')
    }
  }
}
