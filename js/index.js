import { DEMO, sb, el, initHeader, coverNode, projectPath, splitTags, trError, CATEGORIES } from './app.js';
import { DEMO_PROJECTS } from './demo-data.js';

const grid = document.getElementById('project-grid');
const countEl = document.getElementById('project-count');
const searchEl = document.getElementById('search');
const chipsEl = document.getElementById('category-filter');

let all = [];
let activeCategory = 'Tümü';

function normalize(s) {
  return String(s || '').toLocaleLowerCase('tr-TR');
}

function card(p) {
  const tags = splitTags(p.technologies).slice(0, 4);
  return el(
    'a',
    { class: 'project-card', href: projectPath(p.slug) },
    el('div', { class: 'project-card-media' }, coverNode(p, 'card-cover')),
    el(
      'div',
      { class: 'project-card-body' },
      el('p', { class: 'project-card-meta' }, p.category || 'Diğer', p.status ? el('span', { class: 'status-dot' }, p.status) : null),
      el('h3', { class: 'project-card-title' }, p.title),
      p.tagline ? el('p', { class: 'project-card-tagline' }, p.tagline) : null,
      el(
        'div',
        { class: 'project-card-foot' },
        p.team_name ? el('span', { class: 'project-card-team' }, p.team_name) : null,
        tags.length ? el('span', { class: 'project-card-tags' }, tags.join(', ')) : null
      )
    )
  );
}

function render() {
  const q = normalize(searchEl.value.trim());
  const list = all.filter((p) => {
    if (activeCategory !== 'Tümü' && p.category !== activeCategory) return false;
    if (!q) return true;
    return [p.title, p.tagline, p.team_name, p.technologies, p.category].some((f) => normalize(f).includes(q));
  });

  grid.replaceChildren();
  if (!all.length) {
    grid.append(
      el(
        'div',
        { class: 'empty' },
        el('h3', {}, 'Henüz yayında proje yok'),
        el('p', {}, 'İlk projeyi sen ekle; yayınladığın anda burada görünür.'),
        el('a', { class: 'btn', href: '/panel.html' }, 'Projeni ekle')
      )
    );
    countEl.textContent = '';
    return;
  }
  if (!list.length) {
    grid.append(el('div', { class: 'empty' }, el('p', {}, 'Aramana uyan proje bulunamadı. Başka bir kelime dene ya da filtreyi kaldır.')));
  } else {
    list.forEach((p) => grid.append(card(p)));
  }
  countEl.textContent = `${list.length} proje`;
}

function renderChips() {
  const used = new Set(all.map((p) => p.category).filter(Boolean));
  const cats = ['Tümü', ...CATEGORIES.filter((c) => used.has(c))];
  chipsEl.replaceChildren();
  if (cats.length <= 2) return;
  cats.forEach((c) => {
    chipsEl.append(
      el(
        'button',
        {
          type: 'button',
          class: 'chip',
          'aria-pressed': c === activeCategory ? 'true' : 'false',
          onclick: () => {
            activeCategory = c;
            renderChips();
            render();
          },
        },
        c
      )
    );
  });
}

async function load() {
  if (DEMO) {
    all = DEMO_PROJECTS;
    return;
  }
  const c = await sb();
  const { data, error } = await c
    .from('projects')
    .select('id, slug, title, tagline, team_name, category, status, technologies, images, updated_at')
    .eq('is_published', true)
    .order('updated_at', { ascending: false })
    .limit(120);
  if (error) throw error;
  all = data || [];
}

async function main() {
  initHeader();

  const host = document.getElementById('hero-host');
  if (host && location.host && !['localhost', '127.0.0.1'].includes(location.hostname)) host.textContent = location.host;

  try {
    await load();
    // Hero'daki örnek link en yeni projeyi göstersin
    if (all[0]) {
      document.getElementById('hero-slug').textContent = all[0].slug;
      document.getElementById('hero-open').href = projectPath(all[0].slug);
    } else {
      document.getElementById('hero-open').remove();
    }
    renderChips();
    render();
  } catch (err) {
    grid.replaceChildren(el('div', { class: 'empty error' }, el('p', {}, 'Projeler yüklenemedi: ' + trError(err))));
  }
  searchEl.addEventListener('input', render);
}

main();
