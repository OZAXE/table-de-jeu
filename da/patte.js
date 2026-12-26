// =====================================================================
// La patte des jeux 3D : ce que tous les jeux ont en commun, quel que soit
// leur univers (bistrot, saloon, salon de coloc...).
//   - eclairer()    : une lampe chaude au-dessus de la table, la pièce autour
//                     dans la couleur du jeu ;
//   - pinte(), sousBock(), chope(), pion(), de() : les mêmes objets partout, ronds et
//                     épais comme des miniatures, à la couleur du joueur ;
//   - prenom()      : la même étiquette de prénom ;
//   - ombreContact(): l'ombre douce qui pose un objet sur la table.
// Le décor, les matières et les couleurs restent à chaque univers (da/themes/).
// =====================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { coiffer } from './fetes3d.js';

export const IVOIRE = '#fbf3e2', ENCRE = '#241c18';
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const matiere = (couleur, o) => new THREE.MeshStandardMaterial(Object.assign({ color: couleur, roughness: 0.5, metalness: 0 }, o));
const tour = (points, segments = 40) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
export const boite = (l, h, p, rayon = 0.05, segments = 3) => new RoundedBoxGeometry(l, h, p, segments, Math.min(rayon, l / 2.01, h / 2.01, p / 2.01));

// ---------------------------------------------------------------------
// Lumière. Tailles en unités du jeu : echelle = rayon de la table.
// chaud : la lampe ; ambiance : la pièce (la teinte de l'univers).
// ---------------------------------------------------------------------
export function eclairer(scene, { echelle = 2, chaud = 0xffdcae, ambiance = 0x5a7a9a, rebond = 0x5a3a24, force = 1, fond = 1, leger = false } = {}) {
  const e = echelle;
  const lampe = new THREE.SpotLight(0xffffff, 6.2 * force, 0, 0.62, 0.75, 0);
  lampe.color.set(chaud);
  lampe.position.set(-e * 0.75, e * 3.1, e * 0.9);
  lampe.target.position.set(0, 0, 0);
  lampe.castShadow = !leger;
  lampe.shadow.mapSize.set(1024, 1024);
  lampe.shadow.camera.near = e * 1.2; lampe.shadow.camera.far = e * 7;
  lampe.shadow.radius = 5; lampe.shadow.bias = -0.0004; lampe.shadow.normalBias = 0.004 * e;
  const piece = new THREE.HemisphereLight(ambiance, rebond, (leger ? 2.4 : 1.9) * fond);
  // Lumière de face, sans ombre : les objets du premier plan ne virent jamais au noir.
  const face = new THREE.DirectionalLight(chaud, 0.55 * fond);
  face.position.set(e * 0.6, e * 1.2, e * 2.4);
  scene.add(lampe, lampe.target, piece, face);
  return { lampe, piece, face };
}

// ---------------------------------------------------------------------
// Ombre de contact
// ---------------------------------------------------------------------
let texOmbre = null;
export function ombreContact(rayon, force = 0.5) {
  if (!texOmbre) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 10, 32, 32, 32);
    g.addColorStop(0, 'rgba(20,8,2,1)'); g.addColorStop(0.55, 'rgba(20,8,2,.55)'); g.addColorStop(1, 'rgba(20,8,2,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    texOmbre = new THREE.CanvasTexture(c);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(rayon * 2, rayon * 2), new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, opacity: force, depthWrite: false }));
  o.rotation.x = -Math.PI / 2; o.position.y = 0.002; o.renderOrder = 1;
  return o;
}

