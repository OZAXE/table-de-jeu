// =====================================================================
// Thème « Tournée » (La Tournée) : l'arrière-salle d'un bar de quartier un
// soir de tournée des bars. Mur de briques, enseignes néon des bars de la
// rue (une par couleur), guirlande d'ampoules, jukebox, sol en damier.
// La table ronde porte le plateau de jeu : une boucle de cases peintes.
//
// Lumière, pintes et sous-bocks viennent des bases communes (da/patte.js). Ce
// qui ne bouge pas est cousu en peu d'ordres de dessin (commun/fusion3d.js).
// Version légère : pas de reflets calculés, moins d'ampoules, pas de
// clignotement des néons.
// =====================================================================
import * as THREE from 'three';
import { aleatoire, texture, mat, lueur, grain, ambiance, ombreAuSol, quandPolices } from './outils.js';
import { boite } from '../patte.js';
import { fusionner } from '../../commun/fusion3d.js';

export const FOND = 0x24122c;
export const POLICE_TITRE = "'Luckiest Guy', 'Arial Black', Impact, sans-serif";
export const POLICE_TEXTE = "Outfit, 'Segoe UI', system-ui, sans-serif";
export const quandPolicesTournee = (fn) => quandPolices(['48px "Luckiest Guy"', '700 48px Outfit'], fn);

export function preparerAmbianceTournee(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0, sol: 0, intensite: 0, leger });
}
const tour = (points, segments = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

// --- Table ronde : gros chant laqué rouge, tapis bleu, la route en pointillés ---
export function creerTableTournee(rayon, { rayonFeutre = rayon - 0.18, leger = false } = {}) {
  const groupe = new THREE.Group();
  const laque = mat(0xb5303a, { roughness: 0.28 });
  const chant = new THREE.Mesh(tour([[rayon - 0.35, -0.15], [rayon, -0.15], [rayon + 0.08, -0.12], [rayon + 0.11, -0.04], [rayon + 0.08, 0.03], [rayon, 0.05], [rayon - 0.12, 0.035], [rayon - 0.17, 0]], 96), laque);
  chant.receiveShadow = true;
  chant.castShadow = !leger;
  const feutre = new THREE.Mesh(new THREE.CircleGeometry(rayon - 0.14, 96), mat(0xffffff, {
    roughness: 0.92,
    map: texture((ctx, L) => {
      grain('#2c4aa6', { intensite: 0.04, graine: 4, nb: 5000 })(ctx, L, L);
      const c = L / 2, rond = (r) => { ctx.beginPath(); ctx.arc(c, c, c * r, 0, Math.PI * 2); };
      ctx.strokeStyle = '#ffd680'; ctx.lineWidth = 6; rond(0.94); ctx.stroke();
      // La tournée des bars : une route en pointillés et ses arrêts de couleur.
      ctx.strokeStyle = '#fbf3e2'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([2, 24]); rond(0.5); ctx.stroke(); ctx.setLineDash([]);
      ['#e2483a', '#2fae5c', '#f0b81e', '#a45ce0', '#f47c20', '#18b3b8'].forEach((coul, k) => {
        const a = k / 6 * Math.PI * 2 + 0.3;
        ctx.beginPath(); ctx.arc(c + Math.cos(a) * c * 0.5, c + Math.sin(a) * c * 0.5, c * 0.06, 0, Math.PI * 2);
        ctx.fillStyle = coul; ctx.fill(); ctx.strokeStyle = '#fbf3e2'; ctx.lineWidth = 7; ctx.stroke();
      });
      // La capsule d'or au centre.
      ctx.fillStyle = '#ffc94a'; ctx.beginPath();
      for (let k = 0; k <= 84; k++) { const a = k / 84 * Math.PI * 2, r = c * (0.2 + Math.sin(k * Math.PI / 2) * 0.012); ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      ctx.fill();
      ctx.fillStyle = '#b5303a'; rond(0.155); ctx.fill();
      ctx.fillStyle = '#ffc94a'; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = c * (k % 2 ? 0.05 : 0.115); ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      ctx.fill();
    }, 1024),
  }));
  feutre.rotation.x = -Math.PI / 2;
  feutre.position.y = 0.008;
  feutre.receiveShadow = true;
  const laiton = mat(0xe0b050, { metalness: 0.7, roughness: 0.3 });
  const bord = new THREE.Mesh(new THREE.TorusGeometry(rayon - 0.14, 0.018, 10, 96), laiton);
  bord.rotation.x = Math.PI / 2; bord.position.y = 0.01;
  const pied = new THREE.Mesh(tour([[0, -1.2], [0.75, -1.2], [0.72, -1.12], [0.2, -1.02], [0.14, -0.6], [0.2, -0.25], [0.55, -0.1], [0, -0.1]], 28), mat(0x3a2434, { roughness: 0.45 }));
  groupe.add(chant, feutre, bord, pied, ombreAuSol(rayon * 1.35, -1.19));
  return { groupe, feutre };
}

// --- Tabouret de bar : gros coussin rouge, cerclé de laiton ---
let MAT_COUSSIN = null, MAT_LAITON = null;
export function creerTabouretTournee(dir, rayon = 2.42, solY = -1.2) {
  if (!MAT_COUSSIN) { MAT_COUSSIN = mat(0xd8434a, { roughness: 0.5 }); MAT_LAITON = mat(0xe0b050, { roughness: 0.3, metalness: 0.7 }); }
  const c = new THREE.Group();
  const h = 0.74;
  c.add(new THREE.Mesh(tour([[0, h - 0.03], [0.24, h - 0.03], [0.285, h], [0.29, h + 0.05], [0.24, h + 0.1], [0.1, h + 0.12], [0, h + 0.12]], 28), MAT_COUSSIN));
  c.add(new THREE.Mesh(tour([[0, 0], [0.26, 0], [0.25, 0.04], [0.06, 0.08], [0.045, h - 0.05], [0.24, h - 0.03]], 24), MAT_LAITON));
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), MAT_LAITON);
  anneau.rotation.x = Math.PI / 2; anneau.position.y = h * 0.4;
  c.add(anneau);
  fusionner(THREE, c);
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  return c;
}

