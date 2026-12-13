-- Tee Line : VIP contributeur (chantier 6).
-- Le master (francois) nomme des joueurs « VIP contributeur ». Sur le parcours, ils mesurent au GPS
-- le drapeau du jour ou un départ (par couleur) et envoient un « relevé ». Le master valide ou refuse
-- (avec un commentaire). Un relevé validé devient une « surcharge » : l'app la lit par-dessus les
-- fichiers data*.json, pour tous les joueurs, même sans compte. Les relevés du master s'appliquent
-- tout de suite. Un drapeau validé reste en place jusqu'au prochain relevé validé.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Le statut : un drapeau à part, qui ne touche pas au type de compte (un abonné le reste)
alter table public.profils add column if not exists contributeur boolean not null default false;
alter table public.profils add column if not exists vip_depuis timestamptz;

-- 2. Les emplacements corrigés, lus par tout le monde ------------------------
create table if not exists public.surcharges (
  parcours text not null,
  trou     int  not null check (trou between 1 and 18),
  genre    text not null check (genre in ('drapeau','depart')),
  couleur  text not null default '' check (couleur in ('','white','yellow','blue','red','orange','black')),
  lat      double precision not null,
  lon      double precision not null,
  releve   bigint,
  maj      timestamptz not null default now(),
  primary key (parcours, trou, genre, couleur)
);
alter table public.surcharges enable row level security;
drop policy if exists "surcharges: lecture libre" on public.surcharges;
create policy "surcharges: lecture libre" on public.surcharges for select to anon, authenticated using (true);
revoke insert, update, delete on public.surcharges from anon, authenticated;
grant select on public.surcharges to anon, authenticated;

-- 3. Les relevés envoyés par les contributeurs -------------------------------
create table if not exists public.releves (
  id          bigint generated always as identity primary key,
  auteur      uuid not null references public.profils(id) on delete cascade,
  parcours    text not null,
  trou        int  not null check (trou between 1 and 18),
  genre       text not null check (genre in ('drapeau','depart')),
  couleur     text not null default '' check (couleur in ('','white','yellow','blue','red','orange','black')),
  lat         double precision not null,
  lon         double precision not null,
  ancien_lat  double precision,          -- où l'app plaçait le point avant (pour l'avant / après)
  ancien_lon  double precision,
  precision_m real not null check (precision_m >= 0 and precision_m <= 8),
  duree_s     int,
  nb          int,
  note        text check (char_length(note) <= 200),
  statut      text not null default 'attente' check (statut in ('attente','valide','refuse')),
  commentaire text check (char_length(commentaire) <= 300),
  cree_le     timestamptz not null default now(),
  decide_le   timestamptz,
  vu_le       timestamptz                -- le contributeur a vu la réponse
);
create index if not exists releves_attente on public.releves(cree_le) where statut = 'attente';
create index if not exists releves_auteur on public.releves(auteur);
alter table public.releves enable row level security;
drop policy if exists "releves: les miens ou master" on public.releves;
create policy "releves: les miens ou master" on public.releves for select to authenticated
  using (auteur = auth.uid() or public.mon_type() = 'master');
revoke insert, update, delete on public.releves from anon, authenticated;
grant select on public.releves to authenticated;

-- 4. Fonctions ------------------------------------------------------------------
create or replace function public.est_master() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select type_compte = 'master' from public.profils where id = auth.uid()), false)
$$;

