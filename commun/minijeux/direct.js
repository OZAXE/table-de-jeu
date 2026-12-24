// Voir les autres pendant un mini-jeu : ce qui part de ce téléphone, ce qui arrive des autres,
// et la bande des joueurs en haut de l'écran (visage, prénom, score).
//
// Les mini-jeux n'ont rien à faire : le score est lu dans le texte qu'ils passent déjà à
// `entete` (dessin.js) ou `bandeau` (outils.js). Un jeu où l'on joue vraiment ensemble reçoit
// en plus `direct` dans jouer({ ... }) :
//   direct.moi, direct.joueurs [{ i, nom, couleur }], direct.equipes (ou null)
//   direct.envoyer(objet, important)  mon état COMPLET : il remplace le précédent, un état
//                                     intermédiaire peut être sauté, jamais le dernier
//   direct.sur((i, objet) => ...)     l'état d'un autre, dès qu'il change
//
// Le réseau ne retient jamais le jeu : rien n'attend une réponse, et un wifi bouché fait
// sauter des états au lieu de les empiler devant le score.

const RYTHME = 280, RYTHME_IMPORTANT = 110, REESSAI = 500;   // ms entre deux envois

// --- Ce que disent les mini-jeux, à chaque image dessinée.
let ecoute = null;
export function vuEntete(texte) { if (ecoute) ecoute.entete(texte); }
export function vuEnvol(texte, bon) { if (ecoute && !bon) ecoute.rate(texte); }

// « 12 points » -> { v: 12 } ; « Manche 2 / 5 » -> { n: 2, m: 5 } ; « 3 ✓ · 1 ✗ » -> { v: 2 }.
export function lireScore(texte) {
  const t = String(texte || '').replace(/[−–]/g, '-');
  let r = t.match(/(\d+) ✓.*?(\d+) ✗/);
  if (r) return { v: Math.max(0, r[1] - r[2]) };
  r = t.match(/(-?\d+)\s*(?:point|pts?\b|tape|empil|réussi|juste|bon)/i);
  if (r) return { v: +r[1] };
  r = t.match(/(\d+)\s*\/\s*(\d+)/);
  if (r) return { n: +r[1], m: +r[2] };
  r = t.match(/-?\d+/);
  return r ? { v: +r[0] } : null;
}

export function ecrireScore(b, sens, jeu) {
  if (!b) return '';
  if (b.v !== undefined) {
    if (sens !== 'petit') return String(Math.round(b.v));
    if (jeu === 'bon_compte') return 'écart ' + b.v;
    return b.v < 1000 ? Math.round(b.v) + ' ms' : (b.v / 1000).toFixed(1).replace('.', ',') + ' s';
  }
  return b.m ? b.n + '/' + b.m : '';
}

