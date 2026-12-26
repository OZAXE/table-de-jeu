// =====================================================================
// Thème « Galerie » (Le Faussaire) : une salle de musée le soir, murs bleu
// nuit et cadres dorés. Au milieu, sur son estrade, le chevalet : la toile
// montre le tableau que la table est en train de peindre, en direct. À la
// révélation, un coup de tampon tombe dessus.
// Repère : le sol est à y = 0, le chevalet au fond (z < 0), les visiteurs devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage, aleatoire, quandPolices } from './outils.js';

export const FOND = 0x141a38;
export const TOILE = { l: 2.0, h: 1.5, y: 1.62, z: -0.95 };       // le tableau sur le chevalet
export const ESTRADE = { y: 0.18, z: -0.85, rayon: 1.65 };
export const PAPIER = '#fbf3e2';

export function preparerAmbianceGalerie(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x4a5aa0, sol: 0x140c10, intensite: 0, leger });
}

// Les tableaux accrochés : des chefs-d'œuvre de comptoir.
const OEUVRES = [
  // Portrait d'une pinte, façon grand maître.
  (x, L, H) => {
    const g = x.createRadialGradient(L * 0.45, H * 0.4, 10, L / 2, H / 2, L * 0.8);
    g.addColorStop(0, '#8a5a2c'); g.addColorStop(1, '#2a1710'); x.fillStyle = g; x.fillRect(0, 0, L, H);
    x.fillStyle = '#e59a1c'; x.beginPath(); x.moveTo(L * 0.31, H * 0.3); x.lineTo(L * 0.67, H * 0.3); x.lineTo(L * 0.62, H * 0.86); x.lineTo(L * 0.36, H * 0.86); x.fill();
    x.strokeStyle = '#e8d8b8'; x.lineWidth = L * 0.045; x.beginPath(); x.arc(L * 0.68, H * 0.52, L * 0.12, -1.3, 1.4); x.stroke();
    x.fillStyle = '#fff6e0'; [[0.34, 0.28], [0.44, 0.23], [0.55, 0.24], [0.64, 0.29], [0.49, 0.3]].forEach(([a, b]) => { x.beginPath(); x.arc(a * L, b * H, L * 0.085, 0, 7); x.fill(); });
  },
  // Aplats de couleurs : de l'art moderne.
  (x, L, H) => {
    x.fillStyle = '#f6ecd8'; x.fillRect(0, 0, L, H);
    [['#d8392b', 0, 0, 0.55, 0.5], ['#2f6fd0', 0.55, 0.62, 0.45, 0.38], ['#f0b81e', 0, 0.76, 0.3, 0.24], ['#f0b81e', 0.8, 0, 0.2, 0.3]].forEach(([c, a, b, l, h]) => { x.fillStyle = c; x.fillRect(a * L, b * H, l * L, h * H); });
    x.fillStyle = '#1c1a1e'; [[0.53, 0, 0.035, 1], [0, 0.49, 1, 0.045], [0.28, 0.5, 0.035, 0.5], [0.55, 0.6, 0.45, 0.04], [0.78, 0, 0.035, 0.5]].forEach(([a, b, l, h]) => x.fillRect(a * L, b * H, l * L, h * H));
  },
  // La nuit étoilée, au-dessus d'un bar.
  (x, L, H) => {
    x.fillStyle = '#1f3f8a'; x.fillRect(0, 0, L, H);
    x.lineWidth = 5; for (let k = 0; k < 9; k++) { x.strokeStyle = k % 2 ? '#4c7fd0' : '#8fb6ea'; x.beginPath(); for (let i = 0; i <= L; i += 8) x.lineTo(i, H * (0.1 + k * 0.07) + Math.sin(i / L * 7 + k * 0.6) * 12); x.stroke(); }
    [[0.2, 0.2, 0.05], [0.5, 0.14, 0.035], [0.8, 0.24, 0.09], [0.38, 0.38, 0.03]].forEach(([a, b, r]) => { x.fillStyle = 'rgba(255,220,110,.35)'; x.beginPath(); x.arc(a * L, b * H, r * L * 1.8, 0, 7); x.fill(); x.fillStyle = '#ffd95e'; x.beginPath(); x.arc(a * L, b * H, r * L, 0, 7); x.fill(); });
    x.fillStyle = '#16244a'; x.fillRect(0, H * 0.72, L, H); [[0.05, 0.6, 0.2], [0.3, 0.66, 0.24], [0.62, 0.58, 0.18], [0.82, 0.64, 0.2]].forEach(([a, b, l]) => { x.fillStyle = '#22315e'; x.fillRect(a * L, b * H, l * L, H); x.fillStyle = '#ffcf5a'; x.fillRect((a + 0.05) * L, (b + 0.1) * H, L * 0.045, H * 0.06); });
  },
  // Trois verres, nature morte.
  (x, L, H) => {
    x.fillStyle = '#4f8a78'; x.fillRect(0, 0, L, H); x.fillStyle = '#b5602e'; x.fillRect(0, H * 0.7, L, H);
    [[0.27, '#a3283c'], [0.52, '#e9b949'], [0.76, '#e88aa8']].forEach(([a, c], k) => {
      const w = L * 0.09, y = H * (0.36 + (k % 2) * 0.05);
      x.fillStyle = c; x.beginPath(); x.moveTo(a * L - w, y); x.lineTo(a * L + w, y); x.quadraticCurveTo(a * L + w, y + H * 0.18, a * L, y + H * 0.2); x.quadraticCurveTo(a * L - w, y + H * 0.18, a * L - w, y); x.fill();
      x.fillStyle = '#f6ecd8'; x.fillRect(a * L - 3, y + H * 0.2, 6, H * 0.17); x.fillRect(a * L - w * 0.7, y + H * 0.36, w * 1.4, 6);
    });
  },
];