// --- Le décor ---
export function creerDecorTournee(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const r = aleatoire(91);
  const Z_MUR = -6.2;

  // Sol en damier noir et crème, un peu usé.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(0xffffff, {
    roughness: 0.45, metalness: 0.05,
    map: texture((ctx, L) => {
      const n = 8, p = L / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#6b2a5c' : '#ecdcc0';
        ctx.fillRect(i * p, j * p, p, p);
      }
      grain('rgba(0,0,0,0)', { intensite: 0.04, graine: 2, nb: 3000 })(ctx, L, L);
    }, 512, 512, [9, 9]),
  }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = solY;
  sol.receiveShadow = true;
  fixe.add(sol);

  // Mur de briques.
  const briques = texture((ctx, L, H) => {
    ctx.fillStyle = '#6a2f45'; ctx.fillRect(0, 0, L, H);
    const bh = 64, bl = 128;
    for (let y = 0, rang = 0; y < H; y += bh, rang++) {
      for (let x = (rang % 2) * -bl / 2; x < L; x += bl) {
        ctx.fillStyle = '#' + new THREE.Color(0xc8604e).multiplyScalar(0.86 + r() * 0.2).getHexString();
        ctx.beginPath(); ctx.roundRect(x + 4, y + 4, bl - 8, bh - 8, 10); ctx.fill();
      }
    }
  }, 512, 512, [5, 2]);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 8), mat(0xffffff, { map: briques, roughness: 0.9 }));
  mur.position.set(0, solY + 4, Z_MUR);
  fixe.add(mur);
  // Soubassement en bois et sa cimaise.
  const bas = new THREE.Mesh(boite(26, 1.5, 0.3, 0.08), mat(0x3f6f7a, { roughness: 0.6 })), cimaise = new THREE.Mesh(boite(26, 0.16, 0.42, 0.07), mat(0xe0b050, { roughness: 0.4, metalness: 0.4 }));
  bas.position.set(0, solY + 0.75, Z_MUR + 0.1); cimaise.position.set(0, solY + 1.55, Z_MUR + 0.12);
  fixe.add(bas, cimaise);
  // Banquettes le long du mur, une petite table entre les deux.
  for (const x of [-2.6, 2.6]) {
    const cuir = mat(0xd8434a, { roughness: 0.5 });
    const assise = new THREE.Mesh(boite(2.6, 0.55, 0.95, 0.18, 4), cuir), dos = new THREE.Mesh(boite(2.6, 1.15, 0.4, 0.18, 4), cuir);
    assise.position.set(x, solY + 0.35, Z_MUR + 0.85); dos.position.set(x, solY + 0.95, Z_MUR + 0.5);
    fixe.add(assise, dos);
  }
  const fut = new THREE.Mesh(tour([[0, 0], [0.32, 0], [0.42, 0.45], [0.32, 0.9], [0, 0.9]], 28), mat(0xb06a34, { roughness: 0.6 }));
  fut.position.set(0, solY, Z_MUR + 0.95);
  fixe.add(fut);
  for (const y of [0.2, 0.7]) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.03, 8, 28), mat(0x3a2434)); c.rotation.x = Math.PI / 2; c.position.set(0, solY + y, Z_MUR + 0.95); fixe.add(c); }
  for (const cote of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), mat(0xffffff, { map: briques, roughness: 0.9 }));
    lat.rotation.y = -cote * Math.PI / 2;
    lat.position.set(cote * 9, solY + 4, -1);
    fixe.add(lat);
  }

  // Enseignes néon des bars de la tournée.
  const neons = [];
  const enseigne = (texte, couleur, x, y, l = 2.2, h = 0.6) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({
      transparent: true,
      map: texture((ctx, L, H) => {
        ctx.clearRect(0, 0, L, H);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `86px ${POLICE_TITRE}`;
        ctx.shadowColor = couleur; ctx.shadowBlur = 28;
        ctx.strokeStyle = couleur; ctx.lineWidth = 6;
        ctx.strokeText(texte, L / 2, H / 2 + 6, L - 30);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(texte, L / 2, H / 2 + 6, L - 30);
      }, 512, 128),
    }));
    m.position.set(x, y, Z_MUR + 0.06);
    decor.add(m);
    neons.push({ m, phase: r() * 10 });
    return m;
  };
  enseigne(nom || 'LA TOURNÉE', '#ffb030', 0, solY + 4.6, 4.4, 1.1);
  enseigne('BAR', '#ff3c6a', -4.6, solY + 3.4);
  enseigne('PUB', '#3cff8a', 4.6, solY + 3.4);
  enseigne('CAVE', '#3cb8ff', -4.6, solY + 2.3);
  enseigne('CAFÉ', '#d77cff', 4.6, solY + 2.3);

  // Jukebox à gauche.
  const juke = new THREE.Group();
  const corps = new THREE.Mesh(boite(1.15, 1.8, 0.75, 0.1), mat(0xb5303a, { roughness: 0.3 }));
  corps.position.y = 0.9;
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 32, 1, false, 0, Math.PI), mat(0xb5303a, { roughness: 0.3 }));
  dome.rotation.set(Math.PI / 2, 0, Math.PI / 2); dome.position.y = 1.8;
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), lueur(0xffb84a, 1.1));
  vitre.position.set(0, 1.3, 0.36);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 10, 32, Math.PI), lueur(0x3cb8ff, 1.5));
  arc.position.set(0, 1.8, 0.36);
  juke.add(corps, dome, vitre, arc);
  juke.position.set(-6.2, solY, Z_MUR + 1.2);
  juke.rotation.y = 0.35;
  fixe.add(juke);

  // Guirlande d'ampoules.
  const ampoules = [];
  const nbAmp = leger ? 9 : 19;
  for (let k = 0; k < nbAmp; k++) {
    const x = -8 + k * (16 / (nbAmp - 1));
    const y = solY + 5.6 - Math.sin(k / (nbAmp - 1) * Math.PI * 4) ** 2 * 0.4;
    const couleur = [0xffc870, 0xff6a6a, 0x6aff9a, 0x6ac8ff][k % 4];
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), lueur(couleur, 2));
    a.position.set(x, y, Z_MUR + 0.35);
    decor.add(a);
    ampoules.push({ a, couleur });
  }

  // Suspension au-dessus de la table.
  const lampe = new THREE.Group();
  const abat = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.32, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd8434a, metalness: 0, roughness: 0.45, side: THREE.DoubleSide }));
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), lueur(0xfff0cc, 2.4));
  ampoule.position.y = -0.1;
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2, 6), mat(0x111111));
  fil.position.y = 1.15;
  lampe.add(abat, ampoule, fil);
  lampe.position.set(0, 3.0, -0.3);
  decor.add(lampe);
  fusionner(THREE, fixe);
  decor.add(fixe);

  scene.add(decor);

  function animer(t) {
    if (leger) return;
    neons.forEach((n, k) => {
      // Un néon fatigué grésille de temps en temps.
      const g = Math.sin(t * 13 + n.phase) > 0.985 ? 0.35 : 1;
      n.m.material.opacity = g * (0.9 + Math.sin(t * 2 + k) * 0.1);
    });
    ampoules.forEach(({ a, couleur }, k) => {
      a.material.color.set(couleur).multiplyScalar(1.6 + Math.sin(t * 2.2 + k * 1.3) * 0.5);
    });
  }
  return { decor, animer };
}
