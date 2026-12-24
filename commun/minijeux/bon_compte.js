// Le Bon Compte : des verres défilent sur le comptoir. Compte seulement ceux
// qu'on te demande, puis donne ton total. Score = écart avec le vrai compte
// (le plus bas gagne). Écart de 3 ou plus : 1 gorgée.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, etiquette, lampe, ombre, poser } from './dessin.js';
import { boisson, bouton, commande, planche, titre } from './dessin3.js';

const VERRES = ['pinte', 'vin', 'martini', 'whisky', 'tropical'];
const DEFILE = 10;   // secondes de défilé
// Une vitesse par comptoir : deux verres du même comptoir ne se cachent jamais l'un l'autre.
const VITESSES = [0.72, 0.9, 0.8];
const TAILLE = 56;
const rang = (k, h) => h * (0.4 + k * 0.2);   // le dessus de chaque comptoir

// Trois comptoirs l'un derrière l'autre, sur un mur de carreaux bleus.
const comptoirs = decor('bon compte', (ctx, l, h) => {
  ctx.fillStyle = '#2f66a8'; ctx.fillRect(0, 0, l, h);
  ctx.strokeStyle = 'rgba(12,34,70,0.3)'; ctx.lineWidth = 2;
  for (let y = 60, k = 0; y < h; y += 26, k++) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(l, y); for (let x = (k % 2) * 26; x < l; x += 52) { ctx.moveTo(x, y); ctx.lineTo(x, y + 26); } ctx.stroke(); }
  lampe(ctx, l, h, { x: 0.4, y: 0.3, force: 0.4, bords: 'rgba(6,16,40,0.62)' });
});
const planches = decor('bon compte planches', (ctx, l, h) => { for (let k = 0; k < 3; k++) planche(ctx, 0, rang(k, h), l, 24); });

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const cible = VERRES[Math.floor(rng() * VERRES.length)];
  // Chaque verre : moment d'entrée, comptoir, vitesse (en largeurs d'écran par seconde).
  const passages = [];
  let tt = 0.6;
  while (tt < DEFILE - 1.6) {
    passages.push({ t: tt, e: rng() < 0.38 ? cible : VERRES[Math.floor(rng() * VERRES.length)], ligne: Math.floor(rng() * 3), v: rng() });
    tt += 0.22 + rng() * 0.38;
  }
  for (const p of passages) p.v = VITESSES[p.ligne];
  const vrai = passages.filter(p => p.e === cible).length;
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let etape = 'defile', reponse = 0, fini = false, ecart = null;

  const finir = () => {
    if (fini) return;
    fini = true;
    ecart = Math.abs(reponse - vrai);
    etape = 'fin';
    rapporter(ecart, { gorgees: ecart >= 3 ? 1 : 0 });
  };
  // Boutons de la réponse.
  const boutons = () => {
    const { l, h } = toile;
    const y = h * 0.62;
    return [
      { id: '-', x: l / 2 - 110, y, r: 34 },
      { id: '+', x: l / 2 + 110, y, r: 34 },
      { id: 'ok', x: l / 2, y: h * 0.8, r: 0, lg: 200, ht: 58 },
    ];
  };
  const toucher = (e) => {
    e.preventDefault();
    if (etape !== 'reponse') return;
    const p = point(canvas, e);
    for (const b of boutons()) {
      const dedans = b.r ? Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 10 : Math.abs(p.x - b.x) <= b.lg / 2 && Math.abs(p.y - b.y) <= b.ht / 2;
      if (!dedans) continue;
      if (b.id === '-') reponse = Math.max(0, reponse - 1);
      else if (b.id === '+') reponse = Math.min(99, reponse + 1);
      else finir();
    }
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    const { l, h } = toile;
    if (etape === 'defile' && t >= DEFILE) etape = 'reponse';
    if (t >= duree) finir();
    comptoirs(ctx, l, h);
    if (etape === 'defile') {
      planches(ctx, l, h);
      for (const p of passages) {
        const x = (t - p.t) * p.v * l;
        if (x < -40 || x > l + 40) continue;
        const y = rang(p.ligne, h) + 3;
        ombre(ctx, x + 3, y, 27, 7, 0.5);
        poser(ctx, boisson(p.e, TAILLE), x, y - TAILLE * 0.46);
      }
      commande(ctx, 'Compte les', cible, l / 2, Math.min(118, h * 0.17));
    } else {
      ombre(ctx, l / 2, h * 0.3 + 50, 64, 14, 0.5);
      poser(ctx, boisson(cible, 110), l / 2, h * 0.3);
      titre(ctx, String(reponse), l / 2, h * 0.62, 104);
      if (etape === 'reponse') {
        etiquette(ctx, 'Combien ?', l / 2, h * 0.46, { taille: 34 });
        for (const b of boutons()) {
          if (b.r) bouton(ctx, b.id === '-' ? '−' : '+', b.x, b.y, b.r * 2, b.r * 2, { taille: 50 });
          else bouton(ctx, 'Valider', b.x, b.y, b.lg, b.ht, { fond: '#f0b81e', bord: '#9a6a08' });
        }
      } else {
        etiquette(ctx, 'Il y en avait ' + vrai, l / 2, h * 0.46, { taille: 34 });
        etiquette(ctx, ecart === 0 ? 'Pile !' : 'Écart : ' + ecart, l / 2, h * 0.79, { taille: 46, fond: ecart === 0 ? '#f0b81e' : ecart >= 3 ? '#ff5433' : undefined, sous: ecart >= 3 ? 'Une gorgée' : '' });
      }
    }
    entete(ctx, l, 'Le Bon Compte', '', duree - t, duree);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
