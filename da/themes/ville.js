// =====================================================================
// Thème « La maquette » (Black-out) : la ville en modèle réduit sur une
// grande table ronde, dans la salle de contrôle du réseau. Ses fenêtres
// s'allument à mesure que les centrales sont appelées, et tout s'éteint au
// black-out. Autour, les parcs de la table : panneaux, éoliennes, tours de
// refroidissement, cheminées à gaz.
// Repère : le dessus de la table est à y = 0, le sol à y = -1,2.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins d'arbres.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { aleatoire, texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x1b4058;
export const RAYON = 2.75;      // la maquette
export const BORD = 3.5;        // la table : entre les deux, l'anneau de bois où chacun pose sa pinte
export const LUMIERE = { echelle: 2.7, chaud: 0xffe6bd, ambiance: 0x8fc4e6, rebond: 0x4a5a3a, force: 0.8, fond: 1.05 };
// Une couleur par énergie : la maquette, le graphique et les boutons de la page.
export const TEINTES = { solaire: 0xf5c21e, eolien: 0x4cc3e6, nucleaire: 0x8ed04b, gaz: 0xf4762c };
export const PAR_PARC = 9;      // centrales montrées au plus, par énergie

export function preparerAmbianceVille(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorVille(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), mate(0xffffff, { map: texture(planches('#6b4a34', { nb: 7, graine: 4, usure: 0.05 }), 512, 512, [7, 5]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1.2; sol.receiveShadow = true; sol.renderOrder = 2;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(34, 13), mate(0x2a6480));
  mur.position.set(0, 4.4, -5.2);
  decor.add(sol, mur);

  // La salle de contrôle : un soubassement, deux pupitres et leurs voyants.
  const creme = mat(0xf0e4cc, { roughness: 0.55 }), petrole = mat(0x1d4d63, { roughness: 0.6 }), orange = mat(0xf4762c, { roughness: 0.5 });
  poser(boite(30, 1.5, 0.3, 0.08), petrole, 0, -0.45, -5.05);
  poser(boite(30, 0.12, 0.4, 0.05), orange, 0, 0.34, -5.02);
  for (const s of [-1, 1]) {
    poser(boite(2.6, 1.3, 0.9, 0.12), creme, s * 4.6, -0.5, -3.9);
    const p = poser(boite(2.5, 0.12, 0.9, 0.05), petrole, s * 4.6, 0.24, -3.8); p.rotation.x = 0.35;
    for (let k = 0; k < 6; k++) poser(new THREE.SphereGeometry(0.08, 14, 10), mat([0xff5232, 0xffcf24, 0x62c23c][k % 3], { roughness: 0.4 }), s * 4.6 + (k - 2.5) * 0.36, 0.33, -3.74);
  }
  // La table : plateau rond, chant de bois épais, pied central.
  const bois = mat(0xffffff, { map: texture(veinage('#94582f', 6), 512, 256), roughness: 0.45 });
  poser(new THREE.CylinderGeometry(0.7, 1.0, 1.0, 40), mat(0x5a341f, { roughness: 0.5 }), 0, -0.72, 0);
  coudre(fixe).forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.receiveShadow = true; m.castShadow = !leger; decor.add(m); });
  const profil = [[0, -0.26], [BORD - 0.25, -0.26], [BORD - 0.06, -0.2], [BORD, -0.1], [BORD - 0.06, 0.02], [BORD - 0.1, 0.03], [RAYON, 0.03], [RAYON, -0.01]];
  const chant = new THREE.Mesh(new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), leger ? 48 : 80), bois);
  const herbe = new THREE.Mesh(new THREE.CircleGeometry(RAYON, 64), mate(0xffffff, { map: texture(terrain, 1024) }));
  herbe.rotation.x = -Math.PI / 2;
  chant.castShadow = chant.receiveShadow = herbe.receiveShadow = true;
  decor.add(chant, herbe);

  // Des arbres ronds en lisière.
  const r = aleatoire(12), nb = leger ? 14 : 30, feuilles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 12, 9), mat(0x3f9a4e, { roughness: 0.9 }), nb), pose = new THREE.Object3D();
  for (let k = 0; k < nb; k++) {
    const a = k / nb * Math.PI * 2 + r() * 0.12, d = RAYON - 0.16 - r() * 0.12, e = 0.75 + r() * 0.7;
    pose.position.set(Math.cos(a) * d, 0.085 * e, Math.sin(a) * d); pose.scale.set(e, e * 1.15, e); pose.updateMatrix();
    feuilles.setMatrixAt(k, pose.matrix);
  }
  feuilles.castShadow = !leger;
  decor.add(feuilles);
  scene.add(decor);
  return decor;
}

