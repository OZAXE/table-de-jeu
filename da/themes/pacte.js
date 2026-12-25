// =====================================================================
// Thème « Arrière-salle » (Le Pacte) : la pièce du fond, là où l'on signe.
// Velours vert sombre, laiton, banquette bordeaux, coffre-fort, et une longue
// table en noyer au sous-main de cuir. Sur la table, un contrat par paire :
// le parchemin, la cagnotte en pièces, un cachet de cire par signature.
// Repère : le dessus de la table est à y = 0, le sol à y = -1,2.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de moulures.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x10291f;
export const TABLE = { l: 6.5, p: 4.4 };
export const LUMIERE = { echelle: 2.6, chaud: 0xffdfae, ambiance: 0x9cc4a8, rebond: 0x6a3a2a, force: 0.85, fond: 1.0 };

export function preparerAmbiancePacte(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorPacte(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const noyer = mat(0xffffff, { map: texture(veinage('#8a5030', 9), 512, 256), roughness: 0.4 });
  const noyerFonce = mat(0x57301c, { roughness: 0.45 }), laiton = mat(0xe2ae48, { roughness: 0.32, metalness: 0.25 });
  const velours = mat(0x6a1224, { roughness: 0.8 }), veloursClair = mat(0x7e1a2e, { roughness: 0.8 });
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), mate(0xffffff, { map: texture(planches('#6e452b', { nb: 7, graine: 4, usure: 0.05 }), 512, 512, [7, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1.2; sol.receiveShadow = true; sol.renderOrder = 2;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), mate(0x1f5a43));
  mur.position.set(0, 3.0, -5);
  decor.add(sol, mur);

  // Le mur : boiserie, panneaux cernés de laiton, deux appliques rondes.
  poser(boite(26, 1.3, 0.2, 0.06), noyerFonce, 0, -0.55, -4.9);
  poser(boite(26, 0.09, 0.28, 0.04), laiton, 0, 0.12, -4.88);
  for (const x of leger ? [0] : [-6.6, -3.3, 0, 3.3, 6.6]) {
    [[2.7, 0.06, 0, 0.55], [2.7, 0.06, 0, 3.4], [0.06, 2.9, -1.35, 1.98], [0.06, 2.9, 1.35, 1.98]].forEach(([l, h, dx, y]) => poser(boite(l, h, 0.06, 0.02), laiton, x + dx, y, -4.95));
  }
  // La banquette capitonnée, derrière la table.
  poser(boite(7.6, 0.5, 1.0, 0.18), velours, 0, -0.75, -3.35);
  poser(boite(7.8, 1.25, 0.4, 0.18), velours, 0, -0.1, -3.85);
  for (let k = 0; k < 7; k++) poser(boite(1.0, 0.98, 0.22, 0.11), veloursClair, -3.18 + k * 1.06, -0.02, -3.62);
  poser(boite(7.9, 0.09, 0.46, 0.04), laiton, 0, 0.56, -3.85);

  // Le coffre-fort, à droite.
  const acier = mat(0x4c6a70, { roughness: 0.4 });
  poser(boite(1.5, 1.7, 1.1, 0.1), acier, 5.3, -0.35, -3.9);
  poser(boite(1.24, 1.42, 0.12, 0.08), mat(0x64868c, { roughness: 0.4 }), 5.3, -0.33, -3.33);
  const roue = poser(new THREE.TorusGeometry(0.24, 0.045, 10, 28), laiton, 5.3, -0.25, -3.2);
  roue.updateMatrix();
  for (let k = 0; k < 3; k++) poser(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), laiton, 5.3, -0.25, -3.2).rotation.z = k * Math.PI / 3;
  // Une petite table à lampe, à gauche.
  poser(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 32), noyerFonce, -5.2, -0.35, -3.6);
  poser(new THREE.CylinderGeometry(0.07, 0.24, 0.85, 20), noyerFonce, -5.2, -0.8, -3.6);
  poser(new THREE.CylinderGeometry(0.05, 0.16, 0.5, 20), laiton, -5.2, -0.06, -3.6);

  // La table : chant épais arrondi, cuir vert, filet de laiton, deux pieds.
  poser(boite(TABLE.l - 0.5, 0.18, TABLE.p - 0.5, 0.08), noyerFonce, 0, -0.27, 0);
  for (const x of [-2.2, 2.2]) { poser(boite(0.5, 0.95, 1.9, 0.12), noyerFonce, x, -0.75, 0); poser(boite(0.8, 0.12, 2.3, 0.05), laiton, x, -1.14, 0); }
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  const plateau = new THREE.Mesh(boite(TABLE.l, 0.2, TABLE.p, 0.1), noyer);
  plateau.position.y = -0.105; plateau.castShadow = plateau.receiveShadow = true;
  const forme = new THREE.Shape(), a = TABLE.l / 2 - 0.3, b = TABLE.p / 2 - 0.3, r = 0.3;
  forme.moveTo(-a + r, -b); forme.lineTo(a - r, -b); forme.quadraticCurveTo(a, -b, a, -b + r); forme.lineTo(a, b - r); forme.quadraticCurveTo(a, b, a - r, b);
  forme.lineTo(-a + r, b); forme.quadraticCurveTo(-a, b, -a, b - r); forme.lineTo(-a, -b + r); forme.quadraticCurveTo(-a, -b, -a + r, -b);
  const filet = new THREE.Mesh(new THREE.ShapeGeometry(forme), laiton), cuir = new THREE.Mesh(new THREE.ShapeGeometry(forme), mat(0x0f4a33, { roughness: 0.7 }));
  filet.rotation.x = cuir.rotation.x = -Math.PI / 2;
  filet.position.y = 0.002; cuir.position.y = 0.005; cuir.scale.set(0.985, 0.978, 1);
  cuir.receiveShadow = true;
  decor.add(plateau, filet, cuir);

  // Ce qui éclaire : l'abat-jour et les deux globes du mur.
  const chaud = new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false });
  const abat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 0.42, 28), chaud); abat.position.set(-5.2, 0.38, -3.6);
  decor.add(abat);
  for (const x of [-1.65, 1.65]) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), chaud); g.position.set(x, 1.75, -4.75); decor.add(g); }
  scene.add(decor);
  return decor;
}

