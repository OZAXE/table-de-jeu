// =====================================================================
// La pinte commune (da/patte.js), mais qui se remplit : BeerBattle et
// Casino y montrent les gorgées de chaque joueur.
//   const p = pinteNiveau(); p.userData.regler(0.4);          // 0 : vide, 1 : pleine
//   p.userData.regler(0.9, { alerte: 0.9 });                  // vire au rouge
// =====================================================================
import * as THREE from 'three';
import { pinte } from './patte.js';

const FOND_BIERE = 0.022, HAUT_BIERE = 0.235;   // bas et haut de la bière dans pinte()

export function pinteNiveau() {
  const g = pinte();
  const biere = g.userData.biere;
  // Matière propre à cette pinte : sa bière change de teinte sans toucher les autres.
  biere.material = biere.material.clone();
  // La mousse et ses bulles montent ensemble avec la bière.
  const matMousse = g.children[2].material;
  const mousse = new THREE.Group();
  g.children.filter(o => o.material === matMousse).forEach(o => mousse.add(o));
  g.add(mousse);
  // Un verre vide doit rester visible : bord et pied un peu plus marqués.
  const bord = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 6, 28), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.15, transparent: true, opacity: 0.75 }));
  bord.rotation.x = Math.PI / 2; bord.position.y = 0.258;
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.018, 20), new THREE.MeshStandardMaterial({ color: 0xdfeef2, roughness: 0.15, transparent: true, opacity: 0.6 }));
  pied.position.y = 0.012;
  g.add(bord, pied);

  const verre = g.children.find(o => o.material.opacity === 0.16);
  verre.material = verre.material.clone();

  g.userData.regler = (niveau, { alerte = 0 } = {}) => {
    const n = Math.min(1, Math.max(0, niveau));
    const visible = n > 0.02;
    biere.visible = mousse.visible = visible;
    pied.visible = !visible;
    verre.material.opacity = visible ? 0.16 : 0.34;
    if (!visible) return;
    biere.scale.y = n;
    biere.position.y = FOND_BIERE * (1 - n);
    mousse.position.y = -(HAUT_BIERE - FOND_BIERE) * (1 - n);
    // Dans le verre, la mousse est plus étroite ; elle ne déborde que pleine.
    const l = THREE.MathUtils.lerp(0.85, 1, THREE.MathUtils.smoothstep(n, 0.88, 1));
    mousse.scale.set(l, 1, l);
    const a = Math.min(1, alerte);
    biere.material.color.setRGB(1, 1 - a * 0.65, 1 - a * 0.5);
  };
  g.userData.regler(0);
  return g;
}
