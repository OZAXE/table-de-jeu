// =====================================================================
// Thème « Interrogatoire » (Undercover) : le bureau d'un service secret.
// Parquet en chevrons, tapis moutarde, murs bleu pétrole, classeurs aux
// tiroirs qui débordent, coffre-fort, globe, imperméable et chapeau au
// portemanteau, tableau de liège au fil rouge, trois horloges. Au centre de
// la table (Undercover n'a pas de pile) : deux dossiers lisibles, une loupe
// et un magnétophone.
//
// La lumière vient de da/patte.js (eclairer) ; ici, aucune lampe réelle.
// Version légère : pas de reflets, voyants fixes, moins d'objets.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact } from '../patte.js';
import { fusionner, mobile } from '../../commun/fusion3d.js';
import { tableRonde, dessinTapis } from './table.js';
import { aleatoire, texture, mat, lueur, veinage, grain, ambiance, quandPolices } from './outils.js';

export const FOND = 0x12292c;
export const POLICE_TITRE = "'Special Elite', 'Courier New', monospace";
export const POLICE_TEXTE = "'IBM Plex Sans', 'Segoe UI', system-ui, sans-serif";
export const quandPolicesInterrogatoire = (fn) => quandPolices(['48px "Special Elite"', '600 48px "IBM Plex Sans"'], fn);

// Une lampe de bureau chaude dans une pièce bleu pétrole (réglages pour eclairer()).
export const LUMIERE = { chaud: 0xffe0b0, ambiance: 0xa4bcc2, rebond: 0x6a4a2c, force: 0.95, fond: 1.25 };

const V = (x, y) => new THREE.Vector2(x, y);

export function preparerAmbianceInterrogatoire(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, intensite: 0, leger });
}

// --- Table de réunion en noyer, sous-main en cuir prune, pied tourné ---
export function creerTableInterrogatoire(rayon, { rayonFeutre = rayon - 0.28, leger = false } = {}) {
  const t = tableRonde(rayon, {
    rayonFeutre, leger,
    plateau: mat(0xffffff, { map: texture(veinage('#a5683a', 14), 512), roughness: 0.4 }),
    chant: mat(0x7a4424, { roughness: 0.35 }),
    tapis: dessinTapis('#6a2a56', 'rgba(236,196,104,0.85)'),
  });
  const pied = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.75, 0), V(0.74, 0.06), V(0.3, 0.16), V(0.16, 0.4), V(0.2, 0.75), V(0.5, 1.05), V(0, 1.06)], 32), mat(0x6a3a1e, { roughness: 0.4 }));
  pied.position.y = -1.2;
  t.groupe.add(pied);
  return t;
}

// --- Chaise de bureau : cuir moutarde rembourré, pieds en noyer ---
let modele = null;   // une chaise cousue en deux ou trois objets, recopiée à chaque place
export function creerChaiseInterrogatoire(dir, rayon = 2.42, solY = -1.2) {
  if (!modele) modele = construireChaise();
  const c = modele.clone();
  c.position.set(dir.x * rayon, solY, dir.z * rayon);
  c.rotation.y = Math.atan2(dir.x, dir.z);
  return c;
}
function construireChaise() {
  const CH = {
    cuir: mat(0xe0922b, { roughness: 0.5 }), bois: mat(0x6a3a1e, { roughness: 0.4 }),
    gAssise: boite(0.58, 0.14, 0.52, 0.07), gDossier: boite(0.56, 0.4, 0.12, 0.06),
    gPied: new THREE.CylinderGeometry(0.036, 0.024, 0.7, 12), gMontant: new THREE.CylinderGeometry(0.028, 0.028, 0.42, 10),
  };
  const c = new THREE.Group(), h = 0.72;
  const assise = new THREE.Mesh(CH.gAssise, CH.cuir); assise.position.y = h;
  const dossier = new THREE.Mesh(CH.gDossier, CH.cuir); dossier.position.set(0, h + 0.5, 0.27); dossier.rotation.x = 0.1;
  c.add(assise, dossier);
  for (const x of [-0.23, 0.23]) {
    for (const z of [-0.19, 0.21]) { const p = new THREE.Mesh(CH.gPied, CH.bois); p.position.set(x, 0.35, z); c.add(p); }
    const m = new THREE.Mesh(CH.gMontant, CH.bois); m.position.set(x * 0.8, h + 0.2, 0.25); c.add(m);
  }
  fusionner(THREE, c);
  return c;
}

