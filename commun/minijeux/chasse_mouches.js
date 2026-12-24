// Chasse-Mouches : des mouches se posent sur le comptoir quelques instants.
// Écrase-les avant qu'elles repartent ! Une guêpe : -3. Score = points.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, envol, etiquette, lampe, ombre, OR, poser } from './dessin.js';
import { guepe, mouche, sousBock, tache, tapette } from './dessin2.js';

const TROUS = 9, VOL = 0.14;   // VOL : secondes pour se poser ou repartir

// La table du bar vue de dessus : plateau vert d'eau, chant ivoire.
const plateau = decor('mouches', (ctx, l, h) => {
  ctx.fillStyle = '#3f9d8b'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k < l + h; k += 90) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 45, 0); ctx.lineTo(k + 45 - h, h); ctx.lineTo(k - h, h); ctx.fill(); }
  lampe(ctx, l, h, { x: 0.38, y: 0.34, force: 0.38, bords: 'rgba(4,36,34,0.62)' });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const apparitions = [];
  for (let t = 0.8; t < duree - 1; t += Math.max(0.28, 0.6 - t * 0.012) + rng() * 0.3) {
    apparitions.push({ t, trou: Math.floor(rng() * TROUS), vie: Math.max(0.55, 1.1 - t * 0.02), guepe: rng() < 0.15, frappe: false });
  }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let points = 0, maintenant = 0, fini = false, coup = null;

  const finir = () => { if (fini) return; fini = true; rapporter(Math.max(0, points)); };
  const trous = () => {
    const { l, h } = toile;
    const c = Math.min((l - 20) / 3, (h - 160) / 3);
    const x0 = l / 2 - c * 1.5, y0 = 80 + Math.max(0, (h - 120 - c * 3) / 2);
    return Array.from({ length: TROUS }, (_, k) => ({ x: x0 + (k % 3) * c + c / 2, y: y0 + Math.floor(k / 3) * c + c / 2, r: c * 0.4 }));
  };
  const toucher = (e) => {
    e.preventDefault();
    if (fini) return;
    const p = point(canvas, e);
    coup = { x: p.x, y: p.y, t: maintenant };   // la tapette tombe où l'on touche
    const tr = trous();
    for (const a of apparitions) {
      if (a.frappe || maintenant < a.t || maintenant > a.t + a.vie) continue;
      const z = tr[a.trou];
      if (Math.hypot(p.x - z.x, p.y - z.y) <= z.r * 1.15) { a.frappe = true; a.quand = maintenant; points += a.guepe ? -3 : 1; }
    }
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    plateau(ctx, l, h);
    const tr = trous(), k = tr[0].r / 48;
    tr.forEach((z, i) => poser(ctx, sousBock(Math.round(z.r * 1.02), i % 2 ? '#e2483a' : '#2f6fb0'), z.x, z.y));
    for (const a of apparitions) {
      if (t < a.t) continue;
      const z = tr[a.trou], cap = (a.t * 7) % 6.28;   // chacune se pose dans son sens
      if (a.frappe) {
        const u = t - a.quand;
        if (u < 0.9) poser(ctx, a.guepe ? guepe(0) : tache(), z.x, z.y, { angle: cap, echelle: k * (a.guepe ? 0.8 : 1), opacite: Math.min(1, (0.9 - u) * 3) });
        continue;
      }
      const reste = a.t + a.vie - t;
      if (reste < -VOL) continue;
      // Elle arrive en grandissant, tremble sur place, puis s'envole.
      const u = Math.min(1, (t - a.t) / VOL), v = Math.max(0, -reste / VOL), loin = (1 - u) + v;
      const x = z.x + Math.sin(t * 9 + a.t) * 2.5 + Math.sin(cap) * loin * 60 * (v ? 1 : -1), y = z.y + Math.cos(t * 7 + a.t) * 2 - Math.cos(cap) * loin * 60 * (v ? 1 : -1);
      ombre(ctx, x + 5 + loin * 14, y + 8 + loin * 18, 25 * k, 22 * k, 0.4 * (1 - loin * 0.6));
      const aile = Math.floor(t * 22) % 2;
      poser(ctx, a.guepe ? guepe(aile) : mouche(aile), x, y, { angle: cap + Math.sin(t * 5 + a.t) * 0.12, echelle: k * (0.98 + loin * 0.3), opacite: 1 - loin * 0.7 });
    }
    if (coup && t - coup.t < 0.2) { const u = (t - coup.t) / 0.2; poser(ctx, tapette(), coup.x, coup.y, { echelle: k * (u < 0.5 ? 0.95 : 0.95 + (u - 0.5) * 0.5), opacite: u < 0.5 ? 1 : 2 - u * 2 }); }
    for (const a of apparitions) if (a.frappe && t - a.quand < 0.8) { const z = tr[a.trou]; envol(ctx, a.guepe ? '-3' : '+1', z.x, z.y - z.r * 0.7 - (t - a.quand) * 45, !a.guepe); }
    entete(ctx, l, 'Chasse-Mouches', points + ' point' + (Math.abs(points) > 1 ? 's' : ''), duree - t, duree);
    if (t < 2.2) etiquette(ctx, 'Écrase les mouches', l / 2, h - 62, { sous: 'mais pas les guêpes jaunes : -3', opacite: Math.min(1, (2.2 - t) * 3) });
    if (fini) { const n = Math.max(0, points); etiquette(ctx, n + ' point' + (n > 1 ? 's' : ''), l / 2, h / 2, { taille: 52, fond: OR }); }
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
