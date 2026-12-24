// Fléchettes : le viseur tremble sur la cible (on a un peu bu...). Touche pour
// lancer. 5 fléchettes. Centre 50, puis 30, 20, 10, 5. Score = total.
import { aleatoire, creerToile, boucle } from './outils.js';
import { decor, entete, envol, etiquette, lampe, ombre, OR, poser, rond } from './dessin.js';
import { cible, flechette } from './dessin2.js';

// rayon, points, couleur, encre de la valeur écrite dessus.
const ANNEAUX = [[0.1, 50, '#e2483a', '#fff'], [0.3, 30, '#2f9a58', '#fff'], [0.55, 20, '#fbf3e2', '#1b1613'], [0.8, 10, '#1f1a18', '#fbf3e2'], [1, 5, '#cf3f2c', '#fff']];

const place = (l, h) => ({ cx: l / 2, cy: h * 0.48, r: Math.min(l * 0.39, h * 0.29) });

// Un mur de briques, la lampe au-dessus de la cible, un soubassement de bois.
const mur = decor('flechettes', (ctx, l, h) => {
  ctx.fillStyle = '#7e2f26'; ctx.fillRect(0, 0, l, h);
  const lg = 64, ht = 28, teintes = ['#b04a38', '#a84434', '#b9523e', '#a03e30'];
  for (let j = 0; j * ht < h; j++) for (let k = -1; k * lg < l; k++) {
    ctx.fillStyle = teintes[(k * 3 + j * 5 + 8) % 4];
    ctx.fillRect(k * lg + (j % 2) * lg / 2 + 1.5, j * ht + 1.5, lg - 3, ht - 3);
  }
  const y = h * 0.86;
  ctx.fillStyle = '#5a2a10'; ctx.fillRect(0, y, l, h - y);
  ctx.fillStyle = '#6e3616'; for (let x = (l / 2) % 48 - 48; x < l; x += 48) ctx.fillRect(x + 2, y, 44, h);
  ctx.fillStyle = '#c47a3c'; ctx.fillRect(0, y - 7, l, 12); ctx.fillStyle = '#e8a864'; ctx.fillRect(0, y - 7, l, 3);
  lampe(ctx, l, h, { x: 0.45, y: 0.38, force: 0.42, bords: 'rgba(24,4,2,0.72)' });
  const { cx, cy, r } = place(l, h);
  ombre(ctx, cx + 10, cy + 18, r * 1.4, r * 1.4, 0.7);
});

export function jouer({ hote, graine, duree, court = false, rapporter }) {
  const FLECHETTES = court ? 3 : 5;
  const rng = aleatoire(graine);
  // Le tremblement : une somme de sinus (même pour tous), qui s'emballe à chaque fléchette.
  const ph = Array.from({ length: 6 }, () => rng() * 6.28);
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const tirs = [];
  let maintenant = 0, fini = false, pause = 0, tremble = 0.35;

  const total = () => tirs.reduce((a, b) => a + b.pts, 0);
  const finir = () => { if (fini) return; fini = true; rapporter(total()); };
  const geo = () => place(toile.l, toile.h);
  const viseur = (t) => {
    const { cx, cy, r } = geo();
    return {
      x: cx + r * tremble * (Math.sin(t * 1.7 + ph[0]) * 0.6 + Math.sin(t * 3.1 + ph[1]) * 0.4),
      y: cy + r * tremble * (Math.sin(t * 1.3 + ph[2]) * 0.6 + Math.sin(t * 2.7 + ph[3]) * 0.4),
    };
  };
  const toucher = (e) => {
    e.preventDefault();
    if (fini || maintenant < pause) return;
    const v = viseur(maintenant), { cx, cy, r } = geo();
    const d = Math.hypot(v.x - cx, v.y - cy) / r;
    const an = ANNEAUX.find(a => d <= a[0]);
    tirs.push({ x: (v.x - cx) / r, y: (v.y - cy) / r, pts: an ? an[1] : 0, t: maintenant });
    pause = maintenant + 0.6;
    if (tirs.length >= FLECHETTES) finir();
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    // Le tremblement grandit en douceur : le viseur ne saute pas entre deux fléchettes.
    tremble = Math.min(0.35 + tirs.length * 0.09, tremble + dt * 0.18);
    mur(ctx, l, h);
    const { cx, cy, r } = geo(), dernier = tirs[tirs.length - 1];
    poser(ctx, cible(r, ANNEAUX), cx, cy);
    for (const s of tirs) {
      // Elle arrive de face, vite, puis reste plantée avec son ombre.
      const u = Math.min(1, (t - s.t) / 0.12), x = cx + s.x * r, y = cy + s.y * r, k = Math.max(0.62, r / 190);
      if (u === 1) { ctx.save(); ctx.translate(x + 20 * k, y + 34 * k); ctx.rotate(1.05); ombre(ctx, 0, 0, 34 * k, 8 * k, 0.55); ctx.restore(); }
      const vibre = u === 1 ? Math.sin((t - s.t) * 70) * 0.12 * Math.max(0, 1 - (t - s.t) / 0.4) : 0;
      poser(ctx, flechette(), x, y + (1 - u) * h * 0.3, { echelle: k * (1 + (1 - u) * 1.6), angle: vibre });
    }
    if (!fini) {
      const v = viseur(t), pret = t >= pause;
      ctx.globalAlpha = pret ? 1 : 0.35;
      for (const [c, ep] of [['rgba(27,22,19,0.85)', 7], ['#ffe08a', 3]]) {
        ctx.strokeStyle = c; ctx.lineWidth = ep; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(v.x, v.y, 17, 0, 7);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(v.x + a * 11, v.y + b * 11); ctx.lineTo(v.x + a * 27, v.y + b * 27); }
        ctx.stroke();
      }
      rond(ctx, v.x, v.y, 2.5, '#ffe08a');
      ctx.globalAlpha = 1;
    }
    if (dernier && t - dernier.t < 0.9) envol(ctx, dernier.pts ? '+' + dernier.pts : 'À côté !', cx + dernier.x * r, Math.max(84, cy + dernier.y * r - 34 - (t - dernier.t) * 45), dernier.pts > 0);
    // Les fléchettes qui restent, rangées sur le rebord de bois.
    for (let k = tirs.length; k < FLECHETTES; k++) poser(ctx, flechette(), l / 2 + (k - (FLECHETTES - 1) / 2) * 46 - 14, h * 0.915 - 20, { echelle: 0.72 });
    entete(ctx, l, 'Fléchettes', total() + ' points', duree - t, duree);
    const yt = Math.max(94, h * 0.145);
    if (fini && t - (dernier ? dernier.t : 0) > 0.5) etiquette(ctx, total() + ' points', l / 2, yt, { taille: 52, fond: OR });
    else if (!tirs.length && !fini) etiquette(ctx, 'Touche pour lancer', l / 2, yt, { sous: 'quand le viseur passe au centre' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
