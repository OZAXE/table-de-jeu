// Suite de dessin.js : les boissons, les ingrédients et les objets de Bon Compte, Bon Verre,
// Mémo-Cocktail, Paires, Attrape-Glaçons, Tire-Bouchon et Saute-Tabouret.
import { bois, boule, cylindre, ENCRE, image, IVOIRE, ombre, poser, rond } from './dessin.js';

const TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif';

// Rectangle arrondi : trace seulement, à remplir ensuite.
export function cadre(x, a, b, l, h, r) {
  x.beginPath(); x.moveTo(a + r, b);
  x.arcTo(a + l, b, a + l, b + h, r); x.arcTo(a + l, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + l, b, r); x.closePath();
}
export function titre(ctx, texte, x, y, taille, couleur = IVOIRE) {
  ctx.font = '400 ' + taille + 'px ' + TITRE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = couleur; ctx.fillText(texte, x, y);
}
// Un bouton épais, rond ou allongé.
export function bouton(ctx, texte, x, y, l, h, { fond = IVOIRE, bord = '#a08c66', taille = 34 } = {}) {
  const r = Math.min(l, h) / 2 * (l === h ? 1 : 0.4);
  ombre(ctx, x, y + h * 0.3, l * 0.6, h * 0.5, 0.45);
  cadre(ctx, x - l / 2, y - h / 2 + 5, l, h, r); ctx.fillStyle = bord; ctx.fill();
  cadre(ctx, x - l / 2, y - h / 2, l, h, r); ctx.fillStyle = fond; ctx.fill();
  titre(ctx, texte, x, y + 1, taille, ENCRE);
}

// --- Les boissons, dans un carré de 100 : le pied est posé à y = 46.
// `verre` peint un contour (chemin fermé), son liquide jusqu'au niveau `haut`, puis le reflet.
function verre(x, forme, { haut = -100, liquide, mousse = 0, dedans }) {
  x.lineJoin = 'round';
  forme(); x.lineWidth = 7; x.strokeStyle = 'rgba(30,14,8,0.4)'; x.stroke();
  x.fillStyle = 'rgba(226,240,246,0.42)'; x.fill();
  x.save(); forme(); x.clip();
  x.fillStyle = liquide; x.fillRect(-50, haut, 100, 200);
  if (dedans) dedans();
  if (mousse) { x.fillStyle = '#fffaf0'; x.fillRect(-50, haut - mousse, 100, mousse); }
  x.fillStyle = 'rgba(20,6,2,0.14)'; x.fillRect(12, -60, 50, 120);   // le côté dans l'ombre
  x.restore();
  forme(); x.lineWidth = 3.2; x.strokeStyle = '#eef6f9'; x.stroke();
}
const droit = (x, r1, y1, r2, y2) => () => { x.beginPath(); x.moveTo(-r1, y1); x.lineTo(-r2, y2 - 4); x.quadraticCurveTo(-r2, y2, -r2 + 4, y2); x.lineTo(r2 - 4, y2); x.quadraticCurveTo(r2, y2, r2, y2 - 4); x.lineTo(r1, y1); x.closePath(); };
const reflet = (x, a, y1, y2, e = 4) => { x.lineCap = 'round'; x.lineWidth = e; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.moveTo(a, y1); x.lineTo(a + 1, y2); x.stroke(); };
const pied = (x, y) => {
  x.lineCap = 'round';
  for (const [c, e] of [['rgba(30,14,8,0.4)', 9], ['#e4eef2', 5]]) { x.strokeStyle = c; x.lineWidth = e; x.beginPath(); x.moveTo(0, y); x.lineTo(0, 43); x.moveTo(-17, 43); x.lineTo(17, 43); x.stroke(); }
};
const degrade = (x, y1, y2, ...c) => { const g = x.createLinearGradient(0, y1, 0, y2); c.forEach((v, k) => g.addColorStop(k / (c.length - 1), v)); return g; };
const paille = (x, x1, y1, x2, y2, c = '#ff5433') => { x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = 'rgba(30,14,8,0.4)'; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.lineWidth = 4; x.strokeStyle = c; x.stroke(); };
const cube = (x, a, b, c, angle) => { x.save(); x.translate(a, b); x.rotate(angle); cadre(x, -c / 2, -c / 2, c, c, c * 0.2); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#fff'; x.stroke(); x.restore(); };
const feuille = (x, a, b, l, angle, c = '#3fae58') => {
  x.save(); x.translate(a, b); x.rotate(angle);
  x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -l * 0.5, l, 0); x.quadraticCurveTo(l * 0.5, l * 0.5, 0, 0); x.closePath();
  x.fillStyle = c; x.fill(); x.lineWidth = Math.max(1, l * 0.05); x.strokeStyle = 'rgba(14,66,30,0.65)'; x.beginPath(); x.moveTo(l * 0.08, 0); x.lineTo(l * 0.88, 0); x.stroke();
  x.restore();
};
const tranche = (x, a, b, r, ecorce, chair) => { rond(x, a, b, r + 1.5, 'rgba(30,14,8,0.4)'); rond(x, a, b, r, ecorce); rond(x, a, b, r * 0.82, '#fff3cf'); for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3; x.beginPath(); x.moveTo(a + Math.cos(t) * r * 0.1, b + Math.sin(t) * r * 0.1); x.arc(a, b, r * 0.7, t - 0.42, t + 0.42); x.closePath(); x.fillStyle = chair; x.fill(); } };
// Un contour sombre autour des objets opaques, comme pour les verres.
const cerne = (x) => { x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = 'rgba(30,14,8,0.4)'; x.stroke(); };

