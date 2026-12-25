// =====================================================================
// Thème « Salle des ventes » (Les Enchères) : murs vert bouteille, dorures,
// tapis bordeaux. Au fond, l'estrade où monte celui qui doit citer, sous un
// grand cadre doré : le tableau, qui affiche l'enchère en cours. Devant, le
// pupitre et son marteau, qui frappe quand c'est adjugé.
// Repère : le sol est à y = 0, l'estrade au fond (z < 0), le pupitre devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, projecteur fixe.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x10271f;
export const ESTRADE = { y: 0.28, z: -1.2, rayon: 0.95 };
export const PUPITRE = { y: 0.52, z: 1.55 };

export function preparerAmbianceVentes(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x4f8a70, sol: 0x140c08, intensite: 0, leger });
}

export function creerDecorVentes(scene, { leger = false } = {}) {
  const decor = new THREE.Group();
  const acajou = mat(0xffffff, { map: texture(veinage('#8a3f22', 6), 512, 256), roughness: 0.4 });
  const acajouFonce = mat(0x5e2a18, { roughness: 0.45 }), or = mat(0xf0b840, { roughness: 0.32, metalness: 0.2 });
  const V = (x, y) => new THREE.Vector2(x, y);

  // La salle : parquet, tapis bordeaux, mur vert à panneaux.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mate(0xffffff, { map: texture(planches('#8f5a36', { nb: 7, graine: 12, usure: 0.05 }), 512, 512, [7, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;       // dessiné après le reste : ce qui est caché n'est pas calculé
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), mate(0x2f7a5c));
  mur.position.set(0, 4.5, -3.2);
  const tapis = new THREE.Mesh(boite(1.5, 0.02, 4.6, 0.01), mate(0xa3283c));
  tapis.position.set(0, 0.01, 0.9); tapis.receiveShadow = true;
  decor.add(sol, mur, tapis);

  const fixe = new THREE.Group();
  const poser = (geometrie, matiere, x, y, z) => { const m = new THREE.Mesh(geometrie, matiere); m.position.set(x, y, z); fixe.add(m); return m; };
  for (const x of [-1, 1]) {
    poser(boite(0.05, 0.026, 4.6, 0.012), or, x * 0.72, 0.012, 0.9);
    poser(boite(6.6, 1.0, 0.18, 0.07), acajouFonce, x * 4.8, 0.5, -3.08);
    poser(boite(6.6, 0.09, 0.26, 0.045), or, x * 4.8, 1.04, -3.06);
    // Les autres lots attendent sur les côtés : un vase et un buste, sur leur socle.
    poser(boite(0.62, 0.8, 0.62, 0.05), acajou, x * 2.55, 0.4, -2.35);
    poser(boite(0.72, 0.08, 0.72, 0.04), or, x * 2.55, 0.82, -2.35);
  }
  poser(new THREE.LatheGeometry([V(0, 0), V(0.13, 0), V(0.15, 0.03), V(0.1, 0.08), V(0.25, 0.32), V(0.27, 0.46), V(0.13, 0.66), V(0.12, 0.74), V(0.2, 0.82), V(0.17, 0.82), V(0, 0.7)], 36), mat(0x3f7fd0, { roughness: 0.25 }), -2.55, 0.86, -2.35);
  const marbre = mat(0xf3ead8, { roughness: 0.55 });
  poser(new THREE.LatheGeometry([V(0, 0), V(0.16, 0), V(0.17, 0.05), V(0.08, 0.12), V(0.28, 0.3), V(0.24, 0.42), V(0.09, 0.48), V(0.085, 0.58), V(0, 0.58)], 32), marbre, 2.55, 0.86, -2.35);
  poser(new THREE.SphereGeometry(0.17, 28, 20), marbre, 2.55, 1.56, -2.35).scale.set(0.9, 1.15, 0.95);
  // L'estrade ronde.
  const R = ESTRADE.rayon, h = ESTRADE.y;
  poser(new THREE.LatheGeometry([V(R + 0.1, 0), V(R + 0.1, h - 0.1), V(R + 0.15, h - 0.07), V(R + 0.15, h - 0.02), V(R + 0.1, h), V(R - 0.02, h)], 56), acajouFonce, 0, 0, ESTRADE.z);
  poser(new THREE.TorusGeometry(R + 0.13, 0.025, 8, 56).rotateX(Math.PI / 2), or, 0, h - 0.13, ESTRADE.z);
  // Le grand cadre du tableau : quatre baguettes épaisses et leurs coins.
  const C = { l: 2.3, h: 1.35, y: 2.15, z: -2.95 };
  for (const s of [-1, 1]) {
    poser(boite(C.l + 0.34, 0.2, 0.2, 0.08), or, 0, C.y + s * (C.h / 2 + 0.08), C.z);
    poser(boite(0.2, C.h + 0.34, 0.2, 0.08), or, s * (C.l / 2 + 0.08), C.y, C.z);
    for (const t of [-1, 1]) poser(new THREE.SphereGeometry(0.15, 20, 14), or, s * (C.l / 2 + 0.08), C.y + t * (C.h / 2 + 0.08), C.z + 0.04);
  }
  // Le pupitre, devant.
  const P = PUPITRE;
  poser(boite(1.25, 0.1, 0.72, 0.05), acajou, 0, P.y - 0.05, P.z);
  poser(boite(1.02, P.y - 0.1, 0.5, 0.05), acajouFonce, 0, (P.y - 0.1) / 2, P.z);
  poser(boite(0.8, 0.26, 0.03, 0.012), or, 0, P.y - 0.27, P.z + 0.25);
  poser(new THREE.CylinderGeometry(0.17, 0.19, 0.06, 32), acajouFonce, 0.12, P.y + 0.03, P.z);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(R, 56), mate(0xb03348));
  dessus.rotation.x = -Math.PI / 2; dessus.position.set(0, h, ESTRADE.z); dessus.receiveShadow = true;
  decor.add(dessus);

  // Le tableau : fond ivoire, un grand nombre et une ligne dessous.
  const toile = document.createElement('canvas'); toile.width = 640; toile.height = 376;
  const tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const tableau = new THREE.Mesh(new THREE.PlaneGeometry(C.l, C.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  tableau.position.set(0, C.y, C.z + 0.02);
  decor.add(tableau);
  let ecrit = null;
  function afficher(gros, petit = '', fond = '#fbf3e2', encre = '#241c18') {
    const cle = [gros, petit, fond].join('|');
    if (cle === ecrit) return;
    ecrit = cle;
    const x = toile.getContext('2d'), L = toile.width, H = toile.height;
    x.fillStyle = fond; x.fillRect(0, 0, L, H);
    x.fillStyle = encre; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${gros.length > 6 ? 118 : petit ? 236 : 260}px Outfit, system-ui, sans-serif`;
    x.fillText(gros, L / 2, petit ? H * 0.41 : H * 0.53, L - 50);
    if (petit) { x.font = '700 62px Outfit, system-ui, sans-serif'; x.fillText(petit, L / 2, H * 0.85, L - 50); }
    tex.needsUpdate = true;
  }
  afficher('?', 'Qui dit mieux');

  // Le marteau : posé, il se lève et frappe deux fois.
  const marteau = new THREE.Group(), tete = new THREE.Group();
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.52, 14).rotateZ(Math.PI / 2).translate(-0.28, 0, 0), acajou);
  const masse = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 24), acajou);
  tete.add(masse);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.035, 24), or); b.position.y = s * 0.085; tete.add(b); }
  marteau.add(manche, tete);
  marteau.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const pivot = new THREE.Group();           // la main tient le bout du manche
  marteau.position.x = 0.54; pivot.add(marteau);
  pivot.position.set(-0.42, P.y + 0.17, P.z);
  decor.add(pivot);
  let coup = 0;

  // Le faisceau sur l'estrade.
  // Il s'éteint en montant, avant le tableau : plus haut, il cachait le nombre affiché.
  const faisceau = new THREE.CylinderGeometry(0.34, 0.72, 1.75, 40, 6, true), hauteurs = faisceau.attributes.position;
  faisceau.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: hauteurs.count }, (_, i) => {
    const f = 0.5 - hauteurs.getY(i) / 1.75;      // 1 en bas, 0 en haut
    return [f, f, f];
  }).flat(), 3));
  const cone = new THREE.Mesh(faisceau, new THREE.MeshBasicMaterial({
    color: 0xffe6b0, vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cone.position.set(0, h + 0.875, ESTRADE.z);
  const rond = new THREE.Mesh(new THREE.CircleGeometry(0.72, 40), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.35, depthWrite: false }));
  rond.rotation.x = -Math.PI / 2; rond.position.set(0, h + 0.006, ESTRADE.z);
  cone.visible = rond.visible = false;
  decor.add(cone, rond);

  scene.add(decor);
  return {
    decor, afficher,
    projecteur(allume) { cone.visible = rond.visible = allume; },
    frapper() { coup = 1; },
    animer(t, dt) {
      coup = Math.max(0, coup - dt * 1.5);
      pivot.rotation.z = coup ? Math.abs(Math.sin(coup * Math.PI * 2)) * 0.75 : 0;
      if (!leger && cone.visible) cone.material.opacity = 0.2 + Math.sin(t * 2.2) * 0.025;
    },
  };
}

// La palette d'un enchérisseur : un disque ivoire au bout d'un manche, avec son nombre. ecrire(n) la remplit.
export function palette(couleur) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const bord = mat(couleur, { roughness: 0.45 });
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 32).rotateX(Math.PI / 2), bord);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.165, 32), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  face.position.z = 0.017; disque.add(face);
  disque.position.y = 0.3;
  const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10), bord); manche.position.y = 0.08;
  disque.castShadow = manche.castShadow = true;
  g.add(disque, manche);
  let ecrit = null;
  g.userData.ecrire = (texte) => {
    if (texte === ecrit) return;
    ecrit = texte;
    const x = c.getContext('2d');
    x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#' + new THREE.Color(couleur).getHexString(); x.lineWidth = 12; x.beginPath(); x.arc(64, 64, 57, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#241c18'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 66px Outfit, system-ui, sans-serif'; x.fillText(texte, 64, 69);
    t.needsUpdate = true;
  };
  return g;
}
