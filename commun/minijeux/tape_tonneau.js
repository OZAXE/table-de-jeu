// Tape-Tonneau : tape le plus vite possible sur le tonneau pour pomper la bière.
// 3 s de préparation, puis 8 s de tapes. Score = nombre de tapes.
import { creerToile, boucle } from './outils.js';
import { decor, entete, etiquette, lampe, ombre, poser, rond } from './dessin.js';
import { pinte, tonneau } from './dessin1.js';

// La cave : murs de brique, sol de pierre.
const cave = decor('cave', (ctx, l, h) => {
  ctx.fillStyle = '#6d4a63'; ctx.fillRect(0, 0, l, h);
  for (let j = 0; j * 34 < h; j++) for (let k = -1; k * 76 < l + 76; k++) {
    ctx.fillStyle = ['#9a6a86', '#a37290', '#8f617c'][(j * 5 + k * 3 + 9) % 3];
    ctx.fillRect(k * 76 + (j % 2) * 38 + 2, j * 34 + 2, 72, 30); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(k * 76 + (j % 2) * 38 + 2, j * 34 + 2, 72, 3);
  }
  ctx.fillStyle = '#4b3247'; ctx.fillRect(0, h * 0.7, l, h * 0.3); ctx.fillStyle = '#6a4964'; ctx.fillRect(0, h * 0.7, l, 5);
  lampe(ctx, l, h, { x: 0.42, y: 0.34, force: 0.5, bords: 'rgba(28,8,26,0.72)' });
});

const PREP = 3;

export function jouer({ hote, duree, court = false, rapporter }) {
  const JEU = court ? 5 : 8, POUR_PLEIN = court ? 45 : 70;
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let tapes = 0, fini = false, maintenant = 0, choc = 0;
  const gouttes = [];

  const finir = () => { if (fini) return; fini = true; rapporter(tapes); };
  const toucher = (e) => {
    e.preventDefault();
    if (fini || maintenant < PREP || maintenant >= PREP + JEU) return;
    tapes++;
    choc = 1;
    gouttes.push({ x: (Math.random() - 0.5) * 60, y: 0, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 120, v: 0.8 });
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= PREP + JEU || t >= duree) finir();
    choc = Math.max(0, choc - dt * 8);
    cave(ctx, l, h);
    const reste = t < PREP ? JEU : Math.max(0, PREP + JEU - t);
    const lt = Math.min(l * 0.74, h * 0.46), cx = l / 2, cy = h * 0.41, ech = 1 + choc * 0.05, rh = lt * 0.6;
    ombre(ctx, cx + 12, cy + rh + 8, lt * 0.66, 26, 0.65);
    ctx.save(); ctx.translate(cx, cy + rh); ctx.scale(ech, 1 / ech); poser(ctx, tonneau(lt), 0, -rh); ctx.restore();
    // La chope qui se remplit devant.
    const vh = Math.min(h * 0.19, 150), pied = h - 24, u = Math.min(1, tapes / POUR_PLEIN);
    ombre(ctx, cx + 8, pied - 2, vh * 0.55, 14, 0.6);
    pinte(ctx, cx, pied, vh * 0.7, vh, { niveau: u, mousse: 0.15, bulles: t });
    for (const g of gouttes) { g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 600 * dt; g.v -= dt; }
    while (gouttes.length && gouttes[0].v <= 0) gouttes.shift();
    for (const g of gouttes) { rond(ctx, cx + g.x, cy - rh * 0.5 + g.y, 7, '#f0a01c'); rond(ctx, cx + g.x - 1.5, cy - rh * 0.5 + g.y - 2, 3, '#ffe08a'); }
    entete(ctx, l, 'Tape-Tonneau', tapes + ' tape' + (tapes > 1 ? 's' : ''), reste, JEU);
    if (t < PREP) { etiquette(ctx, String(PREP - Math.floor(t)), cx, cy, { taille: 90 }); etiquette(ctx, 'Tape le plus vite possible', cx, Math.max(84, h * 0.12), { taille: 26 }); }
    else if (!fini) etiquette(ctx, 'TAPE !', cx, cy, { taille: 58 + choc * 6, fond: '#f0b81e' });
    else etiquette(ctx, tapes + ' tape' + (tapes > 1 ? 's' : ''), cx, cy, { taille: 56 });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