const BOISSONS = {
  pinte(x) {
    x.lineCap = 'butt';
    for (const [c, e] of [['rgba(30,14,8,0.4)', 15], ['#e4eef2', 10], ['#b9cbd3', 3]]) { x.lineWidth = e; x.strokeStyle = c; x.beginPath(); x.moveTo(18, -16); x.bezierCurveTo(46, -18, 46, 28, 18, 26); x.stroke(); }
    verre(x, droit(x, 25, -34, 25, 46), { haut: -24, liquide: cylindre(x, 25, '#ffd45a', '#f0a41c', '#b96a08') });
    for (const a of [-9, 5]) reflet(x, a, -8, 34, 3);
    for (const [a, b, r] of [[-20, -34, 10], [-6, -39, 13], [10, -37, 12], [21, -32, 9]]) rond(x, a, b, r, '#fffaf0');
    cadre(x, -28, -34, 56, 14, 7); x.fillStyle = '#fffaf0'; x.fill();
    rond(x, 14, -36, 5, '#efe0c2'); rond(x, -8, -30, 4, '#efe0c2');
  },
  blonde(x) {
    verre(x, () => { x.beginPath(); x.moveTo(-22, -46); x.bezierCurveTo(-22, -10, -10, 10, -11, 36); x.lineTo(-17, 46); x.lineTo(17, 46); x.lineTo(11, 36); x.bezierCurveTo(10, 10, 22, -10, 22, -46); x.closePath(); },
      { haut: -27, mousse: 14, liquide: degrade(x, -30, 40, '#ffe27a', '#f6bd34', '#e09a18') });
    for (const [a, b] of [[4, 6], [-2, 20], [8, -10], [2, -18]]) rond(x, a, b, 1.7, '#fff6cf');
    reflet(x, -14, -38, -16);
  },
  flute(x) {
    pied(x, 18);
    verre(x, () => { x.beginPath(); x.moveTo(-13, -47); x.bezierCurveTo(-16, -10, -12, 16, 0, 22); x.bezierCurveTo(12, 16, 16, -10, 13, -47); x.closePath(); }, { haut: -32, liquide: degrade(x, -32, 20, '#fff0a8', '#f3cf62') });
    for (const [a, b] of [[0, 10], [-4, 0], [4, -8], [-2, -17], [5, -24]]) rond(x, a, b, 1.8, '#fffdf0');
    reflet(x, -8, -38, -12, 3);
  },
  vin(x) {
    pied(x, 14);
    verre(x, () => { x.beginPath(); x.moveTo(-18, -44); x.bezierCurveTo(-32, -8, -24, 16, 0, 18); x.bezierCurveTo(24, 16, 32, -8, 18, -44); x.closePath(); }, { haut: -18, liquide: degrade(x, -18, 18, '#c21f3c', '#6d0c22') });
    x.beginPath(); x.ellipse(0, -18, 23, 3.5, 0, 0, 7); x.fillStyle = '#e0506a'; x.fill();
    reflet(x, -17, -26, -6);
  },
  martini(x) {
    pied(x, 6);
    verre(x, () => { x.beginPath(); x.moveTo(-35, -38); x.lineTo(35, -38); x.lineTo(0, 8); x.closePath(); }, { haut: -29, liquide: degrade(x, -30, 8, '#d9f5a4', '#8cc84a') });
    x.lineWidth = 2.6; x.strokeStyle = '#7a4a1c'; x.beginPath(); x.moveTo(-12, -14); x.lineTo(27, -48); x.stroke();
    rond(x, -1, -23, 8, '#3f6d1c'); rond(x, -2, -24, 6.5, '#7aa632'); rond(x, 1, -25, 2.6, '#e0392e');
  },
  tropical(x) {
    paille(x, 2, -20, 14, -49, '#ff7ab0');
    pied(x, 32);
    verre(x, () => { x.beginPath(); x.moveTo(-20, -36); x.bezierCurveTo(-10, -14, -24, 0, -20, 18); x.bezierCurveTo(-17, 30, -8, 33, 0, 34); x.bezierCurveTo(8, 33, 17, 30, 20, 18); x.bezierCurveTo(24, 0, 10, -14, 20, -36); x.closePath(); }, { haut: -27, liquide: degrade(x, -27, 32, '#ffd23a', '#ff8a2a', '#e8304a') });
    tranche(x, -20, -34, 13, '#f98a1c', '#ffa83c');
    reflet(x, -14, 4, 18);
  },
  champagne(x) {
    const f = () => { x.beginPath(); x.moveTo(-7, -44); x.lineTo(-7, -22); x.bezierCurveTo(-8, -8, -19, -8, -19, 8); x.lineTo(-19, 42); x.quadraticCurveTo(-19, 46, -15, 46); x.lineTo(15, 46); x.quadraticCurveTo(19, 46, 19, 42); x.lineTo(19, 8); x.bezierCurveTo(19, -8, 8, -8, 7, -22); x.lineTo(7, -44); x.closePath(); };
    f(); cerne(x); f(); x.fillStyle = cylindre(x, 19, '#5cbf7a', '#23683a', '#0b331b'); x.fill();
    x.save(); f(); x.clip(); x.fillStyle = cylindre(x, 8, '#fff0b0', '#e8a91c', '#8a5206'); x.fillRect(-10, -50, 20, 30);
    x.fillStyle = cylindre(x, 19, '#fffaf0', '#ecdcbc', '#a08c66'); x.fillRect(-20, 12, 40, 22); x.fillStyle = '#cf3f2c'; x.fillRect(-20, 19, 40, 8); x.restore();
    rond(x, 0, -44, 7.5, '#c98810'); rond(x, -1, -45, 6, '#f3bd32');
  },
  whisky(x) {
    verre(x, droit(x, 29, -14, 25, 46), { haut: 8, liquide: degrade(x, 8, 46, '#f0962a', '#a84a0a'), dedans: () => { cube(x, -9, 12, 20, 0.25); cube(x, 11, 17, 18, -0.4); } });
    x.lineWidth = 5; x.strokeStyle = '#dfeaef'; x.beginPath(); x.moveTo(-22, 43); x.lineTo(22, 43); x.stroke();
    reflet(x, -22, -7, 4);
  },
  mojito(x) {
    paille(x, 0, -10, -12, -48, '#fbf3e2');
    verre(x, droit(x, 19, -32, 17, 46), { haut: -24, liquide: degrade(x, -24, 46, '#e2f7c0', '#8fd46a', '#4faa46'), dedans: () => { cube(x, -6, -12, 15, 0.3); cube(x, 7, 2, 15, -0.3); feuille(x, -10, 26, 18, -0.4); feuille(x, 0, 36, 15, -0.9); } });
    feuille(x, 6, -32, 22, -1.9); feuille(x, 6, -32, 22, -1.1); feuille(x, 6, -32, 20, -0.3, '#2f9448');
    reflet(x, -13, -18, 8, 3);
  },
  shot(x) {
    verre(x, droit(x, 20, -4, 14, 46), { haut: 6, liquide: degrade(x, 6, 40, '#5ad0ff', '#1b6fd8') });
    x.lineWidth = 8; x.strokeStyle = '#dfeaef'; x.beginPath(); x.moveTo(-10, 41); x.lineTo(10, 41); x.stroke();
    reflet(x, -13, 4, 24, 3);
  },
  soda(x) {
    paille(x, 2, -28, 12, -49, '#fbf3e2');
    const f = droit(x, 23, -26, 16, 46); f(); cerne(x); f(); x.fillStyle = cylindre(x, 23, '#ff8a70', '#e0382c', '#8a1414'); x.fill();
    x.save(); f(); x.clip(); x.fillStyle = '#fbf3e2'; x.beginPath(); x.moveTo(-30, 8); x.bezierCurveTo(-10, -8, 8, 22, 30, 4); x.lineTo(30, 14); x.bezierCurveTo(8, 32, -10, 2, -30, 18); x.fill(); x.restore();
    cadre(x, -27, -33, 54, 9, 4); cerne(x); cadre(x, -27, -33, 54, 9, 4); x.fillStyle = '#fffaf0'; x.fill();
  },
  perles(x) {
    paille(x, 4, 10, -8, -49, '#8a4ad0');
    x.beginPath(); x.arc(0, -22, 21, Math.PI, 0); x.closePath(); x.fillStyle = 'rgba(226,240,246,0.5)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#eef6f9'; x.stroke();
    verre(x, droit(x, 23, -22, 17, 46), { haut: -16, liquide: degrade(x, -16, 46, '#f3d9b4', '#d3a06c'), dedans: () => { for (const [a, b] of [[-11, 40], [0, 41], [11, 40], [-6, 31], [6, 31], [-13, 29], [13, 29], [0, 22]]) { rond(x, a, b, 5, '#2a120c'); rond(x, a - 1.4, b - 1.6, 1.3, '#a87a5a'); } } });
    reflet(x, -16, -8, 12, 3);
  },
  cafe(x) {
    x.lineCap = 'round'; x.lineWidth = 3.5; x.strokeStyle = 'rgba(255,255,255,0.75)';
    for (const a of [-10, 6]) { x.beginPath(); x.moveTo(a, -18); x.bezierCurveTo(a - 8, -28, a + 8, -34, a, -45); x.stroke(); }
    x.beginPath(); x.ellipse(0, 40, 38, 7, 0, 0, 7); cerne(x); x.fillStyle = '#d8c39a'; x.fill(); x.beginPath(); x.ellipse(0, 38, 37, 6, 0, 0, 7); x.fillStyle = '#fffaf0'; x.fill();
    for (const [c, e] of [['rgba(30,14,8,0.4)', 11], ['#ecdcbc', 7]]) { x.lineWidth = e; x.strokeStyle = c; x.beginPath(); x.arc(27, 9, 10, -1.6, 1.8); x.stroke(); }
    const f = () => { x.beginPath(); x.moveTo(-28, -8); x.bezierCurveTo(-28, 24, -16, 38, 0, 38); x.bezierCurveTo(16, 38, 28, 24, 28, -8); x.closePath(); };
    f(); cerne(x); f(); x.fillStyle = cylindre(x, 28, '#ffffff', '#f3e6cc', '#b49c70'); x.fill();
    x.beginPath(); x.ellipse(0, -8, 28, 7, 0, 0, 7); x.fillStyle = '#fffaf0'; x.fill(); x.beginPath(); x.ellipse(0, -7, 24, 5, 0, 0, 7); x.fillStyle = '#4a2410'; x.fill();
  },
  theiere(x) {
    x.lineCap = 'round';
    for (const [c, e] of [['rgba(30,14,8,0.4)', 11], ['#1f7f86', 7]]) { x.lineWidth = e; x.strokeStyle = c; x.beginPath(); x.arc(-26, 14, 14, 1.5, 4.9); x.stroke(); x.beginPath(); x.moveTo(24, 26); x.quadraticCurveTo(34, 18, 40, -6); x.stroke(); }
    x.beginPath(); x.ellipse(0, 17, 29, 28, 0, 0, 7); cerne(x); x.save(); x.translate(0, 17); x.fillStyle = boule(x, 29, '#8fe4e4', '#2b9aa2', '#0f4e56'); x.fill(); x.restore();
    x.beginPath(); x.ellipse(0, -9, 17, 5, 0, 0, 7); x.fillStyle = '#145a62'; x.fill(); x.beginPath(); x.ellipse(0, -11, 16, 5, 0, 0, 7); x.fillStyle = '#4fc0c4'; x.fill();
    rond(x, 0, -19, 6, '#b97a0c'); rond(x, -1, -20, 4.6, '#f3bd32');
    for (let k = 0; k < 5; k++) { const a = k * 1.257; rond(x, Math.cos(a) * 6, 20 + Math.sin(a) * 6, 4.4, '#fbf3e2'); } rond(x, 0, 20, 3.6, '#f0b81e');
  },
  lait(x) {
    const f = () => { x.beginPath(); x.moveTo(-9, -38); x.lineTo(-9, -24); x.bezierCurveTo(-9, -12, -19, -10, -19, 4); x.lineTo(-19, 40); x.quadraticCurveTo(-19, 46, -13, 46); x.lineTo(13, 46); x.quadraticCurveTo(19, 46, 19, 40); x.lineTo(19, 4); x.bezierCurveTo(19, -10, 9, -12, 9, -24); x.lineTo(9, -38); x.closePath(); };
    verre(x, f, { haut: -24, liquide: cylindre(x, 19, '#ffffff', '#fbf7ee', '#cfc6b4') });
    cadre(x, -12, -47, 24, 11, 4); cerne(x); cadre(x, -12, -47, 24, 11, 4); x.fillStyle = cylindre(x, 12, '#7ab4ff', '#2f6fd0', '#173a80'); x.fill();
    x.fillStyle = '#2f6fd0'; x.fillRect(-17, 12, 34, 5); x.fillRect(-17, 21, 34, 5);
  },
  brique(x) {
    paille(x, 6, -30, 16, -49, '#fbf3e2');
    cadre(x, -21, -32, 42, 78, 4); cerne(x); cadre(x, -21, -32, 42, 78, 4); x.fillStyle = cylindre(x, 21, '#ffc06a', '#f58a1c', '#b04a06'); x.fill();
    x.fillStyle = '#fbf3e2'; x.fillRect(-21, -24, 42, 9); x.fillStyle = '#3f9a48'; x.fillRect(-21, 38, 42, 8);
    tranche(x, 0, 12, 15, '#f98a1c', '#ffa83c');
  },
};
export const boisson = (nom, t = 60) => image('boisson ' + nom, t, t, x => { x.scale(t / 100, t / 100); BOISSONS[nom](x); });

