// =====================================================================
// Thème « Plateau » (Qui de nous ?) : un plateau de jeu télé en direct, tout
// en violet, rose et bleu. Grand écran LED au fond où la carte s'affiche,
// colonnes arrondies à ampoules, projecteurs, public sur les côtés, pupitre
// rond au bord rose bordé d'ampoules. Le centre du pupitre reste libre : les
// jetons de vote y passent avant de filer vers le désigné. Les lumières
// viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de projecteurs et de
// public, pas de balayage des faisceaux.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { aleatoire, texture, mat, mate, lueur, coudre, ambiance, ombreAuSol, quandPolices } from './outils.js';

export const FOND = 0x1d1250;
export const POLICE_TITRE = "Bungee, Impact, 'Arial Black', sans-serif";
export const POLICE_TEXTE = "Outfit, 'Segoe UI', system-ui, sans-serif";
export const CYAN = 0x3ce8ff;
export const MAGENTA = 0xff3ca8;
export const quandPolicesPlateau = (fn) => quandPolices(['48px Bungee', '700 48px Outfit'], fn);

export function preparerAmbiancePlateau(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x3a2a7a, sol: 0x080414, intensite: 0, leger });
}

const rayons = (ctx, L, a, b, nb) => {
  const c = L / 2;
  for (let k = 0; k < nb; k++) {
    ctx.fillStyle = k % 2 ? a : b;
    ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, c, k / nb * Math.PI * 2, (k + 1.02) / nb * Math.PI * 2); ctx.closePath(); ctx.fill();
  }
};

// --- Pupitre rond : dessus violet en rayons, bord rose épais bordé d'ampoules ---
export function creerTablePlateau(rayon, { rayonFeutre = rayon - 0.22, leger = false } = {}) {
  const groupe = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const rose = mat(0xe0357f, { roughness: 0.3 });
  const chant = new THREE.Mesh(new THREE.LatheGeometry([V(rayon - 0.3, -0.2), V(rayon, -0.2), V(rayon + 0.09, -0.15), V(rayon + 0.12, -0.05), V(rayon + 0.09, 0.03), V(rayon, 0.05), V(rayonFeutre + 0.03, 0.04), V(rayonFeutre, 0)], 96), rose);
  chant.receiveShadow = true; chant.castShadow = !leger;
  const dessus = new THREE.Mesh(new THREE.CylinderGeometry(rayonFeutre + 0.01, rayonFeutre + 0.01, 0.01, 96), mate(0xffffff, {
    map: texture((ctx, L) => {
      const c = L / 2;
      rayons(ctx, L, '#4a35b4', '#3f2ba3', 24);
      const cercle = (r, l, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(c, c, r * c, 0, Math.PI * 2); ctx.stroke(); };
      cercle(0.985, L * 0.012, '#3ce8ff');
      ctx.fillStyle = '#2f1f86'; ctx.beginPath(); ctx.arc(c, c, c * 0.34, 0, Math.PI * 2); ctx.fill();
      cercle(0.34, L * 0.008, '#ff5cb8'); cercle(0.37, L * 0.004, '#3ce8ff');
    }, 1024),
  }));
  dessus.position.y = 0.005;
  dessus.receiveShadow = true;
  // Ampoules sur le bord, comme une enseigne de spectacle.
  const nb = leger ? 24 : 40;
  const ampoules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 12, 8), lueur(0xffe2a0, 1.5), nb);
  for (let k = 0; k < nb; k++) { const a = (k + 0.5) / nb * Math.PI * 2; ampoules.setMatrixAt(k, new THREE.Matrix4().makeTranslation(Math.sin(a) * (rayon - 0.07), 0.055, Math.cos(a) * (rayon - 0.07))); }
  const socle = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(rayon * 0.66, 0), V(rayon * 0.66, 0.08), V(rayon * 0.5, 0.16), V(rayon * 0.44, 0.6), V(rayon * 0.56, 1.02), V(0, 1.02)], 48), mat(0x5a3fd0, { roughness: 0.4 }));
  socle.position.y = -1.2;
  const lisereBas = new THREE.Mesh(new THREE.TorusGeometry(rayon * 0.67, 0.025, 8, 96), lueur(CYAN, 1.1));
  lisereBas.rotation.x = Math.PI / 2; lisereBas.position.y = -1.15;
  groupe.add(chant, dessus, ampoules, socle, lisereBas, ombreAuSol(rayon * 1.35, -1.18));
  return { groupe, feutre: dessus };
}

