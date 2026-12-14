-- Tee Line : niveaux de compte (2026-12-14).
-- Invité : joue seul, rejoint une partie à plusieurs. Membre (gratuit) : crée une partie à plusieurs,
-- garde ses parties. Abonné : tout (choix du club, statistiques). Master et VIP contributeur : comme
-- un abonné (offert au VIP), plus les relevés ; le master reçoit les retours (« Signaler un problème »).
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Abonné, master ou VIP contributeur ?
create or replace function public.est_abonne() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select type_compte in ('abonne','master') or contributeur from public.profils where id = auth.uid()), false)
$$;
revoke all on function public.est_abonne() from public, anon;
grant execute on function public.est_abonne() to authenticated;

-- 2. Choix du club enregistré pour les abonnés, le master et les VIP
create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := public.est_abonne();  -- choix du club : abonnés, master et VIP
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if exists (select 1 from public.parties where id = pid and joueur <> auth.uid()) then
    raise exception 'partie d''un autre joueur';
  end if;
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now())
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now();
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now())
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
end $$;

-- 3. Créer une partie à plusieurs : tout compte (pas les invités anonymes)
create or replace function public.creer_salon(p_parcours text, p_trou int, p_prenom text, p_couleur text, p_depart text)
returns table (id uuid, code text)
language plpgsql security definer set search_path = public as $$
declare s uuid; c text; essais int := 0;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if public.suis_anonyme() then
    raise exception 'réservé aux membres' using errcode = '42501';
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

-- 4. Invités enregistrés (joueurs sans téléphone) : abonnés, master et VIP
drop policy if exists "invites: créer (abonné)" on public.invites;
create policy "invites: créer (abonné)" on public.invites for insert to authenticated
  with check (hote = auth.uid() and public.est_abonne());

-- 5. Retours (« Signaler un problème ») : un compte écrit, le master lit et marque lu
create table if not exists public.retours (
  id       uuid primary key default gen_random_uuid(),
  auteur   uuid not null references public.profils(id) on delete cascade,
  texte    text not null check (char_length(texte) between 1 and 2000),
  contexte text,                       -- parcours, version de l'app, appareil
  cree_le  timestamptz not null default now(),
  lu_le    timestamptz
);
create index if not exists retours_cree on public.retours(cree_le desc);
alter table public.retours enable row level security;
drop policy if exists "retours: j'écris" on public.retours;
create policy "retours: j'écris" on public.retours for insert to authenticated
  with check (auteur = auth.uid() and not public.suis_anonyme());
drop policy if exists "retours: les miens ou master" on public.retours;
create policy "retours: les miens ou master" on public.retours for select to authenticated
  using (auteur = auth.uid() or public.mon_type() = 'master');
drop policy if exists "retours: master marque lu" on public.retours;
create policy "retours: master marque lu" on public.retours for update to authenticated
  using (public.mon_type() = 'master') with check (public.mon_type() = 'master');
revoke all on public.retours from anon;
grant select, insert, update on public.retours to authenticated;