// Le bon de commande : une consigne et la boisson dessinée à côté.
export function commande(ctx, texte, nom, x, y, largeur = 250) {
  const im = image('bon de commande', largeur + 24, 112, c => {
    const l = largeur, h = 88;
    c.shadowColor = 'rgba(12,5,2,0.5)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
    c.beginPath(); c.moveTo(-l / 2, -h / 2); c.lineTo(l / 2, -h / 2);
    for (let k = 1; k <= 10; k++) c.lineTo(l / 2 + (k % 2 ? -5 : 1), -h / 2 + h * k / 10);
    c.lineTo(-l / 2, h / 2); c.closePath(); c.fillStyle = IVOIRE; c.fill();
    c.shadowColor = 'transparent';
    cadre(c, l / 2 - 92, -h / 2 + 5, 78, 78, 10); c.fillStyle = '#7a3548'; c.fill();
  });
  poser(ctx, im, x, y);
  titre(ctx, texte, x - 46, y + 1, 29, ENCRE);
  poser(ctx, boisson(nom, 74), x + largeur / 2 - 53, y);
}

// --- Les ingrédients de cocktail (Mémo-Cocktail) et ce qui tombe (Attrape-Glaçons), carré de 100.
const INGREDIENTS = {
  citron(x) {
    const f = () => { x.beginPath(); x.moveTo(-46, 4); x.bezierCurveTo(-36, -8, -28, -34, 0, -34); x.bezierCurveTo(28, -34, 36, -8, 46, 4); x.bezierCurveTo(36, 12, 28, 36, 0, 36); x.bezierCurveTo(-28, 36, -36, 12, -46, 4); x.closePath(); };
    f(); cerne(x); f(); x.fillStyle = boule(x, 38, '#fffbb0', '#f9d51e', '#c08a06'); x.fill();
    for (let k = 0; k < 24; k++) { const a = k * 2.4, d = 30 * Math.sqrt(k / 24); rond(x, Math.cos(a) * d, Math.sin(a) * d, 1.4, 'rgba(130,80,0,0.2)'); }
    x.beginPath(); x.ellipse(-15, -17, 10, 5, -0.6, 0, 7); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fill();
  },
  orange(x) {
    rond(x, 0, 3, 39, 'rgba(30,14,8,0.4)'); rond(x, 0, 3, 37, boule(x, 37, '#ffd890', '#fb8c1c', '#b04a06'));
    for (let k = 0; k < 26; k++) { const a = k * 2.4, d = 32 * Math.sqrt(k / 26); rond(x, Math.cos(a) * d, 3 + Math.sin(a) * d, 1.4, 'rgba(120,50,0,0.22)'); }
    feuille(x, 2, -32, 28, -0.35); rond(x, 0, -31, 4, '#4c7a26');
    x.beginPath(); x.ellipse(-15, -14, 10, 5, -0.7, 0, 7); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fill();
  },
  cerise(x) {
    x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#4c7a26';
    x.beginPath(); x.moveTo(-19, 14); x.quadraticCurveTo(-14, -20, 14, -40); x.quadraticCurveTo(16, -14, 22, 16); x.stroke();
    feuille(x, 14, -40, 30, 2.9);
    for (const [a, b] of [[-20, 22], [22, 24]]) { x.save(); x.translate(a, b); rond(x, 0, 0, 22, 'rgba(30,14,8,0.4)'); rond(x, 0, 0, 20, boule(x, 20, '#ff8a8a', '#dc1f36', '#6d0a18')); x.beginPath(); x.ellipse(-7, -8, 5, 3, -0.7, 0, 7); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fill(); x.restore(); }
  },
  menthe(x) {
    x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#2f7a3a'; x.beginPath(); x.moveTo(-4, 46); x.quadraticCurveTo(4, 20, 0, -10); x.stroke();
    feuille(x, 0, 28, 38, -0.35, '#37a052'); feuille(x, 0, 28, 38, -2.75, '#2f9448');
    feuille(x, 0, 8, 44, -0.75, '#4cbc66'); feuille(x, 0, 8, 44, -2.4, '#3fae58'); feuille(x, 0, -4, 44, -1.57, '#66d27e');
  },
  glacon(x) {
    x.rotate(-0.12);
    cadre(x, -34, -34, 68, 68, 15); cerne(x); cadre(x, -34, -34, 68, 68, 15); x.fillStyle = degrade(x, -34, 34, '#f2fcff', '#a8e0fa', '#5aaee4'); x.fill();
    cadre(x, -23, -23, 46, 46, 10); x.fillStyle = 'rgba(255,255,255,0.45)'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.stroke();
    x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = '#ffffff'; x.beginPath(); x.moveTo(-14, -12); x.lineTo(2, -14); x.moveTo(-14, -12); x.lineTo(-15, 2); x.stroke();
  },
  piment(x) {
    const f = () => { x.beginPath(); x.moveTo(-30, -26); x.bezierCurveTo(-14, -44, 12, -30, 18, -6); x.bezierCurveTo(23, 14, 30, 28, 44, 36); x.bezierCurveTo(16, 42, -10, 24, -20, 4); x.bezierCurveTo(-25, -6, -34, -14, -30, -26); x.closePath(); };
    f(); cerne(x); f(); x.fillStyle = degrade(x, -34, 38, '#ff7a5a', '#e8241c', '#8a0c10'); x.fill();
    x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,0.65)'; x.beginPath(); x.moveTo(-10, -20); x.quadraticCurveTo(4, -10, 8, 6); x.stroke();
    x.lineWidth = 8; x.strokeStyle = '#3f8a34'; x.beginPath(); x.moveTo(-26, -28); x.quadraticCurveTo(-36, -34, -34, -46); x.stroke();
    x.beginPath(); x.ellipse(-20, -28, 15, 7, -0.6, 0, 7); x.fillStyle = '#4fa040'; x.fill();
  },
};
export const ingredient = (nom, t = 60) => image('ingredient ' + nom, t, t, x => { x.scale(t / 100, t / 100); INGREDIENTS[nom](x); });

