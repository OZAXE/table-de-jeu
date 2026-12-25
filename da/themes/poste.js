// =====================================================================
// Thème « Poste-frontière » (Le Poste-frontière) : un col de montagne à la
// tombée du jour. Au fond, la barrière rouge et blanche sous son grand
// panneau ; à gauche la guérite et son comptoir, à droite la cellule. La file
// attend sur la route, devant.
// Repère : la route est à y = 0, la barrière au fond (z < 0), la file devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { mat, mate, lueur, coudre, ambiance } from './outils.js';

export const FOND = 0x2b4a68;
export const GUICHET = { x: -0.1, z: -0.45 };
export const DOUANIER = { x: -1.02, y: 0.2, z: -1.0 };
export const CELLULE = { x: 1.72, z: -1.25 };
export const BARRIERE = -1.8;

export function preparerAmbiancePoste(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x7fa6cc, sol: 0x2a2418, intensite: 0, leger });
}

export function creerDecorPoste(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const creme = mat(0xf6ead0, { roughness: 0.6 }), rouge = mat(0xd8392b, { roughness: 0.45 }), vert = mat(0x2f6a55, { roughness: 0.55 });
  const acier = mat(0x5b6878, { roughness: 0.4, metalness: 0.25 }), bois = mat(0x8a5530, { roughness: 0.55 }), ivoire = mat(0xfbf3e2, { roughness: 0.5 });
  const poser = (geometrie, matiere, x, y, z, groupe = fixe) => { const m = new THREE.Mesh(geometrie, matiere); m.position.set(x, y, z); groupe.add(m); return m; };

  // Le terrain : herbe, route claire et sa ligne, montagnes au loin.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mate(0x4f8a63));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, -0.02, -4); sol.receiveShadow = true; sol.renderOrder = 2;
  const route = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 16), mate(0x9aa0a8));
  route.rotation.x = -Math.PI / 2; route.position.set(0, 0, -3.5); route.receiveShadow = true;
  decor.add(sol, route);
  for (let k = 0; k < 6; k++) poser(boite(0.1, 0.012, 0.55, 0.005), ivoire, 0, 0.004, -7.4 + k * 1.05);
  const mont = mate(0x4a6f92), neige = mate(0xeaf2f8);
  [[-6.5, 5.2, -13, 4.6], [-1.6, 6.6, -15, 5.4], [3.6, 5.6, -13.5, 4.8], [8.4, 6.2, -15, 5.2]].forEach(([x, h, z, r]) => {
    poser(new THREE.ConeGeometry(r, h, 7), mont, x, h / 2 - 0.3, z);
    poser(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), neige, x, h * 0.82 - 0.27, z + 0.02);
  });
  // Sapins ronds le long de la route.
  const aiguilles = mate(0x2c6a4c), tronc = mate(0x6a4427);
  [[-3.3, -2.6, 1.1], [-2.7, -4.6, 1.4], [3.2, -3.2, 1.25], [2.6, -5.4, 1.5], [-3.4, 0.6, 0.9], [3.5, 0.2, 0.95]].forEach(([x, z, e]) => {
    poser(new THREE.CylinderGeometry(0.08 * e, 0.1 * e, 0.4 * e, 8), tronc, x, 0.2 * e, z);
    [[0.62, 0.75, 0.65], [0.48, 0.7, 1.1], [0.32, 0.6, 1.5]].forEach(([r, h, y]) => poser(new THREE.ConeGeometry(r * e, h * e, 16), aiguilles, x, y * e, z));
  });

  // La guérite : murs crème, bande rouge, toit débordant, fenêtre allumée.
  const G = { x: -1.95, z: -1.55 };
  poser(boite(1.2, 1.5, 1.0, 0.06), creme, G.x, 0.75, G.z);
  poser(boite(1.24, 0.2, 1.04, 0.05), rouge, G.x, 0.42, G.z);
  poser(boite(1.5, 0.16, 1.3, 0.08), vert, G.x, 1.56, G.z);
  poser(boite(1.05, 0.14, 0.85, 0.07), vert, G.x, 1.69, G.z);
  poser(boite(0.74, 0.6, 0.06, 0.03), ivoire, G.x + 0.08, 1.0, G.z + 0.5);
  poser(boite(0.6, 0.46, 0.05, 0.02), lueur(0xffd98a, 1.15), G.x + 0.08, 1.0, G.z + 0.52);
  // Le comptoir, son tampon et une pile de passeports.
  poser(boite(0.95, 0.5, 0.42, 0.05), vert, DOUANIER.x, 0.25, DOUANIER.z + 0.42);
  poser(boite(1.05, 0.07, 0.5, 0.035), bois, DOUANIER.x, 0.53, DOUANIER.z + 0.42);
  poser(boite(0.7, 0.2, 0.5, 0.04), bois, DOUANIER.x, 0.1, DOUANIER.z);      // l'estrade du Douanier
  [0, 1, 2].forEach((k) => { poser(boite(0.17, 0.028, 0.23, 0.01), k % 2 ? rouge : mat(0x2f5fb0), DOUANIER.x - 0.32, 0.58 + k * 0.03, DOUANIER.z + 0.42).rotation.y = k * 0.25; });
  const tampon = new THREE.Group();
  poser(new THREE.CylinderGeometry(0.07, 0.075, 0.05, 20), rouge, 0, 0.025, 0, tampon);
  poser(new THREE.CylinderGeometry(0.022, 0.03, 0.13, 12), bois, 0, 0.11, 0, tampon);
  poser(new THREE.SphereGeometry(0.04, 14, 10), bois, 0, 0.18, 0, tampon);
  tampon.position.set(DOUANIER.x + 0.3, 0.565, DOUANIER.z + 0.45);
  tampon.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  decor.add(tampon);

  // La cellule : socle, toit et barreaux ronds.
  const C = CELLULE;
  poser(boite(1.5, 0.1, 1.3, 0.05), acier, C.x, 0.05, C.z);
  poser(boite(1.55, 0.12, 1.35, 0.06), acier, C.x, 1.32, C.z);
  const barreau = new THREE.CylinderGeometry(0.024, 0.024, 1.2, 8);
  for (let k = 0; k < 7; k++) [-1, 1].forEach((s) => poser(barreau, acier, C.x - 0.66 + k * 0.22, 0.68, C.z + s * 0.58));
  for (let k = 1; k < 5; k++) [-1, 1].forEach((s) => poser(barreau, acier, C.x + s * 0.68, 0.68, C.z - 0.58 + k * 0.232));

  // Le portique et son panneau.
  const P = { l: 2.45, h: 0.92, y: 2.36, z: BARRIERE - 0.25 };
  [-1, 1].forEach((s) => poser(new THREE.CylinderGeometry(0.06, 0.07, 2.9, 14), acier, s * 1.36, 1.45, P.z));
  poser(boite(P.l + 0.22, P.h + 0.2, 0.12, 0.06), acier, 0, P.y, P.z);
  // La barrière : un pied et son contrepoids fixes, le bras tourne.
  poser(boite(0.24, 0.72, 0.24, 0.06), rouge, -1.42, 0.36, BARRIERE);
  poser(boite(0.18, 0.62, 0.18, 0.05), acier, 1.42, 0.31, BARRIERE);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger && materiau !== mont && materiau !== neige;
    decor.add(m);
  });
  const bras = new THREE.Group();
  for (let k = 0; k < 8; k++) poser(boite(0.36, 0.11, 0.09, 0.03), k % 2 ? ivoire : rouge, 0.18 + k * 0.35, 0, 0, bras).castShadow = true;
  bras.position.set(-1.42, 0.66, BARRIERE + 0.02);
  decor.add(bras);
  let leve = 0, vise = 0, frappe = 0;

  // Le rond de lumière au guichet.
  const rond = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.5, depthWrite: false }));
  rond.rotation.x = -Math.PI / 2; rond.position.set(GUICHET.x, 0.012, GUICHET.z); rond.visible = false; rond.renderOrder = 3;
  decor.add(rond);

  // Le panneau : un gros mot et une ligne dessous.
  const toile = document.createElement('canvas'); toile.width = 768; toile.height = 288;
  const tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(P.l, P.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }));
  panneau.position.set(0, P.y, P.z + 0.07);
  decor.add(panneau);
  let ecrit = null;
  function afficher(gros, petit = '', fond = '#1f4fa0') {
    const cle = [gros, petit, fond].join('|');
    if (cle === ecrit) return;
    ecrit = cle;
    const x = toile.getContext('2d'), L = toile.width, H = toile.height;
    x.fillStyle = fond; x.fillRect(0, 0, L, H);
    x.strokeStyle = '#fbf3e2'; x.lineWidth = 8; x.strokeRect(14, 14, L - 28, H - 28);
    x.fillStyle = '#fbf3e2'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${gros.length > 14 ? 88 : 122}px Outfit, system-ui, sans-serif`;
    x.fillText(gros, L / 2, petit ? H * 0.4 : H * 0.53, L - 70);
    if (petit) { x.font = '700 52px Outfit, system-ui, sans-serif'; x.fillText(petit, L / 2, H * 0.76, L - 70); }
    tex.needsUpdate = true;
  }
  afficher('Douane', 'Préparez vos papiers');

  scene.add(decor);
  return {
    decor, afficher,
    eclairerGuichet(allume) { rond.visible = allume; },
    barriere(ouverte) { vise = ouverte ? 1 : 0; },
    tamponner() { frappe = 1; },
    animer(t, dt) {
      leve += (vise - leve) * (1 - Math.exp(-dt * 3));
      bras.rotation.z = leve * 1.3;
      frappe = Math.max(0, frappe - dt * 2);
      tampon.position.y = 0.565 + Math.sin(frappe * Math.PI) * 0.28;
    },
  };
}

// La casquette du Douanier, à poser sur un pion de da/patte.js.
export function casquette() {
  const g = new THREE.Group(), bleu = mat(0x1d3d78, { roughness: 0.5 }), noir = mat(0x20242c, { roughness: 0.35 }), or = mat(0xf0b840, { roughness: 0.3 });
  const piece = (geometrie, m, y, z = 0) => { const o = new THREE.Mesh(geometrie, m); o.position.set(0, y, z); o.castShadow = true; g.add(o); return o; };
  piece(new THREE.CylinderGeometry(0.108, 0.1, 0.05, 28), noir, 0.025);
  piece(new THREE.CylinderGeometry(0.142, 0.11, 0.06, 28), bleu, 0.078);
  piece(new THREE.CylinderGeometry(0.095, 0.11, 0.014, 24, 1, false, -Math.PI / 2, Math.PI), noir, 0.008, 0.055);
  piece(new THREE.SphereGeometry(0.024, 12, 8), or, 0.06, 0.112);
  g.position.y = 0.435;
  return g;
}
