// =====================================================================
// Thème « Salle de brassage » (Le Curseur) : cuves de cuivre, carreaux
// crème, mur bleu pétrole. Au milieu, la machine : un grand cadran en demi-lune, de 0
// à 100, avec sa grosse aiguille rouge, et les deux extrêmes sur ses plaques
// émaillées. Devant, la caisse où monte le Brasseur.
// Repère : le sol est à y = 0, la machine au fond (z < 0), les joueurs devant.
// Les lumières viennent de da/patte.js.
//
// Version légère : pas de reflets calculés, pas de vapeur.
// =====================================================================
import * as THREE from 'three';
import { boite, ombreContact, pinte } from '../patte.js';
import { texture, mat, mate, coudre, ambiance } from './outils.js';

export const FOND = 0x0f2a33;
export const CADRAN = { y: 1.3, z: -1.0, rayon: 1.5 };          // centre du demi-disque
export const ESTRADE = { y: 0.26, z: 0.25, rayon: 0.5 };        // la place du Brasseur
export const ZONES = [{ rayon: 13, points: 2, couleur: '#b9651b' }, { rayon: 8, points: 3, couleur: '#f0972a' }, { rayon: 3, points: 4, couleur: '#ffd63d' }];

const V = (x, y) => new THREE.Vector2(x, y);
const angle = (pos) => Math.PI * (1 - pos / 100);               // 0 à gauche, 100 à droite

export function preparerAmbianceBrassin(renderer, scene, { leger = false } = {}) {
  ambiance(renderer, scene, { fond: FOND, ciel: 0x4f8fa0, sol: 0x140d08, intensite: 0, leger });
}

function carreaux(fond, joint, nb) {
  return (x, L, H) => {
    x.fillStyle = joint; x.fillRect(0, 0, L, H);
    const c = L / nb;
    for (let i = 0; i < nb; i++) for (let j = 0; j < H / c; j++) {
      x.fillStyle = fond[(i * 7 + j * 3) % fond.length];
      x.beginPath(); x.roundRect(i * c + 2, j * c + 2, c - 4, c - 4, c * 0.08); x.fill();
    }
  };
}

