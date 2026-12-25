// =====================================================================
// Thème « École » (Le Petit Bac du comptoir) : la salle de classe d'un bar.
// Tableau vert où la lettre et les catégories s'écrivent à la craie, frise de
// l'alphabet, carte de France, horloge ronde, casiers pleins de bouteilles.
// La table est un grand pupitre de chêne clair, avec une copie par joueur et,
// au milieu, le cube en bois qui donne la lettre.
// Les lumières viennent de da/patte.js.
// =====================================================================
import * as THREE from 'three';
import { boite, pinte } from '../patte.js';
import { aleatoire, texture, mat, grain, ambiance, quandPolices, mate, coudre } from './outils.js';
import { tableRonde } from './table.js';

export const FOND = 0x35554c;
const CRAIE = "'Caveat Brush', 'Comic Sans MS', cursive";
const BOIS = 0xb8743a, BOIS_CLAIR = '#d9a262', LAITON = 0xe0b050;
const quandCraie = (fn) => quandPolices(['48px "Caveat Brush"'], fn);

export function preparerAmbianceEcole(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x9ab8a8, sol: 0x4a3018, intensite: 0, leger });
}

// Lames de bois droites, à peine veinées.
const lames = (base, nb, graine) => (ctx, L, H) => {
  const r = aleatoire(graine), pas = H / nb;
  for (let k = 0; k < nb; k++) {
    ctx.fillStyle = '#' + new THREE.Color(base).multiplyScalar(0.9 + r() * 0.16).getHexString();
    ctx.fillRect(0, k * pas, L, pas + 1);
    ctx.strokeStyle = 'rgba(90,45,12,0.14)'; ctx.lineWidth = 2;
    for (let v = 0; v < 4; v++) {
      const y = (k + 0.15 + r() * 0.7) * pas, a = 1 + r() * 4, o = r() * 6;
      ctx.beginPath(); for (let x = 0; x <= L; x += 16) ctx.lineTo(x, y + Math.sin(x / L * 5 + o) * a); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(80,38,10,0.4)'; ctx.fillRect(0, k * pas - 1.5, L, 3);
  }
};

// --- La table : un pupitre rond, gribouillé au stylo comme tous les pupitres ---
export function creerTableEcole(rayon, { rayonFeutre, leger = false }) {
  const { groupe } = tableRonde(rayon, {
    rayonFeutre, leger,
    plateau: mat(0xa8652f, { roughness: 0.4 }), chant: mat(BOIS, { roughness: 0.35 }),
    tapis: (ctx, L) => {
      lames(BOIS_CLAIR, 9, 21)(ctx, L, L);
      ctx.strokeStyle = 'rgba(40,60,120,0.4)'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round';
      const trace = (x, y, taille, tourne, points) => {
        ctx.save(); ctx.translate(x * L, y * L); ctx.rotate(tourne); ctx.beginPath();
        points.forEach(([a, b], k) => ctx[k ? 'lineTo' : 'moveTo'](a * taille, b * taille)); ctx.stroke(); ctx.restore();
      };
      const etoile = Array.from({ length: 6 }, (_, k) => [Math.sin(k * 4 * Math.PI / 5), -Math.cos(k * 4 * Math.PI / 5)]);
      const chope = [[-0.6, -0.8], [0.5, -0.8], [0.45, 0.8], [-0.5, 0.8], [-0.6, -0.8], [0.5, -0.8], [0.95, -0.5], [0.9, 0.3], [0.48, 0.4]];
      const eclair = [[0.2, -1], [-0.45, 0.1], [0.1, 0.1], [-0.2, 1], [0.5, -0.2], [0, -0.2], [0.2, -1]];
      trace(0.28, 0.3, 34, 0.3, etoile); trace(0.73, 0.33, 40, -0.2, chope); trace(0.3, 0.7, 36, 0.5, eclair); trace(0.7, 0.71, 30, 0.1, etoile);
      ctx.strokeStyle = 'rgba(110,60,20,0.22)'; ctx.lineWidth = 9;
      for (const [x, y] of [[0.41, 0.24], [0.62, 0.78]]) { ctx.beginPath(); ctx.arc(x * L, y * L, 46, 0.4, 6); ctx.stroke(); }
    },
  });
  const fonte = mat(0x37504a, { metalness: 0.4, roughness: 0.5 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 1.1, 14), fonte);
    pied.position.set(x * 0.85, -0.66, z * 0.85); pied.rotation.set(z * 0.1, 0, -x * 0.1);
    groupe.add(pied);
  }
  return groupe;
}

