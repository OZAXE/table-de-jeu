// =====================================================================
// Thème « Mine » (La Bombe) : une galerie de mine de dessin animé, chaude
// et bleutée. Au milieu, une grosse bobine de câble sert de table. Derrière :
// étais de bois, lanternes, caisses d'explosifs, wagonnet de cristaux.
// La bombe ronde, sa mèche et l'explosion sont ici aussi.
// Repère : le dessus de la table est à y = 0, le sol à y = SOL.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, moins de fumée.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { aleatoire, texture, mat, mate, coudre, ambiance, planches, veinage, ombreAuSol } from './outils.js';

export const FOND = 0x1d3a48;
export const SOL = -1.15;
export const RAYON = 1.75;          // la table

export function preparerAmbianceMine(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x4a8a9a, sol: 0x2a1a10, intensite: 0, leger });
}

const cylindre = (haut, bas, h, matiere, x = 0, y = 0, z = 0, cotes = 24) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(haut, bas, h, cotes), matiere);
  m.position.set(x, y, z);
  return m;
};

// La paroi : un demi-tunnel dont chaque point est un peu bousculé, en facettes.
function paroi(leger) {
  const r = aleatoire(11), g = new THREE.CylinderGeometry(6.2, 6.8, 8, leger ? 26 : 40, leger ? 5 : 8, true, Math.PI * 0.42, Math.PI * 1.16).toNonIndexed();
  const p = g.attributes.position, bosses = new Map(), couleurs = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const cle = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
    if (!bosses.has(cle)) bosses.set(cle, [0.9 + r() * 0.16, (r() - 0.5) * 0.4]);
    const [k, dy] = bosses.get(cle);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + dy, p.getZ(i) * k);
  }
  for (let f = 0; f < p.count / 3; f++) { c.set(0x3f7f8c).lerp(new THREE.Color(0x5a5f9a), r() * 0.55).multiplyScalar(0.82 + r() * 0.3); for (let k = 0; k < 3; k++) couleurs.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mate(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  m.position.set(0, SOL + 3.4, 0.6);
  return m;
}

export function creerDecorMine(scene, { leger = false } = {}) {
  const decor = new THREE.Group();
  const bois = mat(0xa9652f, { roughness: 0.7 }), boisFonce = mat(0x6f3f20, { roughness: 0.75 });
  const fer = mat(0x5c6672, { roughness: 0.45, metalness: 0.35 }), rouge = mat(0xd8402c, { roughness: 0.55 }), ivoire = mat(0xfbf0d8, { roughness: 0.7 });
  const cyan = mat(0x4fe0e0, { roughness: 0.2, emissive: 0x18a0b0, emissiveIntensity: 0.55 }), violet = mat(0xc47cff, { roughness: 0.2, emissive: 0x6a2ac0, emissiveIntensity: 0.5 });

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mate(0xffffff, { map: texture((x, L, H) => {
    const r = aleatoire(6);
    x.fillStyle = '#a5694a'; x.fillRect(0, 0, L, H);
    for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,35,30' : '235,170,120'},${0.05 + r() * 0.09})`; x.beginPath(); x.ellipse(r() * L, r() * H, 10 + r() * 40, 6 + r() * 18, r() * 3, 0, 7); x.fill(); }
  }, 512, 512, [4, 4]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, SOL, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;        // dessiné après la table : ce qui est caché n'est pas calculé
  decor.add(sol, paroi(leger), ombreAuSol(2.3, SOL));

  // --- Tout ce qui ne bouge pas, cousu par matière ---
  const fixe = new THREE.Group();
  // Deux cadres d'étais.
  for (const [z, l] of [[-3.1, 3.1], [-4.6, 2.7]]) {
    for (const c of [-1, 1]) {
      const poteau = new THREE.Mesh(boite(0.34, 4.3, 0.34, 0.07), bois); poteau.position.set(c * l, SOL + 2.1, z); poteau.rotation.z = c * 0.05;
      const equerre = new THREE.Mesh(boite(0.2, 1.1, 0.22, 0.05), boisFonce); equerre.position.set(c * (l - 0.42), SOL + 3.75, z); equerre.rotation.z = c * -0.8;
      fixe.add(poteau, equerre);
    }
    const poutre = new THREE.Mesh(boite(l * 2 + 1, 0.38, 0.4, 0.08), bois); poutre.position.set(0, SOL + 4.25, z); fixe.add(poutre);
  }
  // Rails et wagonnet plein de cristaux.
  for (const x of [-0.42, 0.42]) { const rail = new THREE.Mesh(boite(0.07, 0.09, 5, 0.02), fer); rail.position.set(x - 1.75, SOL + 0.1, -3.4); fixe.add(rail); }
  for (let k = 0; k < 7; k++) { const t = new THREE.Mesh(boite(1.25, 0.07, 0.2, 0.03), boisFonce); t.position.set(-1.75, SOL + 0.035, -1.4 - k * 0.65); fixe.add(t); }
  const w = new THREE.Group(); w.position.set(-1.75, SOL + 0.2, -2.75);
  const caisse = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.58, 0.72, 4, 1), mat(0x3f6fb0, { roughness: 0.5 })); caisse.rotation.y = Math.PI / 4; caisse.position.y = 0.55;
  const bord = new THREE.Mesh(boite(1.24, 0.1, 1.24, 0.04), fer); bord.position.y = 0.92;
  w.add(caisse, bord);
  for (const [x, z] of [[-0.42, 0.34], [0.42, 0.34], [-0.42, -0.34], [0.42, -0.34]]) { const r = cylindre(0.17, 0.17, 0.1, fer, x, 0.12, z); r.rotation.z = Math.PI / 2; w.add(r); }
  const cristal = (g, matiere, x, y, z, h, rx, rz) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0, h * 0.26, h, 6), matiere), b = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.26, h * 0.16, h * 0.35, 6), matiere), q = new THREE.Group(); c.position.y = h * 0.5; b.position.y = -h * 0.17; q.add(c, b); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); g.add(q); };
  cristal(w, cyan, -0.2, 1.02, 0.1, 0.6, 0.1, 0.25); cristal(w, violet, 0.25, 1.0, 0.15, 0.5, 0.2, -0.35); cristal(w, cyan, 0.05, 1.0, -0.25, 0.75, -0.15, -0.05); cristal(w, violet, -0.32, 0.98, -0.25, 0.42, -0.2, 0.5);
  fixe.add(w);
  // Des cristaux qui poussent au pied des parois.
  [[-3.7, -1.3, violet, 0.9], [3.75, -0.6, cyan, 0.8], [3.4, -3.9, violet, 1.1], [-3.5, 0.9, cyan, 0.6]].forEach(([x, z, m, h]) => {
    cristal(fixe, m, x, SOL + 0.1, z, h, 0.05, x < 0 ? -0.15 : 0.15); cristal(fixe, m, x + 0.3, SOL + 0.05, z + 0.2, h * 0.6, 0.3, -0.4); cristal(fixe, m, x - 0.28, SOL + 0.05, z + 0.12, h * 0.5, 0.25, 0.45);
  });
  // Caisses d'explosifs et bâtons rouges.
  const tnt = mat(0xffffff, { roughness: 0.7, map: texture((x, L, H) => {
    planches('#d09048', { nb: 4, usure: 0.05, graine: 9 })(x, L, H);
    x.fillStyle = '#d8402c'; x.fillRect(0, H * 0.3, L, H * 0.42);
    x.fillStyle = '#fbf0d8'; x.font = '900 86px Outfit, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BOUM', L / 2, H * 0.53, L * 0.86);
  }, 256) });
  [[2.35, 0, -2.75, 0.15], [3.15, 0, -2.35, -0.3], [2.6, 0.8, -2.6, -0.12]].forEach(([x, y, z, a]) => { const c = new THREE.Mesh(boite(0.8, 0.8, 0.8, 0.05), tnt); c.position.set(x, SOL + 0.4 + y, z); c.rotation.y = a; fixe.add(c); });
  [[1.62, -2.5], [1.76, -2.42], [1.69, -2.3]].forEach(([x, z]) => fixe.add(cylindre(0.075, 0.075, 0.5, rouge, x, SOL + 0.25, z, 14), cylindre(0.08, 0.08, 0.07, ivoire, x, SOL + 0.27, z, 14)));
  // La table : une bobine de câble couchée.
  fixe.add(cylindre(RAYON * 0.55, RAYON * 0.55, 0.95, boisFonce, 0, -0.65, 0, 40), cylindre(RAYON * 0.95, RAYON * 0.95, 0.14, boisFonce, 0, SOL + 0.08, 0, 48));
  for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(RAYON * 0.56, 0.085, 10, 48), rouge); c.rotation.x = Math.PI / 2; c.position.y = -0.36 - k * 0.15; fixe.add(c); }
  const V = (x, y) => new THREE.Vector2(x, y), R = RAYON;
  fixe.add(new THREE.Mesh(new THREE.LatheGeometry([V(0, -0.2), V(R - 0.04, -0.2), V(R + 0.02, -0.16), V(R + 0.04, -0.1), V(R + 0.02, -0.03), V(R - 0.05, 0)], 72), bois));
  coudre(fixe).forEach(({ geometrie, materiau }) => { const m = new THREE.Mesh(geometrie, materiau); m.castShadow = !leger; m.receiveShadow = true; decor.add(m); });

  // Le dessus : planches, cercle brûlé au milieu, boulons.
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 72), mat(0xffffff, { roughness: 0.6, map: texture((x, L, H) => {
    planches('#d2904e', { nb: 9, vertical: true, graine: 4, usure: 0.04 })(x, L, H);
    const g = x.createRadialGradient(L / 2, H / 2, L * 0.05, L / 2, H / 2, L * 0.24);
    g.addColorStop(0, 'rgba(30,14,10,.62)'); g.addColorStop(0.6, 'rgba(40,18,10,.32)'); g.addColorStop(1, 'rgba(40,18,10,0)');
    x.fillStyle = g; x.fillRect(0, 0, L, H);
    x.lineWidth = L * 0.018; x.strokeStyle = '#5a6470'; x.beginPath(); x.arc(L / 2, H / 2, L * 0.475, 0, 7); x.stroke();
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; x.fillStyle = '#c8d0d8'; x.beginPath(); x.arc(L / 2 + Math.cos(a) * L * 0.475, H / 2 + Math.sin(a) * L * 0.475, L * 0.009, 0, 7); x.fill(); }
  }, 1024) }));
  dessus.rotation.x = -Math.PI / 2; dessus.receiveShadow = true;
  decor.add(dessus);

  // Lanternes pendues aux étais : elles se balancent.
  const lanternes = [[-1.5, -3.0], [1.5, -3.0], [0, -4.5]].map(([x, z], k) => {
    const g = new THREE.Group(); g.position.set(x, SOL + 4.05, z);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueurRonde(), color: 0xffb04a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(1.7); halo.position.y = -0.78;
    const verre = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffdf94, toneMapped: false })); verre.position.y = -0.78; verre.scale.y = 1.25;
    g.add(cylindre(0.015, 0.015, 0.5, fer, 0, -0.25, 0, 6), cylindre(0.08, 0.2, 0.12, rouge, 0, -0.54, 0), cylindre(0.2, 0.2, 0.07, rouge, 0, -1.0, 0), verre, halo);
    g.userData.phase = k * 1.9;
    decor.add(g);
    return g;
  });
  scene.add(decor);
  return { decor, animer(t) { lanternes.forEach((g) => { g.rotation.z = Math.sin(t * 1.1 + g.userData.phase) * 0.06; }); } };
}

