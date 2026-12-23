// =====================================================================
// Thème « Pub » (Le Juste Pinte, Pichenette FC) : un soir de quiz dans un
// vieux pub anglais. Murs vert bouteille et boiserie, cheminée en brique où
// brûle un feu, banquettes en cuir capitonné, grand tableau noir où la
// question s'écrit à la craie, tapis rouge, comptoir, cible de fléchettes,
// table ronde en chêne au bord épais. Le centre de la table reste libre : la
// réglette des réponses s'y pose. Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de bouteilles et
// d'ampoules, pas de scintillement.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import {
  aleatoire, texture, mat, lueur, grain, ambiance, ombreAuSol, quandPolices, mate, coudre,
} from './outils.js';

export const FOND = 0x16241c;
export const POLICE_TITRE = "'Bree Serif', Georgia, serif";
export const POLICE_TEXTE = "Outfit, 'Segoe UI', system-ui, sans-serif";
export const POLICE_CRAIE = "'Caveat Brush', 'Comic Sans MS', cursive";
export const quandPolicesPub = (fn) => quandPolices(['48px "Bree Serif"', '48px "Caveat Brush"', '700 48px Outfit'], fn);

export function preparerAmbiancePub(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x3a4a3a, sol: 0x140c06, intensite: 0, leger });
}

// Bois clair en lames droites, avec quelques veines : lisible sans être chargé.
const lames = (base, nb, graine) => (ctx, L, H) => {
  const r = aleatoire(graine), pas = H / nb;
  for (let k = 0; k < nb; k++) {
    ctx.fillStyle = '#' + new THREE.Color(base).multiplyScalar(0.88 + r() * 0.2).getHexString();
    ctx.fillRect(0, k * pas, L, pas + 1);
    ctx.strokeStyle = 'rgba(70,30,8,0.13)'; ctx.lineWidth = 2;
    for (let v = 0; v < 4; v++) {
      const y = (k + 0.15 + r() * 0.7) * pas, a = 1 + r() * 4, o = r() * 6;
      ctx.beginPath(); for (let x = 0; x <= L; x += 16) ctx.lineTo(x, y + Math.sin(x / L * 5 + o) * a); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,24,6,0.42)'; ctx.fillRect(0, k * pas - 1.5, L, 3);
  }
};

// --- Table ronde de pub : lames de chêne miel, bord épais arrondi, jonc de laiton ---
export function creerTablePub(rayon, { rayonFeutre = rayon - 0.22, leger = false } = {}) {
  const groupe = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(rayon - 0.04, rayon - 0.04, 0.08, 96),
    mat(0x8a4a22, { roughness: 0.35 }));
  plateau.position.y = -0.04;
  plateau.receiveShadow = true;
  const chant = new THREE.Mesh(new THREE.LatheGeometry([V(rayon - 0.3, -0.16), V(rayon, -0.16), V(rayon + 0.08, -0.12), V(rayon + 0.11, -0.04), V(rayon + 0.08, 0.03), V(rayon, 0.05), V(rayon - 0.06, 0.035), V(rayon - 0.07, 0)], 96),
    mat(0x7a3d1a, { roughness: 0.3 }));
  chant.receiveShadow = true; chant.castShadow = !leger;
  const interieur = new THREE.Mesh(new THREE.CylinderGeometry(rayonFeutre, rayonFeutre, 0.01, 96), mate(0xffffff, {
    map: texture(lames('#a9652f', 9, 13), 1024),
  }));
  interieur.position.y = 0.005;
  interieur.rotation.y = Math.PI / 2;
  interieur.receiveShadow = true;
  const laiton = mat(0xe0b050, { metalness: 0.7, roughness: 0.3 });
  const jonc = new THREE.Mesh(new THREE.TorusGeometry(rayonFeutre, 0.016, 8, 128), laiton);
  jonc.rotation.x = Math.PI / 2; jonc.position.y = 0.008;
  const fonte = mat(0x2a2622, { metalness: 0.5, roughness: 0.5 });
  const pied = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.75, 0), V(0.7, 0.07), V(0.2, 0.18), V(0.11, 0.45), V(0.15, 0.58), V(0.1, 0.9), V(0.34, 1.08), V(0, 1.08)], 28), fonte);
  pied.position.y = -1.2;
  groupe.add(plateau, chant, interieur, jonc, pied, ombreAuSol(rayon * 1.35, -1.185));
  return { groupe, feutre: interieur };
}

