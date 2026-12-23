// =====================================================================
// Thème « Veillée » (Loup-Garou) : la place d'un hameau au clair de lune.
// Grande table ronde en chêne sur une place pavée, les phases de la lune
// incrustées dans le bois, une lanterne au centre, une bougie sur le sous-bock
// de chaque joueur (éteinte quand il meurt), des chaumières aux fenêtres
// allumées, des sapins tout ronds, la pleine lune, et des yeux rouges qui
// clignent entre les arbres.
// Le panneau « Avis du village » tient lieu d'écran (ecrireEcran).
// regler(k) passe de la nuit (k = 1) au petit matin (k = 0) en douceur.
// Lumière, sous-bocks et pintes viennent des bases communes (da/patte.js).
//
// Ce qui ne bouge pas est cousu en peu d'ordres de dessin (commun/fusion3d.js) :
// un objet animé va dans `vivant`, pas dans `fixe`.
// Version légère : pas de reflets calculés, moins d'arbres et d'étoiles.
// =====================================================================
import * as THREE from 'three';
import { aleatoire, texture, mat, lueur, veinage, grain, planches, ambiance, ombreAuSol, quandPolices } from './outils.js';
import { boite, eclairer, ombreContact, pinte, sousBock } from '../patte.js';
import { fusionner, mobile } from '../../commun/fusion3d.js';

export const FOND_NUIT = 0x14214a;
export const FOND_JOUR = 0x9cc4dc;
export const POLICE_TITRE = "Cinzel, 'Times New Roman', serif";
export const POLICE_TEXTE = "Outfit, 'Segoe UI', system-ui, sans-serif";
export const AMBRE = 0xffb347;
export const SANG = 0xe0413a;
export const LUNE = 0xcfe0ff;
export const quandPolicesVeillee = (fn) => quandPolices(['700 48px Cinzel', '700 48px Outfit'], fn);

const tour = (points, segments = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

// La nuit et le petit matin : couleur et force de la lampe, de la pièce, de la face.
const NUIT = { lampe: 0xffbe78, piece: 0x6f8ee0, sol: 0x2c3f66 }, MATIN = { lampe: 0xfff0d2, piece: 0xd3e6f2, sol: 0x8a7a5a };
let lumieres = null;
export function preparerAmbianceVeillee(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND_NUIT, ciel: 0, sol: 0, intensite: 0, leger });
  lumieres = eclairer(scene, { echelle: 2, chaud: NUIT.lampe, ambiance: NUIT.piece, rebond: NUIT.sol, force: 0.5, fond: 0.9, leger });
  lumieres.base = { lampe: lumieres.lampe.intensity, piece: lumieres.piece.intensity, face: lumieres.face.intensity };
}

