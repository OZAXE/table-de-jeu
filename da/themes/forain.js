// =====================================================================
// Thème « Forain » (Les Épreuves éclair) : le stand de fête foraine du bar.
// Toile rayée jaune et ivoire, enseigne à l'éclair, estrade bordée d'ampoules.
// Chaque joueur est debout sur sa colonne, qui monte avec ses points ; les
// cinq grosses ampoules de la barre sont les épreuves de la manche.
// Repère : le sol est à y = 0, le fond du stand à z < 0, on regarde de face.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, pas d'ampoules qui courent.
// =====================================================================
import * as THREE from 'three';
import { boite, pinte } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches } from './outils.js';

export const FOND = 0x1c6f7a;
export const ESTRADE = { y: 0.34, z: 0, demi: 2.3, avant: 0.62 };      // le dessus, où sont posées les colonnes
const TOILE = { y: 2.72, z: 0.35, demi: 2.62 };
const JAUNE = 0xf7bf2b, IVOIRE = 0xfbf3e2, CORAIL = 0xe8523f, SARCELLE = 0x1f8f99;

export function preparerAmbianceForain(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x8ad6dc, sol: 0x5a3a24, intensite: 0, leger });
}

function formeEclair(t) {
  const s = new THREE.Shape();
  [[0.12, 1], [-0.52, -0.12], [-0.08, -0.12], [-0.24, -1], [0.52, 0.22], [0.06, 0.22], [0.42, 1]].forEach(([x, y], k) => (k ? s.lineTo(x * t, y * t) : s.moveTo(x * t, y * t)));
  s.closePath();
  return s;
}
export function eclair(taille, epaisseur = 0.08) {
  const g = new THREE.ExtrudeGeometry(formeEclair(taille), { depth: epaisseur, bevelEnabled: true, bevelSize: taille * 0.07, bevelThickness: taille * 0.07, bevelSegments: 3 });
  return new THREE.Mesh(g, mat(0xffc91f, { roughness: 0.35, emissive: 0xffa800, emissiveIntensity: 0.35 }));
}