// L'herbe, la rivière qui longe la centrale, la place de la ville et ses routes.
function terrain(ctx, L) {
  const m = L / 2, k = L / 2 / RAYON;
  ctx.fillStyle = '#86bf5e'; ctx.fillRect(0, 0, L, L);
  const r = aleatoire(3);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,240,150,.10)' : 'rgba(40,110,50,.10)'; ctx.beginPath(); ctx.ellipse(r() * L, r() * L, 40 + r() * 90, 24 + r() * 50, r() * 3, 0, 7); ctx.fill(); }
  ctx.lineCap = 'round';
  const trait = (points, largeur, couleur) => { ctx.strokeStyle = couleur; ctx.lineWidth = largeur * k; ctx.beginPath(); ctx.moveTo(m + points[0] * k, m + points[1] * k); ctx.bezierCurveTo(...points.slice(2).map((v) => m + v * k)); ctx.stroke(); };
  const riviere = [2.9, -0.35, 1.9, -0.2, 1.5, -0.9, 0.55, -2.9];
  trait(riviere, 0.46, '#d9cf9a'); trait(riviere, 0.34, '#3fa9d8');
  for (const x of [[-1.7, 1.3], [-1.6, -1.3], [1.75, -1.25], [1.7, 1.3]]) trait([0, 0, x[0] * 0.3, x[1] * 0.1, x[0] * 0.7, x[1] * 0.8, x[0], x[1]], 0.12, '#5d6468');
  ctx.fillStyle = '#8c9396'; ctx.beginPath(); ctx.arc(m, m, 1.16 * k, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9ced0'; ctx.lineWidth = 0.05 * k; ctx.stroke();
}

