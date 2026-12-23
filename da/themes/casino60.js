// =====================================================================
// Thème « Grand casino des années 60 » (Casino) : velours rouge et or, en
// pleine lumière. Moquette rouge à écailles, tapis rond bordé d'or sous la
// table, machines à sous arrondies et rideaux de velours juste derrière,
// colonnes ivoire, enseigne à ampoules au nom du jeu, lustre. Table au
// feutre vert, bourrelet de cuir rouge et jonc d'or, fauteuils en velours.
//
// Version légère : pas de reflets calculés, ampoules et machines fixes,
// moins de machines, un seul lustre.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { fusionner, mobile } from '../../commun/fusion3d.js';
import { metal, surface } from '../metal.js';
import { aleatoire, texture, mat, lueur, veinage, grain, ambiance, ombreAuSol, quandPolices } from './outils.js';

export const FOND = 0x2a0a12;
export const POLICE_TITRE = "Limelight, Georgia, serif";
export const POLICE_TEXTE = "'Josefin Sans', 'Segoe UI', system-ui, sans-serif";
export const quandPolicesCasino = (fn) => quandPolices(['48px Limelight', '600 48px "Josefin Sans"'], fn);
const OR = 0xe8b84a, OR_CSS = '#e8bf5c', ROUGE = 0xb3182c;
const V = (x, y) => new THREE.Vector2(x, y);

// La lumière vient de eclairer() (da/patte.js), dans la page.
export function preparerAmbianceCasino(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x5a3a22, sol: 0x1a0806, intensite: 0, leger });
}

// --- Table : feutre vert, filets d'or, bourrelet de cuir rouge, pied colonne ---
export function creerTableCasino(rayon, { rayonFeutre = rayon - 0.28, leger = false } = {}) {
  const groupe = new THREE.Group();
  const or = metal(OR, leger);
  const acajou = mat(0xffffff, { map: texture(veinage('#8a3a22', 41), 512, 512), roughness: 0.35 });
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(rayon - 0.05, rayon - 0.05, 0.1, 96), acajou);
  plateau.position.y = -0.05;
  plateau.receiveShadow = true;
  const feutre = new THREE.Mesh(new THREE.CylinderGeometry(rayonFeutre, rayonFeutre, 0.012, 96), mat(0xffffff, {
    roughness: 0.92,
    map: texture((ctx, L) => {
      grain('#0f6340', { intensite: 0.05, nb: 6000, graine: 3 })(ctx, L, L);
      const g = ctx.createRadialGradient(L / 2, L / 2, L * 0.1, L / 2, L / 2, L / 2);
      g.addColorStop(0, 'rgba(255,245,190,0.10)'); g.addColorStop(1, 'rgba(0,25,12,0.28)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
      ctx.strokeStyle = 'rgba(240,205,115,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(L / 2, L / 2, L / 2 - 26, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(L / 2, L / 2, L / 2 - 38, 0, Math.PI * 2); ctx.stroke();
    }, 1024),
  }));
  feutre.position.y = 0.006;
  feutre.receiveShadow = true;
  const filet = new THREE.Mesh(new THREE.TorusGeometry(rayonFeutre, 0.02, 10, 128), or);
  filet.rotation.x = Math.PI / 2; filet.position.y = 0.012;
  // Bourrelet capitonné, comme sur une vraie table de casino.
  const rebord = new THREE.Mesh(new THREE.TorusGeometry(rayon - 0.02, 0.115, 18, 128), mat(0xa31a2b, { roughness: 0.36 }));
  rebord.rotation.x = Math.PI / 2; rebord.position.y = 0.0;
  rebord.castShadow = !leger; rebord.receiveShadow = true;
  const jonc = new THREE.Mesh(new THREE.TorusGeometry(rayon + 0.03, 0.035, 10, 128), or);
  jonc.rotation.x = Math.PI / 2; jonc.position.y = -0.12;
  const colonne = new THREE.Mesh(new THREE.LatheGeometry([
    V(0, 0), V(0.7, 0), V(0.66, 0.08), V(0.26, 0.2), V(0.2, 0.6), V(0.26, 0.95), V(0.55, 1.1), V(0, 1.1),
  ], 36), acajou);
  colonne.position.y = -1.2;
  groupe.add(plateau, feutre, filet, rebord, jonc, colonne, ombreAuSol(rayon * 1.35, -1.2));
  return { groupe, feutre };
}