// --- Table ronde en vieux chêne, lanterne au centre ---
export function creerTableVeillee(rayon, { rayonFeutre = rayon - 0.22, leger = false } = {}) {
  const groupe = new THREE.Group(), fixe = new THREE.Group();
  const chene = mat(0x9a5a30, { roughness: 0.45 });
  // Chant épais et arrondi, en chêne ciré.
  const chant = new THREE.Mesh(tour([[rayon - 0.35, -0.17], [rayon, -0.17], [rayon + 0.08, -0.13], [rayon + 0.11, -0.05], [rayon + 0.08, 0.025], [rayon, 0.045], [rayon - 0.1, 0.03], [rayon - 0.13, 0]], 96), chene);
  chant.receiveShadow = true;
  chant.castShadow = !leger;
  // Dessus : planches et, incrustées autour de la lanterne, les phases de la lune.
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(rayon - 0.1, 96), mat(0xffffff, {
    roughness: 0.6,
    map: texture((ctx, L) => {
      planches('#a8683a', { nb: 9, graine: 21, usure: 0.15 })(ctx, L, L);
      const c = L / 2, or = '#f0c878', bleu = '#1f3270';
      const anneau = (r, l, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(c, c, c * r, 0, Math.PI * 2); ctx.stroke(); };
      anneau(0.4, c * 0.17, bleu); anneau(0.49, 5, or); anneau(0.31, 5, or);
      anneau(0.95, 6, 'rgba(240,200,120,.75)');
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + Math.PI / 2, x = c + Math.cos(a) * c * 0.4, y = c + Math.sin(a) * c * 0.4, r = c * 0.052;
        ctx.fillStyle = '#3b51a0'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        // k = 0 pleine lune, k = 4 nouvelle lune, croissants entre les deux.
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#fbf3e2';
        const part = 1 - Math.abs(k <= 4 ? k : 8 - k) / 4, sens = k <= 4 ? -1 : 1;
        if (part === 1) ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        else if (part > 0) {
          ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, sens < 0);
          ctx.ellipse(x, y, r * Math.abs(1 - 2 * part), r, 0, Math.PI / 2, -Math.PI / 2, (sens < 0) === (part > 0.5) ? false : true);
          ctx.fill();
        }
        ctx.restore();
        const b = a + Math.PI / 8, ex = c + Math.cos(b) * c * 0.4, ey = c + Math.sin(b) * c * 0.4;
        ctx.fillStyle = or; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
      }
    }, 1024),
  }));
  dessus.rotation.x = -Math.PI / 2;
  dessus.position.y = 0.008;
  dessus.receiveShadow = true;
  const fer = mat(0x3a3644, { metalness: 0.5, roughness: 0.4 });
  const pied = new THREE.Mesh(tour([[0, -1.2], [0.8, -1.2], [0.78, -1.1], [0.5, -1.0], [0.36, -0.7], [0.44, -0.3], [0.7, -0.1], [0, -0.1]], 28), chene);
  fixe.add(chant, pied);
  // Trois pintes de veillée autour de la lanterne.
  [[0.5, 0.33], [2.7, 0.34], [4.6, 0.33]].forEach(([a, d], k) => {
    const p = pinte();
    p.position.set(Math.sin(a) * d, 0.01, Math.cos(a) * d);
    p.rotation.y = a + k; p.scale.setScalar(0.8);
    fixe.add(p);
  });
  fusionner(THREE, fixe);
  groupe.add(fixe, dessus, ombreAuSol(rayon * 1.4, -1.19));

  // Lanterne : cage de fer, verre ambré, flamme, lumière qui vacille.
  const lanterne = new THREE.Group();
  const cage = new THREE.Group();
  const socle = new THREE.Mesh(tour([[0, 0], [0.16, 0], [0.17, 0.02], [0.15, 0.05], [0, 0.05]], 24), fer);
  const verre = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.26, 20, 1, true), new THREE.MeshStandardMaterial({
    color: 0xffd08a, emissive: 0xff9a3a, emissiveIntensity: 0.7, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  verre.position.y = 0.17;
  const toit = new THREE.Mesh(tour([[0, 0.3], [0.15, 0.3], [0.165, 0.318], [0.15, 0.34], [0.07, 0.4], [0.05, 0.44], [0, 0.45]], 24), fer);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20), fer);
  anneau.position.y = 0.48;
  const flamme = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), lueur(0xffd070, 2.0));
  flamme.scale.y = 1.7;
  flamme.position.y = 0.15;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_HALO(), color: 0xffa040, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(0.9, 0.9, 1);
  halo.position.y = 0.18;
  cage.add(socle, toit, anneau);
  lanterne.add(cage, verre, flamme, halo, ombreContact(0.26, 0.6));
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8), fer);
    barre.position.set(Math.cos(a) * 0.115, 0.17, Math.sin(a) * 0.115);
    cage.add(barre);
  }
  fusionner(THREE, cage);
  lanterne.scale.setScalar(1.15);
  const lumiere = new THREE.PointLight(0xffa04a, 2.4, 6, 1.5);
  lumiere.position.y = 0.45;
  lanterne.add(lumiere);
  groupe.add(lanterne);
  return { groupe, feutre: dessus, lanterne: { groupe: lanterne, flamme, lumiere, verre } };
}