// --- Chaise d'école : tube vert, assise et dossier en contreplaqué ---
let CHAISE = null;
export function creerChaiseEcole(dir, rayon = 2.42, solY = -1.2) {
  if (!CHAISE) {
    const h = 0.72, tube = mat(0x2f8a72, { roughness: 0.35 }), bois = mat(0xd9964f, { roughness: 0.4 }), c = new THREE.Group();
    const piece = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); c.add(o); return o; };
    piece(boite(0.56, 0.06, 0.52, 0.03), bois, 0, h, 0);
    piece(boite(0.56, 0.26, 0.05, 0.025), bois, 0, h + 0.48, 0.27).rotation.x = 0.1;
    for (const x of [-0.24, 0.24]) {
      piece(new THREE.CylinderGeometry(0.026, 0.026, h, 10), tube, x, h / 2, -0.2);
      piece(new THREE.CylinderGeometry(0.026, 0.026, h + 0.6, 10), tube, x, (h + 0.6) / 2, 0.23);
      piece(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 8), tube, x, 0.24, 0.02).rotation.x = Math.PI / 2;
    }
    CHAISE = coudre(c);
  }
  const c = new THREE.Group();
  CHAISE.forEach(({ geometrie, materiau }) => c.add(new THREE.Mesh(geometrie, materiau)));
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}

// --- Le cube de la lettre ---
export function creerCube(cote) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const bois = texture(lames('#f0c98c', 3, 9), 256);
  let courante = null;
  const dessiner = () => {
    const x = c.getContext('2d');
    x.drawImage(bois.image, 0, 0);
    x.lineWidth = 16; x.strokeStyle = '#c8322a'; x.beginPath(); x.roundRect(24, 24, 208, 208, 26); x.stroke();
    x.font = "400 200px 'League Gothic', Impact, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#c8322a'; x.fillText(courante, 128, 140);
    tex.needsUpdate = true;
  };
  const cube = new THREE.Mesh(boite(cote, cote, cote, cote * 0.12, 4), mat(0xffffff, { map: tex, roughness: 0.45 }));
  cube.castShadow = true;
  const ecrire = (lettre) => { if (lettre !== courante) { courante = lettre; dessiner(); } };
  ecrire('?');
  quandPolices(['48px "League Gothic"'], dessiner);
  return { cube, ecrire };
}

