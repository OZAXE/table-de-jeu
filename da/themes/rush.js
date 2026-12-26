// =====================================================================
// Thème « Le coup de feu » : derrière le comptoir un soir de match. Carreaux
// de métro crème, briques tomate, étagères de bouteilles, enseigne au néon, et
// trois lampes au-dessus du passe : une par vie du bar, qui s'éteint quand il
// en perd une. Les pintes des joueurs sont alignées sur le comptoir, chacune
// sous le bon de sa commande.
// Repère : le dessus du comptoir est à y = 0, les joueurs vers +z.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de bouteilles.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { ambiance, coudre, mat, mate, planches, texture } from './outils.js';

export const FOND = 0x35130f;
export const LUMIERE = { echelle: 2.6, chaud: 0xffd9a0, ambiance: 0xd8a08a, rebond: 0x7a3a22, force: 0.85, fond: 1.05 };
const LAITON = { roughness: 0.3, metalness: 0.25 };
const tour = (points, segments = 24) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), segments);

export function preparerAmbianceRush(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

function carreaux(x, L, H) {
  x.fillStyle = '#d9c7a4'; x.fillRect(0, 0, L, H);
  const l = L / 4, h = H / 4;
  for (let r = 0; r < 4; r++) for (let c = -1; c < 5; c++) {
    x.fillStyle = (r + c) % 3 ? '#fbf1dc' : '#f3e4c6';
    x.fillRect(c * l + (r % 2 ? l / 2 : 0) + 2, r * h + 2, l - 4, h - 4);
  }
}
function briques(x, L, H) {
  x.fillStyle = '#6e2a1e'; x.fillRect(0, 0, L, H);
  const l = L / 4, h = H / 6, tons = ['#b8452f', '#a83c2a', '#c4513a', '#ad4230'];
  for (let r = 0; r < 6; r++) for (let c = -1; c < 5; c++) {
    x.fillStyle = tons[(r * 3 + c * 5 + 20) % 4];
    x.fillRect(c * l + (r % 2 ? l / 2 : 0) + 2, r * h + 2, l - 4, h - 4);
  }
}

// Une bouteille : épaules rondes, bouchon doré, étiquette crème.
const FORMES = [
  [[0, 0], [0.09, 0], [0.1, 0.02], [0.1, 0.3], [0.035, 0.42], [0.035, 0.54], [0, 0.54]],
  [[0, 0], [0.12, 0], [0.13, 0.02], [0.13, 0.2], [0.04, 0.3], [0.04, 0.4], [0, 0.4]],
  [[0, 0], [0.075, 0], [0.085, 0.02], [0.085, 0.36], [0.03, 0.46], [0.03, 0.6], [0, 0.6]],
];
const TONS = [0x2f7d4a, 0xe0a02c, 0xc23a2a, 0x3b78c4, 0xf0e2c0, 0x8a4fc0, 0xe07a2c, 0x2a9a94];

export function creerDecorRush(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const laiton = mat(0xe2ae48, LAITON), bois = mat(0x8a4a26, { roughness: 0.6 }), creme = mat(0xfbf3e2, { roughness: 0.6 });
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };

  const mur = new THREE.Mesh(new THREE.PlaneGeometry(24, 7), mate(0xffffff, { map: texture(briques, 256, 256, [12, 5]) }));
  mur.position.set(0, 3.9, -1.75);
  const metro = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.4), mate(0xffffff, { map: texture(carreaux, 256, 256, [14, 2.6]) }));
  metro.position.set(0, 0.5, -1.72);
  decor.add(mur, metro);
  poser(boite(24, 0.1, 0.14, 0.04), laiton, 0, 1.72, -1.68);

  // Le comptoir : plateau de bois verni, chant de laiton, façade.
  const plateau = new THREE.Mesh(boite(24, 0.16, 3.2, 0.07), mat(0xffffff, { map: texture(planches('#b56a34', { nb: 7, graine: 5, usure: 0.08 }), 512, 256, [3, 1]), roughness: 0.42 }));
  plateau.position.set(0, -0.08, 0.35); plateau.receiveShadow = true;
  decor.add(plateau);
  poser(boite(24, 0.07, 0.07, 0.03), laiton, 0, -0.06, 1.97);
  poser(boite(24, 2.4, 0.2, 0.05), bois, 0, -1.4, 1.75);

  // Deux étagères de bouteilles, de chaque côté de l'enseigne et sous elle.
  const verres = TONS.map((t) => mat(t, { roughness: 0.25 }));
  const formes = FORMES.map((f) => tour(f, leger ? 12 : 24));
  const bouchon = new THREE.CylinderGeometry(0.042, 0.042, 0.07, 12), etiquette = new THREE.CylinderGeometry(0.104, 0.104, 0.13, 16, 1, true);
  const etagere = (y, x0, x1, pas, graine) => {
    poser(boite(x1 - x0 + 0.3, 0.07, 0.44, 0.03), bois, (x0 + x1) / 2, y, -1.46);
    for (let x = x0, k = graine; x <= x1 + 0.001; x += pas, k++) {
      const f = k % 3, b = poser(formes[f], verres[(k * 5 + graine) % 8], x, y + 0.035, -1.44);
      b.scale.setScalar(0.92);
      poser(bouchon, laiton, x, y + 0.035 + [0.54, 0.4, 0.6][f] * 0.92, -1.44);
      if (!leger && f === 0) poser(etiquette, creme, x, y + 0.19, -1.44).scale.setScalar(0.95);
    }
  };
  const pas = leger ? 0.56 : 0.34;
  etagere(0.62, -4.2, 4.2, pas, 1);
  etagere(1.86, -4.2, -1.75, pas, 4);
  etagere(1.86, 1.75, 4.2, pas, 2);
  // Le rail où pendent les bons.
  poser(new THREE.CylinderGeometry(0.03, 0.03, 9, 12).rotateZ(Math.PI / 2), laiton, 0, 0.5, -1.2);
  for (let k = -9; k <= 9; k++) {
    const h = 0.26 + ((k * 7 + 70) % 5) * 0.03, p = poser(new THREE.PlaneGeometry(0.2, h), creme, k * 0.44 + 0.1, 0.48 - h / 2, -1.16);
    p.rotation.z = ((k * 13) % 5) * 0.02;
  }

  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.castShadow = !leger; m.receiveShadow = true;
    decor.add(m);
  });
  scene.add(decor);
  return decor;
}

