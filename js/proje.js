import {
  DEMO, sb, el, initHeader, textBlock, safeUrl, youtubeId, splitTags, splitLines,
  projectLink, displayLink, copyText, toast, fmtDate, fmtSize, trError, SITE_NAME,
} from './app.js';
import { DEMO_PROJECTS } from './demo-data.js';

const root = document.getElementById('project-root');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');

function getSlug() {
  const m = location.pathname.match(/^\/p\/([^/?#]+)/);
  if (m) return decodeURIComponent(m[1]);
  return new URLSearchParams(location.search).get('p');
}

function setMeta(name, content) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = el('meta', { name });
    document.head.append(tag);
  }
  tag.setAttribute('content', content);
}

function openImage(img) {
  lightboxImg.src = img.url;
  lightboxImg.alt = img.alt || '';
  if (typeof lightbox.showModal === 'function') lightbox.showModal();
  else window.open(img.url, '_blank', 'noopener');
}
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) lightbox.close();
});

function section(title, ...content) {
  const parts = content.filter(Boolean);
  if (!parts.length) return null;
  return el('section', { class: 'p-section' }, el('h2', { class: 'p-section-title' }, title), ...parts);
}

function listBlock(text, className) {
  const lines = splitLines(text);
  if (!lines.length) return null;
  return el('ul', { class: className }, lines.map((l) => el('li', {}, l)));
}

function specRow(term, value) {
  if (!value || (Array.isArray(value) && !value.length)) return null;
  return [el('dt', {}, term), el('dd', {}, value)];
}

function render(p, isOwnerDraft) {
  document.title = `${p.title} | ${SITE_NAME}`;
  setMeta('description', p.tagline || p.title);

  const link = projectLink(p.slug);
  const images = (Array.isArray(p.images) ? p.images : [])
    .filter((i) => i && safeUrl(i.url))
    .map((i) => ({ ...i, url: safeUrl(i.url) }));
  const files = (Array.isArray(p.files) ? p.files : []).filter(Boolean);
  const videoId = youtubeId(p.video_url);
  const github = safeUrl(p.github_url);
  const demo = safeUrl(p.demo_url);
  const tags = splitTags(p.technologies);
  const members = splitLines(p.team_members);

  // Başlık bölümü
  const head = el(
    'header',
    { class: 'p-head' },
    el('h1', { class: 'p-title' }, p.title),
    p.tagline ? el('p', { class: 'p-tagline' }, p.tagline) : null,
    el(
      'div',
      { class: 'p-linkbar' },
      el('code', { class: 'p-link', title: link }, displayLink(p.slug)),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-small btn-ink',
          onclick: async () => {
            const ok = await copyText(link);
            toast(ok ? 'Link kopyalandı.' : 'Kopyalanamadı, linki adres çubuğundan al.', ok ? 'ok' : 'err');
          },
        },
        'Linki kopyala'
      ),
      el('button', { type: 'button', class: 'btn btn-small btn-ghost', onclick: () => window.print() }, 'PDF olarak kaydet')
    )
  );

  const cover = images[0]
    ? el(
        'figure',
        { class: 'p-cover' },
        el('img', {
          src: images[0].url,
          alt: `${p.title} kapak fotoğrafı`,
          onclick: () => openImage({ url: images[0].url, alt: `${p.title} kapak fotoğrafı` }),
        })
      )
    : null;

  // Ana içerik
  const gallery =
    images.length > 1
      ? el(
          'div',
          { class: 'gallery' },
          images.slice(1).map((img, i) =>
            el(
              'button',
              { type: 'button', class: 'gallery-item', onclick: () => openImage({ url: img.url, alt: `${p.title} fotoğraf ${i + 2}` }) },
              el('img', { src: img.url, alt: `${p.title} fotoğraf ${i + 2}`, loading: 'lazy' })
            )
          )
        )
      : null;

  const video = videoId
    ? el(
        'div',
        { class: 'video' },
        el('iframe', {
          src: `https://www.youtube-nocookie.com/embed/${videoId}`,
          title: `${p.title} tanıtım videosu`,
          loading: 'lazy',
          allow: 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
          allowfullscreen: true,
          referrerpolicy: 'strict-origin-when-cross-origin',
        })
      )
    : null;

  const fileBlock = files.length
    ? el(
        'ul',
        { class: 'doc-list' },
        files.map((f) => {
          const url = safeUrl(f.url);
          const ext = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1] || 'dosya';
          const inner = [
            el('span', { class: 'file-ext' }, ext.toLowerCase()),
            el('span', { class: 'doc-name' }, f.name || 'Doküman'),
            f.size ? el('span', { class: 'doc-size' }, fmtSize(f.size)) : null,
          ];
          return el(
            'li',
            {},
            url ? el('a', { class: 'doc-item', href: url, target: '_blank', rel: 'noopener' }, inner) : el('span', { class: 'doc-item doc-item-disabled' }, inner)
          );
        })
      )
    : null;

  const main = el(
    'article',
    { class: 'p-main' },
    section('Amaç ve çözdüğü problem', p.purpose ? textBlock(p.purpose) : null),
    section('Proje ne yapıyor', p.description ? textBlock(p.description) : null),
    section('Şu ana kadar yapılanlar', p.work_done ? listOrText(p.work_done) : null),
    section('Tanıtım videosu', video),
    section('Fotoğraflar', gallery),
    section('Raporlar ve dokümanlar', fileBlock),
    section('Yarışmalar ve başarılar', listBlock(p.achievements, 'achievement-list'))
  );

  if (!main.children.length) {
    main.append(el('p', { class: 'muted' }, 'Bu proje için henüz ayrıntılı açıklama eklenmemiş.'));
  }

  // Künye
  const linksDd =
    github || demo
      ? el(
          'span',
          { class: 'spec-links' },
          github ? el('a', { href: github, target: '_blank', rel: 'noopener' }, 'Kaynak kod') : null,
          demo ? el('a', { href: demo, target: '_blank', rel: 'noopener' }, 'Canlı demo') : null
        )
      : null;

  const specItems = [
    specRow('Takım', p.team_name),
    specRow('Ekip', members.length ? el('ul', { class: 'member-list' }, members.map((m) => el('li', {}, m))) : null),
    specRow('Kategori', p.category),
    specRow('Aşama', p.status ? el('span', { class: 'status-dot' }, p.status) : null),
    specRow('Teknolojiler', tags.length ? el('ul', { class: 'tag-list' }, tags.map((t) => el('li', {}, t))) : null),
    specRow('Bağlantılar', linksDd),
    specRow('İletişim', p.contact_email ? el('a', { href: `mailto:${p.contact_email}` }, p.contact_email) : null),
    specRow('Güncellendi', fmtDate(p.updated_at)),
  ]
    .filter(Boolean)
    .flat();

  const aside = el(
    'aside',
    { class: 'p-side', 'aria-label': 'Proje künyesi' },
    el('h2', { class: 'spec-title' }, 'Proje künyesi'),
    el('dl', { class: 'spec' }, specItems)
  );

  const parts = [
    el('p', { class: 'back-row' }, el('a', { class: 'back-link', href: '/#projeler' }, 'Tüm projeler')),
    isOwnerDraft
      ? el(
          'div',
          { class: 'notice' },
          'Bu proje taslak. Bu sayfayı şu an sadece sen görüyorsun. Jüriye göndermeden önce ',
          el('a', { href: `/duzenle.html?id=${encodeURIComponent(p.id)}` }, 'düzenleme sayfasından'),
          ' yayınla.'
        )
      : null,
    head,
    cover,
    el('div', { class: 'p-layout' }, main, aside),
    el('p', { class: 'print-only print-link' }, `Bu dokümanın güncel hali: ${link}`),
  ];
  // replaceChildren null değerleri "null" yazısı olarak basar, o yüzden boşları ayıkla
  root.replaceChildren(...parts.filter(Boolean));
}

