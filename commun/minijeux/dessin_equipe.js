// Les dessins des mini-jeux qui se jouent ensemble (Le Barman bavard, Tir à la corde, Le Patron),
// dans la même patte que dessin.js.
import { image, boule, cylindre, rond, IVOIRE, ENCRE } from './dessin.js';

export const lettres = (taille) => '400 ' + taille + 'px "League Gothic", "Arial Narrow", Impact, sans-serif';

// Un texte simple, réduit s'il dépasse la place donnée.
export function ecrire(ctx, texte, x, y, taille, couleur, { place = Infinity, cote = 'center' } = {}) {
  ctx.textAlign = cote; ctx.textBaseline = 'middle'; ctx.fillStyle = couleur; ctx.font = lettres(taille);
  const l = ctx.measureText(texte).width;
  if (l > place) ctx.font = lettres(Math.max(12, taille * place / l));
  ctx.fillText(texte, x, y);
}
export function cadre(ctx, x, y, l, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r); ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + l, y, r); ctx.closePath();
}

// --- Les bouteilles à décrire : une forme, une couleur, un dessin sur l'étiquette.
export const FORMES = ['longue', 'ronde', 'carree'];
export const TEINTES = {
  rouge: ['#ff9a84', '#d8392c', '#6e1210'], bleue: ['#9cc8ff', '#2f6fd8', '#12295e'],
  verte: ['#9be8a8', '#2c9a4e', '#0c4420'], jaune: ['#fff2a8', '#f0b81e', '#8a5a06'],
};
export const SIGNES = ['etoile', 'lune', 'coeur'];
function signe(x, nom, r) {
  x.fillStyle = ENCRE; x.beginPath();
  if (nom === 'etoile') for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, d = k % 2 ? r * 0.44 : r; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  else if (nom === 'lune') { x.arc(0, 0, r * 0.95, Math.PI * 0.35, Math.PI * 1.65); x.quadraticCurveTo(-r * 0.35, 0, r * 0.43, r * 0.85); }
  else { x.moveTo(0, r * 0.9); x.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.7, -r * 1.25, 0, -r * 0.4); x.bezierCurveTo(r * 0.7, -r * 1.25, r * 1.6, -r * 0.2, 0, r * 0.9); }
  x.closePath(); x.fill();
}
export const flacon = (b, h) => image('flacon ' + b.forme + ' ' + b.teinte + ' ' + b.signe, h * 0.72, h * 1.04, x => {
  const [clair, base, sombre] = TEINTES[b.teinte];
  const bas = h * 0.49, col = h * 0.075;
  const demi = { longue: h * 0.17, ronde: h * 0.31, carree: h * 0.27 }[b.forme];
  const epaule = { longue: -h * 0.12, ronde: -h * 0.12, carree: -h * 0.13 }[b.forme];
  const forme = () => {
    x.beginPath(); x.moveTo(-col, -h * 0.4); x.lineTo(-col, epaule - h * 0.06);
    if (b.forme === 'ronde') { x.bezierCurveTo(-demi * 1.35, epaule + h * 0.05, -demi * 1.3, bas, -demi * 0.5, bas); x.lineTo(demi * 0.5, bas); x.bezierCurveTo(demi * 1.3, bas, demi * 1.35, epaule + h * 0.05, col, epaule - h * 0.06); }
    else if (b.forme === 'carree') { x.lineTo(-demi, epaule); x.lineTo(-demi, bas - 4); x.quadraticCurveTo(-demi, bas, -demi + 4, bas); x.lineTo(demi - 4, bas); x.quadraticCurveTo(demi, bas, demi, bas - 4); x.lineTo(demi, epaule); x.lineTo(col, epaule - h * 0.06); }
    else { x.quadraticCurveTo(-demi, epaule, -demi, epaule + h * 0.12); x.lineTo(-demi, bas - 4); x.quadraticCurveTo(-demi, bas, -demi + 4, bas); x.lineTo(demi - 4, bas); x.quadraticCurveTo(demi, bas, demi, bas - 4); x.lineTo(demi, epaule + h * 0.12); x.quadraticCurveTo(demi, epaule, col, epaule - h * 0.06); }
    x.lineTo(col, -h * 0.4); x.closePath();
  };
  forme(); x.fillStyle = cylindre(x, demi * 1.05, clair, base, sombre); x.fill();
  x.save(); forme(); x.clip();
  x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(-demi * 0.72, epaule, demi * 0.16, h);
  x.restore();
  // Bouchon, puis l'étiquette ronde.
  x.fillStyle = cylindre(x, col * 1.4, '#f7dca6', '#b9824a', '#5e3414'); x.fillRect(-col * 1.35, -h * 0.5, col * 2.7, h * 0.11);
  const r = Math.min(h * 0.165, demi * 0.98), y = h * 0.2;
  rond(x, 0, y + 1.5, r, 'rgba(18,6,2,0.45)'); rond(x, 0, y, r, IVOIRE);
  x.translate(0, y); signe(x, b.signe, r * 0.66);
});