// Un large verre qui se remplit de glaçons (0 à 5).
export const verreLarge = (plein) => image('verre large' + plein, 112, 104, x => {
  verre(x, droit(x, 44, -34, 34, 44), { haut: 20 - plein * 7, liquide: degrade(x, -20, 44, 'rgba(255,214,120,0.75)', 'rgba(240,150,40,0.9)'), dedans: () => { for (let k = 0; k < plein * 2; k++) cube(x, [-19, 3, 22, -8, 14, -24, 24, -2, -16, 10][k], 32 - Math.floor(k / 2.5) * 13, 19, k * 0.7); } });
  x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = '#dfeaef'; x.beginPath(); x.moveTo(-31, 42); x.lineTo(31, 42); x.stroke();
  reflet(x, -34, -24, 14, 5);
});

// --- Les sous-bocks de Paires : le dos bleu nuit, ou la face avec sa boisson.
const COULEURS = { pinte: '#2c5f9e', vin: '#3f8a5a', martini: '#8a3d86', whisky: '#1f7f86', tropical: '#5a4bb0', champagne: '#c4502e', mojito: '#a82f4c', cafe: '#c2861a' };
const carton = (x, c, bord) => {
  x.fillStyle = 'rgba(18,6,2,0.35)'; cadre(x, -c / 2 + 3, -c / 2 + 6, c, c, c * 0.2); x.fill();
  x.fillStyle = '#a08c66'; cadre(x, -c / 2, -c / 2 + 3, c, c, c * 0.2); x.fill();
  x.fillStyle = bord; cadre(x, -c / 2, -c / 2, c, c, c * 0.2); x.fill();
};
export const dos = c => image('dos', c + 10, c + 14, x => {
  carton(x, c, IVOIRE);
  cadre(x, -c * 0.44, -c * 0.44, c * 0.88, c * 0.88, c * 0.16); x.fillStyle = '#24406e'; x.fill();
  x.lineWidth = c * 0.025; x.strokeStyle = '#f0b81e'; x.beginPath(); x.arc(0, 0, c * 0.33, 0, 7); x.stroke();
  x.scale(c / 46, c / 46);   // le bouclier du groupe
  x.beginPath(); x.moveTo(0, -11); x.lineTo(9, -7.5); x.quadraticCurveTo(9.5, 5, 0, 11.5); x.quadraticCurveTo(-9.5, 5, -9, -7.5); x.closePath(); x.fillStyle = '#f0b81e'; x.fill();
});
export const face = (nom, c) => image('face ' + nom, c + 10, c + 14, x => {
  carton(x, c, IVOIRE);
  rond(x, 0, 0, c * 0.43, COULEURS[nom]);
  const g = x.createRadialGradient(-c * 0.12, -c * 0.14, 0, 0, 0, c * 0.43); g.addColorStop(0, 'rgba(255,240,210,0.32)'); g.addColorStop(1, 'rgba(255,240,210,0)'); rond(x, 0, 0, c * 0.43, g);
  x.scale(c * 0.0072, c * 0.0072); BOISSONS[nom](x);
});