// ---------------------------------------------------------------------
// La pinte : verre épais, bière lumineuse, mousse qui déborde. Hauteur 0,3.
// ---------------------------------------------------------------------
let G = null;
export function pinte() {
  if (!G) {
    const degrade = document.createElement('canvas'); degrade.width = 4; degrade.height = 64;
    const x = degrade.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#ee9400'); g.addColorStop(0.5, '#d06e00'); g.addColorStop(1, '#943f00');
    x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    const t = new THREE.CanvasTexture(degrade); t.colorSpace = THREE.SRGBColorSpace;
    const anse = new THREE.CatmullRomCurve3([[0.105, 0.225], [0.17, 0.23], [0.195, 0.16], [0.17, 0.085], [0.1, 0.075]].map(([a, b]) => new THREE.Vector3(a, b, 0)));
    G = {
      verre: tour([[0, 0], [0.105, 0], [0.12, 0.012], [0.118, 0.05], [0.125, 0.25], [0.122, 0.262], [0.113, 0.262]]),
      biere: tour([[0, 0.022], [0.098, 0.022], [0.104, 0.03], [0.11, 0.235], [0, 0.235]]),
      mousse: tour([[0.112, 0.225], [0.124, 0.238], [0.128, 0.256], [0.116, 0.276], [0.08, 0.288], [0, 0.292]]),
      bulle: new THREE.SphereGeometry(1, 14, 10),
      anse: new THREE.TubeGeometry(anse, 24, 0.017, 10),
      mVerre: matiere(0xeaf6fa, { roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false }),
      mAnse: matiere(0xdfeef2, { roughness: 0.12, transparent: true, opacity: 0.72 }),
      mBiere: matiere(0xffffff, { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.18, roughness: 0.25 }),
      mMousse: matiere(0xfffaee, { roughness: 0.85, emissive: 0xfff0d8, emissiveIntensity: 0.12 }),
    };
  }
  const g = new THREE.Group();
  g.add(ombreContact(0.16, 0.6));
  const biere = new THREE.Mesh(G.biere, G.mBiere), mousse = new THREE.Group();
  biere.castShadow = true;
  mousse.add(new THREE.Mesh(G.mousse, G.mMousse));
  g.add(biere, mousse, new THREE.Mesh(G.anse, G.mAnse), new THREE.Mesh(G.verre, G.mVerre));
  [[0.06, 0.275, 0.04, 0.045], [-0.045, 0.278, 0.05, 0.05], [-0.01, 0.28, -0.055, 0.05]].forEach(([a, b, c, r]) => {
    const bulle = new THREE.Mesh(G.bulle, G.mMousse); bulle.position.set(a, b, c); bulle.scale.set(r, r * 0.8, r); mousse.add(bulle);
  });
  coiffer(mousse, { y: 0.262, rayon: 0.078, x: -0.02 });   // pendant les fêtes seulement
  Object.assign(g.userData, { biere, mousse });
  return g;
}

// Niveau de la pinte, de 0 à 1 (gorgées bues). Il reste toujours un fond de bière, pour la reconnaître
// dès le début ; avec fond: 0 elle peut être vide. rouge : elle rougit en se remplissant.
export function remplir(p, niveau, { fond = 0.35, rouge = false } = {}) {
  const { biere, mousse } = p.userData, k = Math.min(1, Math.max(0, niveau || 0)), h = Math.max(0.001, fond + (1 - fond) * k);
  biere.visible = mousse.visible = h > 0.02;
  biere.scale.y = h; biere.position.y = 0.022 * (1 - h);
  // La mousse descend avec la bière, et rentre dans le verre dès qu'elle ne déborde plus.
  const largeur = 0.89 + 0.11 * Math.max(0, (h - 0.9) / 0.1);
  mousse.position.y = -0.213 * (1 - h); mousse.scale.set(largeur, 1, largeur);
  if (rouge) {
    if (biere.material === G.mBiere) biere.material = G.mBiere.clone();
    biere.material.color.setRGB(1, 1 - 0.6 * k, 1 - 0.5 * k);
  }
}

// Sous-bock épais à la couleur du joueur, bord ivoire. userData.materiaux : ce qui s'allume à son tour.
const GEO_BOCK = tour([[0.215, 0], [0.215, 0.012], [0.2, 0.021], [0, 0.021]], 48), GEO_BORD = tour([[0.2, 0], [0.236, 0], [0.24, 0.006], [0.24, 0.014], [0.234, 0.021], [0.2, 0.021]], 48);
const GEO_CLIC = new THREE.CylinderGeometry(0.34, 0.34, 0.7, 12), MAT_CLIC = new THREE.MeshBasicMaterial({ visible: false });
export function sousBock(couleur) {
  const g = new THREE.Group(), m = matiere(new THREE.Color(couleur).multiplyScalar(0.8), { roughness: 0.7 });
  const disque = new THREE.Mesh(GEO_BOCK, m), bord = new THREE.Mesh(GEO_BORD, matiere(IVOIRE, { roughness: 0.6 }));
  disque.receiveShadow = bord.receiveShadow = true;
  const clic = new THREE.Mesh(GEO_CLIC, MAT_CLIC); clic.position.y = 0.3;
  g.add(disque, bord, clic);
  g.userData.materiaux = [m];
  return g;
}

// ---------------------------------------------------------------------
// Un joueur = sa pinte sur un sous-bock à sa couleur. Même hauteur que le
// pion (environ 0,5) pour se poser aux mêmes endroits. La pinte se remplit
// avec les gorgées bues : userData.boire(n), puis userData.verser(k) à chaque
// image. userData.verre : la pinte seule, pour la pencher sans le sous-bock.
// ---------------------------------------------------------------------
export const VERRE_PLEIN = 12;      // gorgées bues pour une pinte pleine
export function chope(couleur) {
  const g = new THREE.Group(), bock = sousBock(couleur), verre = pinte();
  bock.remove(bock.children[bock.children.length - 1]);   // pas de zone cliquable ici
  bock.scale.setScalar(1.08);
  verre.position.y = 0.023; verre.scale.setScalar(1.45);
  verre.rotation.y = Math.PI;       // l'anse à gauche, la droite reste libre
  g.add(bock, verre);
  g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  g.add(ombreContact(0.3, 0.45));
  let niveau = 0, but = 0;
  remplir(verre, 0);
  Object.assign(g.userData, {
    verre,
    boire(gorgees) { but = Math.min(1, (gorgees || 0) / VERRE_PLEIN); },
    verser(k) {
      if (Math.abs(niveau - but) < 0.002) return;
      niveau += (but - niveau) * Math.min(1, k); remplir(verre, niveau);
    },
  });
  return g;
}

