// =====================================================================
// Thème « La salle des coffres » (Le Casse) : marbre crème, murs vert
// bouteille, grande porte ronde de laiton entrouverte sur la lumière, et deux
// gyrophares qui s'affolent quand la police approche. Les obstacles se
// dressent en ligne ; au partage, une caisse renversée sert de table.
// Repère : le sol est à y = 0, les pions se tiennent devant, vers +z.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de moulures.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact, pinte, pion, sousBock } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches } from './outils.js';

export const FOND = 0x0e2b2b;
export const LUMIERE = { echelle: 2.7, chaud: 0xffe4b8, ambiance: 0x8fd0c4, rebond: 0x6a4a2a, force: 0.8, fond: 1.0 };
export const TEINTES = { serrure: 0xe9a92c, alarme: 0xe2483a, gardien: 0x3f7fd6, laser: 0xb65ae8 };

const LAITON = { roughness: 0.3, metalness: 0.25 };
const tour = (points, m, segments = 32) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), segments), m);
function piece(g, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }

export function preparerAmbianceCasse(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorCasse(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const laiton = mat(0xe2ae48, LAITON), vert = mat(0x1d5a52, { roughness: 0.6 }), panneau = mat(0x26705f, { roughness: 0.6 });
  const acier = mat(0x9fb0b4, { roughness: 0.35, metalness: 0.2 }), fonce = mat(0x33474c, { roughness: 0.5 });
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };

  // Le sol : grandes dalles crème et sable.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(32, 20), mate(0xffffff, { map: texture((x, L) => {
    x.fillStyle = '#e6d6b4'; x.fillRect(0, 0, L, L);
    x.fillStyle = '#cdb68a'; x.fillRect(0, 0, L / 2, L / 2); x.fillRect(L / 2, L / 2, L / 2, L / 2);
    x.strokeStyle = 'rgba(90,60,30,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, L / 2, L / 2); x.strokeRect(L / 2, L / 2, L / 2, L / 2);
  }, 256, 256, [10, 6.25]) }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.renderOrder = 2;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(32, 11), mate(0x1a4c46));
  mur.position.set(0, 5.4, -2.6);
  decor.add(sol, mur);

  // Soubassement, cimaise, et les coffres du mur de chaque côté.
  poser(boite(28, 0.8, 0.2, 0.06), vert, 0, 0.4, -2.5);
  poser(boite(28, 0.09, 0.3, 0.04), laiton, 0, 0.84, -2.48);
  const rangs = leger ? 2 : 3;
  for (const cote of [-1, 1]) for (let l = 0; l < rangs; l++) for (let c = 0; c < 3; c++) {
    const x = cote * (2.55 + c * 0.86), y = 1.35 + l * 0.72;
    poser(boite(0.76, 0.62, 0.12, 0.05), (l + c) % 2 ? panneau : vert, x, y, -2.52);
    if (!leger) poser(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 20).rotateX(Math.PI / 2), laiton, x + 0.18 * cote, y, -2.43);
  }

  // La porte ronde : le cadre, l'ouverture dorée, le battant ouvert à gauche.
  const dore = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ map: texture((x, L) => {
    const g = x.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(0.55, '#f3b94a'); g.addColorStop(1, '#8a4f16');
    x.fillStyle = g; x.fillRect(0, 0, L, L);
  }, 128) }));
  dore.position.set(0, 1.86, -2.52);
  decor.add(dore);
  poser(new THREE.TorusGeometry(1.58, 0.2, 18, 56), acier, 0, 1.86, -2.46);
  poser(new THREE.TorusGeometry(1.8, 0.07, 12, 56), laiton, 0, 1.86, -2.44);
  for (let k = 0; k < (leger ? 8 : 16); k++) {
    const a = k / (leger ? 8 : 16) * Math.PI * 2;
    poser(new THREE.SphereGeometry(0.055, 12, 8), laiton, Math.cos(a) * 1.58, 1.86 + Math.sin(a) * 1.58, -2.26);
  }
  // Des lingots dans l'ouverture.
  for (let l = 0; l < 3; l++) for (let c = 0; c < 4 - l; c++) poser(boite(0.42, 0.18, 0.2, 0.04), laiton, (c - (3 - l) / 2) * 0.47, 0.74 + l * 0.2, -2.42);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });

  const battant = new THREE.Group();
  piece(battant, new THREE.CylinderGeometry(1.42, 1.42, 0.24, 48).rotateX(Math.PI / 2), acier, 1.42, 0, 0);
  piece(battant, new THREE.CylinderGeometry(1.05, 1.05, 0.08, 48).rotateX(Math.PI / 2), fonce, 1.42, 0, 0.14);
  piece(battant, new THREE.TorusGeometry(0.46, 0.06, 12, 36), laiton, 1.42, 0, 0.32);
  for (let k = 0; k < 3; k++) { const r = piece(battant, new THREE.CylinderGeometry(0.045, 0.045, 1.24, 12), laiton, 1.42, 0, 0.32); r.rotation.z = k * Math.PI / 3; }
  battant.position.set(-1.78, 1.86, -2.3); battant.rotation.y = -1.95;
  coudreGroupe(battant);
  decor.add(battant);
  scene.add(decor);
  return decor;
}
// Un groupe de pièces fixes devient un objet par matériau, sans changer de place.
function coudreGroupe(g) {
  const p = g.position.clone(), r = g.rotation.clone();
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
  const lots = coudre(g);
  g.clear();
  lots.forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.castShadow = m.receiveShadow = true; g.add(m); });
  g.position.copy(p); g.rotation.copy(r);
  return g;
}

