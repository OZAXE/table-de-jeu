// La Bonne Couleur : un nom de couleur s'affiche, écrit dans une AUTRE couleur.
// Touche la couleur de l'encre, pas le mot ! Bonne réponse +1, mauvaise -1.
// Score = total (au moins 0).
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, entete, envol, etiquette, lampe, ombre, OR, poser } from './dessin.js';
import { dedans, quatre, touche, verreCouleur } from './dessin2.js';

const COULEURS = [['ROUGE', '#f0483e', '#94201a'], ['VERT', '#3fbf62', '#17692f'], ['BLEU', '#3f92f5', '#16509c'], ['JAUNE', '#ffd23a', '#b07c08']];
const TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif';
const ardoise = (l, h) => { const lg = Math.min(l - 36, 470), y = 74, ht = Math.min(h - 236 - y, 380); return { x: (l - lg) / 2, y: y + (h - 236 - y - ht) * 0.4, lg, ht }; };

// Un mur violet, l'ardoise du bar dans son cadre, et le comptoir où sont posées les touches.
const mur = decor('couleur', (ctx, l, h) => {
  ctx.fillStyle = '#7a4aa0'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < l; x += 64) ctx.fillRect(x, 0, 32, h);
  lampe(ctx, l, h, { x: 0.38, y: 0.26, force: 0.36, bords: 'rgba(24,6,44,0.62)' });
  const a = ardoise(l, h);
  ombre(ctx, l / 2 + 6, a.y + a.ht / 2 + 14, a.lg * 0.66, a.ht * 0.7, 0.6);
  bois(ctx, a.x, a.y, a.lg, a.ht, { base: '#b8733a', chant: 9 });
  ctx.fillStyle = '#4a200c'; ctx.fillRect(a.x + 13, a.y + 13, a.lg - 26, a.ht - 26);
  ctx.fillStyle = '#23282b'; ctx.fillRect(a.x + 16, a.y + 17, a.lg - 32, a.ht - 33);
  bois(ctx, 0, h - 222, l, 222, { base: '#8f4e22', chant: 16 });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const cartes = Array.from({ length: 80 }, () => {
    const mot = Math.floor(rng() * 4);
    let encre = Math.floor(rng() * 4);
    if (rng() < 0.75 && encre === mot) encre = (encre + 1 + Math.floor(rng() * 3)) % 4;
    return { mot, encre };
  });
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let k = 0, bons = 0, faux = 0, maintenant = 0, fini = false, flash = null;

  const score = () => Math.max(0, bons - faux);
  const finir = () => { if (fini) return; fini = true; rapporter(score()); };
  const boutons = () => quatre(toile.l, toile.h, 76, 200);
  const toucher = (e) => {
    e.preventDefault();
    if (fini) return;
    const p = point(canvas, e);
    const b = boutons().find(b => dedans(b, p));
    if (!b) return;
    const bon = b.i === cartes[k].encre;
    if (bon) bons++; else faux++;
    flash = { bon, i: b.i, t: maintenant };
    k = Math.min(k + 1, cartes.length - 1);
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    mur(ctx, l, h);
    const a = ardoise(l, h), cx = l / 2, cy = a.y + a.ht * 0.54, depuis = flash ? t - flash.t : 9;
    if (depuis < 0.2) { ctx.fillStyle = flash.bon ? 'rgba(63,191,98,0.4)' : 'rgba(240,72,62,0.5)'; ctx.fillRect(a.x + 16, a.y + 17, a.lg - 32, a.ht - 33); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e6dcc8'; ctx.font = '700 19px "Archivo Narrow", sans-serif'; ctx.fillText('Quelle est la couleur de l\'encre ?', cx, a.y + 42);
    const c = cartes[k];
    if (!fini) {
      // Le mot arrive en grossissant : on voit qu'il a changé, même si c'est le même.
      const e = 0.8 + 0.2 * Math.min(1, depuis / 0.1);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(e, e); ctx.fillStyle = COULEURS[c.encre][1]; ctx.font = '400 ' + Math.round(Math.min(a.lg * 0.4, a.ht * 0.56)) + 'px ' + TITRE; ctx.fillText(COULEURS[c.mot][0], 0, 0); ctx.restore();
    }
    for (const b of boutons()) {
      const [, base, sombre] = COULEURS[b.i], e = flash && flash.i === b.i ? Math.max(0, 1 - depuis / 0.15) : 0;
      touche(ctx, b, base, sombre, e);
      poser(ctx, verreCouleur(base, sombre), b.x + b.lg / 2, b.y + b.ht / 2 - 2 + e * 7);
      if (flash && flash.i === b.i && depuis < 0.5) envol(ctx, flash.bon ? '+1' : '-1', b.x + b.lg / 2 + 48, b.y + 22 - depuis * 60, flash.bon);
    }
    entete(ctx, l, 'La Bonne Couleur', score() + ' point' + (score() > 1 ? 's' : ''), duree - t, duree);
    if (fini) etiquette(ctx, score() + ' point' + (score() > 1 ? 's' : ''), cx, cy, { taille: 52, fond: OR, sous: bons + (bons > 1 ? ' justes' : ' juste') + ', ' + faux + (faux > 1 ? ' erreurs' : ' erreur') });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
