-- Tee Line : garde-fous de la base (audit de code du 2026-12-14, points 12 et 13).
-- 13. Les parties et les coups ne s'écrivent plus directement : tout passe par enregistrer_partie,
--     qui vérifie le joueur et réserve le choix du club aux abonnés. Lire et supprimer ses parties : inchangé.
-- 12. Taille limitée : 600 coups au plus par partie, contexte des retours limité à 300 caractères.
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Enregistrer une partie : la fonction agit pour le joueur connecté (security definer)
create or replace function public.enregistrer_partie(p jsonb, c jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  pid uuid := (p->>'id')::uuid;
  clubs_ok boolean := public.est_abonne();  -- choix du club : abonnés, master et VIP
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  -- garde-fous : une partie raisonnable (18 trous, pénalités et drops compris)
  if jsonb_typeof(coalesce(c, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(c, '[]'::jsonb)) > 600 then
    raise exception 'trop de coups' using errcode = '22023';
  end if;
  if pg_column_size(p) > 4000 then raise exception 'partie trop grosse' using errcode = '22023'; end if;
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
revoke all on function public.enregistrer_partie(jsonb, jsonb) from public, anon;
grant execute on function public.enregistrer_partie(jsonb, jsonb) to authenticated;

-- 2. Plus d'écriture directe dans parties et coups
revoke insert, update on public.parties from anon, authenticated;
revoke insert, update, delete on public.coups from anon, authenticated;

-- 3. Retours : contexte court (les anciens messages ne sont pas revérifiés)
do $$ begin
  alter table public.retours add constraint retours_contexte_court check (char_length(contexte) <= 300) not valid;
exception when duplicate_object then null; end $$;