// Couverture de dossier : papier kraft clair, titre à la machine, photo, tampon rouge.
function couverture(ctx, L, H, titre, tampon) {
  grain('#ecc982', { intensite: 0.04, graine: 12, nb: 1500 })(ctx, L, H);
  ctx.strokeStyle = 'rgba(120,80,30,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, L - 20, H - 20);
  // Photo d'identité au trombone.
  ctx.fillStyle = '#fbf6ea'; ctx.fillRect(34, 40, 138, 172);
  ctx.fillStyle = '#4f7d82'; ctx.fillRect(44, 50, 118, 134);
  ctx.fillStyle = '#1c2f33';
  ctx.beginPath(); ctx.arc(103, 112, 29, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(103, 184, 52, 42, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(103, 94, 50, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(75, 64, 56, 30);
  ctx.strokeStyle = '#8a9296'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(92, 24, 22, 54, 11); ctx.stroke();
  ctx.fillStyle = '#2b2118'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `62px ${POLICE_TITRE}`; ctx.fillText(titre, 196, 84, L - 220);
  ctx.fillStyle = 'rgba(43,33,24,0.55)';
  [0.9, 0.75, 0.85].forEach((k, i) => ctx.fillRect(196, 134 + i * 30, (L - 230) * k, 10));
  ctx.save(); ctx.translate(L * 0.55, H * 0.79); ctx.rotate(-0.07);
  ctx.strokeStyle = '#c4242c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-L * 0.36, -40, L * 0.72, 80, 10); ctx.stroke();
  ctx.fillStyle = '#c4242c'; ctx.textAlign = 'center'; ctx.font = `700 60px ${POLICE_TITRE}`; ctx.fillText(tampon, 0, 6, L * 0.66);
  ctx.restore();
}

// --- Le décor ---
export function creerDecorInterrogatoire(scene, { nom = '', solY = -1.2, leger = false } = {}) {
  const decor = new THREE.Group();
  const Z_MUR = -5.6;
  const poser = (geo, m, x, y, z, ry = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, solY + y, z); o.rotation.y = ry; decor.add(o); return o;
  };
  const laiton = mat(0xe0b050, { metalness: 0.6, roughness: 0.3 });
  const noyer = mat(0x7a4424, { roughness: 0.4 });

  // Sol : parquet en chevrons (évidé sous le tapis), grand tapis rond moutarde sous la table.
  const sol = new THREE.Mesh(new THREE.RingGeometry(3.3, 20, 72), mat(0xffffff, {
    roughness: 0.5,
    map: texture((ctx, L) => {
      const r = aleatoire(5), l = L / 4, h = L / 8;
      const tons = ['#a86c3c', '#9a6034', '#b57844', '#a1663a'];
      ctx.fillStyle = '#6a3c1e'; ctx.fillRect(0, 0, L, L);
      for (let c = 0; c < 4; c++) for (let k = -3; k < 9; k++) {
        const s = c % 2 ? 1 : -1, x = c * l, y = k * h;
        ctx.fillStyle = tons[((k + 8) % 8 + c * 3) % 4];
        ctx.beginPath(); ctx.moveTo(x + 1, y + (s > 0 ? 0 : l)); ctx.lineTo(x + l - 1, y + (s > 0 ? l : 0));
        ctx.lineTo(x + l - 1, y + (s > 0 ? l : 0) + h - 3); ctx.lineTo(x + 1, y + (s > 0 ? 0 : l) + h - 3); ctx.closePath(); ctx.fill();
      }
      for (let k = 0; k < 900; k++) { ctx.fillStyle = `rgba(50,25,8,${r() * 0.07})`; ctx.fillRect(r() * L, r() * L, 3, 3); }
    }, 512, 512, [14, 14]),
  }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = solY; sol.receiveShadow = true;
  const tapis = new THREE.Mesh(new THREE.CircleGeometry(3.35, 72), mat(0xffffff, {
    roughness: 1,
    map: texture((ctx, L) => {
      grain('#cf7f33', { intensite: 0.06, graine: 8, nb: 5000 })(ctx, L, L);
      const cercle = (k, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(L / 2, L / 2, L * k, 0, Math.PI * 2); ctx.stroke(); };
      cercle(0.485, '#17464b', L * 0.035); cercle(0.44, '#f0dcae', L * 0.008);
    }, 512),
  }));
  tapis.rotation.x = -Math.PI / 2; tapis.position.y = solY + 0.004; tapis.receiveShadow = true;
  // Dessiné après la table : ce qu'elle cache n'est pas calculé.
  sol.renderOrder = tapis.renderOrder = 2;
  decor.add(sol, tapis);

  // Murs bleu pétrole, lambris de noyer en bas, baguette de laiton.
  const murTex = texture((ctx, L, H) => {
    grain('#2f7478', { intensite: 0.04, graine: 7, nb: 3000 })(ctx, L, H);
    ctx.fillStyle = '#7d4826'; ctx.fillRect(0, H * 0.72, L, H * 0.28);
    ctx.fillStyle = '#e0b050'; ctx.fillRect(0, H * 0.72 - 4, L, 6);
    for (let x = 14; x < L; x += 128) {
      ctx.fillStyle = '#935a32'; ctx.beginPath(); ctx.roundRect(x, H * 0.76, 100, H * 0.2, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(60,28,10,0.6)'; ctx.lineWidth = 4; ctx.stroke();
    }
  }, 512, 512, [5, 1]);
  const matMur = mat(0xffffff, { map: murTex, roughness: 0.8 });
  poser(new THREE.PlaneGeometry(26, 7), matMur, 0, 3.5, Z_MUR);
  for (const c of [-1, 1]) poser(new THREE.PlaneGeometry(16, 7), matMur, c * 9, 3.5, -1, -c * Math.PI / 2);

  // Classeurs : tiroirs ronds, poignées de laiton ; l'un d'eux déborde de dossiers.
  const geoCorps = boite(0.82, 1.5, 0.72, 0.05), geoTiroir = boite(0.7, 0.4, 0.06, 0.03), geoPoignee = boite(0.24, 0.05, 0.06, 0.024);
  const couleurs = [['#d8553a', '#e8694c'], ['#e9dcc0', '#f7ecd4'], ['#2d8a86', '#3aa39d']];
  couleurs.forEach(([fonce, clair], i) => {
    const x = -2.75 + i * 0.88, z = Z_MUR + 0.75, m = mat(fonce, { roughness: 0.4 }), mt = mat(clair, { roughness: 0.4 });
    poser(geoCorps, m, x, 0.75, z).castShadow = !leger;
    for (let k = 0; k < 3; k++) {
      const ouvert = i === 1 && k === 2, dz = ouvert ? 0.36 : 0;
      poser(geoTiroir, mt, x, 0.28 + k * 0.47, z + 0.37 + dz);
      poser(geoPoignee, laiton, x, 0.3 + k * 0.47, z + 0.42 + dz);
      if (!ouvert) continue;
      poser(boite(0.64, 0.3, 0.38, 0.03), m, x, 1.2, z + 0.5);
      ['#ecc982', '#f47c20', '#ecc982', '#ee5fa2'].forEach((c, n) => poser(boite(0.56, 0.36, 0.03, 0.012), mat(c, { roughness: 0.8 }), x + (n % 2 ? 0.03 : -0.02), 1.32, z + 0.4 + n * 0.08));
    }
  });
  // Dossiers et lampe verte posés sur les classeurs.
  poser(boite(0.5, 0.1, 0.38, 0.03), mat(0xecc982, { roughness: 0.8 }), -2.75, 1.56, Z_MUR + 0.8, 0.2);
  const lampe = new THREE.Group();
  const pl = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.14, 0), V(0.13, 0.03), V(0.025, 0.06), V(0.02, 0.34), V(0, 0.34)], 24), laiton);
  const ab = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.28, 6, 16), mat(0x1f9a5c, { roughness: 0.2, emissive: 0x1f9a5c, emissiveIntensity: 0.35 }));
  ab.rotation.z = Math.PI / 2; ab.position.y = 0.38;
  lampe.add(pl, ab); lampe.position.set(-1.0, solY + 1.5, Z_MUR + 0.8);
  decor.add(lampe);

  // Coffre-fort et sa molette.
  poser(boite(1.0, 1.0, 0.85, 0.08), mat(0x2b4a5c, { roughness: 0.35, metalness: 0.2 }), 0.35, 0.52, Z_MUR + 0.8).castShadow = !leger;
  poser(boite(0.8, 0.8, 0.08, 0.05), mat(0x3b6379, { roughness: 0.35, metalness: 0.2 }), 0.35, 0.52, Z_MUR + 1.23);
  const molette = poser(new THREE.CylinderGeometry(0.15, 0.17, 0.08, 28), laiton, 0.25, 0.56, Z_MUR + 1.3); molette.rotation.x = Math.PI / 2;
  const volant = poser(new THREE.TorusGeometry(0.1, 0.024, 8, 24), laiton, 0.58, 0.56, Z_MUR + 1.31); volant.rotation.z = 0.4;

  // Globe terrestre sur pied.
  const globe = new THREE.Group();
  const piedG = new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(0.27, 0), V(0.25, 0.05), V(0.06, 0.12), V(0.05, 0.5), V(0.12, 0.56), V(0, 0.57)], 28), noyer);
  const terre = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 24), mat(0xffffff, {
    roughness: 0.35,
    map: texture((ctx, L, H) => {
      const r = aleatoire(23);
      ctx.fillStyle = '#3f9fb0'; ctx.fillRect(0, 0, L, H);
      ctx.fillStyle = '#efd08a';
      for (let k = 0; k < 16; k++) { ctx.beginPath(); ctx.ellipse(r() * L, H * (0.2 + r() * 0.6), 16 + r() * 34, 10 + r() * 22, r() * 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2;
      for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(0, k * H / 6); ctx.lineTo(L, k * H / 6); ctx.stroke(); }
    }, 512, 256),
  }));
  terre.position.y = 0.96;
  const meridien = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 8, 40), laiton); meridien.position.y = 0.96; meridien.rotation.z = 0.4;
  globe.add(piedG, terre, meridien); globe.position.set(1.55, solY, Z_MUR + 1.15);
  terre.castShadow = !leger;
  decor.add(globe);

  // Portemanteau : imperméable et chapeau. Quelqu'un est déjà là.
  const vestiaire = new THREE.Group();
  const mat1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.1, 12), noyer); mat1.position.y = 1.05;
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.07, 28), noyer); socle.position.y = 0.035;
  const manteau = new THREE.Mesh(new THREE.LatheGeometry([V(0.36, 0.42), V(0.33, 0.8), V(0.24, 1.15), V(0.3, 1.45), V(0.2, 1.64), V(0.06, 1.72)], 28), mat(0xd6b07a, { roughness: 0.8, side: THREE.DoubleSide }));
  manteau.scale.z = 0.6;
  const ceinture = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 8, 28), mat(0x8a5a30)); ceinture.scale.y = 0.6; ceinture.rotation.x = Math.PI / 2; ceinture.position.y = 1.14;
  const chapeau = new THREE.Mesh(new THREE.LatheGeometry([V(0.3, 0), V(0.31, 0.02), V(0.18, 0.04), V(0.17, 0.17), V(0.1, 0.21), V(0, 0.18)], 32), mat(0x3a2c26, { roughness: 0.7, side: THREE.DoubleSide }));
  const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.184, 0.05, 32, 1, true), mat(0xee5fa2, { roughness: 0.6 })); ruban.position.y = 0.065;
  const coiffe = new THREE.Group(); coiffe.add(chapeau, ruban); coiffe.position.y = 2.02; coiffe.rotation.z = -0.12;
  vestiaire.add(mat1, socle, manteau, ceinture, coiffe); vestiaire.position.set(2.6, solY, Z_MUR + 1.1);
  manteau.castShadow = !leger;
  decor.add(vestiaire);

  // Tableau de liège : photos, fil rouge, coupure au nom du jeu.
  const cLiege = document.createElement('canvas'); cLiege.width = 768; cLiege.height = 440;
  const tLiege = new THREE.CanvasTexture(cLiege); tLiege.colorSpace = THREE.SRGBColorSpace;
  const dessinerLiege = () => {
    const ctx = cLiege.getContext('2d');
    grain('#c99a5e', { intensite: 0.08, graine: 9, nb: 6000 })(ctx, 768, 440);
    const punaises = [];
    [[110, 130, -0.08, 'SUSPECT 1'], [310, 120, 0.06, 'MR WHITE ?'], [650, 130, -0.04, 'CIVIL ?'], [200, 320, 0.08, '???']].forEach(([x, y, rot, txt]) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = '#fbf6ea'; ctx.fillRect(-64, -80, 128, 160);
      ctx.fillStyle = '#4f7d82'; ctx.fillRect(-54, -70, 108, 110);
      ctx.fillStyle = '#1c2f33'; ctx.beginPath(); ctx.arc(0, -24, 22, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 40, 42, 36, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#2b2118'; ctx.font = `21px ${POLICE_TITRE}`; ctx.textAlign = 'center'; ctx.fillText(txt, 0, 64, 116);
      ctx.restore(); punaises.push([x, y - 72]);
    });
    ctx.save(); ctx.translate(500, 320); ctx.rotate(-0.03);
    ctx.fillStyle = '#fbf6ea'; ctx.fillRect(-160, -60, 320, 130);
    ctx.fillStyle = '#2b2118'; ctx.font = `50px ${POLICE_TITRE}`; ctx.textAlign = 'center'; ctx.fillText(nom, 0, 0, 290);
    ctx.fillStyle = 'rgba(43,33,24,0.45)'; for (let k = 0; k < 3; k++) ctx.fillRect(-136, 20 + k * 15, 272 - k * 40, 7);
    ctx.restore(); punaises.push([500, 268]);
    ctx.strokeStyle = '#d8232e'; ctx.lineWidth = 5; ctx.beginPath();
    [[0, 1], [1, 4], [4, 2], [3, 1]].forEach(([a, b]) => { ctx.moveTo(...punaises[a]); ctx.lineTo(...punaises[b]); }); ctx.stroke();
    punaises.forEach(([x, y]) => { ctx.fillStyle = '#d8232e'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); });
    tLiege.needsUpdate = true;
  };
  dessinerLiege();
  poser(boite(3.4, 2.0, 0.1, 0.05), noyer, -1.5, 3.1, Z_MUR + 0.06);
  poser(new THREE.PlaneGeometry(3.2, 1.8), mat(0xffffff, { map: tLiege, roughness: 0.9 }), -1.5, 3.1, Z_MUR + 0.12);

  // Trois horloges : ici, là-bas, et chez les autres.
  [['PARIS', 10, 10], ['BERLIN', 10, 25], ['MOSCOU', 1, 50]].forEach(([ville, h, m], k) => {
    poser(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshStandardMaterial({
      transparent: true, roughness: 0.5,
      map: texture((ctx) => {
        ctx.fillStyle = '#e0b050'; ctx.beginPath(); ctx.arc(64, 64, 62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbf6ea'; ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2b2118'; ctx.lineCap = 'round';
        const aiguille = (a, l, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); ctx.stroke(); };
        aiguille((h + m / 60) / 6 * Math.PI, 26, 8); aiguille(m / 30 * Math.PI, 40, 5);
        ctx.fillStyle = '#fbf6ea'; ctx.font = '700 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ville, 64, 154, 124);
      }, 128, 165),
    }), 1.2 + k * 1.0, 3.3, Z_MUR + 0.05);
  });

  // Caméra de surveillance dans le coin, voyant rouge.
  const camera = new THREE.Group();
  const boitier = new THREE.Mesh(boite(0.56, 0.26, 0.26, 0.06), mat(0xe9dcc0, { roughness: 0.4 }));
  const objectif = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 18), mat(0x1a2426, { roughness: 0.2 })); objectif.rotation.z = Math.PI / 2; objectif.position.x = 0.31;
  const voyant = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), lueur(0xff2030, 1.6)); voyant.position.set(0.18, 0.08, 0.13);
  camera.add(boitier, objectif, mobile(voyant));
  camera.position.set(-5.2, solY + 4.6, Z_MUR + 0.6); camera.rotation.set(0, -0.7, -0.45);
  decor.add(camera);

  // Suspension d'époque au-dessus de la table (sa lumière : eclairer()).
  const suspension = new THREE.Group();
  const abat = new THREE.Mesh(new THREE.LatheGeometry([V(0.5, 0), V(0.51, 0.03), V(0.42, 0.16), V(0.16, 0.28), V(0.06, 0.38), V(0, 0.39)], 40), mat(0x1f6b70, { roughness: 0.35, side: THREE.DoubleSide }));
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), lueur(0xffe6b8, 1.6)); ampoule.position.y = 0.02;
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), mat(0x1a2426)); fil.position.y = 1.8;
  suspension.add(abat, ampoule, fil); suspension.position.set(0, 4.5, -1.6);
  decor.add(suspension);

  // Ce qui ne bouge pas est cousu ensemble : beaucoup moins d'objets à dessiner.
  fusionner(THREE, decor);
  scene.add(decor);

  // Au centre de la table : deux dossiers qui se lisent, une loupe, un magnétophone.
  const centre = new THREE.Group();
  const kraft = mat(0xd9ae62, { roughness: 0.8 }), papier = mat(0xfbf6ea, { roughness: 0.85 });
  const textes = [];
  const dossier = (titre, tampon, x, z, rot) => {
    const g = new THREE.Group(), L = 0.66, P = 0.5;
    const dos = new THREE.Mesh(boite(L, 0.016, P, 0.008), kraft); dos.position.y = 0.008;
    const onglet = new THREE.Mesh(boite(0.2, 0.014, 0.1, 0.007), kraft); onglet.position.set(0.18, 0.008, -P / 2 - 0.02);
    const feuilles = new THREE.Mesh(boite(L - 0.03, 0.022, P - 0.03, 0.006), papier); feuilles.position.set(0.012, 0.024, 0.008);
    const c = document.createElement('canvas'); c.width = 512; c.height = 388;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const dessiner = () => { couverture(c.getContext('2d'), 512, 388, titre, tampon); t.needsUpdate = true; };
    dessiner(); textes.push(dessiner);
    const plat = new THREE.Mesh(boite(L, 0.012, P, 0.006), kraft); plat.position.y = 0.041;
    const dessus = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.012, P - 0.012), mat(0xffffff, { map: t, roughness: 0.75 }));
    dessus.rotation.x = -Math.PI / 2; dessus.position.y = 0.0485;
    const ombre = ombreContact(0.5, 0.45); ombre.scale.y = 0.8;
    plat.castShadow = !leger; dessus.receiveShadow = true;
    g.add(ombre, dos, onglet, feuilles, plat, dessus);
    g.position.set(x, 0.013, z); g.rotation.y = rot;
    centre.add(g);
  };
  dossier('SUSPECTS', 'TOP SECRET', -0.33, 0.1, 0.14);
  dossier('AGENT ?', 'INFILTRÉ', 0.37, -0.02, -0.12);
  quandPolicesInterrogatoire(() => { dessinerLiege(); textes.forEach(f => f()); });

  const loupe = new THREE.Group();
  const cercle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 10, 36), laiton);
  const verre = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), mat(0xdff4f6, { transparent: true, opacity: 0.28, roughness: 0.05 }));
  const manche = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 4, 12), noyer); manche.position.y = -0.21;
  loupe.add(cercle, verre, manche);
  loupe.rotation.set(-Math.PI / 2, 0, 0.7); loupe.position.set(0.02, 0.08, 0.32);
  centre.add(loupe);

  const magneto = new THREE.Group();
  const corps = new THREE.Mesh(boite(0.44, 0.1, 0.28, 0.035), mat(0xd8553a, { roughness: 0.4 })); corps.position.y = 0.05; corps.castShadow = !leger;
  magneto.add(corps);
  for (const x of [-0.1, 0.1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 28), mat(0xf7ecd4, { roughness: 0.4 })); b.position.set(x, 0.112, -0.03);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16), mat(0x3a2c26)); m.position.set(x, 0.115, -0.03);
    magneto.add(b, m);
  }
  const voyantMagneto = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), lueur(0xff2030, 1.6)); voyantMagneto.position.set(0.16, 0.105, 0.09);
  magneto.add(mobile(voyantMagneto));
  magneto.position.set(0.02, 0.013, -0.45); magneto.rotation.y = -0.15;
  centre.add(magneto);
  fusionner(THREE, centre);
  scene.add(centre);

  function animer(t) {
    if (leger) return;
    voyant.visible = Math.floor(t * 1.2) % 2 === 0;
    voyantMagneto.visible = Math.floor(t * 2) % 2 === 0;
  }
  return { decor, animer, centre };
}
