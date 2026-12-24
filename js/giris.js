import { DEMO, sb, initHeader, currentUser, trError } from './app.js';

const params = new URLSearchParams(location.search);
// Sadece site içi yönlendirmeye izin ver
const nextRaw = params.get('next') || '/panel.html';
const next = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/panel.html';

const tabs = {
  login: [document.getElementById('tab-login'), document.getElementById('form-login')],
  register: [document.getElementById('tab-register'), document.getElementById('form-register')],
};

function showTab(name) {
  for (const [key, [tab, form]] of Object.entries(tabs)) {
    const active = key === name;
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
    form.hidden = !active;
  }
}
tabs.login[0].addEventListener('click', () => showTab('login'));
tabs.register[0].addEventListener('click', () => showTab('register'));
if (params.get('tab') === 'kayit') showTab('register');

function setError(form, msg) {
  const box = form.querySelector('.form-error');
  box.textContent = msg || '';
  box.hidden = !msg;
}

function busy(form, on, label) {
  const btn = form.querySelector('button[type="submit"]');
  if (!btn.dataset.label) btn.dataset.label = btn.textContent;
  btn.disabled = on;
  btn.textContent = on ? label : btn.dataset.label;
}

function validate(form) {
  const email = form.email.value.trim();
  const password = form.password.value;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Geçerli bir e-posta adresi yaz.';
  if (password.length < 6) return 'Şifre en az 6 karakter olmalı.';
  return null;
}

document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  setError(form, null);
  if (DEMO) return setError(form, 'Demo modundasın. Giriş için önce js/config.js dosyasına Supabase bilgilerini gir.');
  const problem = validate(form);
  if (problem) return setError(form, problem);

  busy(form, true, 'Giriş yapılıyor…');
  try {
    const c = await sb();
    const { error } = await c.auth.signInWithPassword({
      email: form.email.value.trim(),
      password: form.password.value,
    });
    if (error) throw error;
    location.href = next;
  } catch (err) {
    setError(form, trError(err));
    busy(form, false);
  }
});

document.getElementById('form-register').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  setError(form, null);
  const success = form.querySelector('.form-success');
  success.hidden = true;
  if (DEMO) return setError(form, 'Demo modundasın. Kayıt için önce js/config.js dosyasına Supabase bilgilerini gir.');
  const problem = validate(form);
  if (problem) return setError(form, problem);

  busy(form, true, 'Hesap oluşturuluyor…');
  try {
    const c = await sb();
    const { data, error } = await c.auth.signUp({
      email: form.email.value.trim(),
      password: form.password.value,
      options: {
        data: { full_name: form.name.value.trim() },
        emailRedirectTo: `${location.origin}/panel.html`,
      },
    });
    if (error) throw error;
    if (data.session) {
      location.href = next;
      return;
    }
    // E-posta onayı açıksa oturum hemen açılmaz
    success.textContent = 'Hesabın oluşturuldu. E-postana gelen onay linkine tıkla, sonra buradan giriş yap.';
    success.hidden = false;
    busy(form, false);
  } catch (err) {
    setError(form, trError(err));
    busy(form, false);
  }
});

(async () => {
  await initHeader();
  try {
    if (await currentUser()) location.href = next;
  } catch {
    /* demo modu */
  }
})();
