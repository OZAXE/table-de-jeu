// =====================================================================
// Thème « Docks » (Cal 12) : un entrepôt ouvert sur le port, la nuit.
// Béton bleu acier, deux conteneurs (orange et bleu canard) de part et
// d'autre du quai, la lune et un cargo dans l'eau, fûts, caisses, bouée et
// bittes d'amarrage. Une lampe d'atelier se balance au-dessus de la table.
//
// La lumière vient de da/patte.js (eclairer) ; ici, aucune lampe réelle.
// Version légère : pas de reflets, pas de brume, moins de caisses.
// =====================================================================
import * as THREE from 'three';
import { boite } from '../patte.js';
import { fusionner } from '../../commun/fusion3d.js';
import { tableRonde, dessinTapis } from './table.js';
import { aleatoire, texture, mat, lueur, veinage, planches, grain, ambiance, quandPolices } from './outils.js';

export const FOND = 0x12263a;
export const POLICE_TITRE = "'Stardos Stencil', Impact, sans-serif";
export const POLICE_TEXTE = "Barlow, 'Segoe UI', system-ui, sans-serif";
export const quandPolicesDocks = (fn) => quandPolices(['700 48px "Stardos Stencil"', '600 48px Barlow'], fn);

// Une lampe chaude dans une nuit bleue (réglages pour eclairer()).
export const LUMIERE = { chaud: 0xffcf94, ambiance: 0x7fb0e6, rebond: 0x34506e, fond: 1.35 };

export function preparerAmbianceDocks(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

// --- Table : feutre bleu acier, chant en acier peint, pieds croisés ---
export function creerTableDocks(rayon, { rayonFeutre = rayon - 0.28, leger = false } = {}) {
  const t = tableRonde(rayon, {
    rayonFeutre, leger,
    plateau: mat(0xffffff, { map: texture(veinage('#9a683c', 31), 512), roughness: 0.5 }),
    chant: mat(0x3a5068, { roughness: 0.35, metalness: 0.25 }),
    tapis: dessinTapis('#28618f', 'rgba(235,225,200,0.75)', (ctx, L) => {
      // Rose des vents discrète, comme sur une carte marine.
      ctx.save(); ctx.translate(L / 2, L / 2);
      ctx.strokeStyle = 'rgba(235,225,200,0.28)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, L * 0.12, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const l = L * (k % 2 ? 0.1 : 0.17);
        ctx.fillStyle = 'rgba(235,225,200,0.22)';
        ctx.beginPath(); ctx.moveTo(0, -l); ctx.lineTo(L * 0.022, -L * 0.03); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -l); ctx.lineTo(-L * 0.022, -L * 0.03); ctx.lineTo(0, 0); ctx.closePath(); ctx.stroke();
        ctx.rotate(Math.PI / 4);
      }
      ctx.restore();
    }),
  });
  const acier = mat(0x2c3e52, { metalness: 0.4, roughness: 0.4 });
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 14), acier);
    pied.position.set(Math.cos(a) * 0.75, -0.62, Math.sin(a) * 0.75);
    pied.rotation.z = Math.cos(a) * 0.3; pied.rotation.x = -Math.sin(a) * 0.3;
    t.groupe.add(pied);
  }
  return t;
}

// --- Chaise d'atelier : tube d'acier, assise orange ---
let modele = null;   // une chaise cousue en deux ou trois objets, recopiée à chaque place
export function creerChaiseDocks(dir, rayon = 2.42, solY = -1.2) {
  if (!modele) modele = construireChaise();
  const c = modele.clone();
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}
function construireChaise() {
  const CH = {
    tube: mat(0x33475c, { metalness: 0.4, roughness: 0.4 }), assise: mat(0xe0672b, { roughness: 0.45 }),
    gAssise: boite(0.56, 0.09, 0.5, 0.045), gDossier: boite(0.56, 0.26, 0.08, 0.04),
    gArriere: new THREE.CylinderGeometry(0.03, 0.03, 1.24, 10), gAvant: new THREE.CylinderGeometry(0.03, 0.03, 0.76, 10),
  };
  const c = new THREE.Group(), h = 0.72;
  const assise = new THREE.Mesh(CH.gAssise, CH.assise); assise.position.y = h;
  const dossier = new THREE.Mesh(CH.gDossier, CH.assise); dossier.position.set(0, h + 0.46, 0.27);
  c.add(assise, dossier);
  for (const x of [-0.24, 0.24]) {
    const montant = new THREE.Mesh(CH.gArriere, CH.tube); montant.position.set(x, 0.62, 0.23); montant.rotation.x = 0.06;
    const avant = new THREE.Mesh(CH.gAvant, CH.tube); avant.position.set(x, 0.36, -0.18); avant.rotation.x = 0.2;
    c.add(montant, avant);
  }
  fusionner(THREE, c);
  return c;
}