// L'enseigne au néon. userData.regler(force) : 0 éteinte, 1 allumée.
export function enseigne() {
  const dessiner = (x, L, H) => {
    x.clearRect(0, 0, L, H);
    x.font = `400 ${H * 0.72}px 'League Gothic', Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.shadowColor = '#ff7a3a'; x.shadowBlur = H * 0.16; x.strokeStyle = '#ff9a5a'; x.lineWidth = H * 0.045;
    x.strokeText('COUP DE FEU', L / 2, H * 0.54, L * 0.9); x.strokeText('COUP DE FEU', L / 2, H * 0.54, L * 0.9);
    x.shadowBlur = 0; x.fillStyle = '#fff1d0'; x.fillText('COUP DE FEU', L / 2, H * 0.54, L * 0.9);
  };
  const m = new THREE.MeshBasicMaterial({ transparent: true, fog: false, toneMapped: false, map: texture(dessiner, 768, 224) });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.846), m);
  g.position.set(0, 2.24, -1.6);
  g.userData.regler = (f) => m.color.setScalar(0.18 + 0.82 * f);
  // La police du site arrive parfois après la page.
  g.userData.redessiner = () => { dessiner(m.map.image.getContext('2d'), 768, 224); m.map.needsUpdate = true; };
  return g;
}

// Une lampe du passe : abat-jour émaillé rouge et ampoule. userData.allumer(vrai ou faux), userData.regler(k) à chaque image.
export function lampe(x) {
  const g = new THREE.Group();
  const email = mat(0xe2483a, { roughness: 0.35, side: THREE.DoubleSide }), verre = new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false });
  const abat = new THREE.Mesh(tour([[0.06, 0.24], [0.1, 0.2], [0.27, 0.02], [0.29, 0]], 32), email);
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 8), mat(0x2a1a16));
  fil.position.y = 1.42;
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), verre);
  ampoule.position.y = 0.03;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: texture((c, L) => {
    const d = c.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2);
    d.addColorStop(0, 'rgba(255,214,130,.7)'); d.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = d; c.fillRect(0, 0, L, L);
  }, 128) }));
  halo.scale.setScalar(1.1);
  g.add(abat, fil, ampoule, halo);
  g.position.set(x, 1.5, -0.55);
  let but = 1, f = 1;
  g.userData.allumer = (oui) => { but = oui ? 1 : 0; };
  g.userData.regler = (k, scintille = 1) => {
    f += (but - f) * k;
    verre.color.setRGB(0.2 + 0.8 * f * scintille, 0.17 + 0.74 * f * scintille, 0.15 + 0.5 * f * scintille);
    halo.material.opacity = f * scintille;
  };
  return g;
}

// La sonnette du comptoir.
export function sonnette() {
  const g = new THREE.Group(), laiton = mat(0xf0c25a, LAITON), socle = mat(0x2a1a16, { roughness: 0.5 });
  const ajoute = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); return o; };
  ajoute(new THREE.CylinderGeometry(0.17, 0.18, 0.04, 28), socle, 0.02);
  ajoute(new THREE.SphereGeometry(0.15, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), laiton, 0.05);
  ajoute(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10), laiton, 0.21);
  ajoute(new THREE.SphereGeometry(0.03, 12, 8), laiton, 0.24);
  return g;
}