// ---------------------------------------------------------------------
// La ville : allumer(part) entre 0 et 1, chaque immeuble s'allume d'un coup.
// ---------------------------------------------------------------------
const FACADES = [0xf0dcb8, 0xe88f6a, 0x86b8cf, 0xf3c55c, 0xd9e2e4, 0xc8717a];
function fenetres(graine) {
  const r = aleatoire(graine);
  return texture((x, L, H) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, L, H);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { x.fillStyle = r() < 0.16 ? '#4a3a1c' : r() < 0.3 ? '#fff2c0' : '#ffd36a'; x.fillRect(9 + i * 30, 10 + j * 35, 19, 21); }
  }, 128, 256);
}
function facade(couleur, graine) {
  return texture((x, L, H) => {
    x.fillStyle = '#' + new THREE.Color(couleur).getHexString(); x.fillRect(0, 0, L, H);
    x.fillStyle = 'rgba(28,44,60,.82)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) x.fillRect(9 + i * 30, 10 + j * 35, 19, 21);
  }, 128, 256);
}
export function ville({ leger = false } = {}) {
  const g = new THREE.Group(), r = aleatoire(21), immeubles = [], toit = [];
  const lumieres = [fenetres(1), fenetres(2)], murs = FACADES.map((c, k) => facade(c, k));
  const places = [[0, 0]];
  for (let k = 0; k < 6; k++) places.push([Math.cos(k * Math.PI / 3 + 0.3) * 0.44, Math.sin(k * Math.PI / 3 + 0.3) * 0.44]);
  for (let k = 0; k < 11; k++) places.push([Math.cos(k * Math.PI / 5.5 + 0.1) * 0.89, Math.sin(k * Math.PI / 5.5 + 0.1) * 0.89]);
  places.forEach(([x, z], k) => {
    const h = k === 0 ? 1.5 : k < 7 ? 0.75 + r() * 0.5 : 0.32 + r() * 0.34, l = k === 0 ? 0.34 : 0.27 + r() * 0.05;
    const geo = new THREE.BoxGeometry(l, h, l);
    // Les fenêtres gardent la même taille d'un immeuble à l'autre.
    const uv = geo.attributes.uv;
    for (let i = 0; i < 16; i++) uv.setY(i, uv.getY(i) * Math.max(1, Math.round(h / 0.17)) / 7);
    const m = mat(0xffffff, { map: murs[k % murs.length], roughness: 0.6, emissive: 0xffffff, emissiveMap: lumieres[k % 2], emissiveIntensity: 0 });
    murs[k % murs.length].wrapT = lumieres[k % 2].wrapT = THREE.RepeatWrapping;
    const haut = mat(new THREE.Color(FACADES[k % FACADES.length]).multiplyScalar(0.72), { roughness: 0.7 });
    const o = new THREE.Mesh(geo, [m, m, haut, haut, m, m]);
    o.position.set(x, h / 2, z); o.rotation.y = r() * 0.5 - 0.25;
    o.castShadow = o.receiveShadow = true;
    const chapeau = new THREE.Mesh(boite(l + 0.05, 0.05, l + 0.05, 0.02), haut); chapeau.position.y = h / 2; o.add(chapeau);
    g.add(o);
    immeubles.push({ o, m, seuil: 0, vue: 0 });
  });
  // L'antenne de la tour.
  const antenne = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.36, 10), mat(0xf0f0f0)); antenne.position.set(0, 1.7, 0);
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), mat(0xff5232, { emissive: 0xff2010, emissiveIntensity: 1 })); lampe.position.set(0, 1.9, 0);
  g.add(antenne, lampe);
  // Les immeubles s'allument des bords vers le centre.
  const ordre = [...immeubles.keys()].sort((a, b) => (b ? b * 7 % 17 : -1) - (a ? a * 7 % 17 : -1));
  ordre.forEach((k, rang) => { immeubles[k].seuil = (rang + 0.6) / ordre.length; });
  if (!leger) { const h = new THREE.PointLight(0xffc870, 0, 5, 1.6); h.position.set(0, 1.9, 0.9); g.add(h); g.userData.halo = h; }
  let part = 1;
  g.userData.allumer = (p) => { part = p; };
  g.userData.animer = (dt, t) => {
    let somme = 0;
    immeubles.forEach((b) => {
      b.vue += ((part >= b.seuil ? 1 : 0) - b.vue) * (1 - Math.exp(-dt * 11));
      b.m.emissiveIntensity = b.vue * 1.15;
      somme += b.vue;
    });
    if (g.userData.halo) g.userData.halo.intensity = somme / immeubles.length * 5;
    lampe.material.emissiveIntensity = part > 0 ? 0.6 + 0.6 * Math.sin(t * 3) : 0;
  };
  return g;
}

