// =====================================================================
// Thème « La corbeille » (La Bourse du comptoir) : une salle de marché dans un
// bar. Boiseries bleu nuit, laiton, un grand tableau noir où courent les
// cours, une lampe rouge qui bat quand le krach menace. Sur le comptoir, six
// colonnes de marbre portent les bouteilles : leur hauteur est le prix.
// Repère : le dessus du comptoir est à y = 0, le sol à y = -1,2.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de moulures.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact, pinte, remplir } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x101c33;
export const COMPTOIR = { l: 6.6, p: 2.5 };
export const LUMIERE = { echelle: 2.6, chaud: 0xffe2b4, ambiance: 0x8fb0e6, rebond: 0x5a3a2a, force: 0.85, fond: 1.05 };
// Une couleur par boisson : la colonne, la courbe du tableau et la page.
export const TEINTES = { biere: 0xf5b21e, vin: 0xd2304f, rhum: 0x18b3b8, tequila: 0x62c23c, whisky: 0xf47c20, champagne: 0xf6e6b4 };

export function preparerAmbianceBourse(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorBourse(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const noyer = mat(0xffffff, { map: texture(veinage('#7a4527', 12), 512, 256), roughness: 0.4 });
  const fonce = mat(0x4a2a1a, { roughness: 0.45 }), laiton = mat(0xe2ae48, { roughness: 0.32, metalness: 0.25 });
  const boiserie = mat(0x24447a, { roughness: 0.6 }), panneau = mat(0x2c5190, { roughness: 0.6 });
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), mate(0xffffff, { map: texture(planches('#5e3b26', { nb: 7, graine: 8, usure: 0.05 }), 512, 512, [7, 5]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1.2; sol.receiveShadow = true; sol.renderOrder = 2;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 11), mate(0x1d3a6b));
  mur.position.set(0, 3.6, -3.2);
  decor.add(sol, mur);

  // Le mur : soubassement, cimaise de laiton, deux colonnes rondes de chaque côté du tableau.
  poser(boite(26, 1.4, 0.2, 0.06), boiserie, 0, -0.5, -3.1);
  if (!leger) for (let k = -5; k <= 5; k++) poser(boite(1.7, 0.95, 0.08, 0.05), panneau, k * 2, -0.5, -2.98);
  poser(boite(26, 0.1, 0.3, 0.04), laiton, 0, 0.23, -3.08);
  for (const x of [-3.75, 3.75]) {
    poser(new THREE.CylinderGeometry(0.3, 0.33, 4.6, 28), mat(0xe9dcc0, { roughness: 0.5 }), x, 2.4, -2.95);
    poser(boite(0.95, 0.24, 0.8, 0.07), laiton, x, 0.2, -2.95);
    poser(boite(0.95, 0.24, 0.8, 0.07), laiton, x, 4.75, -2.95);
  }
  poser(boite(8.8, 0.3, 0.7, 0.08), boiserie, 0, 5.0, -2.95);
  // Le cadre du tableau.
  poser(boite(6.1, 3.25, 0.12, 0.08), fonce, 0, 2.55, -3.08);
  poser(boite(5.9, 3.05, 0.14, 0.06), laiton, 0, 2.55, -3.06);

  // Le comptoir : chant épais arrondi, filet de laiton, façade à panneaux.
  poser(boite(COMPTOIR.l - 0.4, 1.0, COMPTOIR.p - 0.5, 0.08), fonce, 0, -0.72, 0);
  for (let k = -2; k <= 2; k++) poser(boite(1.05, 0.66, 0.08, 0.05), boiserie, k * 1.2, -0.72, COMPTOIR.p / 2 - 0.24);
  poser(boite(COMPTOIR.l - 0.2, 0.06, COMPTOIR.p - 0.2, 0.03), laiton, 0, -0.22, 0);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  const plateau = new THREE.Mesh(boite(COMPTOIR.l, 0.2, COMPTOIR.p, 0.1), noyer);
  plateau.position.y = -0.1; plateau.castShadow = plateau.receiveShadow = true;
  decor.add(plateau);
  scene.add(decor);
  return decor;
}

// Le tableau noir des cours. dessiner(boissons, historique, chaleur) le met à jour.
export function tableau() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 2.85), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  o.position.set(0, 2.55, -2.975);
  o.userData.dessiner = (boissons, historique) => {
    const x = c.getContext('2d');
    x.fillStyle = '#13201d'; x.fillRect(0, 0, 1024, 512);
    x.strokeStyle = 'rgba(235,245,238,.13)'; x.lineWidth = 2;
    for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(24, k * 102); x.lineTo(1000, k * 102); x.stroke(); }
    const n = Math.max(6, historique[0].length), haut = Math.max(16, ...historique.flat()) * 1.08;
    boissons.forEach((b, k) => {
      const h = historique[k];
      x.strokeStyle = '#' + TEINTES[b.id].toString(16).padStart(6, '0');
      x.lineWidth = 11; x.lineJoin = x.lineCap = 'round';
      x.beginPath();
      h.forEach((p, i) => { const px = 40 + i * 930 / (n - 1), py = 488 - p / haut * 460; if (i) x.lineTo(px, py); else x.moveTo(px, py); });
      if (h.length === 1) x.lineTo(46, 488 - h[0] / haut * 460);
      x.stroke();
    });
    tex.needsUpdate = true;
  };
  return o;
}

// La lampe d'alarme, au-dessus du tableau.
export function alarme() {
  const g = new THREE.Group();
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 24), mat(0xe2ae48, { roughness: 0.32, metalness: 0.25 }));
  const verre = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a1a1a, { roughness: 0.3, emissive: 0xff2010, emissiveIntensity: 0 }));
  verre.position.y = 0.06;
  g.add(socle, verre);
  g.position.set(0, 4.32, -2.7);
  g.userData.verre = verre.material;
  return g;
}

