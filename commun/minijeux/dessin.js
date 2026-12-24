// Les dessins des mini-jeux : la patte des jeux (da/patte.js), en 2D.
// Objets ronds et épais, éclairés par une lampe chaude en haut à gauche, posés sur une ombre.
// Chaque objet est peint une seule fois sur sa propre petite toile (`image`), puis recopié
// à chaque image : c'est net sur tous les téléphones (les emojis changent d'un modèle à l'autre)
// et bien plus léger que de tout redessiner.

import { vuEntete, vuEnvol } from './direct.js';

export const IVOIRE = '#fbf3e2', ENCRE = '#1b1613', ORANGE = '#ff5433', OR = '#f0b81e';
const TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif';
const FIN = 2;   // finesse des images (écrans haute densité)
const memoire = new Map();

// Une image de l x h points, centrée sur (0, 0). `peindre(ctx)` ne sert qu'au premier appel.
export function image(nom, l, h, peindre) {
  const cle = nom + '|' + Math.round(l) + '|' + Math.round(h);
  if (memoire.has(cle)) return memoire.get(cle);
  const c = document.createElement('canvas');
  c.width = Math.ceil(l * FIN); c.height = Math.ceil(h * FIN);
  const x = c.getContext('2d');
  x.scale(FIN, FIN); x.translate(l / 2, h / 2);
  peindre(x);
  const im = { toile: c, nom, l, h };
  if (memoire.size > 80) memoire.delete(memoire.keys().next().value);   // fenêtre redimensionnée : on ne garde pas tout
  memoire.set(cle, im);
  return im;
}
export function poser(ctx, im, x, y, { angle = 0, echelle = 1, opacite = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y); if (angle) ctx.rotate(angle); if (echelle !== 1) ctx.scale(echelle, echelle);
  ctx.globalAlpha *= opacite;
  ctx.drawImage(im.toile, -im.l / 2, -im.h / 2, im.l, im.h);
  ctx.restore();
}

// Dégradés : une boule éclairée en haut à gauche, un cylindre debout.
export function boule(ctx, r, clair, base, sombre) {
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.08, 0, 0, r * 1.1);
  g.addColorStop(0, clair); g.addColorStop(0.45, base); g.addColorStop(1, sombre);
  return g;
}
export function cylindre(ctx, demi, clair, base, sombre) {
  const g = ctx.createLinearGradient(-demi, 0, demi, 0);
  g.addColorStop(0, base); g.addColorStop(0.24, clair); g.addColorStop(0.55, base); g.addColorStop(1, sombre);
  return g;
}
export function rond(ctx, x, y, r, couleur) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = couleur; ctx.fill(); }
function coins(ctx, x, y, l, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r); ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + l, y, r); ctx.closePath();
}

// L'ombre de contact, floue, sous un objet.
export function ombre(ctx, x, y, rx, ry, force = 0.5) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, 'rgba(18,6,2,' + force + ')'); g.addColorStop(0.6, 'rgba(18,6,2,' + force * 0.55 + ')'); g.addColorStop(1, 'rgba(18,6,2,0)');
  ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

