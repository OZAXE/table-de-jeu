// =====================================================================
// Thème « La rue » (Les Patrons de bar) : une rue de bars en modèle réduit,
// posée sur un vrai comptoir en bois, à la tombée de la nuit. Une façade par
// joueur, à sa couleur, avec ses travaux sur le toit ; devant, les clients du
// soir, une petite pinte pour dix : pleine s'il est servi, vide s'il repart.
// Au-delà de cinq joueurs, un second rang de bars monte sur une marche.
// Repère : le dessus du comptoir est à y = 0. Lumières : da/patte.js.
//
// Version légère : pas de reflets calculés, moins de petites pintes.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact, pinte, remplir } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage } from './outils.js';

export const FOND = 0x4b2c54;
export const LUMIERE = { echelle: 2.8, chaud: 0xffdfae, ambiance: 0xc79ad0, rebond: 0x6a4030, force: 0.8, fond: 1.05 };
export const LARGEUR = 7.2, MARCHE = 1.3;
const IVOIRE = 0xfbf3e2;

export function preparerAmbianceRue(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

export function creerDecorRue(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), fixe = new THREE.Group();
  const poser = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), mate(0xffffff, { map: texture((x, L, H) => {
    // Le crépuscule derrière la rue, et les toits de la ville au loin.
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#33224f'); g.addColorStop(0.5, '#7a3d68'); g.addColorStop(0.74, '#e0785a'); g.addColorStop(1, '#f2a45e');
    x.fillStyle = g; x.fillRect(0, 0, L, H);
    x.fillStyle = '#5a2f58';
    for (let k = 0; k < 26; k++) { const h = 50 + (k * 37 % 60); x.fillRect(k * L / 26, H * 0.8 - h, L / 26 + 1, H); }
    x.fillStyle = '#ffcf7a';
    for (let k = 0; k < 70; k++) if (k * 7 % 5 < 3) x.fillRect((k * 61) % L, H * 0.8 - 30 + (k * 29 % 70), 6, 8);
  }, 1024, 512) }));
  mur.position.set(0, 2.6, -6.2);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), mate(0xffffff, { map: texture(planches('#6d4630', { nb: 7, graine: 4, usure: 0.05 }), 512, 512, [8, 4]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1.9; sol.renderOrder = 2;
  decor.add(mur, sol);

  // Le comptoir : plateau épais, face en bois, barre de laiton.
  const bois = mat(0xffffff, { map: texture(veinage('#a8662f', 6), 1024, 256), roughness: 0.4 }), sombre = mat(0xffffff, { map: texture(planches('#7b3f24', { nb: 14, vertical: true, graine: 8, usure: 0.02 }), 1024, 256), roughness: 0.6 });
  const laiton = mat(0xe0a63c, { roughness: 0.3 });
  poser(boite(LARGEUR + 0.7, 0.26, 4.1, 0.12), bois, 0, -0.13, 0.1);
  poser(boite(LARGEUR + 0.2, 1.8, 3.5, 0.08), sombre, 0, -1.1, 0.05);
  const barre = poser(new THREE.CylinderGeometry(0.05, 0.05, LARGEUR + 0.3, 18), laiton, 0, -0.55, 1.98); barre.rotation.z = Math.PI / 2;
  // La chaussée et son trottoir.
  poser(boite(LARGEUR, 0.03, 3.2, 0.015), mat(0x6b6470, { roughness: 0.85 }), 0, 0.012, -0.05);
  poser(boite(LARGEUR, 0.05, 1.6, 0.02), mat(0xcdbfb4, { roughness: 0.8 }), 0, 0.022, -0.85);
  coudre(fixe).forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.receiveShadow = true; m.castShadow = !leger; decor.add(m); });

  // La marche du second rang, montrée quand la rue se remplit.
  const marche = new THREE.Mesh(boite(LARGEUR, MARCHE, 1.15, 0.06), mat(0xb98a63, { roughness: 0.75 }));
  marche.position.set(0, MARCHE / 2, -1.2); marche.castShadow = marche.receiveShadow = true; marche.visible = false;
  decor.add(marche);

  // Une guirlande de guinguette au-dessus de la rue.
  const nb = leger ? 14 : 24, ampoules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 9), mat(0xffd98a, { emissive: 0xffb640, emissiveIntensity: 1.2 }), nb), pose = new THREE.Object3D(), fil = [];
  for (let k = 0; k <= 60; k++) { const u = k / 60; fil.push(new THREE.Vector3((u - 0.5) * 9, 3.2 - 0.32 * Math.abs(Math.sin(u * Math.PI * 3)), -1.75)); }
  decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fil), new THREE.LineBasicMaterial({ color: 0x2a1a24 })));
  for (let k = 0; k < nb; k++) { pose.position.copy(fil[Math.round((k + 0.5) / nb * 60)]); pose.position.y -= 0.06; pose.updateMatrix(); ampoules.setMatrixAt(k, pose.matrix); }
  decor.add(ampoules);
  scene.add(decor);
  decor.userData.marche = marche;
  return decor;
}

