import {
  DEMO, sb, el, initHeader, requireUser, slugify, safeUrl, youtubeId, projectPath,
  fmtSize, toast, trError, CATEGORIES, STATUSES, BUCKET,
} from './app.js';

const form = document.getElementById('project-form');
const errorBox = form.querySelector('.form-error');
const saveBtn = document.getElementById('save-button');
const saveStatus = document.getElementById('save-status');
const viewLink = document.getElementById('view-link');
const imageList = document.getElementById('image-list');
const fileList = document.getElementById('file-list');

const MAX_IMAGES = 12;
const MAX_IMAGE_MB = 5;
const MAX_FILE_MB = 20;

const MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const DOC_EXT = ['pdf', 'docx', 'pptx'];

const TEXT_FIELDS = [
  'title', 'tagline', 'slug', 'category', 'status', 'team_name', 'team_members', 'contact_email',
  'purpose', 'description', 'work_done', 'achievements', 'technologies', 'github_url', 'demo_url', 'video_url',
];

const state = {
  id: null,
  isNew: true,
  userId: null,
  images: [],
  files: [],
  removed: [],
  slugTouched: false,
  uploading: 0,
  dirty: false,
};

// ---------- yardımcılar ----------
function fillSelect(select, options) {
  select.replaceChildren(el('option', { value: '' }, 'Seç'), ...options.map((o) => el('option', { value: o }, o)));
}

