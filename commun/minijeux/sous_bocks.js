// Pile de Sous-Bocks : un sous-bock glisse de gauche à droite au-dessus de la
// pile. Touche pour le lâcher : ce qui dépasse tombe, la pile s'affine. Touche
// à côté et c'est fini. Score = nombre de sous-bocks empilés.
import { creerToile, boucle, pave } from './outils.js';
import { decor, entete, etiquette, ombre } from './dessin.js';
import { mur } from './dessin1.js';

const EPAIS = 22, COULEURS = ['#e2483a', '#f0b81e', '#2f7fe0', '#2fae5c', '#a45ce0', '#f47c20'];
const COMPTOIR = 74;
const salle = decor('sous-bocks', (ctx, l, h) => mur(ctx, l, h, '#3b7d5c', COMPTOIR));
const enHauteur = decor('sous-bocks en hauteur', (ctx, l, h) => mur(ctx, l, h, '#3b7d5c'));   // la pile a dépassé l'écran

// Un sous-bock vu par la tranche : carton ivoire épais, dessus de couleur.
function sousBock(ctx, x, y, lg, couleur) {
  const r = Math.min(6, lg / 2), h = EPAIS - 2;
  pave(ctx, x, y, lg, h, r, '#a8875a'); pave(ctx, x, y, lg, h - 3, r, '#fbf3e2'); pave(ctx, x, y, lg, h * 0.52, Math.min(r, h * 0.26), couleur);
  if (lg > 16) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + r, y + 2, (lg - r * 2) * 0.55, 2.5); }
}

export function jouer({ hote, duree, rapporter }) {
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let pile = null, mobile = null, chutes = [], fini = false, maintenant = 0, parfait = 0;

  const debut = () => {
    const { l } = toile;
    const lg = Math.min(220, l * 0.55);
    pile = [{ x: l / 2 - lg / 2, lg }];
    nouveau();
  };
  // Le va-et-vient garde une largeur de téléphone, même sur un grand écran.
  const gauche = () => Math.max(0, toile.l / 2 - 210);
  const nouveau = () => {
    const haut = pile[pile.length - 1];
    const v = Math.min(420, 150 + pile.length * 14);
    mobile = { x: gauche(), lg: haut.lg, v };
  };
  const finir = () => { if (fini) return; fini = true; mobile = null; rapporter(Math.max(0, pile.length - 1)); };
  const toucher = (e) => {
    e.preventDefault();
    if (fini || !mobile) return;
    const haut = pile[pile.length - 1];
    const g = Math.max(mobile.x, haut.x), d = Math.min(mobile.x + mobile.lg, haut.x + haut.lg);
    if (d - g <= 2) { chutes.push({ x: mobile.x, lg: mobile.lg, y: 0, vy: 0, n: pile.length }); finir(); return; }
    if (Math.abs(mobile.x - haut.x) < 4) { parfait = maintenant; pile.push({ x: haut.x, lg: haut.lg }); }
    else {
      if (mobile.x < g) chutes.push({ x: mobile.x, lg: g - mobile.x, y: 0, vy: 0, n: pile.length });
      if (mobile.x + mobile.lg > d) chutes.push({ x: d, lg: mobile.x + mobile.lg - d, y: 0, vy: 0, n: pile.length });
      pile.push({ x: g, lg: d - g });
    }
    nouveau();
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (!pile) debut();
    if (t >= duree) finir();
    if (mobile) {
      mobile.x += mobile.v * dt;
      const g0 = gauche();
      if (mobile.x + mobile.lg > l - g0) { mobile.x = l - g0 - mobile.lg; mobile.v = -Math.abs(mobile.v); }
      if (mobile.x < g0) { mobile.x = g0; mobile.v = Math.abs(mobile.v); }
    }
    // La pile descend pour que le haut reste visible, et le comptoir avec elle.
    const decal = Math.max(0, pile.length * EPAIS - h * 0.45), base = h - COMPTOIR - EPAIS + 12;
    const yDe = n => base - n * EPAIS + decal;
    (decal > 0 ? enHauteur : salle)(ctx, l, h);
    if (!decal) ombre(ctx, pile[0].x + pile[0].lg / 2 + 8, base + EPAIS, pile[0].lg * 0.62, 12, 0.6);
    pile.forEach((b, n) => { const y = yDe(n); if (y < h + 30) sousBock(ctx, b.x, y, b.lg, n === 0 ? '#8a4a1e' : COULEURS[n % COULEURS.length]); });
    for (const c of chutes) { c.vy += 900 * dt; c.y += c.vy * dt; sousBock(ctx, c.x, yDe(c.n) + c.y, c.lg, COULEURS[c.n % COULEURS.length]); }
    chutes = chutes.filter(c => yDe(c.n) + c.y < h + 40);
    if (mobile) {
      const haut = pile[pile.length - 1], y = yDe(pile.length);
      ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(haut.x, 51, haut.lg, y - 51);   // la colonne à viser
      sousBock(ctx, mobile.x, y - 6, mobile.lg, COULEURS[pile.length % COULEURS.length]);
    }
    const n = pile.length - 1, texte = n + ' sous-bock' + (n > 1 ? 's' : '');
    entete(ctx, l, 'Pile de Sous-Bocks', n + ' empilé' + (n > 1 ? 's' : ''), duree - t, duree);
    if (fini) etiquette(ctx, texte, l / 2, h * 0.27, { taille: 52 });
    else if (parfait && t - parfait < 0.6) etiquette(ctx, 'Parfait !', l / 2, h * 0.22, { taille: 40, fond: '#f0b81e' });
    else if (pile.length === 1) etiquette(ctx, 'Touche pour lâcher', l / 2, h * 0.22, { sous: 'ce qui dépasse tombe' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
