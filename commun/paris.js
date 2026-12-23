// Le pari des éliminés (BeerBattle, Cal 12) : un joueur sorti mise sur le prochain
// à sortir. Les règles sont au serveur (paris.py) ; ici, le panneau et les textes.

// Ajoute au panneau d'un éliminé le choix du pari, ou le pari déjà posé.
// ui : { aide, bouton } de la page ; miser(cible) envoie le pari.
export function blocPari(p, { paris, moi, noms, vivants, ui, miser }) {
  if (!paris) return;        // serveur pas encore à jour
  const choix = paris[moi];
  if (choix !== undefined) {
    p.appendChild(ui.aide('Ton pari : ' + noms[choix] + ' sort en prochain. Juste, tu donnes une gorgée ; faux, tu la bois.'));
    return;
  }
  p.appendChild(ui.aide('Qui sort en prochain ? Si tu as raison, tu donnes une gorgée. Sinon, tu la bois.'));
  const r = document.createElement('div');
  r.className = 'rangee';
  noms.forEach((nom, i) => {
    if (!vivants[i]) return;
    r.appendChild(ui.bouton(nom, '', () => {
      r.querySelectorAll('button').forEach(b => { b.disabled = true; });
      miser(i);
    }));
  });
  p.appendChild(r);
}

// « Max mise sur Tom » pour les paris qui viennent d'être posés, ou '' s'il n'y en a pas.
export function nouveauxParis(avant, paris, noms) {
  return Object.keys(paris).filter(i => !avant || avant[i] === undefined)
    .map(i => noms[i] + ' mise sur ' + noms[paris[i]]).join(' · ');
}

const liste = (noms) => (noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0]);

// Le résultat des paris, vu par `moi` : { gros, petit, gagne } (gagne : null si je n'avais pas misé).
export function textePari({ gagnants, perdants }, moi, noms) {
  const autres = (l) => l.filter(i => i !== moi).map(i => noms[i]);
  const g = autres(gagnants), d = autres(perdants), morceaux = [];
  const gagne = gagnants.includes(moi) ? true : perdants.includes(moi) ? false : null;
  if (gagne === true) morceaux.push('donne une gorgée à qui tu veux');
  if (gagne === false) morceaux.push('bois une gorgée');
  if (g.length) morceaux.push(liste(g) + (g.length > 1 ? ' donnent' : ' donne') + ' une gorgée');
  if (d.length) morceaux.push(liste(d) + (d.length > 1 ? ' boivent' : ' boit') + ' une gorgée');
  const petit = morceaux.join(' · ');
  return { gros: gagne === null ? 'Paris' : gagne ? 'Pari gagné\u00a0!' : 'Pari perdu', petit: petit.charAt(0).toUpperCase() + petit.slice(1), gagne };
}
