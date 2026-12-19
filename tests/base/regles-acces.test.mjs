// Règles d'accès de la base (RLS) : qui peut lire ou modifier quoi.
// Lancer : npm run test:base   (aucun réseau, aucune écriture sur le vrai serveur)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nouvelleBase, avecJoueurs, en, admin, J, partie } from './base-locale.mjs';

let db;
const lignes = async (sql, p) => (await db.query(sql, p)).rows;
const nb = async (sql, p) => Number((await lignes(sql, p))[0].n);
async function refuse(promesse, motif) {
  await assert.rejects(promesse, e => (motif ? motif.test(e.message) : true), 'cette action aurait dû être refusée');
}
const PA = '11111111-1111-4111-8111-111111111111'; // partie du joueur A
const PB = '22222222-2222-4222-8222-222222222222'; // partie du joueur B

before(async () => {
  db = await nouvelleBase();
  await avecJoueurs(db);
  await en(db, J.A); await db.query('select public.enregistrer_partie($1::jsonb, $2::jsonb)', partie(PA, 3).map(JSON.stringify));
  await en(db, J.B); await db.query('select public.enregistrer_partie($1::jsonb, $2::jsonb)', partie(PB, 4).map(JSON.stringify));
  await admin(db);
});

test('toutes les tables publiques ont leurs règles d\'accès (RLS) activées', async () => {
  await admin(db);
  const sans = await lignes(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`);
  assert.deepEqual(sans, [], 'tables sans RLS : ' + sans.map(r => r.relname).join(', '));
});

test('sans compte : aucune donnée personnelle lisible, seules les corrections de drapeaux le sont', async () => {
  await en(db, null);
  for (const t of ['profils', 'parties', 'coups', 'releves', 'invites', 'salons', 'salon_joueurs']) {
    assert.equal(await nb(`select count(*) n from public.${t}`), 0, `table ${t} lisible sans compte`);
  }
  await refuse(db.query('select count(*) from public.retours'), /permission denied/);
  await refuse(db.query('select count(*) from public.candidatures'), /permission denied/);
  assert.ok(await nb('select count(*) n from public.surcharges') >= 0);
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie('33333333-3333-4333-8333-333333333333').map(JSON.stringify)), /permission denied/);
  await refuse(db.query('select public.supprimer_mon_compte()'), /permission denied/);
  await refuse(db.query('select * from public.comptes_master(null)'), /permission denied/);
});

test('A ne voit ni les parties ni les coups de B', async () => {
  await en(db, J.A);
  const ids = (await lignes('select id from public.parties')).map(r => r.id);
  assert.deepEqual(ids, [PA]);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PB]), 0);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PA]), 3);
});

test('A ne peut ni modifier, ni effacer, ni écraser la partie de B', async () => {
  await en(db, J.A);
  await refuse(db.query(`update public.parties set total=1 where id=$1`, [PB]), /permission denied/);
  const efface = await db.query('delete from public.parties where id=$1', [PB]);
  assert.equal(efface.affectedRows ?? 0, 0, 'A a pu effacer la partie de B');
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie(PB, 9).map(JSON.stringify)), /autre joueur/);
  await refuse(db.query(`insert into public.coups(partie,trou,numero) values ($1,1,9)`, [PB]), /permission denied/);
  await admin(db);
  assert.equal(await nb('select total n from public.parties where id=$1', [PB]), 4, 'la partie de B a changé');
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PB]), 4);
});

test('un joueur ne change que son pseudo, jamais son type de compte ni le profil d\'un autre', async () => {
  await en(db, J.A);
  await db.query(`update public.profils set pseudo='Alice' where id=$1`, [J.A]);
  await refuse(db.query(`update public.profils set type_compte='master' where id=$1`, [J.A]), /permission denied/);
  await refuse(db.query(`update public.profils set contributeur=true where id=$1`, [J.A]), /permission denied/);
  const autre = await db.query(`update public.profils set pseudo='pirate' where id=$1`, [J.B]);
  assert.equal(autre.affectedRows ?? 0, 0);
  await refuse(db.query(`insert into public.profils(id,type_compte) values (gen_random_uuid(),'master')`), /row-level security|violates/);
  const del = await db.query('delete from public.profils where id=$1', [J.A]);
  assert.equal(del.affectedRows ?? 0, 0);
  assert.equal((await lignes('select count(*)::int n from public.profils'))[0].n, 1, 'A voit d\'autres profils que le sien');
  await admin(db);
  assert.equal((await lignes(`select type_compte from public.profils where id=$1`, [J.A]))[0].type_compte, 'gratuit');
  assert.equal((await lignes(`select pseudo from public.profils where id=$1`, [J.B]))[0].pseudo, null);
});

test('le choix du club n\'est gardé que pour les abonnés', async () => {
  const P = '44444444-4444-4444-8444-444444444444', Q = '55555555-5555-4555-8555-555555555555';
  await en(db, J.A); await db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie(P, 2, 'DR').map(JSON.stringify));
  await en(db, J.ABO); await db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', partie(Q, 2, 'DR').map(JSON.stringify));
  await admin(db);
  assert.deepEqual((await lignes('select distinct club from public.coups where partie=$1', [P])).map(r => r.club), [null]);
  assert.deepEqual((await lignes('select distinct club from public.coups where partie=$1', [Q])).map(r => r.club), ['DR']);
});

test('les fonctions du master sont refusées aux autres joueurs', async () => {
  await en(db, J.A);
  await refuse(db.query('select * from public.comptes_master(null)'), /master/);
  await refuse(db.query('select public.donner_statut($1, true)', [J.A]), /master/);
  await refuse(db.query('select public.decider_candidature($1, true)', [J.A]), /master/);
  await refuse(db.query('select public.decider_releve(1, true, null)'), /master/);
  await en(db, J.M);
  assert.ok((await lignes('select * from public.comptes_master(null)')).length >= 5);
});

test('relevés GPS : réservés aux VIP, chacun ne voit que les siens, le master voit tout', async () => {
  const args = ['phare', 3, 'drapeau', '', 43.49, -1.544, 43.4901, -1.5441, 3.2, 20, 12, 'test'];
  const sql = 'select public.proposer_releve($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) r';
  await en(db, J.A); await refuse(db.query(sql, args), /VIP/);
  await en(db, J.X); await refuse(db.query(sql, args), /non connecté/);
  await en(db, J.V); const r = (await lignes(sql, args))[0].r; assert.equal(r.statut, 'attente');
  await refuse(db.query(sql, ['phare', 3, 'drapeau', '', 43.49, -1.544, null, null, 9.5, 20, 12, '']), /précision/);
  await en(db, J.B); assert.equal(await nb('select count(*) n from public.releves'), 0);
  await en(db, J.M); assert.equal(await nb('select count(*) n from public.releves'), 1);
  await db.query('select public.decider_releve($1, true, $2)', [r.id, 'ok']);
  await en(db, null); assert.equal(await nb(`select count(*) n from public.surcharges where parcours='phare' and trou=3`), 1);
});

test('retours (« Signaler un problème ») : privés, sauf pour le master ; un invité anonyme ne peut pas écrire', async () => {
  await en(db, J.A); await db.query(`insert into public.retours(auteur,texte,contexte) values ($1,'bug A','phare')`, [J.A]);
  await refuse(db.query(`insert into public.retours(auteur,texte) values ($1,'usurpé')`, [J.B]), /row-level security/);
  await en(db, J.B); assert.equal(await nb('select count(*) n from public.retours'), 0);
  const maj = await db.query(`update public.retours set lu_le=now()`); assert.equal(maj.affectedRows ?? 0, 0);
  await en(db, J.X); await refuse(db.query(`insert into public.retours(auteur,texte) values ($1,'x')`, [J.X]), /row-level security/);
  await en(db, J.M); assert.equal(await nb('select count(*) n from public.retours'), 1);
});

test('garde-fous : 600 coups au plus, trou entre 1 et 18', async () => {
  await en(db, J.A);
  const [p, c] = partie('66666666-6666-4666-8666-666666666666', 601);
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', [JSON.stringify(p), JSON.stringify(c)]), /trop de coups/);
  const [p2, c2] = partie('77777777-7777-4777-8777-777777777777', 1); c2[0].trou = 19;
  await refuse(db.query('select public.enregistrer_partie($1::jsonb,$2::jsonb)', [JSON.stringify(p2), JSON.stringify(c2)]), /check/);
});

test('« Supprimer mon compte » efface tout ce qui appartient au joueur, et seulement à lui', async () => {
  await en(db, J.A); await db.query('select public.supprimer_mon_compte()');
  await admin(db);
  assert.equal(await nb('select count(*) n from auth.users where id=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.profils where id=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.parties where joueur=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.coups where partie=$1', [PA]), 0);
  assert.equal(await nb('select count(*) n from public.retours where auteur=$1', [J.A]), 0);
  assert.equal(await nb('select count(*) n from public.parties where id=$1', [PB]), 1, 'la partie de B a disparu');
});

// Le jeu à plusieurs est éteint dans l'app, mais ses fonctions restent appelables sur le serveur.
// Ce test décrit ce qu'on attend (fonctions fermées tant que le jeu à plusieurs est en pause) :
// il est marqué « à faire » tant que la correction n'est pas appliquée (rapport, problème P-12).
test('jeu à plusieurs en pause : ses fonctions ne sont plus appelables', { todo: 'rapport P-12 : révoquer EXECUTE sur creer_salon, rejoindre_salon, publier_etat…' }, async () => {
  await en(db, J.ABO);
  await refuse(db.query(`select * from public.creer_salon('phare',1,'Abo','#e4572e','white')`), /permission denied/);
});