// o : cle, jeu, sens, moi, joueurs, equipes, envoyer(message) -> faux si le réseau n'en veut pas
export function creerDirect(o) {
  const etats = new Map();          // indice -> { b, o } : ce que les autres ont dit
  const bandes = new Set(), abonnes = [];
  const partis = new Set(), finis = new Set();
  const mien = {}, aEnvoyer = {};
  let minuteur = null, dernier = -1e9, ferme = false, ratee = '', rateA = 0;

  function partir() {
    minuteur = null;
    if (ferme || !Object.keys(aEnvoyer).length) return;
    if (!o.envoyer({ type: 'tr_direct', cle: o.cle, ...aEnvoyer })) { minuteur = setTimeout(partir, REESSAI); return; }
    dernier = Date.now();
    delete aEnvoyer.b; delete aEnvoyer.o;
  }
  function prevoir(important) {
    if (ferme || (minuteur && !important)) return;
    clearTimeout(minuteur);
    const attente = Math.max(0, dernier + (important ? RYTHME_IMPORTANT : RYTHME) - Date.now());
    minuteur = setTimeout(partir, attente);
  }
  function direBande(b, important) {
    if (mien.b && mien.b.f) return;      // score parti : plus rien à annoncer
    const neuf = { ...mien.b, ...b };
    if (b.v !== undefined) { delete neuf.n; delete neuf.m; }
    if (JSON.stringify(neuf) === JSON.stringify(mien.b)) return;
    mien.b = aEnvoyer.b = neuf;
    bandes.forEach(x => x.maj(o.moi, neuf));
    prevoir(important);
  }

  let texteVu = null;
  const ecouteur = {
    entete(texte) {
      if (texte === texteVu) return;
      texteVu = texte;
      const b = lireScore(texte);
      if (b) direBande(b);
    },
    // Un raté reste écrit plusieurs images de suite : il ne compte qu'une fois.
    rate(texte) {
      const t = Date.now(), nouveau = texte !== ratee || t - rateA > 250;
      ratee = texte; rateA = t;
      if (nouveau) direBande({ e: ((mien.b && mien.b.e) || 0) + 1 }, true);
    },
  };

  const direct = {
    cle: o.cle,
    // Ce que reçoit le mini-jeu.
    pourLeJeu: {
      moi: o.moi, joueurs: o.joueurs, equipes: o.equipes || null,
      envoyer(objet, important) { mien.o = aEnvoyer.o = objet; prevoir(important); },
      sur(f) { abonnes.push(f); etats.forEach((e, i) => { if (e.o && i !== o.moi) f(i, e.o); }); },
    },
    ecouter() { ecoute = ecouteur; },
    taire() { if (ecoute === ecouteur) ecoute = null; abonnes.length = 0; },
    recevoir(j) {
      for (const [cle, e] of Object.entries(j)) {
        const i = +cle, avant = etats.get(i) || {};
        if (i === o.moi && mien.b) continue;      // je sais mieux que le serveur où j'en suis
        etats.set(i, { ...avant, ...e });
        if (e.b && e.b.f) finis.add(i);
        if (e.b) bandes.forEach(b => b.maj(i, e.b));
        if (e.o && i !== o.moi && JSON.stringify(e.o) !== JSON.stringify(avant.o)) {
          abonnes.forEach(f => { try { f(i, e.o); } catch (err) { console.error(err); } });
        }
      }
    },
    // L'état de la partie dit qui est parti et qui a fini.
    suivre(listePartis, aFini) {
      for (const { i } of o.joueurs) {
        if (listePartis[i]) partis.add(i); else partis.delete(i);
        if (aFini(i)) finis.add(i);
      }
      bandes.forEach(b => b.etats());
    },
    // Mon score est parti : le serveur l'annonce lui-même aux autres.
    terminer(v) {
      mien.b = { v, f: true };
      delete aEnvoyer.b;
      finis.add(o.moi);
      bandes.forEach(b => b.maj(o.moi, mien.b));
    },
    // Après une coupure : redire où j'en suis.
    renvoyer() { if (ferme || !(mien.b || mien.o)) return; Object.assign(aEnvoyer, mien); prevoir(); },
    // Pose la bande dans `hote`. avecMoi : à la table, une fois que j'ai fini.
    afficher(hote, { avecMoi = false } = {}) {
      const qui = o.joueurs.filter(j => avecMoi || j.i !== o.moi);
      if (!qui.length) return null;
      bandes.forEach(b => { if (!b.el.isConnected) bandes.delete(b); });
      const bande = creerBande(qui, o, partis, finis);
      hote.appendChild(bande.el);
      bandes.add(bande);
      etats.forEach((e, i) => { if (e.b) bande.maj(i, e.b, true); });
      if (mien.b) bande.maj(o.moi, mien.b, true);
      bande.etats();
      return bande.el;
    },
    fermer() { ferme = true; clearTimeout(minuteur); direct.taire(); bandes.clear(); },
  };
  return direct;
}

