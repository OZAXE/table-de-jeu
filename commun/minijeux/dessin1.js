// Dessins des mini-jeux de bière et d'adresse (suite de dessin.js) : la pinte vue de côté,
// le mur du bar, la tireuse, le tonneau.
import { bois, boule, cylindre, image, lampe, rond } from './dessin.js';

// Le contour du verre, un peu plus étroit en bas. (x, bas) : milieu du pied.
function contour(ctx, x, bas, l, h, marge = 0) {
  const t = l / 2 - marge, p = l * 0.41 - marge, r = l * 0.09;
  ctx.beginPath(); ctx.moveTo(x - t, bas - h + marge); ctx.lineTo(x - p, bas - r - marge); ctx.quadraticCurveTo(x - p + 1, bas - marge, x - p + r, bas - marge);
  ctx.lineTo(x + p - r, bas - marge); ctx.quadraticCurveTo(x + p - 1, bas - marge, x + p, bas - r - marge); ctx.lineTo(x + t, bas - h + marge); ctx.closePath();
}
// Hauteur utile du verre : le fond épais ne se remplit pas.
export const FOND_VERRE = 0.07;
// `niveau` (0 à 1) est le HAUT de la mousse : c'est lui qu'on compare au trait. `mousse` : son épaisseur.
export function pinte(ctx, x, bas, l, h, { niveau = 1, mousse = 0.14, anse = true, bulles = 0, givre = 0 } = {}) {
  const u = l / 100;
  if (anse) {
    ctx.lineCap = 'round';
    for (const [ep, c, d] of [[15, '#9fb4bf', 2], [12, '#e9f1f4', 0], [4, '#ffffff', -2]]) {
      ctx.lineWidth = ep * u; ctx.strokeStyle = c; ctx.beginPath();
      ctx.moveTo(x + l * 0.45, bas - h * 0.78 + d * u); ctx.bezierCurveTo(x + l * 0.86, bas - h * 0.84 + d * u, x + l * 0.84, bas - h * 0.2 + d * u, x + l * 0.42, bas - h * 0.26 + d * u); ctx.stroke();
    }
  }
  contour(ctx, x, bas, l, h); ctx.fillStyle = 'rgba(233,241,244,0.3)'; ctx.fill();
  ctx.save(); contour(ctx, x, bas, l, h, 5 * u); ctx.clip();
  const fond = bas - h * FOND_VERRE, haut = fond - h * (1 - FOND_VERRE) * Math.max(0, Math.min(1, niveau));
  if (niveau > 0.005) {
    const ep = Math.min(fond - haut, h * mousse);
    ctx.save(); ctx.translate(x, 0); ctx.fillStyle = cylindre(ctx, l / 2, '#ffd45a', '#f0a01c', '#a85a06'); ctx.fillRect(-l / 2, haut, l, fond - haut); ctx.restore();
    ctx.fillStyle = 'rgba(255,240,190,0.75)';
    for (let k = 0; k < 9; k++) {   // les bulles montent
      const v = ((k * 0.37 + bulles * (0.25 + (k % 3) * 0.09)) % 1), y = fond - v * (fond - haut);
      ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.3) * l * 0.32, y, (1.6 + k % 3) * u, 0, 7); ctx.fill();
    }
    if (ep > 0.5) {
      ctx.fillStyle = '#e9d6ae'; ctx.fillRect(x - l / 2, haut + ep - 2 * u, l, 5 * u);
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - l / 2, haut, l, ep);
      ctx.beginPath(); for (let k = 0; k < 7; k++) { const cx = x - l * 0.42 + k * l * 0.14; ctx.moveTo(cx, haut + ep); ctx.arc(cx, haut + ep, l * 0.055 * (1 + (k % 2) * 0.4), 0, 7); } ctx.fill();
      ctx.fillStyle = 'rgba(214,186,136,0.35)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x - l * 0.34 + k * l * 0.17, haut + ep * (k % 2 ? 0.35 : 0.68), 3 * u, 0, 7); ctx.fill(); }
    }
  }
  ctx.restore();
  if (givre) {
    contour(ctx, x, bas, l, h, 2 * u); ctx.save(); ctx.globalAlpha *= givre; ctx.translate(x, 0); ctx.fillStyle = cylindre(ctx, l / 2, '#ffffff', '#dcebf2', '#a9c3d0'); ctx.fill(); ctx.restore();
  }
  contour(ctx, x, bas, l, h, 1.5 * u); ctx.lineWidth = 4 * u; ctx.strokeStyle = '#eef5f7'; ctx.stroke();
  ctx.lineWidth = 6 * u; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath(); ctx.moveTo(x - l * 0.34, bas - h * 0.86); ctx.lineTo(x - l * 0.29, bas - h * 0.3); ctx.stroke();
}
// La même, pleine, en image : pour les pintes qui bougent.
export const pintePleine = (l = 90) => image('pinte pleine', l * 1.9, l * 1.65, x => pinte(x, 0, l * 0.72, l, l * 1.36, { niveau: 1.02, mousse: 0.2 }));

