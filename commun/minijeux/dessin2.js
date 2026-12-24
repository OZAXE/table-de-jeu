// Les objets des mini-jeux d'adresse et de réflexe (Rond Parfait, Addition, Cacahuètes, Fléchettes,
// Chasse-Mouches, Bonne Couleur, Bon Tempo). Mêmes principes que dessin.js : chaque objet est peint
// une fois sur sa petite toile, éclairé en haut à gauche.
import { boule, cylindre, image, IVOIRE, ombre, rond } from './dessin.js';
import { pave } from './outils.js';

const TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif';
const trait = (x, c, ep, ...pts) => { x.strokeStyle = c; x.lineWidth = ep; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
const forme = (x, c, ...pts) => { x.beginPath(); pts.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = c; x.fill(); };
const ovale = (x, cx, cy, rx, ry, c, angle = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, angle, 0, 7); x.fillStyle = c; x.fill(); };

// Quatre grosses touches en bas de l'écran, deux par deux ; jamais plus larges qu'un téléphone.
export function quatre(l, h, ht, bas) {
  const large = Math.min(l, 520), x0 = (l - large) / 2 + 16, lg = (large - 48) / 2, y0 = h - bas;
  return [0, 1, 2, 3].map(i => ({ i, x: x0 + (i % 2) * (lg + 16), y: y0 + Math.floor(i / 2) * (ht + 14), lg, ht }));
}
export const dedans = (b, p) => p.x >= b.x && p.x <= b.x + b.lg && p.y >= b.y && p.y <= b.y + b.ht;
// Une touche épaisse. `enfonce` : de 0 à 1.
export function touche(ctx, b, couleur, sombre, enfonce = 0) {
  const e = 7, d = e * enfonce;
  pave(ctx, b.x + 2, b.y + 8, b.lg, b.ht, 15, 'rgba(18,6,2,0.35)');
  pave(ctx, b.x, b.y + e, b.lg, b.ht - e, 15, sombre);
  pave(ctx, b.x, b.y + d, b.lg, b.ht - e, 15, couleur);
  pave(ctx, b.x + 10, b.y + d + 5, b.lg - 20, 4, 2, 'rgba(255,255,255,0.32)');
}