// --- Chaise de pub : assise ronde rembourrée en cuir vert, dossier en arceau ---
let CHAISE = null;
function modeleChaise() {
  const h = 0.72, bois = mat(0x7a3d1a, { roughness: 0.35 }), cuir = mat(0x23704a, { roughness: 0.42 });
  const c = new THREE.Group();
  const piece = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); c.add(o); return o; };
  piece(new THREE.SphereGeometry(0.3, 28, 14), cuir, 0, h + 0.03, 0).scale.y = 0.26;
  piece(new THREE.TorusGeometry(0.29, 0.034, 10, 32), bois, 0, h, 0).rotation.x = Math.PI / 2;
  const pied = new THREE.CylinderGeometry(0.034, 0.024, h, 12);
  for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) piece(pied, bois, x, h / 2, z);
  piece(new THREE.TorusGeometry(0.26, 0.034, 10, 28, Math.PI), bois, 0, h + 0.28, 0.22);
  for (const x of [-0.26, 0.26]) piece(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 12), bois, x, h + 0.15, 0.22);
  for (const x of [-0.12, 0, 0.12]) piece(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8), bois, x, h + 0.27, 0.22);
  return coudre(c);
}
export function creerChaisePub(dir, rayon = 2.42, solY = -1.2) {
  if (!CHAISE) CHAISE = modeleChaise();
  const c = new THREE.Group();
  CHAISE.forEach(({ geometrie, materiau }) => c.add(new THREE.Mesh(geometrie, materiau)));
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}