// La lampe chaude et les bords qui s'assombrissent, à poser sur un décor.
export function lampe(ctx, l, h, { x = 0.36, y = 0.32, force = 0.34, bords = 'rgba(20,6,4,0.62)' } = {}) {
  const r = Math.max(l, h);
  let g = ctx.createRadialGradient(l * x, h * y, 0, l * x, h * y, r * 0.6);
  g.addColorStop(0, 'rgba(255,224,176,' + force + ')'); g.addColorStop(1, 'rgba(255,224,176,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, l, h);
  g = ctx.createRadialGradient(l * 0.45, h * 0.42, r * 0.28, l * 0.5, h * 0.5, r * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, bords);
  ctx.fillStyle = g; ctx.fillRect(0, 0, l, h);
}

// Un décor fixe, peint une fois par taille d'écran. `peindre(ctx, l, h)` part du coin haut gauche.
export function decor(nom, peindre) {
  return (ctx, l, h) => {
    const im = image('decor ' + nom, l, h, x => { x.translate(-l / 2, -h / 2); peindre(x, l, h); });
    ctx.drawImage(im.toile, 0, 0, l, h);
  };
}

// --- Les textes : mêmes lettres et mêmes couleurs que le reste des jeux.
export function entete(ctx, l, titre, detail, reste, total) {
  vuEntete(detail);   // les autres joueurs voient ce score en direct
  const presse = reste <= 5;
  ctx.fillStyle = 'rgba(22,17,14,0.94)'; ctx.fillRect(0, 0, l, 46);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = IVOIRE; ctx.font = '400 27px ' + TITRE; ctx.fillText(titre, 14, 24);
  const large = ctx.measureText(titre).width;
  if (detail) { ctx.fillStyle = '#ffc894'; ctx.font = '400 23px ' + TITRE; ctx.fillText(detail, 14 + large + 12, 24.5); }
  ctx.textAlign = 'right'; ctx.fillStyle = presse ? '#ff8a70' : IVOIRE; ctx.font = '400 27px ' + TITRE;
  ctx.fillText(Math.max(0, Math.ceil(reste)) + ' s', l - 14, 24);
  ctx.fillStyle = 'rgba(251,243,226,0.16)'; ctx.fillRect(0, 46, l, 5);
  ctx.fillStyle = presse ? ORANGE : OR; ctx.fillRect(0, 46, l * Math.max(0, Math.min(1, reste / total)), 5);
}

// Une étiquette ivoire, bord droit déchiré : consignes et résultats.
export function etiquette(ctx, texte, x, y, { taille = 32, fond = IVOIRE, encre = ENCRE, sous = '', opacite = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= opacite;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '400 ' + taille + 'px ' + TITRE;
  const petite = Math.round(taille * 0.6);
  let l = ctx.measureText(texte).width;
  if (sous) { ctx.font = '700 ' + petite + 'px "Archivo Narrow", sans-serif'; l = Math.max(l, ctx.measureText(sous).width); }
  l += taille * 1.1;
  const h = taille * 1.45 + (sous ? petite * 1.35 : 0);
  ctx.translate(x, y); ctx.rotate(-0.012);
  const place = (ctx.canvas.clientWidth || l) - 28;   // jamais plus large que l'écran
  if (l > place) ctx.scale(place / l, place / l);
  ctx.shadowColor = 'rgba(12,5,2,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.moveTo(-l / 2, -h / 2 + 2); ctx.lineTo(l / 2, -h / 2);
  const dents = Math.max(4, Math.round(h / 9));
  for (let k = 1; k <= dents; k++) ctx.lineTo(l / 2 + (k % 2 ? -5 : 1), -h / 2 + h * k / dents);
  ctx.lineTo(-l / 2 + 2, h / 2); ctx.closePath();
  ctx.fillStyle = fond; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = encre; ctx.font = '400 ' + taille + 'px ' + TITRE;
  ctx.fillText(texte, 0, sous ? -petite * 0.62 : 1);
  if (sous) { ctx.font = '700 ' + petite + 'px "Archivo Narrow", sans-serif'; ctx.fillText(sous, 0, h / 2 - petite * 0.95); }
  ctx.restore();
}
// Un gain ou une perte qui s'envole : +3, -5.
export function envol(ctx, texte, x, y, bon) {
  vuEnvol(texte, bon);
  ctx.font = '400 38px ' + TITRE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(27,22,19,0.9)'; ctx.strokeText(texte, x, y);
  ctx.fillStyle = bon ? '#ffe08a' : '#ff8a70'; ctx.fillText(texte, x, y);
}

// --- Les objets.
export const capsule = () => image('capsule', 60, 60, x => {
  x.beginPath();
  for (let k = 0; k <= 84; k++) { const a = k / 84 * Math.PI * 2, r = 25 + Math.cos(a * 21) * 1.8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  x.fillStyle = boule(x, 26, '#fff0b0', '#e8a91c', '#8a5206'); x.fill();
  rond(x, 0, 0, 19, '#b97a0c'); rond(x, -0.6, -0.8, 18, boule(x, 20, '#fff3c0', '#f3bd32', '#cf8f12'));
  // Le bouclier du groupe.
  x.beginPath(); x.moveTo(0, -11); x.lineTo(9, -7.5); x.quadraticCurveTo(9.5, 5, 0, 11.5); x.quadraticCurveTo(-9.5, 5, -9, -7.5); x.closePath();
  x.fillStyle = '#a4600a'; x.fill();
});
export const piece = () => image('piece', 48, 48, x => {
  rond(x, 0, 1.5, 20, '#8a5206'); rond(x, 0, 0, 20, boule(x, 20, '#fff3c0', '#f3bd32', '#c98810'));
  x.lineWidth = 2; x.strokeStyle = '#b97a0c'; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.stroke();
  x.fillStyle = '#9a5c08'; x.font = '400 24px ' + TITRE; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('€', 0, 1);
});

// Un gobelet retourné, opaque : on ne voit pas ce qu'il cache.
export const gobelet = (l) => image('gobelet', l * 1.2, l * 1.5, x => {
  const h = l * 1.16, bas = l / 2, haut = l * 0.36, e = l * 0.13;   // e : demi-hauteur des ellipses
  const y0 = -h / 2, y1 = h / 2 - e;
  const corps = () => { x.beginPath(); x.moveTo(-haut, y0 + e); x.lineTo(-bas, y1); x.ellipse(0, y1, bas, e, 0, Math.PI, 0, true); x.lineTo(haut, y0 + e); x.ellipse(0, y0 + e, haut, e * 0.75, 0, 0, Math.PI, true); x.closePath(); };
  corps(); x.fillStyle = cylindre(x, bas, '#f58a68', '#cf3f2c', '#6e1512'); x.fill();
  x.save(); corps(); x.clip();
  // Deux bandes ivoire et le bord épais.
  const bande = (u, ep, c) => { const y = y0 + e + (y1 - y0 - e) * u, r = haut + (bas - haut) * u; x.beginPath(); x.ellipse(0, y, r + 1, e, 0, Math.PI, 0, true); x.lineTo(r + 1, y + ep); x.ellipse(0, y + ep, r + 2, e, 0, 0, Math.PI); x.closePath(); x.fillStyle = c; x.fill(); };
  bande(0.3, l * 0.07, cylindre(x, bas, '#fffaf0', '#ecdcbc', '#8f7a5a'));
  bande(0.88, l * 0.16, cylindre(x, bas, '#ffe9a0', '#dd9f22', '#7a4806'));
  x.restore();
  // Le fond du gobelet, au-dessus.
  x.beginPath(); x.ellipse(0, y0 + e, haut, e * 0.75, 0, 0, 7); x.fillStyle = '#b5301f'; x.fill();
  x.beginPath(); x.ellipse(0, y0 + e + 1, haut * 0.8, e * 0.52, 0, 0, 7);
  const g = x.createLinearGradient(-haut, 0, haut, 0); g.addColorStop(0, '#f08062'); g.addColorStop(1, '#a82a1c'); x.fillStyle = g; x.fill();
});

// Une bouteille couchée (goulot à droite), vue de dessus.
export const bouteille = (l = 92) => image('bouteille', l + 8, l * 0.42, x => {
  const r = l * 0.155;
  const forme = () => { x.beginPath(); x.moveTo(-l / 2 + r * 0.6, -r); x.lineTo(l * 0.1, -r); x.bezierCurveTo(l * 0.22, -r, l * 0.2, -r * 0.42, l * 0.32, -r * 0.42); x.lineTo(l * 0.44, -r * 0.42); x.lineTo(l * 0.44, r * 0.42); x.lineTo(l * 0.32, r * 0.42); x.bezierCurveTo(l * 0.2, r * 0.42, l * 0.22, r, l * 0.1, r); x.lineTo(-l / 2 + r * 0.6, r); x.quadraticCurveTo(-l / 2, r, -l / 2, r * 0.5); x.lineTo(-l / 2, -r * 0.5); x.quadraticCurveTo(-l / 2, -r, -l / 2 + r * 0.6, -r); x.closePath(); };
  const verre = x.createLinearGradient(0, -r, 0, r); verre.addColorStop(0, '#2f7d4a'); verre.addColorStop(0.28, '#6fd08c'); verre.addColorStop(0.55, '#256b3d'); verre.addColorStop(1, '#0d3a1f');
  forme(); x.fillStyle = verre; x.fill();
  x.save(); forme(); x.clip();
  const papier = x.createLinearGradient(0, -r, 0, r); papier.addColorStop(0, '#e6d8b8'); papier.addColorStop(0.3, '#fffaf0'); papier.addColorStop(1, '#a08c66');
  x.fillStyle = papier; x.fillRect(-l * 0.32, -r, l * 0.3, r * 2);
  x.fillStyle = '#cf3f2c'; x.fillRect(-l * 0.29, -r * 0.3, l * 0.24, r * 0.6);
  x.restore();
  coins(x, l * 0.42, -r * 0.55, l * 0.08, r * 1.1, 2); x.fillStyle = '#e8a91c'; x.fill();
});

export const flaque = (l) => image('flaque', l * 1.1, l * 0.9, x => {
  const f = (k) => { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = l / 2 * k * (0.86 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.74); } x.closePath(); };
  f(1); x.fillStyle = 'rgba(24,62,104,0.55)'; x.fill();
  x.translate(-1, -2); f(0.95); const g = x.createLinearGradient(-l / 2, -l / 3, l / 2, l / 3); g.addColorStop(0, '#c4ecff'); g.addColorStop(0.45, '#5db4ec'); g.addColorStop(1, '#2b77c2'); x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = l * 0.05; x.lineCap = 'round';
  x.beginPath(); x.ellipse(0, 0, l * 0.33, l * 0.22, 0, Math.PI * 1.08, Math.PI * 1.5); x.stroke();
  rond(x, l * 0.13, -l * 0.18, l * 0.03, 'rgba(255,255,255,0.85)');
});
export const tabouret = (l) => image('tabouret', l * 1.1, l * 1.1, x => {
  const r = l * 0.42;
  x.lineCap = 'round'; x.lineWidth = l * 0.12;
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; x.strokeStyle = '#4a2812'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); x.stroke(); }
  rond(x, 0, 2, r, '#5a0f12'); rond(x, 0, 0, r, '#d99a22'); rond(x, 0, 0, r * 0.88, boule(x, r, '#ff8a78', '#d23a34', '#7a1416'));
  rond(x, 0, 0, r * 0.12, '#7a1416');
});

