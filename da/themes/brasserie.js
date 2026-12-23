// =====================================================================
// Thème « Brasserie bavaroise » (BeerBattle) : une salle claire. Murs
// blanchis à la chaux et colombages, soubassement bleu bavarois, dallage
// de pierre blonde, deux cuves de brassage en cuivre et des tonneaux en
// perce juste derrière la table, fanions bleus et blancs. Table ronde en
// chêne blond à gros chant arrondi, nappe de feutre bleu cerclée
// d'ivoire, chaises bavaroises au dossier percé d'un cœur.
//
// Version légère : pas de reflets calculés, fanions fixes, moins de
// tonneaux et de tables au fond.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { fusionner, mobile } from '../../commun/fusion3d.js';
import { metal, surface } from '../metal.js';
import {
  aleatoire, texture, mat, lueur, grain, planches, ambiance, ombreAuSol, quandPolices,
} from './outils.js';

export const FOND = 0x16233a;
export const POLICE_TITRE = "'Pirata One', Georgia, serif";
export const POLICE_TEXTE = "'Alegreya Sans', 'Segoe UI', system-ui, sans-serif";
export const quandPolicesBrasserie = (fn) => quandPolices(['48px "Pirata One"', '700 48px "Alegreya Sans"'], fn);
const BLEU = 0x2459a6, BLEU_CSS = '#2459a6';

// La lumière vient de eclairer() (da/patte.js), dans la page.
export function preparerAmbianceBrasserie(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x8fb4e0, sol: 0x1a1008, intensite: 0, leger });
}

// --- Table ronde en chêne blond, nappe bleue ---
export function creerTableBrasserie(rayon, { leger = false } = {}) {
  const groupe = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const chant = new THREE.Mesh(new THREE.LatheGeometry([
    V(rayon - 0.35, -0.17), V(rayon - 0.02, -0.17), V(rayon + 0.06, -0.14), V(rayon + 0.09, -0.07),
    V(rayon + 0.07, 0), V(rayon, 0.025), V(rayon - 0.1, 0.018), V(rayon - 0.16, 0),
  ], 96), mat(0xb87638, { roughness: 0.38 }));
  chant.castShadow = !leger; chant.receiveShadow = true;
  // Nappe de feutre bleu, double filet ivoire.
  const nappe = new THREE.Mesh(new THREE.CircleGeometry(rayon - 0.17, 96), mat(0xffffff, {
    roughness: 0.95,
    map: texture((ctx, L) => {
      grain(BLEU_CSS, { intensite: 0.05, graine: 8, nb: 6000 })(ctx, L, L);
      const g = ctx.createRadialGradient(L / 2, L / 2, L * 0.15, L / 2, L / 2, L / 2);
      g.addColorStop(0, 'rgba(190,220,255,0.10)'); g.addColorStop(1, 'rgba(0,10,40,0.25)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
      ctx.strokeStyle = 'rgba(251,243,226,0.85)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(L / 2, L / 2, L / 2 - 14, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(L / 2, L / 2, L / 2 - 26, 0, Math.PI * 2); ctx.stroke();
    }, 1024),
  }));
  nappe.rotation.x = -Math.PI / 2; nappe.position.y = 0.001;
  nappe.receiveShadow = true;
  const cercle = new THREE.Mesh(new THREE.TorusGeometry(rayon - 0.165, 0.014, 8, 128), metal(0xd98a4e, leger));
  cercle.rotation.x = Math.PI / 2; cercle.position.y = 0.004;
  groupe.add(chant, nappe, cercle);
  // Quatre pieds tournés.
  const geoPied = new THREE.LatheGeometry([
    V(0.11, 0), V(0.13, 0.06), V(0.08, 0.2), V(0.12, 0.4), V(0.07, 0.6), V(0.1, 0.8), V(0.12, 1.05), V(0, 1.05),
  ], 20);
  const pieds = mat(0x9a5f2c, { roughness: 0.45 });
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const p = new THREE.Mesh(geoPied, pieds);
    p.position.set(Math.cos(a) * (rayon - 0.45), -1.2, Math.sin(a) * (rayon - 0.45));
    groupe.add(p);
  }
  groupe.add(ombreAuSol(rayon * 1.3, -1.2));
  return { groupe };
}

