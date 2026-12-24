// Chrono-Mousse : garde le doigt appuyé pour tirer la bière et relâche pile au
// temps demandé. Le chrono disparaît au bout d'une seconde : à toi de compter.
// 3 essais (3, 5 et 7 s). Score = écart total en millisecondes (le plus bas gagne).
import { creerToile, boucle } from './outils.js';
import { decor, entete, etiquette, ombre, poser } from './dessin.js';
import { BEC, mur, pinte, tireuse, tuyau } from './dessin1.js';

const COMPTOIR = 0.26;
const bar = decor('chrono', (ctx, l, h) => mur(ctx, l, h, '#2c6fa8', h * COMPTOIR));

const RATE = 5000;

export function jouer({ hote, duree, court = false, rapporter }) {
  const CIBLES = court ? [4] : [3, 5, 7];
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const ecarts = [];
  let essai = 0, etape = 'pret', debutAppui = 0, debutEtape = 0, maintenant = 0, fini = false, dernier = 0;

  const total = () => ecarts.reduce((a, b) => a + b, 0);
  const finir = () => {
    if (fini) return;
    fini = true;
    if (etape === 'appui') ecarts.push(Math.min(RATE, Math.abs(Math.round((maintenant - debutAppui - CIBLES[essai]) * 1000))));
    while (ecarts.length < CIBLES.length) ecarts.push(RATE);
    etape = 'fin';
    rapporter(total());
  };
  const bas = (e) => { e.preventDefault(); if (etape !== 'pret' || fini) return; etape = 'appui'; debutAppui = maintenant; };
  const haut = (e) => {
    if (etape !== 'appui' || fini) return;
    dernier = Math.min(RATE, Math.abs(Math.round((maintenant - debutAppui - CIBLES[essai]) * 1000)));
    ecarts.push(dernier);
    essai++;
    etape = essai >= CIBLES.length ? 'fin' : 'note';
    debutEtape = maintenant;
    if (etape === 'fin') finir();
  };
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', haut);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    if (etape === 'note' && t - debutEtape > 1.6) etape = 'pret';
    bar(ctx, l, h);
    const cible = CIBLES[Math.min(essai, CIBLES.length - 1)], ecoule = t - debutAppui, appui = etape === 'appui';
    // La pinte se remplit ; au bout d'une seconde le verre se givre (plus d'indice).
    const pied = h * (1 - COMPTOIR) + 24, vh = Math.min(h * 0.32, 240), vl = vh * 0.68, yBec = pied - vh - 14;
    tuyau(ctx, l / 2, yBec - BEC + 1);
    poser(ctx, tireuse(appui), l / 2, yBec - BEC + 95);
    ombre(ctx, l / 2 + 10, pied - 2, vl * 0.8, 20, 0.55);
    if (appui) { ctx.fillStyle = '#f0a01c'; ctx.fillRect(l / 2 - 5, yBec, 10, 30); }
    pinte(ctx, l / 2, pied, vl, vh, { niveau: appui ? Math.min(1, ecoule / 9) : 0, mousse: 0.1, bulles: t, givre: appui ? Math.max(0, Math.min(1, (ecoule - 0.7) / 0.3)) : 0 });
    entete(ctx, l, 'Chrono-Mousse', CIBLES.length > 1 ? 'Essai ' + Math.min(ecarts.length + (etape === 'note' ? 0 : 1), CIBLES.length) + ' / ' + CIBLES.length : '', duree - t, duree);
    const yt = Math.max(100, h * 0.17), yb = h - h * COMPTOIR * 0.66, s = ms => (ms / 1000).toFixed(2).replace('.', ',') + ' s';
    if (etape === 'pret') {
      etiquette(ctx, cible + ' secondes', l / 2, yt, { taille: 54 });
      etiquette(ctx, 'Garde le doigt appuyé', l / 2, yb, { taille: 28, sous: 'et relâche à ' + cible + ' s pile' });
    } else if (appui) {
      etiquette(ctx, ecoule < 1 ? s(ecoule * 1000) : '? ? ?', l / 2, yt, { taille: 54, fond: '#f0b81e' });
      etiquette(ctx, 'Compte dans ta tête', l / 2, yb, { taille: 28 });
    } else if (etape === 'note') etiquette(ctx, s(dernier) + ' d’écart', l / 2, yt, { taille: 46, fond: dernier < 200 ? '#f0b81e' : undefined });
    else etiquette(ctx, s(total()) + ' d’écart', l / 2, yt, { taille: 46, sous: CIBLES.length > 1 ? 'au total' : '' });
    // Les essais passés, sur le comptoir.
    ecarts.forEach((ms, k) => {
      const px = l / 2 + (k - (CIBLES.length - 1) / 2) * Math.min(120, l * 0.31), py = h - h * COMPTOIR * 0.2;
      etiquette(ctx, CIBLES[k] + ' s : ' + s(ms), px, py, { taille: 21 });
    });
  });
  return { arreter() { arreterBoucle(); ['pointerdown', 'pointerup', 'pointercancel'].forEach((n, k) => canvas.removeEventListener(n, [bas, haut, haut][k])); toile.liberer(); finir(); } };
}
