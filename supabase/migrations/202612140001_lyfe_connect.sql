-- The public timeline is isolated from the two private workspace tables.
begin;
create table public.lyfe_network_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  wire text not null check(octet_length(wire) between 100 and 7200 and wire ~ '^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]{86}$')
);
create index lyfe_network_time on public.lyfe_network_posts(created_at desc);
create index lyfe_network_author on public.lyfe_network_posts(author_id);
create unique index lyfe_network_wire on public.lyfe_network_posts(md5(wire));
alter table public.lyfe_network_posts enable row level security;
revoke all on public.lyfe_network_posts from public, anon, authenticated;
grant insert(wire), delete, select(id) on public.lyfe_network_posts to authenticated;
create policy own_post on public.lyfe_network_posts for select to authenticated using ((select auth.uid())=author_id);
create policy add_post on public.lyfe_network_posts for insert to authenticated with check ((select auth.uid())=author_id);
create policy remove_post on public.lyfe_network_posts for delete to authenticated using ((select auth.uid())=author_id);
-- Return no account IDs, emails, private contact data or workspace data.
create function public.lyfe_public_posts() returns table(id uuid,wire text,mine boolean)
language sql stable security definer set search_path = ''
as $$
  select p.id,p.wire,coalesce(p.author_id=(select auth.uid()),false)
  from public.lyfe_network_posts p order by p.created_at desc limit 100
$$;
revoke all on function public.lyfe_public_posts() from public;
grant execute on function public.lyfe_public_posts() to anon,authenticated;
commit;
