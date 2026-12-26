// =====================================================================
// La table de la Grande Soirée : le lieu où l'on se retrouve entre deux
// jeux. Tout le monde est assis autour, chacun a devant lui sa pile de
// pièces et ses étoiles, et le prochain jeu est posé au milieu.
//
// Décor seulement : commun/grande-soiree.js garde les boutons et les textes.
//   const t = creerTableSoiree(conteneur)
//   t.etat({ joueurs: [{ nom, pieces, etoiles, present, pret }], moi, jeux: [{ jeu, titre }], choisit: [noms], jeton })   jeton : ce que vaut une pièce dessinée
//   t.cadrer({ hauteur, haut, bas }, regard)   regard : 'table', 'jeu' ou un prénom
//                                             cadrer(null) : on n'en voit rien, plus rien n'est dessiné
//   t.feter([prénoms] ou null), t.fermer()
// Une pièce ou une étoile qui passe de l'un à l'autre glisse sur la table : on
// compare simplement les bourses de deux états, il n'y a aucun message à suivre.
//
// Léger : aucun reflet calculé, décor cousu en quelques objets, ombres refaites
// seulement quand quelque chose a bougé, peu d'images par seconde au repos.
// =====================================================================
import * as THREE from 'three';
import { boite, chope, de, eclairer, ombreContact, pinte } from './patte.js';
import { animerFetes, EN_FETE, tourDeTable } from './fetes3d.js';
import { modeLeger, optionsRendu, reglerRendu } from './qualite.js';
import { fusionner } from '../commun/fusion3d.js';

const COULEURS = [0x2f7fe0, 0xe2483a, 0x2fae5c, 0xa45ce0, 0xf0b81e, 0x18b3b8, 0xf47c20, 0xee5fa2];
const R = 1.9, SOL = -1.15, OR = 0xffc02e;
const PAR_PILE = 10, PILES = 5, ETOILES = 5;      // au-delà, l'étiquette donne le compte
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (couleur, o) => new THREE.MeshStandardMaterial(Object.assign({ color: couleur, roughness: 0.55, metalness: 0 }, o));
const tour = (points, n = 48) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
const piece3d = (geo, materiau, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, materiau); m.position.set(x, y, z); return m; };
const doux = (k) => k * k * (3 - 2 * k);
const meme = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

function image(l, h, dessiner) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  dessiner(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function tracerEtoile(ctx, x, y, r, creux = 0.45) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? r * creux : r; ctx.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
  ctx.closePath();
}
function etoile3d(r, epaisseur) {
  const f = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; f[k ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); }
  return new THREE.ExtrudeGeometry(f, { depth: epaisseur, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 2 }).translate(0, 0, -epaisseur / 2);
}

// --- Le lieu : une salle ronde, tapis corail, table bleu nuit cerclée d'or ---
function creerLieu(leger) {
  const g = new THREE.Group();
  const tapis = image(1024, 1024, (x, l) => {
    x.fillStyle = '#8f2a22'; x.fillRect(0, 0, l, l);
    // Des rayons, comme une piste : tout ramène l'œil vers la table.
    for (let k = 0; k < 24; k += 2) { x.fillStyle = '#a5352a'; x.beginPath(); x.moveTo(l / 2, l / 2); x.arc(l / 2, l / 2, l, k * Math.PI / 12, (k + 1) * Math.PI / 12); x.fill(); }
    x.strokeStyle = '#f0b84a'; x.lineWidth = 14; x.beginPath(); x.arc(l / 2, l / 2, l * 0.4, 0, 7); x.stroke();
  });
  const sol = piece3d(new THREE.CircleGeometry(7.6, 64), mat(0xffffff, { map: tapis, roughness: 0.95 }), 0, SOL, 0);
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.renderOrder = 2;
  // Mur en rideaux : une seule surface ondulée.
  const mur = new THREE.CylinderGeometry(7.6, 7.6, 6, 160, 1, true, Math.PI * 0.5, Math.PI), p = mur.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.02 * Math.sin(a * 64); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); }
  mur.computeVertexNormals();
  g.add(sol, piece3d(mur, new THREE.MeshLambertMaterial({ color: 0x2b4fa0, side: THREE.DoubleSide }), 0, SOL + 3, 0));
  g.add(piece3d(tour([[7.4, 0.36], [7.2, 0.36], [7.12, 0.3], [7.12, 0]], 64), mat(0xf0b84a), 0, SOL, 0));

  const plateau = image(1024, 1024, (x, l) => {
    const c = l / 2, d = x.createRadialGradient(c, c, 40, c, c, c);
    d.addColorStop(0, '#3466b8'); d.addColorStop(1, '#1e3f80');
    x.fillStyle = d; x.fillRect(0, 0, l, l);
    x.strokeStyle = '#f0b84a'; x.lineWidth = 9; x.beginPath(); x.arc(c, c, c * 0.94, 0, 7); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(c, c, c * 0.905, 0, 7); x.stroke();
    x.fillStyle = 'rgba(240,184,74,.55)'; tracerEtoile(x, c, c, c * 0.52, 0.62); x.fill();
    x.fillStyle = '#2c59a6'; tracerEtoile(x, c, c, c * 0.485, 0.62); x.fill();
  });
  const dessus = piece3d(new THREE.CircleGeometry(R - 0.1, 72), mat(0xffffff, { map: plateau, roughness: 0.9 }), 0, 0.004, 0);
  dessus.rotation.x = -Math.PI / 2; dessus.receiveShadow = true;
  const chant = piece3d(tour([[0.4, -0.2], [R - 0.05, -0.2], [R + 0.08, -0.15], [R + 0.13, -0.05], [R + 0.1, 0.03], [R, 0.065], [R - 0.09, 0.05], [R - 0.12, 0]], 72), mat(0xd9853a, { roughness: 0.35 }));
  chant.castShadow = true;
  g.add(dessus, chant, piece3d(tour([[0.9, 0], [0.86, 0.08], [0.3, 0.2], [0.24, 0.98], [0.5, 1.02]], 32), mat(0xa85a24), 0, SOL, 0));
  // Socle du prochain jeu, au milieu.
  const socle = piece3d(tour([[0.62, 0], [0.64, 0.03], [0.62, 0.075], [0.56, 0.09], [0, 0.09]]), mat(0xfbf3e2, { roughness: 0.5 }));
  socle.receiveShadow = true;
  g.add(socle, piece3d(tour([[0.6, 0.088], [0.585, 0.102], [0.565, 0.092]]), mat(OR)));
  // Ampoules de fête foraine le long du mur.
  const amp = [], n = leger ? 22 : 34;
  for (let k = 0; k < n; k++) { const a = Math.PI + (k + 0.5) / n * Math.PI; amp.push(new THREE.SphereGeometry(0.085, 10, 8).translate(Math.cos(a) * 6.95, SOL + 3.1 - 0.35 * Math.abs(Math.sin(k / n * Math.PI * 6)), Math.sin(a) * 6.95)); }
  const mAmp = new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });
  amp.forEach((q) => g.add(new THREE.Mesh(q, mAmp)));
  return fusionner(THREE, g) && g;
}