// ---------------------------------------------------------------------
// Le pion : une silhouette ronde, à la couleur du joueur, col ivoire. Hauteur 0,5.
// ---------------------------------------------------------------------
let P = null;
export function pion(couleur) {
  if (!P) P = {
    corps: tour([[0, 0], [0.15, 0], [0.165, 0.02], [0.16, 0.055], [0.12, 0.09], [0.085, 0.17], [0.07, 0.265], [0, 0.265]], 32),
    col: tour([[0, 0.255], [0.09, 0.258], [0.104, 0.275], [0.09, 0.294], [0, 0.296]], 32),
    tete: new THREE.SphereGeometry(0.108, 28, 20),
  };
  const g = new THREE.Group(), m = matiere(couleur, { roughness: 0.28 });
  const corps = new THREE.Mesh(P.corps, m), col = new THREE.Mesh(P.col, matiere(IVOIRE, { roughness: 0.4 })), tete = new THREE.Mesh(P.tete, m);
  tete.position.y = 0.385;
  g.add(corps, col, tete);
  coiffer(g, { y: 0.425, rayon: 0.108, couleur });   // pendant les fêtes seulement
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.add(ombreContact(0.24, 0.5));
  return g;
}

// ---------------------------------------------------------------------
// Le dé : ivoire, coins ronds, points creusés. faces : valeurs dans l'ordre
// des matériaux d'une boîte (+x, -x, +y, -y, +z, -z), nombre ou emoji.
// ---------------------------------------------------------------------
const POINTS = {
  1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.28, 0.23], [0.72, 0.23], [0.28, 0.5], [0.72, 0.5], [0.28, 0.77], [0.72, 0.77]],
};
function faceDe(valeur, fond, encre) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = fond; x.fillRect(0, 0, 128, 128);
  if (typeof valeur === 'number') {
    const r = valeur === 1 ? 17 : 12.5;
    POINTS[valeur].forEach(([a, b]) => {
      const g = x.createLinearGradient(0, b * 128 - r, 0, b * 128 + r);
      g.addColorStop(0, encre); g.addColorStop(1, hex(new THREE.Color(encre).lerp(new THREE.Color('#ffffff'), 0.22)));
      x.fillStyle = g; x.beginPath(); x.arc(a * 128, b * 128, r, 0, Math.PI * 2); x.fill();
    });
  } else { x.font = '78px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = encre; x.fillText(valeur, 64, 70); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function de(faces, cote, { fond = IVOIRE, encre = ENCRE } = {}) {
  const m = new THREE.Mesh(boite(cote, cote, cote, cote * 0.16, 4), faces.map(v => matiere(0xffffff, { map: faceDe(v, fond, encre), roughness: 0.32 })));
  m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------------
// Prénom : pastille sombre, rond à la couleur du joueur ; claire à son tour.
// ---------------------------------------------------------------------
export function prenom(ctx, texte, { actif = false, absent = false, couleur = '#ffffff', accent = '#ffc64a', police = 'Outfit, system-ui, sans-serif' } = {}) {
  const L = ctx.canvas.width, H = ctx.canvas.height, h = H * 0.74, r = h / 2;
  ctx.clearRect(0, 0, L, H);
  ctx.font = `700 ${H * 0.44}px ${police}`;
  const l = Math.min(L - 6, ctx.measureText(texte).width + h * 1.45), x = (L - l) / 2, y = (H - h) / 2;
  ctx.globalAlpha = absent ? 0.45 : 1;
  ctx.fillStyle = actif ? accent : 'rgba(30,22,18,.94)';
  ctx.beginPath(); ctx.roundRect(x, y, l, h, r); ctx.fill();
  ctx.fillStyle = hex(couleur); ctx.beginPath(); ctx.arc(x + r, H / 2, r * 0.56, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = H * 0.035; ctx.strokeStyle = actif ? ENCRE : IVOIRE; ctx.stroke();
  ctx.fillStyle = actif ? ENCRE : IVOIRE; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(texte, x + r * 1.95, H / 2 + H * 0.02, l - r * 2.5);
  ctx.globalAlpha = 1;
}
