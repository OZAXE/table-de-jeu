// =====================================================================
// Les jeux 3D en habit de fêtes : une touche posée sur l'univers du jeu,
// sans changer son décor. Mêmes dates et même réglage que l'accueil
// (commun/fete.js : du 20 décembre au 2 janvier, « Habillage de fêtes »).
// Le reste de l'année, rien n'est créé : aucun coût, aucun changement.
//   - EN_FETE       : vrai pendant les fêtes ; NOUVEL_AN : à partir du 27 décembre ;
//   - coiffer()     : bonnet de Noël, puis chapeau pointu, sur les pintes et les
//                     pions (appelé par da/patte.js, donc dans tous les jeux) ;
//   - guirlande()   : branche de sapin et ampoules le long d'un tracé ;
//   - tourDeTable() : la même, autour d'une table ronde ;
//   - sapin(), cadeaux(), neige() : à placer selon le lieu ;
//   - decorerFetes() : le tout d'un coup, pour les jeux à table ronde.
// Chaque objet tient en un ou deux ordres de dessin. Version légère : ampoules
// fixes, pas de flocons.
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import '../commun/fete.js';

export const EN_FETE = !!(window.Fete && window.Fete.active());
const jour = new Date();
export const NOUVEL_AN = EN_FETE && (jour.getMonth() === 0 || (jour.getMonth() === 11 && jour.getDate() >= 27));

const ROUGE = 0xd8342c, NEIGE = 0xf7fbff, OR = 0xf3c44d, SAPIN = 0x2f7d54, NUIT = 0x24408a;
const AMPOULES = NOUVEL_AN ? [0xffc94a, 0xfff3d0, 0xffc94a, 0x9adcff] : [0xff5a4a, 0xffc94a, 0x5fd08a, 0x9adcff];   // celles de l'accueil, puis l'or du réveillon
const animes = [];

// --- Petites pièces colorées point par point, réunies en un seul objet ---
const COUL = new THREE.Color();
function teindre(geo, couleur) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) {
    COUL.set(typeof couleur === 'function' ? couleur(p.getX(i), p.getY(i), p.getZ(i), i) : couleur);
    c.set([COUL.r, COUL.g, COUL.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const tour = (points, segments = 24) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
const boule = (r, x, y, z, seg = 12) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).translate(x, y, z);
let matiere = null;
const MAT = () => matiere || (matiere = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));

// --- Le couvre-chef : rayon 1 à la base, une forme par couleur ---
const chapeaux = new Map();
function chapeau(couleur) {
  if (chapeaux.has(couleur)) return chapeaux.get(couleur);
  let geo;
  if (NOUVEL_AN) {
    // Chapeau pointu à spirale, or et couleur, pompon de neige.
    const cone = new THREE.CylinderGeometry(0.03, 0.95, 2.1, 28, 14, true).translate(0, 1.05, 0).toNonIndexed(), p = cone.attributes.position;
    const teinte = [];
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2);
      const k = Math.floor(Math.atan2(z, x) / Math.PI * 1.5 + y * 2.4 + 12) % 2 ? OR : couleur;
      teinte.push(k, k, k);
    }
    geo = mergeGeometries([
      teindre(cone, (x, y, z, i) => teinte[i]),
      teindre(new THREE.TorusGeometry(0.95, 0.12, 8, 28).rotateX(Math.PI / 2).translate(0, 0.06, 0), OR),
      teindre(boule(0.3, 0, 2.15, 0), NEIGE)]);
  } else {
    // Bonnet de Noël : le bout retombe sur le côté.
    const corps = tour([[0.98, 0.1], [0.94, 0.45], [0.78, 0.9], [0.56, 1.3], [0.34, 1.62], [0.14, 1.86], [0, 1.92]], 28), p = corps.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = Math.max(0, y - 0.5) / 1.42;
      p.setX(i, p.getX(i) + 1.15 * k * k);
      p.setY(i, y - 0.55 * k * k * k);
    }
    corps.computeVertexNormals();
    geo = mergeGeometries([
      teindre(corps, couleur),
      teindre(new THREE.TorusGeometry(0.93, 0.24, 12, 32).rotateX(Math.PI / 2).translate(0, 0.14, 0), NEIGE),
      teindre(boule(0.33, 1.22, 1.32, 0, 16), NEIGE)]);
  }
  chapeaux.set(couleur, geo);
  return geo;
}
// couleur : celle du joueur sur un pion, pour qu'on le reconnaisse aussi vu de dessus.
export function coiffer(parent, { y, rayon, couleur = NOUVEL_AN ? NUIT : ROUGE, x = 0, z = 0, penche = 0.16 }) {
  if (!EN_FETE) return null;
  const m = new THREE.Mesh(chapeau(couleur), MAT());
  m.scale.setScalar(rayon);
  m.position.set(x, y, z);
  m.rotation.set(penche * 0.6, 0.5, -penche);
  m.castShadow = true;
  parent.add(m);
  return m;
}

