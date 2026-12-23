// =====================================================================
// Thème « Saloon » (Buckshot) : un saloon de l'Ouest au coucher du soleil.
// Portes battantes ouvertes sur le désert orange, lumière rasante sur le
// plancher miel, comptoir sculpté, bouteilles, tonneaux, cactus, avis de
// recherche, crâne de longhorn, enseigne au nom du jeu, lustre en roue de
// chariot. Table de poker en cuir brique, chaises à coussin bleu turquoise.
//
// La lumière vient de da/patte.js (eclairer) ; ici, aucune lampe réelle.
// Version légère : pas de reflets, pas de poussière, moins de bouteilles.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { fusionner } from '../../commun/fusion3d.js';
import { tableRonde, dessinTapis } from './table.js';
import { aleatoire, texture, mat, lueur, veinage, planches, ambiance, quandPolices } from './outils.js';

export const FOND = 0x5a2a18;
export const POLICE_TEXTE = "Bitter, Georgia, 'Times New Roman', serif";
export const POLICE_TITRE = "Rye, Georgia, serif";
export const quandPolicesSaloon = (fn) => quandPolices(['48px Rye', '600 48px Bitter'], fn);

// Fin de journée : lampe dorée, pièce orangée (réglages pour eclairer()).
export const LUMIERE = { chaud: 0xffc887, ambiance: 0xffc8a8, rebond: 0x7a3a22, force: 0.95, fond: 1.15 };

const V = (x, y) => new THREE.Vector2(x, y);

export function preparerAmbianceSaloon(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

// --- Table de poker : cuir brique, chêne miel, chant clouté de laiton ---
export function creerTableSaloon(rayon, { rayonFeutre = rayon - 0.28, leger = false } = {}) {
  const t = tableRonde(rayon, {
    rayonFeutre, leger,
    plateau: mat(0xffffff, { map: texture(veinage('#c98544', 11), 512), roughness: 0.4 }),
    chant: mat(0x7a3d1c, { roughness: 0.4 }),
    tapis: dessinTapis('#96251d', 'rgba(244,206,130,0.85)', (ctx, L) => {
      // Fer à cheval discret, à demi caché par la pile.
      ctx.strokeStyle = 'rgba(244,206,130,0.26)'; ctx.lineWidth = L * 0.032; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(L / 2, L / 2, L * 0.17, Math.PI * 0.68, Math.PI * 2.32); ctx.stroke();
    }),
  });
  const nb = 56, clous = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), mat(0xf0c060, { metalness: 0.6, roughness: 0.3 }), nb);
  const m = new THREE.Matrix4();
  for (let k = 0; k < nb; k++) { const a = k / nb * Math.PI * 2; clous.setMatrixAt(k, m.makeTranslation(Math.cos(a) * (rayon + 0.1), -0.035, Math.sin(a) * (rayon + 0.1))); }
  const pied = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.8, 0), V(0.76, 0.08), V(0.34, 0.2), V(0.2, 0.32), V(0.28, 0.55), V(0.18, 0.8), V(0.55, 1.05), V(0, 1.06)], 32), mat(0x6a3418, { roughness: 0.45 }));
  pied.position.y = -1.2;
  t.groupe.add(clous, pied);
  return t;
}

// --- Chaise western : bois rond, coussin bleu turquoise ---
let modele = null;   // une chaise cousue en deux ou trois objets, recopiée à chaque place
export function creerChaiseSaloon(dir, rayon = 2.45, solY = -1.2) {
  if (!modele) modele = construireChaise();
  const c = modele.clone();
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}
function construireChaise() {
  const CH = {
    bois: mat(0x9a5426, { roughness: 0.45 }), coussin: mat(0x1b86b0, { roughness: 0.6 }),
    gAssise: boite(0.6, 0.08, 0.54, 0.04), gCoussin: boite(0.5, 0.1, 0.44, 0.05), gTraverse: boite(0.62, 0.15, 0.08, 0.04),
    gPied: new THREE.CylinderGeometry(0.036, 0.028, 0.72, 12), gMontant: new THREE.CylinderGeometry(0.032, 0.036, 0.68, 12), gBarreau: new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8),
  };
  const c = new THREE.Group(), h = 0.72;
  const ajouter = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); c.add(o); };
  ajouter(CH.gAssise, CH.bois, 0, h, 0); ajouter(CH.gCoussin, CH.coussin, 0, h + 0.07, -0.02);
  for (const x of [-0.25, 0.25]) { ajouter(CH.gPied, CH.bois, x, h / 2, -0.21); ajouter(CH.gPied, CH.bois, x, h / 2, 0.23); ajouter(CH.gMontant, CH.bois, x, h + 0.34, 0.25); }
  for (const x of [-0.12, 0, 0.12]) ajouter(CH.gBarreau, CH.bois, x, h + 0.3, 0.25);
  ajouter(CH.gTraverse, CH.bois, 0, h + 0.64, 0.25);
  fusionner(THREE, c);
  return c;
}