// --- L'Addition : un petit dessin de 44 points par article.
const verre = (x, haut, bas, y0, y1, c) => forme(x, c, [-haut, y0], [haut, y0], [bas, y1], [-bas, y1]);
const pied = (x, y) => { trait(x, '#9fb2ba', 3, [0, y], [0, 17]); ovale(x, 0, 18, 9, 2.6, '#9fb2ba'); };
const ARTICLES = {
  pinte(x) {
    x.lineWidth = 4; x.strokeStyle = '#a9bac2'; x.beginPath(); x.arc(11, 3, 7, -1.5, 1.5); x.stroke();
    pave(x, -13, -14, 25, 33, 4, '#a9bac2'); pave(x, -10.5, -9, 20, 25.5, 3, cylindre(x, 11, '#ffd566', '#f0a81e', '#b46a08'));
    for (const [a, b, r] of [[-8, -13, 6], [0, -15, 7], [8, -13, 6]]) rond(x, a, b, r, '#fffaf0');
    x.fillStyle = '#fffaf0'; x.fillRect(-11, -12, 21, 6);
  },
  vin(x) {
    pied(x, 4); x.beginPath(); x.ellipse(0, -6, 11.5, 13, 0, 0, 7); x.fillStyle = '#d5e0e4'; x.fill();
    x.save(); x.clip(); x.fillStyle = cylindre(x, 11, '#d8405a', '#a3183a', '#560a20'); x.fillRect(-12, -7, 24, 16); x.restore();
    ovale(x, -5, -10, 1.8, 4, 'rgba(255,255,255,0.8)', 0.2);
  },
  whisky(x) {
    verre(x, 14, 12, -12, 17, '#a9bac2'); verre(x, 11.4, 10, -1, 13, cylindre(x, 12, '#f5a04a', '#cf6a16', '#7a3406'));
    x.save(); x.rotate(0.25); pave(x, -7, -7, 10, 10, 2, 'rgba(240,250,255,0.85)'); x.restore();
    x.save(); x.translate(5, 4); x.rotate(-0.3); pave(x, -4, -4, 9, 9, 2, 'rgba(240,250,255,0.7)'); x.restore();
  },
  cocktail(x) {
    pied(x, 0); forme(x, '#a9bac2', [-17, -14], [17, -14], [0, 5]); forme(x, '#f2628a', [-13, -11.5], [13, -11.5], [0, 2.5]);
    trait(x, '#7a4a1c', 1.8, [-3, -3], [9, -20]); rond(x, 1, -8, 4, '#5f9a2c'); rond(x, 2.2, -8.6, 1.4, '#cf3f2c');
  },
  frites(x) {
    for (let k = 0; k < 7; k++) { x.save(); x.translate(-10 + k * 3.4, 2); x.rotate((k - 3) * 0.07); pave(x, -2.3, -20 + (k * 5) % 8, 4.6, 24, 1, k % 2 ? '#f7c93e' : '#e8a91c'); x.restore(); }
    forme(x, cylindre(x, 14, '#f0705a', '#cf3f2c', '#8a1f16'), [-15, -4], [15, -4], [11, 19], [-11, 19]); ovale(x, 0, -4, 12, 3.4, '#a32a1c');
  },
  cacahuetes(x) {
    for (const [a, b, k] of [[-8, -4, 0.5], [7, -5, -0.6], [0, -9, 0.1], [-1, -2, 1.2]]) coque(x, a, b, 0.42, k);
    x.beginPath(); x.moveTo(-18, 0); x.quadraticCurveTo(-15, 18, 0, 18); x.quadraticCurveTo(15, 18, 18, 0); x.closePath();
    x.fillStyle = cylindre(x, 18, '#7ab8e8', '#2f7fc4', '#164a7c'); x.fill();
  },
  mojito(x) {
    verre(x, 12, 9.5, -15, 19, '#a9bac2'); verre(x, 9.6, 7.6, -10, 16, cylindre(x, 10, '#e2f6b4', '#a8d860', '#5c9226'));
    trait(x, '#cf3f2c', 2.6, [2, 8], [9, -21]);
    for (const [a, b] of [[-3, 6], [3, 0], [-3, -4]]) ovale(x, a, b, 3.6, 2, '#3c8a34', a);
    ovale(x, -6, -16, 6, 3.2, '#3c9a3c', 0.5); ovale(x, 0, -19, 5, 2.8, '#55b84a', -0.6);
  },
  planche(x) {
    ovale(x, 0, 7, 20, 11, '#6b3214'); ovale(x, 0, 5, 20, 11, '#c78446');
    forme(x, '#f7c93e', [-14, 3], [2, -11], [4, 2]); forme(x, '#d99a22', [-14, 3], [4, 2], [4, 8], [-14, 9]); rond(x, -2, 0, 1.8, '#c98810'); rond(x, -7, 5.6, 1.5, '#a8700a');
    for (const [a, b] of [[12, 1], [9, 8]]) { ovale(x, a, b, 5.5, 4, '#a3202c'); rond(x, a - 1.4, b - 0.8, 1, '#f0b0a8'); rond(x, a + 2, b + 0.8, 1, '#f0b0a8'); }
  },
};
export const article = nom => image('article ' + nom, 46, 50, ARTICLES[nom]);