// --- Le décor ---
export function creerDecorDocks(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group(), vivant = new THREE.Group();   // vivant : ce qui bouge
  const r = aleatoire(77);
  const Z_MUR = -5.8;
  const poser = (geo, m, x, y, z, ry = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, solY + y, z); o.rotation.y = ry; decor.add(o); return o;
  };

  // Sol : grandes dalles de béton bleuté, bande de sécurité jaune devant le quai.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(0xffffff, {
    roughness: 0.6,
    map: texture((ctx, L) => {
      grain('#5d7488', { intensite: 0.05, nb: 5000, graine: 2 })(ctx, L, L);
      ctx.strokeStyle = 'rgba(20,35,52,0.55)'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, L, L);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, L - 12, L - 12);
    }, 512, 512, [18, 18]),
  }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true;
  // Dessiné après la table : ce qu'elle cache n'est pas calculé.
  sol.renderOrder = 2;
  decor.add(sol);
  const bande = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.34), mat(0xffffff, {
    roughness: 0.7,
    map: texture((ctx, L, H) => {
      ctx.fillStyle = '#f2b81f'; ctx.fillRect(0, 0, L, H);
      ctx.fillStyle = '#1d2a38';
      for (let x = -H; x < L; x += 64) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 32, H); ctx.lineTo(x + 32 + H, 0); ctx.lineTo(x + H, 0); ctx.closePath(); ctx.fill(); }
    }, 512, 42),
  }));
  bande.rotation.x = -Math.PI / 2; bande.position.set(0, solY + 0.006, Z_MUR + 0.75);
  decor.add(bande);
  const flaque = mat(0x35618a, { roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.7 });
  for (const [x, z, s] of [[-2.7, -2.9, 0.55], [3.3, -0.6, 0.6], [-1.7, 3.2, 0.5]]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(s, 32), flaque);
    f.rotation.x = -Math.PI / 2; f.scale.set(1.6, 1, 1); f.position.set(x, solY + 0.005, z);
    decor.add(f);
  }

  // Le port, vu par la grande porte ouverte : lune, cargo, grue, reflets.
  const port = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.4), new THREE.MeshBasicMaterial({
    fog: false,
    map: texture((ctx, L, H) => {
      const eau = H * 0.7;
      let g = ctx.createLinearGradient(0, 0, 0, eau);
      g.addColorStop(0, '#0d2340'); g.addColorStop(1, '#3b7ba6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, eau);
      g = ctx.createLinearGradient(0, eau, 0, H);
      g.addColorStop(0, '#2a6590'); g.addColorStop(1, '#103250');
      ctx.fillStyle = g; ctx.fillRect(0, eau, L, H - eau);
      ctx.fillStyle = 'rgba(255,240,205,0.18)'; ctx.beginPath(); ctx.arc(L * 0.68, H * 0.3, 76, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff0cd'; ctx.beginPath(); ctx.arc(L * 0.68, H * 0.3, 46, 0, Math.PI * 2); ctx.fill();
      // Grue
      ctx.strokeStyle = '#12304a'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L * 0.86, eau); ctx.lineTo(L * 0.86, H * 0.22); ctx.lineTo(L * 0.6, H * 0.42); ctx.stroke();
      // Cargo : coque rouge, conteneurs, hublots allumés
      ctx.fillStyle = '#b23a26'; ctx.beginPath(); ctx.moveTo(L * 0.16, H * 0.6); ctx.lineTo(L * 0.76, H * 0.6); ctx.lineTo(L * 0.71, eau); ctx.lineTo(L * 0.2, eau); ctx.fill();
      ['#e0a52a', '#2d8f8a', '#d8632c', '#3f77b0', '#e0a52a'].forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(L * (0.36 + k * 0.072), H * 0.545, L * 0.066, H * 0.055); });
      ctx.fillStyle = '#ece3cd'; ctx.fillRect(L * 0.21, H * 0.47, L * 0.11, H * 0.13);
      ctx.fillStyle = '#ffc95e'; for (let k = 0; k < 4; k++) ctx.fillRect(L * (0.222 + k * 0.025), H * 0.495, 12, 12);
      // Reflets de la lune et des feux
      const rr = aleatoire(31);
      for (let k = 0; k < 70; k++) {
        const y = eau + 6 + rr() * (H - eau - 10), lune = rr() < 0.55;
        ctx.fillStyle = lune ? `rgba(255,240,205,${0.25 + rr() * 0.4})` : `rgba(255,190,90,${0.15 + rr() * 0.3})`;
        ctx.beginPath(); ctx.roundRect((lune ? L * 0.68 + (rr() - 0.5) * 170 : L * (0.2 + rr() * 0.4)) - 20, y, 24 + rr() * 36, 5, 3); ctx.fill();
      }
    }, 768, 528),
  }));
  port.position.set(0, solY + 2.0, Z_MUR - 0.4);
  decor.add(port);

  // Conteneurs de part et d'autre du quai.
  const conteneur = (couleur, x, ry) => {
    const fonce = '#' + new THREE.Color(couleur).multiplyScalar(0.55).getHexString();
    const cote = mat(0xffffff, {
      roughness: 0.5,
      map: texture((ctx, L, H) => {
        ctx.fillStyle = couleur; ctx.fillRect(0, 0, L, H);
        for (let k = 0; k < 9; k++) {
          const g = ctx.createLinearGradient(k * L / 9, 0, (k + 1) * L / 9, 0);
          g.addColorStop(0.1, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,0.32)'); g.addColorStop(0.55, 'rgba(0,0,0,0.05)'); g.addColorStop(0.8, 'rgba(255,255,255,0.22)'); g.addColorStop(0.95, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(k * L / 9, 0, L / 9, H);
        }
        ctx.strokeStyle = fonce; ctx.lineWidth = 26; ctx.strokeRect(0, 0, L, H);
      }, 512, 384),
    });
    poser(boite(3.4, 2.5, 2.2, 0.06), cote, x, 1.25, Z_MUR + 0.2, ry);
  };
  conteneur('#e0622a', -3.75, 0.12);
  conteneur('#23918c', 3.75, -0.12);
  if (!leger) { conteneur('#e3a92b', -7.4, 0.2); conteneur('#3a6ea8', 7.4, -0.2); }

  // Linteau d'acier au nom du jeu, et murs latéraux de tôle.
  const tole = texture((ctx, L, H) => {
    for (let x = 0; x < L; x++) {
      const v = 0.8 + Math.sin(x / L * Math.PI * 16) * 0.2;
      ctx.fillStyle = `rgb(${Math.round(70 * v)},${Math.round(104 * v)},${Math.round(136 * v)})`; ctx.fillRect(x, 0, 1, H);
    }
  }, 256, 64, [6, 1]);
  const matTole = mat(0xffffff, { map: tole, roughness: 0.55 });
  const haut = new THREE.Mesh(new THREE.PlaneGeometry(26, 4), matTole);
  haut.position.set(0, solY + 6.1, Z_MUR - 0.2);
  decor.add(haut);
  for (const c of [-1, 1]) {
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.2), matTole);
    fond.position.set(c * 8, solY + 2.1, Z_MUR - 0.2);
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), matTole);
    lat.rotation.y = -c * Math.PI / 2; lat.position.set(c * 9.6, solY + 4, -1);
    decor.add(fond, lat);
  }
  const cEns = document.createElement('canvas'); cEns.width = 1024; cEns.height = 256;
  const tEns = new THREE.CanvasTexture(cEns); tEns.colorSpace = THREE.SRGBColorSpace;
  const dessinerEnseigne = () => {
    const ctx = cEns.getContext('2d');
    ctx.fillStyle = '#f0e4c8'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#1f3a55'; ctx.lineWidth = 14; ctx.strokeRect(16, 16, 992, 224);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1f3a55';
    ctx.font = `700 170px ${POLICE_TITRE}`; ctx.fillText(nom, 512, 138, 900);
    tEns.needsUpdate = true;
  };
  dessinerEnseigne();
  quandPolicesDocks(dessinerEnseigne);
  const acier = mat(0x2c3e52, { metalness: 0.4, roughness: 0.45 });
  const enseigne = poser(boite(3.6, 0.95, 0.12, 0.05), acier, 0, 4.75, Z_MUR);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.82), mat(0xffffff, { map: tEns, roughness: 0.7 }));
  face.position.z = 0.065; enseigne.add(face);
  poser(boite(26, 0.3, 0.3, 0.06), acier, 0, 4.15, Z_MUR);

  // Bittes d'amarrage et cordage au bord du quai.
  const V = (x, y) => new THREE.Vector2(x, y);
  const geoBitte = new THREE.LatheGeometry([V(0, 0), V(0.24, 0), V(0.24, 0.06), V(0.14, 0.1), V(0.13, 0.34), V(0.22, 0.4), V(0.22, 0.48), V(0.14, 0.54), V(0, 0.55)], 24);
  const jaune = mat(0xf2b81f, { roughness: 0.45 });
  for (const x of [-0.95, 0.95]) poser(geoBitte, jaune, x, 0, Z_MUR + 0.25);
  const corde = mat(0xd9b77a, { roughness: 0.9 });
  for (let k = 0; k < 3; k++) {
    const o = poser(new THREE.TorusGeometry(0.27 - k * 0.03, 0.055, 10, 28), corde, 0.1, 0.055 + k * 0.09, Z_MUR + 0.35);
    o.rotation.x = Math.PI / 2;
  }

  // Bouée accrochée au conteneur orange.
  const bouee = new THREE.Group();
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 14, 40), mat(0xf6eedb, { roughness: 0.5 }));
  bouee.add(anneau);
  for (let k = 0; k < 4; k++) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.106, 14, 10, 0.5), mat(0xd23a2a, { roughness: 0.5 }));
    b.rotation.z = k * Math.PI / 2 + 0.5; bouee.add(b);
  }
  bouee.position.set(-2.75, solY + 1.35, Z_MUR + 1.36); bouee.rotation.y = 0.12;
  decor.add(bouee);

  // Fûts cerclés et caisses aux arêtes rondes.
  const geoFut = new THREE.LatheGeometry([V(0, 0), V(0.32, 0), V(0.35, 0.03), V(0.33, 0.07), V(0.33, 0.33), V(0.36, 0.36), V(0.33, 0.39), V(0.33, 0.65), V(0.36, 0.68), V(0.33, 0.71), V(0.33, 0.95), V(0.35, 0.98), V(0.32, 1.0), V(0.29, 0.97), V(0, 0.97)], 28);
  for (const [x, z, c] of [[-2.85, -3.75, 0x2f7fc4], [-3.6, -3.5, 0xd23a2a], [4.0, -2.9, 0xf2b81f]]) {
    poser(geoFut, mat(c, { roughness: 0.35, metalness: 0.1 }), x, 0, z).castShadow = !leger;
  }
  const matCaisse = (txt, graine) => mat(0xffffff, {
    roughness: 0.75,
    map: texture((ctx, L) => {
      planches('#c08a4c', { nb: 4, graine, usure: 0.05 })(ctx, L, L);
      ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = 26; ctx.strokeRect(10, 10, L - 20, L - 20);
      ctx.fillStyle = '#3a2412'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 54px ${POLICE_TITRE}`; ctx.fillText(txt, L / 2, L / 2, L - 64);
    }, 256),
  });
  for (const [x, y, z, t, txt, rot] of [[2.85, 0.42, -3.7, 0.84, 'CAL 12', -0.2], [2.9, 1.15, -3.75, 0.62, 'RHUM', 0.18], [3.8, 0.38, -3.75, 0.76, 'DOCK 7', 0.25]]) {
    if (leger && y > 1) continue;
    poser(boite(t, t, t, 0.05), matCaisse(txt, 40 + t * 10), x, y, z, rot).castShadow = !leger;
  }

  // La lampe d'atelier au-dessus de la table (sa lumière : eclairer()).
  const suspension = new THREE.Group();
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), mat(0x16222e));
  fil.position.y = 1.7;
  const abatJour = new THREE.Mesh(new THREE.LatheGeometry([V(0.42, 0), V(0.43, 0.02), V(0.36, 0.13), V(0.16, 0.24), V(0.08, 0.32), V(0, 0.33)], 36), mat(0xe0622a, { roughness: 0.35, side: THREE.DoubleSide }));
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lueur(0xffdca0, 1.6));
  ampoule.position.y = 0.02;
  suspension.add(fil, abatJour, ampoule);
  suspension.position.set(0, 4.5, -1.6);
  vivant.add(suspension);

  // Brume légère au ras de l'eau.
  const voiles = [];
  if (!leger) {
    const brume = new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, opacity: 0.8,
      map: texture((ctx, L) => {
        const g = ctx.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2);
        g.addColorStop(0, 'rgba(190,215,240,0.26)'); g.addColorStop(1, 'rgba(190,215,240,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
      }, 128),
    });
    for (let k = 0; k < 4; k++) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.6), brume);
      v.position.set(-6 + k * 3.4, solY + 0.4 + r() * 0.4, Z_MUR + 0.1 + r() * 0.8);
      v.userData.vitesse = 0.05 + r() * 0.08;
      vivant.add(v); voiles.push(v);
    }
  }

  // Ce qui ne bouge pas est cousu ensemble : beaucoup moins d'objets à dessiner.
  fusionner(THREE, decor);
  scene.add(decor, vivant);

  function animer(t) {
    if (leger) return;
    suspension.rotation.z = Math.sin(t * 0.8) * 0.05;
    suspension.rotation.x = Math.sin(t * 0.6 + 1) * 0.03;
    voiles.forEach(v => { v.position.x += v.userData.vitesse * 0.016; if (v.position.x > 7) v.position.x = -7; });
  }
  return { decor, animer };
}