// --- Chaise bavaroise : dossier percé d'un cœur, coussin bleu ---
let C = null;
export function creerChaiseBrasserie(dir, rayon = 2.8, solY = -1.2) {
  if (!C) {
    const forme = new THREE.Shape();
    forme.moveTo(-0.19, 0); forme.lineTo(0.19, 0); forme.lineTo(0.25, 0.42);
    forme.quadraticCurveTo(0.24, 0.56, 0.1, 0.55); forme.quadraticCurveTo(0, 0.62, -0.1, 0.55);
    forme.quadraticCurveTo(-0.24, 0.56, -0.25, 0.42); forme.lineTo(-0.19, 0);
    const coeur = new THREE.Path();
    coeur.moveTo(0, 0.2);
    coeur.bezierCurveTo(-0.02, 0.23, -0.1, 0.28, -0.09, 0.35);
    coeur.bezierCurveTo(-0.08, 0.41, 0, 0.4, 0, 0.35);
    coeur.bezierCurveTo(0, 0.4, 0.08, 0.41, 0.09, 0.35);
    coeur.bezierCurveTo(0.1, 0.28, 0.02, 0.23, 0, 0.2);
    forme.holes.push(coeur);
    C = {
      bois: mat(0xc07f42, { roughness: 0.42 }), tissu: mat(BLEU, { roughness: 0.8 }),
      assise: boite(0.54, 0.08, 0.5, 0.035, 2), coussin: boite(0.46, 0.08, 0.42, 0.04, 2),
      pied: new THREE.CylinderGeometry(0.036, 0.028, 0.76, 12),
      dossier: new THREE.ExtrudeGeometry(forme, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 6 }),
    };
  }
  const c = new THREE.Group();
  const h = 0.72;
  const assise = new THREE.Mesh(C.assise, C.bois); assise.position.y = h;
  const coussin = new THREE.Mesh(C.coussin, C.tissu); coussin.position.set(0, h + 0.06, -0.01);
  c.add(assise, coussin);
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) {
    const p = new THREE.Mesh(C.pied, C.bois);
    p.position.set(x * 1.1, h / 2, z * 1.1);
    p.rotation.x = -Math.sign(z) * 0.1; p.rotation.z = Math.sign(x) * 0.1;
    c.add(p);
  }
  const dossier = new THREE.Mesh(C.dossier, C.bois);
  dossier.position.set(0, h + 0.05, 0.2);
  dossier.rotation.x = 0.14;
  c.add(dossier);
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}

