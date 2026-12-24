-- ============================================================
--  ProjeVitrini veritabanı kurulumu
--  Supabase panelinde: SQL Editor → New query → bu dosyanın
--  tamamını yapıştır → Run. Bir kez çalıştırman yeterli;
--  yanlışlıkla iki kez çalıştırırsan da sorun çıkmaz.
-- ============================================================

-- 1) Projeler tablosu --------------------------------------------------------
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slug          text not null unique
                  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  title         text not null check (char_length(title) between 1 and 120),
  tagline       text check (char_length(tagline) <= 200),
  team_name     text check (char_length(team_name) <= 80),
  team_members  text check (char_length(team_members) <= 2000),
  category      text,
  status        text,
  purpose       text check (char_length(purpose) <= 6000),
  description   text check (char_length(description) <= 10000),
  work_done     text check (char_length(work_done) <= 10000),
  achievements  text check (char_length(achievements) <= 3000),
  technologies  text check (char_length(technologies) <= 400),
  github_url    text check (char_length(github_url) <= 300),
  demo_url      text check (char_length(demo_url) <= 300),
  video_url     text check (char_length(video_url) <= 300),
  contact_email text check (char_length(contact_email) <= 120),
  images        jsonb not null default '[]'::jsonb,
  files         jsonb not null default '[]'::jsonb,
  is_published  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists projects_published_idx on public.projects (is_published, updated_at desc);
create index if not exists projects_owner_idx on public.projects (owner_id);

-- 2) updated_at alanını otomatik güncelle -----------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  new.owner_id = old.owner_id;  -- proje sahibi sonradan değiştirilemez
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- 3) Güvenlik kuralları (Row Level Security) --------------------------------
alter table public.projects enable row level security;

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

drop policy if exists "Yayındaki projeleri herkes görebilir" on public.projects;
create policy "Yayındaki projeleri herkes görebilir"
  on public.projects for select
  to anon, authenticated
  using (is_published = true or owner_id = (select auth.uid()));

drop policy if exists "Giriş yapan kendi projesini ekler" on public.projects;
create policy "Giriş yapan kendi projesini ekler"
  on public.projects for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Sahip kendi projesini günceller" on public.projects;
create policy "Sahip kendi projesini günceller"
  on public.projects for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Sahip kendi projesini siler" on public.projects;
create policy "Sahip kendi projesini siler"
  on public.projects for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- 4) Fotoğraf ve rapor deposu ------------------------------------------------
-- Herkese açık okuma, dosya başına en fazla 20 MB, sadece fotoğraf / PDF / DOCX / PPTX
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-files',
  'project-files',
  true,
  20971520,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Her kullanıcı sadece kendi klasörüne (kullanıcı-id/...) dosya yükleyip silebilir
drop policy if exists "Kendi klasörünü görür" on storage.objects;
create policy "Kendi klasörünü görür"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Kendi klasörüne yükler" on storage.objects;
create policy "Kendi klasörüne yükler"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Kendi dosyasını günceller" on storage.objects;
create policy "Kendi dosyasını günceller"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Kendi dosyasını siler" on storage.objects;
create policy "Kendi dosyasını siler"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Kurulum tamam. "Success. No rows returned" yazısını görmen yeterli.
