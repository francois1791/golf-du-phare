-- PROPOSITION (non appliquée) — Tee Line sur Apple Watch, plan du 2026-12-19.
-- Ne pas copier dans supabase/migrations/ sans relecture : ce dossier part tout seul en production.
--
-- But : savoir d'où vient chaque coup (touché par le joueur, détecté par la montre, détecté puis corrigé)
-- et sur quel appareil la partie a été jouée. Les anciennes versions de l'app continuent de marcher :
-- elles n'envoient pas ces champs, les valeurs par défaut s'appliquent.
-- Relançable sans risque.

alter table public.coups   add column if not exists source    text not null default 'manuel';
alter table public.coups   add column if not exists confiance real;
alter table public.coups   add column if not exists corrige   boolean not null default false;
alter table public.parties add column if not exists appareil  text not null default 'iphone';
alter table public.parties add column if not exists fausses_alertes smallint;

do $$ begin
  alter table public.coups add constraint coups_source_ok check (source in ('manuel','auto','auto_corrige'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.coups add constraint coups_confiance_ok check (confiance is null or (confiance >= 0 and confiance <= 1));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.parties add constraint parties_appareil_ok check (appareil in ('iphone','montre','web'));
exception when duplicate_object then null; end $$;

-- Même fonction que garde_fous_base.sql (2026-12-14), avec les nouveaux champs en plus.
create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := public.est_abonne();  -- choix du club : abonnés, master et VIP
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if jsonb_typeof(coalesce(c, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(c, '[]'::jsonb)) > 600 then
    raise exception 'trop de coups' using errcode = '22023';
  end if;
  if pg_column_size(p) > 4000 then raise exception 'partie trop grosse' using errcode = '22023'; end if;
  if exists (select 1 from public.parties where id = pid and joueur <> auth.uid()) then
    raise exception 'partie d''un autre joueur';
  end if;
  insert into public.parties as t (id, joueur, parcours, depart, trou_debut, debut, fin, total, trous, scores, maj, appareil, fausses_alertes)
  values (pid, auth.uid(), p->>'parcours', p->>'depart', (p->>'trou_debut')::int,
          coalesce((p->>'debut')::timestamptz, now()), (p->>'fin')::timestamptz,
          (p->>'total')::int, (p->>'trous')::int,
          (select array_agg(v::smallint order by i) from jsonb_array_elements_text(coalesce(p->'scores','[]'::jsonb)) with ordinality s(v, i)),
          now(),
          case when p->>'appareil' in ('iphone','montre','web') then p->>'appareil' else 'iphone' end,
          case when (p->>'fausses_alertes') ~ '^[0-9]{1,3}$' then (p->>'fausses_alertes')::smallint end)
  on conflict (id) do update set
    depart = excluded.depart, trou_debut = excluded.trou_debut, fin = excluded.fin,
    total = excluded.total, trous = excluded.trous, scores = excluded.scores, maj = now(),
    appareil = excluded.appareil, fausses_alertes = excluded.fausses_alertes;
  delete from public.coups where partie = pid;
  insert into public.coups (partie, trou, numero, genre, lat, lon, club, metres, joue_le, source, confiance, corrige)
  select pid, (x->>'trou')::int, (x->>'numero')::int, coalesce(x->>'genre','coup'),
         (x->>'lat')::double precision, (x->>'lon')::double precision,
         case when clubs_ok then left(x->>'club', 4) end,
         (x->>'metres')::int,
         coalesce((x->>'joue_le')::timestamptz, now()),
         case when x->>'source' in ('manuel','auto','auto_corrige') then x->>'source' else 'manuel' end,
         case when (x->>'confiance') ~ '^[0-9.]+$' then least(greatest((x->>'confiance')::real, 0), 1) end,
         coalesce((x->>'corrige')::boolean, false)
  from jsonb_array_elements(coalesce(c, '[]'::jsonb)) x;
end $$;
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;
