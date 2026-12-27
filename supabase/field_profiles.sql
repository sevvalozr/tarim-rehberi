-- TarımRehberi: kullanıcı başına tarla profili ve tema (tekrar çalıştırılabilir)
create table if not exists public.field_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  profile    jsonb not null check (jsonb_typeof(profile) = 'object' and pg_column_size(profile) < 4096),
  theme      text not null default 'light' check (theme in ('light', 'dark')),
  updated_at timestamptz not null default now()
);

-- Çoklu tarla (daha önce kurulmuş tablolara da eklenir)
alter table public.field_profiles add column if not exists fields jsonb;
alter table public.field_profiles drop constraint if exists field_profiles_fields_check;
alter table public.field_profiles add constraint field_profiles_fields_check
  check (fields is null or (jsonb_typeof(fields) = 'object' and pg_column_size(fields) < 32768));

alter table public.field_profiles enable row level security;

revoke all on public.field_profiles from anon;
grant select, insert, update, delete on public.field_profiles to authenticated;

drop policy if exists "field_profiles_select_own" on public.field_profiles;
create policy "field_profiles_select_own" on public.field_profiles
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "field_profiles_insert_own" on public.field_profiles;
create policy "field_profiles_insert_own" on public.field_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "field_profiles_update_own" on public.field_profiles;
create policy "field_profiles_update_own" on public.field_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "field_profiles_delete_own" on public.field_profiles;
create policy "field_profiles_delete_own" on public.field_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.set_field_profiles_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists field_profiles_updated_at on public.field_profiles;
create trigger field_profiles_updated_at
  before update on public.field_profiles
  for each row execute function public.set_field_profiles_updated_at();

-- Kullanıcının yalnızca kendi hesabını silebilmesi (tarlalar "on delete cascade" ile silinir)
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
