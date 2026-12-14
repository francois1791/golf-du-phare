-- Tee Line : sécurité de « Jouer à plusieurs » (audit du 2026-12-14, points 1, 3 et 12).
-- 1. Le résumé partagé par chaque joueur ne peut contenir que des nombres, des vrai/faux
--    et un code de club : plus aucun texte libre ne peut arriver chez les autres joueurs.
-- 3. Une partie n'accepte de nouveaux joueurs que pendant la salle d'attente.
--    Les joueurs déjà inscrits gardent leur accès (rescanner le QR en cours de partie marche).
-- 12. « f » comparé en texte (un mauvais « f » ne bloque plus la partie) ; verrou à l'arrivée
--    d'un joueur (deux scans au même instant ne donnent plus 5 joueurs).
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- Le résumé d'un joueur : {s:{trou:score}, t, k, f, d:{t,n,c,m,x,z,at,trou}}
create or replace function public.etat_valide(e jsonb) returns boolean
language sql immutable set search_path = public as $$
  select
    jsonb_typeof(e) = 'object'
    and not exists (select 1 from jsonb_object_keys(e) k where k not in ('s','t','k','f','d'))
    and coalesce(jsonb_typeof(e->'t'), 'null') in ('number','null')
    and coalesce(jsonb_typeof(e->'k'), 'null') in ('number','null')
    and coalesce(jsonb_typeof(e->'f'), 'null') in ('boolean','null')
    -- scores par trou : clés 1 à 99, valeurs nombres
    and (coalesce(jsonb_typeof(e->'s'), 'null') = 'null'
         or (jsonb_typeof(e->'s') = 'object'
             and not exists (select 1 from jsonb_each(e->'s') x
                             where x.key !~ '^[0-9]{1,2}$' or jsonb_typeof(x.value) <> 'number')))
    -- dernier coup
    and (coalesce(jsonb_typeof(e->'d'), 'null') = 'null'
         or (jsonb_typeof(e->'d') = 'object'
             and not exists (select 1 from jsonb_object_keys(e->'d') k where k not in ('t','n','c','m','x','z','at','trou'))
             and not exists (select 1 from jsonb_each(e->'d') x
                             where x.key in ('t','n','m','x','z','at') and jsonb_typeof(x.value) not in ('number','null'))
             and coalesce(jsonb_typeof(e->'d'->'trou'), 'null') in ('boolean','null')
             and (coalesce(jsonb_typeof(e->'d'->'c'), 'null') = 'null'
                  or (jsonb_typeof(e->'d'->'c') = 'string' and (e->'d'->>'c') ~ '^[A-Z0-9]{2}$'))))
$$;

create or replace function public.publier_etat(p_salon uuid, p_etat jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if pg_column_size(p_etat) > 4000 then raise exception 'résumé trop gros'; end if;
  if not public.etat_valide(p_etat) then raise exception 'résumé invalide' using errcode = '22023'; end if;
  update public.salon_joueurs set etat = p_etat, maj = now() where salon = p_salon and joueur = auth.uid();
  -- tout le monde a fini : la partie est close
  if not exists (select 1 from public.salon_joueurs where salon = p_salon and coalesce(etat->>'f', 'false') <> 'true') then
    update public.salons set etat = 'fini' where id = p_salon;
  end if;
end $$;
revoke all on function public.publier_etat(uuid, jsonb) from public, anon;
grant execute on function public.publier_etat(uuid, jsonb) to authenticated;

-- Avant de rejoindre : la partie n'est visible que pendant la salle d'attente,
-- sauf pour quelqu'un qui en fait déjà partie.
create or replace function public.infos_salon(p_code text)
returns table (id uuid, parcours text, trou_debut int, etat text, hote_prenom text, nb int)
language sql stable security definer set search_path = public as $$
  select s.id, s.parcours, s.trou_debut, s.etat,
         (select j.prenom from public.salon_joueurs j where j.salon = s.id and j.joueur = s.hote),
         (select count(*)::int from public.salon_joueurs j where j.salon = s.id)
  from public.salons s
  where s.code = p_code and s.etat <> 'fini' and s.cree_le > now() - interval '12 hours'
    and (s.etat = 'attente'
         or exists (select 1 from public.salon_joueurs j where j.salon = s.id and j.joueur = auth.uid()))
$$;
revoke all on function public.infos_salon(text) from public;
grant execute on function public.infos_salon(text) to anon, authenticated;

create or replace function public.rejoindre_salon(p_code text, p_prenom text, p_couleur text, p_depart text)
returns table (id uuid, parcours text, trou_debut int, etat text)
language plpgsql security definer set search_path = public as $$
declare s public.salons; n int;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  -- verrou : deux arrivées au même instant passent l'une après l'autre
  select * into s from public.salons x
   where x.code = p_code and x.etat <> 'fini' and x.cree_le > now() - interval '12 hours'
   for update;
  if not found then raise exception 'code inconnu' using errcode = 'P0002'; end if;
  if exists (select 1 from public.salon_joueurs j where j.salon = s.id and j.joueur = auth.uid()) then
    update public.salon_joueurs j set prenom = left(trim(p_prenom), 20), couleur = p_couleur, depart = p_depart
     where j.salon = s.id and j.joueur = auth.uid();
  else
    -- nouveau joueur : seulement avant le départ
    if s.etat <> 'attente' then raise exception 'code inconnu' using errcode = 'P0002'; end if;
    select count(*) into n from public.salon_joueurs j where j.salon = s.id;
    if n >= 4 then raise exception 'partie complète' using errcode = '53400'; end if;
    insert into public.salon_joueurs (salon, joueur, prenom, couleur, depart, ordre, invite)
    values (s.id, auth.uid(), left(trim(p_prenom), 20), p_couleur, p_depart,
            coalesce((select max(j.ordre) from public.salon_joueurs j where j.salon = s.id), 0) + 1,
            public.suis_anonyme());
  end if;
  update public.profils set pseudo = left(trim(p_prenom), 20) where profils.id = auth.uid() and pseudo is null;
  return query select s.id, s.parcours, s.trou_debut, s.etat;
end $$;
revoke all on function public.rejoindre_salon(text, text, text, text) from public, anon;
grant execute on function public.rejoindre_salon(text, text, text, text) to authenticated;