function setError(msg) {
  errorBox.textContent = msg || '';
  errorBox.hidden = !msg;
  if (msg) errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function markDirty() {
  state.dirty = true;
  saveStatus.textContent = 'Kaydedilmemiş değişiklikler var';
}

function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

function updateViewLink() {
  const slug = form.slug.value.trim();
  if (!state.isNew && slug) {
    viewLink.href = projectPath(slug);
    viewLink.hidden = false;
  } else {
    viewLink.hidden = true;
  }
}

// ---------- dosya yükleme ----------
async function uploadFile(file, kind) {
  const ext = extOf(file.name);
  const type = MIME[ext];
  if (!type) throw new Error('invalid_mime');
  const base = slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) || 'dosya';
  const rand = Math.random().toString(36).slice(2, 7);
  const path = `${state.userId}/${state.id}/${kind}-${Date.now()}-${rand}-${base}.${ext}`;
  const c = await sb();
  const { error } = await c.storage.from(BUCKET).upload(path, file, {
    contentType: type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw error;
  const { data } = c.storage.from(BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

function setUploading(delta) {
  state.uploading += delta;
  saveBtn.disabled = state.uploading > 0 || DEMO;
  if (state.uploading > 0) saveStatus.textContent = `${state.uploading} dosya yükleniyor…`;
  else if (state.dirty) saveStatus.textContent = 'Kaydedilmemiş değişiklikler var';
}

function renderImages() {
  imageList.replaceChildren();
  state.images.forEach((img, i) => {
    imageList.append(
      el(
        'figure',
        { class: 'image-item' },
        el('img', { src: img.url, alt: `Fotoğraf ${i + 1}` }),
        i === 0 ? el('figcaption', { class: 'image-cover-label' }, 'Kapak') : null,
        el(
          'div',
          { class: 'image-tools' },
          i > 0
            ? el('button', {
                type: 'button',
                class: 'link-button',
                onclick: () => {
                  const [moved] = state.images.splice(i, 1);
                  state.images.unshift(moved);
                  markDirty();
                  renderImages();
                },
              }, 'Kapak yap')
            : null,
          el('button', {
            type: 'button',
            class: 'link-button danger',
            onclick: () => {
              const [gone] = state.images.splice(i, 1);
              if (gone.path) state.removed.push(gone.path);
              markDirty();
              renderImages();
            },
          }, 'Kaldır')
        )
      )
    );
  });
}

function renderFiles() {
  fileList.replaceChildren();
  state.files.forEach((f, i) => {
    fileList.append(
      el(
        'li',
        { class: 'file-item' },
        el('span', { class: 'file-ext' }, extOf(f.name) || 'dosya'),
        el('span', { class: 'file-name' }, f.name),
        el('span', { class: 'muted small' }, fmtSize(f.size)),
        el('button', {
          type: 'button',
          class: 'link-button danger',
          onclick: () => {
            const [gone] = state.files.splice(i, 1);
            if (gone.path) state.removed.push(gone.path);
            markDirty();
            renderFiles();
          },
        }, 'Kaldır')
      )
    );
  });
}

document.getElementById('image-input').addEventListener('change', async (e) => {
  const input = e.currentTarget;
  const picked = Array.from(input.files || []);
  input.value = '';
  if (DEMO) return toast('Demo modunda dosya yüklenemez.', 'err');
  for (const file of picked) {
    if (state.images.length >= MAX_IMAGES) {
      toast(`En fazla ${MAX_IMAGES} fotoğraf ekleyebilirsin.`, 'err');
      break;
    }
    if (!IMAGE_EXT.includes(extOf(file.name))) {
      toast(`${file.name}: sadece JPG, PNG, WEBP ya da GIF yükleyebilirsin.`, 'err');
      continue;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast(`${file.name} ${MAX_IMAGE_MB} MB'tan büyük. Fotoğrafı küçültüp tekrar dene.`, 'err');
      continue;
    }
    setUploading(1);
    try {
      const up = await uploadFile(file, 'foto');
      state.images.push(up);
      markDirty();
      renderImages();
    } catch (err) {
      toast(`${file.name}: ${trError(err)}`, 'err');
    } finally {
      setUploading(-1);
    }
  }
});

document.getElementById('file-input').addEventListener('change', async (e) => {
  const input = e.currentTarget;
  const picked = Array.from(input.files || []);
  input.value = '';
  if (DEMO) return toast('Demo modunda dosya yüklenemez.', 'err');
  for (const file of picked) {
    if (!DOC_EXT.includes(extOf(file.name))) {
      toast(`${file.name}: sadece PDF, DOCX ya da PPTX yükleyebilirsin.`, 'err');
      continue;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast(`${file.name} ${MAX_FILE_MB} MB'tan büyük.`, 'err');
      continue;
    }
    setUploading(1);
    try {
      const up = await uploadFile(file, 'rapor');
      state.files.push({ ...up, name: file.name.slice(0, 120), size: file.size });
      markDirty();
      renderFiles();
    } catch (err) {
      toast(`${file.name}: ${trError(err)}`, 'err');
    } finally {
      setUploading(-1);
    }
  }
});

// ---------- form davranışları ----------
form.title.addEventListener('input', () => {
  if (!state.slugTouched && state.isNew) form.slug.value = slugify(form.title.value);
});
form.slug.addEventListener('input', () => {
  state.slugTouched = true;
  const cleaned = form.slug.value.toLocaleLowerCase('tr-TR').replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-');
  if (cleaned !== form.slug.value) form.slug.value = cleaned;
});
form.slug.addEventListener('blur', () => {
  form.slug.value = slugify(form.slug.value);
});

const taglineCount = document.getElementById('tagline-count');
function updateCount() {
  taglineCount.textContent = `(${form.tagline.value.length}/200)`;
}
form.tagline.addEventListener('input', updateCount);

form.addEventListener('input', markDirty);
form.addEventListener('change', markDirty);

window.addEventListener('beforeunload', (e) => {
  if (state.dirty && !DEMO) {
    e.preventDefault();
    e.returnValue = '';
  }
});

function collect() {
  const v = (name) => form[name].value.trim();
  const title = v('title');
  const tagline = v('tagline');
  let slug = slugify(v('slug') || title);
  if (!title) return { error: 'Proje adını yaz.' };
  if (!tagline) return { error: 'Tek cümlelik özeti yaz. Jürinin ilk okuduğu yer burası.' };
  if (!slug) slug = `proje-${Math.random().toString(36).slice(2, 7)}`;
  if (slug.length < 2) slug = `${slug}-proje`;
  form.slug.value = slug;

  const urls = {};
  for (const name of ['github_url', 'demo_url', 'video_url']) {
    const raw = v(name);
    if (raw && !safeUrl(raw)) return { error: `"${form[name].closest('.field').querySelector('.field-label').textContent}" alanındaki bağlantı geçerli değil.` };
    urls[name] = raw ? safeUrl(raw) : '';
  }
  if (urls.video_url && !youtubeId(urls.video_url)) {
    return { error: 'Video alanına bir YouTube linki yapıştır (youtube.com/watch?v=... ya da youtu.be/...).' };
  }
  const email = v('contact_email');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'İletişim e-postası geçerli değil.' };

  return {
    row: {
      title,
      tagline: tagline.slice(0, 200),
      slug,
      category: v('category'),
      status: v('status'),
      team_name: v('team_name'),
      team_members: v('team_members'),
      contact_email: email,
      purpose: v('purpose'),
      description: v('description'),
      work_done: v('work_done'),
      achievements: v('achievements'),
      technologies: v('technologies'),
      ...urls,
      images: state.images,
      files: state.files,
      is_published: form.is_published.checked,
    },
  };
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  setError(null);
  if (DEMO) return setError('Demo modunda kaydedilemez. Önce js/config.js dosyasını doldur.');
  if (state.uploading > 0) return setError('Dosyaların yüklenmesi bitene kadar bekle.');

  const { row, error: problem } = collect();
  if (problem) return setError(problem);

  saveBtn.disabled = true;
  saveStatus.textContent = 'Kaydediliyor…';
  try {
    const c = await sb();
    if (state.isNew) {
      const { error } = await c.from('projects').insert({ id: state.id, ...row });
      if (error) throw error;
      state.isNew = false;
      history.replaceState(null, '', `/duzenle.html?id=${encodeURIComponent(state.id)}`);
      document.getElementById('form-title').textContent = 'Projeyi düzenle';
    } else {
      const { error } = await c.from('projects').update(row).eq('id', state.id);
      if (error) throw error;
    }
    // Kaldırılan dosyaları depodan sil
    if (state.removed.length) {
      await c.storage.from(BUCKET).remove(state.removed);
      state.removed = [];
    }
    state.dirty = false;
    saveStatus.textContent = row.is_published ? 'Kaydedildi ve yayında.' : 'Taslak olarak kaydedildi.';
    toast(row.is_published ? 'Kaydedildi. Proje yayında.' : 'Taslak olarak kaydedildi.');
    updateViewLink();
  } catch (err) {
    setError(trError(err));
    saveStatus.textContent = '';
  } finally {
    saveBtn.disabled = false;
  }
});

// ---------- başlangıç ----------
function fill(p) {
  for (const name of TEXT_FIELDS) {
    if (form[name] && p[name] !== null && p[name] !== undefined) form[name].value = p[name];
  }
  form.is_published.checked = !!p.is_published;
  state.images = Array.isArray(p.images) ? p.images : [];
  state.files = Array.isArray(p.files) ? p.files : [];
  state.slugTouched = true;
  renderImages();
  renderFiles();
  updateCount();
}

(async () => {
  await initHeader();
  fillSelect(document.getElementById('category-select'), CATEGORIES);
  fillSelect(document.getElementById('status-select'), STATUSES);
  document.getElementById('slug-prefix').textContent = `${location.host || 'siteadi.com'}/p/`;
  updateCount();

  if (DEMO) {
    document.getElementById('demo-note').hidden = false;
    saveBtn.disabled = true;
    return;
  }

  const user = await requireUser();
  if (!user) return;
  state.userId = user.id;

  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    state.id = crypto.randomUUID();
    state.isNew = true;
    form.title.focus();
    return;
  }

  try {
    const c = await sb();
    const { data, error } = await c.from('projects').select('*').eq('id', id).eq('owner_id', user.id).maybeSingle();
    if (error) throw error;
    if (!data) {
      setError('Bu proje bulunamadı ya da sana ait değil.');
      saveBtn.disabled = true;
      return;
    }
    state.id = data.id;
    state.isNew = false;
    document.getElementById('form-title').textContent = 'Projeyi düzenle';
    document.title = `${data.title} düzenleniyor`;
    fill(data);
    updateViewLink();
    state.dirty = false;
    saveStatus.textContent = '';
  } catch (err) {
    setError('Proje yüklenemedi: ' + trError(err));
  }
})();
