// Le Bon Verre : un client commande un verre ; trouve-le le plus vite possible
// parmi ceux du comptoir. 6 commandes. Mauvais verre : +1,5 s.
// Score = temps total en millisecondes (le plus bas gagne). Pas fini à temps : tout
// le temps écoulé, plus 8 s par commande pas servie. Les erreurs d'une commande sont
// plafonnées sous ces 8 s : chercher ne fait jamais pire que ne rien faire.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, envol, etiquette, lampe, ombre, poser } from './dessin.js';
import { boisson, cadre, commande, planche } from './dessin3.js';

const VERRES = ['pinte', 'blonde', 'flute', 'vin', 'martini', 'tropical', 'champagne', 'whisky', 'mojito', 'shot', 'soda', 'perles', 'cafe', 'theiere', 'lait', 'brique'];
const COMMANDES = 6, COLS = 4, LIGNES = 4, PENALITE = 1500, ERREURS_MAX = 5, NON_FAIT = 8000;

// La grille de verres : une étagère par rangée.
const plan = (l, h) => { const c = Math.min((l - 40) / COLS, (h * 0.6) / LIGNES); return { c, x0: l / 2 - (c * COLS) / 2, y0: h * 0.33 }; };
const armoire = decor('bon verre', (ctx, l, h) => {
  const { c, x0, y0 } = plan(l, h), a = x0 - 12, lg = c * COLS + 24, ht = c * LIGNES + 12;
  ctx.fillStyle = '#b8553a'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(110,34,20,0.35)'; for (let x = 0; x < l; x += 44) ctx.fillRect(x, 0, 22, h);
  lampe(ctx, l, h, { x: 0.4, y: 0.25, force: 0.36 });
  cadre(ctx, a - 4, y0 - 12, lg + 8, ht + 20, 12); ctx.fillStyle = 'rgba(18,6,2,0.45)'; ctx.fill();
  cadre(ctx, a, y0 - 16, lg, ht + 16, 10); ctx.fillStyle = '#8a4a20'; ctx.fill();
  ctx.fillStyle = '#4c2030'; ctx.fillRect(a + 9, y0 - 7, lg - 18, ht);
  ctx.save(); ctx.beginPath(); ctx.rect(a + 9, y0 - 7, lg - 18, ht); ctx.clip();
  ctx.translate(a, y0); lampe(ctx, lg, ht, { x: 0.4, y: 0.3, force: 0.3, bords: 'rgba(20,4,10,0.4)' }); ctx.restore();
  for (let k = 0; k < LIGNES; k++) planche(ctx, a + 9, y0 + (k + 1) * c - 11, lg - 18, 11);
});

export function jouer({ hote, graine, duree, deja = 0, rapporter }) {
  const rng = aleatoire(graine);
  const manches = Array.from({ length: COMMANDES }, () => {
    const cible = VERRES[Math.floor(rng() * VERRES.length)];
    const autres = VERRES.filter(v => v !== cible);
    const grille = Array.from({ length: COLS * LIGNES }, () => autres[Math.floor(rng() * autres.length)]);
    grille[Math.floor(rng() * grille.length)] = cible;
    return { cible, grille };
  });
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const temps = [];
  let manche = 0, debutManche = 0.4, penalites = 0, maintenant = 0, fini = false, rouge = -1, rougeJusqua = 0, pause = 0;

  let score = 0;
  const finir = () => {
    if (fini) return;
    fini = true;
    const servies = temps.length;
    score = deja * 1000 + temps.reduce((a, b) => a + b, 0);
    if (servies < COMMANDES) score += Math.max(0, Math.round((Math.min(maintenant, duree) - debutManche) * 1000)) + (COMMANDES - servies) * NON_FAIT;
    score = Math.round(score);
    rapporter(score);
  };
  const cases = () => {
    const { l, h } = toile;
    const { c, x0, y0 } = plan(l, h);
    return manches[Math.min(manche, COMMANDES - 1)].grille.map((v, k) => ({ v, x: x0 + (k % COLS) * c, y: y0 + Math.floor(k / COLS) * c, c }));
  };
  const toucher = (e) => {
    e.preventDefault();
    if (fini || maintenant < debutManche || maintenant < pause) return;
    const p = point(canvas, e);
    const k = cases().findIndex(z => p.x >= z.x && p.x <= z.x + z.c && p.y >= z.y && p.y <= z.y + z.c);
    if (k < 0) return;
    if (manches[manche].grille[k] !== manches[manche].cible) { penalites++; rouge = k; rougeJusqua = maintenant + 0.3; return; }
    temps.push(Math.round((maintenant - debutManche) * 1000) + Math.min(penalites, ERREURS_MAX) * PENALITE);
    penalites = 0; rouge = -1;
    manche++;
    pause = maintenant + 0.5;
    debutManche = pause;
    if (manche >= COMMANDES) finir();
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    armoire(ctx, l, h);
    const detail = fini ? '' : (manche + 1) + ' / ' + COMMANDES;
    if (fini) {
      etiquette(ctx, (score / 1000).toFixed(2).replace('.', ',') + ' s', l / 2, h * 0.2, { taille: 52, sous: manche < COMMANDES ? manche + ' / ' + COMMANDES + ' commandes servies' : 'Tout est servi', fond: manche < COMMANDES ? '#ff5433' : '#f0b81e' });
      entete(ctx, l, 'Le Bon Verre', detail, duree - t, duree);
      return;
    }
    const m = manches[manche];
    commande(ctx, 'Le client veut :', m.cible, l / 2, Math.min(h * 0.33 - 72, 130));
    if (t >= pause) for (const [k, z] of cases().entries()) {
      const faux = k === rouge && t < rougeJusqua, x = z.x + z.c / 2, y = z.y + z.c - 10, g = z.c * 0.82;
      if (faux) { cadre(ctx, z.x + 3, z.y + 2, z.c - 6, z.c - 14, 10); ctx.fillStyle = 'rgba(255,84,51,0.75)'; ctx.fill(); }
      ombre(ctx, x + 3, y, z.c * 0.38, 6, 0.6);
      poser(ctx, boisson(z.v, g), x + (faux ? Math.sin(t * 55) * 4 : 0), y - g * 0.46);
    }
    if (rouge >= 0 && t < rougeJusqua + 0.4 && t >= pause) { const z = cases()[rouge]; envol(ctx, '+1,5 s', Math.max(50, Math.min(l - 50, z.x + z.c / 2)), z.y + 6 - (t - rougeJusqua + 0.3) * 30, false); }
    entete(ctx, l, 'Le Bon Verre', detail, duree - t, duree);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
