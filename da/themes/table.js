// =====================================================================
// Table ronde commune aux Docks, au bureau d'espions et au saloon : plateau,
// chant épais et arrondi, tapis dessiné, ombre au sol. Chaque univers donne
// ses matières ; le pied reste dans son thème.
// =====================================================================
import * as THREE from 'three';
import { texture, mat, grain, ombreAuSol } from './outils.js';

// Tapis uni, à peine éclairé au centre, double filet au bord. motif(ctx, L) : dessin du centre.
export function dessinTapis(couleur, filet, motif) {
  return (ctx, L) => {
    grain(couleur, { intensite: 0.05, graine: 4, nb: 5000 })(ctx, L, L);
    const g = ctx.createRadialGradient(L / 2, L / 2, L * 0.1, L / 2, L / 2, L / 2);
    g.addColorStop(0, 'rgba(255,240,210,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
    ctx.strokeStyle = filet; ctx.lineWidth = L / 128;
    ctx.beginPath(); ctx.arc(L / 2, L / 2, L * 0.45, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = L / 340; ctx.beginPath(); ctx.arc(L / 2, L / 2, L * 0.43, 0, Math.PI * 2); ctx.stroke();
    if (motif) motif(ctx, L);
  };
}

export function tableRonde(rayon, { rayonFeutre, plateau, chant, tapis, leger = false }) {
  const groupe = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const dessus = new THREE.Mesh(new THREE.CylinderGeometry(rayon - 0.05, rayon - 0.05, 0.08, 96), plateau);
  dessus.position.y = -0.04;
  dessus.receiveShadow = true;
  dessus.renderOrder = 1;   // après le tapis : ce qu'il cache n'est pas calculé
  const bord = new THREE.Mesh(new THREE.LatheGeometry([V(rayon - 0.3, -0.15), V(rayon, -0.15), V(rayon + 0.08, -0.12), V(rayon + 0.11, -0.04), V(rayon + 0.08, 0.03), V(rayon, 0.05), V(rayon - 0.05, 0.035), V(rayon - 0.06, 0)], 96), chant);
  bord.castShadow = !leger; bord.receiveShadow = true;
  const feutre = new THREE.Mesh(new THREE.CylinderGeometry(rayonFeutre, rayonFeutre, 0.012, 96), mat(0xffffff, { map: texture(tapis, 1024), roughness: 0.9 }));
  feutre.position.y = 0.006;
  feutre.receiveShadow = true;
  groupe.add(dessus, bord, feutre, ombreAuSol(rayon * 1.35, -1.2));
  return { groupe, feutre };
}