// --- Tire-Bouchon, vu de dessus : la bouteille, puis le bouchon avec son tire-bouchon planté.
export const bouteilleDessus = r => image('bouteille dessus', r * 2.2, r * 2.2, x => {
  rond(x, 0, 0, r, '#0b331b'); rond(x, 0, 0, r * 0.97, boule(x, r, '#8fe0a4', '#2f7d4a', '#0d3a1f'));
  x.lineWidth = r * 0.05; x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, r * 0.82, 3.5, 4.5); x.stroke();
  rond(x, r * 0.04, r * 0.06, r * 0.5, 'rgba(6,30,14,0.5)'); rond(x, 0, 0, r * 0.45, '#8a5206'); rond(x, 0, 0, r * 0.43, boule(x, r * 0.43, '#fff0b0', '#e8a91c', '#9a5c08'));
  rond(x, 0, 0, r * 0.33, '#0b331b'); rond(x, 0, r * 0.02, r * 0.28, '#04160b');
});
export const tireBouchon = r => image('tire-bouchon', r * 2.4, r * 1.1, x => {
  rond(x, 0, 0, r * 0.29, '#a8703c'); rond(x, 0, 0, r * 0.27, boule(x, r * 0.27, '#f6d8a4', '#dcae70', '#a8703c'));
  for (const [a, b] of [[-0.14, 0.1], [0.12, 0.14], [0.1, -0.16], [-0.1, -0.16]]) rond(x, a * r, b * r, r * 0.02, '#8a5626');
  const g = x.createLinearGradient(0, -r * 0.17, 0, r * 0.17); g.addColorStop(0, '#e08a5a'); g.addColorStop(0.3, '#c8502e'); g.addColorStop(1, '#6e1c10');
  cadre(x, -r * 1.05 + 3, -r * 0.14 + 6, r * 2.1, r * 0.32, r * 0.16); x.fillStyle = 'rgba(18,6,2,0.35)'; x.fill();
  cadre(x, -r * 1.05, -r * 0.16, r * 2.1, r * 0.32, r * 0.16); x.fillStyle = g; x.fill();
  for (const s of [-1, 1]) { x.fillStyle = '#f0b81e'; x.fillRect(s * r * 0.8 - r * 0.035, -r * 0.16, r * 0.07, r * 0.32); }
  rond(x, 0, 0, r * 0.19, '#7c858d'); rond(x, 0, 0, r * 0.17, boule(x, r * 0.17, '#ffffff', '#c9cfd4', '#7c858d')); rond(x, 0, 0, r * 0.05, '#5a636a');
});

