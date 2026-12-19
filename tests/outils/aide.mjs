// Outils communs aux tests dans le navigateur.
// - Le serveur Supabase réel est TOUJOURS coupé (aucune requête ne sort vers *.supabase.co).
// - Les erreurs JavaScript de la page sont relevées et font échouer le test.
// - Le GPS est simulé : on donne au navigateur une latitude / longitude, comme le ferait l'iPhone.
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import geo from 'geographiclib-geodesic';

export { expect };
export const DEPOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// Version testée : la bêta (/beta/) par défaut, ou l'app principale avec TEE_CHEMIN=/
export const CHEMIN = process.env.TEE_CHEMIN || '/beta/';
export const CAPTURES = path.join(DEPOT, 'docs', 'tests', 'captures');

export const GOLFS = {
  phare: { fichier: 'data.json', nom: 'Le Phare', cle: 'golfPhare', trous: 18, par: 69, depart: 'white' },
  ilbarritz: { fichier: 'data-ilbarritz.json', nom: 'Ilbarritz', cle: 'golfIlbarritz', trous: 9, par: 32, depart: 'yellow' },
  chiberta: { fichier: 'data-chiberta.json', nom: 'Chiberta', cle: 'golfChiberta', trous: 18, par: 70, depart: 'yellow' },
  imperatrice: { fichier: 'data-imperatrice.json', nom: "L'Impératrice", cle: 'golfImperatrice', trous: 9, par: 29, depart: 'yellow' },
};

const memo = {};
export function donnees(id) {
  return (memo[id] ||= JSON.parse(fs.readFileSync(path.join(DEPOT, GOLFS[id].fichier), 'utf8')));
}
export const trou = (id, n) => donnees(id).holes.find(h => h.n === n);
// Le drapeau d'un trou, tel que l'app le place : le dernier point de la ligne de jeu
export const drapeau = (id, n) => trou(id, n).p.at(-1);

// Coordonnées de la carte (mètres « x, z » du fichier de données) → latitude / longitude.
// C'est l'inverse exact de la projection écrite dans le fichier (proj) : la vraie position du point.
export function versLatLon(id, [x, z]) {
  const p = donnees(id).proj;
  return { latitude: p.lat0 - z / p.my, longitude: p.lon0 + x / p.mx };
}
// Distance de référence, calculée indépendamment de l'app : géodésique sur l'ellipsoïde WGS84 (celui du GPS),
// avec la bibliothèque de C. Karney (précision au nanomètre).
export function distanceVraie(a, b) {
  return geo.Geodesic.WGS84.Inverse(a.latitude, a.longitude, b.latitude, b.longitude).s12;
}
// Points répartis le long de la ligne de jeu, du départ jusqu'à « avant » mètres du drapeau
export function marche(id, n, nb = 6, avant = 8) {
  const L = trou(id, n).p, seg = [];
  let tot = 0;
  for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); seg.push([L[i - 1], L[i], d]); tot += d; }
  const pts = [];
  for (let k = 0; k < nb; k++) {
    let s = (tot - avant) * k / (nb - 1);
    for (const [a, b, d] of seg) { if (s <= d || seg.at(-1)[0] === a) { const t = Math.min(1, s / d); pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); break; } s -= d; }
  }
  return pts;
}

// Messages de la console qui ne sont pas des bugs : le serveur Supabase est volontairement coupé pendant les tests
const ATTENDU = /supabase|ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to fetch|Load failed|GPU stall|GL Driver|WebGL: INVALID_ENUM|Unrecognized feature|net::ERR_ABORTED/i;

export const test = base.extend({
  journal: [async ({ page, context }, use, info) => {
    const j = { erreurs: [], console: [], requetes: [], supabase: [], geoloc: [] };
    await context.route(/supabase\.co/, r => { j.supabase.push(`${r.request().method()} ${r.request().url()}`); return r.abort('internetdisconnected'); });
    page.on('pageerror', e => j.erreurs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!ATTENDU.test(t)) j.console.push(`[${m.type()}] ${t}`); } });
    page.on('request', r => j.requetes.push(r.url()));
    await use(j);
    await info.attach('journal.json', { body: JSON.stringify(j, null, 2), contentType: 'application/json' });
  }, { auto: true }],
});

// Aucune erreur JavaScript pendant le test
export function sansErreur(journal) {
  expect(journal.erreurs, 'erreurs JavaScript de la page').toEqual([]);
  expect(journal.console.filter(t => t.startsWith('[error]')), 'erreurs dans la console').toEqual([]);
}

export async function ouvrirAccueil(page, chemin = CHEMIN) {
  await page.goto(chemin);
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
}

// Ouvre un parcours directement (comme un lien ?golf=…) et attend l'écran de départ
export async function ouvrirParcours(page, id, chemin = CHEMIN) {
  await page.goto(`${chemin}?golf=${id}`);
  await page.waitForFunction(() => document.body.className === 'menu', null, { timeout: 60_000 });
  await expect(page.locator('#start')).toBeVisible();
  await expect(page.locator('#load')).toHaveCount(0, { timeout: 15_000 });
}

export async function demarrerPartie(page, { trou: n = 1 } = {}) {
  await page.locator(`#s${n}`).click();
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body.className === 'game', null, { timeout: 30_000 });
  await expect(page.locator('#ball')).toBeVisible();
}

// GPS simulé : place le joueur (latitude / longitude) et attend que l'app ait pris le point
export async function gps(page, ll, precision = 4) {
  await page.context().setGeolocation({ ...ll, accuracy: precision });
  await page.waitForTimeout(120);
}

// Distance affichée en grand (« 469 m AU DRAPEAU »), lue comme le ferait VoiceOver
export async function distanceAffichee(page) {
  const el = page.locator('#remV');
  await expect(el).toHaveAttribute('aria-label', /\d+ mètres/);
  return +(await el.getAttribute('aria-label')).match(/(\d+) mètres/)[1];
}

export async function etatPartie(page, id) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k)), `${GOLFS[id].cle}.partie.v1`);
}

export async function menuPartie(page, action) {
  await page.locator('#bOpt').click();
  await page.locator(`#gMenu [data-m="${action}"]`).click();
}

// Mouvement réduit (préférence d'accessibilité de l'iPhone) : les animations sont sautées, les tests vont plus vite
export const rapide = { reducedMotion: 'reduce' };

export function enregistrerCapture(nom) {
  fs.mkdirSync(CAPTURES, { recursive: true });
  return path.join(CAPTURES, nom);
}
