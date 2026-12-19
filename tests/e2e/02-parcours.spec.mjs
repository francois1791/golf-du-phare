// Les 4 parcours et chacun de leurs trous : écran de départ, Repérage trou par trou.
import { test, expect, sansErreur, ouvrirParcours, GOLFS, donnees, rapide, enregistrerCapture } from '../outils/aide.mjs';

test.use(rapide);

for (const [id, g] of Object.entries(GOLFS)) {
  test(`${g.nom} : écran de départ et Repérage des ${g.trous} trous`, async ({ page, journal }) => {
    const D = donnees(id);
    await ouvrirParcours(page, id);
    await expect(page.locator('#startGrid button')).toHaveCount(g.trous);
    // choix 18 / 9 trous : seulement sur les parcours de 18 trous
    const choixTrous = page.locator('#mTab').getByRole('radiogroup', { name: 'Trous' });
    if (g.trous === 9) await expect(choixTrous).toHaveCount(0);
    else await expect(choixTrous.getByRole('radio')).toHaveText(['18', '9']);
    await page.screenshot({ path: enregistrerCapture(`parcours-${id}-depart.png`) });

    await page.locator('#explore').click();
    await page.waitForFunction(() => document.body.className === 'explore');
    const cases = page.locator('#rpTab button');
    await expect(cases).toHaveCount(g.trous);
    // le tableau « TROU / PAR / M » reprend la carte de score du fichier de données
    const tableau = (await page.locator('#rpTab').innerText()).replace(/\s+/g, ' ');
    for (const h of D.holes) expect(tableau, `trou ${h.n}`).toContain(` ${h.n} ${h.par} ${h.dist[g.depart]}`);
    for (const h of D.holes) {
      await cases.nth(h.n - 1).click();
      await expect(page.locator('#rpTag')).toContainText(new RegExp(`TROU ${h.n}(?!\\d)`, 'i'));
      await expect(page.locator('#rpTag')).toContainText(new RegExp(`PAR ${h.par}`, 'i'));
      // retour au tableau pour le trou suivant
      if (await page.locator('#rpGrid').isVisible()) await page.locator('#rpGrid').click();
      else await page.goBack();
      await expect(cases.first()).toBeVisible();
    }
    sansErreur(journal);
  });
}