// --- Le décor ---
export function creerDecorSaloon(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group(), vivant = new THREE.Group();   // vivant : ce qui bouge
  const r = aleatoire(42);
  const Z_MUR = -5.8, X_PORTE = -1.15;
  const poser = (geo, m, x, y, z, ry = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, solY + y, z); o.rotation.y = ry; decor.add(o); return o;
  };
  const bois = mat(0x8a4a22, { roughness: 0.45 }), boisFonce = mat(0x5e2d14, { roughness: 0.5 });
  const laiton = mat(0xe8b550, { metalness: 0.6, roughness: 0.3 }), fer = mat(0x3a2a24, { metalness: 0.4, roughness: 0.5 });

  // Plancher miel et mur de planches.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(0xffffff, { map: texture(planches('#c07a42', { nb: 6, vertical: true, graine: 7, usure: 0.12 }), 512, 512, [11, 11]), roughness: 0.7 }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true;
  // Dessiné après la table : ce qu'elle cache n'est pas calculé.
  sol.renderOrder = 2;
  decor.add(sol);
  const matMur = mat(0xffffff, { map: texture(planches('#a5603a', { nb: 8, vertical: true, graine: 13, usure: 0.12 }), 512, 512, [5, 1]), roughness: 0.75 });
  poser(new THREE.PlaneGeometry(26, 7), matMur, 0, 3.5, Z_MUR);
  for (const c of [-1, 1]) poser(new THREE.PlaneGeometry(16, 7), matMur, c * 9, 3.5, -1, -c * Math.PI / 2);
  poser(boite(26, 0.22, 0.08, 0.03), boisFonce, 0, 0.11, Z_MUR + 0.04);

  // Le désert au coucher du soleil, par la porte.
  const desert = texture((ctx, L, H) => {
    const sable = H * 0.62;
    let g = ctx.createLinearGradient(0, 0, 0, sable);
    g.addColorStop(0, '#c2456a'); g.addColorStop(0.45, '#f0703a'); g.addColorStop(1, '#ffc65c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, sable);
    ctx.fillStyle = 'rgba(255,240,180,0.35)'; ctx.beginPath(); ctx.arc(L * 0.55, sable, L * 0.3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(L * 0.55, sable, L * 0.2, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#a03c34';
    ctx.beginPath(); ctx.moveTo(0, sable); ctx.lineTo(0, H * 0.4); ctx.lineTo(L * 0.22, H * 0.4); ctx.lineTo(L * 0.3, sable); ctx.fill();
    ctx.beginPath(); ctx.moveTo(L * 0.76, sable); ctx.lineTo(L * 0.82, H * 0.46); ctx.lineTo(L, H * 0.46); ctx.lineTo(L, sable); ctx.fill();
    g = ctx.createLinearGradient(0, sable, 0, H);
    g.addColorStop(0, '#f09a48'); g.addColorStop(1, '#c9622c');
    ctx.fillStyle = g; ctx.fillRect(0, sable, L, H - sable);
    ctx.strokeStyle = '#4a3a24'; ctx.lineCap = 'round'; ctx.lineWidth = L * 0.05;
    ctx.beginPath(); ctx.moveTo(L * 0.8, H * 0.78); ctx.lineTo(L * 0.8, H * 0.42); ctx.stroke();
    ctx.lineWidth = L * 0.035; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(L * 0.8, H * 0.62); ctx.lineTo(L * 0.69, H * 0.62); ctx.lineTo(L * 0.69, H * 0.52); ctx.moveTo(L * 0.8, H * 0.57); ctx.lineTo(L * 0.91, H * 0.57); ctx.lineTo(L * 0.91, H * 0.48); ctx.stroke();
  }, 384, 512);
  const matDesert = new THREE.MeshBasicMaterial({ map: desert, fog: false });
  poser(new THREE.PlaneGeometry(2.5, 3.2), matDesert, X_PORTE, 1.6, Z_MUR + 0.02);
  for (const x of [-1.32, 1.32]) poser(boite(0.2, 3.3, 0.24, 0.05), boisFonce, X_PORTE + x, 1.65, Z_MUR + 0.1);
  poser(boite(2.95, 0.24, 0.28, 0.06), boisFonce, X_PORTE, 3.3, Z_MUR + 0.1);
  // Battants à persiennes, entrouverts vers la salle.
  const geoVantail = boite(0.95, 1.15, 0.08, 0.04), geoLame = boite(0.74, 0.1, 0.06, 0.03), lameClaire = mat(0xc9793a, { roughness: 0.5 });
  for (const s of [-1, 1]) {
    const v = new THREE.Group();
    const p = new THREE.Mesh(geoVantail, bois); p.position.x = -s * 0.48; v.add(p);
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(geoLame, lameClaire); l.position.set(-s * 0.48, -0.38 + k * 0.19, 0.045); l.rotation.x = 0.35; v.add(l); }
    v.position.set(X_PORTE + s * 1.2, solY + 1.35, Z_MUR + 0.28); v.rotation.y = s * 0.85;
    decor.add(v);
  }
  // Le soleil entre : une longue tache dorée sur le plancher.
  const rai = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.2), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    map: texture((ctx, L, H) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(255,170,70,0.55)'); g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(L * 0.12, 0); ctx.lineTo(L * 0.88, 0); ctx.lineTo(L, H); ctx.lineTo(0, H); ctx.fill();
    }, 128, 256),
  }));
  rai.rotation.x = -Math.PI / 2; rai.position.set(X_PORTE, solY + 0.01, Z_MUR + 2.1);
  decor.add(rai);

  // Comptoir sculpté, à droite, plateau verni et repose-pieds.
  const xC = 3.1, zC = Z_MUR + 1.55;
  poser(boite(5.0, 1.3, 0.8, 0.06), bois, xC, 0.66, zC).castShadow = !leger;
  poser(boite(5.3, 0.13, 1.05, 0.06), mat(0xc9793a, { roughness: 0.25 }), xC, 1.38, zC);
  for (let k = 0; k < 4; k++) {
    poser(boite(0.98, 0.86, 0.07, 0.03), boisFonce, xC - 1.8 + k * 1.2, 0.72, zC + 0.41);
    poser(boite(0.8, 0.68, 0.07, 0.03), mat(0x1a7597, { roughness: 0.45 }), xC - 1.8 + k * 1.2, 0.72, zC + 0.435);
  }
  const barre = poser(new THREE.CylinderGeometry(0.04, 0.04, 5.0, 14), laiton, xC, 0.2, zC + 0.62); barre.rotation.z = Math.PI / 2;
  // Bouteilles : une seule forme, trois couleurs.
  const geoB = new THREE.LatheGeometry([V(0, 0), V(0.085, 0), V(0.095, 0.02), V(0.095, 0.26), V(0.035, 0.36), V(0.035, 0.46), V(0.045, 0.47), V(0.045, 0.5), V(0, 0.5)], 18);
  const teintes = [0xd9822a, 0x3f8f4a, 0xb5402a];
  const parCouleur = teintes.map(() => []);
  const placer = (x, y, z, e = 1) => parCouleur[Math.floor(r() * 3)].push([x, solY + y, z, e]);
  placer(1.35, 1.445, zC); placer(1.62, 1.445, zC - 0.12, 0.85);
  const nbB = leger ? 7 : 13;
  for (const y of [2.05, 2.95]) {
    poser(boite(4.6, 0.1, 0.42, 0.04), boisFonce, 3.3, y, Z_MUR + 0.25);
    for (let k = 0; k < nbB; k++) placer(1.25 + (k + 0.5) * 4.1 / nbB, y + 0.05, Z_MUR + 0.25, 0.9 + r() * 0.3);
  }
  const M = new THREE.Matrix4();
  parCouleur.forEach((liste, i) => {
    const im = new THREE.InstancedMesh(geoB, mat(teintes[i], { roughness: 0.15, emissive: teintes[i], emissiveIntensity: 0.18 }), liste.length);
    liste.forEach(([x, y, z, e], k) => im.setMatrixAt(k, M.makeScale(e, e, e).setPosition(x, y, z)));
    decor.add(im);
  });

  // Tonneaux ventrus et cactus en pot.
  const geoT = new THREE.LatheGeometry([V(0, 0), V(0.36, 0), V(0.38, 0.03), V(0.46, 0.3), V(0.48, 0.55), V(0.46, 0.8), V(0.38, 1.07), V(0.36, 1.1), V(0.33, 1.06), V(0, 1.06)], 28);
  const matT = mat(0xb56c34, { roughness: 0.55 });
  for (const [x, z] of [[-3.15, Z_MUR + 1.55], [-4.15, Z_MUR + 1.25]]) {
    poser(geoT, matT, x, 0, z).castShadow = !leger;
    for (const [y, R] of [[0.16, 0.43], [0.4, 0.478], [0.7, 0.478], [0.94, 0.43]]) { const c = poser(new THREE.TorusGeometry(R, 0.026, 8, 32), fer, x, y, z); c.rotation.x = Math.PI / 2; }
  }
  const vert = mat(0x4a9a52, { roughness: 0.6 });
  const cactus = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.2, 0), V(0.27, 0.3), V(0.31, 0.31), V(0.31, 0.4), V(0.25, 0.4), V(0, 0.36)], 28), mat(0xe0672b, { roughness: 0.6 }));
  const tronc = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.8, 8, 18), vert); tronc.position.y = 0.85; tronc.castShadow = !leger;
  cactus.add(pot, tronc);
  for (const [s, y] of [[-1, 0.72], [1, 0.9]]) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 14), vert); b.rotation.z = Math.PI / 2; b.position.set(s * 0.22, y, 0);
    const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 6, 14), vert); h.position.set(s * 0.31, y + 0.14, 0);
    cactus.add(b, h);
  }
  const fleur = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(0xee5fa2)); fleur.position.y = 1.4; cactus.add(fleur);
  cactus.position.set(0.62, solY, Z_MUR + 0.85);
  decor.add(cactus);

  // Enseigne au nom du jeu.
  const cEns = document.createElement('canvas'); cEns.width = 1024; cEns.height = 256;
  const tEns = new THREE.CanvasTexture(cEns); tEns.colorSpace = THREE.SRGBColorSpace;
  const dessinerEnseigne = () => {
    const ctx = cEns.getContext('2d');
    ctx.fillStyle = '#f6dfae'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#a8321f'; ctx.lineWidth = 12; ctx.strokeRect(20, 20, 984, 216);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `130px ${POLICE_TITRE}`; ctx.fillStyle = '#a8321f'; ctx.fillText(nom, 512, 112, 900);
    ctx.font = `600 38px ${POLICE_TEXTE}`; ctx.fillStyle = '#5e2d14'; ctx.fillText('★  SALOON  ★', 512, 202);
    tEns.needsUpdate = true;
  };
  dessinerEnseigne();
  quandPolicesSaloon(dessinerEnseigne);
  poser(boite(4.0, 1.05, 0.12, 0.05), boisFonce, 0.3, 4.4, Z_MUR + 0.3);
  poser(new THREE.PlaneGeometry(3.84, 0.92), mat(0xffffff, { map: tEns, roughness: 0.7 }), 0.3, 4.4, Z_MUR + 0.365);

  // Crâne de longhorn.
  const os = mat(0xf6ead0, { roughness: 0.6 });
  const crane = new THREE.Group();
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), os); tete.scale.set(1, 1.2, 0.6);
  const museau = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.2, 6, 16), os); museau.position.y = -0.32;
  crane.add(tete, museau);
  for (const s of [-1, 1]) {
    const courbe = new THREE.CatmullRomCurve3([[0.15, 0.12], [0.5, 0.16], [0.78, 0.3], [0.86, 0.55]].map(([x, y]) => new THREE.Vector3(s * x, y, 0)));
    const corne = new THREE.Mesh(new THREE.TubeGeometry(courbe, 16, 0.055, 10), os);
    const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), fer); oeil.position.set(s * 0.1, 0.02, 0.11);
    crane.add(corne, oeil);
  }
  crane.position.set(-4.0, solY + 3.9, Z_MUR + 0.2);
  decor.add(crane);

  // Avis de recherche.
  const affiche = (titre, prime) => texture((ctx, L, H) => {
    ctx.fillStyle = '#f0d9a4'; ctx.fillRect(0, 0, L, H);
    ctx.strokeStyle = '#5e2d14'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, L - 20, H - 20);
    ctx.fillStyle = '#5e2d14'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `58px ${POLICE_TITRE}`; ctx.fillText('WANTED', L / 2, 56, L - 40);
    ctx.beginPath(); ctx.arc(L / 2, 170, 36, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L / 2, 140, 70, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(L / 2 - 34, 100, 68, 40);
    ctx.beginPath(); ctx.ellipse(L / 2, 262, 70, 54, 0, Math.PI, 0); ctx.fill();
    ctx.font = `700 26px ${POLICE_TEXTE}`; ctx.fillText(titre, L / 2, 292, L - 40);
    ctx.font = `44px ${POLICE_TITRE}`; ctx.fillStyle = '#a8321f'; ctx.fillText(prime, L / 2, 340);
  }, 256, 380);
  for (const [t, p, x, y, rot] of [['LE TRICHEUR', '500 $', -3.1, 2.2, -0.05], ['LE BAVARD', '200 $', -3.95, 2.35, 0.06]]) {
    poser(new THREE.PlaneGeometry(0.66, 0.98), mat(0xffffff, { map: affiche(t, p), roughness: 0.9 }), x, y, Z_MUR + 0.03).rotation.z = rot;
  }

  // Lustre en roue de chariot, haut et fin : il ne cache ni la pile ni les prénoms.
  const lustre = new THREE.Group();
  const jante = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 10, 48), bois); jante.rotation.x = Math.PI / 2;
  const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 18), bois);
  lustre.add(jante, moyeu);
  const geoRayon = new THREE.CylinderGeometry(0.026, 0.026, 1.28, 8);
  for (let k = 0; k < 4; k++) { const o = new THREE.Mesh(geoRayon, bois); o.rotation.set(Math.PI / 2, 0, k * Math.PI / 4); lustre.add(o); }
  const flammes = [], cire = mat(0xf6ead0), geoC = new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12), geoF = new THREE.SphereGeometry(0.04, 12, 10), matF = lueur(0xffb84a, 1.7);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, x = Math.cos(a) * 0.66, z = Math.sin(a) * 0.66;
    const b = new THREE.Mesh(geoC, cire); b.position.set(x, 0.13, z);
    const f = new THREE.Mesh(geoF, matF); f.scale.y = 1.9; f.position.set(x, 0.27, z);
    lustre.add(b, f); flammes.push(f);
  }
  const corde = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 8), mat(0xd9b77a)); corde.position.y = 1.5; lustre.add(corde);
  lustre.position.set(0, 4.5, -1.6);
  vivant.add(lustre);

  // Poussière dorée dans le soleil.
  let poussiere = null;
  if (!leger) {
    const nb = 90, pos = new Float32Array(nb * 3);
    for (let k = 0; k < nb; k++) { pos[k * 3] = (r() - 0.5) * 5; pos[k * 3 + 1] = 0.2 + r() * 2.4; pos[k * 3 + 2] = -4.5 + r() * 5; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    poussiere = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffdc9a, size: 0.024, transparent: true, opacity: 0.4, depthWrite: false }));
    vivant.add(poussiere);
  }

  // Ce qui ne bouge pas est cousu ensemble : beaucoup moins d'objets à dessiner.
  fusionner(THREE, decor);
  scene.add(decor, vivant);

  function animer(t) {
    lustre.rotation.y = Math.sin(t * 0.3) * 0.04;
    if (leger) return;
    flammes.forEach((f, k) => { f.scale.y = 1.9 * (1 + Math.sin(t * 9 + k * 1.7) * 0.12); });
    poussiere.position.y = Math.sin(t * 0.25) * 0.15; poussiere.position.x = Math.sin(t * 0.17) * 0.2;
  }
  return { decor, animer };
}
