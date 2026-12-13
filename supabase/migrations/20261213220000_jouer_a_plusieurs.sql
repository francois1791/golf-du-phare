-- Tee Line : jouer à plusieurs (chantier 5).
-- Un abonné (ou master) crée une partie à plusieurs et montre un QR code / un code à 4 chiffres.
-- Les autres la rejoignent : avec leur compte, ou comme invité grâce à une connexion anonyme
-- Supabase (aucun email). Chacun note ses coups sur son téléphone ; un petit résumé de sa partie
-- (scores par trou, trou en cours, dernier coup) est partagé avec les autres joueurs, en direct.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Les parties à plusieurs (« salons ») -----------------------------------
create table if not exists public.salons (
  id         uuid primary key default gen_random_uuid(),
  code       text not null check (code ~ '^[0-9]{4}$'),
  hote       uuid not null references public.profils(id) on delete cascade,
  parcours   text not null,
  trou_debut int  not null default 1 check (trou_debut between 1 and 18),
  etat       text not null default 'attente' check (etat in ('attente','jeu','fini')),
  cree_le    timestamptz not null default now(),
  lance_le   timestamptz
);
-- un code n'est utilisé que par une seule partie en cours
create unique index if not exists salons_code_actif on public.salons(code) where etat <> 'fini';

-- 2. Les joueurs d'une partie (4 au plus) -----------------------------------
create table if not exists public.salon_joueurs (
  salon      uuid not null references public.salons(id) on delete cascade,
  joueur     uuid not null references public.profils(id) on delete cascade,
  prenom     text not null check (char_length(prenom) between 1 and 20),
  couleur    text not null check (couleur ~ '^#[0-9a-fA-F]{6}$'),
  depart     text check (depart in ('white','yellow','blue','red','orange','black')),
  ordre      int  not null default 1,
  invite     boolean not null default false,   -- connexion anonyme (sans compte)
  etat       jsonb not null default '{}'::jsonb, -- résumé partagé : {s:{trou:score}, t:trou en cours, k:coups, f:fini, d:dernier coup}
  maj        timestamptz not null default now(),
  rejoint_le timestamptz not null default now(),
  primary key (salon, joueur)
);
create index if not exists salon_joueurs_joueur on public.salon_joueurs(joueur);

alter table public.salons        enable row level security;
alter table public.salon_joueurs enable row level security;

-- Suis-je dans cette partie ? (security definer : évite que la règle se lise elle-même)
create or replace function public.est_membre(s uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.salon_joueurs where salon = s and joueur = auth.uid())
$$;
revoke all on function public.est_membre(uuid) from public, anon;
grant execute on function public.est_membre(uuid) to authenticated;

-- Lecture seulement entre joueurs d'une même partie ; toute écriture passe par les fonctions ci-dessous.
drop policy if exists "salons: mes parties" on public.salons;
create policy "salons: mes parties" on public.salons for select to authenticated using (public.est_membre(id));
drop policy if exists "salon_joueurs: ma partie" on public.salon_joueurs;
create policy "salon_joueurs: ma partie" on public.salon_joueurs for select to authenticated using (public.est_membre(salon));
revoke insert, update, delete on public.salons, public.salon_joueurs from anon, authenticated;

-- connexion anonyme ? (claim is_anonymous du jeton)
create or replace function public.suis_anonyme() returns boolean
language sql stable set search_path = public as $$
  select coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
$$;

-- 3. Créer une partie à plusieurs (abonnés et master) ------------------------
create or replace function public.creer_salon(p_parcours text, p_trou int, p_prenom text, p_couleur text, p_depart text)
returns table (id uuid, code text)
language plpgsql security definer set search_path = public as $$
declare s uuid; c text; essais int := 0;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if public.suis_anonyme() or public.mon_type() not in ('abonne','master') then
    raise exception 'réservé aux abonnés' using errcode = '42501';
  end if;
  -- les parties de plus de 12 h sont closes : leur code redevient libre
  update public.salons set etat = 'fini' where etat <> 'fini' and cree_le < now() - interval '12 hours';
  loop
    c := lpad((floor(random() * 10000))::int::text, 4, '0');
    begin
      insert into public.salons (code, hote, parcours, trou_debut) values (c, auth.uid(), p_parcours, coalesce(p_trou, 1))
      returning salons.id into s;
      exit;
    exception when unique_violation then
      essais := essais + 1;
      if essais > 40 then raise exception 'aucun code libre'; end if;
    end;
  end loop;
  insert into public.salon_joueurs (salon, joueur, prenom, couleur, depart, ordre)
  values (s, auth.uid(), left(coalesce(nullif(trim(p_prenom), ''), 'Hôte'), 20), p_couleur, p_depart, 1);
  return query select s, c;
end $$;
revoke all on function public.creer_salon(text, int, text, text, text) from public, anon;
grant execute on function public.creer_salon(text, int, text, text, text) to authenticated;