// --- Le prochain jeu : un objet qui se reconnaît d'un coup d'œil, haut d'environ 0,8 ---
const carte = (texte, couleur, fond = '#fbf3e2') => {
  const face = mat(0xffffff, { map: image(128, 180, (x, l, h) => {
    x.fillStyle = fond; x.fillRect(0, 0, l, h);
    x.fillStyle = couleur; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 104px "League Gothic", Impact, sans-serif'; x.fillText(texte, l / 2, h / 2 + 6);
  }) }), chant = mat(0xfbf3e2);
  return new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.02), [chant, chant, chant, chant, face, mat(new THREE.Color(couleur))]);
};
function cylindre(r1, r2, h, m, x, y, z, couche) { const c = piece3d(new THREE.CylinderGeometry(r1, r2, h, 24), m, x, y, z); if (couche) c.rotation.z = Math.PI / 2; return c; }
const OBJETS = {
  kinito(g) {
    const cuir = mat(0x9a3b22, { roughness: 0.5 });
    const gobelet = piece3d(tour([[0, 0], [0.2, 0], [0.22, 0.03], [0.26, 0.5], [0.28, 0.53], [0.25, 0.55], [0.23, 0.5], [0.18, 0.06], [0, 0.06]], 32), cuir, -0.14, 0.24, -0.06);
    gobelet.rotation.z = -1.9; gobelet.position.set(-0.36, 0.42, -0.08);
    const a = de([3, 4, 5, 2, 6, 1], 0.24), b = de([1, 6, 5, 2, 4, 3], 0.24);
    a.position.set(0.3, 0.12, 0.1); a.rotation.y = 0.5; b.position.set(0.1, 0.12, 0.32); b.rotation.y = -0.3;
    g.add(gobelet, a, b);
  },
  buckshot(g) {
    const acier = mat(0x59636e, { roughness: 0.3 }), bois = mat(0x9a4d22, { roughness: 0.4 }), f = new THREE.Group();
    f.add(cylindre(0.045, 0.045, 0.85, acier, 0.32, 0.06, 0, true), cylindre(0.045, 0.045, 0.85, acier, 0.32, -0.03, 0, true), cylindre(0.075, 0.075, 0.3, bois, 0.3, -0.04, 0, true));
    f.add(piece3d(boite(0.34, 0.18, 0.12, 0.04), acier, -0.2, 0, 0));
    const crosse = piece3d(boite(0.5, 0.19, 0.1, 0.05), bois, -0.56, -0.1, 0); crosse.rotation.z = 0.28; f.add(crosse);
    const pontet = piece3d(new THREE.TorusGeometry(0.06, 0.015, 8, 20), acier, -0.2, -0.12, 0); f.add(pontet);
    f.rotation.z = 0.42; f.position.y = 0.42; g.add(f);
    [[0.3, 0.26], [0.44, 0.12]].forEach(([x, z]) => g.add(cylindre(0.06, 0.06, 0.2, mat(0xe2382c), x, 0.14, z), cylindre(0.065, 0.065, 0.06, mat(OR), x, 0.03, z)));
  },
  beerbattle(g) {
    [[-0.24, 0.35], [0.24, -0.35]].forEach(([x, r], k) => { const p = pinte(); p.scale.setScalar(2); p.rotation.y = k ? 0 : Math.PI; const q = new THREE.Group(); q.add(p); q.position.set(x * 1.15, 0.02, 0); q.rotation.z = -r * 0.45; g.add(q); });
  },
  menteur(g) {
    [['8', '#241c18', 0.4, -0.36], ['A', '#c8322a', 0, 0], ['7', '#241c18', -0.4, 0.36]].forEach(([t, c, r, x], k) => { const q = carte(t, c); q.scale.setScalar(1.25); q.rotation.set(-0.22, 0, r); q.position.set(x, 0.42 - Math.abs(x) * 0.25, k * 0.03); g.add(q); });
  },
  justepinte(g) { const p = pinte(); p.scale.setScalar(2.9); g.add(p); },
  quidenous(g) {
    [[-0.3, 0x2f7fe0], [0, 0xe2483a], [0.3, 0x2fae5c]].forEach(([x, c], k) => { const p = pinte(); p.scale.setScalar(1.25); p.position.set(x, 0, k === 1 ? 0.12 : -0.08); g.add(p); });
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, transparent: true, map: image(128, 128, (x) => { x.font = '700 128px "League Gothic", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#241c18'; x.strokeText('?', 64, 70); x.fillStyle = '#ffcf24'; x.fillText('?', 64, 70); }) }));
    q.scale.setScalar(0.5); q.position.y = 0.86; g.add(q);
  },
  undercover(g) {
    // Chapeau de détective et lunettes noires.
    const feutre = mat(0x4a3d63, { roughness: 0.75 }), noir = mat(0x17131c, { roughness: 0.25 });
    g.add(piece3d(tour([[0, 0.36], [0.1, 0.37], [0.21, 0.42], [0.26, 0.38], [0.29, 0.06], [0.48, 0.015], [0.54, 0.05], [0.53, 0], [0.4, -0.01], [0, 0]].reverse(), 40), feutre, 0, 0.36, -0.04), piece3d(tour([[0.296, 0.05], [0.302, 0.07], [0.288, 0.15], [0.28, 0.15]], 40), mat(0xe2483a), 0, 0.36, -0.04));
    [-0.15, 0.15].forEach((x) => { const v = cylindre(0.13, 0.13, 0.04, noir, x, 0.17, 0.34); v.rotation.x = Math.PI / 2; g.add(v); });
    g.add(cylindre(0.02, 0.02, 0.14, noir, 0, 0.2, 0.34, true));
  },
  trophee(g) {
    const or = mat(0xf2a100, { roughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.35 });
    g.add(piece3d(tour([[0.26, 0], [0.26, 0.1], [0.2, 0.14], [0, 0.14]]), mat(0x7a2f5c)), piece3d(tour([[0.17, 0.14], [0.05, 0.22], [0.045, 0.34], [0.16, 0.42], [0.29, 0.6], [0.32, 0.86], [0.345, 0.88], [0.31, 0.9], [0.27, 0.62], [0, 0.46]]), or));
    [-1, 1].forEach((c) => { const a = piece3d(new THREE.TorusGeometry(0.13, 0.03, 10, 28), or, c * 0.36, 0.7, 0); g.add(a); });
    g.add(piece3d(etoile3d(0.13, 0.03), mat(0xfbf3e2), 0, 0.68, 0.31));
  },
  mime(g) {
    // Deux masques de théâtre, l'un rit, l'autre pleure.
    const masque = (fond, encre, rit) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 20, 0, Math.PI, 0, Math.PI), mat(0xffffff, { side: THREE.DoubleSide, map: image(256, 256, (x) => {
        x.fillStyle = fond; x.fillRect(0, 0, 256, 256); x.fillStyle = x.strokeStyle = encre; x.lineWidth = 15; x.lineCap = 'round';
        [88, 168].forEach((a) => { x.beginPath(); x.ellipse(a, 108, 17, 13, 0, 0, 7); x.fill(); });
        x.beginPath(); if (rit) x.arc(128, 138, 42, 0.25, Math.PI - 0.25); else x.arc(128, 205, 42, Math.PI + 0.35, -0.35); x.stroke();
      }) }));
      m.scale.set(0.95, 1.2, 0.6); return m;
    };
    const a = masque('#fbf3e2', '#241c18', true), b = masque('#ffc02e', '#241c18', false);
    a.position.set(-0.24, 0.46, 0.08); a.rotation.set(-0.3, -0.1, 0.18); b.position.set(0.27, 0.42, -0.1); b.rotation.set(-0.3, 0.1, -0.2);
    g.add(a, b);
  },
  baratin(g) {
    // Trois fioles de camelot : deux mensonges, et la vraie en or.
    const liege = mat(0xc89258, { roughness: 0.9 }), blanc = mat(0xfbf3e2);
    [[-0.3, 0x35b8a6, 0.95], [0, 0xffc02e, 1.25], [0.3, 0xe2483a, 0.95]].forEach(([x, c, e], k) => {
      const f = new THREE.Group();
      f.add(piece3d(tour([[0, 0], [0.15, 0], [0.17, 0.025], [0.17, 0.28], [0.14, 0.34], [0.068, 0.4], [0.062, 0.49], [0.08, 0.5], [0.08, 0.53], [0, 0.53]], 28), mat(c, { roughness: 0.18, emissive: c, emissiveIntensity: 0.2 })),
        cylindre(0.056, 0.048, 0.1, liege, 0, 0.57, 0), piece3d(new THREE.CylinderGeometry(0.173, 0.173, 0.16, 24, 1, true, -0.8, 1.6), blanc, 0, 0.15, 0));
      f.scale.setScalar(e); f.position.set(x, 0, k === 1 ? 0.12 : -0.08); g.add(f);
    });
  },
  bombe(g) {
    // Une bombe ronde, sa mèche et son étincelle.
    const noir = mat(0x2a3050, { roughness: 0.25 }), feu = mat(0xffb020, { emissive: 0xff7a10, emissiveIntensity: 0.9 });
    const col = cylindre(0.12, 0.14, 0.12, mat(0x8a94a4, { roughness: 0.4 }), 0.14, 0.69, 0); col.rotation.z = -0.38;
    const c = new THREE.CatmullRomCurve3([[0.16, 0.73], [0.23, 0.86], [0.36, 0.88], [0.44, 0.8]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const flamme = piece3d(etoile3d(0.12, 0.04), feu, 0.46, 0.82, 0.02);
    g.add(piece3d(new THREE.SphereGeometry(0.36, 32, 24), noir, 0, 0.36, 0), col, piece3d(new THREE.TubeGeometry(c, 16, 0.03, 8), mat(0xf3dfb4)), flamme);
  },
  encheres(g) {
    // Le marteau du commissaire-priseur, posé en travers de son socle.
    const bois = mat(0x9a4f2a, { roughness: 0.4 }), or = mat(0xf0b84a, { roughness: 0.35 });
    g.add(piece3d(tour([[0.36, 0], [0.38, 0.05], [0.33, 0.12], [0, 0.12]]), bois));
    const marteau = new THREE.Group();
    marteau.add(piece3d(tour([[0, -0.27], [0.15, -0.27], [0.17, -0.2], [0.14, -0.14], [0.14, 0.14], [0.17, 0.2], [0.15, 0.27], [0, 0.27]]), bois));
    [-0.12, 0.12].forEach((y) => marteau.add(piece3d(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 28), or, 0, y, 0)));
    const manche = piece3d(new THREE.CylinderGeometry(0.035, 0.05, 0.75, 16), bois, 0.42, 0, 0);
    manche.rotation.z = Math.PI / 2; marteau.add(manche);
    marteau.position.set(-0.12, 0.4, 0); marteau.rotation.set(0, 0.5, 0.35);
    g.add(marteau);
  },
  petitbac(g) {
    // Trois cubes de l'alphabet empilés, et un crayon.
    const cube = (lettre, encre, x, y, r) => {
      const m = piece3d(boite(0.36, 0.36, 0.36, 0.045), mat(0xffffff, { map: image(128, 128, (c) => {
        c.fillStyle = '#f0c98c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = c.fillStyle = encre; c.lineWidth = 8; c.strokeRect(13, 13, 102, 102);
        c.font = '400 98px "League Gothic", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lettre, 64, 70);
      }) }), x, y, 0); m.rotation.y = r; g.add(m);
    };
    cube('B', '#c8322a', -0.21, 0.19, 0.25); cube('A', '#2f6fd0', 0.21, 0.19, -0.2); cube('C', '#1f8a52', 0, 0.55, 0.05);
    const c = new THREE.Group(); c.add(cylindre(0.03, 0.03, 0.55, mat(OR), 0, 0, 0), piece3d(new THREE.ConeGeometry(0.03, 0.09, 12), mat(0xf0c98c), 0, 0.32, 0));
    c.rotation.set(Math.PI / 2, 0, -1.2); c.position.set(0.05, 0.035, 0.42); g.add(c);
  },
  pacte(g) {
    // Un contrat signé : le parchemin dressé, son cachet de cire, une pile de pièces.
    const c = piece3d(new THREE.BoxGeometry(0.66, 0.86, 0.03), [0, 1, 2, 3, 4, 5].map((f) => (f === 4 ? mat(0xffffff, { map: image(256, 334, (x) => {
      x.fillStyle = '#fbf1da'; x.fillRect(0, 0, 256, 334); x.strokeStyle = '#c9a65c'; x.lineWidth = 7; x.strokeRect(12, 12, 232, 310);
      x.fillStyle = '#3a2a20'; x.textAlign = 'center'; x.font = "400 74px 'League Gothic', Impact, sans-serif"; x.fillText('PACTE', 128, 92);
      for (let k = 0; k < 6; k++) x.fillRect(40, 122 + k * 24, 176 - (k % 3) * 34, 7);
    }) }) : mat(0xe6d9bd))), -0.08, 0.47, 0);
    c.rotation.set(-0.24, 0.12, 0.05);
    const cire = piece3d(tour([[0, 0], [0.13, 0], [0.15, 0.02], [0.13, 0.05], [0.09, 0.045], [0.08, 0.03], [0, 0.03]], 24), mat(0xc4202e, { roughness: 0.35 }), 0.1, 0.2, 0.09);
    cire.rotation.x = Math.PI / 2 - 0.24;
    g.add(c, cire);
    const or = mat(0xf2a100, { roughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.35 });
    for (let k = 0; k < 5; k++) g.add(piece3d(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 28), or, 0.4 + (k % 2) * 0.015, 0.025 + k * 0.048, 0.2));
  },
  eclair(g) {
    // L'enseigne du stand : l'éclair devant un disque corail cerclé d'ivoire, sur son socle.
    const forme = new THREE.Shape([[0.05, 0.4], [-0.21, -0.05], [-0.03, -0.05], [-0.1, -0.4], [0.21, 0.09], [0.02, 0.09], [0.17, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)));
    const disque = cylindre(0.4, 0.4, 0.09, mat(0xe8523f), 0, 0.56, 0); disque.rotation.x = Math.PI / 2;
    g.add(disque, piece3d(new THREE.TorusGeometry(0.4, 0.045, 12, 44), mat(0xfbf3e2), 0, 0.56, 0.03), cylindre(0.2, 0.27, 0.14, mat(0x1f8f99), 0, 0.07, 0));
    g.add(piece3d(new THREE.ExtrudeGeometry(forme, { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3 }), mat(0xffc91f, { emissive: 0xffa800, emissiveIntensity: 0.3 }), 0, 0.56, 0.07));
  },
  casse(g) {
    // Un coffre entrouvert et deux lingots devant.
    const bleu = mat(0x1d6a60, { roughness: 0.45 }), nuit = mat(0x16302f, { roughness: 0.6 }), or = mat(0xf2b632, { roughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.3 }), ivoire = mat(0xfbf3e2);
    g.add(piece3d(new THREE.BoxGeometry(0.72, 0.68, 0.5), bleu, -0.06, 0.38, -0.12), piece3d(new THREE.BoxGeometry(0.56, 0.52, 0.04), nuit, -0.06, 0.38, 0.14));
    const porte = new THREE.Group(), axe = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 28).rotateX(Math.PI / 2);
    porte.add(piece3d(new THREE.BoxGeometry(0.62, 0.58, 0.07), bleu, 0.31, 0, 0), piece3d(axe, ivoire, 0.31, 0, 0.05), piece3d(new THREE.TorusGeometry(0.13, 0.025, 10, 28), or, 0.31, 0, 0.07));
    porte.position.set(-0.4, 0.38, 0.16); porte.rotation.y = -0.75;
    g.add(porte);
    [[0.3, 0.05, 0.36, 0.2], [0.42, 0.05, 0.1, -0.3], [0.36, 0.15, 0.24, 0.9]].forEach(([x, y, z, r]) => { const l = piece3d(new THREE.BoxGeometry(0.3, 0.1, 0.15), or, x, y, z); l.rotation.y = r; g.add(l); });
  },
  bourse(g) {
    // Quatre colonnes de cours qui montent, et la flèche d'or posée dessus.
    [[0xf5b21e, 0.22], [0x18b3b8, 0.4], [0xd2304f, 0.3], [0x62c23c, 0.62]].forEach(([c, h], k) => {
      const x = (k - 1.5) * 0.27;
      g.add(cylindre(0.1, 0.1, h, mat(c), x, h / 2, 0), cylindre(0.125, 0.125, 0.04, mat(0xf4ead6), x, h + 0.02, 0));
    });
    const or = mat(0xf2a100, { roughness: 0.3, emissive: 0x6a3a00, emissiveIntensity: 0.35 });
    const tige = piece3d(new THREE.CylinderGeometry(0.032, 0.032, 0.86, 14), or, -0.04, 0.72, 0.02), pointe = piece3d(new THREE.ConeGeometry(0.1, 0.2, 20), or, 0.4, 0.94, 0.02);
    tige.rotation.z = pointe.rotation.z = -1.09;
    g.add(tige, pointe);
  },
  poste(g) {
    // Un bout de barrière levée et un passeport posé devant.
    const rouge = mat(0xd8392b, { roughness: 0.45 }), ivoire = mat(0xfbf3e2, { roughness: 0.5 }), bleu = mat(0x1f4fa0, { roughness: 0.5 });
    g.add(piece3d(new THREE.BoxGeometry(0.2, 0.42, 0.2), rouge, -0.4, 0.21, -0.12));
    const bras = new THREE.Group();
    for (let k = 0; k < 5; k++) bras.add(piece3d(new THREE.BoxGeometry(0.2, 0.1, 0.08), k % 2 ? ivoire : rouge, 0.1 + k * 0.2, 0, 0));
    bras.position.set(-0.4, 0.4, -0.02); bras.rotation.z = 0.42;
    const p = piece3d(new THREE.BoxGeometry(0.34, 0.05, 0.46), [bleu, bleu, mat(0xffffff, { map: image(192, 256, (x) => {
      x.fillStyle = '#1f4fa0'; x.fillRect(0, 0, 192, 256); x.fillStyle = '#f0c860'; x.textAlign = 'center';
      x.font = "400 44px 'League Gothic', Impact, sans-serif"; x.fillText('PASSEPORT', 96, 66, 168);
      x.strokeStyle = '#f0c860'; x.lineWidth = 8; x.beginPath(); x.arc(96, 156, 44, 0, Math.PI * 2); x.stroke();
    }) }), bleu, bleu, bleu], 0.12, 0.025, 0.3);
    p.rotation.y = -0.3;
    g.add(bras, p);
  },
  blackout(g) {
    // Trois immeubles aux fenêtres allumées, et l'éclair d'or au-dessus.
    [[-0.3, 0.42, 0x4cc3e6], [0.02, 0.62, 0xf0dcb8], [0.32, 0.34, 0xe88f6a]].forEach(([x, h, c]) => {
      g.add(piece3d(new THREE.BoxGeometry(0.26, h, 0.26), mat(c), x, h / 2, 0));
      for (let k = 0; k * 0.13 + 0.1 < h; k++) g.add(piece3d(new THREE.BoxGeometry(0.16, 0.06, 0.02), mat(0xffe08a, { emissive: 0xffb52e, emissiveIntensity: 0.7 }), x, k * 0.13 + 0.09, 0.135));
    });
    const forme = new THREE.Shape([[0.05, 0.24], [-0.13, -0.03], [-0.01, -0.03], [-0.06, -0.25], [0.14, 0.05], [0.02, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)));
    g.add(piece3d(new THREE.ExtrudeGeometry(forme, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3 }), mat(0xffc91f, { emissive: 0xffa800, emissiveIntensity: 0.35 }), 0.02, 0.93, 0));
  },
  patrons(g) {
    // Une façade de bar : auvent rayé, vitrines allumées, et sa pinte d'enseigne sur le toit.
    const brique = mat(0xb9573c), rouge = mat(0xd8392b, { roughness: 0.5 }), ivoire = mat(0xfbf3e2), lueur = mat(0xffe08a, { emissive: 0xffb52e, emissiveIntensity: 0.7 });
    g.add(piece3d(new THREE.BoxGeometry(0.86, 0.62, 0.36), brique, 0, 0.31, -0.08), piece3d(new THREE.BoxGeometry(0.94, 0.06, 0.44), ivoire, 0, 0.64, -0.08));
    [-0.27, 0.27].forEach((x) => g.add(piece3d(new THREE.BoxGeometry(0.24, 0.24, 0.02), lueur, x, 0.22, 0.11)));
    g.add(piece3d(new THREE.BoxGeometry(0.18, 0.34, 0.02), mat(0x2b2f3a), 0, 0.17, 0.11));
    for (let k = 0; k < 6; k++) { const b = piece3d(new THREE.BoxGeometry(0.145, 0.025, 0.24), k % 2 ? ivoire : rouge, (k - 2.5) * 0.145, 0.43, 0.2); b.rotation.x = 0.45; g.add(b); }
    g.add(cylindre(0.12, 0.1, 0.26, mat(0xf2a100, { roughness: 0.25, emissive: 0x6a3a00, emissiveIntensity: 0.35 }), 0, 0.8, 0), cylindre(0.13, 0.125, 0.08, ivoire, 0, 0.96, 0));
  },
  comptoirs(g) {
    // Deux cartes face à face, chacune son sous-bock.
    [[-0.27, 0.35, 0x2f7fe0], [0.27, -0.35, 0xe2483a]].forEach(([x, r, c], k) => {
      const f = carte(k ? '5' : '6', k ? '#c8322a' : '#1f5fae');
      f.position.set(x, 0.36, 0); f.rotation.set(-0.12, r, k ? -0.14 : 0.14); g.add(f);
      g.add(piece3d(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24), mat(c), x * 1.1, 0.015, 0.3));
    });
  },
  faussaire(g) {
    // Un tableau encadré d'or, trois traits de trois couleurs, et le pinceau posé devant.
    const or = mat(0xf0b840, { roughness: 0.32 }), t = new THREE.Group();
    t.add(piece3d(boite(0.92, 0.74, 0.08, 0.03), or, 0, 0, 0));
    t.add(piece3d(new THREE.PlaneGeometry(0.74, 0.56), mat(0xffffff, { map: image(296, 224, (x) => {
      x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, 296, 224); x.lineWidth = 15; x.lineCap = x.lineJoin = 'round';
      [['#2f7fe0', [[96, 74], [106, 186], [178, 186], [188, 74]]], ['#e2483a', [[190, 96], [230, 100], [226, 150], [184, 154]]], ['#2fae5c', [[84, 72], [96, 42], [140, 54], [170, 34], [202, 70]]]].forEach(([c, l]) => {
        x.strokeStyle = c; x.beginPath(); l.forEach(([a, b]) => x.lineTo(a, b)); x.stroke();
      });
    }) }), 0, 0, 0.045));
    t.position.set(0, 0.42, -0.06); t.rotation.x = -0.2; g.add(t);
    const manche = cylindre(0.018, 0.026, 0.5, mat(0x9a4d22, { roughness: 0.4 }), 0.05, 0.03, 0.36, true); manche.rotation.y = 0.35; g.add(manche);
    g.add(piece3d(new THREE.SphereGeometry(0.045, 16, 12), mat(0xe2483a), 0.3, 0.045, 0.27));
  },
  coupdefeu(g) {
    // La sonnette du comptoir, et le bon de commande planté sur sa pique derrière elle.
    const or = mat(0xf2b632, { roughness: 0.28, emissive: 0x6a3a00, emissiveIntensity: 0.3 }), noir = mat(0x2a1a16, { roughness: 0.5 }), rouge = mat(0xe2483a, { roughness: 0.45 });
    g.add(cylindre(0.4, 0.43, 0.08, rouge, -0.08, 0.04, 0.12), cylindre(0.035, 0.035, 0.1, or, -0.08, 0.46, 0.12));
    g.add(piece3d(new THREE.SphereGeometry(0.34, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), or, -0.08, 0.1, 0.12), piece3d(new THREE.SphereGeometry(0.06, 18, 12), or, -0.08, 0.53, 0.12));
    const bon = piece3d(new THREE.BoxGeometry(0.42, 0.62, 0.02), mat(0xfffaf0), 0.3, 0.62, -0.24); bon.rotation.set(-0.1, -0.25, -0.12);
    g.add(bon, cylindre(0.014, 0.014, 1.05, noir, 0.32, 0.52, -0.29));
    [0.14, 0.02, -0.1].forEach((y, k) => bon.add(piece3d(new THREE.BoxGeometry(k === 2 ? 0.16 : 0.28, 0.05, 0.012), k === 2 ? rouge : noir, k === 2 ? -0.06 : 0, y, 0.012)));
  },
  curseur(g) {
    // Un manomètre de brasseur : bague de cuivre, cadran clair, zone dorée et aiguille rouge.
    const cuivre = mat(0xc8703a, { metalness: 0.6, roughness: 0.35 });
    const debout = (m) => { m.rotation.x = Math.PI / 2; return m; };
    g.add(cylindre(0.2, 0.26, 0.08, cuivre, 0, 0.04, 0), cylindre(0.06, 0.06, 0.2, cuivre, 0, 0.16, 0));
    g.add(debout(cylindre(0.4, 0.4, 0.14, cuivre, 0, 0.62, 0)), debout(cylindre(0.34, 0.34, 0.02, mat(0xfbf3e2), 0, 0.62, 0.075)));
    g.add(piece3d(new THREE.RingGeometry(0.17, 0.32, 16, 1, 0.55, 0.6), mat(0xffc91f, { emissive: 0xffa800, emissiveIntensity: 0.35 }), 0, 0.62, 0.09));
    const aiguille = piece3d(new THREE.BoxGeometry(0.035, 0.3, 0.02), mat(0xe2382e), 0.075, 0.74, 0.1);
    aiguille.rotation.z = -0.56;
    g.add(aiguille, debout(cylindre(0.05, 0.05, 0.05, mat(0x2b2f3a), 0, 0.62, 0.1)));
  },
};
function objetDuJeu({ jeu, titre }) {
  const g = new THREE.Group();
  if (OBJETS[jeu]) OBJETS[jeu](g);
  else { const c = carte(String(titre || '?').charAt(0), '#c8322a'); c.scale.setScalar(1.4); c.position.y = 0.42; c.rotation.x = -0.22; g.add(c); }
  g.traverse((o) => { if (o.isMesh && !(o.material.transparent)) o.castShadow = true; });
  return g;
}

