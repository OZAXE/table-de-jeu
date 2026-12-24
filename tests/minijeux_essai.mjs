// Mini-jeux de La Tournée, sans navigateur : des joueurs simulés jouent les vrais modules
// (toile et horloge factices). On vérifie que ne rien faire ou taper partout ne paie pas.
// Usage : node tests/minijeux_essai.mjs
import assert from 'node:assert/strict';

let horloge = 0, images = [], ecouteurs = {}, textes = [];
const L = 390, H = 844;
const ctx = new Proxy({}, {
  get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} })
    : k === 'fillText' ? (t, x, y) => textes.push({ t, x, y }) : k === 'canvas' ? { clientWidth: L } : () => {},
  set: (o, k, v) => { o[k] = v; return true; },
});
const rect = () => ({ left: 0, top: 0, width: L, height: H });
globalThis.window = { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} };
globalThis.document = { createElement: () => ({
  style: {}, getContext: () => ctx, getBoundingClientRect: rect, remove() {},
  addEventListener: (n, f) => { ecouteurs[n] = f; }, removeEventListener() {},
}) };
Object.defineProperty(globalThis, 'performance', { value: { now: () => horloge }, configurable: true });
globalThis.requestAnimationFrame = f => { images.push(f); };

// joueur(t, textes, taper) est appelé à chaque image (60 par seconde).
async function partie(id, duree, graine, joueur, deja = 0) {
  const { jouer } = await import('../commun/minijeux/' + id + '.js');
  horloge = 0; images = []; ecouteurs = {}; textes = [];
  let score = null;
  const jeu = jouer({ hote: { appendChild() {}, getBoundingClientRect: rect }, graine, duree, deja, rapporter: s => { score = s; } });
  const taper = (x, y) => ecouteurs.pointerdown({ preventDefault() {}, clientX: x, clientY: y });
  while (score === null && horloge < (duree + 2) * 1000) {
    horloge += 1000 / 60;
    textes = [];
    images.splice(0).forEach(f => f(horloge));
    joueur(horloge / 1000, textes, taper);
  }
  jeu.arreter();
  return score;
}
const GRAINES = Array.from({ length: 30 }, (_, k) => 1000 + k * 77);
const moyenne = v => v.reduce((a, b) => a + b, 0) / v.length;
const jouerTout = async (id, duree, faire) => { const r = []; for (const g of GRAINES) r.push(await partie(id, duree, g, faire())); return r; };
const rien = () => () => {};

// --- Le Bon Verre : chercher lentement, même en se trompant, bat toujours l'inaction.
const chercheur = (rythme, erreurs) => () => {
  let prochain = rythme, ratees = 0;
  return (t, tx, taper) => {
    const k = tx.findIndex(x => x.t === 'Le client veut :');
    if (t < prochain || k < 0) return;
    const cible = tx[k + 1].t, grille = tx.slice(k + 2);
    if (!grille.length) return;
    const bon = ratees >= erreurs, z = grille.find(x => (x.t === cible) === bon);
    taper(z.x, z.y);
    if (bon) { ratees = 0; prochain = t + rythme; } else { ratees++; prochain = t + 0.2; }
  };
};
{
  const inactif = await jouerTout('bon_verre', 32, rien);
  const rapide = await jouerTout('bon_verre', 32, chercheur(2, 0));
  const lent = await jouerTout('bon_verre', 32, chercheur(9, 0));
  const brouillon = await jouerTout('bon_verre', 32, chercheur(9, 9));
  console.log('Bon Verre : rien', moyenne(inactif), '· rapide', moyenne(rapide), '· lent', moyenne(lent), '· lent et brouillon', moyenne(brouillon));
  assert(Math.max(...rapide) < Math.min(...lent));
  assert(Math.max(...lent, ...brouillon) < Math.min(...inactif));
  assert(Math.max(...inactif) <= 90000, 'le serveur plafonne à 90000');
  // Recharger la page ne remet pas le chrono à zéro.
  assert(await partie('bon_verre', 12, 5, rien(), 20) >= 79000);
}

// --- Paires : une seule paire trouvée suffit à battre celui qui ne fait rien.
const retourneur = () => {
  let prochain = 0.5, n = 0;
  const L4 = Math.min((L - 24) / 4, (H - 140) / 4), x0 = L / 2 - L4 * 2, y0 = 70 + Math.max(0, (H - 110 - L4 * 4) / 2);
  const couples = [];
  for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) couples.push(a, b);
  return (t, tx, taper) => {
    if (t < prochain) return;
    const i = couples[n++ % couples.length];
    taper(x0 + (i % 4 + 0.5) * L4, y0 + (Math.floor(i / 4) + 0.5) * L4);
    prochain = t + (n % 2 ? 0.2 : 0.75);
  };
};
{
  const inactif = await jouerTout('paires', 40, rien);
  const hasard = await jouerTout('paires', 40, retourneur);
  console.log('Paires : rien', moyenne(inactif), '· au hasard', moyenne(hasard));
  assert(Math.max(...hasard) <= Math.min(...inactif) + 20 && moyenne(hasard) < moyenne(inactif) - 5000);
}