// "Yapılanlar" alanı satır satır yazıldıysa madde listesi, paragraf halinde yazıldıysa metin olarak göster
function listOrText(text) {
  const hasParagraphs = /\n\s*\n/.test(text);
  const lines = splitLines(text);
  if (!hasParagraphs && lines.length > 1) return el('ul', { class: 'done-list' }, lines.map((l) => el('li', {}, l)));
  return textBlock(text);
}

function notFound() {
  document.title = `Proje bulunamadı | ${SITE_NAME}`;
  setMeta('robots', 'noindex');
  root.replaceChildren(
    el(
      'div',
      { class: 'empty' },
      el('h1', {}, 'Bu proje bulunamadı'),
      el('p', {}, 'Link yanlış yazılmış, proje taslağa alınmış ya da silinmiş olabilir. Linki proje ekibine tekrar sor.'),
      el('a', { class: 'btn', href: '/#projeler' }, 'Tüm projelere göz at')
    )
  );
}

(async () => {
  const user = await initHeader();
  const slug = getSlug();
  if (!slug) return notFound();

  try {
    let project;
    if (DEMO) {
      project = DEMO_PROJECTS.find((p) => p.slug === slug);
    } else {
      const c = await sb();
      const { data, error } = await c.from('projects').select('*').eq('slug', slug).maybeSingle();
      if (error) throw error;
      project = data;
    }
    if (!project) return notFound();
    const isOwnerDraft = !project.is_published && user && project.owner_id === user.id;
    render(project, isOwnerDraft);
  } catch (err) {
    root.replaceChildren(el('div', { class: 'empty error' }, el('p', {}, 'Proje yüklenemedi: ' + trError(err))));
  }
})();