export const STYLE_TABLE = `
  .table-soiree { position: absolute; left: 0; right: 0; top: 0; overflow: hidden; pointer-events: none; }
  .table-soiree canvas { display: block; }
  .table-soiree span { position: absolute; left: 0; top: 0; white-space: nowrap; will-change: transform; }
  .table-soiree .joueur { padding: 4px 9px 3px; border-radius: 12px; background: rgba(24, 18, 22, 0.9); color: #fbf3e2; border: 2px solid var(--c); text-align: center; max-width: 118px;
    font: 700 15px/1.12 var(--texte, sans-serif); transition: opacity 0.3s; }
  .table-soiree .joueur b { display: block; overflow: hidden; text-overflow: ellipsis; font-weight: 700; }
  .table-soiree .joueur i { font: 400 19px/1 var(--titre, sans-serif); font-style: normal; color: #ffcf24; }
  .table-soiree .joueur i + i { margin-left: 7px; color: #fbf3e2; }
  .table-soiree .joueur.moi { background: #fbf3e2; color: #161413; }
  .table-soiree .joueur.moi i { color: #161413; }
  .table-soiree .joueur.actif { background: #ffcf24; color: #161413; }
  .table-soiree .joueur.actif i { color: #161413; }
  .table-soiree .joueur.absent { opacity: 0.5; }
  .table-soiree .jeu { padding: 5px 12px 1px; background: #ffcf24; color: #161413; font: 400 27px/1 var(--titre, sans-serif); }
  .table-soiree .jeu.petit { font-size: 20px; padding: 4px 7px 1px; }
  /* Beaucoup de monde sur peu de hauteur : les prénoms seuls, les comptes sont dans les écrans. */
  .table-soiree.serre .joueur { padding: 3px 7px 2px; font-size: 14px; border-radius: 10px; max-width: 86px; }
  .table-soiree.serre .joueur i { display: none; }
  .table-soiree.serre .jeu { font-size: 22px; padding: 4px 8px 0; }
  .table-soiree [hidden] { display: none; }
  .table-soiree svg { width: 0.78em; height: 0.78em; fill: currentColor; vertical-align: -0.02em; margin-right: 2px; }
`;
const DESSIN_ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.2 7.3 7.8.8-5.9 5.2 1.8 7.7L12 18l-6.9 4 1.8-7.7L1 9.1l7.8-.8z"/></svg>';
const DESSIN_PIECE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM10.3 6h3.4v12h-3.4z"/></svg>';

