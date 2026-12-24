// Attrape-Glaçons : fais glisser ton verre en bas de l'écran pour attraper ce
// qui tombe. Glaçon +1, citron +3, piment -3 (et 1 gorgée, 2 au plus).
// Score = points à la fin.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, entete, envol, etiquette, lampe, ombre, poser } from './dessin.js';
import { ingredient, verreLarge } from './dessin3.js';

const CHOSES = [
  { nom: 'glacon', pts: 1, p: 0.62 }, { nom: 'citron', pts: 3, p: 0.2 }, { nom: 'piment', pts: -3, p: 0.18 },
];

// Le bar la nuit : mur indigo, guirlande d'ampoules, comptoir en bas.
const nuit = decor('glacons', (ctx, l, h) => {
  ctx.fillStyle = '#4a46a0'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(28,22,84,0.3)'; for (let x = 0; x < l; x += 60) ctx.fillRect(x, 0, 30, h);
  lampe(ctx, l, h, { x: 0.45, y: 0.3, force: 0.3, bords: 'rgba(12,8,44,0.7)' });
  const fil = x => 78 + Math.abs(Math.sin(x / 130 * Math.PI)) * 26;
  ctx.lineWidth = 3; ctx.strokeStyle = '#1e1a52'; ctx.beginPath(); for (let x = 0; x <= l; x += 5) ctx.lineTo(x, fil(x)); ctx.stroke();
  for (let x = 22; x < l; x += 43) {
    const y = fil(x) + 9, g = ctx.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(255,214,120,0.6)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 30, y - 30, 60, 60); ctx.fillStyle = '#ffe6a0'; ctx.beginPath(); ctx.ellipse(x, y, 5, 7, 0, 0, 7); ctx.fill();
  }
  bois(ctx, 0, h - 88, l, 88, { chant: 18 });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  // La même pluie pour tout le monde : moment, colonne (0..1), vitesse.
  const pluie = [];
  for (let t = 0.5; t < duree - 1.5; t += 0.28 + rng() * 0.3) {
    const r = rng();
    const c = r < CHOSES[0].p ? CHOSES[0] : r < CHOSES[0].p + CHOSES[1].p ? CHOSES[1] : CHOSES[2];
    pluie.push({ t, x: 0.08 + rng() * 0.84, v: 0.32 + rng() * 0.25 + t * 0.012, c, pris: false });
  }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let verreX = 0.5, points = 0, piments = 0, recus = 0, rougeJusqua = 0, fini = false;
  const eclats = [];

  const finir = () => { if (fini) return; fini = true; rapporter(Math.max(0, points), { gorgees: Math.min(2, piments) }); };
  const bouge = (e) => { e.preventDefault(); const p = point(canvas, e); verreX = Math.max(0.06, Math.min(0.94, (p.x - terrain().gauche) / terrain().large)); };
  // Le terrain garde une largeur de téléphone, même sur un grand écran.
  const terrain = () => { const large = Math.min(toile.l, toile.h * 0.75); return { large, gauche: (toile.l - large) / 2 }; };
  canvas.addEventListener('pointerdown', bouge);
  canvas.addEventListener('pointermove', bouge);

  const arreterBoucle = boucle((t, dt) => {
    const { l, h } = toile;
    if (t >= duree) finir();
    nuit(ctx, l, h);
    // Le verre est un peu au-dessus du doigt, qui ne le cache pas.
    const yVerre = h - 132, demi = 42, { large, gauche } = terrain(), xVerre = gauche + verreX * large;
    ombre(ctx, xVerre + 5, yVerre + 46, 50, 11, 0.55);
    for (const o of pluie) {
      if (o.pris || t < o.t) continue;
      const y = 20 + (t - o.t) * o.v * h, avant = y - dt * o.v * h, x = gauche + o.x * large;
      if (y > h + 30) { o.pris = true; continue; }
      // On regarde tout le chemin depuis l'image d'avant : un téléphone lent ne rate rien.
      if (!fini && y >= yVerre - 38 && avant <= yVerre + 2 && Math.abs(x - xVerre) <= demi) {
        o.pris = true;
        points += o.c.pts;
        if (o.c.pts < 0) { piments++; rougeJusqua = t + 0.3; } else recus++;
        eclats.push({ x, y: yVerre - 56, txt: (o.c.pts > 0 ? '+' : '') + o.c.pts, v: 0.8, bon: o.c.pts > 0 });
        continue;
      }
      poser(ctx, ingredient(o.c.nom, 50), x, y, { angle: Math.sin(t * 3 + o.x * 20) * 0.35 });
    }
    poser(ctx, verreLarge(Math.min(5, Math.floor(recus / 4))), xVerre + (t < rougeJusqua ? Math.sin(t * 60) * 5 : 0), yVerre);
    for (const e of eclats) { e.y -= 50 * dt; e.v -= dt; if (e.v > 0) envol(ctx, e.txt, e.x, e.y, e.bon); }
    while (eclats.length && eclats[0].v <= 0) eclats.shift();
    if (t < rougeJusqua) { ctx.fillStyle = 'rgba(255,84,51,' + (rougeJusqua - t) + ')'; ctx.fillRect(0, 0, l, h); }
    entete(ctx, l, 'Attrape-Glaçons', points + ' point' + (Math.abs(points) > 1 ? 's' : ''), duree - t, duree);
    if (t < 2.5) etiquette(ctx, 'Glisse ton verre', l / 2, h * 0.32, { sous: 'et évite les piments', opacite: Math.min(1, (2.5 - t) * 3) });
    if (fini) {
      const n = Math.max(0, points), g = Math.min(2, piments);
      etiquette(ctx, n + ' point' + (n > 1 ? 's' : ''), l / 2, h * 0.4, { taille: 52, sous: g ? 'Piment : ' + g + ' gorgée' + (g > 1 ? 's' : '') : '' });
    }
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', bouge); canvas.removeEventListener('pointermove', bouge); toile.liberer(); finir(); } };
}
