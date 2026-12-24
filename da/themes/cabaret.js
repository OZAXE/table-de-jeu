// =====================================================================
// Thème « Cabaret » (Le Mime du comptoir) : la petite scène au fond du bar.
// Rideau rouge, estrade ronde bordée d'ampoules, projecteur sur celui qui
// fait deviner. Devant, le comptoir : la pile de mots entre les deux pintes
// des équipes (une blonde, une brune), qui montent avec les points.
// Repère : le sol est à y = 0, la scène au fond (z < 0), le comptoir devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, rideau moins plissé.
// =====================================================================
import * as THREE from 'three';
import { boite, pinte } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x2a1424;
export const SCENE = { y: 0.3, z: -1.15, rayon: 1.35 };       // l'estrade
export const COMPTOIR = { y: 0.5, z: 1.6, demi: 1.75 };     // dessus du comptoir

export function preparerAmbianceCabaret(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x6a3a5a, sol: 0x140810, intensite: 0, leger });
}

// Un pan de rideau plissé, posé par son bord bas.
function rideau(largeur, hauteur, plis, creux, matiere, leger) {
  const g = new THREE.PlaneGeometry(largeur, hauteur, leger ? plis * 6 : plis * 12, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / largeur + 0.5;
    p.setZ(i, Math.sin(u * plis * Math.PI * 2) * creux * (p.getY(i) > 0 ? 0.6 : 1));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g.translate(0, hauteur / 2, 0), matiere);
  m.receiveShadow = true;
  return m;
}

export function creerDecorCabaret(scene, { leger = false } = {}) {
  const decor = new THREE.Group();
  const bois = mat(0xffffff, { map: texture(veinage('#9a5a2c', 4), 512, 256), roughness: 0.45 });
  const boisFonce = mat(0x6e3a1c, { roughness: 0.5 }), or = mat(0xf0b840, { roughness: 0.35, metalness: 0.2 });

  // La salle : plancher, mur prune, boiserie.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mate(0xffffff, { map: texture(planches('#8a5432', { nb: 7, graine: 8, usure: 0.05 }), 512, 512, [7, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;       // dessiné après le reste : ce qui est caché n'est pas calculé
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), mate(0x7a3560));
  mur.position.set(0, 4.5, -3.6);
  decor.add(sol, mur);

  const fixe = new THREE.Group();
  for (const x of [-1, 1]) {
    // De chaque côté : boiserie arrondie et applique allumée.
    const lambris = new THREE.Mesh(boite(4.4, 1.15, 0.2, 0.08), boisFonce);
    lambris.position.set(x * 5.0, 0.57, -3.45);
    const moulure = new THREE.Mesh(boite(4.4, 0.1, 0.28, 0.05), or);
    moulure.position.set(x * 5.0, 1.18, -3.43);
    fixe.add(lambris, moulure);
    // Colonne du cadre de scène.
    const colonne = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.3, 24), or);
    colonne.position.set(x * 2.45, 1.65, -2.35);
    const boule = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16), or);
    boule.position.set(x * 2.45, 3.4, -2.35);
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.2, 24), boisFonce);
    pied.position.set(x * 2.45, 0.1, -2.35);
    fixe.add(colonne, boule, pied);
  }
  const V = (x, y) => new THREE.Vector2(x, y), R = SCENE.rayon, h = SCENE.y;
  const estrade = new THREE.Mesh(new THREE.LatheGeometry([V(R + 0.1, 0), V(R + 0.1, h - 0.1), V(R + 0.16, h - 0.07), V(R + 0.16, h - 0.02), V(R + 0.1, h), V(R - 0.02, h)], 64), boisFonce);
  estrade.position.z = SCENE.z;
  fixe.add(estrade);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(R, 64), mate(0xffffff, { map: texture(planches('#c98a4e', { nb: 9, vertical: true, graine: 5, usure: 0.03 }), 512) }));
  dessus.rotation.x = -Math.PI / 2; dessus.position.set(0, h, SCENE.z); dessus.receiveShadow = true;
  decor.add(dessus);

  // Le rideau : le fond, deux pans tirés sur les côtés, et la frise à festons.
  const rouge = mat(0xd02a3e, { roughness: 0.75, side: THREE.DoubleSide }), rougeFonce = mat(0xa51a32, { roughness: 0.75, side: THREE.DoubleSide });
  const fond = rideau(5, 3.3, 15, 0.07, rougeFonce, leger); fond.position.set(0, 0, -2.85);
  const g = rideau(1.15, 3.3, 4, 0.1, rouge, leger), d = rideau(1.15, 3.3, 4, 0.1, rouge, leger);
  g.position.set(-1.9, 0, -2.5); d.position.set(1.9, 0, -2.5);
  decor.add(fond, g, d);
  const formes = new THREE.Group();
  for (let k = 0; k < 7; k++) {
    const x = -2.1 + k * 0.7;
    const feston = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24, Math.PI, Math.PI), rouge);
    feston.scale.y = 1.25; feston.position.set(x, 3.0, -2.2);
    const lisere = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 24, Math.PI), or);
    lisere.rotation.z = Math.PI; lisere.scale.y = 1.25; lisere.position.set(x, 3.0, -2.19);
    formes.add(feston, lisere);
  }
  const frise = new THREE.Mesh(boite(5.0, 0.42, 0.2, 0.09), rouge); frise.position.set(0, 3.16, -2.3);
  formes.add(frise);
  coudre(formes).forEach(({ geometrie, materiau }) => decor.add(new THREE.Mesh(geometrie, materiau)));

  // Ampoules : le bord de l'estrade et la frise.
  const places = [];
  for (let k = 0; k <= 16; k++) { const a = -Math.PI / 2 + k / 16 * Math.PI; places.push([Math.sin(a) * (R + 0.17), h - 0.14, SCENE.z + Math.cos(a) * (R + 0.17)]); }
  for (let k = 0; k <= 12; k++) places.push([-2.28 + k * 0.38, 3.2, -2.17]);
  const ampoules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), places.length);
  const coul = new THREE.Color();
  const allumer = (pas) => {
    places.forEach((_, k) => ampoules.setColorAt(k, coul.set(0xffdf9a).multiplyScalar((k + pas) % 2 ? 1 : 0.62)));
    ampoules.instanceColor.needsUpdate = true;
  };
  places.forEach((q, k) => ampoules.setMatrixAt(k, new THREE.Matrix4().makeTranslation(...q)));
  allumer(0);
  decor.add(ampoules);

  // Le comptoir, devant : dessus épais, barre de laiton.
  const c = new THREE.Group(), C = COMPTOIR;
  const plateau = new THREE.Mesh(boite(C.demi * 2, 0.12, 0.72, 0.06), bois); plateau.position.set(0, C.y - 0.06, C.z);
  const corps = new THREE.Mesh(boite(C.demi * 2 - 0.2, C.y - 0.1, 0.5, 0.05), boisFonce); corps.position.set(0, (C.y - 0.1) / 2, C.z);
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, C.demi * 2 - 0.3, 12), or); barre.rotation.z = Math.PI / 2; barre.position.set(0, 0.16, C.z + 0.32);
  plateau.castShadow = plateau.receiveShadow = true;
  c.add(plateau, corps, barre);
  decor.add(c);

  // Le faisceau du projecteur, à la couleur de l'équipe qui joue.
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 3.6, 40, 1, true), new THREE.MeshBasicMaterial({
    color: 0xffe6b0, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cone.position.set(0, h + 1.8, SCENE.z);
  const rond = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.35, depthWrite: false }));
  rond.rotation.x = -Math.PI / 2; rond.position.set(0, h + 0.006, SCENE.z);
  cone.visible = rond.visible = false;
  decor.add(cone, rond);

  scene.add(decor);
  let dernier = 0;
  return {
    decor,
    projecteur(allume, couleur = 0xffe6b0) {
      cone.visible = rond.visible = allume;
      cone.material.color.set(couleur);
    },
    animer(t) {
      if (leger) return;
      const pas = Math.floor(t * 1.6);
      if (pas !== dernier) { dernier = pas; allumer(pas); }
      if (cone.visible) cone.material.opacity = 0.13 + Math.sin(t * 2.2) * 0.025;
    },
  };
}

