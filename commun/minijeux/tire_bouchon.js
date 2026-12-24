// Tire-Bouchon : fais tourner ton doigt en rond sur la bouteille pour visser le
// tire-bouchon, puis le bouchon saute. 3 bouteilles, le plus vite possible.
// Score = temps total en millisecondes (le plus bas gagne). Pas fini : temps
// max plus 5 s par bouteille restante.
// Il faut vraiment tourner : revenir en arrière dévisse, et passer par le milieu ne compte pas.
import { creerToile, boucle, point } from './outils.js';
import { decor, entete, envol, etiquette, lampe, ombre, poser, rond } from './dessin.js';
import { boisson, bouteilleDessus, tireBouchon } from './dessin3.js';

const BOUTEILLES = 3, TOURS = 6, RESTE = 5000;
const rayon = (l, h) => Math.min(l, h) * 0.32;

// Le dessus d'un tonneau, dans une cave en terre cuite.
const tonneau = decor('tire-bouchon', (ctx, l, h) => {
  ctx.fillStyle = '#7c3320'; ctx.fillRect(0, 0, l, h);
  // Un carrelage en losanges, une dalle sur deux plus claire.
  for (let j = -1; j * 34 < h + 68; j++) for (let i = -1; i * 68 < l + 68; i++) {
    const x = i * 68 + (j & 1) * 34, y = j * 34;
    ctx.beginPath(); ctx.moveTo(x, y - 32); ctx.lineTo(x + 32, y); ctx.lineTo(x, y + 32); ctx.lineTo(x - 32, y); ctx.closePath(); ctx.fillStyle = j & 1 ? '#c4694a' : '#a94e33'; ctx.fill();
  }
  const cx = l / 2, cy = h * 0.5, r = rayon(l, h) * 1.42;
  ombre(ctx, cx + 10, cy + 18, r * 1.2, r * 1.2, 0.7);
  rond(ctx, cx, cy, r, '#3c444a'); rond(ctx, cx - 1, cy - 2, r - 2, '#98a2a9'); rond(ctx, cx, cy, r - 9, '#5a2f14');
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 13, 0, 7); ctx.clip();
  const lg = r / 3.5; for (let k = -4; k < 4; k++) { ctx.fillStyle = ['#c98246', '#bd763b', '#d08c50'][(k + 6) % 3]; ctx.fillRect(cx + k * lg, cy - r, lg, r * 2); ctx.fillStyle = 'rgba(80,34,10,0.5)'; ctx.fillRect(cx + k * lg, cy - r, 2.5, r * 2); }
  ctx.restore();
  lampe(ctx, l, h, { x: 0.38, y: 0.4, force: 0.34 });
});

