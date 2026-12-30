-- Base do app no Supabase. Rode uma vez, em um projeto novo.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- Só existe um dono: a primeira conta criada. Outras contas são recusadas.
create table privado.dono (
  unico boolean primary key default true check (unico),
  usuario uuid not null
);
alter table privado.dono enable row level security;

create function privado.registra_dono() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into privado.dono (usuario) values (new.id);
  return new;
exception when unique_violation then
  raise exception 'Este app aceita uma conta só.';
end $$;
revoke all on function privado.registra_dono() from public, anon, authenticated;
create trigger registra_dono after insert on auth.users
  for each row execute function privado.registra_dono();

create function privado.eh_dono() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.dono where usuario = (select auth.uid()))
$$;
revoke all on function privado.eh_dono() from public, anon;
grant execute on function privado.eh_dono() to authenticated;

create table public.documentos (
  colecao text not null check (colecao in ('meses','posts','pecas','config','pesquisas')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
  dados jsonb not null check (jsonb_typeof(dados) = 'object'),
  atualizado timestamptz not null default now(),
  primary key (colecao, id)
);
alter table public.documentos enable row level security;
revoke all on public.documentos from anon, authenticated;
grant select, insert, update, delete on public.documentos to authenticated;
create policy "so o dono" on public.documentos for all to authenticated
  using ((select privado.eh_dono())) with check ((select privado.eh_dono()));

create function privado.marca_hora() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado = now(); return new; end $$;
create trigger marca_hora before update on public.documentos
  for each row execute function privado.marca_hora();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('arquivos', 'arquivos', false, 52428800,
  array['video/mp4','video/webm','image/jpeg','image/png','image/webp']);
create policy "arquivos so do dono" on storage.objects for all to authenticated
  using (bucket_id = 'arquivos' and (select privado.eh_dono()))
  with check (bucket_id = 'arquivos' and (select privado.eh_dono()));
