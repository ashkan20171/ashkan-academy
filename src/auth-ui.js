const API = '/api'
let currentUser = null

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    })
  } catch (error) {
    if (error instanceof TypeError) throw new Error('ارتباط با سرور برقرار نشد. سرور Backend را با دستور npm run dev اجرا کنید.')
    throw error
  }
  const raw = response.status === 204 ? '' : await response.text()
  let data = null
  try { data = raw ? JSON.parse(raw) : null } catch {
    throw new Error('پاسخ سرور معتبر نیست. لطفاً وضعیت Backend را بررسی کنید.')
  }
  if (!response.ok) throw new Error(data?.error || `درخواست ناموفق بود (HTTP ${response.status}).`)
  return data
}

function showToast(message) {
  const toast = document.querySelector('#toast')
  if (toast) {
    toast.textContent = message
    toast.classList.remove('translate-y-5', 'opacity-0')
    setTimeout(() => toast.classList.add('translate-y-5', 'opacity-0'), 2600)
  }
}

function ensureModal() {
  if (document.querySelector('#aa-auth-modal')) return
  const modal = document.createElement('div')
  modal.id = 'aa-auth-modal'
  modal.className = 'aa-auth-overlay'
  modal.hidden = true
  modal.innerHTML = `
    <section class="aa-auth-dialog" role="dialog" aria-modal="true" aria-labelledby="aa-auth-title">
      <button class="aa-auth-close" type="button" aria-label="بستن">×</button>
      <div class="aa-auth-mark">A</div>
      <h2 id="aa-auth-title">به آکادمی اشکان خوش آمدید</h2>
      <p class="aa-auth-subtitle">برای ادامه مسیر یادگیری وارد حساب شوید یا ثبت‌نام کنید.</p>
      <div class="aa-auth-tabs"><button type="button" data-auth-mode="login" class="active">ورود</button><button type="button" data-auth-mode="register">ثبت‌نام</button></div>
      <form id="aa-auth-form" class="aa-auth-form">
        <label id="aa-name-wrap" hidden>نام و نام خانوادگی<input name="name" minlength="2" maxlength="80" autocomplete="name" placeholder="نام شما"></label>
        <label>ایمیل<input name="email" type="email" required autocomplete="email" placeholder="name@example.com"></label>
        <label>رمز عبور<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="current-password" placeholder="حداقل ۱۰ نویسه"></label>
        <p id="aa-auth-error" class="aa-auth-error" role="alert"></p>
        <button id="aa-auth-submit" type="submit">ورود به حساب</button>
      </form>
      <div id="aa-account-view" hidden>
        <p id="aa-account-name" class="aa-account-name"></p><p id="aa-account-email" class="aa-auth-subtitle"></p>
        <span id="aa-account-role" class="aa-role-chip"></span>
        <a id="aa-dashboard-link" href="#dashboard" class="aa-auth-secondary" style="display:block;text-align:center;text-decoration:none;margin-bottom:10px">ورود به داشبورد</a>
        <button id="aa-logout" class="aa-auth-secondary" type="button">خروج از حساب</button>
      </div>
      <small class="aa-auth-footnote">با ثبت‌نام، نقش دانشجو به حساب شما اختصاص داده می‌شود.</small>
    </section>`
  document.body.append(modal)
  const close = () => { modal.hidden = true }
  modal.querySelector('.aa-auth-close').addEventListener('click', close)
  modal.addEventListener('click', event => { if (event.target === modal) close() })
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close() })
  modal.querySelectorAll('[data-auth-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.authMode)))
  modal.querySelector('#aa-auth-form').addEventListener('submit', submitAuth)
  modal.querySelector('#aa-logout').addEventListener('click', logout)
}

function setMode(mode) {
  const modal = document.querySelector('#aa-auth-modal')
  modal.dataset.mode = mode
  modal.querySelectorAll('[data-auth-mode]').forEach(button => button.classList.toggle('active', button.dataset.authMode === mode))
  modal.querySelector('#aa-name-wrap').hidden = mode !== 'register'
  modal.querySelector('#aa-auth-title').textContent = mode === 'register' ? 'ساخت حساب کاربری' : 'به آکادمی اشکان خوش آمدید'
  modal.querySelector('#aa-auth-submit').textContent = mode === 'register' ? 'ایجاد حساب دانشجویی' : 'ورود به حساب'
  modal.querySelector('[name="password"]').autocomplete = mode === 'register' ? 'new-password' : 'current-password'
  modal.querySelector('#aa-auth-error').textContent = ''
}

async function submitAuth(event) {
  event.preventDefault()
  const modal = document.querySelector('#aa-auth-modal')
  const form = event.currentTarget
  const values = Object.fromEntries(new FormData(form))
  const mode = modal.dataset.mode || 'login'
  const button = modal.querySelector('#aa-auth-submit')
  const error = modal.querySelector('#aa-auth-error')
  button.disabled = true
  button.textContent = 'لطفاً صبر کنید…'
  error.textContent = ''
  try {
    const data = await request(`/auth/${mode === 'register' ? 'register' : 'login'}`, {
      method: 'POST', body: JSON.stringify(values),
    })
    currentUser = data.user
    renderAccountState()
    showAccount()
    showToast(mode === 'register' ? 'حساب دانشجویی شما ایجاد شد.' : 'با موفقیت وارد شدید.')
  } catch (err) {
    error.textContent = err.message
  } finally {
    button.disabled = false
    button.textContent = mode === 'register' ? 'ایجاد حساب دانشجویی' : 'ورود به حساب'
  }
}

function showAccount() {
  const modal = document.querySelector('#aa-auth-modal')
  modal.hidden = false
  modal.querySelector('#aa-auth-form').hidden = Boolean(currentUser)
  modal.querySelector('.aa-auth-tabs').hidden = Boolean(currentUser)
  modal.querySelector('#aa-account-view').hidden = !currentUser
  modal.querySelector('#aa-auth-title').textContent = currentUser ? 'حساب کاربری شما' : 'به آکادمی اشکان خوش آمدید'
  modal.querySelector('.aa-auth-subtitle').hidden = Boolean(currentUser)
  if (currentUser) {
    modal.querySelector('#aa-account-name').textContent = currentUser.name
    modal.querySelector('#aa-account-email').textContent = currentUser.email
    modal.querySelector('#aa-account-role').textContent = ({ admin: 'مدیر', instructor: 'مدرس', student: 'دانشجو' })[currentUser.role] || 'کاربر'
  }
}

async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' })
    currentUser = null
    renderAccountState()
    const modal = document.querySelector('#aa-auth-modal')
    modal.hidden = true
    showToast('از حساب خارج شدید.')
  } catch (error) { showToast(error.message) }
}

function renderAccountState() {
  document.querySelectorAll('#aa-account-button').forEach(button => {
    button.textContent = currentUser ? `سلام، ${currentUser.name}` : 'ورود / ثبت‌نام'
  })
}

export async function mountAuthUI() {
  ensureModal()
  const header = document.querySelector('header .container-page')
  if (header && !header.querySelector('#aa-account-button')) {
    const button = document.createElement('button')
    button.id = 'aa-account-button'
    button.className = 'aa-account-button'
    button.type = 'button'
    button.textContent = currentUser ? `سلام، ${currentUser.name}` : 'ورود / ثبت‌نام'
    button.addEventListener('click', () => currentUser ? (location.hash = '#dashboard') : showAccount())
    header.append(button)
  }
  try {
    const data = await request('/auth/me')
    currentUser = data.user
  } catch { currentUser = null }
  renderAccountState()
}
