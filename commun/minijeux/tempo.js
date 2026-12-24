// Le Bon Tempo : des capsules descendent sur trois colonnes. Touche la colonne
// quand la capsule passe sur la ligne. Pile : 10, presque : 5, laissée passer : 0.
// Une tape à côté retire 3 points : marteler les trois colonnes ne rapporte rien. Score = total.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, entete, envol, etiquette, IVOIRE, lampe, ombre, OR, poser } from './dessin.js';
import { capsuleCouleur } from './dessin2.js';

const COLS = 3, VITESSE = 0.42, PILE = 0.07, PRESQUE = 0.15, A_COTE = 3;   // secondes d'écart

const CAPSULES = [['#ff9a80', '#e2483a', '#7e1a14'], ['#9ccbff', '#2f7fe0', '#143f7c'], ['#a6eeb4', '#2fae5c', '#12562a']];
const RAYON = 25;
const cadre = (l, h) => { const large = Math.min(l, h * 0.72); return { x0: (l - large) / 2, lc: large / COLS, yLigne: h - 120 }; };

// La piste : trois glissières de bois sombre sur une scène rose, une cible au bout de chacune.
const piste = decor('tempo', (ctx, l, h) => {
  ctx.fillStyle = '#c23a72'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < l; x += 48) ctx.fillRect(x, 0, 24, h);
  lampe(ctx, l, h, { x: 0.4, y: 0.3, force: 0.4, bords: 'rgba(50,4,30,0.66)' });
  const { x0, lc, yLigne } = cadre(l, h);
  for (let c = 0; c < COLS; c++) {
    const x = x0 + (c + 0.5) * lc, d = Math.min(38, lc * 0.4);
    ctx.fillStyle = 'rgba(40,4,20,0.4)'; ctx.fillRect(x - d - 1, 0, d * 2 + 9, h);
    bois(ctx, x - d - 5, 0, d * 2 + 10, h, { base: '#c47a3c', veine: 'rgba(0,0,0,0)' });
    const g = ctx.createLinearGradient(x - d, 0, x + d, 0); g.addColorStop(0, '#3c1c12'); g.addColorStop(0.3, '#5e3220'); g.addColorStop(1, '#482416');
    ctx.fillStyle = g; ctx.fillRect(x - d, 0, d * 2, h);
  }
  // La barre de laiton, et un anneau par glissière.
  ombre(ctx, l / 2, yLigne + 8, COLS * lc * 0.6, 16, 0.6);
  const b = ctx.createLinearGradient(0, yLigne - 7, 0, yLigne + 7); b.addColorStop(0, '#fff0b0'); b.addColorStop(0.4, '#f0b81e'); b.addColorStop(1, '#8a5206');
  ctx.fillStyle = b; ctx.fillRect(x0 + 6, yLigne - 6, COLS * lc - 12, 12);
  for (let c = 0; c < COLS; c++) {
    const x = x0 + (c + 0.5) * lc;
    ctx.beginPath(); ctx.arc(x, yLigne, RAYON + 9, 0, 7); ctx.fillStyle = '#2a120c'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#8a5206'; ctx.beginPath(); ctx.arc(x, yLigne + 2, RAYON + 8, 0, 7); ctx.stroke();
    ctx.strokeStyle = CAPSULES[c][1]; ctx.beginPath(); ctx.arc(x, yLigne, RAYON + 8, 0, 7); ctx.stroke();
  }
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  // Les notes : moment où elles touchent la ligne, colonne.
  const notes = [];
  let tt = 2.2;
  while (tt < duree - 1.5) {
    notes.push({ t: tt, c: Math.floor(rng() * COLS), fait: null });
    tt += [0.4, 0.6, 0.8][Math.floor(rng() * 3)] * (tt > duree / 2 ? 0.8 : 1);
  }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let points = 0, maintenant = 0, fini = false, serie = 0;
  const eclats = [];

  const finir = () => { if (fini) return; fini = true; rapporter(points); };
  const toucher = (e) => {
    e.preventDefault();
    if (fini) return;
    const p = point(canvas, e);
    const { x0, lc } = cadre(toile.l, toile.h);
    const c = Math.max(0, Math.min(COLS - 1, Math.floor((p.x - x0) / lc)));
    const cible = notes.filter(n => n.c === c && n.fait === null && Math.abs(n.t - maintenant) <= PRESQUE)
      .sort((a, b) => Math.abs(a.t - maintenant) - Math.abs(b.t - maintenant))[0];
    if (!cible) { serie = 0; points = Math.max(0, points - A_COTE); eclats.push({ c, txt: '-' + A_COTE, v: 0.5, bon: false }); return; }
    const pile = Math.abs(cible.t - maintenant) <= PILE;
    cible.fait = pile ? 10 : 5;
    points += cible.fait;
    serie++;
    eclats.push({ c, txt: pile ? 'Pile !' : 'Presque', v: 0.5, bon: true, pile });
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    for (const n of notes) if (n.fait === null && t - n.t > PRESQUE) { n.fait = 0; serie = 0; }
    piste(ctx, l, h);
    const { x0, lc, yLigne } = cadre(l, h), vit = VITESSE * h, x = c => x0 + (c + 0.5) * lc;
    for (const n of notes) {
      if (n.fait > 0) continue;
      const y = yLigne - (n.t - t) * vit;
      if (y < 0 || y > h + 40) continue;
      ombre(ctx, x(n.c) + 4, y + 7, RAYON * 1.25, RAYON * 1.15, 0.5);
      poser(ctx, capsuleCouleur(...CAPSULES[n.c]), x(n.c), y, { opacite: n.fait === 0 ? 0.4 : 1, echelle: RAYON / 27 });
    }
    // Capsule touchée : elle éclate sur l'anneau, d'autant plus fort qu'elle est pile.
    for (const e of eclats) {
      e.v -= dt;
      const u = Math.min(1, 1 - e.v / 0.5);
      if (e.bon) {
        if (u < 0.5) poser(ctx, capsuleCouleur(...CAPSULES[e.c]), x(e.c), yLigne, { echelle: RAYON / 27 * (1 + u * 0.7), opacite: 1 - u * 2 });
        ctx.globalAlpha = 1 - u; ctx.strokeStyle = e.pile ? '#ffe08a' : IVOIRE; ctx.lineWidth = (e.pile ? 9 : 4) * (1 - u) + 1;
        ctx.beginPath(); ctx.arc(x(e.c), yLigne, RAYON + 8 + u * 26, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      }
      envol(ctx, e.txt, x(e.c), yLigne - 56 - u * 46, e.bon);
    }
    while (eclats.length && eclats[0].v <= 0) eclats.shift();
    entete(ctx, l, 'Le Bon Tempo', points + ' points' + (serie >= 5 ? ', ' + serie + ' à la suite' : ''), duree - t, duree);
    if (t < 2.2) etiquette(ctx, 'Touche en rythme', l / 2, h * 0.35, { sous: 'quand la capsule entre dans l\'anneau', opacite: Math.min(1, (2.2 - t) * 3) });
    if (fini) etiquette(ctx, points + ' points', l / 2, h * 0.4, { taille: 52, fond: OR });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