// Un gyrophare : regler(force 0..1, t) l'allume.
export function gyrophare(couleur, x) {
  const g = new THREE.Group();
  piece(g, new THREE.CylinderGeometry(0.22, 0.26, 0.14, 24), mat(0x33474c, { roughness: 0.5 }), 0, 0, 0);
  const verre = piece(g, new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(couleur, { roughness: 0.25, emissive: couleur, emissiveIntensity: 0 }), 0, 0.07, 0);
  verre.scale.y = 1.3;
  g.position.set(x, 3.72, -2.35);
  g.userData.regler = (force, t) => { verre.material.emissiveIntensity = force * 3 * Math.max(0, Math.sin(t * (3 + force * 8) + x)); };
  return g;
}

// ---------------------------------------------------------------------
// Les obstacles : environ 1 de large, 1,1 de haut, pied à y = 0.
// ---------------------------------------------------------------------
export function obstacle(type) {
  const g = new THREE.Group(), t = TEINTES[type], teinte = mat(t, { roughness: 0.42 });
  const fonce = mat(0x2a3c44, { roughness: 0.5 }), laiton = mat(0xf0c25a, LAITON), ivoire = mat(0xfbf3e2, { roughness: 0.5 });
  if (type === 'serrure') {
    piece(g, boite(0.92, 0.92, 0.6, 0.1), teinte, 0, 0.54, 0);
    piece(g, boite(0.74, 0.74, 0.08, 0.06), fonce, 0, 0.54, 0.3);
    piece(g, new THREE.CylinderGeometry(0.2, 0.2, 0.09, 32).rotateX(Math.PI / 2), ivoire, -0.08, 0.58, 0.36);
    piece(g, new THREE.CylinderGeometry(0.09, 0.09, 0.14, 24).rotateX(Math.PI / 2), laiton, -0.08, 0.58, 0.41);
    piece(g, boite(0.07, 0.3, 0.09, 0.03), laiton, 0.24, 0.54, 0.38);
    for (const x of [-0.32, 0.32]) piece(g, boite(0.16, 0.1, 0.44, 0.03), fonce, x, 0.05, 0);
  } else if (type === 'alarme') {
    piece(g, new THREE.CylinderGeometry(0.3, 0.34, 0.1, 32), fonce, 0, 0.05, 0);
    piece(g, new THREE.CylinderGeometry(0.075, 0.075, 0.6, 20), laiton, 0, 0.36, 0);
    piece(g, boite(0.62, 0.62, 0.2, 0.08), ivoire, 0, 0.8, 0);
    piece(g, new THREE.SphereGeometry(0.25, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), teinte, 0, 0.82, 0.1);
    piece(g, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 16).rotateX(Math.PI / 2), laiton, 0, 0.82, 0.36);
    for (const x of [-0.15, 0, 0.15]) piece(g, new THREE.SphereGeometry(0.03, 12, 8), fonce, x, 0.55, 0.1);
  } else if (type === 'gardien') {
    const p = pion(t);
    p.scale.setScalar(2.15);
    if (p.children.length > 4) p.remove(p.children[3]);      // la casquette remplace le bonnet des fêtes
    g.add(p);
    piece(g, new THREE.CylinderGeometry(0.29, 0.24, 0.13, 32), fonce, 0, 1.06, 0);
    piece(g, new THREE.CylinderGeometry(0.235, 0.235, 0.07, 32), laiton, 0, 0.98, 0);
    const v = piece(g, new THREE.CylinderGeometry(0.2, 0.22, 0.035, 28, 1, false, -Math.PI / 2, Math.PI), fonce, 0, 0.95, 0.12); v.rotation.x = 0.18;
    for (const x of [-0.08, 0.08]) piece(g, new THREE.SphereGeometry(0.034, 12, 10), fonce, x, 0.85, 0.215);
    const m = piece(g, new THREE.CapsuleGeometry(0.036, 0.15, 6, 12), fonce, 0, 0.755, 0.22); m.rotation.z = Math.PI / 2;
    piece(g, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 5).rotateX(Math.PI / 2), laiton, 0.09, 0.42, 0.175);
  } else {
    for (const x of [-0.42, 0.42]) {
      piece(g, new THREE.CylinderGeometry(0.15, 0.18, 0.1, 28), fonce, x, 0.05, 0);
      piece(g, new THREE.CylinderGeometry(0.085, 0.085, 0.95, 24), teinte, x, 0.56, 0);
      piece(g, new THREE.SphereGeometry(0.115, 20, 14), laiton, x, 1.06, 0);
    }
    const rayon = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.9, toneMapped: false });
    const rayons = [0.28, 0.54, 0.8].map((y, k) => { const r = piece(g, new THREE.CylinderGeometry(0.02, 0.02, 0.86, 8).rotateZ(Math.PI / 2), rayon, 0, y, 0); r.rotation.z = k === 1 ? 0.14 : -0.14; r.castShadow = false; return r; });
    g.userData.rayons = rayons;
  }
  if (type !== 'gardien') { const o = ombreContact(0.62, 0.4); o.position.y = 0.012; g.add(o); }
  return g;
}

