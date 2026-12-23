// =====================================================================
// La patte SHIELD dans les scènes 3D (essais de style, choisis par ?patte=…).
//   trame    : la scène imprimée comme une affiche, gros points, trois encres
//   encre    : aplats de couleurs vives, contours noirs, points dans les ombres
//   papier   : tout est découpé dans du papier, sur le mur d'affiches
// Un seul passage de dessin : le style est ajouté aux matériaux existants.
// =====================================================================
import * as THREE from 'three';

export const STYLE = new URLSearchParams(location.search).get('patte');
export const NOIR = '#161413', PAPIER = '#fffaf0', ROUGE = '#ff5232', JAUNE = '#ffcf24', BLEU = '#7db7f5', ROSE = '#ff9fc6';
const FAMILLES = { bluff: ROUGE, duels: JAUNE, plateau: BLEU, potes: ROSE };
export const COULEUR = FAMILLES[document.documentElement.dataset.famille] || ROUGE;
export const TITRE = "'League Gothic', 'Arial Narrow', Impact, sans-serif";
export const TEXTE = "'Archivo Narrow', 'Arial Narrow', Arial, sans-serif";

const v3 = (h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const communs = { uC: { value: v3(COULEUR) }, uPas: { value: 9 } };

const FONCTIONS = `
uniform vec3 uC; uniform float uPas; uniform float uVif;
const vec3 NOIR = vec3(.086,.078,.075); const vec3 PAPIER = vec3(1.,.98,.94);
const vec3 ROUGE = vec3(1.,.322,.196); const vec3 JAUNE = vec3(1.,.812,.141); const vec3 BLEU = vec3(.49,.718,.961); const vec3 ROSE = vec3(1.,.624,.776);
float clarte(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
vec3 versS(vec3 c){ return pow(max(c, 0.), vec3(1./2.2)); }
float points(vec2 p, float ton){            // 1 : couleur, 0 : encre
  float k = 3.14159 / uPas * .7071;
  float s = (cos((p.x+p.y)*k) * cos((p.y-p.x)*k) + 1.) * .5;
  return clamp((ton - s) * uPas * .55 + .5, 0., 1.);
}
float hasard(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hasard(i),hasard(i+vec2(1,0)),f.x), mix(hasard(i+vec2(0,1)),hasard(i+vec2(1,1)),f.x), f.y); }
vec3 aplat(vec3 s){                         // ramène une couleur à la palette du mur
  float mx=max(s.r,max(s.g,s.b)), mn=min(s.r,min(s.g,s.b)), sat=(mx-mn)/max(mx,.001);
  if (uVif > .5) return clamp(mix(vec3(mx), s, 1.25) * (1.04/max(mx,.001)) , 0., 1.);
  if (mx < .3) return NOIR;
  if (sat < .3) return mix(NOIR, PAPIER, smoothstep(.42,.62,mx));
  if (mx < .62) return uC;
  if (s.r > s.g && s.g > s.b && sat < .7 && mx < .9) return JAUNE;     // bois clair
  float a=distance(s,ROUGE), b=distance(s,JAUNE), c=distance(s,BLEU), d=distance(s,ROSE), m=min(min(a,b),min(c,d));
  return m==a ? ROUGE : m==b ? JAUNE : m==c ? BLEU : ROSE;
}
`;
const RENDUS = {
  trame: `
    vec3 base = aplat(s); float mx=max(s.r,max(s.g,s.b)), mn=min(s.r,min(s.g,s.b));
    bool blanc = (mx-mn)/max(mx,.001) < .3 && mx > .55;
    float ton;
    if (uVif > .5) { ton = 1.1; base *= lum > .35 ? 1. : .6; }
    else if (uNet > .5) { ton = blanc ? .45+.8*lum : clarte(s) < .3 ? 0. : .35+.85*lum; }
    else { base = uC; ton = pow(clarte(s), .8) * (.12 + .95*lum) * uFond; }
    vec3 sortie = mix(NOIR, base, points(gl_FragCoord.xy, ton));`,
  encre: `
    vec3 base = aplat(s);
    float ton = lum > .55 ? 1.1 : lum > .2 ? .62 : .4;
    if (clarte(base) < .2) { base = mix(NOIR, vec3(.23,.21,.2), lum > .75 && uNet < .5 ? 1. : 0.); ton = 1.1; }
    if (uVif > .5) { ton = 1.1; base *= lum > .35 ? 1. : .6; }
    vec3 sortie = mix(NOIR, base, points(gl_FragCoord.xy, ton));`,
  papier: `
    vec3 base = aplat(s);
    float fibre = bruit(gl_FragCoord.xy*.9)*.5 + bruit(gl_FragCoord.xy*.23)*.5;
    vec3 sortie = base * (mix(.42, .72, uVif) + mix(.6, .3, uVif)*smoothstep(0.,.8,lum)) * (.93 + .1*fibre);
    if (clarte(base) < .2 && uVif < .5) sortie = mix(NOIR*.8, vec3(.2,.185,.18), lum*.7) * (.85+.3*fibre);`,
};

function habillerMat(m) {
  if (m.userData.patte) return;
  m.userData.patte = true;
  if (m.isMeshPhysicalMaterial) { m.clearcoat = 0; m.transmission = 0; }
  if ('metalness' in m) { m.metalness = 0; m.roughness = 1; }
  m.fog = false;
  if (m.isShaderMaterial || m.isSpriteMaterial || m.isLineBasicMaterial) return;
  const eclaire = m.isMeshStandardMaterial;
  const u = { uVif: { value: m.userData.vif ? 1 : 0 }, uNet: { value: m.userData.net ? 1 : 0 }, uFond: { value: m.userData.fond || 1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, communs, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FONCTIONS + 'uniform float uNet; uniform float uFond;')
      .replace('#include <tonemapping_fragment>', '').replace('#include <fog_fragment>', '')
      .replace('#include <colorspace_fragment>', `{
        vec3 s = versS(diffuseColor.rgb);
        float lum = ${eclaire ? 'clamp(clarte(reflectedLight.directDiffuse) / max(clarte(diffuseColor.rgb), .0005), 0., 1.)' : '1.'};
        ${m.userData.brut ? 'vec3 sortie = s;' : m.userData.mur ? 'vec3 sortie = s * (.3 + .7*lum) * (.93 + .1*bruit(gl_FragCoord.xy*.6));' : RENDUS[STYLE]}
        gl_FragColor.rgb = sortie; }`);
  };
  m.customProgramCacheKey = () => 'patte' + STYLE + eclaire + !!m.userData.brut + !!m.userData.mur;
  m.needsUpdate = true;
}

const matContour = new THREE.MeshBasicMaterial({ color: 0x161413, side: THREE.BackSide });
matContour.userData.patte = true;
matContour.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec3 nv = normalize(normalMatrix * normal);
    gl_Position.xy += normalize(nv.xy + 1e-5) * .0045 * gl_Position.w * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.);`)
    .replace('#include <beginnormal_vertex>', '').replace('#include <common>', '#include <common>');
};

// À appeler une fois la scène construite. Renvoie la fonction de dessin.
export function creerPatte(renderer, scene, { centre = new THREE.Vector3(), rayon = 3.4, decor = null } = {}) {
  if (!STYLE) return (s, c) => renderer.render(s, c);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.environment = null; scene.background = new THREE.Color(NOIR);
  scene.traverse(o => { if (o.isLight) o.intensity = 0; });
  const lampe = new THREE.DirectionalLight(0xffffff, Math.PI * 1.15);
  lampe.position.copy(centre).add(new THREE.Vector3(-0.55, 1.5, 0.5).multiplyScalar(rayon * 1.6));
  lampe.target.position.copy(centre);
  lampe.castShadow = renderer.shadowMap.enabled;
  Object.assign(lampe.shadow.camera, { left: -rayon, right: rayon, top: rayon, bottom: -rayon, near: 0.1, far: rayon * 6 });
  lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.bias = -0.0008; lampe.shadow.normalBias = 0.01;
  scene.add(lampe, lampe.target);
  const st = document.createElement('style');       // seul le haut reste assombri, derrière les textes
  st.textContent = '#vignette{background:linear-gradient(rgba(22,20,19,.88),rgba(22,20,19,.6) 17%,transparent 27%)!important}';
  document.head.append(st);
  communs.uPas.value = 4.6 * renderer.getPixelRatio();
  if (decor && STYLE === 'papier') decor.visible = false;
  return (s, c) => {
    s.traverse(o => {
      if (o.isLight && o !== lampe) { o.intensity = 0; o.castShadow = false; o.visible = false; }
      if (o.isSprite && o.material.fog) { o.material.fog = false; o.material.needsUpdate = true; }
      if (!o.isMesh || o.userData.contour) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(habillerMat);
      if (STYLE === 'encre' && o.castShadow && !o.userData.cerne && !mats[0].transparent && o.geometry.attributes.normal) {
        o.userData.cerne = true;
        const k = new THREE.Mesh(o.geometry, matContour); k.userData.contour = true; k.raycast = () => {};
        o.add(k);
      }
    });
    renderer.render(s, c);
  };
}

// --- Dessins d'affiche -------------------------------------------------
export function alea(g) { let s = g >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Le titre coupé en deux par une déchirure, comme le SHIELD de l'accueil.
export function titreDechire(ctx, texte, cx, cy, largeur, { encre = NOIR, trait = PAPIER, hauteurMax = 1e9, graine = 3 } = {}) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `400 100px ${TITRE}`;
  const t = Math.min(100 * largeur / ctx.measureText(texte).width, hauteurMax / 0.75), h = t * 0.73;
  ctx.font = `400 ${t}px ${TITRE}`;
  const l = ctx.measureText(texte).width, x0 = cx - l / 2 - t * 0.08, x1 = cx + l / 2 + t * 0.08, r = alea(graine);
  const n = 22, haut = [], bas = [];
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = cy + (r() - 0.5) * t * 0.09;
    haut.push([x, y - t * (0.015 + r() * 0.03)]); bas.push([x, y + t * (0.015 + r() * 0.03)]);
  }
  const moitie = (bord, dessus, dx, dy) => {
    ctx.save(); ctx.translate(dx, dy); ctx.beginPath();
    bord.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineTo(x1 + 99, dessus ? cy - h * 2 : cy + h * 2); ctx.lineTo(x0 - 99, dessus ? cy - h * 2 : cy + h * 2); ctx.closePath(); ctx.clip();
    ctx.fillStyle = encre; ctx.fillText(texte, cx, cy + h / 2); ctx.restore();
  };
  moitie(haut, true, -t * 0.012, -t * 0.02); moitie(bas, false, t * 0.02, t * 0.02);
  ctx.fillStyle = trait; ctx.beginPath();
  haut.forEach(([x, y], k) => k ? ctx.lineTo(x, y - t * 0.012) : ctx.moveTo(x, y - t * 0.012));
  [...bas].reverse().forEach(([x, y]) => ctx.lineTo(x, y + t * 0.012));
  ctx.closePath(); ctx.fill(); ctx.restore();
}

export function rondDechire(ctx, cx, cy, r, couleur, graine = 1, amplitude = 0.022) {
  const h = alea(graine); ctx.fillStyle = couleur; ctx.beginPath();
  for (let k = 0; k < 84; k++) { const a = k / 84 * Math.PI * 2, q = r * (1 - h() * amplitude); ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}

export function toile(l, h, dessiner) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const refaire = () => { const x = c.getContext('2d'); x.clearRect(0, 0, l, h); dessiner(x, l, h); t.needsUpdate = true; };
  refaire();
  document.fonts.load(`400 40px 'League Gothic'`, 'ABC').then(refaire).catch(() => {});
  return t;
}

// Le nom du jeu imprimé au milieu d'une table ronde.
export function tapisAffiche(rayon, nom) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(rayon, 64), new THREE.MeshStandardMaterial({
    transparent: true, map: toile(1024, 1024, (ctx, L) => {
      rondDechire(ctx, L / 2, L / 2, L * 0.5, STYLE === 'papier' ? '#d9402a' : COULEUR, 5);
      if (STYLE === 'papier') rondDechire(ctx, L / 2, L / 2, L * 0.47, COULEUR, 9, 0.03);
      titreDechire(ctx, nom, L / 2, L * 0.5, L * 0.74, { hauteurMax: L * 0.36 });
    }),
  }));
  m.material.userData.net = true;
  m.rotation.x = -Math.PI / 2; m.position.y = 0.016; m.receiveShadow = true;
  return m;
}

// Prénom sur une bande de papier déchirée.
export function etiquetteAffiche(ctx, texte, { actif = false, absent = false } = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height, r = alea(texte.length * 7 + 3);
  ctx.clearRect(0, 0, W, H); ctx.font = `400 ${H * 0.62}px ${TITRE}`;
  const l = Math.min(W - 8, ctx.measureText(texte).width + H * 0.42), x = (W - l) / 2, y = H * 0.12, h = H * 0.76;
  ctx.globalAlpha = absent ? 0.55 : 1; ctx.fillStyle = actif ? JAUNE : PAPIER; ctx.beginPath();
  ctx.moveTo(x, y + 4); ctx.lineTo(x + l, y);
  for (let k = 1; k < 7; k++) ctx.lineTo(x + l - r() * 9, y + h * k / 7);
  ctx.lineTo(x + l - 2, y + h); ctx.lineTo(x + 2, y + h - 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = NOIR; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(texte, W / 2, H * 0.73, W - 24); ctx.globalAlpha = 1;
}

// Le sol du style « papier » : un mur d'affiches déchirées, collées les unes sur les autres.
export function solAffiches(y, taille, mots) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), new THREE.MeshStandardMaterial({
    map: toile(2048, 2048, (ctx, L) => {
      const r = alea(41); ctx.fillStyle = NOIR; ctx.fillRect(0, 0, L, L);
      const C = [COULEUR, NOIR, PAPIER, NOIR, COULEUR, '#2a2523', JAUNE, NOIR];
      for (let k = 0; k < 64; k++) {
        const l = 290 + r() * 240, h = 300 + r() * 240, x = (k % 8) * 256 + r() * 90 - 60, yy = Math.floor(k / 8) * 256 + r() * 90 - 60;
        const f = C[Math.floor(r() * C.length)], angle = (r() - 0.5) * 0.3, mot = mots[Math.floor(r() * mots.length)], avecMot = r() < 0.8, graine = Math.floor(r() * 1e6);
        for (const [dx, dy] of [[0, 0], [L, 0], [-L, 0], [0, L], [0, -L]]) {
        if (x + dx > L + 60 || x + l + dx < -60 || yy + dy > L + 60 || yy + h + dy < -60) continue;
        const r = alea(graine);
        ctx.save(); ctx.translate(x + l / 2 + dx, yy + h / 2 + dy); ctx.rotate(angle);
        ctx.fillStyle = f; ctx.beginPath();
        const n = 12, B = () => (r() - 0.5) * 22;
        for (let i = 0; i < n; i++) ctx.lineTo(-l / 2 + l * i / n, -h / 2 + B());
        for (let i = 0; i < n; i++) ctx.lineTo(l / 2 + B(), -h / 2 + h * i / n);
        for (let i = 0; i < n; i++) ctx.lineTo(l / 2 - l * i / n, h / 2 + B());
        for (let i = 0; i < n; i++) ctx.lineTo(-l / 2 + B(), h / 2 - h * i / n);
        ctx.closePath(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7; ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.clip();
        if (avecMot) titreDechire(ctx, mot, 0, 0, l * 0.86, { encre: f === NOIR || f === '#2a2523' ? COULEUR : NOIR, trait: f, graine: k, hauteurMax: h * 0.7 });
        ctx.restore(); }
      }
      ctx.fillStyle = 'rgba(12,10,9,.34)'; ctx.fillRect(0, 0, L, L);
    }),
  }));
  m.material.userData.mur = true;
  m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.material.map.repeat.set(2, 2);
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}
