// =====================================================================
// Thème « Trois comptoirs » (La Guerre des comptoirs) : une grande salle de
// bar vue de haut, trois comptoirs parallèles que les deux joueurs se
// disputent carte par carte. Chaque comptoir a son bois, sa couleur et son
// enseigne ; au fond, le mur de bouteilles.
// Repère : le dessus des comptoirs est à y = 0, le sol à y = -1. Mon bout
// des comptoirs est en +z, celui de l'adversaire en -z.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de bouteilles.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { aleatoire, texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x1c1230;
export const LUMIERE = { echelle: 2.7, chaud: 0xffdcae, ambiance: 0xa89ad8, rebond: 0x6a3a3a, force: 0.85, fond: 1.05 };
export const COLONNES = [-1.24, 0, 1.24];
export const COMPTOIR = { l: 1.14, p: 4.3 };
export const TEINTES = [0xe2574a, 0x2f9e8f, 0xe0a02c];
export const CARTE = { l: 0.5, h: 0.68 };
// Où se pose la k-ième carte d'un bar (deux par deux, en partant du milieu). cote : 1 devant moi, -1 en face.
export const place = (bar, k, cote) => [COLONNES[bar] + (k % 2 ? 0.265 : -0.265), 0.03, cote * (0.94 + Math.floor(k / 2) * 0.73)];

export function preparerAmbianceComptoirs(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorComptoirs(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group(), alea = aleatoire(12);
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };
  const noyer = mat(0x5a3020, { roughness: 0.45 }), laiton = mat(0xe2ae48, { roughness: 0.32, metalness: 0.25 }), ivoire = mat(0xf3e6cc, { roughness: 0.6 });

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mate(0xffffff, { map: texture(planches('#5b3f5e', { nb: 7, graine: 8, usure: 0.04 }), 512, 512, [7, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1; sol.receiveShadow = true; sol.renderOrder = 2;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), mate(0x3b2a5e));
  mur.position.set(0, 2.6, -4.6);
  decor.add(sol, mur);

  // Les trois comptoirs : un caisson de couleur, un plateau de bois épais, un repose-pied en laiton.
  COLONNES.forEach((x, b) => {
    poser(boite(COMPTOIR.l - 0.14, 0.86, COMPTOIR.p - 0.14, 0.06), mat(TEINTES[b], { roughness: 0.55 }), x, -0.57, 0);
    poser(boite(COMPTOIR.l - 0.02, 0.05, COMPTOIR.p - 0.02, 0.02), laiton, x, -0.15, 0);
    const plateau = new THREE.Mesh(boite(COMPTOIR.l, 0.14, COMPTOIR.p, 0.06), mat(0xffffff, { map: texture(veinage(['#9a5b38', '#7d4a34', '#a8713c'][b], 5 + b), 256, 512), roughness: 0.42 }));
    plateau.position.set(x, -0.07, 0); plateau.castShadow = plateau.receiveShadow = true;
    decor.add(plateau);
    // Les huit places, marquées dans le bois, et la bande de couleur au milieu.
    for (const cote of [1, -1]) for (let k = 0; k < 4; k++) {
      const [px, , pz] = place(b, k, cote);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CARTE.l, CARTE.h), MARQUE);
      m.rotation.x = -Math.PI / 2; m.position.set(px, 0.004, pz); decor.add(m);
    }
    const bande = new THREE.Mesh(new THREE.PlaneGeometry(COMPTOIR.l - 0.06, 1.06), mat(new THREE.Color(TEINTES[b]).multiplyScalar(0.55), { roughness: 0.7 }));
    bande.rotation.x = -Math.PI / 2; bande.position.set(x, 0.005, 0); bande.receiveShadow = true; decor.add(bande);
  });
  // Des tabourets de chaque côté de la salle.
  for (const c of [-1, 1]) for (const z of leger ? [0.2] : [-1.4, 0.2, 1.7]) {
    poser(new THREE.CylinderGeometry(0.27, 0.25, 0.12, 24), mat(0xc23a4a, { roughness: 0.6 }), c * 3.05, -0.38, z);
    poser(new THREE.CylinderGeometry(0.045, 0.06, 0.55, 12), laiton, c * 3.05, -0.7, z);
    poser(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 24), noyer, c * 3.05, -0.97, z);
  }
  // Le mur de bouteilles.
  poser(boite(12, 0.9, 0.7, 0.08), noyer, 0, -0.55, -4.1);
  const verres = [0x3f9b52, 0xc8792a, 0x7a2f8f, 0xd9c04a, 0x2f7fb8, 0xb03a48].map(c => mat(c, { roughness: 0.2 }));
  const forme = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.11, 0.03], [0.11, 0.3], [0.04, 0.42], [0.04, 0.56], [0, 0.56]].map(([a, h]) => new THREE.Vector2(a, h)), 14);
  for (let e = 0; e < (leger ? 1 : 2); e++) {
    poser(boite(9.6, 0.08, 0.42, 0.03), ivoire, 0, 0.45 + e * 0.95, -4.35);
    for (let k = 0; k < 26; k++) poser(forme, verres[Math.floor(alea() * verres.length)], -4.5 + k * 0.36 + (alea() - 0.5) * 0.1, 0.49 + e * 0.95, -4.35).scale.setScalar(0.85 + alea() * 0.35);
  }
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  // Trois tubes de néon, un par comptoir.
  COLONNES.forEach((x, b) => {
    const n = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(TEINTES[b]).lerp(new THREE.Color(0xffffff), 0.35), toneMapped: false }));
    n.position.set(x * 2.1, 2.7, -4.4); decor.add(n);
  });
  scene.add(decor);
  return decor;
}
const MARQUE = new THREE.MeshBasicMaterial({ map: texture((x, L, H) => {
  x.strokeStyle = 'rgba(255,240,210,.55)'; x.lineWidth = 6; x.setLineDash([18, 12]);
  x.beginPath(); x.roundRect(8, 8, L - 16, H - 16, 16); x.stroke();
}, 128, 176), transparent: true, depthWrite: false });