// --- Bougie devant chaque joueur, sur son sous-bock : allumée tant qu'il vit ---
const GEO_CIRE = tour([[0, 0], [0.085, 0], [0.09, 0.02], [0.076, 0.045], [0.07, 0.19], [0.078, 0.215], [0.06, 0.226], [0.035, 0.212], [0, 0.208]], 24);
const GEO_FLAMME = new THREE.SphereGeometry(0.026, 12, 10);
let MAT_CIRE = null, MAT_FLAMME = null, MAT_HALO = null;
export function creerBougie(couleur) {
  if (!MAT_CIRE) {
    MAT_CIRE = mat(0xf3e2c0, { roughness: 0.5, emissive: 0xffa858, emissiveIntensity: 0.04 });
    MAT_FLAMME = lueur(0xffc050, 2.2);
    MAT_HALO = new THREE.SpriteMaterial({ map: TEX_HALO(), color: 0xff9030, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  const g = new THREE.Group();
  const cire = new THREE.Mesh(GEO_CIRE, MAT_CIRE);
  cire.position.y = 0.02;
  cire.castShadow = true;
  const flamme = new THREE.Mesh(GEO_FLAMME, MAT_FLAMME);
  flamme.scale.y = 1.8;
  flamme.position.y = 0.285;
  const halo = new THREE.Sprite(MAT_HALO);
  halo.scale.set(0.36, 0.36, 1);
  halo.position.y = 0.3;
  g.add(sousBock(couleur), cire, flamme, halo);
  g.userData = { flamme, halo, allumee: true };
  return g;
}
export function allumerBougie(b, allumee) {
  b.userData.allumee = allumee;
  b.userData.flamme.visible = allumee;
  b.userData.halo.visible = allumee;
}

let texHalo = null;
function TEX_HALO() {
  if (!texHalo) {
    texHalo = texture((ctx, L) => {
      const g = ctx.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
    }, 128);
  }
  return texHalo;
}

// --- Pierre tombale (un joueur mort) : dalle arrondie, gravée de son rôle ---
let MAT_PIERRE = null;
export function creerTombe(emoji) {
  if (!MAT_PIERRE) MAT_PIERRE = mat(0xb4bacb, { roughness: 0.8 });
  const g = new THREE.Group();
  const forme = new THREE.Shape();
  forme.moveTo(-0.12, 0); forme.lineTo(-0.12, 0.17); forme.absarc(0, 0.17, 0.12, Math.PI, 0, true); forme.lineTo(0.12, 0); forme.lineTo(-0.12, 0);
  const geo = new THREE.ExtrudeGeometry(forme, { depth: 0.05, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4, curveSegments: 16 });
  geo.translate(0, 0, -0.025);
  const dalle = new THREE.Mesh(geo, MAT_PIERRE);
  dalle.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.21), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: texture((ctx, L) => {
      ctx.clearRect(0, 0, L, L);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `${L * 0.62}px serif`;
      ctx.fillText(emoji || '✝', L / 2, L / 2 + L * 0.04);
    }, 128),
  }));
  face.position.set(0, 0.17, 0.05);
  g.add(dalle, face, ombreContact(0.24, 0.5));
  return g;
}

// --- Tabouret de bois rustique ---
let MAT_TABOURET = null;
export function creerTabouretVeillee(dir, rayon = 2.42, solY = -1.2) {
  if (!MAT_TABOURET) MAT_TABOURET = mat(0xffffff, { map: texture(veinage('#8a5230', 7), 256), roughness: 0.6 });
  const c = new THREE.Group();
  const h = 0.62;
  const assise = new THREE.Mesh(tour([[0, h - 0.06], [0.24, h - 0.06], [0.275, h - 0.03], [0.275, h + 0.015], [0.24, h + 0.045], [0, h + 0.03]], 28), MAT_TABOURET);
  assise.castShadow = true;
  c.add(assise);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2;
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, h, 10), MAT_TABOURET);
    pied.position.set(Math.cos(a) * 0.16, h / 2, Math.sin(a) * 0.16);
    pied.rotation.z = Math.cos(a) * 0.14;
    pied.rotation.x = -Math.sin(a) * 0.14;
    c.add(pied);
  }
  fusionner(THREE, c);
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  return c;
}