// --- Lancer de Cacahuètes.
function coque(x, cx, cy, k, angle) {
  x.save(); x.translate(cx, cy); x.rotate(angle); x.scale(k, k);
  x.beginPath(); x.moveTo(-20, 0); x.bezierCurveTo(-20, -15, -6, -13, 0, -7.5); x.bezierCurveTo(6, -14, 23, -14, 23, 0); x.bezierCurveTo(23, 14, 6, 14, 0, 7.5); x.bezierCurveTo(-6, 13, -20, 15, -20, 0);
  const g = x.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#ffdc9a'); g.addColorStop(0.45, '#dd9f4c'); g.addColorStop(1, '#8f5518'); x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(110,60,14,0.45)'; x.lineWidth = 1.8;
  for (const [a, b] of [[-14, 5], [-9, 8], [9, 8], [15, 7]]) { x.beginPath(); x.moveTo(a, -b); x.quadraticCurveTo(a + 2.5, 0, a, b); x.stroke(); }
  x.restore();
}
export const cacahuete = () => image('cacahuete', 52, 36, x => coque(x, 0, 0, 1, 0));
export const bol = () => image('bol', 150, 96, x => {
  ovale(x, 0, -12, 66, 22, '#164a7c');
  for (let k = 0; k < 17; k++) coque(x, -48 + (k * 37) % 98, -20 + (k * 11) % 15, 0.62, k * 1.3);
  x.beginPath(); x.moveTo(-68, -12); x.quadraticCurveTo(-56, 42, 0, 42); x.quadraticCurveTo(56, 42, 68, -12); x.bezierCurveTo(50, 14, -50, 14, -68, -12);
  x.fillStyle = cylindre(x, 68, '#f58a68', '#cf3f2c', '#7a1a14'); x.fill();
});
// Le copain, bouche au centre de l'image. etat : 'ouvre' (il attend), 'mange' ou 'rate'.
export const copain = etat => image('copain ' + etat, 230, 430, x => {
  // Le buste.
  x.beginPath(); x.moveTo(-104, 214); x.bezierCurveTo(-104, 70, -60, 52, 0, 50); x.bezierCurveTo(60, 52, 104, 70, 104, 214); x.closePath();
  x.fillStyle = cylindre(x, 100, '#ffd566', '#eeac1e', '#a8640a'); x.fill();
  pave(x, -19, 28, 38, 34, 12, '#c98a5e'); trait(x, '#fbf3e2', 8, [-25, 54], [0, 68], [25, 54]);
  // La tête, un peu levée.
  rond(x, -53, -16, 11, '#d99a6c'); rond(x, 53, -16, 11, '#c98455');
  x.beginPath(); x.ellipse(0, -10, 53, 58, 0, 0, 7); x.fillStyle = boule(x, 60, '#ffd9b4', '#eeb184', '#b87444'); x.fill();
  x.beginPath(); x.moveTo(-55, -18); x.bezierCurveTo(-64, -84, 58, -92, 55, -18); x.bezierCurveTo(46, -40, 22, -50, -8, -46); x.bezierCurveTo(-32, -46, -48, -38, -55, -18);
  x.fillStyle = boule(x, 80, '#8a5230', '#54301a', '#2c160a'); x.fill();
  const oeil = s => {
    if (etat === 'mange') { x.strokeStyle = '#2c160a'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(s * 21, -21, 8, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); return; }
    ovale(x, s * 21, -25, 10, 11, '#fffdf6'); rond(x, s * 21, etat === 'rate' ? -21 : -20, 5, '#2c160a'); rond(x, s * 21 - 1.8, -22.5, 1.6, '#fff');
    trait(x, '#54301a', 4.5, [s * 11, etat === 'rate' ? -44 : -41], [s * 30, etat === 'rate' ? -37 : -42]);
  };
  oeil(-1); oeil(1); ovale(x, 0, -11, 7, 5, '#d98f62');
  if (etat === 'ouvre') { ovale(x, 0, 14, 25, 24, '#c4544a'); ovale(x, 0, 14, 21, 20, '#4a0f14'); x.save(); x.beginPath(); x.ellipse(0, 14, 21, 20, 0, 0, 7); x.clip(); ovale(x, 0, 32, 15, 12, '#e8707a'); pave(x, -13, -9, 26, 8, 3, '#fffdf6'); x.restore(); }
  else if (etat === 'mange') { ovale(x, -33, 8, 10, 7, 'rgba(232,84,70,0.35)'); ovale(x, 33, 8, 10, 7, 'rgba(232,84,70,0.35)'); x.beginPath(); x.arc(0, 10, 21, 0.1, Math.PI - 0.1); x.closePath(); x.fillStyle = '#8a2420'; x.fill(); pave(x, -16, 12, 32, 6, 2, '#fffdf6'); }
  else { x.strokeStyle = '#8a2420'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(0, 28, 13, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
});

// --- Fléchettes. anneaux : [rayon de 0 à 1, points, couleur], du centre vers le bord.
export const cible = (r, anneaux) => image('cible', r * 2.5, r * 2.5, x => {
  rond(x, 0, 0, r * 1.19, '#4a200c'); rond(x, 0, -2, r * 1.18, boule(x, r * 1.25, '#e0a05c', '#a5602c', '#5a2a10')); rond(x, 0, 0, r * 1.06, '#2a1a12');
  for (let k = anneaux.length - 1; k >= 0; k--) {
    const a = r * anneaux[k][0];
    rond(x, 0, 0, a, anneaux[k][2]);
    x.lineWidth = 2; x.strokeStyle = '#d9c9a4'; x.beginPath(); x.arc(0, 0, a, 0, 7); x.stroke();
  }
  // Les fils de la cible, à peine visibles, et la valeur de chaque anneau.
  x.strokeStyle = 'rgba(217,201,164,0.28)'; x.lineWidth = 1.2;
  for (let k = 0; k < 20; k++) { const a = (k + 0.5) * Math.PI / 10; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  anneaux.forEach(([a, pts, , encre], k) => {
    if (!k) return;
    const m = r * (a + anneaux[k - 1][0]) / 2; x.font = '400 ' + Math.round(r * 0.14) + 'px ' + TITRE; x.fillStyle = encre;
    x.fillText(pts, 0, -m); x.fillText(pts, 0, m + 1);
  });
  const g = x.createRadialGradient(-r * 0.4, -r * 0.45, 0, 0, 0, r * 1.2); g.addColorStop(0, 'rgba(255,236,200,0.3)'); g.addColorStop(0.5, 'rgba(255,236,200,0)'); g.addColorStop(1, 'rgba(20,6,2,0.4)');
  rond(x, 0, 0, r * 1.06, g);
});
// Une fléchette plantée : la pointe au centre de l'image, l'empennage vers le bas à droite.
export const flechette = () => image('flechette', 124, 124, x => {
  x.rotate(0.95);
  trait(x, '#e6eef2', 2.6, [0, 0], [14, 0]);
  pave(x, 12, -4, 20, 8, 3, '#e8a91c'); x.fillStyle = 'rgba(120,64,4,0.55)'; for (const k of [16, 20, 24, 28]) x.fillRect(k, -4, 1.6, 8);
  trait(x, '#2c2422', 3.4, [32, 0], [42, 0]);
  forme(x, '#2f7fe0', [38, 0], [45, -12], [59, -12], [54, 0]); forme(x, '#1a4f96', [38, 0], [45, 12], [59, 12], [54, 0]); trait(x, '#fbf3e2', 1.6, [40, 0], [54, 0]);
});

// --- Chasse-Mouches, vu de dessus. aile : 0 ou 1, pour les faire battre.
const ailes = (x, aile, c) => { for (const s of [-1, 1]) ovale(x, s * (aile ? 17 : 14), 6, aile ? 15 : 12, 8, c, s * (aile ? 0.35 : 0.95)); };
export const mouche = aile => image('mouche' + aile, 76, 76, x => {
  for (const s of [-1, 1]) for (const k of [-8, 0, 9]) trait(x, '#241a22', 2.6, [s * 6, k], [s * 19, k + (k < 0 ? -7 : 5)], [s * 23, k + (k < 0 ? -11 : 11)]);
  ovale(x, 0, 9, 12, 16, boule(x, 17, '#7d8fb4', '#39425f', '#141626')); trait(x, 'rgba(12,12,24,0.5)', 2, [-10, 10], [10, 10]); trait(x, 'rgba(12,12,24,0.5)', 2, [-8, 16], [8, 16]);
  ailes(x, aile, 'rgba(236,246,252,0.78)');
  ovale(x, 0, -7, 10, 9, boule(x, 11, '#66708e', '#2c3048', '#12121e')); rond(x, 0, -18, 8, '#23202c');
  for (const s of [-1, 1]) { ovale(x, s * 7, -20, 6, 7, boule(x, 7, '#ff9a80', '#d23a34', '#6e1214'), s * 0.3); }
});
export const guepe = aile => image('guepe' + aile, 76, 84, x => {
  trait(x, '#241a12', 3, [0, 30], [0, 38]);
  const corps = () => { x.beginPath(); x.moveTo(0, 34); x.bezierCurveTo(-19, 20, -14, -4, 0, -4); x.bezierCurveTo(14, -4, 19, 20, 0, 34); x.closePath(); };
  corps(); x.fillStyle = boule(x, 30, '#fff0a0', '#f7c21e', '#b87806'); x.fill(); x.save(); x.clip(); x.fillStyle = '#241a12'; for (const y of [3, 13, 23]) x.fillRect(-20, y, 40, 5); x.restore();
  ailes(x, aile, 'rgba(255,250,232,0.8)');
  ovale(x, 0, -10, 10, 9, '#2c2018'); ovale(x, 0, -10, 6, 4, '#f7c21e'); rond(x, 0, -22, 9, boule(x, 10, '#fff0a0', '#f7c21e', '#b87806'));
  for (const s of [-1, 1]) { ovale(x, s * 6, -22, 3.6, 5, '#241a12'); trait(x, '#241a12', 2.2, [s * 3, -29], [s * 9, -38]); }
});
export const tache = () => image('tache', 70, 60, x => {
  ovale(x, 0, 0, 13, 9, '#7a2a30'); for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 14 + (k * 7) % 14; rond(x, Math.cos(a) * d, Math.sin(a) * d * 0.8, 1.6 + k % 3, '#7a2a30'); }
  ovale(x, -9, 3, 10, 4, 'rgba(236,246,252,0.8)', 0.7); ovale(x, 10, -2, 10, 4, 'rgba(236,246,252,0.8)', -0.5);
});
// La tapette : le tamis au centre de l'image, le manche part vers le bas à droite.
export const tapette = () => image('tapette', 230, 230, x => {
  x.rotate(-0.6); trait(x, '#8a5206', 8, [0, 30], [0, 112]); trait(x, '#f0b81e', 5, [-1, 30], [-1, 112]);
  pave(x, -30, -36, 60, 72, 13, '#8a1f16'); pave(x, -30, -38, 60, 72, 13, '#e2483a');
  x.fillStyle = 'rgba(110,18,16,0.6)'; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) x.fillRect(-23 + i * 10, -30 + j * 10, 6, 6);
});
export const sousBock = (r, couleur) => image('sousbock' + couleur, r * 2.3, r * 2.3, x => {
  ombre(x, 3, 5, r * 1.12, r * 1.12, 0.42); rond(x, 0, 2.5, r, '#a08c66'); rond(x, 0, 0, r, boule(x, r * 1.3, '#fffaf0', IVOIRE, '#dccaa4'));
  x.lineWidth = r * 0.1; x.strokeStyle = couleur; x.beginPath(); x.arc(0, 0, r * 0.84, 0, 7); x.stroke();
});

// --- La Bonne Couleur : un verre à cocktail rempli de la couleur de la touche.
export const verreCouleur = (couleur, sombre) => image('verre' + couleur, 60, 62, x => {
  trait(x, '#fbf3e2', 4, [0, 4], [0, 25]); ovale(x, 0, 26, 13, 3.4, '#fbf3e2');
  forme(x, '#fbf3e2', [-26, -24], [26, -24], [0, 8]); forme(x, sombre, [-20, -20], [20, -20], [0, 4.5]); forme(x, couleur, [-16, -15], [16, -15], [0, 4.5]);
  rond(x, 19, -23, 7, '#fbf3e2'); rond(x, 19, -23, 5, '#f0b81e');
});

// --- Le Bon Tempo : une capsule de couleur, bord cranté.
export const capsuleCouleur = (clair, base, sombre) => image('capsule' + base, 62, 62, x => {
  x.beginPath();
  for (let k = 0; k <= 84; k++) { const a = k / 84 * Math.PI * 2, r = 27 + Math.cos(a * 21) * 1.8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  x.fillStyle = boule(x, 28, clair, base, sombre); x.fill();
  rond(x, 0, 0, 20.5, sombre); rond(x, -0.6, -0.8, 19.5, boule(x, 22, clair, base, sombre));
  x.beginPath(); x.moveTo(0, -11); x.lineTo(9, -7.5); x.quadraticCurveTo(9.5, 5, 0, 11.5); x.quadraticCurveTo(-9.5, 5, -9, -7.5); x.closePath(); x.fillStyle = IVOIRE; x.fill();
});