// Une pinte vue de dessus : l'anse, le verre épais, la mousse.
function pinteDessus(x, px, py, r) {
  x.lineWidth = r * 0.34; x.strokeStyle = '#e6eef2'; x.beginPath(); x.arc(px + r * 1.02, py, r * 0.42, -1.4, 1.4); x.stroke();
  rond(x, px, py + 1.5, r, '#9a5c08'); rond(x, px, py, r, '#f4f8fa'); rond(x, px, py, r * 0.86, '#f0a81e');
  rond(x, px - r * 0.06, py - r * 0.08, r * 0.72, '#fffaf0'); rond(x, px - r * 0.25, py - r * 0.2, r * 0.2, '#f3e6cc'); rond(x, px + r * 0.22, py + r * 0.18, r * 0.14, '#f3e6cc');
}
// Le serveur vu de dessus, son plateau devant lui, avec les pintes qui restent.
export const serveur = (pintes) => image('serveur' + pintes, 130, 170, x => {
  x.translate(0, 34);
  // Épaules, gilet, bras, puis la tête.
  x.lineCap = 'round'; x.lineWidth = 17; x.strokeStyle = '#efe6d4';
  x.beginPath(); x.moveTo(-31, 8); x.quadraticCurveTo(-42, -22, -27, -46); x.stroke();
  x.beginPath(); x.moveTo(31, 8); x.quadraticCurveTo(42, -22, 27, -46); x.stroke();
  x.beginPath(); x.ellipse(0, 10, 41, 21, 0, 0, 7); x.fillStyle = '#efe6d4'; x.fill();
  x.beginPath(); x.ellipse(0, 12, 27, 20, 0, 0, 7); x.fillStyle = '#2c2422'; x.fill();
  rond(x, 0, 6, 19, '#e2a77c'); rond(x, 0, 9, 19, boule(x, 20, '#a5643a', '#6b3a1e', '#38190c'));
  rond(x, -27, -46, 8, '#e2a77c'); rond(x, 27, -46, 8, '#e2a77c');
  // Le plateau.
  x.translate(0, -60);
  rond(x, 0, 3, 42, 'rgba(18,6,2,0.4)'); rond(x, 0, 0, 41, boule(x, 42, '#ffffff', '#c9cfd4', '#7c858d')); rond(x, 0, 0, 35, boule(x, 36, '#f4f7f8', '#dde2e5', '#a4adb4'));
  const places = [[0, -15], [-16, 11], [15, 11]];
  for (let k = 0; k < pintes; k++) pinteDessus(x, places[k][0], places[k][1], 12);
});