// La pinte d'une équipe, en grand sur le comptoir : 0 la blonde, 1 la brune.
export function pinteEquipe(equipe) {
  const p = pinte(), { biere, mousse } = p.userData;
  if (equipe === 1) {
    biere.material = biere.material.clone();
    biere.material.color.set(0x6b3a22);
    biere.material.emissiveIntensity = 0.04;
    mousse.traverse(o => { if (o.isMesh && !o.material.vertexColors) { o.material = o.material.clone(); o.material.color.set(0xe9cfa6); } });
  }
  return p;
}

// La pile de mots : des cartes ivoire, un seul bloc. hauteur() : ce qu'il en reste, de 0 à 1.
export function pileDeMots() {
  const g = new THREE.Group();
  const tranche = mat(0xf3e8d2, { roughness: 0.7 });
  const dos = mat(0xffffff, { roughness: 0.6, map: texture((ctx, L, H) => {
    ctx.fillStyle = '#fbf3e2'; ctx.fillRect(0, 0, L, H);
    ctx.fillStyle = '#d02a3e'; ctx.fillRect(14, 14, L - 28, H - 28);
    ctx.strokeStyle = '#f0b840'; ctx.lineWidth = 5; ctx.strokeRect(26, 26, L - 52, H - 52);
    ctx.fillStyle = '#fbf3e2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 92px Outfit, sans-serif'; ctx.fillText('?', L / 2, H / 2 + 6);
  }, 200, 140) });
  const bloc = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1, 0.44).translate(0, 0.5, 0), [tranche, tranche, dos, tranche, tranche, tranche]);
  bloc.castShadow = true;
  g.add(bloc);
  g.userData.hauteur = (k) => { bloc.visible = k > 0; bloc.scale.y = Math.max(0.012, 0.3 * k); };
  return g;
}