export function creerDecorForain(scene, { leger = false } = {}) {
  const decor = new THREE.Group();
  const corail = mat(CORAIL, { roughness: 0.55 }), ivoire = mat(IVOIRE, { roughness: 0.6 }), jaune = mat(JAUNE, { roughness: 0.55 });
  const or = mat(0xf0b840, { roughness: 0.35, metalness: 0.2 }), sarcelle = mat(0x166b75, { roughness: 0.6 });

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(44, 40), mate(0xffffff, { map: texture(planches('#b9794a', { nb: 7, graine: 4, usure: 0.05 }), 512, 512, [12, 12]) }));
  sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; sol.renderOrder = 2;
  // Le fond : des rayons, comme sur une affiche de foire, qui partent de l'enseigne.
  const rayons = texture((ctx, L, H) => {
    ctx.fillStyle = '#1f8f99'; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = '#2aa6ae';
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(L / 2, H / 2);
      ctx.lineTo(L / 2 + Math.cos(a) * L, H / 2 + Math.sin(a) * L); ctx.lineTo(L / 2 + Math.cos(a + Math.PI / 18) * L, H / 2 + Math.sin(a + Math.PI / 18) * L);
      ctx.fill();
    }
  }, 2048);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), mate(0xffffff, { map: rayons }));
  mur.position.set(0, 2.0, -1.9);
  decor.add(sol, mur);

  const fixe = new THREE.Group();
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };
  // L'estrade, son liseré, une marche devant.
  const E = ESTRADE;
  poser(boite(E.demi * 2, E.y - 0.05, 1.24, 0.08), corail, 0, (E.y - 0.05) / 2, 0);
  poser(boite(E.demi * 2 + 0.14, 0.09, 1.36, 0.045), ivoire, 0, E.y - 0.045, 0);
  // Les deux mâts, à bandes, coiffés d'une boule.
  for (const x of [-1, 1]) {
    for (let k = 0; k < 8; k++) poser(new THREE.CylinderGeometry(0.095, 0.095, 0.36, 20), k % 2 ? ivoire : corail, x * 2.52, 0.18 + k * 0.36, TOILE.z + 0.2);
    poser(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 24), or, x * 2.52, 0.07, TOILE.z + 0.2);
  }
  // La toile rayée : un pan incliné et ses festons.
  const bandes = 10, l = TOILE.demi * 2 / bandes;
  for (let k = 0; k < bandes; k++) {
    const x = -TOILE.demi + (k + 0.5) * l, m = k % 2 ? ivoire : jaune;
    const pan = poser(boite(l * 0.99, 0.06, 1.35, 0.028), m, x, TOILE.y + 0.3, TOILE.z - 0.42);
    pan.rotation.x = 0.42;
    const feston = poser(new THREE.CylinderGeometry(l / 2 * 0.99, l / 2 * 0.99, 0.05, 28, 1, false, -Math.PI / 2, Math.PI), m, x, TOILE.y, TOILE.z + 0.23);
    feston.rotation.x = Math.PI / 2; 
  }
  poser(boite(TOILE.demi * 2 + 0.06, 0.1, 0.1, 0.045), or, 0, TOILE.y + 0.03, TOILE.z + 0.22);
  // L'enseigne : un disque corail, cerclé d'ivoire, derrière l'éclair.
  const disque = poser(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 48), corail, 0, TOILE.y + 0.52, TOILE.z + 0.3); disque.rotation.x = Math.PI / 2;
  poser(new THREE.TorusGeometry(0.5, 0.055, 14, 56), ivoire, 0, TOILE.y + 0.52, TOILE.z + 0.35);
  // De chaque côté du stand : une pyramide de boîtes à dégommer, et une caisse pour la pinte.
  const boiteDe = new THREE.CylinderGeometry(0.14, 0.14, 0.3, 24), teintes = [jaune, ivoire, corail];
  [[-0.31, 0], [0, 0], [0.31, 0], [-0.155, 1], [0.155, 1], [0, 2]].forEach(([x, y], k) => poser(boiteDe, teintes[(k + y) % 3], 3.45 + x, 0.75 + y * 0.31, -0.5));
  poser(boite(1.3, 0.6, 0.7, 0.07), sarcelle, 3.45, 0.3, -0.5);
  poser(boite(1.3, 0.6, 0.7, 0.07), sarcelle, -3.45, 0.3, -0.5);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.castShadow = !leger; m.receiveShadow = true;
    decor.add(m);
  });
  const chope = pinte(); chope.scale.setScalar(2.6); chope.position.set(-3.45, 0.6, -0.45); chope.rotation.y = 0.5;
  const signe = eclair(0.36, 0.07); signe.position.set(0, TOILE.y + 0.52, TOILE.z + 0.38);
  decor.add(chope, signe);

  // Petites ampoules : le tour de l'enseigne et le devant de l'estrade.
  const places = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; places.push([Math.cos(a) * 0.5, TOILE.y + 0.52 + Math.sin(a) * 0.5, TOILE.z + 0.42]); }
  for (let k = 0; k <= 18; k++) places.push([-E.demi + 0.05 + k * (E.demi * 2 - 0.1) / 18, E.y - 0.045, 0.7]);
  const coul = new THREE.Color();
  const petites = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), places.length);
  places.forEach((q, k) => petites.setMatrixAt(k, new THREE.Matrix4().makeTranslation(...q)));
  const courir = (pas) => { places.forEach((_, k) => petites.setColorAt(k, coul.set(0xffeab0).multiplyScalar((k + pas) % 3 ? 0.72 : 1))); petites.instanceColor.needsUpdate = true; };
  courir(0);
  decor.add(petites);

  // La barre des épreuves : une grosse ampoule par épreuve de la manche.
  const grosses = [];
  const douille = new THREE.CylinderGeometry(0.055, 0.07, 0.08, 16), verre = new THREE.SphereGeometry(0.115, 20, 14);
  for (let k = 0; k < 5; k++) {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false });
    const b = new THREE.Mesh(verre, m), d = new THREE.Mesh(douille, or), x = (k - 2) * 0.62;
    d.position.set(x, TOILE.y - 0.3, TOILE.z + 0.05); b.position.set(x, TOILE.y - 0.44, TOILE.z + 0.05);
    decor.add(b, d);
    grosses.push(m);
  }
  const ETEINTE = new THREE.Color(0x8fb9b6), ALLUMEE = new THREE.Color(0xffd95a), FINALE = new THREE.Color(0xff7a5c);
  let faites = 0, enCours = -1, finale = false;
  const eclairerBarre = (k = 1) => grosses.forEach((m, i) => {
    const pleine = finale && i === 4 ? FINALE : ALLUMEE;
    if (i < faites) m.color.copy(pleine);
    else m.color.copy(ETEINTE).lerp(pleine, i === enCours ? k : 0);
  });
  eclairerBarre();

  scene.add(decor);
  let dernier = 0;
  return {
    decor,
    // faites : épreuves finies dans la manche ; enCours : celle qui se joue (ou -1).
    manche(n, c, f) { faites = n; enCours = c; finale = f; eclairerBarre(); },
    animer(t) {
      if (enCours >= 0) eclairerBarre(0.55 + 0.45 * Math.sin(t * 5));
      if (leger) return;
      const pas = Math.floor(t * 2.4);
      if (pas !== dernier) { dernier = pas; courir(pas); }
    },
  };
}

// La colonne d'un joueur : un fût à sa couleur, un socle et un plateau. L'origine est à son pied.
const FUT = new THREE.CylinderGeometry(1, 1, 1, 32).translate(0, 0.5, 0);
const PLATEAU = new THREE.LatheGeometry([[0, 0], [0.96, 0], [1.1, 0.02], [1.14, 0.05], [1.1, 0.08], [0.96, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
export function colonne(couleur, rayon) {
  const g = new THREE.Group();
  const fut = new THREE.Mesh(FUT, mat(couleur, { roughness: 0.45 })), haut = new THREE.Mesh(PLATEAU, mat(IVOIRE, { roughness: 0.45 }));
  haut.scale.set(rayon, 1, rayon);
  fut.castShadow = haut.castShadow = fut.receiveShadow = haut.receiveShadow = true;
  g.add(fut, haut);
  g.userData.hauteur = (h) => { fut.scale.set(rayon * 0.9, h, rayon * 0.9); haut.position.y = h - 0.05; return h + 0.05; };
  g.userData.mener = (oui) => { haut.material.color.set(oui ? 0xffc21a : IVOIRE); };
  g.userData.hauteur(0.2);
  return g;
}