-- 4. Ce que voit la personne qui scanne le QR, avant de rejoindre -------------
create or replace function public.infos_salon(p_code text)
returns table (id uuid, parcours text, trou_debut int, etat text, hote_prenom text, nb int)
language sql stable security definer set search_path = public as $$
  select s.id, s.parcours, s.trou_debut, s.etat,
         (select j.prenom from public.salon_joueurs j where j.salon = s.id and j.joueur = s.hote),
         (select count(*)::int from public.salon_joueurs j where j.salon = s.id)
  from public.salons s
  where s.code = p_code and s.etat <> 'fini' and s.cree_le > now() - interval '12 hours'
$$;
revoke all on function public.infos_salon(text) from public;
grant execute on function public.infos_salon(text) to anon, authenticated;

-- 5. Rejoindre (avec un compte ou comme invité anonyme) ----------------------
create or replace function public.rejoindre_salon(p_code text, p_prenom text, p_couleur text, p_depart text)
returns table (id uuid, parcours text, trou_debut int, etat text)
language plpgsql security definer set search_path = public as $$
declare s public.salons; n int;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into s from public.salons x
   where x.code = p_code and x.etat <> 'fini' and x.cree_le > now() - interval '12 hours';
  if not found then raise exception 'code inconnu' using errcode = 'P0002'; end if;
  if exists (select 1 from public.salon_joueurs j where j.salon = s.id and j.joueur = auth.uid()) then
    update public.salon_joueurs j set prenom = left(trim(p_prenom), 20), couleur = p_couleur, depart = p_depart
     where j.salon = s.id and j.joueur = auth.uid();
  else
    select count(*) into n from public.salon_joueurs j where j.salon = s.id;
    if n >= 4 then raise exception 'partie complète' using errcode = '53400'; end if;
    insert into public.salon_joueurs (salon, joueur, prenom, couleur, depart, ordre, invite)
    values (s.id, auth.uid(), left(trim(p_prenom), 20), p_couleur, p_depart, n + 1, public.suis_anonyme());
  end if;
  -- l'invité garde son prénom comme pseudo (utile s'il crée son compte à la fin)
  update public.profils set pseudo = left(trim(p_prenom), 20) where profils.id = auth.uid() and pseudo is null;
  return query select s.id, s.parcours, s.trou_debut, s.etat;
end $$;
revoke all on function public.rejoindre_salon(text, text, text, text) from public, anon;
grant execute on function public.rejoindre_salon(text, text, text, text) to authenticated;

-- 6. Lancer (l'hôte), quitter, lire l'état, partager son résumé --------------
create or replace function public.lancer_salon(p_salon uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.salons set etat = 'jeu', lance_le = coalesce(lance_le, now())
   where id = p_salon and hote = auth.uid() and etat = 'attente';
end $$;

create or replace function public.quitter_salon(p_salon uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.salons where id = p_salon and hote = auth.uid() and etat = 'attente') then
    update public.salons set etat = 'fini' where id = p_salon;   -- l'hôte annule avant le départ
  else
    delete from public.salon_joueurs where salon = p_salon and joueur = auth.uid() and (etat = '{}'::jsonb);
  end if;
end $$;

create or replace function public.etat_salon(p_salon uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.est_membre(p_salon) then jsonb_build_object(
    'salon', (select to_jsonb(s) from public.salons s where s.id = p_salon),
    'joueurs', coalesce((select jsonb_agg(jsonb_build_object('joueur', j.joueur, 'prenom', j.prenom, 'couleur', j.couleur,
        'depart', j.depart, 'ordre', j.ordre, 'invite', j.invite, 'etat', j.etat, 'maj', j.maj) order by j.ordre)
      from public.salon_joueurs j where j.salon = p_salon), '[]'::jsonb)) end
$$;

create or replace function public.publier_etat(p_salon uuid, p_etat jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if pg_column_size(p_etat) > 4000 then raise exception 'résumé trop gros'; end if;
  update public.salon_joueurs set etat = p_etat, maj = now() where salon = p_salon and joueur = auth.uid();
  -- tout le monde a fini : la partie est close
  if not exists (select 1 from public.salon_joueurs where salon = p_salon and coalesce((etat->>'f')::boolean, false) = false) then
    update public.salons set etat = 'fini' where id = p_salon;
  end if;
end $$;

do $$ declare f text; begin
  foreach f in array array['lancer_salon(uuid)','quitter_salon(uuid)','etat_salon(uuid)','publier_etat(uuid, jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- 7. Direct : les changements arrivent aux téléphones par Supabase Realtime ---
do $$ begin
  alter publication supabase_realtime add table public.salon_joueurs;
exception when duplicate_object or undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.salons;
exception when duplicate_object or undefined_object then null; end $$;

-- 8. Invités qui n'ont pas gardé leur partie : effacés après 7 jours -----------
create or replace function public.purger_invites_anonymes() returns void
language sql security definer set search_path = public, auth as $$
  delete from auth.users where is_anonymous is true and created_at < now() - interval '7 days';
$$;
revoke all on function public.purger_invites_anonymes() from public, anon, authenticated;
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('tee-purger-invites', '17 4 * * *', 'select public.purger_invites_anonymes()');
exception when others then
  raise notice 'pg_cron indisponible : purge des invités à lancer à la main (select public.purger_invites_anonymes())';
end $$;
