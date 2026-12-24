// Ortak yardımcılar: Supabase bağlantısı, menü, güvenli HTML üretimi
import { CONFIG } from './config.js';

const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Ayarlar doldurulmamışsa site "demo modunda" örnek projelerle açılır
export const DEMO =
  !CONFIG.SUPABASE_URL ||
  CONFIG.SUPABASE_URL.includes('PROJE-ID') ||
  !CONFIG.SUPABASE_KEY ||
  CONFIG.SUPABASE_KEY.includes('BURAYA');

export const SITE_NAME = CONFIG.SITE_NAME || 'ProjeVitrini';
export const BUCKET = CONFIG.BUCKET || 'project-files';

export const CATEGORIES = [
  'Yazılım',
  'Donanım ve elektronik',
  'Yapay zekâ',
  'Savunma ve havacılık',
  'Sağlık',
  'Eğitim',
  'Çevre ve enerji',
  'Tarım ve gıda',
  'Sosyal girişim',
  'Diğer',
];

export const STATUSES = ['Fikir', 'Prototip', 'Geliştiriliyor', 'Tamamlandı'];

let _client = null;

// Supabase istemcisini sadece gerektiğinde yükler
export async function sb() {
  if (DEMO) throw new Error('Demo modunda veritabanı yok. js/config.js dosyasını doldur.');
  if (!_client) {
    const { createClient } = await import(SUPABASE_CDN);
    _client = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
  }
  return _client;
}

export async function currentUser() {
  if (DEMO) return null;
  const c = await sb();
  const { data } = await c.auth.getSession();
  return data.session ? data.session.user : null;
}

// Giriş yapmamış kullanıcıyı giriş sayfasına yollar
export async function requireUser() {
  const user = await currentUser();
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    location.href = `/giris.html?next=${next}`;
    return null;
  }
  return user;
}

// Güvenli eleman üretici: metinler her zaman textContent ile basılır (XSS koruması)
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// Çok satırlı metni paragraflara böler
export function textBlock(str, className = 'prose') {
  const wrap = el('div', { class: className });
  String(str || '')
    .trim()
    .split(/\n\s*\n/)
    .forEach((para) => {
      const p = el('p');
      para.split('\n').forEach((line, i) => {
        if (i > 0) p.append(el('br'));
        p.append(document.createTextNode(line));
      });
      wrap.append(p);
    });
  return wrap;
}

const TR_MAP = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

// "Akıllı Sulama Sistemi" -> "akilli-sulama-sistemi"
export function slugify(str) {
  return String(str || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]|i̇/g, (ch) => TR_MAP[ch] || ch)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