function couper(ctx, texte, largeur) {
  const mots = String(texte || '').split(/\s+/);
  const lignes = [];
  let ligne = '';
  mots.forEach(m => {
    const essai = ligne ? ligne + ' ' + m : m;
    if (ctx.measureText(essai).width > largeur && ligne) { lignes.push(ligne); ligne = m; } else ligne = essai;
  });
  if (ligne) lignes.push(ligne);
  return lignes;
}

// --- Le décor ---
export function creerDecorVeillee(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group(), vivant = new THREE.Group();
  decor.add(vivant);
  const r = aleatoire(31);
  const pose = (m, x, y, z) => { m.position.set(x, y, z); fixe.add(m); return m; };

  // Sol : une pelouse au clair de lune et la place pavée du hameau.
  const sol = new THREE.Mesh(new THREE.CircleGeometry(30, 64), mat(0xffffff, {
    roughness: 1, map: texture(grain('#4f8f58', { intensite: 0.05, graine: 9, nb: 5000 }), 512, 512, [12, 12]),
  }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = solY;
  sol.receiveShadow = true;
  const place = new THREE.Mesh(new THREE.CircleGeometry(4.3, 72), mat(0xffffff, {
    roughness: 0.9,
    map: texture((ctx, L) => {
      ctx.fillStyle = '#6d6a80'; ctx.fillRect(0, 0, L, L);
      const c = L / 2, rr = aleatoire(4), tons = ['#a9a2b0', '#b5adb8', '#9c96a8', '#bdb3b4'];
      // Pavés ronds, en cercles autour de la table.
      for (let rang = 0; rang < 13; rang++) {
        const h = c / 13, r0 = rang * h, n = Math.max(1, Math.round(2 * Math.PI * (r0 + h / 2) / (h * 1.45)));
        for (let k = 0; k < n; k++) {
          const a0 = (k + (rang % 2) / 2) / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n, m = 7 / (r0 + h);
          ctx.fillStyle = ctx.strokeStyle = tons[Math.floor(rr() * 4)];
          ctx.lineJoin = 'round'; ctx.lineWidth = 10;
          ctx.beginPath(); ctx.arc(c, c, r0 + h - 8, a0 + m, a1 - m); ctx.arc(c, c, r0 + 8, a1 - m, a0 + m, true); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    }, 1024),
  }));
  place.rotation.x = -Math.PI / 2;
  place.position.y = solY + 0.006;
  place.receiveShadow = true;
  const bordure = new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.09, 10, 96), mat(0x8d889c, { roughness: 0.9 }));
  bordure.rotation.x = Math.PI / 2;
  bordure.scale.z = 0.7;
  fixe.add(sol, place);
  pose(bordure, 0, solY, 0);

  // Forêt de sapins tout ronds, en trois étages (géométries partagées).
  const matsSapin = [mat(0x1f6a56, { roughness: 0.9 }), mat(0x2a7d5c, { roughness: 0.9 }), mat(0x1b5a5c, { roughness: 0.9 })];
  const matTronc = mat(0x6a3f26, { roughness: 1 });
  const geoEtage = tour([[0, 0], [0.8, 0], [0.92, 0.07], [0.88, 0.2], [0.5, 0.78], [0.16, 1.2], [0, 1.28]], leger ? 10 : 16);
  const geoTronc = new THREE.CylinderGeometry(0.14, 0.18, 0.7, 8);
  const nbArbres = leger ? 22 : 46;
  for (let k = 0; k < nbArbres; k++) {
    const a = k / nbArbres * Math.PI * 2 + r() * 0.12;
    // Pas d'arbre devant la caméra.
    const d = 8.4 + r() * 5.1;
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (z > 3 && Math.abs(x) < 6) continue;
    const arbre = new THREE.Group();
    const tronc = new THREE.Mesh(geoTronc, matTronc);
    tronc.position.y = 0.35;
    arbre.add(tronc);
    [[1, 0.5], [0.76, 1.25], [0.52, 1.95]].forEach(([e, y]) => {
      const c = new THREE.Mesh(geoEtage, matsSapin[k % 3]);
      c.scale.set(e, e * 0.95, e);
      c.position.y = y;
      arbre.add(c);
    });
    arbre.scale.setScalar(0.8 + r() * 0.75);
    arbre.position.set(x, solY, z);
    fixe.add(arbre);
  }

  // Chaumières : murs clairs à colombages, gros toit arrondi, fenêtres allumées.
  const matMur = mat(0xf0dfc0, { roughness: 0.9 });
  const matsToit = [0xc9663a, 0x4a63b0, 0xd79a3c].map(c => mat(c, { roughness: 0.8 }));
  const matPoutre = mat(0x6a3a22, { roughness: 0.8 });
  const matFenetre = lueur(0xffbe5a, 1.3), geoFenetre = new THREE.CircleGeometry(0.21, 20);
  const maisons = [[-3.9, -5.5, 0], [3.95, -5.4, 1], [-6.6, -2.2, 2], [6.7, -2.4, 0], [0.4, -9.6, 2]];
  maisons.slice(0, leger ? 3 : 5).forEach(([x, z, teinte]) => {
    const m = new THREE.Group();
    const L = 2.3 + r() * 0.5, P = 1.9, H = 1.45;
    const murs = new THREE.Mesh(boite(L, H + 0.1, P, 0.12), matMur);
    murs.position.y = H / 2;
    const profil = new THREE.Shape();
    profil.moveTo(-P / 2 - 0.12, 0); profil.lineTo(0, 1.15); profil.lineTo(P / 2 + 0.12, 0); profil.lineTo(-P / 2 - 0.12, 0);
    const toit = new THREE.Mesh(new THREE.ExtrudeGeometry(profil, { depth: L + 0.1, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.13, bevelSegments: 4 }), matsToit[teinte]);
    toit.rotation.y = Math.PI / 2;
    toit.position.set(-(L + 0.1) / 2, H + 0.08, 0);
    const cheminee = new THREE.Mesh(boite(0.34, 0.9, 0.34, 0.08), mat(0x9a8f9c));
    cheminee.position.set(L * 0.28, H + 0.95, -0.25);
    const porte = new THREE.Mesh(boite(0.5, 0.95, 0.1, 0.045), matPoutre);
    porte.position.set(-L * 0.24, 0.42, P / 2 + 0.01);
    const seuil = new THREE.Mesh(boite(0.75, 0.12, 0.35, 0.05), mat(0x9a96a8));
    seuil.position.set(-L * 0.24, 0.04, P / 2 + 0.15);
    m.add(murs, toit, cheminee, porte, seuil);
    [[0, H - 0.08, L], [0, 0.08, L]].forEach(([bx, by, l]) => { const b = new THREE.Mesh(boite(l + 0.04, 0.12, 0.08, 0.035), matPoutre); b.position.set(bx, by, P / 2 + 0.01); m.add(b); });
    [-L / 2 + 0.07, 0.02, L / 2 - 0.07].forEach(bx => { const b = new THREE.Mesh(boite(0.12, H, 0.08, 0.035), matPoutre); b.position.set(bx, H / 2, P / 2 + 0.01); m.add(b); });
    const f = mobile(new THREE.Mesh(geoFenetre, matFenetre));
    f.position.set(L * 0.25, 0.8, P / 2 + 0.03);
    const cadre = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24), matPoutre);
    cadre.position.copy(f.position);
    const croix = new THREE.Mesh(boite(0.42, 0.035, 0.03, 0.01), matPoutre), croix2 = new THREE.Mesh(boite(0.035, 0.42, 0.03, 0.01), matPoutre);
    croix.position.set(f.position.x, 0.8, P / 2 + 0.04); croix2.position.copy(croix.position);
    m.add(f, cadre, croix, croix2);
    m.position.set(x, solY, z);
    m.lookAt(0, solY, 0);
    fixe.add(m);
  });

  // Quelques tonneaux de bière et des buissons au bord de la place.
  const matFut = mat(0xb06a34, { roughness: 0.6 }), matCercle = mat(0x3a3644, { metalness: 0.4, roughness: 0.5 });
  const geoFut = tour([[0, 0], [0.24, 0], [0.27, 0.03], [0.33, 0.36], [0.27, 0.69], [0.24, 0.72], [0, 0.7]], 24), geoCercle = new THREE.TorusGeometry(0.305, 0.022, 8, 28);
  [[-2.75, -3.75, 1], [-3.35, -3.4, 0.85], [2.95, -3.7, 1], [3.6, 2.9, 1]].forEach(([x, z, e]) => {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(geoFut, matFut));
    [0.17, 0.55].forEach(y => { const c = new THREE.Mesh(geoCercle, matCercle); c.rotation.x = Math.PI / 2; c.position.y = y; f.add(c); });
    f.scale.setScalar(e);
    pose(f, x, solY, z);
    const o = ombreContact(0.55, 0.45); pose(o, x, solY + 0.02, z);
  });
  const geoBuisson = new THREE.SphereGeometry(0.42, 14, 10);
  for (let k = 0; k < (leger ? 9 : 18); k++) {
    const a = k / 18 * Math.PI * 2 + 0.17, d = 4.75 + r() * 0.5, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (Math.abs(x) < 2.4 && z < 0 || z > 3.4) continue;
    const b = new THREE.Mesh(geoBuisson, matsSapin[1 + k % 2]);
    b.scale.set(1 + r() * 0.5, 0.75 + r() * 0.35, 1);
    pose(b, x, solY + 0.18, z);
  }

  // Ciel : étoiles et pleine lune avec son halo.
  const nbEtoiles = leger ? 250 : 700;
  const pos = new Float32Array(nbEtoiles * 3);
  for (let k = 0; k < nbEtoiles; k++) {
    const a = r() * Math.PI * 2, h = 0.15 + r() * 0.85;
    const R = 26;
    pos[k * 3] = Math.cos(a) * R * Math.sqrt(1 - h * h);
    pos[k * 3 + 1] = solY + h * R * 0.7;
    pos[k * 3 + 2] = Math.sin(a) * R * Math.sqrt(1 - h * h);
  }
  const geoEtoiles = new THREE.BufferGeometry();
  geoEtoiles.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const matEtoiles = new THREE.PointsMaterial({ color: 0xeaf0ff, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.9, fog: false, depthWrite: false });
  const etoiles = new THREE.Points(geoEtoiles, matEtoiles);
  vivant.add(etoiles);
  const lune = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 20), new THREE.MeshBasicMaterial({
    color: 0xffffff, fog: false, transparent: true,
    map: texture((ctx, L) => {
      ctx.fillStyle = '#e8eefa'; ctx.fillRect(0, 0, L, L);
      const rr = aleatoire(5);
      for (let k = 0; k < 26; k++) {
        ctx.fillStyle = `rgba(120,130,160,${0.12 + rr() * 0.18})`;
        ctx.beginPath(); ctx.arc(rr() * L, rr() * L, 4 + rr() * 22, 0, Math.PI * 2); ctx.fill();
      }
    }, 256),
  }));
  lune.position.set(-7, solY + 9.5, -16);
  const haloLune = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_HALO(), color: 0x9ab8ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  haloLune.scale.set(9, 9, 1);
  haloLune.position.copy(lune.position);
  vivant.add(lune, haloLune);
  // Liseré de lune, dans le dos des objets : il détoure la table et les toits.
  const clairDeLune = new THREE.DirectionalLight(LUNE, 1.1);
  clairDeLune.position.set(-5, 6, -6);
  decor.add(clairDeLune);

  // Des yeux rouges qui clignent entre les arbres (la nuit seulement).
  const yeux = [];
  const matOeil = new THREE.MeshBasicMaterial({ color: new THREE.Color(SANG).multiplyScalar(2.2), transparent: true, fog: false });
  const geoOeil = new THREE.SphereGeometry(0.06, 10, 8);
  for (let k = 0; k < (leger ? 3 : 6); k++) {
    const a = (k / 6) * Math.PI * 1.6 - Math.PI * 0.8 + Math.PI + (r() - 0.5) * 0.3;
    const d = 7.4 + r() * 1.2;
    const paire = new THREE.Group();
    const o1 = new THREE.Mesh(geoOeil, matOeil);
    const o2 = new THREE.Mesh(geoOeil, matOeil);
    o1.position.x = -0.1; o2.position.x = 0.1;
    paire.add(o1, o2);
    paire.position.set(Math.sin(a) * d, solY + 0.55 + r() * 0.4, Math.cos(a) * d);
    paire.lookAt(0, solY + 0.6, 0);
    vivant.add(paire);
    yeux.push({ paire, phase: r() * 20, periode: 5 + r() * 7 });
  }

  // L'avis du village : panneau de bois sur deux poteaux, une affiche dessus.
  const avisCanvas = document.createElement('canvas');
  avisCanvas.width = 1024; avisCanvas.height = 640;
  const avisTex = new THREE.CanvasTexture(avisCanvas);
  avisTex.colorSpace = THREE.SRGBColorSpace;
  let contenu = { titre: nom, lignes: ['La nuit va tomber', 'sur le hameau…'], bas: '' };
  const dessinerAvis = () => {
    const ctx = avisCanvas.getContext('2d'), L = 1024, H = 640;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#efdcae'); g.addColorStop(1, '#d4b97c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    const rr = aleatoire(3);
    for (let k = 0; k < 1500; k++) {
      ctx.fillStyle = `rgba(90,60,20,${rr() * 0.07})`;
      ctx.fillRect(rr() * L, rr() * H, 2 + rr() * 4, 2 + rr() * 4);
    }
    ctx.strokeStyle = 'rgba(90,50,20,0.6)'; ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, L - 44, H - 44);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5a1a10';
    ctx.font = `700 70px ${POLICE_TITRE}`;
    ctx.fillText(contenu.titre || '', L / 2, 96, L - 100);
    ctx.fillStyle = '#2a1a0a';
    let taille = 58;
    const police = t => `700 ${t}px ${POLICE_TEXTE}`;
    ctx.font = police(taille);
    const decouper = () => { let ls = []; (contenu.lignes || []).forEach(t => { ls = ls.concat(couper(ctx, t, L - 140)); }); return ls; };
    let lignes = decouper();
    while (lignes.length > 6 && taille > 34) { taille -= 4; ctx.font = police(taille); lignes = decouper(); }
    const haut = 330 - (Math.min(lignes.length, 7) - 1) * taille * 0.56;
    lignes.slice(0, 7).forEach((l, k) => ctx.fillText(l, L / 2, haut + k * taille * 1.12, L - 100));
    if (contenu.bas) {
      ctx.fillStyle = '#7a2a18';
      ctx.font = `600 42px ${POLICE_TEXTE}`;
      ctx.fillText(contenu.bas, L / 2, H - 70, L - 100);
    }
    // Clous aux quatre coins.
    ctx.fillStyle = '#3a2a1a';
    [[50, 50], [L - 50, 50], [50, H - 50], [L - 50, H - 50]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); });
    avisTex.needsUpdate = true;
  };
  dessinerAvis();
  quandPolicesVeillee(dessinerAvis);
  const bois = mat(0x8a5230, { roughness: 0.7 });
  const avis = new THREE.Group();
  const cadreAvis = new THREE.Mesh(boite(4.3, 2.9, 0.2, 0.09), bois);
  cadreAvis.position.set(0, 2.6, -0.06);
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.6), new THREE.MeshStandardMaterial({ map: avisTex, roughness: 0.9, emissive: 0xffffff, emissiveMap: avisTex, emissiveIntensity: 0.3 }));
  panneau.position.set(0, 2.6, 0.05);
  const toitAvis = new THREE.Mesh(boite(4.9, 0.22, 0.8, 0.1), matsToit[0]);
  toitAvis.position.set(0, 4.12, 0.12);
  toitAvis.rotation.x = 0.25;
  avis.add(cadreAvis, panneau, toitAvis);
  for (const x of [-1.95, 1.95]) {
    const poteau = new THREE.Mesh(boite(0.24, 4.0, 0.24, 0.08), bois);
    poteau.position.set(x, 2.0, -0.12);
    avis.add(poteau);
  }
  // Une torche de chaque côté de l'avis.
  const torches = [], flammes = new THREE.Group();
  for (const x of [-2.32, 2.32]) {
    const manche = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.5, 12), matPoutre);
    manche.position.set(x, 3.0, 0.1);
    const feu = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), lueur(0xffa040, 1.8));
    feu.position.set(x, 3.34, 0.1);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_HALO(), color: 0xff8a30, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(0.9, 0.9, 1);
    halo.position.copy(feu.position);
    avis.add(manche);
    flammes.add(feu, halo);
    torches.push({ feu, halo });
  }
  const lumAvis = new THREE.PointLight(0xff9a40, 1.6, 7, 1.4);
  lumAvis.position.set(0, 3.2, 1.2);
  flammes.add(lumAvis);
  avis.position.set(0, solY, -5.4);
  flammes.position.copy(avis.position);
  fixe.add(avis);
  vivant.add(flammes);
  fusionner(THREE, fixe);
  decor.add(fixe);

  scene.add(decor);

  function ecrireEcran(nouveau) {
    contenu = Object.assign({ titre: nom, lignes: [], bas: '' }, nouveau);
    dessinerAvis();
  }

  // Nuit (1) ou matin (0), en douceur.
  let nuit = 1, cibleNuit = 1;
  const cNuit = new THREE.Color(FOND_NUIT), cJour = new THREE.Color(FOND_JOUR), tmp = new THREE.Color(), cMatin = new THREE.Color(0xffe0b0), cPart = new THREE.Color();
  const entre = (c, cle) => c.setHex(MATIN[cle]).lerp(cPart.setHex(NUIT[cle]), nuit);
  function regler(k) { cibleNuit = k; }
  function appliquerNuit() {
    tmp.copy(cJour).lerp(cNuit, nuit);
    if (scene.background && scene.background.isColor) scene.background.copy(tmp);
    if (scene.fog) scene.fog.color.copy(tmp);
    matEtoiles.opacity = 0.9 * nuit;
    lune.material.opacity = 0.25 + 0.75 * nuit;
    haloLune.material.opacity = 0.5 * nuit;
    clairDeLune.intensity = 0.5 + 0.6 * nuit;
    clairDeLune.color.setHex(LUNE).lerp(cMatin, 1 - nuit);
    const { lampe, piece, face, base } = lumieres;
    entre(lampe.color, 'lampe'); entre(piece.color, 'piece'); entre(piece.groundColor, 'sol'); face.color.copy(lampe.color);
    lampe.intensity = base.lampe * (1 + 0.35 * (1 - nuit));
    if (MAT_HALO) MAT_HALO.opacity = 0.18 + 0.22 * nuit;
    piece.intensity = base.piece * (1 + 0.35 * (1 - nuit));
    matFenetre.color.setHex(0xffbe5a).multiplyScalar(0.8 + 0.5 * nuit);
    matOeil.opacity = nuit > 0.6 ? (nuit - 0.6) / 0.4 : 0;
  }
  appliquerNuit();

  function animer(t) {
    if (Math.abs(nuit - cibleNuit) > 0.002) { nuit += (cibleNuit - nuit) * 0.03; appliquerNuit(); }
    yeux.forEach(y => {
      const c = (t + y.phase) % y.periode;
      // Ouverts un moment, puis fermés ; un clignement rapide au milieu.
      const ouverts = c < y.periode * 0.45 && !(c > 1.2 && c < 1.32);
      y.paire.visible = ouverts && nuit > 0.6;
    });
    if (leger) return;
    matFenetre.color.setHex(0xffbe5a).multiplyScalar((0.8 + 0.5 * nuit) * (1 + Math.sin(t * 1.3) * 0.06));
    torches.forEach((tc, k) => {
      const v = 1 + Math.sin(t * 13 + k * 2) * 0.12 + Math.sin(t * 7.3 + k) * 0.08;
      tc.feu.scale.set(1, 1.6 * v, 1);
      tc.halo.material.opacity = 0.5 * v;
    });
    lumAvis.intensity = 1.5 + Math.sin(t * 11) * 0.15;
  }
  return { decor, animer, ecrireEcran, regler, lumiere: lumAvis };
}