// ---------------------------------------------------------------------
// Les cartes : un carton épais, la face dessinée, le dos commun.
// ---------------------------------------------------------------------
export const GENRES = { rien: '#8fa3b8', arrivee: '#ff9a4d', permanent: '#5fcf8a', tour: '#c08cf0' };
const L = 200, H = 272;
export function dessinerCarte(x, fiche, force, bonus) {
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(0, 0, L, H, 20); x.fill();
  x.fillStyle = GENRES[fiche.quand]; x.beginPath(); x.roundRect(10, 10, L - 20, H - 88, 14); x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '104px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.fillStyle = '#161413';
  x.fillText(fiche.icone, L / 2 + 8, 108);
  x.fillStyle = '#161413'; x.beginPath(); x.arc(36, 36, 30, 0, 7); x.fill();
  x.fillStyle = '#ffcf24'; x.font = "700 44px 'League Gothic', 'Arial Narrow', Impact, sans-serif"; x.fillText(fiche.cout, 36, 39);
  // La force : verte quand elle a monté, rouge quand elle a baissé.
  x.fillStyle = bonus > 0 ? '#0f7a3c' : bonus < 0 ? '#c8281a' : '#161413';
  x.font = "700 82px 'League Gothic', 'Arial Narrow', Impact, sans-serif"; x.fillText(force, L / 2, H - 37);
}
function dessinerDos(x) {
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(0, 0, L, H, 20); x.fill();
  x.fillStyle = '#c23a4a'; x.beginPath(); x.roundRect(12, 12, L - 24, H - 24, 14); x.fill();
  x.strokeStyle = 'rgba(255,250,240,.35)'; x.lineWidth = 5;
  for (let k = -H; k < L; k += 34) { x.beginPath(); x.moveTo(k, H - 14); x.lineTo(k + H, 14); x.stroke(); }
  x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(L / 2, H / 2, 50, 0, 7); x.fill();
  x.font = '60px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#161413';
  x.fillText('🍺', L / 2, H / 2 + 4);
}
const FACES = new Map();
let GEO = null, PLAN = null, CHANT = null, DOS = null;
// Sans lumière : les couleurs restent franches et la force se lit sous n'importe quel éclairage.
const face = (dessiner) => new THREE.MeshBasicMaterial({ map: texture(dessiner, L, H), transparent: true, toneMapped: false, fog: false });
function matFace(fiche, force, bonus) {
  const cle = fiche.id + '|' + force + '|' + Math.sign(bonus);
  if (!FACES.has(cle)) FACES.set(cle, face((x) => dessinerCarte(x, fiche, force, bonus)));
  return FACES.get(cle);
}
// userData.montrer(fiche, force, bonus) : change la face. Retournée (rotation.z = π), on voit le dos.
export function carte() {
  if (!GEO) {
    GEO = boite(CARTE.l, 0.022, CARTE.h, 0.01);
    PLAN = new THREE.PlaneGeometry(CARTE.l, CARTE.h);
    CHANT = mat(0xeadfc6); DOS = face(dessinerDos);
  }
  const g = new THREE.Group(), corps = new THREE.Group();
  const bloc = new THREE.Mesh(GEO, CHANT), dessus = new THREE.Mesh(PLAN, DOS), dessous = new THREE.Mesh(PLAN, DOS);
  bloc.scale.set(0.97, 1, 0.97); bloc.castShadow = true;
  dessus.rotation.x = -Math.PI / 2; dessus.position.y = 0.0125;
  dessous.rotation.x = Math.PI / 2; dessous.rotation.z = Math.PI; dessous.position.y = -0.0125;
  corps.add(bloc, dessus, dessous);
  corps.position.y = 0.012;
  g.add(ombreContact(0.36, 0.35), corps);
  g.userData.corps = corps;
  g.userData.montrer = (fiche, force, bonus = 0) => { dessus.material = fiche ? matFace(fiche, force, bonus) : DOS; };
  return g;
}