// --- Des ampoules en série, qui s'allument à tour de rôle ---
function ampoules(points, taille, leger) {
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), points.length);
  const m = new THREE.Matrix4(), base = AMPOULES.map(c => new THREE.Color(c)), c = new THREE.Color();
  const allumer = (pas) => {
    points.forEach((p, k) => inst.setColorAt(k, c.copy(base[k % 4]).multiplyScalar((k + pas) % 3 ? 1 : 0.5)));
    inst.instanceColor.needsUpdate = true;
  };
  points.forEach((p, k) => inst.setMatrixAt(k, m.makeScale(taille, taille * 1.25, taille).setPosition(p)));
  allumer(0);
  inst.computeBoundingSphere();
  let dernier = 0;
  if (!leger) animes.push((t) => { const pas = Math.floor(t * 1.4); if (pas !== dernier) allumer(dernier = pas); });
  return inst;
}

// Branche de sapin touffue et ampoules le long d'un tracé (points THREE.Vector3).
export function guirlande(points, { epaisseur = 0.05, ecart = 0.32, ferme = false, leger = false } = {}) {
  const g = new THREE.Group();
  const courbe = new THREE.CatmullRomCurve3(points, ferme), l = courbe.getLength();
  const n = Math.round(l / (epaisseur * (leger ? 1.6 : 1.1)));
  const branche = new THREE.TubeGeometry(courbe, n, epaisseur, 7, ferme), p = branche.attributes.position, axe = new THREE.Vector3(), v = new THREE.Vector3();
  // Épaisseur irrégulière : la branche a l'air touffue sans une aiguille de plus.
  for (let a = 0; a <= n; a++) {
    courbe.getPointAt((a % n === 0 && ferme) ? 0 : a / n, axe);
    for (let k = 0; k < 8; k++) {
      const i = a * 8 + k;
      const e = 0.95 + 0.42 * Math.sin(((a % n) * 7 + (k % 7)) * 12.9898 + (k % 7) * 4.1);
      v.fromBufferAttribute(p, i).sub(axe).multiplyScalar(e).add(axe);
      p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  branche.computeVertexNormals();
  g.add(new THREE.Mesh(branche, new THREE.MeshLambertMaterial({ color: SAPIN })));
  const nb = Math.max(4, Math.round(l / ecart / 4) * 4), pts = [];
  for (let k = 0; k < nb; k++) pts.push(courbe.getPointAt((k + 0.5) / nb).add(new THREE.Vector3(0, -epaisseur * 0.5, 0)));
  if (ferme) { const c = new THREE.Vector3(); points.forEach(q => c.add(q)); c.divideScalar(points.length); pts.forEach(q => { const d = q.clone().sub(c).setY(0).normalize(); q.addScaledVector(d, epaisseur * 1.1); }); }
  g.add(ampoules(pts, epaisseur * 0.95, leger));
  return g;
}
// Le tour d'un plateau rectangulaire (demi-côtés l et h), pour guirlande(…, { ferme: true }).
export function contour(l, h, y = 0) {
  const pts = [], coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  coins.forEach(([x, z], c) => {
    const [x2, z2] = coins[(c + 1) % 4];
    for (let k = 0; k < 10; k++) pts.push(new THREE.Vector3((x + (x2 - x) * k / 10) * l, y, (z + (z2 - z) * k / 10) * h));
  });
  return pts;
}
// Accrochée au chant d'une table ronde (rayon extérieur), en festons.
export function tourDeTable(rayon, { y = -0.08, festons = 12, creux = 0.09, epaisseur = 0.042, leger = false } = {}) {
  const pts = [];
  for (let k = 0; k < festons * 6; k++) {
    const a = k / (festons * 6) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.sin(a) * rayon, y - creux * Math.abs(Math.sin(a * festons / 2)), Math.cos(a) * rayon));
  }
  return guirlande(pts, { epaisseur, ecart: 0.3, ferme: true, leger });
}

// --- Le sapin : étages ronds poudrés de neige, boules, étoile, pot. Hauteur 2,2. ---
export function sapin({ leger = false } = {}) {
  const pieces = [
    teindre(tour([[0, 0], [0.2, 0], [0.24, 0.05], [0.27, 0.26], [0.3, 0.28], [0.3, 0.33], [0, 0.33]]), ROUGE),
    teindre(new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10).translate(0, 0.42, 0), 0x7a4a2a)];
  const boules = [];
  [[0.72, 0.5, 0.72], [0.56, 0.95, 0.62], [0.4, 1.36, 0.52], [0.25, 1.7, 0.4]].forEach(([r, y, h], e) => {
    // Bord en vagues : la neige se pose sur le haut de chaque étage.
    const g = tour([[0, 0.05], [r * 0.7, 0.02], [r, 0], [r * 1.02, 0.05], [r * 0.8, h * 0.32], [r * 0.45, h * 0.7], [0.02, h]], 28);
    pieces.push(teindre(g, (x, yy, z) => yy > h * (0.42 + 0.1 * Math.sin(Math.atan2(z, x) * 5 + e)) && e < 3 ? NEIGE : SAPIN).translate(0, y, 0));
    const n = 8 - e;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + e * 0.6; boules.push(new THREE.Vector3(Math.sin(a) * r * 0.99, y + 0.04, Math.cos(a) * r * 0.99)); }
  });
  const etoile = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = k % 2 ? 0.07 : 0.16; etoile[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  pieces.push(teindre(new THREE.ExtrudeGeometry(etoile, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).translate(0, 2.17, -0.025), OR));
  const g = new THREE.Group();
  const m = new THREE.Mesh(mergeGeometries(pieces.map(simple)), MAT());
  g.add(m, ampoules(boules, 0.058, leger));
  return g;
}
// Mêmes attributs partout, sinon les pièces ne se réunissent pas.
function simple(g) { const s = g.index ? g.toNonIndexed() : g; Object.keys(s.attributes).forEach(a => { if (!/^(position|normal|color)$/.test(a)) s.deleteAttribute(a); }); return s; }

