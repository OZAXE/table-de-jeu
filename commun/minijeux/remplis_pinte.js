// Remplis la pinte : appuie pour tirer la bière, relâche quand la mousse touche le trait.
// 3 pintes, chacune sur 100 (écart au trait), 0 si ça déborde.
import { aleatoire, creerToile, boucle } from './outils.js';
import { decor, entete, etiquette, ombre, poser, rond } from './dessin.js';
import { BEC, FOND_VERRE, mur, pinte as dessinerPinte, tireuse, tuyau } from './dessin1.js';

const COMPTOIR = 0.24;
const bar = decor('remplis', (ctx, l, h) => mur(ctx, l, h, '#a8322c', h * COMPTOIR));

export function jouer({ hote, graine, duree, court = false, rapporter }) {
  const PINTES = court ? 1 : 3;
  const rng = aleatoire(graine);
  const cibles = Array.from({ length: PINTES }, () => 0.55 + rng() * 0.33);
  const vitesses = [0.28, 0.36, 0.46].map(v => v * (0.9 + rng() * 0.2));
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const notes = [];
  let pinte = 0, niveau = 0, mousse = 0, appui = false, etape = 'pret', debutEtape = 0, maintenant = 0, fini = false;

  const finir = () => {
    if (fini) return;
    fini = true;
    while (notes.length < PINTES) notes.push(0);
    rapporter(notes.reduce((a, b) => a + b, 0));
  };
  const noter = () => {
    const n = niveau > 1 ? 0 : Math.max(0, Math.round(100 - Math.abs(niveau - cibles[pinte]) * 400));
    notes.push(n);
    pinte++;
    etape = pinte >= PINTES ? 'fin' : 'note';
    debutEtape = maintenant;
    if (etape === 'fin') finir();
  };
  const bas = (e) => { e.preventDefault(); if (etape === 'pret' || etape === 'tire') { appui = true; etape = 'tire'; } };
  const haut = (e) => { e.preventDefault(); if (appui && etape === 'tire') { appui = false; if (niveau > 0.02) noter(); } };
  canvas.addEventListener('pointerdown', bas);
  window.addEventListener('pointerup', haut);
  window.addEventListener('pointercancel', haut);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (etape === 'tire' && appui) {
      niveau += vitesses[pinte] * dt;
      mousse = Math.min(0.08, mousse + dt * 0.12);
      if (niveau > 1.06) { appui = false; noter(); }
    }
    if (etape === 'note' && t - debutEtape >= 1.3) { etape = 'pret'; niveau = 0; mousse = 0; }
    if (t >= duree) finir();

    bar(ctx, l, h);
    const p = Math.min(pinte, PINTES - 1), niv = etape === 'pret' ? 0 : Math.min(1, niveau);
    const pied = h * (1 - COMPTOIR) + 26, vh = Math.min(h * 0.4, 300), vl = vh * 0.66;
    const utile = vh * (1 - FOND_VERRE), fondVerre = pied - vh * FOND_VERRE, coule = etape === 'tire' && appui;
    const yBec = pied - vh - 16;
    // La tireuse descend juste au-dessus du verre ; la bière coule jusqu'au niveau.
    tuyau(ctx, l / 2, yBec - BEC + 1);
    poser(ctx, tireuse(coule), l / 2, yBec - BEC + 95);
    ombre(ctx, l / 2 + 10, pied - 2, vl * 0.8, 20, 0.55);
    if (coule) {
      const bas = fondVerre - utile * niv, lg = 11 + Math.sin(t * 40);
      ctx.fillStyle = '#f0a01c'; ctx.fillRect(l / 2 - lg / 2, yBec, lg, bas - yBec + 4); ctx.fillStyle = '#ffd97a'; ctx.fillRect(l / 2 - lg / 2 + 1.5, yBec, 3, bas - yBec + 4);
    }
    dessinerPinte(ctx, l / 2, pied, vl, vh, { niveau: niv, mousse: mousse * 1.6, bulles: t });
    if (niveau > 1 && etape !== 'pret') {
      ctx.fillStyle = '#fffaf0';   // la mousse déborde des deux côtés
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(l / 2 + s * vl * 0.49, pied - vh * 0.8, 11, vh * 0.23, 0, 0, 7); ctx.fill(); }
      for (let k = 0; k < 6; k++) rond(ctx, l / 2 + (k - 2.5) * vl * 0.19, pied - vh - 2, vl * 0.12, '#fffaf0');
    }
    // Le trait à viser, avec sa flèche.
    const yc = fondVerre - utile * cibles[p], g = l / 2 - vl / 2 - 10;
    for (const [c, ep] of [['#1b1613', 8], ['#ffffff', 4]]) { ctx.strokeStyle = c; ctx.lineWidth = ep; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(g, yc); ctx.lineTo(l / 2 + vl / 2 + 8, yc); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(g + 6, yc); ctx.lineTo(g - 20, yc - 13); ctx.lineTo(g - 20, yc + 13); ctx.closePath(); ctx.fillStyle = '#f0b81e'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1b1613'; ctx.stroke();
    entete(ctx, l, 'Remplis la pinte', PINTES > 1 ? Math.min(pinte + (etape === 'note' ? 0 : 1), PINTES) + ' / ' + PINTES : '', duree - t, duree);
    const yb = h - h * COMPTOIR * 0.4, somme = notes.reduce((a, b) => a + b, 0), derniere = notes[notes.length - 1];
    if (etape === 'pret') etiquette(ctx, 'Appuie et garde le doigt', l / 2, yb, { sous: 'la mousse doit toucher le trait' });
    else if (etape === 'tire') etiquette(ctx, 'Relâche sur le trait', l / 2, yb, { fond: '#f0b81e' });
    else etiquette(ctx, niveau > 1 ? 'Ça déborde : 0' : (derniere || 0) + ' / 100', l / 2, yb, { taille: 40, fond: derniere >= 70 ? '#f0b81e' : undefined, sous: fini && PINTES > 1 ? 'Total : ' + somme + ' / 300' : '' });
  });
  return { arreter() {
    arreterBoucle();
    canvas.removeEventListener('pointerdown', bas);
    window.removeEventListener('pointerup', haut);
    window.removeEventListener('pointercancel', haut);
    toile.liberer(); finir();
  } };
}
