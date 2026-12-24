// L'Addition : le serveur pose la note, trouve le bon total parmi 4, le plus
// de notes possible en 30 s. Bonne réponse +1, mauvaise -1 (3 erreurs : 1 gorgée).
// Score = bonnes réponses moins mauvaises (au moins 0).
// Le prix écrit est celui d'UN article : quand il y en a deux, ils sont dessinés deux fois.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, ENCRE, entete, envol, etiquette, lampe, ombre, OR, ORANGE, poser } from './dessin.js';
import { article, dedans, quatre, touche } from './dessin2.js';

const ARTICLES = [['pinte', 'Pinte', 6], ['vin', 'Verre de vin', 5], ['whisky', 'Whisky', 8], ['cocktail', 'Cocktail', 9], ['frites', 'Frites', 4], ['cacahuetes', 'Cacahuètes', 2], ['mojito', 'Mojito', 7], ['planche', 'Planche', 12]];
const TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif', TEXTE = '"Archivo Narrow", sans-serif';

// Un mur moutarde, un liseré ivoire et le comptoir de bois où l'on tape sa réponse.
const comptoir = decor('addition', (ctx, l, h) => {
  ctx.fillStyle = '#dc9b22'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(150,84,6,0.16)'; for (let x = 0; x < l; x += 56) ctx.fillRect(x, 0, 28, h);
  const y = h - 200;
  ombre(ctx, l / 2, y, l * 0.8, 26, 0.5);
  lampe(ctx, l, h, { x: 0.4, y: 0.25, force: 0.42, bords: 'rgba(80,30,4,0.6)' });
  bois(ctx, 0, y, l, 200, { base: '#8f4e22', chant: 16 });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const notes = Array.from({ length: 40 }, (_, k) => {
    const n = 2 + Math.min(2, Math.floor(k / 4));
    const lignes = Array.from({ length: n }, () => { const a = ARTICLES[Math.floor(rng() * ARTICLES.length)]; return [a, 1 + Math.floor(rng() * 2)]; });
    const total = lignes.reduce((s, [a, q]) => s + a[2] * q, 0);
    const choix = new Set([total]);
    while (choix.size < 4) { const d = [1, 2, 3, 4, 5, 6, 10][Math.floor(rng() * 7)] * (rng() < 0.5 ? -1 : 1); if (total + d > 0) choix.add(total + d); }
    const liste = [...choix];
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
    return { lignes, total, liste };
  });
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let k = 0, bons = 0, faux = 0, maintenant = 0, fini = false, retour = null, neuf = 0;

  const score = () => Math.max(0, bons - faux);
  const finir = () => { if (fini) return; fini = true; rapporter(score(), { gorgees: faux >= 3 ? 1 : 0 }); };
  const boutons = () => quatre(toile.l, toile.h, 64, 170);
  const toucher = (e) => {
    e.preventDefault();
    if (fini || (retour && maintenant < retour.jusqua)) return;
    const p = point(canvas, e);
    const i = boutons().findIndex(b => dedans(b, p));
    if (i < 0) return;
    const bon = notes[k].liste[i] === notes[k].total;
    if (bon) bons++; else faux++;
    retour = { bon, i, t: maintenant, jusqua: maintenant + 0.45 };
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (retour && t >= retour.jusqua) { retour = null; k = Math.min(k + 1, notes.length - 1); neuf = t; }
    if (t >= duree) finir();
    comptoir(ctx, l, h);
    const n = notes[k];
    // Le ticket descend à chaque nouvelle note ; son bord du bas est déchiré.
    const lg = Math.min(l - 44, 430), x0 = (l - lg) / 2, pas = 46, hn = 40 + n.lignes.length * pas + 54;
    const place = h - 200 - 62, y0 = 62 + Math.max(0, (place - hn) * 0.38);
    const arrive = Math.min(1, (t - neuf) / 0.18);
    ctx.save();
    ctx.translate(l / 2, y0 - (1 - arrive) * 40); ctx.rotate(k % 2 ? 0.012 : -0.012); ctx.translate(-lg / 2, 0); ctx.globalAlpha = arrive;
    ctx.shadowColor = 'rgba(60,24,2,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lg, 0); ctx.lineTo(lg, hn);
    const dents = Math.round(lg / 11);
    for (let j = 1; j <= dents; j++) ctx.lineTo(lg - lg * j / dents, hn + (j % 2 ? 7 : 0));
    ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8a7a60'; ctx.font = '700 14px ' + TEXTE;
    ctx.textAlign = 'left'; ctx.fillText('TABLE ' + (k + 1), 18, 22);
    ctx.textAlign = 'right'; ctx.fillText('SHIELD BAR', lg - 18, 22);
    n.lignes.forEach(([a, q], j) => {
      const y = 40 + pas * (j + 0.5);
      for (let i = 0; i < q; i++) poser(ctx, article(a[0]), q === 1 ? 50 : 34 + i * 32, y, { echelle: 0.86 });
      ctx.fillStyle = ENCRE; ctx.font = '700 ' + (lg < 340 ? 19 : 21) + 'px ' + TEXTE; ctx.textAlign = 'left';
      ctx.fillText(q + ' × ' + a[1], 92, y, lg - 194);   // ne touche jamais le prix
      ctx.font = '400 29px ' + TITRE; ctx.textAlign = 'right'; ctx.fillText(a[2] + ' €', lg - 58, y + 1);
      ctx.fillStyle = '#6e6048'; ctx.font = '700 16px ' + TEXTE; ctx.fillText('pièce', lg - 18, y + 3);
      ctx.fillStyle = 'rgba(27,22,19,0.1)'; ctx.fillRect(18, y + pas / 2 - 1, lg - 36, 1.5);
    });
    const yt = 40 + n.lignes.length * pas + 27;
    ctx.strokeStyle = ENCRE; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(18, yt - 26); ctx.lineTo(lg - 18, yt - 26); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = ENCRE; ctx.font = '400 33px ' + TITRE; ctx.textAlign = 'left'; ctx.fillText('Total', 18, yt);
    ctx.textAlign = 'right'; ctx.fillStyle = retour ? (retour.bon ? '#1f8a4a' : '#cf3f2c') : ENCRE; ctx.fillText(retour ? n.total + ' €' : '?', lg - 18, yt);
    ctx.restore();

    boutons().forEach((b, i) => {
      let c = ['#fbf3e2', '#c4a878'], encre = ENCRE;
      if (retour && n.liste[i] === n.total) { c = ['#2f9a58', '#14582e']; encre = '#fff'; }
      else if (retour && i === retour.i) { c = ['#e2483a', '#8a1f16']; encre = '#fff'; }
      const e = retour && i === retour.i ? 1 : 0;
      touche(ctx, b, c[0], c[1], e);
      ctx.fillStyle = encre; ctx.font = '400 38px ' + TITRE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n.liste[i] + ' €', b.x + b.lg / 2, b.y + b.ht / 2 - 2 + e * 7);
      if (e) envol(ctx, retour.bon ? '+1' : '-1', b.x + b.lg / 2, b.y - 8 - (t - retour.t) * 50, retour.bon);
    });
    entete(ctx, l, "L'Addition", bons + (bons > 1 ? ' justes' : ' juste') + (faux ? ', ' + faux + (faux > 1 ? ' erreurs' : ' erreur') : ''), duree - t, duree);
    if (fini) etiquette(ctx, score() + ' point' + (score() > 1 ? 's' : ''), l / 2, h * 0.42, { taille: 52, fond: faux >= 3 ? ORANGE : OR, sous: faux >= 3 ? faux + ' erreurs : 1 gorgée' : '' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