// --- Paquets cadeaux : [x, z, côté, couleur, angle] ---
export function cadeaux(liste = [[0, 0, 0.42, ROUGE, 0.3], [0.45, 0.18, 0.3, NUIT, -0.4], [-0.38, 0.22, 0.26, SAPIN, 0.7]]) {
  const pieces = [];
  liste.forEach(([x, z, c, couleur, angle]) => {
    const h = c * 0.8, ruban = couleur === ROUGE ? OR : NEIGE, l = c * 0.18;
    [teindre(new RoundedBoxGeometry(c, h, c, 2, c * 0.08).translate(0, h / 2, 0), couleur),
      teindre(new THREE.BoxGeometry(l, h * 1.02, c * 1.02).translate(0, h / 2, 0), ruban),
      teindre(new THREE.BoxGeometry(c * 1.02, h * 1.02, l).translate(0, h / 2, 0), ruban),
      teindre(new THREE.TorusGeometry(c * 0.15, c * 0.05, 7, 14).rotateY(0.5).translate(c * 0.14, h * 1.14, 0), ruban),
      teindre(new THREE.TorusGeometry(c * 0.15, c * 0.05, 7, 14).rotateY(-0.5).translate(-c * 0.14, h * 1.14, 0), ruban),
    ].forEach(g => pieces.push(simple(g).rotateY(angle).translate(x, 0, z)));
  });
  return new THREE.Mesh(mergeGeometries(pieces), MAT());
}

// --- Il neige doucement, dans une boîte centrée sur la table (lieux en plein air) ---
export function neige({ largeur = 9, hauteur = 5, bas = -1.2, nombre = 170, taille = 0.075, leger = false } = {}) {
  const g = new THREE.Group();
  if (leger) return g;
  const pos = new Float32Array(nombre * 3), chute = [];
  for (let k = 0; k < nombre; k++) {
    pos.set([(Math.random() - 0.5) * largeur, bas + Math.random() * hauteur, (Math.random() - 0.5) * largeur], k * 3);
    chute.push([0.25 + Math.random() * 0.3, Math.random() * 6.3]);
  }
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), d = x.createRadialGradient(16, 16, 2, 16, 16, 15);
  d.addColorStop(0, '#fff'); d.addColorStop(0.55, 'rgba(255,255,255,.9)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = d; x.fillRect(0, 0, 32, 32);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flocons = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: taille, transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
  flocons.frustumCulled = false;
  let avant = null;
  animes.push((t) => {
    const dt = avant === null ? 0 : Math.min(0.1, t - avant); avant = t;
    for (let k = 0; k < nombre; k++) {
      let y = pos[k * 3 + 1] - chute[k][0] * dt;
      if (y < bas) y += hauteur;
      pos[k * 3 + 1] = y;
      pos[k * 3] += Math.sin(t * 0.8 + chute[k][1]) * 0.12 * dt;
    }
    geo.attributes.position.needsUpdate = true;
  });
  g.add(flocons);
  return g;
}

// --- L'habillage complet d'un jeu à table ronde. sapin : [x, z, échelle] ; cadeaux : [x, z].
// null retire un élément. Rend un groupe, vide hors des fêtes.
export function decorerFetes(scene, { table = 2, y = -0.08, solY = -1.2, arbre = [-2.05, -2.35, 1], paquets = [0.15, -2.75], flocons = false, leger = false } = {}) {
  const g = new THREE.Group();
  if (!EN_FETE) return g;
  g.add(tourDeTable(table + 0.13, { y, leger }));
  if (arbre) { const a = sapin({ leger }); a.position.set(arbre[0], solY, arbre[1]); a.scale.setScalar(arbre[2] || 1); g.add(a); }
  if (paquets) { const c = cadeaux(); c.position.set(paquets[0], solY, paquets[1]); g.add(c); }
  if (flocons) g.add(neige({ leger }));
  scene.add(g);
  return g;
}

// À appeler à chaque image ; ne fait rien hors des fêtes.
export function animerFetes(t) { for (let k = 0; k < animes.length; k++) animes[k](t); }