// ---------------------------------------------------------------------
// Le butin : environ 0,5 de haut, pied à y = 0.
// ---------------------------------------------------------------------
export function lot(genre) {
  const g = new THREE.Group();
  const or = mat(0xf0c14a, LAITON);
  if (genre === 'bijou') {
    const d = piece(g, new THREE.CylinderGeometry(0.13, 0.22, 0.09, 8), mat(0x5fe0ea, { roughness: 0.12, flatShading: true, emissive: 0x1a8a96, emissiveIntensity: 0.35 }), 0, 0.37, 0);
    piece(g, new THREE.ConeGeometry(0.22, 0.24, 8).rotateX(Math.PI), d.material, 0, 0.205, 0);
    piece(g, new THREE.CylinderGeometry(0.13, 0.17, 0.09, 24), or, 0, 0.045, 0);
  } else if (genre === 'tableau') {
    const cadre = new THREE.Group();
    piece(cadre, boite(0.56, 0.46, 0.07, 0.03), or, 0, 0, 0);
    const toile = piece(cadre, new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshStandardMaterial({ roughness: 0.8, map: texture((x, L, H) => {
      x.fillStyle = '#f6a04c'; x.fillRect(0, 0, L, H); x.fillStyle = '#fbe6a2'; x.beginPath(); x.arc(L * 0.62, H * 0.42, H * 0.2, 0, 7); x.fill();
      x.fillStyle = '#23607a'; x.fillRect(0, H * 0.62, L, H); x.fillStyle = '#133b52'; x.beginPath(); x.moveTo(0, H * 0.7); x.lineTo(L * 0.3, H * 0.35); x.lineTo(L * 0.58, H * 0.7); x.fill();
    }, 128, 98) }), 0, 0, 0.037);
    toile.castShadow = false;
    cadre.position.set(0, 0.26, 0); cadre.rotation.x = -0.16;
    g.add(cadre);
  } else if (genre === 'billets') {
    const vert = mat(0x5fb56a, { roughness: 0.7 }), bande = mat(0xfbf3e2, { roughness: 0.6 });
    [[-0.13, 0.06, 0.05], [0.14, 0.06, -0.04], [0, 0.18, 0], [0.02, 0.3, 0.02]].forEach(([x, y, z], k) => {
      const l = new THREE.Group();
      piece(l, boite(0.26, 0.11, 0.4, 0.02), vert); piece(l, boite(0.27, 0.115, 0.1, 0.01), bande);
      l.position.set(x, y, z); l.rotation.y = k * 0.35 - 0.3; g.add(l);
    });
  } else if (genre === 'vase') {
    g.add(tour([[0, 0], [0.1, 0], [0.11, 0.03], [0.2, 0.16], [0.21, 0.26], [0.12, 0.38], [0.085, 0.43], [0.13, 0.5], [0.1, 0.5], [0.06, 0.43]], mat(0xd9663a, { roughness: 0.45, side: THREE.DoubleSide })));
    const b = piece(g, new THREE.CylinderGeometry(0.212, 0.206, 0.07, 32, 1, true), mat(0x1c3a44, { roughness: 0.5 }), 0, 0.225, 0); b.castShadow = false;
    g.children[0].castShadow = true;
  } else {      // le magot rendu à la fouille : un sac noué
    g.add(tour([[0, 0], [0.18, 0.01], [0.24, 0.12], [0.2, 0.26], [0.09, 0.35], [0.07, 0.38], [0.13, 0.46], [0, 0.44]], mat(0xb98a52, { roughness: 0.85 })));
    g.children[0].castShadow = true;
    piece(g, new THREE.TorusGeometry(0.08, 0.022, 8, 24).rotateX(Math.PI / 2), mat(0xe2483a, { roughness: 0.5 }), 0, 0.37, 0);
  }
  return g;
}