// ---------------------------------------------------------------------
// Les centrales, au pied à y = 0. Neuf places par énergie, un quart de table chacune.
// ---------------------------------------------------------------------
const G = {};
const blanc = () => (G.blanc = G.blanc || mat(0xf6f1e6, { roughness: 0.5 }));
function piece(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }
function panneau() {
  const g = new THREE.Group();
  G.cadre = G.cadre || boite(0.36, 0.03, 0.25, 0.01);
  G.cellules = G.cellules || mat(0xffffff, { roughness: 0.25, map: texture((x, L, H) => {
    x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, L, H); x.strokeStyle = '#9cc4f2'; x.lineWidth = 3;
    for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * L / 4, 0); x.lineTo(k * L / 4, H); x.stroke(); }
    for (let k = 0; k <= 3; k++) { x.beginPath(); x.moveTo(0, k * H / 3); x.lineTo(L, k * H / 3); x.stroke(); }
  }, 128, 96) });
  const p = new THREE.Group(), v = piece(new THREE.PlaneGeometry(0.33, 0.22), G.cellules, 0, 0.017, 0); v.rotation.x = -Math.PI / 2; v.castShadow = false;
  p.add(piece(G.cadre, blanc()), v);
  p.rotation.x = 0.6; p.position.y = 0.15;
  g.add(p, piece(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 10), blanc(), 0, 0.07, 0));
  return g;
}
function eolienne() {
  const g = new THREE.Group(), rotor = new THREE.Group();
  G.pale = G.pale || (() => { const p = boite(0.05, 0.34, 0.015, 0.007); p.translate(0, 0.19, 0); return p; })();
  for (let k = 0; k < 3; k++) { const p = piece(G.pale, blanc()); p.rotation.z = k * Math.PI * 2 / 3; rotor.add(p); }
  rotor.add(piece(new THREE.SphereGeometry(0.04, 14, 10), mat(0x4cc3e6)));
  rotor.position.set(0, 0.74, 0.07);
  g.add(piece(new THREE.CylinderGeometry(0.018, 0.035, 0.74, 12), blanc(), 0, 0.37, 0), piece(boite(0.06, 0.06, 0.14, 0.02), blanc(), 0, 0.74, 0), rotor);
  g.userData.rotor = rotor;
  return g;
}
function fumee(taille, y) {
  G.vapeur = G.vapeur || mat(0xffffff, { roughness: 1, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.12 });
  G.boule = G.boule || new THREE.SphereGeometry(1, 12, 9);
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(G.boule, G.vapeur); b.userData.k = k; g.add(b); }
  g.position.y = y; g.userData.taille = taille;
  return g;
}
function reacteur() {
  const g = new THREE.Group();
  G.tour = G.tour || new THREE.LatheGeometry([[0.19, 0], [0.155, 0.12], [0.125, 0.26], [0.12, 0.34], [0.135, 0.44], [0.115, 0.44], [0.1, 0.34]].map(([a, b]) => new THREE.Vector2(a, b)), 26);
  G.bande = G.bande || mat(0x8ed04b, { roughness: 0.5 });
  const f = fumee(0.085, 0.46);
  g.add(piece(G.tour, blanc()), piece(new THREE.CylinderGeometry(0.196, 0.2, 0.05, 26), G.bande, 0, 0.025, 0), f);
  g.userData.fumee = f;
  return g;
}
function chaudiere() {
  const g = new THREE.Group();
  G.brique = G.brique || mat(0xd4552c, { roughness: 0.65 });
  G.flamme = G.flamme || mat(0xffb52e, { emissive: 0xff7a10, emissiveIntensity: 1.3 });
  const feu = piece(new THREE.ConeGeometry(0.05, 0.16, 14), G.flamme, 0.09, 0.62, 0);
  g.add(piece(boite(0.3, 0.2, 0.22, 0.03), G.brique, 0, 0.1, 0), piece(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 16), blanc(), 0.09, 0.34, 0),
    piece(new THREE.CylinderGeometry(0.046, 0.046, 0.07, 16), G.brique, 0.09, 0.47, 0), piece(boite(0.32, 0.03, 0.24, 0.012), blanc(), 0, 0.21, 0));
  g.add(feu); g.userData.feu = feu;
  return g;
}
const MODELES = { solaire: panneau, eolien: eolienne, nucleaire: reacteur, gaz: chaudiere };
// [centre x, centre z, écart x, écart z] : les panneaux et le gaz devant, le vent et l'atome derrière.
const TERRAINS = { solaire: [-1.52, 1.18, 0.43, 0.42], eolien: [-1.6, -1.05, 0.42, 0.42], nucleaire: [1.72, -1.2, 0.44, 0.42], gaz: [1.5, 1.2, 0.41, 0.42] };
export function parcs(scene) {
  const tous = {};
  Object.entries(MODELES).forEach(([id, faire]) => {
    const [cx, cz, ex, ez] = TERRAINS[id];
    tous[id] = Array.from({ length: PAR_PARC }, (_, k) => {
      // Du plus près de la ville au plus loin.
      const [i, j] = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]][k];
      const o = faire(), x = cx + i * ex, z = cz + j * ez, d = Math.hypot(x, z), max = RAYON - 0.33, serre = d > max ? max / d : 1;
      o.position.set(x * serre, 0, z * serre); o.scale.setScalar(0.001); o.visible = false;
      const ombre = ombreContact(0.2, 0.3); ombre.position.y = 0.004; o.add(ombre);
      scene.add(o);
      return { o, cible: 0, vue: 0 };
    });
  });
  let vent = 1, marche = true;
  return {
    // nombres : combien de centrales de chaque énergie possède toute la table.
    montrer(nombres) { Object.entries(nombres).forEach(([id, n]) => tous[id].forEach((c, k) => { c.cible = k < n ? 1 : 0; })); },
    cacher() { Object.values(tous).flat().forEach((c) => { c.cible = c.vue = 0; c.o.visible = false; }); },
    temps(v) { vent = v; },
    tourner(oui) { marche = oui; },
    animer(dt, t) {
      Object.values(tous).forEach((liste) => liste.forEach((c, k) => {
        c.vue += (c.cible - c.vue) * (1 - Math.exp(-dt * 6));
        c.o.visible = c.vue > 0.02;
        if (!c.o.visible) return;
        c.o.scale.setScalar(c.vue);
        const { rotor, fumee: f, feu } = c.o.userData;
        if (rotor) rotor.rotation.z -= dt * vent * (1.7 + k * 0.1);
        if (feu) { feu.visible = marche; feu.scale.y = 0.85 + 0.25 * Math.sin(t * 13 + k * 2); }
        if (f) { f.visible = marche; f.children.forEach((b) => { const p = (t * 0.28 + b.userData.k / 3 + k * 0.13) % 1; b.position.set(Math.sin(p * 4 + k) * 0.03, p * 0.4, 0); b.scale.setScalar(f.userData.taille * (0.7 + p * 0.9) * Math.sin(Math.PI * Math.min(1, p * 1.02))); }); }
      }));
    },
  };
}

