// Sol glissant : tu portes un plateau de trois pintes dans un bar bondé, vu de dessus. Glisse à
// gauche ou à droite pour éviter flaques, tabourets et bouteilles qui roulent, et ramasse les pièces.
// Un choc = une pinte perdue ; à la troisième le plateau tombe (1 gorgée).
// Score = 1 point par dixième de seconde tenu, 10 par pièce : deux joueurs qui vont au bout
// se départagent aux pièces.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bouteille, decor, entete, envol, etiquette, flaque, image, lampe, ombre, piece, poser, serveur, tabouret } from './dessin.js';

const VIES = 3, COULOIRS = 5, PIECE = 10, REPIT = 1;   // REPIT : secondes sans nouveau choc après un choc
// Le sol défile de plus en plus vite : chemin parcouru, en hauteurs d'écran.
const chemin = t => 0.42 * t + 0.01 * t * t;

const PARQUET = 480;   // hauteur du motif qui se répète
const parquet = l => image('parquet', l, PARQUET, ctx => {
  ctx.translate(-l / 2, -PARQUET / 2);
  const n = Math.max(6, Math.round(l / 52)), lg = l / n, teintes = ['#c98246', '#bd763b', '#d08c50', '#c27c42'];
  for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
    const y = j * 160 + (k % 2) * 80;
    for (const yy of [y, y - PARQUET]) {
      ctx.fillStyle = teintes[(k * 3 + j * 2) % 4]; ctx.fillRect(k * lg, yy, lg, 160);
      ctx.fillStyle = 'rgba(255,226,180,0.28)'; ctx.fillRect(k * lg + 1.5, yy + 1.5, lg - 3, 2);
      ctx.fillStyle = 'rgba(80,34,10,0.45)'; ctx.fillRect(k * lg, yy + 158, lg, 2.5);
      ctx.strokeStyle = 'rgba(110,54,20,0.2)'; ctx.lineWidth = 1.5;
      for (const u of [0.3, 0.66]) { ctx.beginPath(); ctx.moveTo((k + u) * lg, yy + 14); ctx.quadraticCurveTo((k + u) * lg + 5, yy + 80, (k + u) * lg, yy + 146); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(80,34,10,0.45)'; ctx.fillRect(k * lg - 1, 0, 2, PARQUET);
  }
});
const lumiere = decor('sol', (ctx, l, h) => lampe(ctx, l, h, { x: 0.4, y: 0.42, force: 0.3, bords: 'rgba(36,10,4,0.62)' }));

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  // Des rangées d'obstacles, de plus en plus serrées et garnies ; il reste toujours deux couloirs
  // libres. La pièce est dans un couloir libre, collée à un obstacle.
  const choses = [];
  for (let t = 0.7; t < duree - 0.6; t += Math.max(0.58, 1.05 - t * 0.022) + rng() * 0.2) {
    const couloirs = [0, 1, 2, 3, 4];
    for (let i = 4; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [couloirs[i], couloirs[j]] = [couloirs[j], couloirs[i]]; }
    const n = 1 + (rng() < 0.2 + t * 0.03 ? 1 : 0) + (rng() < t * 0.015 ? 1 : 0);
    const pris = couloirs.slice(0, n), libres = couloirs.slice(n);
    for (const c of pris) {
      const r = rng();
      choses.push({ t, c, type: r < 0.45 ? 'flaque' : r < 0.75 ? 'tabouret' : 'bouteille', decale: (rng() - 0.5) * 0.05, pris: false });
    }
    if (rng() < 0.6) choses.push({ t, c: libres.find(c => pris.some(q => Math.abs(q - c) === 1)) ?? libres[0], type: 'piece', decale: 0, pris: false });
  }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let x = 0.5, xVu = 0.5, vies = VIES, tenu = 0, pieces = 0, fini = false, tombe = false, choc = -10;
  const eclats = [];

  const score = () => Math.round(tenu * 10) + pieces * PIECE;
  const finir = () => { if (fini) return; fini = true; rapporter(score(), { gorgees: tombe ? 1 : 0 }); };
  const bouge = (e) => { e.preventDefault(); const p = point(canvas, e); x = Math.max(0.08, Math.min(0.92, p.x / toile.l)); };
  canvas.addEventListener('pointerdown', bouge);
  canvas.addEventListener('pointermove', bouge);

  const arreterBoucle = boucle((t, dt) => {
    const { l, h } = toile;
    if (!fini) tenu = Math.min(t, duree);
    if (t >= duree) finir();
    const c = chemin(fini ? tenu : t);
    // Le terrain garde une largeur de téléphone, même sur un grand écran.
    const large = Math.min(l, h * 0.75), gauche = (l - large) / 2, couloir = large / COULOIRS;
    const cible = Math.max(0.08, Math.min(0.92, (x * l - gauche) / large));
    xVu += (cible - xVu) * Math.min(1, dt * 22);
    const moi = gauche + xVu * large, yMoi = h - 150, taille = Math.min(1, couloir / 78);

    const sol = parquet(l), decal = Math.round((c * h) % PARQUET * 2) / 2;   // au demi-point : l'image reste nette et légère
    for (let y = decal - PARQUET; y < h; y += PARQUET) ctx.drawImage(sol.toile, 0, y, l, PARQUET);
    lumiere(ctx, l, h);

    for (const o of choses) {
      if (o.pris || t < o.t) continue;
      const roule = o.type === 'bouteille' ? 1.18 : 1;   // la bouteille arrive un peu plus vite que le sol
      const y = 10 + (c - chemin(o.t)) * h * roule;
      if (y > h + 60) { o.pris = true; continue; }
      const ox = gauche + (o.c + 0.5 + o.decale) * couloir;
      if (!fini && Math.abs(y - yMoi) < 40 * taille && Math.abs(ox - moi) < couloir * (o.type === 'piece' ? 0.62 : 0.5)) {
        if (o.type === 'piece') { o.pris = true; pieces++; eclats.push({ x: ox, y: yMoi - 70, txt: '+' + PIECE, v: 0.8, bon: true }); continue; }
        if (t - choc > REPIT) {
          o.pris = o.type !== 'flaque';
          vies--; choc = t;
          eclats.push({ x: moi, y: yMoi - 80, txt: ['Plus de pinte !', 'Plus qu\'une !', 'Aïe !'][vies], v: 0.9, bon: false });
          if (vies <= 0) { tombe = true; finir(); }
          if (o.pris) continue;
        }
      }
      if (o.type === 'flaque') poser(ctx, flaque(74), ox, y, { echelle: taille });
      else {
        ombre(ctx, ox + 6, y + 10, 40 * taille, 32 * taille, 0.45);
        if (o.type === 'tabouret') poser(ctx, tabouret(70), ox, y, { echelle: taille });
        else if (o.type === 'piece') poser(ctx, piece(), ox, y, { echelle: taille * (1 + Math.sin(t * 7) * 0.06) });
        else poser(ctx, bouteille(), ox, y, { echelle: taille * 0.86, angle: Math.sin(t * 5 + o.c) * 0.16 });
      }
    }
    // Le serveur se penche du côté où il va ; il clignote après un choc.
    const depuis = t - choc, tremble = depuis < 0.4 ? Math.sin(t * 60) * 7 : 0;
    ombre(ctx, moi + 8, yMoi + 22, 62 * taille, 74 * taille, 0.45);
    if (tombe || depuis > REPIT || Math.floor(t * 14) % 2) poser(ctx, serveur(Math.max(0, vies)), moi + tremble, yMoi, { echelle: taille, angle: Math.max(-0.3, Math.min(0.3, (cible - xVu) * 2.4)) + Math.sin(t * 9) * 0.025 });
    for (const e of eclats) { e.y -= 45 * dt; e.v -= dt; if (e.v > 0) envol(ctx, e.txt, Math.max(80, Math.min(l - 80, e.x)), e.y, e.bon); }
    while (eclats.length && eclats[0].v <= 0) eclats.shift();

    entete(ctx, l, 'Sol glissant', score() + ' points', duree - t, duree);
    if (t < 2.4) etiquette(ctx, 'Glisse pour éviter', l / 2, h * 0.3, { sous: 'et ramasse les pièces : +10', opacite: Math.min(1, (2.4 - t) * 3) });
    if (fini) etiquette(ctx, score() + ' points', l / 2, h * 0.36, { taille: 52, fond: tombe ? '#ff5433' : undefined, sous: tombe ? 'Plateau renversé : 1 gorgée' : 'Service réussi, ' + pieces + ' pièce' + (pieces > 1 ? 's' : '') });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', bouge); canvas.removeEventListener('pointermove', bouge); toile.liberer(); finir(); } };
}