const tour = (points, m) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 28), m);
function etiquette(g, r, y, h, fond, bande) {
  const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true, -1.1, 2.2), mat(fond, { roughness: 0.7 }));
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, h * 0.3, 28, 1, true, -1.1, 2.2), mat(bande, { roughness: 0.6 }));
  e.position.y = b.position.y = y;
  g.add(e, b);
}
// Une bouteille par boisson, chacune sa silhouette ; pied à y = 0, environ 0,75 de haut.
export function boisson(id) {
  const g = new THREE.Group();
  if (id === 'biere') {
    const p = pinte(); remplir(p, 0.85);
    const b = new THREE.Box3().setFromObject(p), h = b.max.y - b.min.y;
    p.scale.multiplyScalar(0.62 / h); p.position.y = -b.min.y * 0.62 / h;
    g.add(p);
    return g;
  }
  const verre = (c) => mat(c, { roughness: 0.18 });
  if (id === 'vin') {
    g.add(tour([[0, 0], [0.13, 0], [0.14, 0.02], [0.14, 0.42], [0.12, 0.49], [0.05, 0.57], [0.045, 0.76], [0, 0.76]], verre(0x5c1026)));
    g.add(tour([[0, 0.79], [0.055, 0.79], [0.055, 0.63], [0, 0.63]].reverse(), mat(0xd2304f, { roughness: 0.4 })));
    etiquette(g, 0.143, 0.24, 0.22, 0xf7ecd2, 0xd2304f);
  } else if (id === 'rhum') {
    g.add(tour([[0, 0], [0.17, 0], [0.18, 0.02], [0.18, 0.3], [0.15, 0.4], [0.055, 0.46], [0.05, 0.6], [0, 0.6]], verre(0x7a3a14)));
    g.add(tour([[0, 0.7], [0.06, 0.7], [0.06, 0.58], [0, 0.58]].reverse(), mat(0x18b3b8, { roughness: 0.5 })));
    etiquette(g, 0.183, 0.17, 0.18, 0xf7ecd2, 0x18b3b8);
  } else if (id === 'tequila') {
    g.add(tour([[0, 0], [0.12, 0], [0.13, 0.02], [0.11, 0.3], [0.13, 0.42], [0.05, 0.54], [0.045, 0.68], [0, 0.68]], verre(0xd8e8a8)));
    const chapeau = tour([[0, 0.8], [0.06, 0.79], [0.075, 0.7], [0.2, 0.69], [0.21, 0.665], [0, 0.66]].reverse(), mat(0x62c23c, { roughness: 0.7 }));
    g.add(chapeau);
    etiquette(g, 0.126, 0.2, 0.18, 0xffffff, 0x62c23c);
  } else if (id === 'whisky') {
    const corps = new THREE.Mesh(boite(0.3, 0.44, 0.2, 0.04), verre(0xb85a12)); corps.position.y = 0.22;
    const label = new THREE.Mesh(boite(0.22, 0.22, 0.21, 0.01), mat(0xf7ecd2, { roughness: 0.7 })); label.position.y = 0.21;
    const bande = new THREE.Mesh(boite(0.22, 0.06, 0.214, 0.01), mat(0x241c18, { roughness: 0.6 })); bande.position.y = 0.21;
    g.add(corps, label, bande, tour([[0, 0.43], [0.05, 0.43], [0.05, 0.54], [0, 0.54]], verre(0xb85a12)), tour([[0, 0.54], [0.07, 0.54], [0.07, 0.64], [0, 0.64]], mat(0x241c18, { roughness: 0.5 })));
  } else {
    g.add(tour([[0, 0], [0.14, 0], [0.155, 0.02], [0.155, 0.32], [0.13, 0.44], [0.055, 0.56], [0, 0.56]], verre(0x1f5a35)));
    g.add(tour([[0, 0.8], [0.05, 0.79], [0.065, 0.74], [0.05, 0.7], [0.06, 0.54], [0.09, 0.5], [0, 0.5]].reverse(), mat(0xf0c14a, { roughness: 0.3, metalness: 0.2 })));
    etiquette(g, 0.158, 0.2, 0.2, 0xfff6dc, 0xf0c14a);
  }
  return g;
}

// Une colonne de hauteur 1, posée à y = 0 : on règle fut.scale.y. Le chapiteau (haut) porte la bouteille.
const G = {};
export function colonne(couleur) {
  G.fut = G.fut || new THREE.CylinderGeometry(0.25, 0.25, 1, 32).translate(0, 0.5, 0);
  G.haut = G.haut || boite(0.62, 0.08, 0.62, 0.035);
  G.pied = G.pied || boite(0.66, 0.07, 0.66, 0.03);
  const g = new THREE.Group(), teinte = mat(couleur, { roughness: 0.45 }), pierre = mat(0xf4ead6, { roughness: 0.5 });
  const fut = new THREE.Mesh(G.fut, teinte), haut = new THREE.Group(), dalle = new THREE.Mesh(G.haut, pierre), pied = new THREE.Mesh(G.pied, pierre);
  pied.position.y = 0.035; haut.add(dalle);
  const ombre = ombreContact(0.5, 0.35); ombre.position.y = 0.006;
  [fut, dalle, pied].forEach((o) => { o.castShadow = o.receiveShadow = true; });
  g.add(ombre, pied, fut, haut);
  g.userData = { fut, haut };
  return g;
}
