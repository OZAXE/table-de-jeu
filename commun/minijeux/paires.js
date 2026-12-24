// Paires de Sous-Bocks : 16 sous-bocks retournés, 8 paires. Retourne-les deux
// par deux pour retrouver toutes les paires, le plus vite possible.
// Score = temps en millisecondes + 1 s par erreur (le plus bas gagne).
// Pas fini à temps : 10 s par paire manquante en plus du temps. Les erreurs comptent
// au plus 8 s par paire trouvée : chercher ne fait jamais pire que ne rien faire.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, envol, etiquette, lampe, poser } from './dessin.js';
import { cadre, dos, face } from './dessin3.js';

const MOTIFS = ['pinte', 'vin', 'martini', 'whisky', 'tropical', 'champagne', 'mojito', 'cafe'];
const ERREUR = 1000, MANQUE = 10000, ERREURS_PAR_PAIRE = 8;
const TOURNE = 0.16;   // secondes pour retourner un sous-bock

// Une nappe de bistrot à carreaux.
const nappe = decor('paires', (ctx, l, h) => {
  ctx.fillStyle = '#f3e2c6'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(196,52,40,0.55)';
  for (let x = 0; x < l; x += 56) ctx.fillRect(x, 0, 28, h);
  for (let y = 0; y < h; y += 56) ctx.fillRect(0, y, l, 28);
  lampe(ctx, l, h, { x: 0.4, y: 0.36, force: 0.25, bords: 'rgba(40,8,6,0.7)' });
});

export function jouer({ hote, graine, duree, deja = 0, rapporter }) {
  const rng = aleatoire(graine);
  const cartes = [...MOTIFS, ...MOTIFS].map(m => ({ m, trouve: false, vue: 0 }));
  for (let i = cartes.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cartes[i], cartes[j]] = [cartes[j], cartes[i]]; }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let ouvertes = [], erreurs = 0, maintenant = 0, fini = false, cacherA = 0, score = 0;
  const gains = [];

  const finir = () => {
    if (fini) return;
    fini = true;
    const manquantes = cartes.filter(c => !c.trouve).length / 2;
    const comptees = Math.min(erreurs, (cartes.length / 2 - manquantes) * ERREURS_PAR_PAIRE);
    score = Math.round((deja + Math.min(maintenant, duree)) * 1000) + comptees * ERREUR + manquantes * MANQUE;
    rapporter(score);
  };
  const cases = () => {
    const { l, h } = toile;
    const c = Math.min((l - 24) / 4, (h - 140) / 4);
    const x0 = l / 2 - c * 2, y0 = 70 + Math.max(0, (h - 110 - c * 4) / 2);
    return cartes.map((k, i) => ({ x: x0 + (i % 4) * c, y: y0 + Math.floor(i / 4) * c, c }));
  };
  const toucher = (e) => {
    e.preventDefault();
    if (fini) return;
    if (ouvertes.length === 2) { if (maintenant < cacherA) return; ouvertes = []; }
    const p = point(canvas, e);
    const i = cases().findIndex(z => p.x >= z.x && p.x <= z.x + z.c && p.y >= z.y && p.y <= z.y + z.c);
    if (i < 0 || cartes[i].trouve || ouvertes.includes(i)) return;
    ouvertes.push(i);
    if (ouvertes.length === 2) {
      const [a, b] = ouvertes;
      if (cartes[a].m === cartes[b].m) { cartes[a].trouve = cartes[b].trouve = true; cartes[a].quand = cartes[b].quand = maintenant; ouvertes = []; if (cartes.every(c => c.trouve)) finir(); }
      else { erreurs++; cacherA = maintenant + 0.7; gains.push({ i: b, t: maintenant }); }
    }
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    if (ouvertes.length === 2 && t >= cacherA) ouvertes = [];
    nappe(ctx, l, h);
    const grille = cases();
    for (const [i, z] of grille.entries()) {
      const k = cartes[i], x = z.x + z.c / 2, y = z.y + z.c / 2, c = z.c - 10;
      // Le sous-bock pivote : il s'amincit, puis montre l'autre côté.
      k.vue = Math.max(0, Math.min(1, k.vue + (k.trouve || ouvertes.includes(i) ? dt : -dt) / TOURNE));
      const saute = k.trouve ? Math.max(0, 1 - (t - k.quand) / 0.35) : 0;
      ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.04, Math.abs(k.vue * 2 - 1)), 1);
      if (k.trouve) { cadre(ctx, -c / 2 - 4, -c / 2 - 4, c + 8, c + 8, c * 0.22); ctx.fillStyle = '#f0b81e'; ctx.fill(); }
      poser(ctx, k.vue < 0.5 ? dos(c) : face(k.m, c), 0, 0, { echelle: 1 + Math.sin(saute * Math.PI) * 0.12 });
      ctx.restore();
    }
    while (gains.length && t - gains[0].t > 0.8) gains.shift();
    for (const g of gains) { const z = grille[g.i]; envol(ctx, '+1 s', z.x + z.c / 2, z.y + z.c * 0.35 - (t - g.t) * 40, false); }
    const n = cartes.filter(c => c.trouve).length / 2;
    entete(ctx, l, 'Paires', n + ' / 8' + (erreurs ? ', ' + erreurs + ' erreur' + (erreurs > 1 ? 's' : '') : ''), duree - t, duree);
    if (t < 1.8 && !fini && !ouvertes.length && !n) etiquette(ctx, 'Retrouve les 8 paires', l / 2, h / 2, { opacite: Math.min(1, (1.8 - t) * 3) });
    if (fini) etiquette(ctx, (score / 1000).toFixed(1).replace('.', ',') + ' s', l / 2, h / 2, { taille: 54, fond: n === 8 ? '#f0b81e' : undefined, sous: n === 8 ? 'Toutes les paires' : n + ' paire' + (n > 1 ? 's' : '') + ' sur 8' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
