// =====================================================================
// Thème « Salle des cartes du château » (Royaumes) : l'île est posée sur la
// table du conseil. Murs de pierre claire, grande cheminée allumée,
// bannières aux couleurs des joueurs, tonneaux et banc, dallage. Table en
// chêne épais, plateau à cadre bleu nuit et or, coins de laiton.
//
// La carte grandit avec le nombre de joueurs (18 à 66 régions) : placer(l, h)
// recule la salle et recadre la lumière à chaque nouvelle carte.
// Version légère : pas de reflets calculés, feu fixe, moins de bannières.
// =====================================================================
import * as THREE from 'three';
import { boite, eclairer, pinte, sousBock } from '../patte.js';
import { EN_FETE, contour, guirlande } from '../fetes3d.js';
import { fusionner, mobile } from '../../commun/fusion3d.js';
import { metal, surface } from '../metal.js';
import { aleatoire, texture, mat, lueur, veinage, planches, ambiance } from './outils.js';

export const FOND = 0x1b1c2e;
const NUIT = 0x24386e, OR = 0xe0b050;
const V = (x, y) => new THREE.Vector2(x, y);

export function preparerAmbianceRoyaumes(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x8a90b8, sol: 0x2a1a10, intensite: 0, leger });
}

// --- Table du conseil et cadre du plateau. bornes : demi-dimensions { l, h }. ---
let M = null;
export function creerTableRoyaumes(bornes, { leger = false } = {}) {
  if (!M) {
    const bois = texture(veinage('#8a5630', 27), 512, 512, [2, 2]);
    M = { table: mat(0xffffff, { map: bois, roughness: 0.5 }), pied: mat(0x5e3519, { roughness: 0.55 }),
      cadre: mat(NUIT, { roughness: 0.42 }), or: metal(OR, leger) };
  }
  const g = new THREE.Group();
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const L = bornes.l * 2, H = bornes.h * 2;
  const table = poser(boite(L + 2.3, 0.3, H + 2.3, 0.13, 5), M.table, 0, -0.27, 0);
  table.receiveShadow = true;
  const cadre = poser(boite(L + 0.56, 0.17, H + 0.56, 0.07, 4), M.cadre, 0, -0.11, 0);
  cadre.receiveShadow = true; cadre.castShadow = !leger;
  // Filet d'or qui borde la mer : quatre baguettes, pour ne pas la recouvrir.
  for (const s of [-1, 1]) {
    poser(boite(L + 0.24, 0.05, 0.05, 0.02), M.or, 0, 0.0, s * (H / 2 + 0.1));
    poser(boite(0.05, 0.05, H + 0.24, 0.02), M.or, s * (L / 2 + 0.1), 0.0, 0);
    for (const t of [-1, 1]) poser(boite(0.36, 0.2, 0.36, 0.06), M.or, s * (L / 2 + 0.13), -0.07, t * (H / 2 + 0.13));
  }
  // Pendant les fêtes : une guirlande autour du plateau.
  if (EN_FETE) g.add(guirlande(contour(bornes.l + 0.42, bornes.h + 0.42, -0.06), { epaisseur: 0.07, ecart: 0.5, ferme: true, leger }));
  for (const s of [-1, 1]) for (const t of [-1, 1]) poser(new THREE.CylinderGeometry(0.2, 0.15, 0.95, 20), M.pied, s * (L / 2 + 0.7), -0.8, t * (H / 2 + 0.7));
  return g;
}