// --- Saute-Tabouret, vu de côté : le pied des objets est au bas de l'image.
export const tabouretCote = () => image('tabouret cote', 56, 64, x => {
  x.translate(0, 32); x.lineCap = 'round';
  x.lineWidth = 6; x.strokeStyle = '#5a2f14'; x.beginPath(); x.moveTo(-9, -48); x.lineTo(-13, -4); x.moveTo(9, -48); x.lineTo(13, -4); x.stroke();
  x.lineWidth = 7; x.strokeStyle = '#9a5a2a'; x.beginPath(); x.moveTo(-13, -50); x.lineTo(-21, -4); x.moveTo(13, -50); x.lineTo(21, -4); x.stroke();
  x.lineWidth = 4; x.strokeStyle = '#e8a91c'; x.beginPath(); x.moveTo(-17, -21); x.lineTo(17, -21); x.stroke();
  cadre(x, -23, -52, 46, 6, 3); x.fillStyle = '#d99a22'; x.fill();
  cadre(x, -24, -62, 48, 12, 6); x.fillStyle = cylindre(x, 24, '#ff8a78', '#d23a34', '#7a1416'); x.fill();
});
export const tonneauCote = () => image('tonneau cote', 60, 62, x => {
  const f = () => { x.beginPath(); x.moveTo(-20, -27); x.quadraticCurveTo(-33, 1, -20, 29); x.lineTo(20, 29); x.quadraticCurveTo(33, 1, 20, -27); x.closePath(); };
  f(); x.fillStyle = cylindre(x, 28, '#e0a060', '#a8622c', '#562a10'); x.fill(); x.save(); f(); x.clip();
  x.strokeStyle = 'rgba(70,28,8,0.4)'; x.lineWidth = 2; for (const k of [-14, -5, 5, 14]) { x.beginPath(); x.moveTo(k * 0.8, -28); x.quadraticCurveTo(k * 1.4, 1, k * 0.8, 30); x.stroke(); }
  x.fillStyle = cylindre(x, 28, '#d8e0e4', '#7c858d', '#3c444a'); x.fillRect(-32, -20, 64, 6); x.fillRect(-32, 16, 64, 6); x.restore();
  x.beginPath(); x.ellipse(0, -27, 20, 3.5, 0, 0, 7); x.fillStyle = '#c98a4c'; x.fill();
});
// Le serveur qui court vers la droite, plateau levé. pas : 0 à 7, 8 en l'air, 9 à terre.
export const coureur = (pas, pintes) => image('coureur ' + pas + ' ' + pintes, 130, 160, x => {
  x.translate(-6, 80); x.lineCap = 'round'; x.lineJoin = 'round';   // les semelles sont à y = 0
  const PEAU = '#e2a77c', NOIR = '#2c2422', BLANC = '#efe6d4';
  if (pas === 9) { x.translate(26, -14); x.rotate(-1.45); x.translate(0, 34); }
  const membre = (a, b, l1, l2, u, v, e, c) => { const x1 = a + Math.sin(u) * l1, y1 = b + Math.cos(u) * l1, x2 = x1 + Math.sin(v) * l2, y2 = y1 + Math.cos(v) * l2; x.lineWidth = e; x.strokeStyle = c; x.beginPath(); x.moveTo(a, b); x.lineTo(x1, y1); x.lineTo(x2, y2); x.stroke(); return [x2, y2]; };
  const jambe = (p, c) => {
    const u = pas === 8 ? (p ? -0.7 : 1.25) : pas === 9 ? (p ? 0.5 : -0.2) : Math.sin(pas / 8 * 6.283 + p * Math.PI) * 0.85;
    const plie = pas === 8 ? (p ? 1.0 : 1.3) : pas === 9 ? 0.6 : 0.25 + 0.95 * Math.max(0, Math.cos(pas / 8 * 6.283 + p * Math.PI));
    const [a, b] = membre(0, -46, 22, 21, u, u - plie, 12, c);
    x.save(); x.translate(a, b); x.rotate(-(u - plie) * 0.6); cadre(x, -6, -4, 19, 9, 4); x.fillStyle = '#cf3f2c'; x.fill(); x.restore();
  };
  const bras = pas < 8 ? Math.sin(pas / 8 * 6.283) : 0.8;
  jambe(1, '#1b1613');
  // Le plateau, tenu haut devant lui.
  if (pas !== 9) {
    membre(8, -84, 15, 20, 1.2, 2.5, 9, '#d8ccb4');
    x.save(); x.translate(36, -90);
    cadre(x, -25, -5, 50, 6, 3); x.fillStyle = '#8b949b'; x.fill(); cadre(x, -25, -6, 50, 4, 2); x.fillStyle = '#eef2f4'; x.fill();
    for (let k = 0; k < pintes; k++) { x.save(); x.translate(-15 + k * 15, -17); x.scale(0.26, 0.26); BOISSONS.pinte(x); x.restore(); }
    x.restore(); rond(x, 34, -82, 5, PEAU);
  }
  jambe(0, NOIR);
  x.save(); x.rotate(0.08);
  cadre(x, -17, -92, 30, 48, 12); x.fillStyle = BLANC; x.fill();
  cadre(x, -17, -86, 24, 42, 9); x.fillStyle = NOIR; x.fill(); x.fillStyle = '#cf3f2c'; x.fillRect(6, -86, 7, 5);
  x.restore();
  const [ma, mb] = membre(0, -82, 17, 16, -bras * 0.9, -bras * 0.9 + 1.2, 9, BLANC); rond(x, ma, mb, 5, PEAU);
  x.save(); x.translate(8, -106);
  rond(x, 0, 0, 15, boule(x, 15, '#f3c39a', PEAU, '#b87a50')); rond(x, 14, 2, 3.6, PEAU);
  x.beginPath(); x.arc(-1, -2, 16, 2.4, 5.7); x.quadraticCurveTo(4, -5, -5, -1); x.quadraticCurveTo(-6, 6, -13, 8); x.closePath(); x.fillStyle = '#6b3a1e'; x.fill();
  if (pas === 9) { x.lineWidth = 2; x.strokeStyle = ENCRE; x.beginPath(); x.moveTo(5, -3); x.lineTo(10, 2); x.moveTo(10, -3); x.lineTo(5, 2); x.stroke(); } else rond(x, 8, -1, 2, ENCRE);
  x.lineWidth = 2; x.strokeStyle = '#8a3a22'; x.beginPath(); if (pas === 9) x.arc(9, 9, 3, 3.4, 6); else x.arc(8, 4, 4.5, 0.3, 1.9); x.stroke();
  x.restore();
});

// Une étagère ou un comptoir vu de face, avec son ombre dessous.
export function planche(ctx, x, y, l, h, base = '#a5602c') {
  ctx.fillStyle = 'rgba(18,6,2,0.35)'; ctx.fillRect(x, y + h, l, h * 0.6);
  bois(ctx, x, y, l, h, { base, chant: h * 0.8 });
}
