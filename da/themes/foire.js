// =====================================================================
// Thème « Foire » (Le Baratin) : le stand du camelot, une nuit de fête foraine.
// Auvent rayé bordé d'ampoules, étagères de fioles, et sur l'étal une fiole
// par réponse : la même lettre que sur les téléphones. À la révélation, les
// mensonges tombent et la vraie s'illumine.
// Repère : le sol est à y = 0, le stand au fond (z < 0), le public devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, ampoules fixes.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { texture, mat, mate, coudre, ambiance, planches, veinage, aleatoire, quandPolices } from './outils.js';

export const FOND = 0x151a3c;
export const ETAL = { y: 0.78, z: -0.55, demi: 1.95 };      // dessus de l'étal
export const ESTRADE = { y: 0.3, z: -1.5 };                 // la caisse du camelot, derrière l'étal

const TEINTES = [0x35b8a6, 0xe2483a, 0x8a5ce0, 0x2f7fe0, 0xf07c2a, 0x3fae5c, 0xe05a9c];

export function preparerAmbianceFoire(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x4a5aa0, sol: 0x140c1c, intensite: 0, leger });
}

const tour = (points, n = 28) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
const GEO_FIOLE = tour([[0, 0], [0.105, 0], [0.12, 0.018], [0.12, 0.2], [0.1, 0.245], [0.048, 0.285], [0.044, 0.35], [0.058, 0.36], [0.058, 0.378], [0, 0.378]]);
const GEO_BOUCHON = new THREE.CylinderGeometry(0.04, 0.034, 0.07, 16).translate(0, 0.405, 0);
const LIEGE = mat(0xc89258, { roughness: 0.9 });

// Une fiole d'élixir, étiquetée d'une lettre. Hauteur 0,44.
export function fiole(lettre, teinte) {
  const g = new THREE.Group(), corps = new THREE.Group();
  const verre = mat(teinte, { roughness: 0.18, emissive: teinte, emissiveIntensity: 0.22 });
  const etiquette = new THREE.Mesh(new THREE.CylinderGeometry(0.1225, 0.1225, 0.15, 24, 1, true, -0.95, 1.9), mat(0xffffff, {
    roughness: 0.8, map: texture((x, L, H) => {
      x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, L, H);
      x.strokeStyle = '#241c18'; x.lineWidth = 7; x.strokeRect(9, 9, L - 18, H - 18);
      x.fillStyle = '#241c18'; x.font = '800 104px Outfit, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(lettre, L / 2, H / 2 + 7);
    }, 200, 128) }));
  etiquette.position.y = 0.11;
  const v = new THREE.Mesh(GEO_FIOLE, verre);
  v.castShadow = true;
  corps.add(v, new THREE.Mesh(GEO_BOUCHON, LIEGE), etiquette);
  g.add(ombreContact(0.17, 0.5), corps);
  Object.assign(g.userData, { corps, verre, etiquette: etiquette.material, teinte: new THREE.Color(teinte) });
  return g;
}