-- Envoyer un relevé (VIP contributeur ou master). Celui du master s'applique tout de suite.
create or replace function public.proposer_releve(
  p_parcours text, p_trou int, p_genre text, p_couleur text, p_lat double precision, p_lon double precision,
  p_ancien_lat double precision, p_ancien_lon double precision, p_precision real, p_duree int, p_nb int, p_note text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m boolean := public.est_master(); r public.releves;
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then raise exception 'non connecté' using errcode = '42501'; end if;
  if not m and not coalesce((select contributeur from public.profils where id = auth.uid()), false) then
    raise exception 'réservé aux VIP contributeurs' using errcode = '42501'; end if;
  if p_precision is null or p_precision > 8 then raise exception 'précision trop faible' using errcode = '22023'; end if;
  if p_genre = 'drapeau' then p_couleur := ''; end if;
  if p_genre = 'depart' and coalesce(p_couleur, '') = '' then raise exception 'couleur manquante' using errcode = '22023'; end if;
  if (select count(*) from public.releves where auteur = auth.uid() and statut = 'attente') >= 30 then
    raise exception 'trop de relevés en attente' using errcode = '53400'; end if;
  insert into public.releves(auteur, parcours, trou, genre, couleur, lat, lon, ancien_lat, ancien_lon, precision_m, duree_s, nb, note,
                             statut, decide_le, vu_le)
  values (auth.uid(), p_parcours, p_trou, p_genre, coalesce(p_couleur, ''), p_lat, p_lon, p_ancien_lat, p_ancien_lon, p_precision,
          p_duree, p_nb, nullif(left(trim(coalesce(p_note, '')), 200), ''),
          case when m then 'valide' else 'attente' end, case when m then now() end, case when m then now() end)
  returning * into r;
  if m then
    insert into public.surcharges(parcours, trou, genre, couleur, lat, lon, releve, maj)
    values (r.parcours, r.trou, r.genre, r.couleur, r.lat, r.lon, r.id, now())
    on conflict (parcours, trou, genre, couleur) do update set lat = excluded.lat, lon = excluded.lon, releve = excluded.releve, maj = now();
  end if;
  return jsonb_build_object('id', r.id, 'statut', r.statut);
end $$;

-- Valider ou refuser (master)
create or replace function public.decider_releve(p_id bigint, p_valider boolean, p_commentaire text)
returns void language plpgsql security definer set search_path = public as $$
declare r public.releves;
begin
  if not public.est_master() then raise exception 'réservé au master' using errcode = '42501'; end if;
  update public.releves set statut = case when p_valider then 'valide' else 'refuse' end, decide_le = now(), vu_le = null,
         commentaire = nullif(left(trim(coalesce(p_commentaire, '')), 300), '')
   where id = p_id and statut = 'attente' returning * into r;
  if r.id is null then raise exception 'relevé introuvable ou déjà traité' using errcode = 'P0002'; end if;
  if p_valider then
    insert into public.surcharges(parcours, trou, genre, couleur, lat, lon, releve, maj)
    values (r.parcours, r.trou, r.genre, r.couleur, r.lat, r.lon, r.id, now())
    on conflict (parcours, trou, genre, couleur) do update set lat = excluded.lat, lon = excluded.lon, releve = excluded.releve, maj = now();
  end if;
end $$;

-- Délivrer ou retirer le statut (master). Le type de compte ne change pas.
create or replace function public.donner_statut(p_joueur uuid, p_vip boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.est_master() then raise exception 'réservé au master' using errcode = '42501'; end if;
  update public.profils set contributeur = p_vip, vip_depuis = case when p_vip then coalesce(vip_depuis, now()) else null end
   where id = p_joueur;
end $$;

-- Liste des comptes pour le master (recherche par pseudo). Pas d'email.
create or replace function public.comptes_master(p_q text)
returns table(id uuid, pseudo text, type_compte public.type_compte, contributeur boolean, vip_depuis timestamptz,
              cree_le timestamptz, parties bigint, valides bigint, refuses bigint, attente bigint, prec_moy real, dernier timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.est_master() then raise exception 'réservé au master' using errcode = '42501'; end if;
  return query
  select p.id, p.pseudo, p.type_compte, p.contributeur, p.vip_depuis, p.cree_le,
         (select count(*) from public.parties x where x.joueur = p.id),
         (select count(*) from public.releves r where r.auteur = p.id and r.statut = 'valide'),
         (select count(*) from public.releves r where r.auteur = p.id and r.statut = 'refuse'),
         (select count(*) from public.releves r where r.auteur = p.id and r.statut = 'attente'),
         (select avg(r.precision_m)::real from public.releves r where r.auteur = p.id),
         (select max(r.cree_le) from public.releves r where r.auteur = p.id)
    from public.profils p
    join auth.users u on u.id = p.id
   where not coalesce(u.is_anonymous, false)
     and (coalesce(trim(p_q), '') = '' or p.pseudo ilike '%' || trim(p_q) || '%')
   order by p.contributeur desc, p.pseudo nulls last
   limit 60;
end $$;

-- Le contributeur a vu les réponses à ses relevés
create or replace function public.releves_vus() returns void
language sql security definer set search_path = public as $$
  update public.releves set vu_le = now() where auteur = auth.uid() and statut <> 'attente' and vu_le is null
$$;

do $$ declare f text; begin
  foreach f in array array['est_master()','proposer_releve(text, int, text, text, double precision, double precision, double precision, double precision, real, int, int, text)',
    'decider_releve(bigint, boolean, text)','donner_statut(uuid, boolean)','comptes_master(text)','releves_vus()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
