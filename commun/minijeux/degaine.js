// Dégaine : touche l'écran dès que « TCHIN ! » s'affiche. 3 manches.
// Score = somme des temps de réaction en millisecondes (le plus bas gagne).
// Trop tôt : 1 000 ms pour la manche (2 faux départs : 1 gorgée), 2 000 en duel. Rien au bout de 2 s : 2 000 ms.
import { aleatoire, creerToile, boucle } from './outils.js';
import { decor, entete, etiquette, ombre, poser, rond } from './dessin.js';
import { mur, pintePleine } from './dessin1.js';

const calme = decor('degaine calme', (ctx, l, h) => mur(ctx, l, h, '#3d3f8f', h * 0.24));
const fete = decor('degaine fete', (ctx, l, h) => {   // des rayons dorés : impossible à rater
  ctx.fillStyle = '#f0b81e'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = '#ffd65a'; const r = l + h;
  for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; ctx.beginPath(); ctx.moveTo(l / 2, h * 0.5); ctx.lineTo(l / 2 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r); ctx.lineTo(l / 2 + Math.cos(a + 0.22) * r, h * 0.5 + Math.sin(a + 0.22) * r); ctx.fill(); }
});

const TROP_TOT = 1000, TROP_TARD = 2000;

export function jouer({ hote, graine, duree, court = false, rapporter }) {
  const MANCHES = court ? 1 : 3;
  const rng = aleatoire(graine);
  const attentes = Array.from({ length: MANCHES }, () => 1.3 + rng() * 2.4);
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const temps = [];
  let fauxDeparts = 0, manche = 0, etape = 'attente', debutEtape = 0, maintenant = 0, signal = 0, dernier = '', fini = false;

  const finir = () => {
    if (fini) return;
    fini = true;
    while (temps.length < MANCHES) temps.push(TROP_TARD);
    rapporter(temps.reduce((a, b) => a + b, 0), { gorgees: fauxDeparts >= 2 ? 1 : 0 });
  };
  const suivante = (ms, texte) => {
    temps.push(ms);
    dernier = texte;
    manche++;
    etape = manche >= MANCHES ? 'fin' : 'pause';
    debutEtape = maintenant;
    if (etape === 'fin') finir();
  };
  const toucher = (e) => {
    e.preventDefault();
    if (etape === 'attente') { fauxDeparts++; suivante(court ? TROP_TARD : TROP_TOT, fauxDeparts >= 2 ? 'Encore trop tôt : 1 gorgée' : court ? 'Trop tôt !' : 'Trop tôt ! +1 000 ms'); }
    else if (etape === 'signal') {
      const ms = Math.round((performance.now() - signal));
      suivante(ms, ms + ' ms');
    }
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (etape === 'attente' && t - debutEtape >= attentes[manche]) { etape = 'signal'; signal = performance.now(); debutEtape = t; }
    if (etape === 'signal' && t - debutEtape >= TROP_TARD / 1000) suivante(TROP_TARD, 'Trop lent ! 2 000 ms');
    if (etape === 'pause' && t - debutEtape >= 1.2) { etape = 'attente'; debutEtape = t; }
    if (t >= duree) finir();

    const signalVu = etape === 'signal', cx = l / 2, taille = Math.min(1.25, l / 330, h / 560), y = signalVu ? h * 0.5 : h * 0.76 - 62 * taille;
    (signalVu ? fete : calme)(ctx, l, h);
    // Deux pintes : à distance pendant l'attente, l'une contre l'autre au signal.
    const u = t - debutEtape, ecart = (signalVu ? 50 : 92) * taille, frisson = etape === 'attente' ? Math.sin(t * 5) * 0.03 : 0;
    for (const s of [-1, 1]) {
      if (!signalVu) ombre(ctx, cx + s * ecart + 8, h * 0.76 + 2, 62 * taille, 15 * taille, 0.55);
      ctx.save(); ctx.translate(cx + s * ecart, y); ctx.scale(s * taille, taille); ctx.rotate(signalVu ? -0.2 : frisson); poser(ctx, pintePleine(90), 0, 0); ctx.restore();
    }
    if (signalVu) for (let k = 0; k < 16; k++) {
      const a = -Math.PI * (0.08 + 0.84 * k / 15), d = 50 + u * (220 + (k % 4) * 90);
      rond(ctx, cx + Math.cos(a) * d, y - 60 * taille + Math.sin(a) * d + u * u * 500, 5 + k % 4 * 2, k % 3 ? '#fffaf0' : '#d9860c');
    }
    entete(ctx, l, 'Dégaine', court ? '' : 'Manche ' + Math.min(temps.length + (etape === 'pause' ? 0 : 1), MANCHES) + ' / ' + MANCHES, duree - t, duree);
    const yt = h * 0.25;
    if (etape === 'attente') etiquette(ctx, 'Attends…', cx, yt, { taille: 48, sous: 'touche dès que ça trinque' });
    else if (signalVu) etiquette(ctx, 'TCHIN !', cx, yt, { taille: 84, fond: '#ff5433' });
    else etiquette(ctx, dernier, cx, yt, { taille: /Trop|trop/.test(dernier) ? 36 : 54, fond: /Trop|trop/.test(dernier) ? '#ff5433' : undefined, sous: fini && MANCHES > 1 ? 'Total : ' + temps.reduce((a, b) => a + b, 0) + ' ms' : '' });
    if (!signalVu && MANCHES > 1) temps.forEach((ms, k) => etiquette(ctx, ms + ' ms', cx + (k - 1) * Math.min(120, l * 0.31), h * 0.9, { taille: 24 }));
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