// --- La bande : un visage par joueur. Il saute quand le score monte, grimace sur un raté,
// dort quand son téléphone a décroché, porte la couronne quand il mène.
const VISAGE = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="22" r="17" fill="var(--c)"/><circle cx="20" cy="22" r="17" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2"/>
  <ellipse cx="13" cy="12.5" rx="5" ry="2.6" fill="rgba(255,255,255,.45)" transform="rotate(-28 13 12.5)"/>
  <g class="calme"><circle cx="14" cy="21" r="2.5"/><circle cx="26" cy="21" r="2.5"/><path d="M14 28q6 4 12 0"/></g>
  <g class="joie"><path d="M10.5 21.5q3.5-4.5 7 0M22.5 21.5q3.5-4.5 7 0"/><path class="plein" d="M12.5 26h15q-1.5 8-7.5 8t-7.5-8z"/></g>
  <g class="aie"><path d="M11 18l5 5m0-5l-5 5M24 18l5 5m0-5l-5 5"/><ellipse class="plein" cx="20" cy="30" rx="3.5" ry="4"/></g>
  <g class="dodo"><path d="M10.5 21q3.5 3 7 0M22.5 21q3.5 3 7 0M17 29h6"/></g>
  <path class="couronne" d="M9 9l1.5-9 5.500 4.500 4-5.500 4 5.500 5.500-4.5 1.5 9z"/>
</svg>`;

function creerBande(qui, o, partis, finis) {
  const el = document.createElement('div');
  el.className = 'bande-direct' + (qui.length > 5 ? ' serree' : '');
  const cases = new Map();
  const equipeDe = i => (o.equipes ? o.equipes.findIndex(e => e.includes(i)) : -1);
  // En équipes : la mienne à gauche, l'autre à droite.
  const cote = i => (equipeDe(i) === Math.max(0, equipeDe(o.moi)) ? 0 : 1);
  const ordre = o.equipes ? [...qui].sort((a, b) => cote(a.i) - cote(b.i)) : qui;
  ordre.forEach((j, k) => {
    const d = document.createElement('div');
    d.className = 'pote' + (equipeDe(j.i) >= 0 ? ' eq' + equipeDe(j.i) : '');
    if (o.equipes && k && cote(j.i) !== cote(ordre[k - 1].i)) d.classList.add('autre-camp');
    d.style.setProperty('--c', j.couleur);
    d.dataset.joueur = j.i;
    d.innerHTML = VISAGE + '<b></b><span></span>';
    d.querySelector('span').textContent = j.i === o.moi ? 'toi' : j.nom;
    el.appendChild(d);
    cases.set(j.i, { d, visage: d.querySelector('svg'), score: d.querySelector('b'), b: null, minuteur: null });
  });

  function humeur(c, nom, duree) {
    clearTimeout(c.minuteur);
    c.d.classList.remove('joie', 'aie');
    if (!nom) return;
    c.d.classList.add(nom);
    c.minuteur = setTimeout(() => c.d.classList.remove(nom), duree);
    if (!c.visage.animate) return;
    c.visage.animate(nom === 'joie'
      ? [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.12)' }, { transform: 'none' }]
      : [0, -4, 4, -3, 3, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), { duration: nom === 'joie' ? 260 : 380 });
  }
  const scores = new Map();      // tous, moi compris : pour la couronne
  function couronner() {
    let tete = null, max = 0, seul = false;
    if (o.sens !== 'petit') scores.forEach((v, i) => { if (v > max) { max = v; tete = i; seul = true; } else if (v === max) seul = false; });
    cases.forEach((c, i) => c.d.classList.toggle('mene', seul && i === tete));
  }
  return {
    el,
    maj(i, b, muet) {
      if (b.v !== undefined) { scores.set(i, b.v); couronner(); }
      const c = cases.get(i);
      if (!c) return;
      const avant = c.b;
      c.b = b;
      const texte = ecrireScore(b, o.sens, o.jeu);
      c.score.textContent = texte;
      c.score.classList.toggle('long', texte.length > 3);
      if (b.f) finis.add(i);
      c.d.classList.toggle('fini', finis.has(i));
      if (muet) return;
      const pire = (b.e || 0) > ((avant && avant.e) || 0) || (!b.f && b.v !== undefined && avant && avant.v > b.v);
      if (pire) humeur(c, 'aie', 1000);
      else if (b.v > ((avant && avant.v) || 0) || (b.n && avant && b.n > avant.n)) humeur(c, 'joie', 650);
    },
    etats() {
      cases.forEach((c, i) => {
        c.d.classList.toggle('dodo', partis.has(i));
        c.d.classList.toggle('fini', finis.has(i));
      });
    },
  };
}
