// Lancer de Cacahuètes : le copain ouvre la bouche et se balance derrière la table.
// Lance la cacahuète d'un coup de doigt vers le haut. 6 lancers.
// Dans la bouche : 3 points, frôlée : 1. Score = total.
// Tout est à l'échelle de l'écran : le même geste donne le même lancer sur tous les téléphones.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, entete, envol, etiquette, IVOIRE, lampe, ombre, OR, ORANGE, poser, rond } from './dessin.js';
import { bol, cacahuete, copain } from './dessin2.js';

const LANCERS = 6, BOUCHE = 0.18, DEPART = 0.875;   // hauteurs, de 0 (haut) à 1
// En hauteurs d'écran par seconde : gravité, vitesse maximale, geste trop mou pour compter.
const G = 1.07, VMAX = 1.9, MOU = 0.18;

// Un mur bleu lambrissé, une étagère, et la longue table de bois qui vient jusqu'à nous.
const salle = decor('cacahuete', (ctx, l, h) => {
  const y = h * 0.4;
  ctx.fillStyle = '#2f78b8'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = '#286aa6'; for (let x = (l / 2) % 60 - 60; x < l; x += 60) ctx.fillRect(x, 0, 3, y);
  lampe(ctx, l, y * 1.4, { x: 0.4, y: 0.3, force: 0.4, bords: 'rgba(6,20,50,0.6)' });
  ombre(ctx, l / 2, y, l * 0.8, 30, 0.55);
});
const table = decor('cacahuete table', (ctx, l, h) => {
  const y = h * 0.4;
  bois(ctx, 0, y, l, h - y, { base: '#b8692f', chant: 18 });
  ctx.save(); ctx.beginPath(); ctx.rect(0, y + 18, l, h); ctx.clip();
  // Les planches fuient vers le fond.
  ctx.strokeStyle = 'rgba(70,28,8,0.42)'; ctx.lineWidth = 3;
  for (let k = -6; k <= 6; k++) { ctx.beginPath(); ctx.moveTo(l / 2 + k * l * 0.17, y); ctx.lineTo(l / 2 + k * l * 0.34, h); ctx.stroke(); }
  const g = ctx.createRadialGradient(l * 0.42, h * 0.62, 0, l * 0.5, h * 0.7, Math.max(l, h) * 0.6);
  g.addColorStop(0, 'rgba(255,224,176,0.32)'); g.addColorStop(0.5, 'rgba(255,224,176,0)'); g.addColorStop(1, 'rgba(40,12,4,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, y, l, h);
  ctx.restore();
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  let phase = rng() * 6.28;
  const vit = 1.4 + rng() * 0.6;
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const notes = [], tombees = [], eclats = [];
  let vol = null, tenue = null, maintenant = 0, fini = false, retour = null;

  const total = () => notes.reduce((a, b) => a + b, 0);
  const finir = () => { if (fini) return; fini = true; rapporter(total()); };
  const large = () => Math.min(toile.l, toile.h * 0.62);   // le terrain garde une largeur de téléphone
  const bouche = () => ({ x: toile.l / 2 + Math.sin(phase) * large() * 0.36, y: toile.h * BOUCHE });
  const bas = (e) => { e.preventDefault(); if (fini || vol) return; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); tenue = [{ ...point(canvas, e), t: maintenant }]; };
  const bouge = (e) => { if (tenue) tenue.push({ ...point(canvas, e), t: maintenant }); };
  const lache = () => { tenue = null; };
  const haut = (e) => {
    if (!tenue || vol || fini) { tenue = null; return; }
    // La vitesse du doigt sur le dernier dixième de seconde : hésiter avant de lancer ne freine pas.
    const p = point(canvas, e), a = tenue.find(q => maintenant - q.t <= 0.1) || tenue[tenue.length - 1], debut = tenue[0];
    tenue = null;
    const dt = Math.max(0.03, maintenant - a.t), H = toile.h, vy = (a.y - p.y) / dt / H, vx = (p.x - a.x) / dt / H;
    if (vy < MOU) { if (debut.y - p.y > -20) retour = { txt: 'Plus fort !', sous: 'Un coup de doigt sec, vers le haut', t: maintenant }; return; }
    vol = { x: toile.l / 2, y: H * DEPART, vx: vx * 0.6 * H, vy: -Math.min(VMAX, vy * 1.1) * H, a: 0 };
  };
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', lache);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    // Il se balance un peu plus vite après chaque lancer, sans jamais sauter d'un coup.
    if (!fini) phase += dt * vit * (1 + notes.length * 0.12);
    const b = bouche(), k = large() / 390, avance = p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += G * h * dt; p.a += dt * 9; };
    if (vol) {
      avance(vol);
      const arrive = vol.y <= b.y + 10;
      if (arrive || vol.vy > 0) {
        const d = Math.abs(vol.x - b.x), n = vol.y <= b.y + 0.036 * h ? (d < 28 * k ? 3 : d < 60 * k ? 1 : 0) : 0;
        const court = vol.y > b.y + 0.036 * h;
        notes.push(n);
        retour = { n, t, txt: n === 3 ? 'Dans la bouche !' : n ? 'Frôlé !' : court ? 'Plus fort !' : 'À côté !', sous: court ? 'Elle est retombée avant d\'arriver' : '' };
        if (n) eclats.push({ x: b.x, y: b.y - 70 * k, txt: '+' + n, v: 0.9 });
        if (n < 3) tombees.push({ ...vol, vx: n ? (vol.x < b.x ? -1 : 1) * 0.25 * h : vol.vx, vy: n ? 0 : vol.vy });
        vol = null;
        if (notes.length >= LANCERS) finir();
      }
    }
    salle(ctx, l, h);
    const recent = retour && t - retour.t < 0.7 && retour.n !== undefined;
    const mine = recent ? (retour.n === 3 ? 'mange' : 'rate') : 'ouvre';
    const tete = Math.min(k, h / 780);   // sur un écran court, sa tête reste sous le bandeau
    poser(ctx, copain(mine), b.x, b.y - 14 * tete + (mine === 'mange' ? Math.sin(t * 26) * 2.5 : 0), { echelle: tete, angle: Math.cos(phase) * 0.06 });
    // La table passe devant son buste.
    ctx.save(); ctx.beginPath(); ctx.rect(0, h * 0.4, l, h); ctx.clip(); table(ctx, l, h); ctx.restore();
    // Le bol et la cacahuète à lancer ; elle suit un peu le doigt.
    ombre(ctx, l / 2 + 6, h - 14, 92 * k, 24 * k, 0.5); poser(ctx, bol(), l / 2, h - 36 * k, { echelle: k });
    if (!vol && !fini) {
      const p = tenue && tenue[tenue.length - 1], tire = p ? { x: Math.max(-26, Math.min(26, p.x - tenue[0].x)), y: Math.max(-34, Math.min(20, p.y - tenue[0].y)) } : { x: 0, y: Math.sin(t * 4) * 4 };
      poser(ctx, cacahuete(), l / 2 + tire.x, h * DEPART - 14 * k + tire.y, { angle: -0.5, echelle: 1.05 * k });
    }
    for (const c of tombees) { avance(c); if (c.y < h + 40) poser(ctx, cacahuete(), c.x, c.y, { angle: c.a, echelle: 0.75 * k }); }
    // Elle rapetisse en s'éloignant.
    if (vol) poser(ctx, cacahuete(), vol.x, vol.y, { angle: vol.a, echelle: k * (0.68 + 0.4 * Math.max(0, vol.y / h - BOUCHE)) });
    for (const e of eclats) { e.y -= 40 * dt; e.v -= dt; if (e.v > 0) envol(ctx, e.txt, e.x, Math.max(80, e.y), true); }
    // Une pastille par lancer : dorée dans la bouche, ivoire frôlée, rouge ratée.
    for (let i = 0; i < LANCERS; i++) {
      const px = l / 2 + (i - 2.5) * 27, py = h * 0.455, n = notes[i];
      rond(ctx, px, py + 1.5, 9.5, 'rgba(18,6,2,0.45)'); rond(ctx, px, py, 9.5, IVOIRE); rond(ctx, px, py, 7, n === undefined ? '#7a4218' : n === 3 ? OR : n ? '#e9d3a4' : '#cf3f2c');
    }
    entete(ctx, l, 'Lancer de Cacahuètes', total() + ' point' + (total() > 1 ? 's' : ''), duree - t, duree);
    const yt = h * 0.57;
    if (fini) etiquette(ctx, total() + ' point' + (total() > 1 ? 's' : ''), l / 2, yt, { taille: 52, fond: OR, sous: notes.filter(n => n === 3).length + ' dans la bouche' });
    else if (retour && t - retour.t < 1) etiquette(ctx, retour.txt, l / 2, yt, { taille: 38, fond: retour.n === 3 ? OR : retour.n ? IVOIRE : ORANGE, sous: retour.sous });
    else if (!notes.length && !vol) etiquette(ctx, 'Vise la bouche', l / 2, yt, { sous: 'un coup de doigt sec, vers le haut' });
  });
  return { arreter() { arreterBoucle(); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n, k) => canvas.removeEventListener(n, [bas, bouge, haut, lache][k])); toile.liberer(); finir(); } };
}