// Sadece http/https bağlantılarına izin verir
export function safeUrl(raw) {
  if (!raw) return null;
  let value = String(raw).trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

export function youtubeId(raw) {
  const url = safeUrl(raw);
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return id && /^[A-Za-z0-9_-]{6,15}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Yerelde (localhost) /p/ yönlendirmesi çalışmadığı için ?p= kullanılır
const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);

export function projectPath(slug) {
  return IS_LOCAL ? `/proje.html?p=${encodeURIComponent(slug)}` : `/p/${encodeURIComponent(slug)}`;
}

export function projectLink(slug) {
  return `${location.origin}/p/${slug}`;
}

export function displayLink(slug) {
  return `${location.host || 'siteadi.com'}/p/${slug}`;
}

export function fmtDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

export function fmtSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export function splitTags(str) {
  return String(str || '')
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export function splitLines(str) {
  return String(str || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
}

// Kapak fotoğrafı yoksa proje adından renkli bir yer tutucu üretir
export function coverNode(project, className = 'cover') {
  const first = Array.isArray(project.images) && project.images[0];
  if (first && first.url) {
    return el('img', { class: className, src: first.url, alt: `${project.title} kapak fotoğrafı`, loading: 'lazy' });
  }
  let hash = 0;
  for (const ch of project.title || '?') hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hues = [228, 200, 262, 170, 18, 340];
  const hue = hues[hash % hues.length];
  const initials = (project.title || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toLocaleUpperCase('tr-TR');
  const node = el('div', { class: `${className} cover-placeholder`, 'aria-hidden': 'true' }, initials);
  node.style.setProperty('--ph-hue', hue);
  return node;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

let toastTimer = null;
export function toast(message, type = 'ok') {
  let box = document.getElementById('toast');
  if (!box) {
    box = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(box);
  }
  box.textContent = message;
  box.className = `toast toast-${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 3200);
}

// Supabase hata mesajlarını Türkçeleştirir
export function trError(err) {
  const msg = (err && (err.message || err.error_description)) || String(err || '');
  const map = [
    [/invalid login credentials/i, 'E-posta ya da şifre hatalı.'],
    [/user already registered/i, 'Bu e-posta ile zaten bir hesap var. Giriş yap sekmesini kullan.'],
    [/email not confirmed/i, 'E-posta adresin henüz onaylanmamış. Gelen kutundaki onay linkine tıkla.'],
    [/password should be at least/i, 'Şifre en az 6 karakter olmalı.'],
    [/email address not authorized/i, 'Onay e-postası gönderilemedi. Supabase panelinde "Confirm email" ayarını kapat (README, 2. adım).'],
    [/rate limit/i, 'Çok sık deneme yapıldı. Birkaç dakika sonra tekrar dene.'],
    [/duplicate key|23505/i, 'Bu proje linki başka bir projede kullanılıyor. Farklı bir link yaz.'],
    [/payload too large|exceeded the maximum/i, 'Dosya çok büyük. Daha küçük bir dosya seç.'],
    [/mime type|invalid_mime/i, 'Bu dosya türü desteklenmiyor. Fotoğraf için JPG/PNG/WEBP, rapor için PDF/DOCX/PPTX yükle.'],
    [/failed to fetch|networkerror/i, 'Sunucuya ulaşılamadı. İnternet bağlantını ve js/config.js ayarlarını kontrol et.'],
    [/row-level security/i, 'Bu işlem için yetkin yok. Giriş yaptığın hesabı kontrol et.'],
    [/check constraint|23514/i, 'Bir alan çok uzun ya da geçersiz karakter içeriyor. Proje linkinde sadece küçük harf, rakam ve tire kullan.'],
    [/relation .*projects.* does not exist|could not find the table/i, 'Veritabanı tablosu bulunamadı. supabase/kurulum.sql dosyasını SQL Editor’da çalıştırdın mı?'],
  ];
  for (const [re, tr] of map) if (re.test(msg)) return tr;
  return msg || 'Beklenmeyen bir hata oluştu.';
}

// Üst menüyü giriş durumuna göre ayarlar
export async function initHeader() {
  document.querySelectorAll('[data-site-name]').forEach((n) => (n.textContent = SITE_NAME));
  document.querySelectorAll('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));

  const nav = document.getElementById('site-nav');
  if (!nav) return null;

  const toggle = document.getElementById('nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  if (DEMO) {
    const banner = el(
      'div',
      { class: 'demo-banner' },
      'Demo modu: örnek projeler gösteriliyor. Kayıt ve proje ekleme için js/config.js dosyasına Supabase bilgilerini gir.'
    );
    document.body.prepend(banner);
  }

  let user = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }

  const authSlot = document.getElementById('nav-auth');
  if (authSlot) {
    authSlot.replaceChildren();
    if (user) {
      authSlot.append(
        el('a', { href: '/panel.html', class: 'nav-link' }, 'Projelerim'),
        el(
          'button',
          {
            type: 'button',
            class: 'nav-link nav-button',
            onclick: async () => {
              const c = await sb();
              await c.auth.signOut();
              location.href = '/';
            },
          },
          'Çıkış yap'
        )
      );
    } else {
      authSlot.append(el('a', { href: '/giris.html', class: 'btn btn-small' }, 'Giriş yap'));
    }
  }
  return user;
}
