import { DEMO, sb, el, initHeader, requireUser, coverNode, projectPath, projectLink, displayLink, copyText, toast, trError, fmtDate, BUCKET } from './app.js';

const list = document.getElementById('my-projects');

function row(p, reload) {
  const published = !!p.is_published;
  return el(
    'article',
    { class: 'my-row' },
    el('div', { class: 'my-row-media' }, coverNode(p, 'thumb')),
    el(
      'div',
      { class: 'my-row-main' },
      el('h2', { class: 'my-row-title' }, el('a', { href: `/duzenle.html?id=${encodeURIComponent(p.id)}` }, p.title)),
      el(
        'p',
        { class: 'my-row-meta' },
        el('span', { class: published ? 'badge badge-live' : 'badge badge-draft' }, published ? 'Yayında' : 'Taslak'),
        el('span', { class: 'muted' }, `Son güncelleme ${fmtDate(p.updated_at)}`)
      ),
      el(
        'p',
        { class: 'my-row-link' },
        el('code', {}, displayLink(p.slug)),
        el(
          'button',
          {
            type: 'button',
            class: 'link-button',
            onclick: async () => {
              const ok = await copyText(projectLink(p.slug));
              toast(ok ? 'Link kopyalandı. Başvuru formuna yapıştırabilirsin.' : 'Kopyalanamadı, linki elle seç.', ok ? 'ok' : 'err');
            },
          },
          'Linki kopyala'
        )
      ),
      !published ? el('p', { class: 'small muted' }, 'Taslak projeleri sadece sen görürsün. Jüriye göndermeden önce yayınla.') : null
    ),
    el(
      'div',
      { class: 'my-row-actions' },
      el('a', { class: 'btn btn-small', href: `/duzenle.html?id=${encodeURIComponent(p.id)}` }, 'Düzenle'),
      el('a', { class: 'btn btn-small btn-ghost', href: projectPath(p.slug) }, 'Sayfayı aç'),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-small btn-ghost',
          onclick: async (e) => {
            e.currentTarget.disabled = true;
            try {
              const c = await sb();
              const { error } = await c.from('projects').update({ is_published: !published }).eq('id', p.id);
              if (error) throw error;
              toast(published ? 'Proje taslağa alındı.' : 'Proje yayınlandı.');
              reload();
            } catch (err) {
              toast(trError(err), 'err');
              e.currentTarget.disabled = false;
            }
          },
        },
        published ? 'Taslağa al' : 'Yayınla'
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-small btn-danger',
          onclick: async (e) => {
            if (!confirm(`"${p.title}" projesi ve yüklenen tüm dosyaları kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
            e.currentTarget.disabled = true;
            try {
              const c = await sb();
              const paths = [...(p.images || []), ...(p.files || [])].map((f) => f.path).filter(Boolean);
              if (paths.length) await c.storage.from(BUCKET).remove(paths);
              const { error } = await c.from('projects').delete().eq('id', p.id);
              if (error) throw error;
              toast('Proje silindi.');
              reload();
            } catch (err) {
              toast(trError(err), 'err');
              e.currentTarget.disabled = false;
            }
          },
        },
        'Sil'
      )
    )
  );
}

async function load(user) {
  const c = await sb();
  const { data, error } = await c
    .from('projects')
    .select('id, slug, title, is_published, images, files, updated_at')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false });
  if (error) throw error;

  list.replaceChildren();
  if (!data.length) {
    list.append(
      el(
        'div',
        { class: 'empty' },
        el('h2', {}, 'İlk projeni ekle'),
        el('p', {}, 'Projenin adını, amacını ve fotoğraflarını gir. Kaydettiğin anda projenin linki hazır olur.'),
        el('a', { class: 'btn', href: '/duzenle.html' }, 'Yeni proje ekle')
      )
    );
    return;
  }
  data.forEach((p) => list.append(row(p, () => load(user))));
}

(async () => {
  await initHeader();
  if (DEMO) {
    list.replaceChildren(
      el(
        'div',
        { class: 'empty' },
        el('h2', {}, 'Önce veritabanını bağla'),
        el('p', {}, 'Proje ekleyebilmek için js/config.js dosyasına Supabase proje adresini ve anahtarını yaz. Adımlar README.md dosyasında.')
      )
    );
    return;
  }
  const user = await requireUser();
  if (!user) return;
  const name = user.user_metadata && user.user_metadata.full_name;
  document.getElementById('who').textContent = name ? `${name} (${user.email})` : user.email;
  try {
    await load(user);
  } catch (err) {
    list.replaceChildren(el('div', { class: 'empty error' }, el('p', {}, 'Projeler yüklenemedi: ' + trError(err))));
  }
})();