// --- Un joueur : le pion rond à sa couleur, avec son visage.
export const pion = (couleur, r = 26, mine = 'content') => image('pion ' + couleur + mine, r * 2.6, r * 3.2, x => {
  x.translate(0, -r * 0.4);
  x.beginPath(); x.moveTo(-r * 1.1, r * 1.9); x.quadraticCurveTo(-r * 1.05, r * 0.7, 0, r * 0.7); x.quadraticCurveTo(r * 1.05, r * 0.7, r * 1.1, r * 1.9); x.closePath();
  x.fillStyle = couleur; x.fill(); x.fillStyle = 'rgba(18,6,2,0.22)'; x.fill();
  rond(x, 0, 0, r, couleur);
  const g = x.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(18,6,2,0.5)');
  rond(x, 0, 0, r, g);
  for (const s of [-1, 1]) { rond(x, s * r * 0.36, -r * 0.05, r * 0.2, IVOIRE); rond(x, s * r * 0.36, -r * 0.02, r * 0.1, ENCRE); }
  x.strokeStyle = ENCRE; x.lineWidth = r * 0.11; x.lineCap = 'round'; x.beginPath();
  if (mine === 'pris') x.arc(0, r * 0.72, r * 0.26, Math.PI * 1.15, Math.PI * 1.85); else x.arc(0, r * 0.25, r * 0.3, Math.PI * 0.15, Math.PI * 0.85);
  x.stroke();
});

// --- Le Patron, en buste : de dos, de profil (il va se retourner), de face.
export const patron = (pose, h) => image('patron ' + pose, h, h * 1.05, x => {
  const r = h * 0.2, y = -h * 0.22;
  // Épaules, chemise, bretelles ou tablier.
  x.beginPath(); x.moveTo(-h * 0.42, h * 0.52); x.quadraticCurveTo(-h * 0.42, h * 0.06, -h * 0.1, h * 0.02); x.lineTo(h * 0.1, h * 0.02); x.quadraticCurveTo(h * 0.42, h * 0.06, h * 0.42, h * 0.52); x.closePath();
  x.fillStyle = cylindre(x, h * 0.42, '#fffaf0', '#e6d8bc', '#94805e'); x.fill();
  x.save(); x.clip();
  if (pose === 'face') { x.fillStyle = '#b5301f'; x.fillRect(-h * 0.2, h * 0.14, h * 0.4, h); x.fillRect(-h * 0.2, 0, h * 0.06, h * 0.2); x.fillRect(h * 0.14, 0, h * 0.06, h * 0.2); }
  else { const d = pose === 'profil' ? h * 0.06 : 0; x.strokeStyle = '#b5301f'; x.lineWidth = h * 0.055; x.beginPath(); x.moveTo(-h * 0.18 + d, 0); x.lineTo(h * 0.12 + d, h * 0.55); x.moveTo(h * 0.18 + d, 0); x.lineTo(-h * 0.12 + d, h * 0.55); x.stroke(); }
  x.restore();
  x.fillStyle = '#c98a5e'; x.fillRect(-h * 0.075, y + r * 0.7, h * 0.15, h * 0.12);
  x.translate(0, y); const peau = boule(x, r, '#ffdcb4', '#e2a474', '#a8683e'); x.translate(0, -y);
  const tete = () => { x.save(); x.translate(0, y); rond(x, 0, 0, r, peau); x.restore(); };
  if (pose === 'dos') {
    for (const s of [-1, 1]) rond(x, s * r * 0.98, y + r * 0.08, r * 0.2, '#d2925f');
    tete();
    x.beginPath(); x.arc(0, y, r * 1.02, Math.PI * 0.02, Math.PI * 0.98); x.closePath(); x.fillStyle = '#4a2a16'; x.fill();
  } else if (pose === 'profil') {
    tete();
    x.beginPath(); x.ellipse(r * 1.0, y + r * 0.14, r * 0.26, r * 0.19, 0.25, 0, 7); x.fillStyle = '#e0805a'; x.fill();
    x.beginPath(); x.arc(0, y, r * 1.02, Math.PI * 0.5, Math.PI * 1.1); x.closePath(); x.fillStyle = '#4a2a16'; x.fill();
    rond(x, -r * 0.1, y + r * 0.1, r * 0.2, '#d2925f'); rond(x, r * 0.55, y - r * 0.15, r * 0.1, ENCRE);
    x.fillStyle = '#4a2a16'; x.beginPath(); x.ellipse(r * 0.72, y + r * 0.5, r * 0.34, r * 0.14, 0.2, 0, 7); x.fill();
  } else {
    for (const s of [-1, 1]) rond(x, s * r * 0.98, y + r * 0.08, r * 0.2, '#d2925f');
    tete();
    for (const s of [-1, 1]) { rond(x, s * r * 0.38, y - r * 0.02, r * 0.23, '#fff'); rond(x, s * r * 0.36, y + r * 0.03, r * 0.11, ENCRE); }
    x.strokeStyle = '#4a2a16'; x.lineWidth = r * 0.17; x.lineCap = 'round'; x.beginPath(); x.moveTo(-r * 0.66, y - r * 0.5); x.lineTo(-r * 0.14, y - r * 0.24); x.moveTo(r * 0.66, y - r * 0.5); x.lineTo(r * 0.14, y - r * 0.24); x.stroke();
    rond(x, 0, y + r * 0.26, r * 0.19, '#e0805a');
    x.fillStyle = '#4a2a16'; x.beginPath(); x.moveTo(0, y + r * 0.4); x.bezierCurveTo(r * 0.5, y + r * 0.26, r * 0.9, y + r * 0.62, r * 0.98, y + r * 0.44); x.bezierCurveTo(r * 0.8, y + r * 0.9, r * 0.2, y + r * 0.8, 0, y + r * 0.62); x.bezierCurveTo(-r * 0.2, y + r * 0.8, -r * 0.8, y + r * 0.9, -r * 0.98, y + r * 0.44); x.bezierCurveTo(-r * 0.9, y + r * 0.62, -r * 0.5, y + r * 0.26, 0, y + r * 0.4); x.fill();
  }
});
