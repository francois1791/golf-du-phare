// Base de test locale : une copie vide de la base Tee Line, dans la mémoire de l'ordinateur.
// PGlite = le vrai PostgreSQL, compilé pour tourner dans Node (rien à installer, aucun réseau).
// On y rejoue supabase/schema.sql puis toutes les migrations, comme sur le serveur.
// Le serveur Supabase réel n'est JAMAIS contacté par ces tests.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
export const DEPOT = path.resolve(ICI, '..', '..');

// Ce que Supabase fournit d'office et que nos scripts supposent présent :
// les rôles des requêtes (anon = sans compte, authenticated = connecté), le schéma auth
// et ses fonctions auth.uid() / auth.jwt(), les droits par défaut du schéma public.
const SUPABASE_MINIMAL = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role supabase_auth_admin nologin;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
-- comme sur Supabase : l'identité vient du jeton de la requête (request.jwt.claims)
create function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(current_setting('request.jwt.claim.sub', true),
                         (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.role() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create publication supabase_realtime;
`;

export function fichiersSql() {
  const mig = path.join(DEPOT, 'supabase', 'migrations');
  return [path.join(DEPOT, 'supabase', 'schema.sql'),
    ...fs.readdirSync(mig).filter(f => f.endsWith('.sql')).sort().map(f => path.join(mig, f))];
}

export async function nouvelleBase() {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMAL);
  for (const f of fichiersSql()) {
    try { await db.exec(fs.readFileSync(f, 'utf8')); }
    catch (e) { throw new Error(`Le script ${path.basename(f)} ne passe pas sur une base neuve : ${e.message}`); }
  }
  return db;
}

// Joueurs de test (faux identifiants, jamais envoyés nulle part)
export const J = {
  A: '00000000-0000-4000-8000-00000000000a',   // membre gratuit
  B: '00000000-0000-4000-8000-00000000000b',   // membre gratuit
  ABO: '00000000-0000-4000-8000-0000000000ab', // abonné
  M: '00000000-0000-4000-8000-00000000000d',   // master
  V: '00000000-0000-4000-8000-00000000000c',   // VIP contributeur
  X: '00000000-0000-4000-8000-00000000000e',   // invité anonyme
};

export async function avecJoueurs(db) {
  await db.exec(`reset role;
    insert into auth.users(id, email, is_anonymous) values
      ('${J.A}','a@test.invalid',false), ('${J.B}','b@test.invalid',false), ('${J.ABO}','abo@test.invalid',false),
      ('${J.M}','m@test.invalid',false), ('${J.V}','v@test.invalid',false), ('${J.X}',null,true);
    update public.profils set type_compte='abonne' where id='${J.ABO}';
    update public.profils set type_compte='master' where id='${J.M}';
    update public.profils set contributeur=true, vip_depuis=now() where id='${J.V}';`);
}

// Se mettre « dans la peau » d'une requête : sans compte (null) ou d'un joueur
export async function en(db, qui) {
  await db.exec('reset role');
  if (!qui) {
    await db.query(`select set_config('request.jwt.claims', '{"role":"anon"}', false)`);
    await db.exec('set role anon');
    return;
  }
  const claims = JSON.stringify({ sub: qui, role: 'authenticated', is_anonymous: qui === J.X });
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [claims]);
  await db.exec('set role authenticated');
}

export async function admin(db) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claims', '', false)`);
}

// Une partie au format envoyé par l'app (parties.js → rpc enregistrer_partie)
export function partie(id, n = 3, club = 'F7') {
  const p = { id, parcours: 'phare', depart: 'white', trou_debut: 1, debut: '2026-12-19T09:00:00Z', fin: null, total: n, trous: 1, scores: [n] };
  const c = Array.from({ length: n }, (_, i) => ({ trou: 1, numero: i + 1, genre: i === n - 1 ? 'trou' : 'coup', lat: 43.49 + i * 1e-4, lon: -1.544, club, metres: 100, joue_le: '2026-12-19T09:0' + i + ':00Z' }));
  return [p, c];
}