// --- Le Bon Tempo : marteler les trois colonnes ne rapporte presque rien.
const marteau = () => { let n = 0; return (t, tx, taper) => { if (++n % 6 === 0) for (const c of [0, 1, 2]) taper((c + 0.5) * L / 3, 600); }; };
const enRythme = () => (t, tx, taper) => rythme.forEach(n => { if (!n.vu && t >= n.t + 0.04) { n.vu = true; taper((n.c + 0.5) * L / 3, 600); } });
let rythme = [];
{
  const { aleatoire } = await import('../commun/minijeux/outils.js');
  const bon = [], martele = [], maxi = [];
  for (const g of GRAINES) {
    // La même suite de capsules que le module, pour un joueur qui suit le rythme.
    const rng = aleatoire(g); rythme = [];
    for (let tt = 2.2; tt < 22.5;) { rythme.push({ t: tt, c: Math.floor(rng() * 3) }); tt += [0.4, 0.6, 0.8][Math.floor(rng() * 3)] * (tt > 12 ? 0.8 : 1); }
    maxi.push(rythme.length * 10);
    bon.push(await partie('tempo', 24, g, enRythme()));
    martele.push(await partie('tempo', 24, g, marteau()));
  }
  console.log('Bon Tempo : maximum', moyenne(maxi), '· en rythme', moyenne(bon), '· en martelant', moyenne(martele));
  assert(moyenne(bon) > 0.9 * moyenne(maxi));
  assert(Math.max(...martele) < 0.1 * moyenne(maxi));
}

// --- Sol glissant : sans bouger, le plateau tombe avant la fin ; le score tient sous le plafond du serveur (600).
{
  const inactif = await jouerTout('sol_glissant', 25, rien);
  console.log('Sol glissant : rien', moyenne(inactif), 'au mieux', Math.max(...inactif));
  assert(Math.max(...inactif) < 350);
}

// --- Les mini-jeux à jouer ensemble, sans direct : ils se finissent seuls et ne rien faire ne paie pas.
{
  const { service } = await import('../commun/minijeux/barman_bavard.js');
  const { phases } = await import('../commun/minijeux/tir_corde.js');
  for (const g of GRAINES) for (const j of [0, 1, 7]) {
    const s = service(g, j);
    assert(new Set(s.etagere.map(b => b.forme + b.teinte + b.signe)).size === 9 && s.recette.length === 15);
    assert(s.recette.every((b, k) => b >= 0 && b < 9 && b !== s.recette[k - 1]));
  }
  const p = phases(5, 27);
  assert(p[0].tirer && p[p.length - 1].fin === 27 && p.every((x, k) => !k || (x.debut === p[k - 1].fin && x.tirer !== p[k - 1].tirer)));
  assert(await partie('barman_bavard', 50, 3, rien()) === 0);
  assert(await partie('tir_corde', 28, 3, rien()) === 0);
  assert(await partie('patron', 36, 3, rien()) === 0);
  // Appuyer sans jamais lâcher se fait prendre.
  let appuye = false;
  const tetu = await partie('patron', 36, 3, (t, tx, taper) => { if (!appuye || tx.some(x => x.t === 'Garde le doigt appuyé')) { appuye = true; taper(200, 600); } });
  console.log('Le Patron : voleur qui ne lâche jamais', tetu);
  assert(tetu < 100);
}
console.log('OK');

// --- Le direct : ce que les autres lisent, et un réseau bouché qui ne retient ni n'empile rien.
{
  const { creerDirect, ecrireScore, lireScore, vuEntete } = await import('../commun/minijeux/direct.js');
  for (const [texte, attendu] of [['12 points', { v: 12 }], ['-3 points', { v: -3 }], ['1 tape', { v: 1 }], ['Manche 2 / 5', { n: 2, m: 5 }],
    ["L'Addition · 5 ✓ · 2 ✗", { v: 3 }], ['Cacahuètes · 4 pts · lancer 2/6', { v: 4 }], ['Paires · 3 / 8 · 1 erreur', { n: 3, m: 8 }],
    ['Saute-Tabouret · 7 · ❤️', { v: 7 }], ['Le Bon Compte', null], ['', null], [undefined, null]]) assert.deepEqual(lireScore(texte), attendu, String(texte));
  assert.deepEqual([ecrireScore({ v: 32400 }, 'petit', 'paires'), ecrireScore({ v: 312 }, 'petit', 'degaine'), ecrireScore({ v: 2 }, 'petit', 'bon_compte'), ecrireScore({ n: 2, m: 5 }, 'grand')],
    ['32,4 s', '312 ms', 'écart 2', '2/5']);
  const partis = [], vus = [];
  let libre = false;
  const d = creerDirect({ cle: 1, moi: 0, sens: 'grand', joueurs: [], envoyer: m => { if (libre) partis.push(JSON.parse(JSON.stringify(m))); return libre; } });
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  d.ecouter();
  d.pourLeJeu.sur((i, o) => vus.push([i, o.n]));
  for (let k = 0; k <= 50; k++) vuEntete(k + ' points');
  d.pourLeJeu.envoyer({ n: 1 }); d.pourLeJeu.envoyer({ n: 2 }, true);
  await attendre(150); libre = true; await attendre(600);
  assert.deepEqual(partis, [{ type: 'tr_direct', cle: 1, b: { v: 50 }, o: { n: 2 } }], 'seul le dernier état part');
  d.recevoir({ 1: { o: { n: 7 } }, 0: { o: { n: 9 } } }); d.recevoir({ 1: { b: { v: 1 }, o: { n: 7 } } });
  assert.deepEqual(vus, [[1, 7]], 'prévenu une fois, jamais de mes propres messages');
  d.terminer(50); vuEntete('60 points'); await attendre(350);
  assert.equal(partis.length, 1, 'plus rien après le score');
  d.fermer();
  console.log('Direct : OK');
}