// --- Tabouret de candidat : assise rebondie, cerceau à la couleur du joueur ---
let TABOURET = null, GEO_CERCEAU = null;
export function creerTabouretPlateau(dir, rayon = 2.42, solY = -1.2, couleur = CYAN) {
  const h = 0.78;
  if (!TABOURET) {
    const g = new THREE.Group(), creme = mat(0xf3e9ff, { roughness: 0.3 });
    const assise = new THREE.Mesh(new THREE.SphereGeometry(0.29, 28, 14), mat(0x7a5cf0, { roughness: 0.45 })); assise.scale.y = 0.34; assise.position.y = h + 0.02;
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 14), creme); pied.position.y = h / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.06, 28), creme); base.position.y = 0.03;
    const repose = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 24), creme); repose.rotation.x = Math.PI / 2; repose.position.y = h * 0.4;
    g.add(assise, pied, base, repose);
    TABOURET = coudre(g);
    GEO_CERCEAU = new THREE.TorusGeometry(0.285, 0.03, 10, 32);
  }
  const c = new THREE.Group();
  TABOURET.forEach(({ geometrie, materiau }) => c.add(new THREE.Mesh(geometrie, materiau)));
  const anneau = new THREE.Mesh(GEO_CERCEAU, mat(couleur, { roughness: 0.3 }));
  anneau.rotation.x = Math.PI / 2; anneau.position.y = h - 0.02;
  c.add(anneau);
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
export function creerDecorPlateau(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group();
  const r = aleatoire(77);
  const Z_MUR = -6.2;

  // Sol violet, et la piste ronde du plateau : rayons, cercles rose et bleu.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mate(0x33238a));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = solY;
  const piste = new THREE.Mesh(new THREE.CircleGeometry(4.6, 96), mate(0xffffff, {
    map: texture((ctx, L) => {
      const c = L / 2;
      rayons(ctx, L, '#5b41c8', '#4c34b2', 32);
      const cercle = (r, l, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(c, c, r * c, 0, Math.PI * 2); ctx.stroke(); };
      cercle(0.98, L * 0.02, '#e0357f'); cercle(0.945, L * 0.006, '#ffe2a0');
      cercle(0.7, L * 0.012, '#35c9e6');
    }, 1024),
  }));
  piste.rotation.x = -Math.PI / 2;
  piste.position.y = solY + 0.01;
  sol.receiveShadow = piste.receiveShadow = true;
  // Dessinés en dernier : ce que la table cache n'est pas calculé pour rien.
  piste.renderOrder = 1; sol.renderOrder = 2;
  decor.add(sol, piste);

  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 8), mate(0x4a32b0));
  mur.position.set(0, solY + 4, Z_MUR);
  decor.add(mur);

  // Colonnes arrondies en arc de cercle, sous l'écran, coiffées d'ampoules.
  const colonnes = new THREE.Group(), matRose = mat(0xe0357f, { roughness: 0.4 }), matBleu = mat(0x2a9fd0, { roughness: 0.4 }), matViolet = mat(0x6a4ae0, { roughness: 0.4 });
  const places = [];
  for (let k = -5; k <= 5; k++) {
    const a = k * 0.165, x = Math.sin(a) * 5.7, z = -Math.cos(a) * 5.7 + 0.25, h = k % 2 ? 1.15 : 1.5;
    const col = new THREE.Mesh(boite(0.86, h, 0.36, 0.17, 5), k % 2 ? matViolet : k % 4 ? matBleu : matRose);
    col.position.set(x, h / 2, z); col.rotation.y = -a;
    colonnes.add(col);
    for (let j = 0; j < 3; j++) places.push([x + Math.sin(a) * -0.2 , solY + 0.3 + j * (h - 0.6) / 2, z + 0.2]);
  }
  const marche = new THREE.Mesh(new THREE.CylinderGeometry(5.15, 5.25, 0.16, 64, 1, false, Math.PI * 0.68, Math.PI * 0.64), matViolet);
  marche.position.set(0, 0.0, -0.9);
  colonnes.add(marche);
  coudre(colonnes).forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.position.y = solY; decor.add(m); });
  const points = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 12, 8), lueur(0xffe2a0, 1.5), places.length);
  places.forEach((q, k) => points.setMatrixAt(k, new THREE.Matrix4().makeTranslation(...q)));
  decor.add(points);

  // Grand écran LED : la carte s'y affiche.
  const ecrCanvas = document.createElement('canvas');
  ecrCanvas.width = 1024; ecrCanvas.height = 576;
  const ecrTex = new THREE.CanvasTexture(ecrCanvas);
  ecrTex.colorSpace = THREE.SRGBColorSpace;
  let contenu = { titre: nom, lignes: ['Ce soir en direct', 'qui sera désigné ?'], bas: '' };
  const dessinerEcran = () => {
    const ctx = ecrCanvas.getContext('2d'), L = 1024, H = 576;
    const g = ctx.createLinearGradient(0, 0, L, H);
    g.addColorStop(0, '#4a1f9a'); g.addColorStop(0.55, '#2a1670'); g.addColorStop(1, '#7a1a6a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    // Trame de pixels LED
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, L, 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff3ca8'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.font = `64px ${POLICE_TITRE}`;
    ctx.fillText(contenu.titre || '', L / 2, 74, L - 80);
    ctx.shadowColor = '#3ce8ff'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#e8fbff';
    let taille = 60;
    const police = t => `700 ${t}px ${POLICE_TEXTE}`;
    ctx.font = police(taille);
    const decouper = () => { let ls = []; (contenu.lignes || []).forEach(t => { ls = ls.concat(couper(ctx, t, L - 120)); }); return ls; };
    let lignes = decouper();
    while (lignes.length > 5 && taille > 36) { taille -= 4; ctx.font = police(taille); lignes = decouper(); }
    const haut = 300 - (Math.min(lignes.length, 6) - 1) * taille * 0.56;
    lignes.slice(0, 6).forEach((l, k) => ctx.fillText(l, L / 2, haut + k * taille * 1.12, L - 80));
    if (contenu.bas) {
      ctx.shadowColor = '#ff3ca8';
      ctx.fillStyle = '#ffb8e0';
      ctx.font = `600 44px ${POLICE_TEXTE}`;
      ctx.fillText(contenu.bas, L / 2, H - 50, L - 80);
    }
    ctx.shadowBlur = 0;
    ecrTex.needsUpdate = true;
  };
  dessinerEcran();
  quandPolicesPlateau(dessinerEcran);
  const cadre = mat(0x2a1c70, { roughness: 0.4 });
  const ecran = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.375, 0.1),
    [cadre, cadre, cadre, cadre, new THREE.MeshBasicMaterial({ map: ecrTex }), cadre]);
  ecran.position.set(0, solY + 3.5, Z_MUR + 0.08);
  decor.add(ecran);
  const bordEcran = new THREE.Mesh(new THREE.BoxGeometry(6.16, 3.53, 0.04), lueur(MAGENTA, 0.9));
  bordEcran.position.set(0, solY + 3.5, Z_MUR + 0.02);
  decor.add(bordEcran);

  // Arches de projecteurs (structure alu) au-dessus du plateau.
  const alu = mat(0xb8b0e0, { metalness: 0.5, roughness: 0.4 });
  const faisceaux = [];
  const spots = [];
  for (const z of leger ? [-1.2] : [-2.6, 0.2]) {
    const poutre = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.12), alu);
    poutre.position.set(0, 4.6, z);
    decor.add(poutre);
    for (const x of [-6, 6]) {
      const montant = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6 - solY, 0.12), alu);
      montant.position.set(x, (4.6 + solY) / 2, z);
      decor.add(montant);
    }
    const nb = leger ? 3 : 5;
    for (let k = 0; k < nb; k++) {
      const x = -4 + k * (8 / (nb - 1));
      const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.26, 12), mat(0x3a2c80, { roughness: 0.4 }));
      corps.position.set(x, 4.38, z);
      const verre = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), lueur(k % 2 ? CYAN : MAGENTA, 1.8));
      verre.rotation.x = Math.PI / 2;
      verre.position.set(x, 4.245, z);
      decor.add(corps, verre);
      spots.push(verre);
      if (!leger) {
        // Faisceau : cône additif très léger, qui balaie doucement.
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.4, 24, 1, true), new THREE.MeshBasicMaterial({
          color: k % 2 ? CYAN : MAGENTA, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide,
        }));
        cone.geometry.translate(0, -2.7, 0);
        const pivot = new THREE.Group();
        pivot.position.set(x, 4.24, z);
        pivot.add(cone);
        decor.add(pivot);
        faisceaux.push({ pivot, phase: r() * 6, ampl: 0.25 + r() * 0.2 });
      }
    }
  }

  // Gradins du public, dans l'ombre sur les côtés : silhouettes et petites lumières.
  const silhouette = mate(0x2c1f6e);
  const tetes = new THREE.SphereGeometry(0.14, 8, 6);
  const corpsG = new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8);
  const lumieresPublic = [];
  for (const cote of [-1, 1]) {
    for (let rang = 0; rang < (leger ? 1 : 3); rang++) {
      const marche = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4 + rang * 0.45, 7), mate(0x4a32b0));
      const x = cote * (6.6 + rang * 0.9);
      marche.position.set(x, solY + (0.4 + rang * 0.45) / 2, -1.5);
      decor.add(marche);
      const nb = leger ? 5 : 9;
      for (let k = 0; k < nb; k++) {
        const z = -4.6 + k * (6.2 / (nb - 1)) + (r() - 0.5) * 0.2;
        const y = solY + 0.4 + rang * 0.45;
        const c = new THREE.Mesh(corpsG, silhouette);
        c.position.set(x, y + 0.25, z);
        const t = new THREE.Mesh(tetes, silhouette);
        t.position.set(x, y + 0.62, z);
        decor.add(c, t);
        if (r() < 0.25) {
          // Un téléphone allumé dans le public.
          const tel = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.11), lueur(0xcfe8ff, 1.2));
          tel.position.set(x - cote * 0.2, y + 0.55, z);
          tel.rotation.y = -cote * Math.PI / 2;
          decor.add(tel);
          lumieresPublic.push(tel);
        }
      }
    }
  }

  // Panneau « EN DIRECT » au-dessus de l'écran.
  const direct = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), new THREE.MeshBasicMaterial({
    transparent: true,
    map: texture((ctx, L, H) => {
      ctx.clearRect(0, 0, L, H);
      ctx.fillStyle = '#d4143c';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(8, 8, L - 16, H - 16, 22); else ctx.rect(8, 8, L - 16, H - 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(70, H / 2, 20, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `60px ${POLICE_TITRE}`;
      ctx.fillText('EN DIRECT', L / 2 + 30, H / 2 + 4, L - 140);
    }, 512, 128),
  }));
  direct.position.set(0, solY + 5.55, Z_MUR + 0.1);
  decor.add(direct);

  scene.add(decor);

  function ecrireEcran(nouveau) {
    contenu = Object.assign({ titre: nom, lignes: [], bas: '' }, nouveau);
    dessinerEcran();
  }

  function animer(t) {
    if (leger) return;
    faisceaux.forEach(f => {
      f.pivot.rotation.z = Math.sin(t * 0.5 + f.phase) * f.ampl;
      f.pivot.rotation.x = Math.cos(t * 0.37 + f.phase) * f.ampl * 0.6;
    });
    spots.forEach((s, k) => s.material.color.setHex(k % 2 ? CYAN : MAGENTA).multiplyScalar(1.5 + Math.sin(t * 2 + k) * 0.35));
    direct.material.opacity = 0.75 + Math.sin(t * 3) * 0.25;
  }
  return { decor, animer, ecrireEcran };
}