export function creerDecorGalerie(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), r = aleatoire(21);
  const or = mat(0xf0b840, { roughness: 0.32, metalness: 0.2 }), bois = mat(0xffffff, { map: texture(veinage('#b9783e', 7), 512, 256), roughness: 0.5 });
  const boisFonce = mat(0x5e2a18, { roughness: 0.5 }), velours = mat(0xb02a3c, { roughness: 0.8 }), ivoire = mat(0xfbf0da, { roughness: 0.6 });

  // La salle : parquet clair, mur bleu, soubassement et moulures.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mate(0xffffff, { map: texture(planches('#a8703f', { nb: 8, graine: 15, usure: 0.04 }), 512, 512, [7, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;       // dessiné après le reste : ce qui est caché n'est pas calculé
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), mate(0x35519c));
  mur.position.set(0, 4.5, -3.0);
  decor.add(sol, mur);

  const fixe = new THREE.Group();
  const poser = (geometrie, matiere, x, y, z) => { const m = new THREE.Mesh(geometrie, matiere); m.position.set(x, y, z); fixe.add(m); return m; };
  poser(boite(26, 0.7, 0.12, 0.04), mat(0x263b78, { roughness: 0.7 }), 0, 0.35, -2.95);
  poser(boite(26, 0.07, 0.18, 0.03), or, 0, 0.73, -2.93);

  // Un cadre doré et sa toile. Coins ronds, baguettes épaisses.
  const cadre = (l, h, x, y, z, ep = 0.13) => {
    for (const s of [-1, 1]) {
      poser(boite(l + ep * 2, ep, 0.14, 0.05), or, x, y + s * (h + ep) / 2, z);
      poser(boite(ep, h + ep * 2, 0.14, 0.05), or, x + s * (l + ep) / 2, y, z);
      for (const t of [-1, 1]) poser(new THREE.SphereGeometry(ep * 0.72, 16, 12), or, x + s * (l + ep) / 2, y + t * (h + ep) / 2, z + 0.03);
    }
  };
  [[-2.35, 1.95, 0.95, 1.2, 0], [2.35, 1.95, 0.95, 1.2, 3], [-3.95, 2.05, 1.3, 1.0, 1], [3.95, 2.05, 1.3, 1.0, 2]].forEach(([x, y, l, h, k]) => {
    cadre(l, h, x, y, -2.88);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mate(0xffffff, { map: texture(OEUVRES[k], 256, Math.round(256 * h / l)) }));
    t.position.set(x, y, -2.86); decor.add(t);
    // Son petit cartel, et la lampe au-dessus.
    poser(boite(0.26, 0.1, 0.02, 0.01), ivoire, x, y - h / 2 - 0.34, -2.92);
    poser(boite(0.44, 0.05, 0.09, 0.02), or, x, y + h / 2 + 0.3, -2.7);
  });

  // L'estrade ronde du chevalet.
  const R = ESTRADE.rayon, V = (x, y) => new THREE.Vector2(x, y);
  poser(new THREE.LatheGeometry([V(R + 0.06, 0), V(R + 0.06, ESTRADE.y - 0.06), V(R + 0.1, ESTRADE.y - 0.04), V(R + 0.1, ESTRADE.y - 0.01), V(R + 0.05, ESTRADE.y), V(R - 0.02, ESTRADE.y)], 56), boisFonce, 0, 0, ESTRADE.z);
  poser(new THREE.TorusGeometry(R + 0.07, 0.022, 8, 56).rotateX(Math.PI / 2), or, 0, ESTRADE.y - 0.09, ESTRADE.z);
  const dessus = new THREE.Mesh(new THREE.CircleGeometry(R, 56), mate(0xc23a4c));
  dessus.rotation.x = -Math.PI / 2; dessus.position.set(0, ESTRADE.y, ESTRADE.z); dessus.receiveShadow = true;
  decor.add(dessus);

  // Le chevalet : deux pieds devant, un derrière, la tablette et la barre du haut.
  const T = TOILE, bas = T.y - T.h / 2;
  for (const s of [-1, 1]) { const p = poser(boite(0.09, 2.5, 0.09, 0.03), bois, s * 0.68, 1.36, T.z - 0.12); p.rotation.z = s * 0.1; }
  poser(boite(0.09, 2.4, 0.09, 0.03), bois, 0, 1.3, T.z - 0.55).rotation.x = 0.32;
  poser(boite(0.1, 0.62, 0.09, 0.03), bois, 0, T.y + T.h / 2 + 0.2, T.z - 0.12);
  poser(boite(T.l * 0.86, 0.09, 0.3, 0.03), bois, 0, bas - 0.17, T.z + 0.04);
  cadre(T.l, T.h, 0, T.y, T.z, 0.12);
  // Des pots et leurs pinceaux, au pied du chevalet.
  [[-1.05, -0.35, 0xe2483a], [-0.86, -0.18, 0xf0b81e], [1.02, -0.3, 0x2f7fe0]].forEach(([x, z, c]) => {
    poser(new THREE.CylinderGeometry(0.085, 0.075, 0.16, 24), ivoire, x, ESTRADE.y + 0.08, z);
    poser(new THREE.CylinderGeometry(0.077, 0.077, 0.02, 24), mat(c, { roughness: 0.3 }), x, ESTRADE.y + 0.155, z);
    const m = poser(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), bois, x + 0.03, ESTRADE.y + 0.28, z); m.rotation.z = -0.3 + r() * 0.2;
  });
  // Les cordons de velours, de chaque côté.
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * 2.05, 0.72, -1.5), b = new THREE.Vector3(s * 2.75, 0.72, -0.55);
    for (const p of [a, b]) {
      poser(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 28), or, p.x, 0.025, p.z);
      poser(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 14), or, p.x, 0.39, p.z);
      poser(new THREE.SphereGeometry(0.058, 16, 12), or, p.x, 0.79, p.z);
    }
    const creux = a.clone().lerp(b, 0.5); creux.y = 0.42;
    poser(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, creux, b), 24, 0.036, 10), velours, 0, 0, 0);
  }
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });
  const ombre = ombreContact(0.9, 0.35); ombre.position.set(0, ESTRADE.y + 0.004, T.z); decor.add(ombre);

  // La toile en cours. La page la peint (peindre) ; le tampon s'ajoute par-dessus.
  const L = 640, H = 480;
  const toile = document.createElement('canvas'); toile.width = L; toile.height = H;
  const ctx = toile.getContext('2d');
  const tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(T.l, T.h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 }));
  surface.position.set(0, T.y, T.z + 0.02); surface.receiveShadow = !leger;
  decor.add(surface);

  // Le tampon : une étiquette posée sur la toile, qui tombe de haut.
  const cTampon = document.createElement('canvas'); cTampon.width = 640; cTampon.height = 220;
  const texTampon = new THREE.CanvasTexture(cTampon); texTampon.colorSpace = THREE.SRGBColorSpace;
  const tampon = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.6), new THREE.MeshBasicMaterial({ map: texTampon, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  tampon.position.set(0, T.y, T.z + 0.06); tampon.rotation.z = 0.16; tampon.visible = false;
  decor.add(tampon);
  let chute = 0;
  const encrer = (texte, couleur) => {
    const x = cTampon.getContext('2d');
    x.clearRect(0, 0, 640, 220);
    x.fillStyle = 'rgba(251,243,226,.86)'; x.fillRect(22, 22, 596, 176);
    x.strokeStyle = x.fillStyle = couleur; x.lineWidth = 13; x.strokeRect(24, 24, 592, 172);
    x.font = '400 168px "League Gothic", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(texte, 320, 122, 556);
    texTampon.needsUpdate = true;
  };
  let marque = null;
  quandPolices(['400 168px "League Gothic"'], () => { if (marque) encrer(...marque); });
  scene.add(decor);

  return {
    decor,
    // dessiner(ctx) travaille dans le repère du jeu : 400 x 300.
    peindre(dessiner) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PAPIER; ctx.fillRect(0, 0, L, H);
      ctx.setTransform(L / 400, 0, 0, H / 300, 0, 0);
      dessiner(ctx);
      tex.needsUpdate = true;
    },
    tamponner(texte, couleur) {
      marque = [texte, couleur];
      encrer(texte, couleur);
      tampon.visible = true; chute = 1;
    },
    nettoyer() { tampon.visible = false; marque = null; },
    animer(dt) {
      if (!chute) return;
      chute = Math.max(0, chute - dt * 4);
      tampon.scale.setScalar(1 + chute * chute * 1.6);
      tampon.material.opacity = 1 - chute * 0.7;
    },
  };
}