// Coupe une phrase en lignes qui tiennent dans une largeur.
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
export function creerDecorPub(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group();
  const r = aleatoire(57);
  const Z_MUR = -6.2;

  // Parquet de noyer, et un grand tapis rouge sous la table.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mate(0xffffff, {
    map: texture(lames('#8f5630', 8, 4), 1024, 1024, [9, 9]),
  }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = solY;
  sol.receiveShadow = true;
  const tapis = new THREE.Mesh(new THREE.CircleGeometry(3.5, 80), mate(0xffffff, {
    map: texture((ctx, L) => {
      const c = L / 2, anneau = (rayonA, l, coul) => { ctx.strokeStyle = coul; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(c, c, rayonA * c, 0, Math.PI * 2); ctx.stroke(); };
      grain('#9c2a2a', { intensite: 0.05, graine: 8, nb: 5000 })(ctx, L, L);
      anneau(0.95, L * 0.05, '#1f4d38'); anneau(0.905, L * 0.008, '#e0b050'); anneau(0.985, L * 0.012, '#e0b050');
      // Une couronne de losanges dorés, seul motif du tapis.
      ctx.fillStyle = '#e0b050';
      for (let k = 0; k < 28; k++) {
        ctx.save(); ctx.translate(c, c); ctx.rotate(k / 28 * Math.PI * 2); ctx.translate(0, -0.83 * c); ctx.rotate(Math.PI / 4);
        ctx.fillRect(-L * 0.009, -L * 0.009, L * 0.018, L * 0.018); ctx.restore();
      }
    }, 1024),
  }));
  tapis.rotation.x = -Math.PI / 2;
  tapis.position.y = solY + 0.008;
  tapis.receiveShadow = true;
  // Dessinés en dernier : ce que la table cache n'est pas calculé pour rien.
  tapis.renderOrder = 1; sol.renderOrder = 2;
  decor.add(sol, tapis);

  // Murs vert bouteille, boiserie en panneaux, frise laiton.
  const murTex = texture((ctx, L, H) => {
    grain('#2f6a4c', { intensite: 0.04, graine: 7, nb: 3000 })(ctx, L, H);
    ctx.fillStyle = '#7d4422'; ctx.fillRect(0, H * 0.62, L, H * 0.38);
    for (let x = 0; x < L; x += 128) {
      ctx.fillStyle = '#5e3016'; ctx.fillRect(x + 14, H * 0.67, 100, H * 0.27);
      ctx.fillStyle = '#8f5129'; ctx.fillRect(x + 20, H * 0.682, 88, H * 0.246);
    }
    ctx.fillStyle = '#e0b050'; ctx.fillRect(0, H * 0.612, L, 7);
  }, 512, 512, [5, 1]);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.5), mate(0xffffff, { map: murTex }));
  mur.position.set(0, solY + 3.75, Z_MUR);
  decor.add(mur);
  for (const cote of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(16, 7.5), mate(0xffffff, { map: murTex }));
    lat.rotation.y = -cote * Math.PI / 2;
    lat.position.set(cote * 9, solY + 3.75, -1);
    decor.add(lat);
  }

  // Le grand tableau noir : la question s'y écrit à la craie.
  const ardCanvas = document.createElement('canvas');
  ardCanvas.width = 1024; ardCanvas.height = 576;
  const ardTex = new THREE.CanvasTexture(ardCanvas);
  ardTex.colorSpace = THREE.SRGBColorSpace;
  let contenu = { titre: nom, lignes: ['Ce soir : quiz !', 'Le plus loin boit.'], bas: '' };
  const dessinerArdoise = () => {
    const ctx = ardCanvas.getContext('2d'), L = 1024, H = 576;
    grain('#1c2420', { intensite: 0.07, graine: 12, nb: 6000 })(ctx, L, H);
    // Traces d'effaçage
    const rr = aleatoire(31);
    for (let k = 0; k < 18; k++) {
      ctx.fillStyle = `rgba(230,230,220,${0.02 + rr() * 0.03})`;
      ctx.beginPath(); ctx.ellipse(rr() * L, rr() * H, 60 + rr() * 120, 18 + rr() * 30, rr() * 0.6 - 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5d76e';
    ctx.font = `86px ${POLICE_CRAIE}`;
    ctx.fillText(contenu.titre || '', L / 2, 78, L - 80);
    ctx.fillStyle = '#f2f0e6';
    let taille = 60;
    ctx.font = `${taille}px ${POLICE_CRAIE}`;
    let lignes = [];
    (contenu.lignes || []).forEach(t => { lignes = lignes.concat(couper(ctx, t, L - 120)); });
    while (lignes.length > 5 && taille > 38) {
      taille -= 4; ctx.font = `${taille}px ${POLICE_CRAIE}`;
      lignes = [];
      (contenu.lignes || []).forEach(t => { lignes = lignes.concat(couper(ctx, t, L - 120)); });
    }
    lignes.slice(0, 6).forEach((l, k) => ctx.fillText(l, L / 2, 170 + k * taille * 1.12, L - 80));
    if (contenu.bas) {
      ctx.fillStyle = '#9fe0b4';
      ctx.font = `54px ${POLICE_CRAIE}`;
      ctx.fillText(contenu.bas, L / 2, H - 52, L - 80);
    }
    ardTex.needsUpdate = true;
  };
  dessinerArdoise();
  quandPolicesPub(dessinerArdoise);
  const cadreBois = mat(0x8a4a22, { roughness: 0.4 });
  const ardoise = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.15, 0.08),
    [cadreBois, cadreBois, cadreBois, cadreBois, mat(0xffffff, { map: ardTex, roughness: 0.95 }), cadreBois]);
  ardoise.position.set(0, solY + 3.35, Z_MUR + 0.06);
  const rebord = new THREE.Mesh(boite(5.9, 0.12, 0.24, 0.05), cadreBois);
  rebord.position.set(0, solY + 1.74, Z_MUR + 0.14);
  decor.add(ardoise, rebord);

  // Moulure du tableau.
  for (const [l, h, x, y] of [[5.9, 0.16, 0, 1.6], [0.16, 3.3, -2.84, 0], [0.16, 3.3, 2.84, 0]]) {
    const m = new THREE.Mesh(boite(l, h, 0.18, 0.06), cadreBois);
    m.position.set(x, solY + 3.35 + y, Z_MUR + 0.12);
    decor.add(m);
  }

  // La cheminée, sous le tableau : brique, manteau de chêne, feu de bûches.
  const foyer = new THREE.Group();
  const brique = mate(0xffffff, { map: texture((ctx, L, H) => {
    const rr = aleatoire(17);
    ctx.fillStyle = '#c9a184'; ctx.fillRect(0, 0, L, H);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      ctx.fillStyle = '#' + new THREE.Color('#a8492c').multiplyScalar(0.85 + rr() * 0.3).getHexString();
      ctx.beginPath(); ctx.roundRect((i + (j % 2) / 2) * L / 4 + 3, j * H / 8 + 3, L / 4 - 6, H / 8 - 6, 5); ctx.fill();
    }
  }, 256) });
  for (const x of [-0.95, 0.95]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.45, 0.8), brique); j.position.set(x, 0.725, 0); foyer.add(j); }
  const linteau = new THREE.Mesh(boite(1.5, 0.4, 0.78, 0.04), mat(0x9c4429, { roughness: 0.8 })); linteau.position.set(0, 1.25, 0);
  const manteau = new THREE.Mesh(boite(2.9, 0.17, 1.0, 0.07), cadreBois); manteau.position.set(0, 1.52, 0.04);
  const atre = new THREE.Mesh(boite(2.9, 0.1, 1.5, 0.05), mat(0x6d6a64, { roughness: 0.7 })); atre.position.set(0, 0.05, 0.35);
  const flammes = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.05), new THREE.MeshBasicMaterial({ map: texture((ctx, L, H) => {
    const g = ctx.createRadialGradient(L / 2, H, 10, L / 2, H, H);
    g.addColorStop(0, '#ff9a2a'); g.addColorStop(0.5, '#a8340c'); g.addColorStop(1, '#3a120a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, H);
    const flamme = (x, l, h, coul) => { ctx.fillStyle = coul; ctx.beginPath(); ctx.moveTo(x - l, H); ctx.quadraticCurveTo(x - l * 1.1, H - h * 0.5, x, H - h); ctx.quadraticCurveTo(x + l * 1.1, H - h * 0.5, x + l, H); ctx.fill(); };
    for (const [x, l, h] of [[0.25, 0.13, 0.5], [0.42, 0.16, 0.78], [0.62, 0.16, 0.66], [0.78, 0.12, 0.44]]) { flamme(x * L, l * L, h * H, '#ff7a1a'); flamme(x * L, l * L * 0.68, h * H * 0.72, '#ffb52e'); flamme(x * L, l * L * 0.36, h * H * 0.45, '#fff0a8'); }
  }, 256) }));
  flammes.position.set(0, 0.6, 0.12);
  foyer.add(linteau, manteau, atre, flammes);
  const buche = new THREE.CylinderGeometry(0.09, 0.09, 1.0, 12), ecorce = mat(0x5a2f16, { roughness: 0.9 });
  for (const [y, z, a] of [[0.19, 0.3, 0.12], [0.19, 0.48, -0.1], [0.33, 0.38, 0.05]]) { const b = new THREE.Mesh(buche, ecorce); b.rotation.set(0, a, Math.PI / 2); b.position.set(0, y, z); foyer.add(b); }
  foyer.position.set(0, solY, Z_MUR + 0.45);
  decor.add(foyer);
  // Lueur du feu sur le parquet : une image, pas une lumière de plus.
  const reflet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: texture((ctx, L) => {
    const g = ctx.createRadialGradient(L / 2, 0, 4, L / 2, 0, L * 0.9);
    g.addColorStop(0, 'rgba(255,140,40,0.55)'); g.addColorStop(0.5, 'rgba(255,110,30,0.16)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
  }, 128) }));
  reflet.rotation.x = -Math.PI / 2; reflet.position.set(0, solY + 0.012, Z_MUR + 2.6);
  decor.add(reflet);

  // Banquettes en cuir capitonné, de chaque côté du feu.
  const cuir = mat(0x23704a, { roughness: 0.4 }), clou = mat(0xe0b050, { metalness: 0.7, roughness: 0.3 });
  const boutons = [], banquettes = new THREE.Group();
  for (const cote of [-1, 1]) {
    const banc = new THREE.Group();
    const dossier = new THREE.Mesh(boite(2.5, 1.05, 0.34, 0.16, 5), cuir); dossier.position.set(0, 0.72, -0.24);
    const base = new THREE.Mesh(boite(2.5, 0.34, 0.95, 0.1, 4), cuir); base.position.set(0, 0.26, 0.1);
    banc.add(dossier, base);
    for (const x of [-0.6, 0.6]) { const coussin = new THREE.Mesh(boite(1.16, 0.22, 0.85, 0.1, 4), cuir); coussin.position.set(x, 0.5, 0.16); banc.add(coussin); }
    for (const x of [-1.28, 1.28]) { const bras = new THREE.Mesh(boite(0.3, 0.72, 1.05, 0.14, 5), cuir); bras.position.set(x, 0.42, 0.1); banc.add(bras); }
    banc.position.set(cote * 3.05, solY, Z_MUR + 0.6);
    banquettes.add(banc);
    for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) boutons.push([cote * 3.05 - 1.02 + k * 0.34, solY + 0.82 + j * 0.24, Z_MUR + 0.54]);
  }
  coudre(banquettes).forEach(({ geometrie, materiau }) => decor.add(new THREE.Mesh(geometrie, materiau)));
  const capiton = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6), clou, boutons.length);
  boutons.forEach((b, k) => capiton.setMatrixAt(k, new THREE.Matrix4().makeTranslation(...b)));
  decor.add(capiton);

  // Comptoir à gauche, étagère de bouteilles au-dessus.
  const comptoir = new THREE.Group();
  const bois = mat(0x7d4422, { roughness: 0.4 });
  const caisse = new THREE.Mesh(boite(3.6, 1.15, 0.8, 0.06), bois);
  caisse.position.y = 0.575;
  const dessus = new THREE.Mesh(boite(3.8, 0.12, 0.95, 0.05), mat(0x5e3016, { roughness: 0.25 }));
  dessus.position.y = 1.19;
  const barre = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.6, 8), mat(0xe0b050, { metalness: 0.9, roughness: 0.25 }));
  barre.rotation.z = Math.PI / 2; barre.position.set(0, 0.2, 0.48);
  comptoir.add(caisse, dessus, barre);
  // Tireuses
  for (let k = 0; k < (leger ? 2 : 4); k++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), mat(0xd9b46a, { metalness: 0.9, roughness: 0.2 }));
    t.position.set(-0.6 + k * 0.4, 1.43, 0.1);
    const pommeau = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.16, 10), mat([0x1f6b3e, 0x8a1a1a, 0x1a1a1a, 0xc98a1a][k], { roughness: 0.4 }));
    pommeau.position.set(-0.6 + k * 0.4, 1.7, 0.1);
    comptoir.add(t, pommeau);
  }
  comptoir.position.set(-6.7, solY, Z_MUR + 1.6);
  decor.add(comptoir);
  const etagere = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.3), cadreBois);
  etagere.position.set(-6.7, solY + 2.6, Z_MUR + 0.18);
  const etagere2 = etagere.clone(); etagere2.position.y = solY + 3.3;
  decor.add(etagere, etagere2);
  const couleursBouteilles = [0x1f5a2a, 0x6b3a12, 0x8a6a1a, 0x2a3a5a, 0x5a1a1a, 0xc9c3a8];
  [solY + 2.63, solY + 3.33].forEach((y, rang) => {
    const nb = leger ? 6 : 11;
    for (let k = 0; k < nb; k++) {
      const h = 0.32 + r() * 0.16;
      const coul = couleursBouteilles[Math.floor(r() * couleursBouteilles.length)];
      const verre = new THREE.MeshStandardMaterial({ color: coul, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, h, 12), verre);
      b.position.set(-8.2 + k * (3.0 / nb) + 0.1, y + h / 2, Z_MUR + 0.2);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.12, 8), verre);
      col.position.set(b.position.x, y + h + 0.06, Z_MUR + 0.2);
      decor.add(b, col);
    }
  });

  // Cible de fléchettes à droite, et trois fléchettes plantées.
  const cible = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 40), mat(0xffffff, {
    roughness: 0.8,
    map: texture((ctx, L) => {
      const c = L / 2;
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, L, L);
      for (let k = 0; k < 20; k++) {
        const a0 = (k - 0.5) / 20 * Math.PI * 2, a1 = (k + 0.5) / 20 * Math.PI * 2;
        [[0.95, 0.75, k % 2 ? '#1a8a3a' : '#c41a1a'], [0.75, 0.47, k % 2 ? '#f2e6c8' : '#151515'],
         [0.47, 0.42, k % 2 ? '#1a8a3a' : '#c41a1a'], [0.42, 0.1, k % 2 ? '#f2e6c8' : '#151515']].forEach(([ro, ri, coul]) => {
          ctx.fillStyle = coul; ctx.beginPath(); ctx.arc(c, c, ro * c, a0, a1); ctx.arc(c, c, ri * c, a1, a0, true); ctx.closePath(); ctx.fill();
        });
      }
      ctx.fillStyle = '#1a8a3a'; ctx.beginPath(); ctx.arc(c, c, 0.1 * c, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c41a1a'; ctx.beginPath(); ctx.arc(c, c, 0.045 * c, 0, Math.PI * 2); ctx.fill();
    }, 256),
  }));
  cible.rotation.x = Math.PI / 2;
  cible.position.set(5.2, solY + 2.9, Z_MUR + 0.08);
  decor.add(cible);
  for (const [dx, dy] of [[0.08, 0.1], [-0.15, -0.05], [0.02, -0.22]]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.22, 6), mat(0xe0b050, { metalness: 0.8, roughness: 0.3 }));
    f.rotation.x = Math.PI / 2;
    f.position.set(5.2 + dx, solY + 2.9 + dy, Z_MUR + 0.2);
    decor.add(f);
  }

  // Enseigne néon au-dessus de la cible, avec le nom du jeu.
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({
    transparent: true,
    map: texture((ctx, L, H) => {
      ctx.clearRect(0, 0, L, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `92px ${POLICE_CRAIE}`;
      ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#ffd27a';
      ctx.fillText(nom, L / 2, H / 2 + 4, L - 20);
    }, 512, 128),
  }));
  neon.position.set(5.2, solY + 4.2, Z_MUR + 0.05);
  decor.add(neon);

  // Guirlande d'ampoules le long du mur.
  const ampoules = [];
  const nbAmp = leger ? 9 : 17;
  for (let k = 0; k < nbAmp; k++) {
    const x = -7.5 + k * (15 / (nbAmp - 1));
    const y = solY + 5.2 - Math.sin(k / (nbAmp - 1) * Math.PI * 3) ** 2 * 0.35;
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lueur(0xffc870, 2.2));
    a.position.set(x, y, Z_MUR + 0.3);
    decor.add(a);
    ampoules.push(a);
  }

  // Lampe de pub en laiton au-dessus de la table.
  const lampe = new THREE.Group();
  const abat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x23704a, roughness: 0.4, side: THREE.DoubleSide }));
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 32), mat(0xe0b050, { metalness: 0.9, roughness: 0.25 }));
  anneau.rotation.x = Math.PI / 2; anneau.position.y = -0.15;
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), lueur(0xfff0cc, 2.4));
  ampoule.position.y = -0.1;
  const chaine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2, 6), mat(0xe0b050, { metalness: 0.9, roughness: 0.3 }));
  chaine.position.y = 1.15;
  lampe.add(abat, anneau, ampoule, chaine);
  lampe.position.set(0, 3.0, -0.3);
  decor.add(lampe);

  scene.add(decor);

  function ecrireArdoise(nouveau) {
    contenu = Object.assign({ titre: nom, lignes: [], bas: '' }, nouveau);
    dessinerArdoise();
  }

  function animer(t) {
    if (leger) return;
    ampoules.forEach((a, k) => { a.material.color.setScalar(1.8 + Math.sin(t * 1.3 + k * 1.7) * 0.25); a.material.color.multiply(new THREE.Color(0xffc870)); });
    const feu = 1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
    flammes.material.color.setScalar(feu); flammes.scale.y = 0.97 + feu * 0.03;
    reflet.material.opacity = 0.85 * feu;
  }
  return { decor, animer, ecrireArdoise };
}