// --- La copie d'un joueur : réglure Seyès, marge rouge, une ligne d'encre par case remplie ---
const COPIES = new Map();
function matiereCopie(remplis, finie) {
  const cle = remplis + (finie ? 'f' : '');
  if (!COPIES.has(cle)) {
    COPIES.set(cle, mate(0xffffff, { map: texture((x, L, H) => {
      x.fillStyle = '#fffdf6'; x.fillRect(0, 0, L, H);
      x.lineWidth = 1.5; x.strokeStyle = 'rgba(120,150,210,0.5)';
      for (let y = 20; y < H; y += 13) { x.beginPath(); x.moveTo(0, y); x.lineTo(L, y); x.stroke(); }
      x.strokeStyle = '#e2483a'; x.lineWidth = 3; x.beginPath(); x.moveTo(L * 0.2, 0); x.lineTo(L * 0.2, H); x.stroke();
      x.strokeStyle = '#26438f'; x.lineWidth = 6; x.lineCap = 'round';
      const r = aleatoire(3);
      for (let k = 0; k < remplis; k++) {
        const y = 38 + k * 26, fin = L * (0.55 + r() * 0.35);
        x.beginPath(); for (let a = L * 0.26; a < fin; a += 5) x.lineTo(a, y + Math.sin(a * 0.5 + k) * 4); x.stroke();
      }
      if (finie) { x.strokeStyle = '#1f9a55'; x.lineWidth = 15; x.lineJoin = 'round'; x.beginPath(); x.moveTo(L * 0.38, H * 0.55); x.lineTo(L * 0.55, H * 0.75); x.lineTo(L * 0.88, H * 0.28); x.stroke(); }
    }, 128, 176) }));
  }
  return COPIES.get(cle);
}
export function creerCopie(couleur) {
  const g = new THREE.Group();
  const feuille = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.48), matiereCopie(0, false));
  feuille.rotation.x = -Math.PI / 2; feuille.position.y = 0.016; feuille.receiveShadow = true;
  // Le crayon porte la couleur du joueur.
  const crayon = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), mat(couleur, { roughness: 0.35 }));
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), mat(0xf0c98c)); pointe.position.y = 0.175;
  corps.castShadow = true;
  crayon.add(corps, pointe);
  crayon.rotation.set(-Math.PI / 2, 0, 0.35); crayon.position.set(0.25, 0.035, 0);
  g.add(feuille, crayon);
  g.userData.remplir = (n, finie) => { feuille.material = matiereCopie(Math.max(0, Math.min(5, n)), !!finie); };
  return g;
}

