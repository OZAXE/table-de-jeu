// Plateau en équilibre : tu portes un plateau avec une pinte dessus. Le plateau
// penche tout seul ; glisse le doigt du côté opposé pour garder la pinte au
// centre. Elle tombe si elle arrive au bord (1 gorgée).
// Score = dixièmes de seconde passés dans la zone verte : tenir ne suffit pas, il faut
// rester au centre (sinon tout le monde finit à égalité).
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, etiquette, image, ombre, poser } from './dessin.js';
import { mur, pintePleine } from './dessin1.js';

const ZONE = 0.28;   // demi-largeur de la zone verte, en demi-plateau
const salle = decor('equilibre', (ctx, l, h) => mur(ctx, l, h, '#c4577a', h * 0.1));
// Le bras et le gant blanc du serveur, sous le plateau.
const bras = () => image('bras', 130, 300, x => {
  x.translate(0, -150);
  x.beginPath(); x.moveTo(-30, 96); x.lineTo(30, 96); x.lineTo(44, 300); x.lineTo(-44, 300); x.closePath(); x.fillStyle = '#231c1e'; x.fill();
  x.beginPath(); x.moveTo(-30, 96); x.lineTo(-14, 96); x.lineTo(-20, 300); x.lineTo(-44, 300); x.closePath(); x.fillStyle = '#4a3f42'; x.fill();
  x.fillStyle = '#efe6d4'; x.fillRect(-32, 78, 64, 22); x.fillStyle = '#f0b81e'; x.beginPath(); x.arc(18, 89, 4, 0, 7); x.fill();
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [c, ep, d] of [['#b9ab94', 21, 2], ['#fffaf0', 17, 0]]) {
    x.strokeStyle = c; x.lineWidth = ep; for (const s of [-1, -0.36, 0.36, 1]) { x.beginPath(); x.moveTo(s * 13, 62 + d); x.quadraticCurveTo(s * 40, 40 + d, s * 42, 14 + d); x.stroke(); }
    x.beginPath(); x.ellipse(0, 62 + d, 27, 23, 0, 0, 7); x.fillStyle = c; x.fill();
  }
});
const plateau = lg => image('plateau', lg * 2 + 20, 40, x => {
  x.beginPath(); x.ellipse(0, 3, lg, 13, 0, 0, 7); x.fillStyle = '#5f6a72'; x.fill();
  const g = x.createLinearGradient(-lg, 0, lg, 0); g.addColorStop(0, '#aab4bb'); g.addColorStop(0.3, '#ffffff'); g.addColorStop(0.6, '#cdd5da'); g.addColorStop(1, '#828d95');
  x.beginPath(); x.ellipse(0, -2, lg, 12, 0, 0, 7); x.fillStyle = g; x.fill();
  x.beginPath(); x.ellipse(0, -2, lg * 0.9, 9, 0, 0, 7); x.fillStyle = 'rgba(120,134,143,0.35)'; x.fill();
  x.beginPath(); x.ellipse(0, -2, lg * ZONE, 8, 0, 0, 7); x.fillStyle = '#3fae5c'; x.fill();
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const ph = Array.from({ length: 4 }, () => rng() * 6.28);
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let doigt = 0, pos = 0, vit = 0, tenu = 0, points = 0, fini = false, tombe = false, chute = 0;

  const score = () => Math.round(points * 10);
  const finir = () => { if (fini) return; fini = true; rapporter(score(), { gorgees: tombe ? 1 : 0 }); };
  const bouge = (e) => { e.preventDefault(); const p = point(canvas, e); doigt = Math.max(-1, Math.min(1, (p.x / toile.l) * 2 - 1)); };
  const lache = () => { doigt = 0; };
  canvas.addEventListener('pointerdown', bouge);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', lache);
  canvas.addEventListener('pointercancel', lache);

  const arreterBoucle = boucle((t, dt) => {
    const { l, h } = toile;
    if (!fini) {
      // Le vent (le bar qui bouscule) grandit avec le temps ; le doigt contre-penche.
      const force = 0.85 + t * 0.035;
      const vent = force * (Math.sin(t * 0.55 + ph[0]) * 0.7 + Math.sin(t * 1.7 + ph[1]) * 0.3);
      const pente = vent - doigt * 1.5;
      vit += (pente * 0.8 - vit) * Math.min(1, dt * 6);   // la pinte glisse du côté où ça penche
      pos += vit * dt;
      tenu = Math.min(t, duree);
      if (Math.abs(pos) <= ZONE) points += dt;
      if (Math.abs(pos) >= 1) { tombe = true; chute = t; finir(); }
    }
    if (t >= duree) finir();
    salle(ctx, l, h);
    const cx = l / 2, cy = h * 0.6, lg = Math.min(l * 0.42, 190), dedans = !fini && Math.abs(pos) <= ZONE;
    const angle = Math.max(-0.35, Math.min(0.35, fini ? 0 : 0.3 * (vit + pos * 0.4)));
    const yBras = cy + 4; ctx.fillStyle = '#231c1e'; ctx.fillRect(cx - 44, yBras + 296, 88, h);
    poser(ctx, bras(), cx, yBras + 150);
    const px = Math.max(-1.15, Math.min(1.15, pos)) * lg, chuteT = tombe ? t - chute : 0;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
    poser(ctx, plateau(lg), 0, 0);
    if (!tombe) ombre(ctx, px + 6, -2, 40, 9, 0.5);
    if (!tombe) poser(ctx, pintePleine(74), px, -56, { angle: -angle * 0.35 });
    ctx.restore();
    if (tombe && chuteT < 2) poser(ctx, pintePleine(74), cx + px + Math.sign(pos) * chuteT * 120, cy - 40 + chuteT * chuteT * 900, { angle: Math.sign(pos) * chuteT * 5 });
    // Où est ton doigt : un repère sur la piste du bas.
    const yd = h - h * 0.05, ld = l * 0.4;
    ctx.lineCap = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(27,22,19,0.6)'; ctx.beginPath(); ctx.moveTo(cx - ld, yd); ctx.lineTo(cx + ld, yd); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + doigt * ld, yd, 15, 0, 7); ctx.fillStyle = '#f0b81e'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fbf3e2'; ctx.stroke();
    entete(ctx, l, 'Plateau en équilibre', score() + ' points', duree - t, duree);
    const yt = Math.max(100, h * 0.2);
    if (fini) etiquette(ctx, score() + ' points', l / 2, yt, { taille: 50, fond: tombe ? '#ff5433' : undefined, sous: tombe ? 'Pinte renversée : 1 gorgée' : 'Pas une goutte !' });
    else if (t < 2.8) etiquette(ctx, 'Garde la pinte sur le vert', l / 2, yt, { sous: 'glisse le doigt du côté où elle part' });
    else etiquette(ctx, dedans ? 'Tu marques' : 'Reviens au centre', l / 2, yt, { taille: 26, fond: dedans ? '#9fe0a8' : undefined });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', bouge); canvas.removeEventListener('pointermove', bouge); canvas.removeEventListener('pointerup', lache); canvas.removeEventListener('pointercancel', lache); toile.liberer(); finir(); } };
}