// La caisse renversée du partage : dessus à y = HAUT_CAISSE.
export const HAUT_CAISSE = 0.62;
export function caisse(l, p) {
  const g = new THREE.Group(), bois = mat(0xffffff, { map: texture(planches('#b9824a', { nb: 5, graine: 4, usure: 0.08 }), 512, 256), roughness: 0.7 });
  const montant = mat(0x7a4a26, { roughness: 0.65 }), clou = mat(0xf0c25a, LAITON);
  piece(g, boite(l, HAUT_CAISSE - 0.06, p, 0.05), bois, 0, (HAUT_CAISSE - 0.06) / 2, 0);
  piece(g, boite(l + 0.16, 0.1, p + 0.16, 0.04), bois, 0, HAUT_CAISSE - 0.05, 0);
  for (const x of [-l / 2 + 0.08, l / 2 - 0.08]) { piece(g, boite(0.16, HAUT_CAISSE - 0.12, 0.07, 0.02), montant, x, 0.26, p / 2 + 0.02); piece(g, new THREE.SphereGeometry(0.03, 10, 8), clou, x, 0.42, p / 2 + 0.06); }
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return g;
}

// Un braqueur : la pinte du joueur, masquée, posée sur son sous-bock. userData.pinte : ce qui saute et se remplit.
export function braqueur(couleur) {
  const g = new THREE.Group(), p = pinte(), noir = mat(0x1a1820, { roughness: 0.7, side: THREE.DoubleSide });
  p.position.y = 0.021;
  piece(p, new THREE.CylinderGeometry(0.13, 0.128, 0.078, 32, 1, true), noir, 0, 0.165, 0);
  [-1, 1].forEach((s) => {
    const oeil = piece(p, new THREE.SphereGeometry(0.027, 16, 12), mat(0xffffff, { roughness: 0.4 }), s * 0.045, 0.167, 0.118); oeil.scale.z = 0.6;
    piece(p, new THREE.SphereGeometry(0.012, 10, 8), noir, s * 0.042, 0.165, 0.134);
  });
  g.add(sousBock(couleur), p);
  g.userData.pinte = p;
  return g;
}

// Le gant qui montre un lot : l'index vers le bas, pointe à y = 0.
export function gant(couleur) {
  const g = new THREE.Group(), m = mat(couleur, { roughness: 0.4 });
  piece(g, new THREE.CapsuleGeometry(0.038, 0.13, 6, 14), m, 0, 0.1, 0);
  piece(g, new THREE.SphereGeometry(0.1, 20, 14), m, 0.03, 0.26, 0);
  const pouce = piece(g, new THREE.CapsuleGeometry(0.03, 0.06, 6, 12), m, -0.075, 0.23, 0); pouce.rotation.z = 0.7;
  piece(g, new THREE.CylinderGeometry(0.075, 0.085, 0.09, 20), mat(0xfbf3e2, { roughness: 0.5 }), 0.045, 0.37, 0);
  return g;
}
