-- Tee Line : un membre demande à devenir VIP contributeur (rubrique de « Signaler un problème »),
-- le master accepte ou refuse depuis l'Espace master (onglet Joueurs).
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Une candidature par joueur : en attente, acceptée ou refusée (il peut redemander après un refus)
create table if not exists public.candidatures (
  auteur    uuid primary key references public.profils(id) on delete cascade,
  statut    text not null default 'attente' check (statut in ('attente','acceptee','refusee')),
  cree_le   timestamptz not null default now(),
  decide_le timestamptz
);
create index if not exists candidatures_attente on public.candidatures(cree_le desc) where statut = 'attente';
alter table public.candidatures enable row level security;
drop policy if exists "candidatures: la mienne ou master" on public.candidatures;
create policy "candidatures: la mienne ou master" on public.candidatures for select to authenticated
  using (auteur = auth.uid() or public.est_master());
-- écriture seulement par les fonctions ci-dessous
revoke all on public.candidatures from anon, authenticated;
grant select on public.candidatures to authenticated;

-- 2. Demander (membre connecté, pas invité, pas déjà VIP ni master)
create or replace function public.demander_contributeur()
returns text language plpgsql security definer set search_path = public as $$
declare p public.profils;
begin
  if auth.uid() is null or public.suis_anonyme() then raise exception 'réservé aux membres' using errcode = '42501'; end if;
  select * into p from public.profils where id = auth.uid();
  if p.id is null then raise exception 'compte introuvable'; end if;
  if p.contributeur or p.type_compte = 'master' then return 'acceptee'; end if;
  insert into public.candidatures as c (auteur) values (auth.uid())
    on conflict (auteur) do update set statut = 'attente', cree_le = now(), decide_le = null
    where c.statut <> 'attente';
  return 'attente';
end $$;

-- 3. Décider (master) : accepter = statut VIP contributeur, comme l'interrupteur de l'onglet Joueurs
create or replace function public.decider_candidature(p_joueur uuid, p_ok boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.est_master() then raise exception 'réservé au master' using errcode = '42501'; end if;
  update public.candidatures set statut = case when p_ok then 'acceptee' else 'refusee' end, decide_le = now()
   where auteur = p_joueur;
  if p_ok then
    update public.profils set contributeur = true, vip_depuis = coalesce(vip_depuis, now()) where id = p_joueur;
  end if;
end $$;

-- 4. L'interrupteur VIP du master règle aussi une candidature en attente
create or replace function public.donner_statut(p_joueur uuid, p_vip boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.est_master() then raise exception 'réservé au master' using errcode = '42501'; end if;
  update public.profils set contributeur = p_vip, vip_depuis = case when p_vip then coalesce(vip_depuis, now()) else null end
   where id = p_joueur;
  if p_vip then
    update public.candidatures set statut = 'acceptee', decide_le = now() where auteur = p_joueur and statut = 'attente';
  end if;
end $$;

do $$ declare f text;
begin
  foreach f in array array['demander_contributeur()','decider_candidature(uuid, boolean)','donner_statut(uuid, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