// Où se tient chaque bar : un rang jusqu'à cinq, deux au-delà, le mien toujours devant au milieu.
export function places(n, moi) {
  const devant = n <= 5 ? n : Math.ceil(n / 2), ordre = [];
  for (let k = 0; k < n; k++) ordre.push(moi >= 0 && moi < n ? (moi + k) % n : k);
  const lieux = new Array(n);
  const ranger = (liste, y, z) => {
    const pas = Math.min(1.42, (LARGEUR - 0.2) / liste.length), milieu = (liste.length - 1) / 2;
    liste.forEach((i, k) => {
      const place = Math.floor(milieu) + (k % 2 ? Math.ceil(k / 2) : -k / 2);
      lieux[i] = { x: (place - milieu) * pas, y, z, echelle: Math.min(1, pas / 1.18), devant: y === 0 };
    });
  };
  ranger(ordre.slice(0, devant), 0, n <= 5 ? -0.75 : -0.15);
  if (n > devant) ranger(ordre.slice(devant), MARCHE, -1.3);
  return lieux;
}

// ---------------------------------------------------------------------
// Un bar. userData : lumiere(0..1), travaux(liste), clients(servis, refuses), concert(rang), animer(dt, t).
// ---------------------------------------------------------------------
const G = {};
function piece(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }
const PAR_BAR = 9;      // petites pintes montrées au plus
export function bar(couleur, { leger = false } = {}) {
  const g = new THREE.Group(), c = new THREE.Color(couleur);
  const mur = mat(c.clone().lerp(new THREE.Color(0xffffff), 0.12), { roughness: 0.6 }), toit = mat(c.clone().multiplyScalar(0.55), { roughness: 0.6 });
  const creme = G.creme = G.creme || mat(IVOIRE, { roughness: 0.6 }), bois = G.bois = G.bois || mat(0x7a452a, { roughness: 0.6 });
  const fixe = new THREE.Group();
  fixe.add(piece(boite(1.0, 0.92, 0.55, 0.05), mur, 0, 0.5, 0), piece(boite(1.1, 0.09, 0.66, 0.035), toit, 0, 0.99, 0), piece(boite(1.04, 0.08, 0.6, 0.02), creme, 0, 0.08, 0));
  // Le store rayé, à la couleur du joueur.
  for (let k = 0; k < 6; k++) { const b = piece(boite(0.168, 0.03, 0.26, 0.012), k % 2 ? creme : toit, (k - 2.5) * 0.168, 0.66, 0.37); b.rotation.x = 0.5; fixe.add(b); }
  fixe.add(piece(boite(0.24, 0.46, 0.04, 0.02), bois, 0.27, 0.32, 0.275));
  coudre(fixe).forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.castShadow = m.receiveShadow = true; g.add(m); });
  // La vitrine et l'imposte : elles s'allument avec le monde.
  const vitre = mat(0x4a3550, { emissive: 0xffb347, emissiveIntensity: 0.15, roughness: 0.35 });
  g.add(piece(boite(0.48, 0.32, 0.03, 0.015), vitre, -0.17, 0.38, 0.28), piece(boite(0.8, 0.13, 0.03, 0.015), vitre, 0, 0.83, 0.28));
  g.add(ombreContact(0.75, 0.4));

  // Les travaux, posés une fois pour toutes puis montrés.
  const or = G.or = G.or || mat(0xf2a93a, { roughness: 0.3 }), cuivre = G.cuivre = G.cuivre || mat(0xd97b3f, { roughness: 0.28 }), rouge = G.rouge = G.rouge || mat(0xe2483a, { roughness: 0.5 });
  const T = { terrasse: new THREE.Group(), scene: new THREE.Group(), brasserie: new THREE.Group(), enseigne: new THREE.Group() };
  const parasol = piece(new THREE.ConeGeometry(0.24, 0.13, 8), rouge, 0, 0.52, 0);
  T.terrasse.add(parasol, piece(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), creme, 0, 0.25, 0), piece(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), bois, 0, 0.2, 0));
  T.terrasse.position.set(-0.4, 0.03, 0.62);
  const lampes = mat(0xff9fe0, { emissive: 0xff5cc8, emissiveIntensity: 0.9 });
  T.scene.add(piece(boite(0.4, 0.035, 0.035, 0.01), bois, 0, 0.2, 0));
  for (let k = 0; k < 3; k++) T.scene.add(piece(new THREE.SphereGeometry(0.05, 14, 10), lampes, (k - 1) * 0.15, 0.17, 0.02));
  for (const s of [-1, 1]) T.scene.add(piece(boite(0.03, 0.22, 0.03, 0.01), bois, s * 0.19, 0.11, 0));
  const cuve = piece(new THREE.SphereGeometry(0.13, 22, 16), cuivre, 0, 0.17, 0); cuve.scale.y = 1.15;
  T.brasserie.add(cuve, piece(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 14), cuivre, 0, 0.36, 0), piece(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 20), bois, 0, 0.025, 0));
  const neon = mat(0xffe25a, { emissive: 0xffc400, emissiveIntensity: 1 }), fleche = new THREE.Shape([[-0.2, 0.05], [0.04, 0.05], [0.04, 0.14], [0.2, 0], [0.04, -0.14], [0.04, -0.05], [-0.2, -0.05]].map(([a, b]) => new THREE.Vector2(a, b)));
  const f = piece(new THREE.ExtrudeGeometry(fleche, { depth: 0.04, bevelEnabled: false }), neon, 0, 0.26, 0); f.rotation.z = -0.9;
  T.enseigne.add(f, piece(boite(0.03, 0.2, 0.03, 0.01), bois, 0, 0.09, 0));
  g.add(...Object.values(T));
  Object.values(T).forEach(o => { o.visible = false; });

  // Les notes de musique d'un soir de concert.
  G.note = G.note || texture((x) => { x.font = '104px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe9a8'; x.strokeStyle = '#3a1f3f'; x.lineWidth = 9; x.strokeText('♫', 64, 68); x.fillText('♫', 64, 68); }, 128);
  const notes = [0, 1, 2].map((k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.note, transparent: true, fog: false, toneMapped: false, depthWrite: false })); s.scale.setScalar(0.24); s.visible = false; s.userData.k = k; g.add(s); return s; });

  // Les clients : une petite pinte pour dix, sur deux rangs devant la porte.
  const clients = Array.from({ length: PAR_BAR }, (_, k) => {
    const p = pinte(), rang = k < 5 ? 0 : 1;
    p.scale.setScalar(0.5); p.rotation.y = -0.5;
    p.position.set((k - (rang ? 7.5 : 2)) * 0.19, 0.045, 0.62 + rang * 0.2);
    p.visible = false; g.add(p);
    return { p, cible: 0, vue: 0, plein: true };
  });

  let eclat = 0.15, vise = 0.15, concert = 0, neufs = -1;
  g.userData = {
    lumiere(v) { vise = 0.15 + v * 1.5; },
    travaux(liste) {
      const toits = liste.filter(t => t !== 'terrasse');
      Object.entries(T).forEach(([id, o]) => { o.visible = liste.includes(id); if (id !== 'terrasse' && o.visible) o.position.set(toits.length > 1 ? (toits.indexOf(id) - 0.5) * 0.52 : 0, 1.03, 0.08); });
    },
    concert(rang) { concert = rang; },
    // part : la part de la soirée déjà jouée, entre 0 et 1.
    clients(servis, refuses, part = 1) {
      const s = servis ? Math.max(1, Math.round(servis / 10)) : 0, r = refuses >= 5 ? Math.max(1, Math.round(refuses / 10)) : 0;
      const total = Math.min(PAR_BAR, s + r), pleins = Math.max(Math.min(s, 1), Math.min(s, total - Math.min(r, 3))), cle = s * 100 + r;
      if (cle !== neufs) { neufs = cle; clients.forEach((c2, k) => { remplir(c2.p, k < pleins ? 1 : 0, { fond: 0 }); }); }
      clients.forEach((c2, k) => { c2.cible = k < Math.round(total * part) ? 1 : 0; });
    },
    animer(dt, t) {
      const k = 1 - Math.exp(-dt * 7);
      eclat += (vise - eclat) * k * 0.6; vitre.emissiveIntensity = eclat;
      clients.forEach((c2) => { c2.vue += (c2.cible - c2.vue) * k; c2.p.visible = c2.vue > 0.03; c2.p.scale.setScalar(0.5 * Math.max(0.001, c2.vue)); });
      if (T.scene.visible) lampes.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 4);
      if (T.enseigne.visible) neon.emissiveIntensity = Math.sin(t * 5) > -0.3 ? 1.2 : 0.35;
      notes.forEach((s) => {
        s.visible = concert > 0 && s.userData.k < concert + 1;
        const p = (t * 0.35 + s.userData.k / 3) % 1;
        s.position.set(-0.42 + s.userData.k * 0.42 + Math.sin(p * 6 + s.userData.k) * 0.06, 0.75 + p * 0.75, 0.42);
        s.material.opacity = Math.sin(p * Math.PI);
      });
    },
  };
  return g;
}