// --- Le décor ---
export function creerDecorEcole(scene, { solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group(), Z = -5.6;
  const poser = (geo, m, x, y, z, parent = fixe) => { const o = new THREE.Mesh(geo, m); o.position.set(x, solY + y, z); parent.add(o); return o; };
  const boisM = mat(BOIS, { roughness: 0.45 });

  // Parquet clair ; les murs crème au-dessus d'un soubassement vert d'eau.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mate(0xffffff, { map: texture(lames('#b9804a', 8, 4), 1024, 1024, [9, 9]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true; sol.renderOrder = 2;
  decor.add(sol);
  const murTex = texture((x, L, H) => {
    grain('#e8d3a0', { intensite: 0.03, graine: 7, nb: 2500 })(x, L, H);
    x.fillStyle = '#3f8f7c'; x.fillRect(0, H * 0.66, L, H * 0.34);
    x.fillStyle = '#b8743a'; x.fillRect(0, H * 0.64, L, H * 0.028); x.fillRect(0, H * 0.965, L, H * 0.035);
  }, 512, 512, [4, 1]);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.5), mate(0xffffff, { map: murTex }));
  mur.position.set(0, solY + 3.75, Z);
  decor.add(mur);
  for (const cote of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(16, 7.5), mur.material);
    lat.rotation.y = -cote * Math.PI / 2; lat.position.set(cote * 8, solY + 3.75, -1);
    decor.add(lat);
  }

  // Le tableau vert : la lettre à gauche, les catégories à droite.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let contenu = { lettre: null, lignes: [], titre: 'Le Petit Bac' };
  const ecrire = () => {
    const x = c.getContext('2d'), L = 1024, H = 512, r = aleatoire(31);
    grain('#22604a', { intensite: 0.05, graine: 12, nb: 5000 })(x, L, H);
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(235,240,225,${0.02 + r() * 0.03})`; x.beginPath(); x.ellipse(r() * L, r() * H, 70 + r() * 120, 20 + r() * 30, r() * 0.6 - 0.3, 0, 7); x.fill(); }
    x.textBaseline = 'middle'; x.fillStyle = '#fffaf0';
    if (!contenu.lignes.length) {
      x.textAlign = 'center'; x.fillStyle = '#ffd75e'; x.font = `150px ${CRAIE}`; x.fillText(contenu.titre, L / 2, 200, L - 80);
      x.fillStyle = '#fffaf0'; x.font = `70px ${CRAIE}`; x.fillText('du comptoir', L / 2, 340);
    } else {
      x.textAlign = 'center'; x.fillStyle = '#ffd75e'; x.font = `330px ${CRAIE}`; x.fillText(contenu.lettre || '?', 170, H / 2 + 10);
      x.strokeStyle = 'rgba(255,250,240,0.6)'; x.lineWidth = 5; x.beginPath(); x.moveTo(335, 50); x.lineTo(332, H - 50); x.stroke();
      x.textAlign = 'left'; x.fillStyle = '#fffaf0'; x.font = `54px ${CRAIE}`;
      contenu.lignes.forEach((t, k) => x.fillText(t, 375, 76 + k * 90, L - 405));
    }
    tex.needsUpdate = true;
  };
  ecrire();
  quandCraie(ecrire);
  const tableau = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), mate(0xffffff, { map: tex }));
  tableau.position.set(0, solY + 3.25, Z + 0.1);
  decor.add(tableau);
  for (const [l, h, x, y] of [[5.8, 0.18, 0, 4.66], [5.8, 0.18, 0, 1.84], [0.18, 3, -2.8, 3.25], [0.18, 3, 2.8, 3.25]]) poser(boite(l, h, 0.18, 0.06), boisM, x, y, Z + 0.12);
  poser(boite(5.2, 0.08, 0.32, 0.03), boisM, 0, 1.76, Z + 0.24);
  [[-1.6, 0xffffff], [-1.35, 0xffd75e], [-1.1, 0xff9fb0]].forEach(([x, coul]) => { poser(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), mat(coul), x, 1.84, Z + 0.28).rotation.z = Math.PI / 2; });
  poser(boite(0.4, 0.12, 0.16, 0.03), mat(0x3a4d8f), 1.5, 1.86, Z + 0.26);

  // La frise de l'alphabet, au-dessus du tableau.
  const frise = texture((x, L, H) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, L, H);
    const pas = L / 26, coul = ['#c8322a', '#2f6fd0', '#1f8a52', '#d9820f'];
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "400 62px 'League Gothic', Impact, sans-serif";
    for (let k = 0; k < 26; k++) { x.fillStyle = coul[k % 4]; x.fillText(String.fromCharCode(65 + k), (k + 0.5) * pas, H / 2 + 4); }
  }, 1536, 88);
  const bande = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 0.54), mate(0xffffff, { map: frise }));
  bande.position.set(0, solY + 5.25, Z + 0.03);
  decor.add(bande);

  // Carte de France : l'hexagone, des étoiles pour les bars.
  const carte = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2), mate(0xffffff, { map: texture((x, L, H) => {
    x.fillStyle = '#a9d5e0'; x.fillRect(0, 0, L, H);
    x.fillStyle = '#f4c95d'; x.strokeStyle = '#7a4a1a'; x.lineWidth = 5; x.lineJoin = 'round';
    x.beginPath(); [[0.5, 0.12], [0.62, 0.2], [0.86, 0.3], [0.8, 0.5], [0.84, 0.76], [0.62, 0.82], [0.56, 0.9], [0.27, 0.82], [0.29, 0.55], [0.08, 0.4], [0.1, 0.33], [0.29, 0.33], [0.31, 0.24], [0.4, 0.26]].forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a * L, b * H)); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#c8322a'; for (const [a, b] of [[0.5, 0.32], [0.36, 0.52], [0.64, 0.64], [0.4, 0.72], [0.7, 0.42]]) { x.beginPath(); x.arc(a * L, b * H, 9, 0, 7); x.fill(); }
  }, 256, 300) }));
  carte.position.set(-4.35, solY + 3.3, Z + 0.06);
  decor.add(carte);
  for (const y of [2.26, 4.34]) poser(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 12), boisM, -4.35, y, Z + 0.08).rotation.z = Math.PI / 2;

  // L'horloge de l'école.
  const cadran = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), mate(0xffffff, { map: texture((x, L) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, L, L); x.translate(L / 2, L / 2); x.strokeStyle = '#241c18'; x.lineCap = 'round';
    for (let k = 0; k < 12; k++) { x.lineWidth = k % 3 ? 5 : 10; x.beginPath(); x.moveTo(0, -L * 0.42); x.lineTo(0, -L * 0.35); x.stroke(); x.rotate(Math.PI / 6); }
    x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(-L * 0.12, -L * 0.18); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L * 0.32); x.stroke();
  }, 256) }));
  cadran.position.set(4.35, solY + 4.15, Z + 0.13);
  decor.add(cadran);
  poser(new THREE.TorusGeometry(0.48, 0.07, 12, 40), mat(0xc8322a, { roughness: 0.35 }), 4.35, 4.15, Z + 0.12);

  // Les casiers : bouteilles et livres rangés ensemble, un globe dessus.
  const casier = (x) => {
    poser(boite(2.5, 0.09, 0.62, 0.03), boisM, x, 1.42, Z + 0.4); poser(boite(2.5, 0.09, 0.6, 0.03), boisM, x, 0.74, Z + 0.4); poser(boite(2.5, 0.12, 0.6, 0.03), boisM, x, 0.08, Z + 0.4);
    for (const d of [-1.2, 0, 1.2]) poser(boite(0.09, 1.4, 0.6, 0.03), boisM, x + d, 0.74, Z + 0.4);
    poser(new THREE.PlaneGeometry(2.4, 1.3), mate(0x7a4a22), x, 0.76, Z + 0.14);
  };
  casier(-4.6); casier(4.6);
  const livres = [0xc8322a, 0x2f6fd0, 0x1f8a52, 0xd9820f, 0x7a4fb0].map(k => mat(k, { roughness: 0.7 }));
  const verres = [0x1f6a34, 0x8a4a12, 0x2a4a7a].map(k => mat(k, { roughness: 0.2 }));
  const r = aleatoire(8);
  [[-5.65, 0.79], [-4.45, 0.13], [3.55, 0.13], [4.75, 0.79]].forEach(([x0, y0]) => { for (let k = 0; k < (leger ? 4 : 6); k++) { const h = 0.36 + r() * 0.16; poser(boite(0.12, h, 0.36, 0.02), livres[Math.floor(r() * 5)], x0 + 0.05 + k * 0.145, y0 + h / 2, Z + 0.42); } });
  [[-4.4, 0.79], [-5.6, 0.14], [4.8, 0.14], [3.6, 0.79]].forEach(([x0, y0]) => { for (let k = 0; k < 4; k++) { const m = verres[(k + Math.floor(x0 + 9)) % 3]; poser(new THREE.CylinderGeometry(0.075, 0.08, 0.32, 14), m, x0 + k * 0.23, y0 + 0.16, Z + 0.42); poser(new THREE.CylinderGeometry(0.028, 0.06, 0.18, 12), m, x0 + k * 0.23, y0 + 0.41, Z + 0.42); } });
  const globe = mat(0x3f9fd0, { roughness: 0.3 });
  poser(new THREE.SphereGeometry(0.33, 28, 20), globe, 5.1, 1.98, Z + 0.4);
  poser(new THREE.TorusGeometry(0.39, 0.025, 8, 40), mat(LAITON, { metalness: 0.6, roughness: 0.3 }), 5.1, 1.98, Z + 0.4).rotation.set(0, 0, 0.4);
  poser(new THREE.CylinderGeometry(0.06, 0.2, 0.16, 20), boisM, 5.1, 1.55, Z + 0.4);
  for (const [x, z, s] of [[0.12, 0.27, 0.11], [-0.12, 0.27, 0.09], [0.02, 0.24, 0.1]]) poser(new THREE.SphereGeometry(s, 12, 8), mat(0x4fae5c), 5.1 + x, 1.98 + (x > 0.05 ? 0.1 : -0.06), Z + 0.4 + z * 0.86);
  for (const x of [-5.2, -4.7]) { const p = pinte(); p.scale.setScalar(1.7); p.position.set(x, solY + 1.46, Z + 0.45); decor.add(p); }

  coudre(fixe).forEach(({ geometrie, materiau }) => decor.add(new THREE.Mesh(geometrie, materiau)));
  scene.add(decor);
  return { decor, ecrireTableau(nouveau) { contenu = Object.assign({ lettre: null, lignes: [], titre: 'Le Petit Bac' }, nouveau); ecrire(); } };
}