// Un contrat : le parchemin et ses deux cachets de cire. userData.cachets : [gauche, droite].
let C = null;
export function contrat() {
  if (!C) {
    C = {
      papier: new THREE.BoxGeometry(0.74, 0.014, 0.6),
      chant: mat(0xeadfc6),
      face: mat(0xffffff, { roughness: 0.8, map: texture((x, L, H) => {
        x.fillStyle = '#fbf1da'; x.fillRect(0, 0, L, H);
        x.strokeStyle = '#c9a65c'; x.lineWidth = 5; x.strokeRect(12, 12, L - 24, H - 24);
        x.fillStyle = '#3a2a20'; x.textAlign = 'center'; x.font = "400 46px 'League Gothic', Impact, sans-serif"; x.fillText('PACTE', L / 2, 62);
        x.fillStyle = 'rgba(58,42,32,.4)';
        for (let k = 0; k < 6; k++) x.fillRect(40, 84 + k * 17, L - 80 - (k % 3) * 24, 5);
      }, 256, 208) }),
      cire: new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.112, 0.014], [0.1, 0.032], [0.07, 0.03], [0.064, 0.022], [0, 0.022]].map(([a, b]) => new THREE.Vector2(a, b)), 20),
      rouge: mat(0xc4202e, { roughness: 0.35 }),
    };
  }
  const g = new THREE.Group();
  g.scale.setScalar(1.25);
  const p = new THREE.Mesh(C.papier, [C.chant, C.chant, C.face, C.chant, C.chant, C.chant]);
  p.position.y = 0.016; p.receiveShadow = true;
  const ombre = ombreContact(0.55, 0.35); ombre.position.y = 0.007;
  g.add(ombre, p);
  g.userData.cachets = [-1, 1].map((c) => {
    const s = new THREE.Mesh(C.cire, C.rouge);
    s.position.set(c * 0.25, 0.023, 0.2); s.visible = false; s.castShadow = true;
    g.add(s);
    return s;
  });
  return g;
}

// Les pièces de toutes les cagnottes : un seul objet.
export function pieces(nombre) {
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.024, 18), mat(0xf2a400, { roughness: 0.3, metalness: 0.2, emissive: 0x6a3c00, emissiveIntensity: 0.35 }), nombre);
  m.castShadow = true; m.frustumCulled = false; m.count = 0;
  return m;
}