export function creerSalleRoyaumes(scene, { solY = -1.2, couleurs = [], leger = false } = {}) {
  const lumiere = eclairer(scene, { echelle: 4, chaud: 0xffe6c0, ambiance: 0xa8b4dc, rebond: 0x6a4a30, force: 0.5, fond: 1.0, leger });
  if (!leger) lumiere.lampe.shadow.mapSize.set(2048, 2048);
  lumiere.lampe.penumbra = 0.55;

  const decor = new THREE.Group();
  const or = metal(OR, leger);
  const chene = mat(0x7a4a26, { roughness: 0.5 });
  const pierre = mat(0xc4b79c, { roughness: 0.85 });
  const poser = (geo, m, x, y, z, parent = decor) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  // Dallage : reste en place quand la salle recule.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), surface(texture((ctx, L) => {
      const rr = aleatoire(14), p = L / 4;
      ctx.fillStyle = '#5f5a58'; ctx.fillRect(0, 0, L, L);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        ctx.fillStyle = ['#9d9690', '#948d88', '#a59d95'][(i * 2 + j * 5) % 3];
        ctx.beginPath(); ctx.roundRect(i * p + 3, j * p + 3, p - 6, p - 6, 7); ctx.fill();
      }
      for (let k = 0; k < 1800; k++) { ctx.fillStyle = `rgba(40,30,30,${rr() * 0.08})`; ctx.fillRect(rr() * L, rr() * L, 3, 3); }
    }, 512, 512, [14, 14])));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true;
  sol.renderOrder = 2; // dessiné après la table : ce qu'elle cache n'est pas calculé
  scene.add(sol);

  // Dans ce groupe, z = 0 est le mur du fond.
  const murTex = texture((ctx, L, H) => {
    const rr = aleatoire(21), h = H / 8;
    ctx.fillStyle = '#8f856f'; ctx.fillRect(0, 0, L, H);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      ctx.fillStyle = ['#c4b79c', '#bbad91', '#cdc1a8'][Math.floor(rr() * 3)];
      ctx.beginPath(); ctx.roundRect(i * L / 4 + (j % 2) * L / 8 + 2, j * h + 2, L / 4 - 4, h - 4, 8); ctx.fill();
    }
  }, 512, 512, [7, 2]);
  const matMur = surface(murTex);
  poser(new THREE.PlaneGeometry(34, 8), matMur, 0, solY + 4, 0);
  for (const c of [-1, 1]) poser(new THREE.PlaneGeometry(30, 8), matMur, c * 11, solY + 4, 13).rotation.y = -c * Math.PI / 2;

  // Cheminée monumentale et son feu.
  const foyer = new THREE.Group();
  for (const s of [-1, 1]) poser(boite(0.7, 1.9, 1.0, 0.1), pierre, s * 1.45, 0.95, 0.5, foyer);
  poser(boite(3.9, 0.5, 1.25, 0.12), pierre, 0, 2.1, 0.55, foyer);
  poser(boite(4.2, 0.16, 1.4, 0.06), chene, 0, 2.42, 0.58, foyer);
  poser(boite(2.9, 3, 0.8, 0.15), pierre, 0, 3.9, 0.35, foyer);
  poser(new THREE.PlaneGeometry(2.3, 1.9), mat(0x2a1612, { roughness: 1 }), 0, 0.95, 0.04, foyer);
  poser(boite(3.4, 0.14, 1.7, 0.05), pierre, 0, 0.07, 0.85, foyer);
  for (const [x, r] of [[-0.35, 0.25], [0.3, -0.3], [0, 0.05]]) { const b = poser(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 14), chene, x * 0.6, 0.3 + Math.abs(r) * 0.3, 0.55, foyer); b.rotation.z = Math.PI / 2 + r; }
  const flammes = [];
  const geoFlamme = new THREE.LatheGeometry([V(0, 0), V(0.16, 0.05), V(0.22, 0.2), V(0.16, 0.45), V(0.06, 0.72), V(0, 0.9)], 16);
  [[-0.5, 0.8, 0xff7a1e], [0, 1.25, 0xff9a2a], [0.48, 0.9, 0xff7a1e], [-0.2, 0.75, 0xffd36a], [0.22, 0.7, 0xffd36a]].forEach(([x, s, c], k) => {
    const f = poser(geoFlamme, lueur(c, 1.25), x, 0.35, k > 2 ? 0.75 : 0.6, foyer); f.scale.set(s, s, s); mobile(f); flammes.push({ f, s, k });
  });
  // Un écu d'or sur le manteau.
  const ecu = new THREE.Shape();
  ecu.moveTo(-0.5, 0.55); ecu.lineTo(0.5, 0.55); ecu.lineTo(0.5, 0); ecu.quadraticCurveTo(0.45, -0.5, 0, -0.75); ecu.quadraticCurveTo(-0.45, -0.5, -0.5, 0); ecu.lineTo(-0.5, 0.55);
  const geoEcu = new THREE.ExtrudeGeometry(ecu, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 3 });
  poser(geoEcu, or, 0, 3.75, 0.78, foyer);
  poser(geoEcu, mat(NUIT, { roughness: 0.4 }), 0, 3.76, 0.86, foyer).scale.setScalar(0.8);
  foyer.position.y = solY;
  decor.add(foyer);

  // Bannières : une par couleur de joueur, pointe et frange dorées.
  const ban = new THREE.Shape();
  ban.moveTo(-0.55, 0); ban.lineTo(0.55, 0); ban.lineTo(0.55, -2.2); ban.lineTo(0, -2.75); ban.lineTo(-0.55, -2.2); ban.lineTo(-0.55, 0);
  const geoBan = new THREE.ShapeGeometry(ban);
  const xsBan = leger ? [-3.4, 3.4] : [-3.1, 3.1, -4.6, 4.6, -6.1, 6.1, -7.6, 7.6];
  xsBan.forEach((x, k) => {
    const o = poser(geoBan, or, x, solY + 4.5, 0.1); o.scale.setScalar(1.1);
    poser(geoBan, mat(new THREE.Color(couleurs[k % couleurs.length] || '#2f7fe0').multiplyScalar(0.85), { roughness: 0.8 }), x, solY + 4.45, 0.13);
    poser(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 12), or, x, solY + 4.5, 0.16).rotation.z = Math.PI / 2;
    poser(new THREE.CircleGeometry(0.26, 28), mat(0xfbf3e2, { roughness: 0.7 }), x, solY + 3.4, 0.15);
  });

  // Tonneaux et bancs de chaque côté de la cheminée.
  const geoTonneau = new THREE.LatheGeometry([V(0, 0), V(0.4, 0), V(0.5, 0.3), V(0.52, 0.55), V(0.5, 0.8), V(0.4, 1.1), V(0, 1.1)], 28);
  const douves = mat(0xffffff, { map: texture(planches('#a8703c', { nb: 14, vertical: true, graine: 5, usure: 0.1 }), 512, 128), roughness: 0.55 });
  for (const [x, z] of (leger ? [[-3.6, 0.9]] : [[-3.4, 0.9], [-4.5, 0.8], [3.5, 0.9]])) {
    poser(geoTonneau, douves, x, solY, z);
    for (const y of [0.24, 0.86]) poser(new THREE.TorusGeometry(0.495, 0.035, 8, 36), or, x, solY + y, z).rotation.x = Math.PI / 2;
  }
  scene.add(decor);
  const cousu = fusionner(THREE, decor);

  // Deux pintes sur la table, au fond, hors du plateau.
  const pintes = [];
  if (!leger) for (const [s, c] of [[-1, 0], [1, 1]]) {
    const p = new THREE.Group(), b = sousBock(couleurs[c] || '#2f7fe0'), v = pinte();
    v.position.y = 0.02; p.add(b, v); p.scale.setScalar(1.25); p.rotation.y = s * 0.6;
    scene.add(p); pintes.push({ p, s });
  }

  function placer(l, h) {
    decor.position.z = -(h + 1.15) - 2.0;
    pintes.forEach(({ p, s }) => p.position.set(s * (l + 0.35), -0.12, -(h + 0.72)));
    const e = Math.max(l, h) + 0.4, { lampe } = lumiere;
    lampe.position.set(-e * 0.75, e * 3.1, e * 0.9);
    lampe.shadow.camera.near = e * 1.8; lampe.shadow.camera.far = e * 5.2;
    lampe.shadow.normalBias = 0.0025 * e;
    lampe.shadow.camera.updateProjectionMatrix();
  }
  placer(3.4, 4.2);

  function animer(t) {
    if (leger) return;
    flammes.forEach(({ f, s, k }) => { f.scale.y = s * (1 + Math.sin(t * 7 + k * 1.9) * 0.14); f.rotation.z = Math.sin(t * 3.1 + k) * 0.08; });
    cousu.maj();
  }
  return { decor, animer, placer };
}