// Un mur lambrissé et son comptoir. `comptoir` : hauteur du comptoir en bas de l'écran.
export function mur(ctx, l, h, couleur, comptoir = 0, lumiere = {}) {
  ctx.fillStyle = couleur; ctx.fillRect(0, 0, l, h);
  const n = Math.max(4, Math.round(l / 78)), lg = l / n;
  for (let k = 0; k <= n; k++) { ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(k * lg - 1.5, 0, 3, h); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fillRect(k * lg + 1.5, 0, 2, h); }
  lampe(ctx, l, h, { x: 0.4, y: 0.32, force: 0.42, ...lumiere });
  if (comptoir) {
    const g = ctx.createLinearGradient(0, h - comptoir - 16, 0, h - comptoir); g.addColorStop(0, 'rgba(18,6,2,0)'); g.addColorStop(1, 'rgba(18,6,2,0.4)');
    ctx.fillStyle = g; ctx.fillRect(0, h - comptoir - 16, l, 16);
    bois(ctx, 0, h - comptoir, l, comptoir, { chant: 18 });
  }
}

// La tireuse : une colonne de laiton qui descend du haut, un bec, une manette (tirée si `ouvert`).
export const tireuse = ouvert => image('tireuse ' + ouvert, 150, 190, x => {
  x.translate(0, -95);
  const tube = (px, py, l, h) => { x.save(); x.translate(px + l / 2, 0); x.fillStyle = cylindre(x, l / 2, '#fff0b8', '#e0a324', '#7a4806'); x.beginPath(); x.rect(-l / 2, py, l, h); x.fill(); x.restore(); };
  tube(-19, 0, 38, 104); tube(-25, 22, 50, 12); tube(-25, 92, 50, 14); tube(-10, 104, 20, 58); tube(-13, 154, 26, 9);
  x.save(); x.translate(20, 62); x.rotate(ouvert ? 1.05 : 0.35);
  x.lineCap = 'round'; x.lineWidth = 8; x.strokeStyle = '#c98810'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -20); x.stroke();
  x.lineWidth = 20; x.strokeStyle = '#7a1a14'; x.beginPath(); x.moveTo(0, -28); x.lineTo(0, -52); x.stroke(); x.lineWidth = 15; x.strokeStyle = '#d23a34'; x.beginPath(); x.moveTo(-1, -28); x.lineTo(-1, -52); x.stroke();
  x.restore();
});
// Le tuyau de laiton, du haut de l'écran jusqu'à la tireuse.
export function tuyau(ctx, x, h) { if (h <= 0) return; ctx.save(); ctx.translate(x, 0); ctx.fillStyle = cylindre(ctx, 19, '#fff0b8', '#e0a324', '#7a4806'); ctx.fillRect(-19, 0, 38, h); ctx.restore(); }
export const BEC = 163;   // bas du bec, compté depuis le haut de la tireuse

// Un tonneau debout, cerclé, vu de face.
export const tonneau = (l) => image('tonneau', l * 1.16, l * 1.36, x => {
  const a = l * 0.4, b = l / 2, h = l * 0.6;
  const forme = () => { x.beginPath(); x.moveTo(-a, -h); x.bezierCurveTo(-b * 1.12, -h * 0.4, -b * 1.12, h * 0.4, -a, h); x.bezierCurveTo(-a * 0.5, h * 1.1, a * 0.5, h * 1.1, a, h); x.bezierCurveTo(b * 1.12, h * 0.4, b * 1.12, -h * 0.4, a, -h); x.bezierCurveTo(a * 0.5, -h * 1.1, -a * 0.5, -h * 1.1, -a, -h); x.closePath(); };
  forme(); x.fillStyle = cylindre(x, b, '#e9a868', '#b8692f', '#5a2a10'); x.fill();
  x.save(); forme(); x.clip();
  x.lineWidth = 3; x.strokeStyle = 'rgba(70,28,8,0.5)';
  for (let k = -3; k <= 3; k++) { const s = k / 3.6; x.beginPath(); x.moveTo(s * a, -h * 1.1); x.bezierCurveTo(s * b * 1.14, -h * 0.4, s * b * 1.14, h * 0.4, s * a, h * 1.1); x.stroke(); }
  for (const [u, ep] of [[-0.82, 0.11], [-0.42, 0.09], [0.36, 0.09], [0.74, 0.11]]) {
    const y = u * h, e = ep * l;
    x.beginPath(); x.moveTo(-l, y); x.quadraticCurveTo(0, y + l * 0.07, l, y); x.lineTo(l, y + e); x.quadraticCurveTo(0, y + e + l * 0.07, -l, y + e); x.closePath();
    x.fillStyle = cylindre(x, b, '#f2f5f6', '#8d989f', '#3b444a'); x.fill();
    for (const s of [-0.62, 0.3]) rond(x, s * a, y + e * 0.5 + l * 0.03, l * 0.014, '#e9eef0');
  }
  x.restore();
});