export function creerTableSoiree(conteneur, { image: demander = window.requestAnimationFrame.bind(window) } = {}) {
  const leger = modeLeger(), calme = leger || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2f66);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  const renderer = new THREE.WebGLRenderer(optionsRendu());
  reglerRendu(renderer);
  if (!leger) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  conteneur.classList.add('table-soiree');
  conteneur.setAttribute('aria-hidden', 'true');       // tout est écrit dans les écrans
  conteneur.appendChild(renderer.domElement);
  eclairer(scene, { echelle: R * 1.15, chaud: 0xffdfb0, ambiance: 0xa9bcf0, rebond: 0x9a4a3a, fond: 1.35, leger });
  scene.add(creerLieu(leger));
  if (EN_FETE) scene.add(tourDeTable(R + 0.15, { y: -0.1, leger }));

  // Pièces et étoiles : deux objets en série, quel que soit leur nombre.
  const geoPiece = tour([[0.09, 0], [0.095, 0.015], [0.088, 0.03], [0, 0.027]], 16);
  const MAX_PIECES = 900, MAX_ETOILES = 160;
  const lesPieces = new THREE.InstancedMesh(geoPiece, mat(0xf2a100, { roughness: 0.4 }), MAX_PIECES);
  const lesEtoiles = new THREE.InstancedMesh(etoile3d(0.15, 0.05), mat(0xffb400, { roughness: 0.35, emissive: 0x7a4200, emissiveIntensity: 0.4 }), MAX_ETOILES);
  [lesPieces, lesEtoiles].forEach((m) => { m.castShadow = true; m.receiveShadow = m === lesPieces; m.frustumCulled = false; m.count = 0; scene.add(m); });

  const places = new Map();      // nom -> { dir, avatar, etiquette, pieces, etoiles, ... }
  let valeur = 1;               // d'une pièce dessinée : cinq quand tout se compte de 5 en 5, sinon les piles débordent
  let ordre = '', vols = [], centre = new THREE.Group(), cleJeux = '', noms = [];
  scene.add(centre);
  let ferme = false, cadre = null, regard = 'table', fete = null, sale = true, bouge = 0;

  // --- Autour de la table ---
  // Même ordre et mêmes couleurs sur tous les téléphones ; chacun se voit au premier plan.
  function asseoir(joueurs, moi) {
    const tries = joueurs.map((j) => j.nom).sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1)), n = tries.length;
    const cle = tries.join('\n') + '|' + moi;
    if (cle === ordre) return;
    ordre = cle;
    places.forEach((p) => { scene.remove(p.avatar); p.etiquette.remove(); });
    const avant = new Map(places); places.clear(); vols = [];
    const debut = Math.max(0, tries.findIndex((x) => meme(x, moi)));
    tries.forEach((nom, i) => {
      const a = ((i - debut + n) % n) / n * Math.PI * 2, dir = V(Math.sin(a), 0, Math.cos(a));
      const couleur = COULEURS[i % COULEURS.length];
      const avatar = new THREE.Group(), corps = chope(couleur), taille = n > 10 ? 1.7 : n > 6 ? 2.15 : 2.5;
      corps.scale.setScalar(taille * 0.9); avatar.add(corps);
      corps.userData.boire(12); corps.userData.verser(1);   // à la table de la soirée, les pintes sont pleines
      const tabouret = piece3d(tour([[0, 0], [0.34, 0], [0.34, 0.05], [0.1, 0.1], [0.08, 0.5], [0.36, 0.54], [0.42, 0.6], [0.4, 0.68], [0, 0.7]], 28), mat(0x7a2f5c, { roughness: 0.6 }), 0, SOL, 0);
      tabouret.receiveShadow = true;
      corps.position.y = SOL + 0.7;
      avatar.add(tabouret);
      avatar.position.copy(dir).multiplyScalar(R + 0.42);
      scene.add(avatar);
      const etiquette = document.createElement('span');
      etiquette.className = 'joueur' + (meme(nom, moi) ? ' moi' : '');
      etiquette.style.setProperty('--c', '#' + new THREE.Color(couleur).getHexString());
      conteneur.appendChild(etiquette);
      const v = avant.get(nom);
      places.set(nom, { nom, dir, avatar, corps, taille, etiquette, pieces: v ? v.vrai.pieces : null, etoiles: v ? v.vrai.etoiles : null, vrai: v ? v.vrai : {}, base: corps.position.y, haut: SOL + 0.7 + 0.5 * taille, phase: i * 1.7, saut: 0 });
    });
    sale = true;
  }
  const droite = (d) => V(d.z, 0, -d.x);
  // Où se posent la pièce numéro k et l'étoile numéro k d'un joueur.
  function lieuPiece(p, k) {
    const t = droite(p.dir), pile = Math.floor(k / PAR_PILE), serre = places.size > 6 ? 0.9 : 1;
    const x = [0, 1, -1, 0.5, -0.5][pile] * 0.21, recul = pile > 2 ? 0.18 : 0;
    const q = p.dir.clone().multiplyScalar(R - 0.4 - recul).addScaledVector(t, (x + 0.02 * Math.sin(k * 2.4)) * serre);
    q.y = 0.01 + (k % PAR_PILE) * 0.031;
    return q;
  }
  function lieuEtoile(p, k) {
    const q = p.dir.clone().multiplyScalar(R - 0.86).addScaledVector(droite(p.dir), (k - (Math.min(ETOILES, p.etoiles) - 1) / 2) * 0.27);
    q.y = 0.19;
    return q;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UN = V(1, 1, 1);
  function poserMonnaie(maintenant) {
    let np = 0, ne = 0;
    const poser = (inst, i, pos, rx, ry, rz, k = 1) => inst.setMatrixAt(i, M.compose(pos, Q.setFromEuler(E.set(rx, ry, rz)), UN.setScalar(k)));
    places.forEach((p) => {
      for (let k = 0; k < Math.min(Math.ceil((p.pieces || 0) / valeur), PAR_PILE * PILES) && np < MAX_PIECES; k++) poser(lesPieces, np++, lieuPiece(p, k), 0, k, 0);
      for (let k = 0; k < Math.min(p.etoiles || 0, ETOILES) && ne < MAX_ETOILES; k++) poser(lesEtoiles, ne++, lieuEtoile(p, k), -0.35, 0, 0);
    });
    vols.forEach((v) => {
      for (let k = 0; k < v.n; k++) {
        const t = (maintenant - v.debut - k * v.ecart) / v.duree;
        if (t <= 0 || t >= 1) continue;
        const q = v.de.clone().lerp(v.a, doux(t)), h = v.etoile ? 1.5 : 0.28;
        q.y += Math.sin(t * Math.PI) * h;
        if (v.etoile && ne < MAX_ETOILES) poser(lesEtoiles, ne++, q, -0.35, t * Math.PI * 4, 0, 1 + 1.4 * Math.sin(t * Math.PI));
        else if (!v.etoile && np < MAX_PIECES) { q.x += Math.sin(k * 5.1) * 0.05; q.z += Math.cos(k * 3.7) * 0.05; poser(lesPieces, np++, q, 0, k, 0, 1.25); }
      }
    });
    lesPieces.count = np; lesEtoiles.count = ne;
    lesPieces.instanceMatrix.needsUpdate = lesEtoiles.instanceMatrix.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
  }
  // Ce que l'un perd part chez celui qui gagne ; le reste va à la banque ou en vient, au milieu.
  function transferer(champ, avant, apres) {
    const donne = [], recoit = [], etoile = champ === 'etoiles', banque = V(0, 0.5, 0);
    apres.forEach((x, p) => { const d = x - avant.get(p); if (d < 0) donne.push([p, -d]); else if (d > 0) recoit.push([p, d]); });
    const lieu = (p) => p.dir.clone().multiplyScalar(etoile ? R - 0.86 : R - 0.4).setY(etoile ? 0.19 : 0.1);
    const lancer = (de, a, n) => {
      const combien = etoile ? Math.min(n, 3) : Math.min(Math.ceil(n / valeur), 10), duree = etoile ? 1500 : 900, ecart = etoile ? 260 : 70;
      const v = { de: de ? lieu(de) : banque, a: a ? lieu(a) : banque, n: combien, etoile, duree, ecart, debut: performance.now() + (etoile ? 250 : 0), vers: a, champ, montant: n };
      v.fin = v.debut + duree + (combien - 1) * ecart;
      vols.push(v);
    };
    donne.forEach((d) => {
      d[0][champ] -= d[1];
      recoit.forEach((r) => { const n = Math.min(d[1], r[1]); if (n > 0) { lancer(d[0], r[0], n); d[1] -= n; r[1] -= n; } });
      if (d[1] > 0) lancer(d[0], null, d[1]);
    });
    recoit.forEach((r) => { if (r[1] > 0) lancer(null, r[0], r[1]); });
  }
  function ecrire(p) {
    p.etiquette.innerHTML = '<b></b><i>' + DESSIN_ETOILE + p.etoiles + '</i><i>' + DESSIN_PIECE + p.pieces + '</i>';
    p.etiquette.firstChild.textContent = (p.pret ? '✓ ' : '') + p.nom;
    p.large = 0;
  }

  // --- Au milieu : le prochain jeu, ou les trois entre lesquels on choisit ---
  function poserJeux(jeux) {
    const cle = jeux.map((j) => j.jeu).join();
    if (cle === cleJeux) return;
    cleJeux = cle;
    scene.remove(centre); centre = new THREE.Group(); scene.add(centre);
    noms.forEach((x) => x.e.remove());
    noms = jeux.map((j, i) => {
      const o = objetDuJeu(j), n = jeux.length, x = n > 1 ? (i - (n - 1) / 2) * 0.86 : 0;
      o.scale.setScalar(n > 1 ? 0.72 : 1.05); o.position.set(x, 0.1, n > 1 && i === 1 ? -0.12 : 0.05);
      const pied = ombreContact(0.42, 0.45); pied.position.y = 0.003; o.add(pied);
      centre.add(o);
      const e = document.createElement('span');
      e.className = 'jeu' + (n > 1 ? ' petit' : ''); e.textContent = j.titre || ''; e.hidden = !j.titre;
      conteneur.appendChild(e);
      return { e, o, x };
    });
    bouge = performance.now() + 700; sale = true;
  }

  // --- La caméra : tout ce qu'on regarde tient dans la zone libre, quel que soit l'écran ---
  const but = { pos: V(0, 6, 7), cible: V(0, 0, 0), dx: 0, dy: 0 }, vue = { pos: V(0, 6, 7), cible: V(0, 0, 0), dx: 0, dy: 0, pret: false };
  function viser() {
    conteneur.classList.toggle('serre', !!cadre && cadre.hauteur < 350 && places.size > 5);
    places.forEach((p) => { p.large = 0; }); noms.forEach((n) => { n.large = 0; });
    if (!cadre) return;
    const L = conteneur.clientWidth || window.innerWidth, H = cadre.hauteur, pts = [];
    let cible = V(0, 0.1, 0), plongee = 0.86;
    const p = [...places.values()].find((x) => meme(x.nom, regard));
    if (regard === 'jeu') { [-0.8, 0.8].forEach((x) => pts.push(V(x, 0, 0.5), V(x, 0.95, 0))); cible.y = 0.4; plongee = 0.5; } else if (p) {
      const c = p.avatar.position; cible = V(c.x, 0.2, c.z); plongee = 0.42;
      [-0.95, 0.95].forEach((x) => pts.push(V(c.x + x, SOL + 0.2, c.z), V(c.x + x, p.haut + 0.75, c.z)));
    } else {
      for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; pts.push(V(Math.sin(a) * (R + 0.15), 0, Math.cos(a) * (R + 0.15))); }
      places.forEach((q) => { const c = q.avatar.position; pts.push(V(c.x, q.haut + (q.dir.z < 0.3 ? 0.1 : 0), c.z), V(c.x + 0.44, 0, c.z), V(c.x - 0.44, 0, c.z)); if (q.dir.z > 0.3) pts.push(V(c.x, -0.2, c.z)); });
    }
    const dir = V(0, Math.sin(plongee), Math.cos(plongee));
    // En vue d'ensemble, les étiquettes du fond passent au-dessus des têtes : on leur garde une ligne.
    const haut = cadre.haut + (regard !== 'table' ? 0 : conteneur.classList.contains('serre') ? 22 : 44), l = L - 8, h = Math.max(60, H - haut - cadre.bas), essai = camera.clone();
    essai.clearViewOffset(); essai.aspect = L / H; essai.updateProjectionMatrix();
    let pres = 1.5, loin = 26, bord = null;
    for (let k = 0; k < 18; k++) {
      const d = (pres + loin) / 2;
      essai.position.copy(cible).addScaledVector(dir, d); essai.lookAt(cible); essai.updateMatrixWorld();
      bord = [1e9, -1e9, 1e9, -1e9];
      pts.forEach((q) => { const e = q.clone().project(essai), x = (e.x + 1) * L / 2, y = (1 - e.y) * H / 2; bord = [Math.min(bord[0], x), Math.max(bord[1], x), Math.min(bord[2], y), Math.max(bord[3], y)]; });
      if (bord[1] - bord[0] > l || bord[3] - bord[2] > h) pres = d; else loin = d;
    }
    but.pos.copy(essai.position); but.cible.copy(cible);
    but.dx = (bord[0] + bord[1]) / 2 - L / 2; but.dy = (bord[2] + bord[3]) / 2 - (haut + h / 2);
    if (!vue.pret) { vue.pos.copy(but.pos); vue.cible.copy(but.cible); vue.dx = but.dx; vue.dy = but.dy; vue.pret = true; }
    bouge = Math.max(bouge, performance.now() + 1500); sale = true;
  }
  function etiqueter() {
    const L = conteneur.clientWidth, H = cadre.hauteur, q = V(0, 0, 0), boites = [];
    const ecran = (x, y, z) => { q.set(x, y, z).project(camera); return [(q.x + 1) * L / 2, (1 - q.y) * H / 2, q.z < 1]; };
    const mesurer = (o, e) => { if (!o.large) { o.large = e.offsetWidth; o.epais = e.offsetHeight; } };
    const seul = [...places.values()].some((x) => meme(x.nom, regard));
    noms.forEach((n) => {
      if (n.e.hidden) return;
      mesurer(n, n.e);
      const [x, y] = ecran(n.x, 0, 0.62);
      n.e.style.visibility = regard === 'table' ? 'visible' : 'hidden';
      const px = Math.max(4, Math.min(L - n.large - 4, x - n.large / 2));
      let py = y - 4, dessus;      // côte à côte, un titre qui en toucherait un autre descend d'une ligne
      while (regard === 'table' && (dessus = boites.find((o) => px < o[0] + o[2] + 3 && px + n.large + 3 > o[0] && py < o[1] + o[3] && py + n.epais > o[1]))) py = dessus[1] + dessus[3] + 2;
      n.e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
      if (regard === 'table') boites.push([px, py, n.large, n.epais]);
    });
    // Du fond vers l'avant ; une étiquette qui en toucherait une autre se décale.
    [...places.values()].sort((a, b) => a.dir.z - b.dir.z).forEach((p) => {
      mesurer(p, p.etiquette);
      const c = p.avatar.position, devant = p.dir.z > 0.3;
      let [x, y, ok] = devant ? ecran(c.x, SOL + 0.95, c.z) : ecran(c.x, p.haut + (EN_FETE ? 0.5 : 0.12), c.z);
      ok = ok && (regard === 'table' || (seul && meme(p.nom, regard)));
      p.etiquette.style.visibility = ok ? 'visible' : 'hidden';
      if (!ok) return;
      x = Math.max(4, Math.min(L - p.large - 4, x - p.large / 2)); y = devant ? y : y - p.epais;
      y = Math.max(cadre.haut - 4, Math.min(H - p.epais - 15, y));      // 15 : la feuille du bas mord de 12 px sur la table
      for (let essai = 0; essai < 3; essai++) {
        const b = boites.find((o) => x < o[0] + o[2] && x + p.large > o[0] && y < o[1] + o[3] && y + p.epais > o[1]);
        if (!b) break;
        y = b[1] + b[3] + 3;
      }
      boites.push([x, y, p.large, p.epais]);
      p.etiquette.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
  }

  // --- La boucle : pleine vitesse quand ça bouge, douze images par seconde au repos ---
  let derniere = 0;
  function rendre(t) {
    const m = performance.now(), dt = Math.min(0.1, (m - derniere) / 1000); derniere = m;
    const finis = vols.filter((v) => m >= v.fin);
    if (finis.length) {
      vols = vols.filter((v) => m < v.fin);
      finis.forEach((v) => { if (v.vers) { v.vers[v.champ] += v.montant; v.vers.saut = m; ecrire(v.vers); } });
      poserMonnaie(m); sale = true;
    } else if (vols.length) poserMonnaie(m);
    const k = calme ? 1 : 1 - Math.exp(-dt * 4.5);
    vue.pos.lerp(but.pos, k); vue.cible.lerp(but.cible, k); vue.dx += (but.dx - vue.dx) * k; vue.dy += (but.dy - vue.dy) * k;
    camera.position.copy(vue.pos); camera.lookAt(vue.cible);
    const L = conteneur.clientWidth || window.innerWidth;
    camera.setViewOffset(L, cadre.hauteur, vue.dx, vue.dy, L, cadre.hauteur); camera.updateMatrixWorld();
    places.forEach((p) => {
      const s = (m - p.saut) / 600, joie = fete && fete.some((x) => meme(x, p.nom));
      const saut = joie && !calme ? Math.abs(Math.sin(m / 260)) * 0.32 : s < 1 ? Math.sin(s * Math.PI) * 0.22 : 0;
      p.corps.position.y = p.base + saut + (calme || !p.present ? 0 : 0.018 * Math.sin(m / 700 + p.phase));
      p.corps.rotation.z = calme ? 0 : 0.035 * Math.sin(m / 1100 + p.phase * 2);
    });
    if (!calme) { centre.children.forEach((o, i) => { o.rotation.y = 0.32 * Math.sin(m / 1500 + i); }); animerFetes(t / 1000); }
    if (!leger && fete) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    if (sale || m < bouge || vols.length) { etiqueter(); sale = false; }
  }
  function boucle(t) {
    if (ferme) return;
    demander(boucle);
    if (!cadre || document.hidden) return;
    const vif = sale || vols.length || fete || performance.now() < bouge;
    if (!vif && (calme || performance.now() - derniere < 80)) return;
    rendre(t);
  }
  function taille() {
    const L = conteneur.clientWidth || window.innerWidth;
    renderer.setSize(L, cadre.hauteur); camera.aspect = L / cadre.hauteur;
    viser();
  }
  const redresser = () => { if (cadre) taille(); };
  window.addEventListener('resize', redresser);
  demander(boucle);

  return {
    etat({ joueurs, moi, jeux = [], choisit = [], jeton = 1 }) {
      valeur = jeton;
      asseoir(joueurs, moi);
      ['pieces', 'etoiles'].forEach((champ) => {
        const avant = new Map(), apres = new Map();
        joueurs.forEach((j) => {
          const p = places.get(j.nom), v = Math.max(0, Math.round(j[champ] || 0));
          if (p[champ] === null || calme) p[champ] = p.vrai[champ] = v;
          // « vrai » : le compte du serveur ; p[champ] : ce qu'on voit, tant que des pièces sont en chemin.
          avant.set(p, p.vrai[champ]); apres.set(p, v); p.vrai[champ] = v;
        });
        transferer(champ, avant, apres);
      });
      joueurs.forEach((j) => {
        const p = places.get(j.nom);
        p.pret = !!j.pret; p.present = j.present !== false;
        p.corps.visible = p.present;
        p.etiquette.classList.toggle('absent', !p.present);
        p.etiquette.classList.toggle('actif', choisit.some((x) => meme(x, j.nom)));
        ecrire(p);
      });
      poserJeux(jeux);
      poserMonnaie(performance.now());
      sale = true;
      viser();
    },
    cadrer(c, r = 'table') {
      conteneur.hidden = !c;
      if (c && cadre && ['hauteur', 'haut', 'bas'].every((k) => c[k] === cadre[k]) && r === regard) return;
      const neuf = !cadre || !c || cadre.hauteur !== c.hauteur;
      cadre = c; regard = r;
      if (!c) return;
      conteneur.style.height = c.hauteur + 'px';
      if (neuf) { vue.pret = false; taille(); } else viser();
    },
    feter(liste) { fete = liste || null; sale = true; },
    rendre,          // une image tout de suite (essais)
    fermer() {
      ferme = true;
      window.removeEventListener('resize', redresser);
      renderer.dispose(); renderer.forceContextLoss();
      conteneur.replaceChildren();
    },
  };
}
