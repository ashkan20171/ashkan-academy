const STORAGE_KEY = 'ashkan-academy-chat-v1'
const MAX_HISTORY = 10
const welcome = 'سلام! من دستیار آموزشی آکادمی اشکان هستم. درباره انتخاب دوره، سرفصل‌ها و مسیر یادگیری چه سؤالی دارید؟'

function readHistory() {
  try {
    const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value.slice(-MAX_HISTORY) : []
  } catch { return [] }
}
function saveHistory(messages) {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_HISTORY))) } catch { /* storage is optional */ }
}
function addMessage(list, role, content) {
  const row = document.createElement('div')
  row.className = role === 'user' ? 'aa-chat-row aa-chat-user' : 'aa-chat-row aa-chat-assistant'
  const bubble = document.createElement('div')
  bubble.className = 'aa-chat-bubble'
  bubble.textContent = content
  row.append(bubble)
  list.append(row)
  list.scrollTop = list.scrollHeight
}

export function mountChatbot() {
  if (document.querySelector('#aa-chat-launcher')) return
  const history = readHistory()
  const root = document.createElement('div')
  root.id = 'aa-chat-widget'
  root.innerHTML = `
    <button id="aa-chat-launcher" class="aa-chat-launcher" type="button" aria-label="باز کردن دستیار هوشمند" aria-expanded="false"><span class="aa-chat-launcher-icon">✦</span><span class="aa-chat-launcher-label">دستیار هوشمند</span></button>
    <section id="aa-chat-panel" class="aa-chat-panel" aria-label="گفتگو با دستیار آکادمی" hidden>
      <header class="aa-chat-header"><div class="aa-chat-avatar">A</div><div class="aa-chat-heading"><strong>دستیار Ashkan Academy</strong><span><i></i> آماده پاسخ‌گویی</span></div><button id="aa-chat-close" class="aa-chat-close" type="button" aria-label="بستن گفتگو">×</button></header>
      <div class="aa-chat-notice">پاسخ‌ها ممکن است توسط هوش مصنوعی تولید شوند؛ اطلاعات حساس حساب یا پرداخت را ارسال نکنید.</div>
      <div id="aa-chat-messages" class="aa-chat-messages" aria-live="polite"></div>
      <div class="aa-chat-suggestions"><button type="button" data-prompt="برای شروع برنامه‌نویسی کدام دوره مناسب است؟">شروع برنامه‌نویسی</button><button type="button" data-prompt="چطور دوره‌ها را پیدا کنم؟">راهنمای دوره‌ها</button></div>
      <form id="aa-chat-form" class="aa-chat-form"><label class="sr-only" for="aa-chat-input">پیام شما</label><input id="aa-chat-input" maxlength="2000" autocomplete="off" placeholder="سؤالت را اینجا بنویس..." required><button id="aa-chat-send" type="submit" aria-label="ارسال پیام">➤</button></form>
      <div class="aa-chat-footer">Ashkan Academy · Learning Support</div>
    </section>`
  document.body.append(root)
  const launcher = root.querySelector('#aa-chat-launcher')
  const panel = root.querySelector('#aa-chat-panel')
  const list = root.querySelector('#aa-chat-messages')
  const form = root.querySelector('#aa-chat-form')
  const input = root.querySelector('#aa-chat-input')
  const send = root.querySelector('#aa-chat-send')
  if (history.length) history.forEach(item => addMessage(list, item.role, item.content))
  else addMessage(list, 'assistant', welcome)

  const open = () => { panel.hidden = false; launcher.setAttribute('aria-expanded', 'true'); launcher.classList.add('is-open'); input.focus() }
  const close = () => { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.classList.remove('is-open') }
  launcher.addEventListener('click', () => panel.hidden ? open() : close())
  root.querySelector('#aa-chat-close').addEventListener('click', close)
  root.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => { input.value = button.dataset.prompt; form.requestSubmit() }))

  form.addEventListener('submit', async event => {
    event.preventDefault()
    const content = input.value.trim()
    if (!content || send.disabled) return
    const conversation = [...history, { role: 'user', content }].slice(-MAX_HISTORY)
    addMessage(list, 'user', content)
    history.push({ role: 'user', content })
    saveHistory(history)
    input.value = ''
    send.disabled = true
    send.textContent = '…'
    const typing = document.createElement('div')
    typing.className = 'aa-chat-typing'
    typing.textContent = 'دستیار در حال نوشتن است…'
    list.append(typing)
    list.scrollTop = list.scrollHeight
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: conversation }),
      })
      const raw = await response.text()
      let data = {}
      try { data = raw ? JSON.parse(raw) : {} } catch {
        throw new Error('پاسخ سرور معتبر نیست. لطفاً API را بررسی و دوباره تلاش کنید.')
      }
      if (!response.ok) throw new Error(data.error || `خطا در دریافت پاسخ (HTTP ${response.status})`)
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('پاسخ معتبری از دستیار دریافت نشد.')
      typing.remove()
      addMessage(list, 'assistant', data.answer)
      history.push({ role: 'assistant', content: data.answer })
      saveHistory(history)
    } catch (error) {
      typing.remove()
      const message = error instanceof TypeError
        ? 'ارتباط با سرور برقرار نشد. سرور Backend را با دستور npm run dev اجرا کنید.'
        : (error.message || 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.')
      addMessage(list, 'assistant', message)
    } finally {
      send.disabled = false
      send.textContent = '➤'
      input.focus()
    }
  })
}
