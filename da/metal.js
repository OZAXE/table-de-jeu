// Matières communes aux décors : métaux polis, et mat simple des grandes surfaces.
import * as THREE from 'three';

// Métal poli : garde ses reflets, que lisser() baisse partout ailleurs. Sans
// reflets (version légère), un métal pur serait noir.
export function metal(couleur, leger, rugosite = 0.28) {
  const m = new THREE.MeshStandardMaterial({
    color: couleur, metalness: leger ? 0.1 : 0.55, roughness: rugosite, envMapIntensity: 1 });
  m.userData.refletsRegles = true;
  return m;
}

// Sols et murs : ils couvrent presque tout l'écran, un mat simple (sans
// reflets) s'y voit à peine et se calcule bien plus vite.
export const surface = (texture) => new THREE.MeshLambertMaterial({ map: texture });
