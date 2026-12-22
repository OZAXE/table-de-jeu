// =====================================================================
// Regrouper un décor 3D : beaucoup de petits objets, peu d'ordres de dessin.
//
// Un téléphone peine moins sur le nombre de triangles que sur le nombre
// d'objets à dessiner un par un. Une fois le décor construit, on coud donc
// ensemble tout ce qui ne bouge pas. L'image reste la même : la couleur de
// chaque objet est recopiée sur ses points, sa place et son ombre aussi.
//
//   mobile(objet)                 marque un objet qui bouge, clignote ou change
//   const g = fusionner(THREE, groupe)    coud le reste, sur place
//   g.maj()                       à chaque image, après les animations
//   libererRendu(groupe)          libère géométries, matériaux et textures
//
// Un groupe mobile est cousu à part (un voilier = un seul objet, qui tangue
// toujours). Les petits objets mobiles identiques (même géométrie, même
// matériau, parents fixes) sont dessinés en une fois ; `teinte(objet)` donne
// alors à l'un d'eux sa couleur, à la place de celle du matériau.
// =====================================================================

export function mobile(objet) { objet.userData.mobile = true; return objet; }

// La couleur propre d'un objet mobile dont le matériau (blanc) est partagé.
export function teinte(objet, couleur) { objet.userData.teinte = couleur; return objet; }

const REGLAGES = ['type', 'roughness', 'metalness', 'envMapIntensity', 'flatShading', 'transparent', 'opacity', 'depthWrite', 'depthTest', 'side', 'fog', 'blending'];
// Une couleur unie se recopie sur les points ; une image, une lueur ou des
// couleurs déjà par point gardent leur matériau.
const unie = (m) => !m.map && !m.vertexColors && !m.emissiveMap && !(m.emissive && m.emissive.getHex());

export function fusionner(THREE, racine) {
  const lots = new Map();       // réglages -> { materiau, bakee, morceaux }
  const series = new Map();     // géométrie + matériau -> objets mobiles identiques
  const retires = [];
  racine.updateMatrixWorld(true);
  const inverse = racine.matrixWorld.clone().invert();

  const ranger = (mesh, materiau, debut, nombre) => {
    const couleur = unie(materiau);
    const cle = (couleur ? REGLAGES.map(r => materiau[r]).join('|') : materiau.uuid)
      + '|' + mesh.castShadow + '|' + mesh.receiveShadow + '|' + mesh.renderOrder;
    let lot = lots.get(cle);
    if (!lot) lots.set(cle, lot = { materiau, couleur, modele: mesh, morceaux: [] });
    lot.morceaux.push({ geo: mesh.geometry, debut, nombre, teinte: materiau.color, matrice: inverse.clone().multiply(mesh.matrixWorld) });
  };

  const visiter = (objet, dansMobile) => {
    if (objet !== racine && objet.userData.mobile) {
      if (objet.children.length) { sousGroupes.push(objet); return; }
      if (!objet.isMesh || Array.isArray(objet.material) || dansMobile) return;
      const cle = objet.geometry.uuid + objet.material.uuid;
      if (!series.has(cle)) series.set(cle, []);
      series.get(cle).push(objet);
      return;
    }
    if (objet.isMesh && !objet.isInstancedMesh) {
      const n = (objet.geometry.index || objet.geometry.attributes.position).count;
      if (Array.isArray(objet.material)) objet.geometry.groups.forEach(g => ranger(objet, objet.material[g.materialIndex], g.start, Math.min(g.count, n - g.start)));
      else ranger(objet, objet.material, 0, n);
      retires.push(objet);
    }
    objet.children.forEach(e => visiter(e, dansMobile));
  };
  const sousGroupes = [];
  visiter(racine, !!racine.userData.mobile);

  // Les objets fixes, cousus par lot.
  const nouveaux = [];
  lots.forEach(lot => {
    const geometrie = coudre(THREE, lot);
    let materiau = lot.materiau;
    if (lot.couleur) {
      materiau = lot.materiau.clone();
      materiau.color.set(0xffffff);
      materiau.vertexColors = true;
    }
    const m = new THREE.Mesh(geometrie, materiau);
    m.castShadow = lot.modele.castShadow;
    m.receiveShadow = lot.modele.receiveShadow;
    m.renderOrder = lot.modele.renderOrder;
    nouveaux.push(m);
  });

  // Les petits objets mobiles identiques : une seule commande pour la série.
  const suivis = [];
  series.forEach(objets => {
    if (objets.length < 3) return;
    const o = objets[0];
    const inst = new THREE.InstancedMesh(o.geometry, o.material, objets.length);
    inst.castShadow = o.castShadow;
    inst.receiveShadow = o.receiveShadow;
    inst.renderOrder = o.renderOrder;
    inst.frustumCulled = false;   // les objets bougent : leur contour change sans cesse
    const parents = objets.map(x => inverse.clone().multiply(x.parent.matrixWorld));
    retires.push(...objets);
    nouveaux.push(inst);
    suivis.push({ inst, objets, parents });
  });

  retires.forEach(o => o.parent && o.parent.remove(o));
  elaguer(racine);
  nouveaux.forEach(m => racine.add(m));
  const internes = sousGroupes.map(g => fusionner(THREE, g));

  const matrice = new THREE.Matrix4();
  const maj = () => {
    suivis.forEach(({ inst, objets, parents }) => {
      objets.forEach((o, k) => {
        if (o.visible) { o.updateMatrix(); matrice.multiplyMatrices(parents[k], o.matrix); } else matrice.makeScale(0, 0, 0);
        inst.setMatrixAt(k, matrice);
        if (o.userData.teinte) inst.setColorAt(k, o.userData.teinte);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });
    internes.forEach(i => i.maj());
  };
  maj();
  return { maj };
}

// Une seule géométrie pour tous les morceaux d'un lot, déjà à leur place.
function coudre(THREE, lot) {
  const positions = [], normales = [], uvs = [], couleurs = [], indices = [];
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  lot.morceaux.forEach(({ geo, debut, nombre, teinte: c, matrice }) => {
    const { position, normal, uv } = geo.attributes;
    const deja = new Map();   // un morceau peut n'utiliser qu'une partie des points
    nm.getNormalMatrix(matrice);
    for (let k = debut; k < debut + nombre; k++) {
      const i = geo.index ? geo.index.getX(k) : k;
      let j = deja.get(i);
      if (j === undefined) {
        j = positions.length / 3;
        deja.set(i, j);
        v.fromBufferAttribute(position, i).applyMatrix4(matrice);
        positions.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
        normales.push(v.x, v.y, v.z);
        if (lot.couleur) couleurs.push(c.r, c.g, c.b);
        else {
          uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
          if (geo.attributes.color) couleurs.push(geo.attributes.color.getX(i), geo.attributes.color.getY(i), geo.attributes.color.getZ(i));
        }
      }
      indices.push(j);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normales, 3));
  if (uvs.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (couleurs.length) g.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
  g.setIndex(indices);
  return g;
}

// Les groupes vidés de leurs objets ne servent plus à rien.
function elaguer(objet) {
  objet.children.slice().forEach(e => {
    elaguer(e);
    if (e.isGroup && !e.children.length && !e.userData.mobile) objet.remove(e);
  });
}

export function libererRendu(groupe) {
  groupe.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    [].concat(o.material || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}
