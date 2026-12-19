// Premier lancement et accueil : ce que voit un golfeur en ouvrant Tee Line.
import { test, expect, sansErreur, ouvrirAccueil, ouvrirParcours, CHEMIN, rapide } from '../outils/aide.mjs';

test.use(rapide);

test('l\'accueil s\'ouvre sans erreur, en texte, sans charger de carte', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  const lignes = page.locator('#pickList .hL');
  await expect(lignes).toHaveCount(3);
  await expect(lignes.nth(0)).toHaveAttribute('aria-label', /Tu es ici : Le Phare/); // GPS simulé au club-house du Phare
  await expect(lignes.nth(1)).toHaveAttribute('aria-label', /Ton jeu/);
  await expect(lignes.nth(2)).toHaveAttribute('aria-label', /Parcours : les 4 parcours/);
  await page.waitForTimeout(1500);
  const cartes = journal.requetes.filter(u => /data(-\w+)?\.json|lidar\//.test(u));
  expect(cartes, 'aucune donnée de parcours avant le choix').toEqual([]);
  sansErreur(journal);
});

test('les polices IBM Plex sont chargées et utilisées', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => ({
    mono: document.fonts.check('500 14px "IBM Plex Mono"'),
    sans: document.fonts.check('600 14px "IBM Plex Sans Condensed"'),
    charges: [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} ${f.weight}`),
    titre: getComputedStyle(document.querySelector('#pickList .hL b')).fontFamily,
  }));
  expect(r.charges.join(' | ')).toMatch(/IBM Plex Mono/);
  expect(r.charges.join(' | ')).toMatch(/IBM Plex Sans Condensed/);
  expect(r.titre).toMatch(/IBM Plex/);
  sansErreur(journal);
});

test('aucune trace du jeu à plusieurs (accueil, parcours, menu de partie, compte)', async ({ page, journal }) => {
  const INTERDIT = /plusieurs|rejoindre|multijoueur|salon|qr ?code|code de (la )?partie|inviter un joueur/i;
  await page.goto(`${CHEMIN}?j=1234`); // ancien lien d'invitation : ne doit rien ouvrir
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#pickList .hL').nth(1).click(); // Ton jeu → espace membre
  await expect(page.locator('#acc')).toBeVisible();
  expect(await page.locator('#acc').innerText()).not.toMatch(INTERDIT);
  await ouvrirParcours(page, 'phare');
  expect(await page.locator('body').innerText()).not.toMatch(INTERDIT);
  await page.locator('#start').click();
  await page.waitForFunction(() => document.body.className === 'game');
  await page.locator('#bOpt').click();
  const menu = await page.locator('#gMenu').evaluate(n => [...n.querySelectorAll('button')].map(b => b.getAttribute('aria-label')).join(' | '));
  expect(menu).not.toMatch(INTERDIT);
  sansErreur(journal);
});

test('iPhone réglé en mode sombre : l\'app reste sur papier clair (pas de mode sombre)', async ({ page, journal }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await ouvrirAccueil(page);
  const c = await page.evaluate(() => {
    const fond = getComputedStyle(document.querySelector('#pick')).backgroundColor || getComputedStyle(document.body).backgroundColor;
    const texte = getComputedStyle(document.querySelector('#pickList .hL.der b') || document.body).color;
    return { fond, texte, meta: document.querySelector('meta[name="color-scheme"]')?.content || '', theme: document.querySelector('meta[name="theme-color"]')?.content || '' };
  });
  const lum = s => { const [r, g, b] = s.match(/\d+(\.\d+)?/g).map(Number); return (r + g + b) / 3; };
  expect(lum(c.fond), `fond ${c.fond}`).toBeGreaterThan(200);
  expect(lum(c.texte), `texte ${c.texte}`).toBeLessThan(90);
  sansErreur(journal);
});

test('liste des parcours : recherche par nom ou ville, accents ignorés', async ({ page, journal }) => {
  await ouvrirAccueil(page);
  await page.locator('#pickList .hL').nth(2).click();
  const champ = page.getByRole('searchbox', { name: 'Chercher un parcours' });
  await expect(champ).toBeVisible();
  const lignes = page.locator('#pickAll .hRow');
  await expect(lignes).toHaveCount(4);
  await champ.fill('anglet'); await expect(lignes).toHaveCount(2);
  await champ.fill('IMPERATRICE'); await expect(lignes).toHaveCount(1);
  await champ.fill('biarritz'); await expect(lignes).toHaveCount(2);
  await champ.fill('zzz'); await expect(lignes).toHaveCount(0);
  await expect(page.locator('#pickAll')).toContainText('Aucun parcours');
  await champ.fill('');
  await page.locator('#pickAll .hRow[data-g="chiberta"]').click();
  await page.waitForFunction(() => document.body.className === 'menu', null, { timeout: 60_000 });
  await expect(page.locator('#mName')).toContainText(/Chiberta/i);
  sansErreur(journal);
});

test('sans autorisation de position : l\'accueil propose de choisir le parcours', async ({ browser }) => {
  const ctx = await browser.newContext({ ...test.info().project.use, permissions: [], geolocation: undefined, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
  await page.goto(CHEMIN);
  await expect(page.locator('#pickList .hL').first()).toHaveAttribute('aria-label', /Jouer/);
  expect(erreurs).toEqual([]);
  await ctx.close();
});

// --- Ce que le cahier des charges prévoit et que le code ne contient pas (encore) ---

test('premier lancement : un carton de bienvenue propose « visite guidée » ou « plus tard »', async ({ page }) => {
  test.fail(true, 'Rapport P-05 : aucun carton de bienvenue dans le code actuel (main du 19/12).');
  await ouvrirAccueil(page);
  await expect(page.getByText(/visite guidée/i)).toBeVisible({ timeout: 4000 });
  await expect(page.getByText(/plus tard/i)).toBeVisible();
});

test('le bouton « retour » du navigateur, depuis la liste des parcours, ramène à l\'accueil', async ({ page }) => {
  test.fail(true, 'Rapport P-09 : la liste ne s\'inscrit pas dans l\'historique ; « retour » quitte Tee Line.');
  await ouvrirAccueil(page);
  await page.locator('#pickList .hL').nth(2).click();
  await expect(page.locator('#pickAll .hRow').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('#pickList .hL').first()).toBeVisible({ timeout: 5000 });
});