// --- Fauteuil club en velours rouge : dossier enveloppant, pieds dorés ---
let F = null;
export function creerFauteuilCasino(dir, rayon = 2.45, solY = -1.2, { leger = false } = {}) {
  if (!F) F = {
    velours: mat(ROUGE, { roughness: 0.62 }), clair: mat(0xcf2c3e, { roughness: 0.6 }), or: metal(OR, leger),
    assise: new THREE.CylinderGeometry(0.31, 0.29, 0.16, 32), coussin: new THREE.SphereGeometry(0.28, 22, 8),
    // Trois quarts de tour, ouvert vers la table.
    dossier: new THREE.TorusGeometry(0.32, 0.085, 10, 18, Math.PI * 1.15),
    jonc: new THREE.TorusGeometry(0.305, 0.018, 6, 28), pied: new THREE.CylinderGeometry(0.032, 0.02, 0.64, 12),
  };
  const c = new THREE.Group();
  const h = 0.7;
  const poser = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); c.add(o); return o; };
  poser(F.assise, F.velours, 0, h, 0);
  poser(F.coussin, F.clair, 0, h + 0.08, 0).scale.y = 0.24;
  poser(F.jonc, F.or, 0, h - 0.07, 0).rotation.x = Math.PI / 2;
  for (const [y, e] of [[0.2, 1], [0.33, 1.05], [0.46, 1.08]]) {
    const d = poser(F.dossier, F.velours, 0, h + y, 0);
    d.rotation.x = Math.PI / 2; d.rotation.z = -Math.PI * 0.075; d.scale.set(e, e, 1);
  }
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) poser(F.pied, F.or, x, h / 2 - 0.03, z);
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}