export function jouer({ hote, duree, deja = 0, rapporter }) {
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let n = 0, tourne = 0, angle = 0, dernier = null, maintenant = 0, fini = false, pop = -10, score = 0;

  const finir = () => {
    if (fini) return;
    fini = true;
    score = Math.round((deja + Math.min(maintenant, duree)) * 1000) + (BOUTEILLES - n) * RESTE;
    rapporter(score);
  };
  const centre = () => ({ x: toile.l / 2, y: toile.h * 0.5 });
  const bouge = (e) => {
    e.preventDefault();
    if (fini || maintenant - pop < 0.6) { dernier = null; return; }
    const p = point(canvas, e), c = centre();
    if (Math.hypot(p.x - c.x, p.y - c.y) < rayon(toile.l, toile.h) * 0.4) { dernier = null; return; }
    const a = Math.atan2(p.y - c.y, p.x - c.x);
    if (dernier !== null) {
      let d = a - dernier;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) < 2.2) tourne += d;   // plus grand : le doigt a traversé la bouteille
      angle = Math.abs(tourne);   // on visse dans le sens qu'on veut, mais toujours le même
    }
    dernier = a;
    if (angle >= TOURS * 2 * Math.PI) { n++; angle = 0; tourne = 0; pop = maintenant; dernier = null; if (n >= BOUTEILLES) finir(); }
  };
  const haut = () => { dernier = null; };
  canvas.addEventListener('pointerdown', bouge);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', haut);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    tonneau(ctx, l, h);
    const c = centre(), r = rayon(l, h), saut = t - pop, u = angle / (TOURS * 2 * Math.PI), rb = r * 0.78;
    // La piste à suivre du doigt, qui se remplit d'or.
    ctx.lineCap = 'round'; ctx.lineWidth = 30; ctx.strokeStyle = 'rgba(40,14,4,0.55)'; ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.08, 0, 7); ctx.stroke();
    if (u > 0) { ctx.lineWidth = 20; ctx.strokeStyle = '#f0b81e'; ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.08, -Math.PI / 2, -Math.PI / 2 + u * 2 * Math.PI); ctx.stroke(); }
    // La bouteille ; une neuve arrive juste après le « Pop ! ».
    const neuve = saut > 0.38 && !fini, arrive = neuve ? Math.min(1, (saut - 0.38) / 0.2) : 1;
    ombre(ctx, c.x + 9, c.y + 13, rb * 1.18, rb * 1.18, 0.55);
    poser(ctx, bouteilleDessus(rb), c.x, c.y, { echelle: 0.8 + 0.2 * arrive, opacite: arrive });
    if (n < BOUTEILLES && (neuve || saut > 1)) poser(ctx, tireBouchon(rb), c.x, c.y, { angle: tourne, echelle: (1 + u * 0.18) * (0.8 + 0.2 * arrive), opacite: arrive });
    if (saut < 0.6) {
      // Le bouchon s'envole, la mousse gicle.
      for (let k = 0; k < 18; k++) { const a = k * 2.4, d = rb * (0.2 + saut * (1.3 + (k % 5) * 0.35)); rond(ctx, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, (5 + k % 4 * 2.5) * (1 - saut / 0.6), '#fffaf0'); }
      poser(ctx, tireBouchon(rb), c.x + saut * 180, c.y - saut * 420, { angle: saut * 9, echelle: 1.18 + saut * 1.1, opacite: 1 - saut / 0.6 });
      if (!fini) envol(ctx, 'Pop !', c.x, c.y - r - 34 - saut * 30, true);
    }
    // Un verre servi par bouteille ouverte : sous le tonneau, ou à côté sur un écran large.
    for (let k = 0; k < BOUTEILLES; k++) { const x = l > h ? c.x + r * 1.42 + 60 : l / 2 + (k - 1) * 70, y = l > h ? c.y + (k - 1) * 84 : h - 52; ombre(ctx, x + 3, y + 26, 24, 7, 0.5); poser(ctx, boisson('flute', 62), x, y, { opacite: k < n ? 1 : 0.3 }); }
    entete(ctx, l, 'Tire-Bouchon', 'Bouteille ' + Math.min(n + 1, BOUTEILLES) + ' / ' + BOUTEILLES, duree - t, duree);
    if (t < 2.5 && !fini) etiquette(ctx, 'Tourne autour de la bouteille', l / 2, Math.max(88, h * 0.15), { taille: 30, opacite: Math.min(1, (2.5 - t) * 3) });
    if (fini) etiquette(ctx, (score / 1000).toFixed(1).replace('.', ',') + ' s', c.x, c.y, { taille: 54, fond: n === BOUTEILLES ? '#f0b81e' : undefined, sous: n === BOUTEILLES ? 'Tout est débouché' : n + ' bouteille' + (n > 1 ? 's' : '') + ' sur ' + BOUTEILLES });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', bouge); canvas.removeEventListener('pointermove', bouge); canvas.removeEventListener('pointerup', haut); canvas.removeEventListener('pointercancel', haut); toile.liberer(); finir(); } };
}
