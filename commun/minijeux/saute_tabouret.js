// Saute-Tabouret : tu cours dans le bar, trois pintes sur le plateau. Touche l'écran pour sauter par-dessus
// les tabourets et les tonneaux. Un choc = une pinte perdue, au troisième c'est fini. Score = tabourets sautés.
import { aleatoire, creerToile, boucle } from './outils.js';
import { decor, entete, envol, etiquette, image, lampe, ombre, poser } from './dessin.js';
import { cadre, coureur, tabouretCote, tonneauCote } from './dessin3.js';

const VIES = 3, SAUT = 0.62;   // durée du saut en secondes
const SOL = 0.7;

// Le mur du bar, un motif de 240 qui se répète : lambris, cadre, fenêtre ronde.
const MOTIF = 240;
const mur = h => image('mur du bar', MOTIF, h, x => {
  x.translate(-MOTIF / 2, -h / 2);
  const s = h * SOL;
  x.fillStyle = '#e08a3c'; x.fillRect(0, 0, MOTIF, s);
  x.fillStyle = 'rgba(150,64,18,0.2)'; for (let k = 0; k < 6; k++) x.fillRect(k * 40, 0, 20, s);
  x.fillStyle = '#8a3a20'; x.fillRect(0, s - 96, MOTIF, 96); x.fillStyle = '#b4583a'; x.fillRect(0, s - 100, MOTIF, 7);
  for (let k = 0; k < 4; k++) { cadre(x, k * 60 + 9, s - 82, 42, 62, 4); x.fillStyle = '#743018'; x.fill(); cadre(x, k * 60 + 11, s - 78, 40, 58, 4); x.fillStyle = '#9a4628'; x.fill(); }
  x.fillStyle = '#5c2412'; x.fillRect(0, s - 9, MOTIF, 9);
  const y = s - 175;
  cadre(x, 26, y - 34, 76, 68, 4); x.fillStyle = '#5c2412'; x.fill(); cadre(x, 32, y - 28, 64, 56, 2); x.fillStyle = '#1f7f86'; x.fill();
  x.beginPath(); x.moveTo(64, y - 19); x.lineTo(80, y - 13); x.quadraticCurveTo(81, y + 9, 64, y + 20); x.quadraticCurveTo(47, y + 9, 48, y - 13); x.closePath(); x.fillStyle = '#f0b81e'; x.fill();
  x.beginPath(); x.arc(176, y, 37, 0, 7); x.fillStyle = '#5c2412'; x.fill(); x.beginPath(); x.arc(176, y, 30, 0, 7); x.fillStyle = '#2a3a78'; x.fill();
  x.beginPath(); x.arc(166, y - 8, 9, 0, 7); x.fillStyle = '#ffe9a8'; x.fill(); x.fillStyle = '#5c2412'; x.fillRect(174, y - 30, 4, 60); x.fillRect(146, y - 2, 60, 4);
});
// Le plancher en perspective très écrasée : des lames qui défilent à la vitesse des tabourets.
const LAMES = 480;
const plancher = h => image('plancher', LAMES, Math.ceil(h * (1 - SOL)) + 1, x => {
  const ht = Math.ceil(h * (1 - SOL)) + 1, teintes = ['#c98246', '#c17a40', '#cd8849', '#bd763b']; x.translate(-LAMES / 2, -ht / 2);
  for (let k = 0, y = 0; y < ht; k++) {
    const e = 13 + k * 4, a = (k * 185) % LAMES;   // une seule coupure par lame
    x.fillStyle = teintes[k % 4]; x.fillRect(0, y, LAMES, e);
    x.strokeStyle = 'rgba(110,54,20,0.22)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a + 20, y + e * 0.55); x.lineTo(Math.min(LAMES, a + 170), y + e * 0.5); x.stroke();
    x.fillStyle = 'rgba(80,34,10,0.45)'; x.fillRect(a, y, 2.5, e); x.fillRect(0, y + e - 2, LAMES, 2);
    x.fillStyle = 'rgba(255,226,180,0.28)'; x.fillRect(0, y, LAMES, 2);
    y += e;
  }
});
const lumiere = decor('saute', (ctx, l, h) => lampe(ctx, l, h, { x: 0.4, y: 0.35, force: 0.34, bords: 'rgba(40,10,4,0.55)' }));
// Au demi-point près : l'image reste nette et légère.
const carreler = (ctx, im, l, y, decal) => { for (let x = -Math.round((decal % im.l) * 2) / 2; x < l; x += im.l) ctx.drawImage(im.toile, x, y, im.l, im.h); };

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  // Les tabourets : moment où ils arrivent sur le coureur.
  const obstacles = [];
  for (let t = 1.6; t < duree - 0.5; t += Math.max(0.75, 1.4 - t * 0.025) + rng() * 0.7) obstacles.push({ t, passe: false, touche: false, tonneau: rng() >= 0.75 });
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let debutSaut = -10, vies = VIES, sautes = 0, maintenant = 0, fini = false, choc = -10, fin = null;

  const finir = () => { if (fini) return; fini = true; fin = maintenant; rapporter(sautes); };
  const toucher = (e) => { e.preventDefault(); if (!fini && maintenant - debutSaut > SAUT) debutSaut = maintenant; };
  canvas.addEventListener('pointerdown', toucher);
  const enLair = (t) => { const u = (t - debutSaut) / SAUT; return u >= 0 && u <= 1 ? Math.sin(u * Math.PI) : 0; };

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    const sol = h * SOL + 14, xMoi = l * 0.25, vit = l * 0.55;
    for (const o of obstacles) {
      if (fini || o.passe || o.touche) continue;
      if (Math.abs(t - o.t) < 0.09 && enLair(t) < 0.45) { o.touche = true; o.quand = t; vies--; choc = t; if (vies <= 0) finir(); }
      else if (t - o.t > 0.09) { o.passe = true; sautes++; }
    }
    // À la fin, tout s'arrête : le serveur est au bout de sa course, ou par terre.
    const v = fini ? fin : t, tombe = vies <= 0;
    carreler(ctx, mur(h), l, 0, v * vit * 0.5);
    carreler(ctx, plancher(h), l, Math.floor(h * SOL), v * vit);
    lumiere(ctx, l, h);
    for (const o of obstacles) {
      const im = o.tonneau ? tonneauCote() : tabouretCote();
      if (o.touche) {   // renversé : il part en tournant
        const u = t - o.quand; if (u < 0.7) poser(ctx, im, xMoi + 30 + u * 260, sol - 30 - u * 300 + u * u * 560, { angle: u * 9, opacite: 1 - u / 0.7 });
        continue;
      }
      const x = xMoi + (o.t - v) * vit;
      if (x < -40 || x > l + 40) continue;
      ombre(ctx, x + 5, sol, 34, 8, 0.5);
      poser(ctx, im, x, sol - im.h / 2 + 2);
    }
    const saut = tombe ? 0 : enLair(v), y = sol - saut * h * 0.2;
    ombre(ctx, xMoi + 4, sol, 34 - saut * 12, 8 - saut * 3, 0.5 - saut * 0.2);
    const clign = !tombe && t - choc < 0.6 && Math.floor(t * 12) % 2;
    const pose = tombe ? 9 : saut > 0 ? 8 : Math.floor(v * 12) % 8;
    if (!clign) poser(ctx, coureur(pose, Math.max(0, vies)), xMoi, y - 78 + (pose < 8 ? -Math.abs(Math.sin(v * 12 / 8 * 6.283)) * 3 : 0));
    if (t - choc < 0.8) envol(ctx, ['Par terre !', 'Plus qu\'une !', 'Aïe !'][Math.max(0, vies)], Math.max(80, xMoi), sol - 190 - (t - choc) * 40, false);
    entete(ctx, l, 'Saute-Tabouret', sautes + ' sauté' + (sautes > 1 ? 's' : ''), duree - t, duree);
    if (t < 1.8 && !fini) etiquette(ctx, 'Touche pour sauter', l / 2, h * 0.25, { taille: 36, opacite: Math.min(1, (1.8 - t) * 3) });
    if (fini) etiquette(ctx, sautes + ' sauté' + (sautes > 1 ? 's' : ''), l / 2, h * 0.27, { taille: 52, fond: tombe ? '#ff5433' : '#f0b81e', sous: tombe ? 'Plateau renversé' : 'Service réussi' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