// Les fruits : entiers, puis coupés en deux (la moitié montre sa chair, coupe vers le haut).
const FRUITS = {
  citron: { r: 27, clair: '#fff8a8', base: '#f7d21e', sombre: '#b98406', chair: '#fff0a0', quartier: '#fbdc3c' },
  orange: { r: 29, clair: '#ffd08a', base: '#f98a1c', sombre: '#b04a06', chair: '#ffe2b0', quartier: '#ff9c2e' },
  pasteque: { r: 38, clair: '#a8e08a', base: '#3f9a48', sombre: '#12481f', chair: '#eaf4c8', quartier: '#f0463c' },
};
export const rayon = f => FRUITS[f].r;
export const fruit = (nom) => { const f = FRUITS[nom], r = f.r; return image(nom, r * 2.6, r * 2.4, x => {
  x.beginPath();
  if (nom === 'citron') { x.moveTo(-r * 1.22, 0); x.bezierCurveTo(-r * 0.95, -r * 0.25, -r * 0.7, -r * 0.92, 0, -r * 0.92); x.bezierCurveTo(r * 0.7, -r * 0.92, r * 0.95, -r * 0.25, r * 1.22, 0); x.bezierCurveTo(r * 0.95, r * 0.25, r * 0.7, r * 0.92, 0, r * 0.92); x.bezierCurveTo(-r * 0.7, r * 0.92, -r * 0.95, r * 0.25, -r * 1.22, 0); }
  else x.arc(0, 0, r, 0, 7);
  x.fillStyle = boule(x, r, f.clair, f.base, f.sombre); x.fill(); x.clip();
  if (nom === 'pasteque') {
    x.strokeStyle = 'rgba(14,66,30,0.75)'; x.lineWidth = r * 0.15; x.lineJoin = 'round';
    for (let k = -2; k <= 2; k++) { x.beginPath(); for (let i = -6; i <= 6; i++) { const y = i / 6 * r, cx = k * r * 0.42 * Math.sqrt(Math.max(0, 1 - (y / r) ** 2)); x.lineTo(cx + (i % 2 ? 2.5 : -2.5), y); } x.stroke(); }
  } else { x.fillStyle = 'rgba(120,60,0,0.16)'; for (let k = 0; k < 26; k++) { const a = k * 2.4, d = r * 0.92 * Math.sqrt(k / 26); rond(x, Math.cos(a) * d, Math.sin(a) * d, 1.3, 'rgba(120,60,0,0.16)'); } }
  if (nom === 'orange') { rond(x, r * 0.15, -r * 0.72, 3.4, '#4c7a26'); }
  x.beginPath(); x.ellipse(-r * 0.4, -r * 0.48, r * 0.26, r * 0.14, -0.7, 0, 7); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fill();
}); };
export const moitie = (nom) => { const f = FRUITS[nom], r = f.r; return image('demi ' + nom, r * 2.4, r * 2.4, x => {
  const demi = (k, c) => { x.beginPath(); x.arc(0, 0, r * k, 0, Math.PI); x.closePath(); x.fillStyle = c; x.fill(); };
  demi(1, f.sombre); demi(0.96, f.base); demi(0.86, f.chair);
  if (nom === 'pasteque') { demi(0.76, f.quartier); for (let k = 0; k < 6; k++) { const a = Math.PI * (0.13 + k * 0.148); x.beginPath(); x.ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 2, 3.4, a - Math.PI / 2, 0, 7); x.fillStyle = '#2a120c'; x.fill(); } }
  else for (let k = 0; k < 5; k++) {   // les quartiers
    const a = Math.PI * (k + 0.5) / 5, d = 0.26;
    x.beginPath(); x.moveTo(Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.1); x.arc(0, 0, r * 0.77, a - d, a + d); x.closePath();
    x.fillStyle = f.quartier; x.fill(); x.lineJoin = 'round'; x.lineWidth = 2.5; x.strokeStyle = f.quartier; x.stroke();
  }
}); };
export const jus = f => FRUITS[f].quartier;

// Un plateau de bois verni (comptoir, table) : planches larges, chant arrondi clair en haut.
export function bois(ctx, x, y, l, h, { base = '#a5602c', veine = 'rgba(70,28,8,0.22)', chant = 0 } = {}) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, l, h); ctx.clip();
  ctx.fillStyle = base; ctx.fillRect(x, y, l, h);
  ctx.strokeStyle = veine; ctx.lineWidth = 2;
  for (let k = 0; k * 15 < h; k++) { const yy = y + k * 15 + 8; ctx.beginPath(); for (let i = 0; i <= 24; i++) ctx.lineTo(x + l * i / 24, yy + Math.sin(i * 0.55 + k * 1.9) * 3.4); ctx.stroke(); }
  if (chant) { const g = ctx.createLinearGradient(0, y, 0, y + chant); g.addColorStop(0, '#ffd9a0'); g.addColorStop(0.35, '#d08a4a'); g.addColorStop(1, 'rgba(90,40,14,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, l, chant); }
  ctx.restore();
}