export function creerDecorBrassin(scene, { leger = false } = {}) {
  const decor = new THREE.Group();
  const cuivre = mat(0xd9773a, { roughness: 0.3, metalness: 0.25 }), cuivreFonce = mat(0x9c4a22, { roughness: 0.4, metalness: 0.2 });
  const laiton = mat(0xf0b840, { roughness: 0.35, metalness: 0.2 }), petrole = mat(0x1d5c6b, { roughness: 0.45 }), ivoire = mat(0xfbf3e2, { roughness: 0.6 });

  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), mate(0xffffff, { map: texture(carreaux(['#a8502f', '#b45a36', '#9f4a2b'], '#6e301c', 6), 512, 512, [9, 7]) }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -1); sol.receiveShadow = true;
  sol.renderOrder = 2;       // dessiné après le reste : ce qui est caché n'est pas calculé
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), mate(0x2b7486));
  mur.position.set(0, 4.5, -3.4);
  const bas = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.7), mate(0xffffff, { map: texture(carreaux(['#f6ead0', '#fbf3e2', '#f1e2c2'], '#d3bf98', 8), 512, 512, [15.3, 1]) }));
  bas.position.set(0, 0.85, -3.38);
  decor.add(sol, mur, bas);

  const fixe = new THREE.Group();
  const poser = (geometrie, matiere, x, y, z) => { const m = new THREE.Mesh(geometrie, matiere); m.position.set(x, y, z); fixe.add(m); return m; };
  poser(boite(26, 0.1, 0.12, 0.04), laiton, 0, 1.74, -3.34);
  // Les cuves : panse de cuivre, dôme, cheminée, et leurs cerclages.
  for (const s of [-1, 1]) {
    const x = s * 2.95, z = -2.15;
    poser(new THREE.LatheGeometry([V(0, 0.3), V(0.6, 0.32), V(0.86, 0.5), V(0.92, 0.75), V(0.92, 1.35), V(0.84, 1.62), V(0.6, 1.86), V(0.3, 2.0), V(0.17, 2.12), V(0.15, 2.4), V(0.15, 4.2)], 48), cuivre, x, 0, z);
    for (const y of [0.76, 1.36]) poser(new THREE.TorusGeometry(0.93, 0.035, 8, 48).rotateX(Math.PI / 2), laiton, x, y, z);
    poser(new THREE.TorusGeometry(0.17, 0.035, 8, 24).rotateX(Math.PI / 2), laiton, x, 2.42, z);
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; poser(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 12), cuivreFonce, x + Math.cos(a) * 0.6, 0.2, z + Math.sin(a) * 0.6); }
    // Le hublot, avec la bière derrière.
    poser(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 32).rotateX(Math.PI / 2), laiton, x - s * 0.18, 1.06, z + 0.92);
    poser(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 32).rotateX(Math.PI / 2), mat(0xffa21f, { emissive: 0xd06e00, emissiveIntensity: 0.55, roughness: 0.3 }), x - s * 0.18, 1.06, z + 0.925);
    // Le tuyau qui va de la cuve à la machine.
    const tuyau = new THREE.CatmullRomCurve3([[x - s * 0.7, 0.62, z + 0.35], [x - s * 0.95, 0.5, z + 0.7], [s * 1.95, 0.42, -1.2], [s * 1.6, 0.42, -1.1]].map(p => new THREE.Vector3(...p)));
    poser(new THREE.TubeGeometry(tuyau, 24, 0.075, 12), cuivreFonce, 0, 0, 0);
    poser(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 20).rotateZ(Math.PI / 2), laiton, s * 1.84, 0.42, -1.15);
  }
  // La machine : le meuble, la demi-lune de cuivre et ses boulons.
  const C = CADRAN, R = C.rayon;
  poser(boite(3.5, C.y - 0.14, 0.62, 0.1), petrole, 0, (C.y - 0.14) / 2, C.z);
  poser(boite(3.66, 0.14, 0.76, 0.06), laiton, 0, 0.07, C.z);
  poser(boite(3.66, 0.16, 0.76, 0.07), laiton, 0, C.y - 0.12, C.z);
  const lune = new THREE.Shape(); lune.absarc(0, 0, R + 0.17, 0, Math.PI, false); lune.lineTo(-(R + 0.17), -0.06); lune.lineTo(R + 0.17, -0.06);
  poser(new THREE.ExtrudeGeometry(lune, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 48 }), cuivre, 0, C.y, C.z - 0.2);
  for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.03 + k * 0.094); poser(new THREE.SphereGeometry(0.04, 12, 8), laiton, Math.cos(a) * (R + 0.105), C.y + Math.sin(a) * (R + 0.105), C.z + 0.09); }
  // La caisse du Brasseur.
  const E = ESTRADE;
  poser(new THREE.LatheGeometry([V(E.rayon, 0), V(E.rayon + 0.05, 0.03), V(E.rayon + 0.05, E.y - 0.05), V(E.rayon, E.y), V(0, E.y)], 40), petrole, 0, 0, E.z);
  poser(new THREE.TorusGeometry(E.rayon + 0.045, 0.028, 8, 40).rotateX(Math.PI / 2), laiton, 0, E.y - 0.06, E.z);
  coudre(fixe).forEach(({ geometrie, materiau }) => {
    const m = new THREE.Mesh(geometrie, materiau);
    m.receiveShadow = true; m.castShadow = !leger;
    decor.add(m);
  });

  // Le cadran, dessiné : graduations, et la zone quand on a le droit de la voir.
  const toile = document.createElement('canvas'); toile.width = 1024; toile.height = 540;
  const tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const demi = new THREE.CircleGeometry(R, 64, 0, Math.PI), uv = demi.attributes.uv, p = demi.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / R / 2 + 0.5, p.getY(i) / R * (512 / 540) + 28 / 540);
  const face = new THREE.Mesh(demi, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  face.position.set(0, C.y, C.z + 0.1);
  decor.add(face);
  function dessiner(cible, ouverture) {
    const x = toile.getContext('2d'), cx = 512, cy = 512, r = 512;
    const part = (a, b, r1, couleur) => {
      a = Math.max(0, a); b = Math.min(100, b);
      if (b <= a) return;
      x.fillStyle = couleur; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r1, -angle(a), -angle(b)); x.closePath(); x.fill();
    };
    x.fillStyle = '#fbf3e2'; x.fillRect(0, 0, 1024, 540);
    part(0, 100, r, '#1d5c6b'); part(0, 100, r * 0.965, '#fbf3e2');
    if (cible !== null && ouverture > 0) {
      ZONES.forEach(z => part(cible - z.rayon * ouverture, cible + z.rayon * ouverture, r * 0.88, z.couleur));
      if (ouverture > 0.95) {
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#241c18'; x.font = '800 40px Outfit, system-ui, sans-serif';
        [[0, 4], [-5.5, 3], [5.5, 3], [-10.5, 2], [10.5, 2]].forEach(([d, n]) => {
          const pos = cible + d;
          if (pos < 1 || pos > 99) return;
          x.fillText(String(n), cx + Math.cos(angle(pos)) * r * 0.79, cy - Math.sin(angle(pos)) * r * 0.79);
        });
      }
    }
    x.strokeStyle = '#241c18'; x.lineCap = 'round';
    for (let k = 1; k < 20; k++) {
      const a = angle(k * 5), long = k % 5 === 0 ? 0.075 : 0.04;
      x.lineWidth = k % 5 === 0 ? 9 : 5;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.94, cy - Math.sin(a) * r * 0.94); x.lineTo(cx + Math.cos(a) * r * (0.94 - long), cy - Math.sin(a) * r * (0.94 - long)); x.stroke();
    }
    tex.needsUpdate = true;
  }

  // L'aiguille : une grosse flèche rouge et son moyeu.
  const rouge = mat(0xe2382e, { roughness: 0.35 });
  const f = new THREE.Shape(); f.moveTo(-0.05, -0.16); f.lineTo(0.05, -0.16); f.lineTo(0.042, R * 0.7); f.lineTo(0.1, R * 0.7); f.lineTo(0, R * 0.9); f.lineTo(-0.1, R * 0.7); f.lineTo(-0.042, R * 0.7); f.closePath();
  const pivot = new THREE.Group(), fleche = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), rouge);
  fleche.castShadow = !leger;
  const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.12, 32).rotateX(Math.PI / 2), laiton);
  moyeu.position.z = 0.03;
  pivot.add(fleche, moyeu);
  pivot.position.set(0, C.y + 0.03, C.z + 0.17);
  decor.add(pivot);

  // Les deux plaques émaillées : les extrêmes de la paire.
  const plaques = [-1, 1].map((s) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const cadre = new THREE.Mesh(boite(1.6, 0.86, 0.06, 0.05), laiton); cadre.position.set(s * 0.86, 0.6, C.z + 0.33);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    m.position.set(s * 0.86, 0.6, C.z + 0.366);
    decor.add(cadre, m);
    let ecrit = null;
    return (texte) => {
      if (texte === ecrit) return;
      ecrit = texte;
      const x = c.getContext('2d');
      x.fillStyle = s < 0 ? '#1d5c6b' : '#c8372d'; x.fillRect(0, 0, 512, 256);
      x.fillStyle = '#fbf3e2'; x.textAlign = 'center'; x.textBaseline = 'middle';
      // Le plus gros corps où le texte tient, sur trois lignes au plus.
      for (let taille = 92; taille >= 40; taille -= 6) {
        x.font = `800 ${taille}px Outfit, system-ui, sans-serif`;
        const lignes = [];
        texte.split(' ').forEach((mot) => {
          const suite = lignes.length ? lignes[lignes.length - 1] + ' ' + mot : mot;
          if (lignes.length && x.measureText(suite).width <= 470) lignes[lignes.length - 1] = suite; else lignes.push(mot);
        });
        const tient = lignes.length * taille * 1.05 <= 236 && lignes.every(l => x.measureText(l).width <= 470);
        if (!tient && taille > 40) continue;
        lignes.forEach((l, k) => x.fillText(l, 256, 132 + (k - (lignes.length - 1) / 2) * taille * 1.05, 480));
        break;
      }
      t.needsUpdate = true;
    };
  });

  // La vapeur, au-dessus des cuves.
  const bouffees = [];
  if (!leger) {
    const tv = texture((x, L) => { const g = x.createRadialGradient(L / 2, L / 2, 0, L / 2, L / 2, L / 2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, L, L); }, 64);
    for (let k = 0; k < 6; k++) {
      const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: tv, transparent: true, opacity: 0, depthWrite: false }));
      b.userData = { x: (k % 2 ? 1 : -1) * 2.2, retard: k / 6 };
      decor.add(b); bouffees.push(b);
    }
  }
  const ombre = ombreContact(2.4, 0.4); ombre.scale.y = 0.35; ombre.position.set(0, 0.006, C.z + 0.35); ombre.renderOrder = 3; decor.add(ombre);

  scene.add(decor);
  let pos = 50, but = 50, vitesse = 0, zone = null, ouvre = 0, dessine = '';
  dessiner(null, 0);
  return {
    decor,
    regler(p) { but = p; },
    ecrire(gauche, droite) { plaques[0](gauche); plaques[1](droite); },
    // cible : null la cache ; tout_de_suite : sans l'ouverture animée.
    montrer(cible, toutDeSuite = false) {
      if (cible === zone) return;
      zone = cible; ouvre = cible === null ? 0 : toutDeSuite ? 1 : 0.02;
    },
    animer(t, dt) {
      // L'aiguille a du poids : elle dépasse un peu, puis se cale.
      const pas = Math.min(dt, 0.04);
      vitesse += ((but - pos) * 90 - vitesse * 14) * pas; pos += vitesse * pas;
      if (dt > 0.09 && Math.abs(but - pos) > 40) { pos = but; vitesse = 0; }
      pivot.rotation.z = angle(Math.min(101, Math.max(-1, pos))) - Math.PI / 2;
      if (zone !== null && ouvre < 1) ouvre = Math.min(1, ouvre + dt * 1.6);
      const cle = zone + '/' + ouvre.toFixed(2);
      if (cle !== dessine) { dessine = cle; dessiner(zone, 1 - (1 - ouvre) ** 3); }
      bouffees.forEach((b) => {
        const k = (t * 0.16 + b.userData.retard) % 1;
        b.position.set(b.userData.x + Math.sin(t * 0.7 + b.userData.retard * 9) * 0.12, 1.9 + k * 1.5, -1.7);
        b.scale.setScalar(0.4 + k * 0.9); b.material.opacity = 0.5 * Math.sin(k * Math.PI);
      });
    },
  };
}