// ---------------------------------------------------------------------
// Le ciel au-dessus de la maquette : un soleil, des nuages suspendus, pluie, neige ou éclair.
// ---------------------------------------------------------------------
export function ciel({ leger = false } = {}) {
  const g = new THREE.Group(), coton = mat(0xf4f6f8, { roughness: 1 }), nuages = [];
  const soleil = new THREE.Group(), or = mat(0xffcf24, { emissive: 0xffa800, emissiveIntensity: 0.75 });
  soleil.add(new THREE.Mesh(new THREE.SphereGeometry(0.27, 26, 18), or));
  for (let k = 0; k < 10; k++) { const r = new THREE.Mesh(boite(0.055, 0.16, 0.055, 0.02), or), a = k * Math.PI / 5; r.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0); r.rotation.z = a - Math.PI / 2; soleil.add(r); }
  soleil.position.set(-1.35, 2.25, -0.9);
  g.add(soleil);
  [[-0.75, 2.3, -0.7, 1], [0.95, 2.45, -0.9, 1.15], [1.9, 2.1, -0.4, 0.8], [0.1, 2.6, -1.1, 0.9]].forEach(([x, y, z, e]) => {
    const n = new THREE.Group();
    [[0, 0, 0.2], [0.22, -0.03, 0.15], [-0.23, -0.04, 0.14], [0.08, 0.11, 0.14]].forEach(([a, b, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), coton); s.position.set(a, b, 0); n.add(s); });
    n.position.set(x, y, z); n.userData = { x, e, vue: 0 }; g.add(n); nuages.push(n);
  });
  const nb = leger ? 40 : 90, gouttes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), nb), pose = new THREE.Object3D(), r = aleatoire(9);
  const sorts = Array.from({ length: nb }, () => [r() * 4.4 - 2.2, r(), r() * 3.4 - 1.9]);
  gouttes.visible = false; g.add(gouttes);
  let etat = { soleil: 1, nuages: 1, chute: null };
  g.userData.regler = (e) => { etat = e; };
  g.userData.animer = (dt, t) => {
    const k = 1 - Math.exp(-dt * 4), but = etat.soleil, v = soleil.scale.x + (Math.max(0.001, but) - soleil.scale.x) * k;
    soleil.scale.setScalar(v); soleil.rotation.z = t * 0.15; soleil.visible = v > 0.03;
    nuages.forEach((n, i) => {
      n.userData.vue += ((i < etat.nuages ? n.userData.e : 0) - n.userData.vue) * k;
      n.scale.setScalar(Math.max(0.001, n.userData.vue)); n.visible = n.userData.vue > 0.03;
      n.position.x = n.userData.x + Math.sin(t * 0.3 + i * 2) * 0.13;
    });
    coton.color.lerp(new THREE.Color(etat.chute === 'pluie' ? 0x8b9aa8 : 0xf4f6f8), k);
    gouttes.visible = !!etat.chute;
    if (!etat.chute) return;
    const neige = etat.chute === 'neige';
    gouttes.material.color.set(neige ? 0xffffff : 0x9ad4ff);
    sorts.forEach(([x, p, z], i) => {
      const f = (p + t * (neige ? 0.22 : 1.1)) % 1;
      pose.position.set(x + (neige ? Math.sin(t + i) * 0.08 : -f * 0.35), 2.2 * (1 - f), z); pose.scale.set(1, neige ? 1 : 3.4, 1); pose.updateMatrix();
      gouttes.setMatrixAt(i, pose.matrix);
    });
    gouttes.instanceMatrix.needsUpdate = true;
  };
  return g;
}