// --- Le décor ---
export function creerDecorBrasserie(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group();
  const Z_MUR = -6.4, Z_RANG = -4.7;
  const chene = mat(0x9a5f2c, { roughness: 0.5 });
  const boisClair = mat(0xc07f42, { roughness: 0.5 });
  const cuivre = metal(0xe08a50, leger, 0.24);
  const laiton = metal(0xe0b050, leger, 0.3);
  const poser = (geo, m, x, y, z, parent = decor) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  // Sol : grandes dalles de pierre blonde, deux tons très proches.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), surface(texture((ctx, L) => {
      const rr = aleatoire(4), p = L / 4;
      ctx.fillStyle = '#8f8064'; ctx.fillRect(0, 0, L, L);
      const tons = ['#cdb88f', '#c2ab80', '#d4c19b', '#c8b389'];
      for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) {
        ctx.fillStyle = tons[(i + 1 + j * 3) % 2 + (j % 2) * 2];
        ctx.beginPath(); ctx.roundRect(i * p * 2 + (j % 2) * p + 3, j * p + 3, p * 2 - 6, p - 6, 7); ctx.fill();
      }
      for (let k = 0; k < 2200; k++) { ctx.fillStyle = `rgba(80,60,30,${rr() * 0.08})`; ctx.fillRect(rr() * L, rr() * L, 3, 3); }
    }, 512, 512, [9, 9])));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true;
  sol.renderOrder = 2; // dessiné après la table : ce qu'elle cache n'est pas calculé
  decor.add(sol);

  // Murs : chaux et colombages, soubassement bleu sous une main courante de cuivre.
  const murTex = texture((ctx, L, H) => {
    grain('#efe4cc', { intensite: 0.04, graine: 6, nb: 5000 })(ctx, L, H);
    const e = 20, bas = H * 0.68;
    ctx.strokeStyle = ctx.fillStyle = '#7a4a24'; ctx.lineWidth = e;
    ctx.fillRect(0, 0, L, e);
    for (let x = 0; x <= L; x += L / 2) ctx.fillRect(x - e / 2, 0, e, bas);
    ctx.beginPath(); ctx.moveTo(0, bas); ctx.lineTo(L / 4, 0); ctx.moveTo(L, bas); ctx.lineTo(L * 0.75, 0); ctx.stroke();
    ctx.fillStyle = BLEU_CSS; ctx.fillRect(0, bas, L, H - bas);
    ctx.strokeStyle = 'rgba(8,24,60,0.45)'; ctx.lineWidth = 3;
    for (let x = 0; x < L; x += L / 8) { ctx.beginPath(); ctx.moveTo(x, bas); ctx.lineTo(x, H); ctx.stroke(); }
    ctx.fillStyle = '#d98a4e'; ctx.fillRect(0, bas - 5, L, 12);
  }, 512, 512, [5, 1]);
  const matMur = surface(murTex);
  poser(new THREE.PlaneGeometry(28, 6.6), matMur, 0, solY + 3.3, Z_MUR);
  for (const cote of [-1, 1]) poser(new THREE.PlaneGeometry(18, 6.6), matMur, cote * 9, solY + 3.3, -0.5).rotation.y = -cote * Math.PI / 2;
  // Une poutre, loin derrière la table : plus près, elle cacherait le plateau en portrait.
  poser(boite(22, 0.4, 0.4, 0.06), chene, 0, solY + 6.2, -5.2);

  // Cuves de brassage en cuivre, sur leur socle de brique bleue.
  const V = (x, y) => new THREE.Vector2(x, y);
  const geoCuve = new THREE.LatheGeometry([
    V(0.7, 0.3), V(0.98, 0.36), V(1.08, 0.5), V(1.08, 1.3), V(1.14, 1.34), V(1.14, 1.44), V(1.06, 1.5),
    V(0.9, 1.78), V(0.6, 2.02), V(0.26, 2.16), V(0.2, 2.3), V(0.2, 3.3), V(0, 3.3),
  ], 36);
  const cuve = (x, z, s) => {
    const g = new THREE.Group();
    poser(new THREE.CylinderGeometry(1.12, 1.18, 0.34, 48), mat(BLEU, { roughness: 0.5 }), 0, 0.17, 0, g);
    poser(geoCuve, cuivre, 0, 0, 0, g);
    for (const y of [0.62, 1.2]) poser(new THREE.TorusGeometry(1.085, 0.03, 10, 48), laiton, 0, y, 0, g).rotation.x = Math.PI / 2;
    // Hublot et robinet, face à la table.
    poser(new THREE.TorusGeometry(0.2, 0.04, 10, 28), laiton, 0, 1.75, 0.86, g).rotation.x = -0.75;
    poser(new THREE.CircleGeometry(0.19, 24), lueur(0xffc060, 1.1), 0, 1.76, 0.87, g).rotation.x = -0.75;
    poser(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 12), laiton, 0, 0.88, 1.16, g).rotation.x = Math.PI / 2;
    poser(new THREE.SphereGeometry(0.08, 16, 12), laiton, 0, 0.88, 1.3, g);
    g.position.set(x, solY, z); g.scale.setScalar(s);
    decor.add(g);
  };
  cuve(-1.85, Z_RANG, 1);
  if (!leger) cuve(-4.5, Z_RANG - 0.2, 1);

  // Tonneaux en perce, avec le nom du jeu peint sur le premier.
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const texTonneau = new THREE.CanvasTexture(cv); texTonneau.colorSpace = THREE.SRGBColorSpace;
  const dessinerFond = () => {
    const ctx = cv.getContext('2d');
    planches('#c98d4e', { nb: 7, vertical: true, graine: 81, usure: 0.1 })(ctx, 512, 512);
    ctx.fillStyle = BLEU_CSS; ctx.beginPath(); ctx.arc(256, 256, 190, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbf3e2'; ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = '#fbf3e2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `92px ${POLICE_TITRE}`; ctx.fillText(nom, 256, 244, 340);
    ctx.font = `700 40px ${POLICE_TEXTE}`; ctx.fillText('· Bräu ·', 256, 326);
    texTonneau.needsUpdate = true;
  };
  dessinerFond();
  quandPolicesBrasserie(dessinerFond);
  // Le tonneau est renflé au milieu.
  const geoTonneau = new THREE.LatheGeometry([V(0.5, -0.62), V(0.56, -0.62), V(0.65, -0.25), V(0.67, 0), V(0.65, 0.25), V(0.56, 0.62), V(0.5, 0.62)], 24);
  const douves = mat(0xffffff, { map: texture(planches('#b87638', { nb: 14, vertical: true, graine: 82, usure: 0.1 }), 512, 128), roughness: 0.55 });
  const fondPeint = mat(0xffffff, { map: texTonneau, roughness: 0.6 });
  const tonneau = (x, y, z, s) => {
    const t = new THREE.Group();
    poser(geoTonneau, douves, 0, 0, 0, t).rotation.x = Math.PI / 2;
    poser(new THREE.CircleGeometry(0.52, 32), fondPeint, 0, 0, 0.6, t);
    for (const [zz, rr] of [[-0.42, 0.62], [0.42, 0.62], [0.6, 0.555]]) poser(new THREE.TorusGeometry(rr, 0.032, 8, 36), cuivre, 0, 0, zz, t);
    poser(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), laiton, 0, -0.36, 0.72, t).rotation.x = Math.PI / 2;
    poser(new THREE.SphereGeometry(0.055, 12, 10), laiton, 0, -0.32, 0.82, t);
    t.position.set(x, y, z); t.scale.setScalar(s);
    decor.add(t);
  };
  poser(boite(3.0, 0.42, 1.2, 0.08), chene, 1.95, solY + 0.21, Z_RANG);
  tonneau(1.22, solY + 1.06, Z_RANG, 1);
  tonneau(2.62, solY + 1.06, Z_RANG, 1);
  if (!leger) tonneau(1.92, solY + 2.16, Z_RANG, 0.9);

  // Longues tables et bancs sur les côtés de la salle.
  (leger ? [[5.4, -2.4]] : [[5.6, -2.2], [-5.6, -1.6]]).forEach(([x, z]) => {
    poser(boite(0.95, 0.1, 3.4, 0.04), boisClair, x, solY + 0.78, z);
    for (const dz of [-1.3, 1.3]) poser(boite(0.7, 0.74, 0.1, 0.03), chene, x, solY + 0.37, z + dz);
    for (const dx of [-0.8, 0.8]) poser(boite(0.36, 0.1, 3.4, 0.04), boisClair, x + dx, solY + 0.46, z);
  });

  // Guirlandes de fanions bleus et blancs, contre le mur.
  const fanions = [];
  const mats = [mat(0x2f6fc0, { roughness: 0.7, side: THREE.DoubleSide }), mat(0xfbf3e2, { roughness: 0.7, side: THREE.DoubleSide })];
  const geoFanion = new THREE.BufferGeometry();
  geoFanion.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.38, 0], 3));
  geoFanion.computeVertexNormals();
  for (const [x1, x2] of [[-6, 0], [0, 6]]) for (let k = 0; k <= 14; k++) {
    const t = k / 14;
    fanions.push(mobile(poser(geoFanion, mats[k % 2], x1 + (x2 - x1) * t, solY + 4.0 - Math.sin(t * Math.PI) * 0.5, Z_MUR + 0.5)));
  }

  // Enseigne au nom de la brasserie.
  const ce = document.createElement('canvas'); ce.width = 1024; ce.height = 220;
  const texEnseigne = new THREE.CanvasTexture(ce); texEnseigne.colorSpace = THREE.SRGBColorSpace;
  const dessinerEnseigne = () => {
    const ctx = ce.getContext('2d');
    ctx.fillStyle = BLEU_CSS; ctx.fillRect(0, 0, 1024, 220);
    ctx.strokeStyle = '#e08a50'; ctx.lineWidth = 14; ctx.strokeRect(12, 12, 1000, 196);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `130px ${POLICE_TITRE}`;
    ctx.fillStyle = '#fbf3e2'; ctx.fillText(nom + ' Halle', 512, 112, 940);
    texEnseigne.needsUpdate = true;
  };
  dessinerEnseigne();
  quandPolicesBrasserie(dessinerEnseigne);
  poser(new THREE.PlaneGeometry(4.8, 1.03), mat(0xffffff, { map: texEnseigne, roughness: 0.7 }), 0, solY + 4.9, Z_MUR + 0.05);

  // Lanternes de cuivre au-dessus des cuves et des tonneaux.
  for (const x of (leger ? [0] : [-3.1, 0, 3.1])) {
    poser(new THREE.SphereGeometry(0.17, 20, 14), lueur(0xffd58a, 1.5), x, solY + 3.3, Z_RANG + 0.7);
    poser(new THREE.ConeGeometry(0.3, 0.26, 28), cuivre, x, solY + 3.5, Z_RANG + 0.7);
    poser(new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6), chene, x, solY + 4.9, Z_RANG + 0.7);
  }

  scene.add(decor);
  const cousu = fusionner(THREE, decor);

  function animer(t) {
    if (leger) return;
    fanions.forEach((f, k) => { f.rotation.x = Math.sin(t * 1.6 + k * 0.7) * 0.18; });
    cousu.maj();
  }
  return { decor, animer };
}