// --- Le décor ---
export function creerDecorCasino(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group();
  const Z_MUR = -5.6;
  const or = metal(OR, leger);
  const ivoire = mat(0xf3e4c8, { roughness: 0.5 });
  const poser = (geo, m, x, y, z, parent = decor) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  // Moquette : écailles ton sur ton, un seul filet doré par écaille.
  const moquette = poser(new THREE.RingGeometry(3.3, 20, 64), surface(texture((ctx, L) => {
      ctx.fillStyle = '#9c1728'; ctx.fillRect(0, 0, L, L);
      const p = L / 2;
      for (let j = -1; j <= 5; j++) for (let i = -1; i <= 3; i++) {
        const x = i * p + (j % 2 ? p / 2 : 0), y = j * p / 2;
        ctx.beginPath(); ctx.arc(x, y, p / 2 - 2, 0, Math.PI * 2);
        ctx.fillStyle = '#9c1728'; ctx.fill();
        ctx.strokeStyle = 'rgba(232,184,90,0.55)'; ctx.lineWidth = 5; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, p * 0.33, 0, Math.PI * 2); ctx.fillStyle = '#b32236'; ctx.fill();
      }
      const rr = aleatoire(5);
      for (let k = 0; k < 2500; k++) { ctx.fillStyle = `rgba(40,0,5,${rr() * 0.12})`; ctx.fillRect(rr() * L, rr() * L, 3, 3); }
    }, 512, 512, [16, 16])), 0, solY, 0);
  moquette.rotation.x = -Math.PI / 2;   // percée sous le tapis, qui reçoit seul l'ombre de la table
  moquette.renderOrder = 2; // sols dessinés après la table : ce qu'elle cache n'est pas calculé
  // Tapis rond bordé d'or : il isole la table du motif.
  const rond = poser(new THREE.CircleGeometry(3.35, 72), surface(texture((ctx, L) => {
      grain('#6d0f1e', { intensite: 0.05, nb: 5000, graine: 9 })(ctx, L, L);
      ctx.strokeStyle = OR_CSS;
      for (const [r, l] of [[8, 14], [34, 4]]) { ctx.lineWidth = l; ctx.beginPath(); ctx.arc(L / 2, L / 2, L / 2 - r, 0, Math.PI * 2); ctx.stroke(); }
    }, 1024)), 0, solY + 0.004, 0);
  rond.rotation.x = -Math.PI / 2; rond.receiveShadow = true; rond.renderOrder = 2;

  // Mur : tenture rouge à larges rayures, soubassement ivoire et or.
  const murTex = texture((ctx, L, H) => {
    for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#a01a2c' : '#8a1424'; ctx.fillRect(k * L / 8, 0, L / 8, H); }
    ctx.fillStyle = '#ecdcbc'; ctx.fillRect(0, H * 0.72, L, H * 0.28);
    ctx.fillStyle = OR_CSS; ctx.fillRect(0, H * 0.71, L, 9); ctx.fillRect(0, H - 14, L, 14);
    ctx.strokeStyle = OR_CSS; ctx.lineWidth = 4;
    for (let x = 14; x < L; x += 128) ctx.strokeRect(x, H * 0.77, 100, H * 0.16);
  }, 512, 512, [5, 1]);
  const matMur = surface(murTex);
  poser(new THREE.PlaneGeometry(26, 6.4), matMur, 0, solY + 3.2, Z_MUR);
  for (const cote of [-1, 1]) poser(new THREE.PlaneGeometry(16, 6.4), matMur, cote * 8.4, solY + 3.2, -0.5).rotation.y = -cote * Math.PI / 2;

  // Colonnes ivoire, base et chapiteau dorés.
  const geoFut = new THREE.CylinderGeometry(0.24, 0.27, 5, 28);
  const geoBase = new THREE.LatheGeometry([V(0, 0), V(0.42, 0), V(0.42, 0.14), V(0.34, 0.2), V(0.36, 0.28), V(0.28, 0.36), V(0, 0.36)], 32);
  for (const x of (leger ? [-2.9, 2.9] : [-5.4, -2.9, 2.9, 5.4])) {
    poser(geoFut, ivoire, x, solY + 2.7, Z_MUR + 0.4);
    poser(geoBase, or, x, solY, Z_MUR + 0.4);
    poser(geoBase, or, x, solY + 5.4, Z_MUR + 0.4).rotation.x = Math.PI;
  }

  // Rideaux de velours, vrais plis, retenus par une embrasse dorée.
  const geoRideau = new THREE.PlaneGeometry(1.7, 5.4, 40, 1);
  const pos = geoRideau.attributes.position;
  for (let k = 0; k < pos.count; k++) pos.setZ(k, Math.sin(pos.getX(k) / 1.7 * Math.PI * 12) * 0.09);
  geoRideau.computeVertexNormals();
  const velours = mat(ROUGE, { roughness: 0.7, side: THREE.DoubleSide });
  for (const x of [-4.1, 4.1]) {
    poser(geoRideau, velours, x, solY + 2.7, Z_MUR + 0.45);
    poser(boite(1.8, 0.12, 0.3, 0.05), or, x, solY + 1.7, Z_MUR + 0.45);
  }

  // Machines à sous en rang derrière la table, écrans et ampoules qui clignotent.
  const machines = [];
  const caisses = [mat(0xc4203a, { roughness: 0.28 }), mat(0x1f7a55, { roughness: 0.28 })];
  const symboles = ['7', '🍒', '🔔', 'BAR', '🍋', '💎'];
  const geoCorps = boite(0.95, 1.25, 0.75, 0.12, 2), geoPupitre = boite(1.0, 0.2, 0.95, 0.08, 2), geoTete = boite(0.95, 0.5, 0.7, 0.2), geoCadre = boite(0.8, 0.44, 0.08, 0.05, 1);
  const xs = leger ? [-1.15, 1.15] : [-1.65, -0.55, 0.55, 1.65];
  xs.forEach((x, k) => {
    const m = new THREE.Group();
    const caisse = caisses[k % 2];
    poser(geoCorps, caisse, 0, 0.63, 0, m);
    poser(geoPupitre, or, 0, 0.86, 0.1, m);
    poser(boite(0.95, 0.75, 0.6, 0.1, 2), caisse, 0, 1.3, -0.05, m);
    poser(geoTete, or, 0, 1.82, -0.02, m);
    poser(geoCadre, or, 0, 1.28, 0.26, m);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    poser(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map: tex }), 0, 1.28, 0.305, m);
    poser(new THREE.CylinderGeometry(0.028, 0.028, 0.5, 10), or, 0.56, 1.25, 0.05, m);
    poser(new THREE.SphereGeometry(0.085, 18, 14), mat(0xf3e4c8, { roughness: 0.25 }), 0.56, 1.53, 0.05, m);
    const lampes = mobile(poser(boite(0.72, 0.12, 0.06, 0.03, 1), lueur(0xffd27a, 1.5), 0, 1.84, 0.33, m));
    m.position.set(x, solY, Z_MUR + 1.45);
    decor.add(m);
    const dessiner = () => {
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fbf3e2'; ctx.fillRect(0, 0, 256, 128);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let c = 0; c < 3; c++) {
        const s = symboles[Math.floor(Math.random() * symboles.length)];
        ctx.font = s === '7' ? `800 84px ${POLICE_TEXTE}` : s === 'BAR' ? `800 38px ${POLICE_TEXTE}` : '58px serif';
        ctx.fillStyle = s === '7' ? '#c4101c' : '#241c18';
        ctx.fillText(s, 43 + c * 85, 70);
        if (c) { ctx.fillStyle = '#d8c49a'; ctx.fillRect(c * 85 - 1, 6, 3, 116); }
      }
      tex.needsUpdate = true;
    };
    dessiner();
    machines.push({ dessiner, lampes, phase: k * 0.7 });
  });

  // Enseigne à ampoules au nom du jeu.
  const ce = document.createElement('canvas'); ce.width = 1024; ce.height = 256;
  const texE = new THREE.CanvasTexture(ce); texE.colorSpace = THREE.SRGBColorSpace;
  const dessinerEnseigne = (allume) => {
    const ctx = ce.getContext('2d');
    ctx.fillStyle = '#7a1020'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = OR_CSS; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 1004, 236);
    for (let k = 0; k < 26; k++) for (const y of [34, 222]) {
      ctx.fillStyle = (k + (allume ? 1 : 0)) % 2 ? '#fff0c0' : '#c08a30';
      ctx.beginPath(); ctx.arc(36 + k * 38, y, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `140px ${POLICE_TITRE}`;
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(nom, 512, 134, 900);
    texE.needsUpdate = true;
  };
  dessinerEnseigne(true);
  quandPolicesCasino(() => dessinerEnseigne(true));
  poser(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: texE }), 0, solY + 4.2, Z_MUR + 0.5);

  // Lustres : couronnes dorées et globes allumés, loin au-dessus du jeu.
  const lustres = [];
  const globe = lueur(0xffedc4, 1.35), geoGlobe = new THREE.SphereGeometry(0.085, 14, 10);
  for (const [x, z] of (leger ? [[0, -3.0]] : [[-3, -3.2], [3, -3.2]])) {
    const l = mobile(new THREE.Group());
    for (const [rayonC, y, nb] of [[0.62, 0, 10], [0.34, 0.26, 6]]) {
      poser(new THREE.TorusGeometry(rayonC, 0.03, 8, 40), or, 0, y, 0, l).rotation.x = Math.PI / 2;
      for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2; poser(geoGlobe, globe, Math.cos(a) * rayonC, y + 0.09, Math.sin(a) * rayonC, l); }
    }
    poser(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), or, 0, 0.8, 0, l);
    l.position.set(x, 3.5, z);
    decor.add(l);
    lustres.push(l);
  }

  scene.add(decor);
  const cousu = fusionner(THREE, decor);

  let dernier = -1;
  function animer(t) {
    if (leger) return;
    const pas = Math.floor(t * 2);
    if (pas !== dernier) {
      dernier = pas;
      dessinerEnseigne(pas % 2 === 0);
      machines.forEach((m, k) => { if ((pas + k) % 3 === 0) m.dessiner(); });
    }
    machines.forEach(m => { m.lampes.material.color.setRGB(1, 0.82, 0.48).multiplyScalar(1.2 + Math.sin(t * 6 + m.phase) * 0.4); });
    lustres.forEach((l, k) => { l.rotation.y = Math.sin(t * 0.2 + k) * 0.05; });
    cousu.maj();
  }
  return { decor, animer };
}