export function creerDecorFoire(scene, { leger = false } = {}) {
  const decor = new THREE.Group(), r = aleatoire(12);
  const bois = mat(0xffffff, { map: texture(veinage('#a8622e', 4), 512, 256), roughness: 0.5 });
  const boisFonce = mat(0x6b3418, { roughness: 0.6 }), or = mat(0xf0b840, { roughness: 0.35, metalness: 0.2 });
  const rouge = mat(0xd3303c, { roughness: 0.75 }), ivoire = mat(0xfbf0da, { roughness: 0.75 });

  // La nuit : le ciel étoilé et la grande roue au loin, sur un seul fond peint.
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(30, 13), new THREE.MeshBasicMaterial({ fog: false, map: texture((x, L, H) => {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d1230'); g.addColorStop(0.6, '#2a2a63'); g.addColorStop(1, '#6b3c72');
    x.fillStyle = g; x.fillRect(0, 0, L, H);
    for (let k = 0; k < 130; k++) { x.fillStyle = `rgba(255,244,214,${0.25 + r() * 0.6})`; const t = 1 + r() * 1.8; x.fillRect(r() * L, r() * H * 0.62, t, t); }
    // Deux roues : on en voit une de chaque côté du stand.
    [[0.27, 0.6, 130], [0.74, 0.63, 112]].forEach(([a, b, R]) => {
      const cx = a * L, cy = b * H;
      x.strokeStyle = 'rgba(240,196,120,0.5)'; x.lineWidth = 3;
      x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, R * 0.86, 0, 7); x.stroke();
      for (let k = 0; k < 12; k++) {
        const u = k / 12 * Math.PI * 2, px = cx + Math.cos(u) * R, py = cy + Math.sin(u) * R;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke();
        x.fillStyle = ['#ff9fc6', '#ffcf5a', '#6fd6c8'][k % 3]; x.beginPath(); x.arc(px, py + 5, 9, 0, 7); x.fill();
      }
      x.beginPath(); x.moveTo(cx - 62, H); x.lineTo(cx, cy); x.lineTo(cx + 62, H); x.stroke();
    });
    // Les toits des autres baraques.
    for (let k = 0; k < 9; k++) {
      const a = k / 8 * L, l = 74 + r() * 40, h = 46 + r() * 40, y = H - 60 - r() * 26;
      x.fillStyle = ['#7c2946', '#2d5a78', '#8a5a2c'][k % 3];
      x.beginPath(); x.moveTo(a - l, y); x.lineTo(a, y - h); x.lineTo(a + l, y); x.closePath(); x.fill(); x.fillRect(a - l * 0.9, y, l * 1.8, H - y);
      x.fillStyle = 'rgba(255,214,130,0.85)'; x.fillRect(a - 16, y + 18, 32, 20);
    }
  }, 1536, 668) }));
  ciel.position.set(0, 4.6, -6.5);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), mate(0xffffff, { map: texture(planches('#7d5a48', { nb: 7, graine: 8, usure: 0.05 }), 512, 512, [8, 6]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;       // dessiné après le reste : ce qui est caché n'est pas calculé
  decor.add(ciel, sol);

  const fixe = new THREE.Group(), pose = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); fixe.add(o); return o; };
  const D = ETAL.demi, Z = ETAL.z;
  // Fond du stand et ses deux étagères.
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(D * 2, 2.5), mate(0xffffff, { map: texture(planches('#3f6f78', { nb: 12, vertical: true, graine: 4, usure: 0.04 }), 512) }));
  fond.position.set(0, 1.25, -2.15); fond.receiveShadow = true;
  decor.add(fond);
  for (const y of [1.12, 1.62]) pose(boite(D * 2 - 0.3, 0.06, 0.3, 0.02), boisFonce, 0, y, -1.99);
  // Les poteaux, à rayures d'or.
  for (const s of [-1, 1]) {
    pose(new THREE.CylinderGeometry(0.075, 0.09, 2.6, 20), ivoire, s * (D + 0.02), 1.3, Z + 0.34);
    for (let k = 0; k < 5; k++) pose(new THREE.TorusGeometry(0.083, 0.022, 8, 20), rouge, s * (D + 0.02), 0.95 + k * 0.32, Z + 0.34).rotation.x = Math.PI / 2;
    pose(new THREE.CylinderGeometry(0.075, 0.09, 2.6, 20), ivoire, s * D, 1.3, -2.05);
  }
  // L'étal : dessus épais, devanture rayée, plinthe.
  pose(boite(D * 2 + 0.24, 0.1, 0.78, 0.045), bois, 0, ETAL.y - 0.05, Z);
  const lames = 13, pas = (D * 2) / lames;
  for (let k = 0; k < lames; k++) pose(boite(pas - 0.012, ETAL.y - 0.16, 0.1, 0.03), k % 2 ? ivoire : rouge, -D + pas * (k + 0.5), (ETAL.y - 0.06) / 2, Z + 0.28);
  pose(boite(D * 2 + 0.12, 0.09, 0.2, 0.03), or, 0, 0.05, Z + 0.3);
  // La caisse où monte le meilleur menteur.
  pose(boite(0.9, ESTRADE.y, 0.7, 0.04), bois, 0, ESTRADE.y / 2, ESTRADE.z);
  // Caisses et tonneau de chaque côté.
  pose(boite(0.62, 0.55, 0.55, 0.04), bois, -D - 0.62, 0.28, -1.15).rotation.y = 0.25;
  pose(boite(0.45, 0.4, 0.42, 0.04), boisFonce, -D - 0.58, 0.75, -1.2).rotation.y = -0.3;
  pose(tour([[0, 0], [0.24, 0], [0.31, 0.32], [0.24, 0.66], [0, 0.66]]), bois, D + 0.6, 0, -1.1);
  for (const y of [0.14, 0.52]) pose(new THREE.TorusGeometry(0.285, 0.02, 8, 28), or, D + 0.6, y, -1.1).rotation.x = Math.PI / 2;
  // L'auvent : une toile rayée qui descend vers le public, bordée de festons.
  const toiles = 13, t = (D * 2 + 0.7) / toiles;
  for (let k = 0; k < toiles; k++) {
    const m = k % 2 ? ivoire : rouge, x = -D - 0.35 + t * (k + 0.5);
    const pan = pose(boite(t, 0.05, 1.95, 0.02), m, x, 2.72, -1.13); pan.rotation.x = 0.2;
    const feston = pose(new THREE.CylinderGeometry(t / 2, t / 2, 0.045, 24, 1, false, Math.PI / 2, Math.PI), m, x, 2.5, -0.16);
    feston.rotation.x = Math.PI / 2; feston.scale.z = 1.5;
  }
  pose(boite(D * 2 + 0.74, 0.08, 0.09, 0.03), or, 0, 2.53, -0.16);
  // Les fioles des étagères : du décor, sans lettre.
  TEINTES.forEach((c, q) => {
    const m = mat(c, { roughness: 0.2, emissive: c, emissiveIntensity: 0.12 });
    for (let k = 0; k < (leger ? 2 : 3); k++) {
      const x = -1.62 + ((q + k * 7) % 21) * 0.162, haut = (q + k) % 2, e = 0.62 + r() * 0.35;
      const f = pose(GEO_FIOLE, m, x, haut ? 1.65 : 1.15, -1.98); f.scale.set(e, e, e);
      const b = pose(GEO_BOUCHON, LIEGE, x, haut ? 1.65 : 1.15, -1.98); b.scale.set(e, e, e);
    }
  });
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });

  // L'enseigne, au-dessus de l'auvent.
  const toile = document.createElement('canvas'); toile.width = 1024; toile.height = 224;
  const texEnseigne = new THREE.CanvasTexture(toile); texEnseigne.colorSpace = THREE.SRGBColorSpace; texEnseigne.anisotropy = 4;
  const peindre = () => {
    const x = toile.getContext('2d'), L = 1024, H = 224;
    x.fillStyle = '#7a1f38'; x.fillRect(0, 0, L, H);
    x.strokeStyle = '#f0b840'; x.lineWidth = 12; x.strokeRect(14, 14, L - 28, H - 28);
    x.fillStyle = '#ffe9b0'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '400 176px "League Gothic", Impact, sans-serif'; x.fillText('LE BARATIN', L / 2, H / 2 + 12);
    texEnseigne.needsUpdate = true;
  };
  peindre();
  quandPolices(['400 176px "League Gothic"'], peindre);
  const enseigne = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.547, 0.08), [or, or, or, or, mat(0xffffff, { map: texEnseigne, roughness: 0.7, emissive: 0xffffff, emissiveMap: texEnseigne, emissiveIntensity: 0.25 }), or]);
  enseigne.position.set(0, 2.98, -0.42); enseigne.rotation.x = -0.08; enseigne.castShadow = !leger;
  decor.add(enseigne);

  // Ampoules : le bord de l'auvent, le tour de l'enseigne.
  const places = [];
  for (let k = 0; k <= 16; k++) places.push([-D - 0.32 + k * (D * 2 + 0.64) / 16, 2.55, -0.08]);
  for (let k = 0; k <= 9; k++) { const x = -1.25 + k * 2.5 / 9; places.push([x, 3.28, -0.4], [x, 2.7, -0.34]); }
  const ampoules = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), places.length);
  const coul = new THREE.Color();
  const allumer = (decalage) => {
    places.forEach((_, k) => ampoules.setColorAt(k, coul.set(0xffdf9a).multiplyScalar((k + decalage) % 2 ? 1 : 0.6)));
    ampoules.instanceColor.needsUpdate = true;
  };
  places.forEach((q, k) => ampoules.setMatrixAt(k, new THREE.Matrix4().makeTranslation(...q)));
  allumer(0);
  decor.add(ampoules);

  // Le halo de la vraie réponse.
  const halo = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.75, 36, 1, true), new THREE.MeshBasicMaterial({
    color: 0xffd76a, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  halo.position.set(0, ETAL.y + 0.87, Z); halo.visible = false;
  decor.add(halo);
  scene.add(decor);

  // Les fioles de l'étal : une par réponse, sur deux rangs au-delà de sept.
  const fioles = [];
  let dernier = 0;
  return {
    decor,
    fioles,
    poser(n) {
      while (fioles.length > n) { const f = fioles.pop(); scene.remove(f); f.userData.verre.dispose(); f.userData.etiquette.map.dispose(); f.userData.etiquette.dispose(); }
      while (fioles.length < n) { const f = fiole(String.fromCharCode(65 + fioles.length), TEINTES[fioles.length % TEINTES.length]); f.scale.setScalar(0.01); scene.add(f); fioles.push(f); }
      const devant = n > 7 ? Math.ceil(n / 2) : n;
      fioles.forEach((f, k) => {
        const rang = k < devant ? 0 : 1, nb = rang ? n - devant : devant, i = rang ? k - devant : k;
        const pasX = Math.min(0.56, 3.4 / Math.max(1, nb));
        f.position.set((i - (nb - 1) / 2) * pasX, ETAL.y, Z + (n > 7 ? (rang ? -0.18 : 0.16) : 0.02));
        f.userData.taille = n > 7 ? 1.05 : 1.3;
        f.userData.chute = f.userData.or = 0;
        f.userData.tombe = f.userData.vraie = false;
      });
      halo.visible = false;
    },
    // Un mensonge démasqué bascule en arrière ; la vraie réponse devient or.
    tomber(k) { if (fioles[k]) fioles[k].userData.tombe = true; },
    illuminer(k) {
      const f = fioles[k];
      if (!f) return;
      f.userData.vraie = true;
      halo.position.x = f.position.x; halo.position.z = f.position.z; halo.visible = true;
    },
    animer(t, dt) {
      const k = 1 - Math.exp(-dt * 7);
      fioles.forEach((f, i) => {
        const u = f.userData, s = f.scale.x + (u.taille - f.scale.x) * k;
        f.scale.setScalar(s);
        u.chute += ((u.tombe ? 1 : 0) - u.chute) * k; u.or += ((u.vraie ? 1 : 0) - u.or) * k;
        u.corps.rotation.x = -u.chute * 1.45;
        u.corps.position.set(0, u.chute * 0.11 + (u.vraie ? Math.abs(Math.sin(t * 3)) * 0.05 : 0), 0);
        u.corps.rotation.y = u.tombe ? 0 : Math.sin(t * 0.9 + i) * 0.12;
        u.verre.color.copy(u.teinte).multiplyScalar(1 - u.chute * 0.6).lerp(coul.set(0xffc02e), u.or);
        u.verre.emissive.copy(u.verre.color); u.verre.emissiveIntensity = 0.22 + u.or * 0.45 - u.chute * 0.15;
      });
      if (halo.visible) halo.material.opacity = 0.24 + Math.sin(t * 3) * 0.05;
      if (leger) return;
      const pasA = Math.floor(t * 1.6);
      if (pasA !== dernier) { dernier = pasA; allumer(pasA); }
    },
  };
}