let texLueur = null;
function lueurRonde() {
  if (!texLueur) texLueur = texture((x, L) => { const g = x.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, L, L); }, 128);
  return texLueur;
}

// ---------------------------------------------------------------------
// La bombe : posée sur y = 0. battre(t, force) la fait palpiter ; force ne dépend
// que du temps écoulé, connu de tous : elle ne dit jamais quand ça explose.
// ---------------------------------------------------------------------
export function creerBombe() {
  const g = new THREE.Group(), corps = new THREE.Group();
  const noir = mat(0x2a3050, { roughness: 0.22, emissive: 0xff2a10, emissiveIntensity: 0 });
  const boule = new THREE.Mesh(new THREE.SphereGeometry(0.34, 40, 28), noir); boule.position.y = 0.34;
  const col = cylindre(0.12, 0.14, 0.12, mat(0x7a8494, { roughness: 0.35, metalness: 0.4 }), 0.13, 0.66, 0); col.rotation.z = -0.38;
  const courbe = new THREE.CatmullRomCurve3([[0.15, 0.7, 0], [0.21, 0.83, 0], [0.33, 0.88, 0.02], [0.4, 0.8, 0.05], [0.5, 0.84, 0.06]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const meche = new THREE.Mesh(new THREE.TubeGeometry(courbe, 24, 0.028, 10), mat(0xf3dfb4, { roughness: 0.9 }));
  const reflet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); reflet.scale.set(1.4, 0.8, 0.3); reflet.position.set(-0.13, 0.5, 0.265); reflet.rotation.set(-0.5, -0.4, 0.5);
  boule.castShadow = col.castShadow = true;
  corps.add(boule, col, meche, reflet);
  const bout = courbe.getPoint(1);
  const etincelle = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueurRonde(), color: 0xffc040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  const coeur = etincelle.clone(); coeur.material = etincelle.material.clone(); coeur.material.color.set(0xffffff);
  etincelle.position.copy(bout); coeur.position.copy(bout);
  const N = 14, pos = new Float32Array(N * 3), grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)),
    new THREE.PointsMaterial({ color: 0xffe08a, size: 0.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  grains.frustumCulled = false;
  corps.add(etincelle, coeur, grains);
  g.add(ombreContact(0.42, 0.6), corps);
  return Object.assign(g, {
    battre(t, force) {
      const b = Math.max(0, Math.sin(t * (4 + force * 9)));
      corps.scale.set(1 + b * 0.05 * (1 + force), 1 - b * 0.03, 1 + b * 0.05 * (1 + force));
      noir.emissiveIntensity = b * b * (0.05 + force * 0.45);
      const s = 0.42 + Math.sin(t * 31) * 0.07 + Math.sin(t * 47) * 0.06;
      etincelle.scale.setScalar(s); coeur.scale.setScalar(s * 0.42);
      for (let k = 0; k < N; k++) { const u = (t * 1.9 + k * 0.618) % 1, a = k * 2.4 + Math.floor(t * 1.9 + k * 0.618) * 1.7, r = u * 0.26; pos[k * 3] = bout.x + Math.cos(a) * r; pos[k * 3 + 1] = bout.y + u * 0.2 - u * u * 0.32; pos[k * 3 + 2] = bout.z + Math.sin(a) * r; }
      grains.geometry.attributes.position.needsUpdate = true;
    },
  });
}

// ---------------------------------------------------------------------
// L'explosion : un éclair, une boule de feu, puis de gros nuages ronds.
// ---------------------------------------------------------------------
export function creerExplosion(scene, { leger = false } = {}) {
  const g = new THREE.Group(), r = aleatoire(3); g.visible = false;
  const eclair = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueurRonde(), color: 0xffe2a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  g.add(eclair);
  const geo = new THREE.IcosahedronGeometry(0.3, 2), teintes = [0xffcf24, 0xff7a2a, 0xff5232, 0x6a5560, 0x8a7078];
  const nuages = Array.from({ length: leger ? 9 : 16 }, (_, k) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: teintes[k % teintes.length], emissive: teintes[k % teintes.length], emissiveIntensity: k % 5 < 3 ? 0.65 : 0.12, transparent: true }));
    const a = k * 2.4, e = 0.25 + r() * 0.95;
    m.userData = { dir: new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), l: 0.55 + r() * 0.6, t: 0.8 + r() * 0.8 };
    g.add(m);
    return m;
  });
  scene.add(g);
  let debut = -1;
  return {
    lancer(position, t) { g.position.copy(position); g.position.y += 0.3; debut = t; g.visible = true; },
    animer(t) {
      if (!g.visible) return;
      const u = (t - debut) / 1.9;
      if (u >= 1 || u < 0) { g.visible = false; return; }
      const v = 1 - Math.pow(1 - u, 4);
      eclair.scale.setScalar(1 + v * 6); eclair.material.opacity = Math.max(0, 1 - u * 3.2);
      nuages.forEach((m) => { const d = m.userData; m.position.copy(d.dir).multiplyScalar(d.l * v); m.position.y += u * 0.35; m.scale.setScalar(d.t * (0.3 + v * 1.1)); m.material.opacity = u < 0.45 ? 1 : 1 - (u - 0.45) / 0.55; });
    },
    get secousse() { return g.visible; },
  };
}
