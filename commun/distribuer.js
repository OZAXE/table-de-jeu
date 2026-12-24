// Donner ses gorgées depuis son téléphone : une tuile par joueur, chaque
// touche donne une gorgée. Commun à Qui de nous ? et au Juste Pinte.
//
//   bloc = blocDistribution({
//     nb: 3,                       // gorgées à donner, toutes
//     joueurs: [{ index, nom, couleur }],   // ceux qui peuvent en recevoir
//     choix,                       // tableau gardé par la page (survit à un panneau reconstruit)
//     bouton, rangee,              // fabriques de la page
//     donner: (pour) => {},        // pour = [2, 2, 5] : deux au joueur 2, une au joueur 5
//   });
const STYLE = `
.don-titre { font-size: 15px; font-weight: 700; color: var(--texte); margin: 8px 0 6px; }
.don-joueurs { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 6px; margin-bottom: 8px; }
.don-tuile {
  pointer-events: auto; cursor: pointer; position: relative; display: flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 40px; padding: 4px 8px; box-sizing: border-box; border-radius: 14px; border: 1px solid var(--bord);
  background: rgba(255, 255, 255, 0.05); color: var(--texte); font-size: 14px; font-weight: 700;
  user-select: none; -webkit-user-select: none; touch-action: manipulation;
}
.don-tuile .pastille { width: 11px; height: 11px; border-radius: 50%; flex: 0 0 auto; }
.don-tuile .nom { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.don-tuile .n { flex: 0 0 auto; color: var(--accent); }
.don-tuile.choisi { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 22%, transparent); }
`;
let stylePose = false;

const gorgees = n => n + ' gorgée' + (n > 1 ? 's' : '');

export function blocDistribution({ nb, joueurs, choix, bouton, rangee, donner }) {
  if (!stylePose) {
    const s = document.createElement('style');
    s.textContent = STYLE;
    document.head.appendChild(s);
    stylePose = true;
  }
  // Un joueur parti entre-temps ne peut plus rien recevoir.
  for (let k = choix.length - 1; k >= 0; k--) if (!joueurs.some(j => j.index === choix[k])) choix.splice(k, 1);

  const d = document.createElement('div');
  d.className = 'don';
  const titre = document.createElement('div');
  titre.className = 'don-titre';
  const grille = document.createElement('div');
  grille.className = 'don-joueurs';
  const valider = bouton('Donner', '', () => donner(choix.slice()));
  const maj = () => {
    const reste = nb - choix.length;
    titre.textContent = reste ? '🍺 Encore ' + gorgees(reste) + ' à donner : touche un prénom' : '🍺 ' + gorgees(nb) + ' : c’est bon ?';
    valider.disabled = reste > 0;
    grille.querySelectorAll('.don-tuile').forEach(t => {
      const n = choix.filter(i => String(i) === t.dataset.joueur).length;
      t.classList.toggle('choisi', n > 0);
      t.querySelector('.n').textContent = n ? '×' + n : '';
    });
  };
  joueurs.forEach(j => {
    const t = document.createElement('div');
    t.className = 'don-tuile';
    t.setAttribute('role', 'button');
    t.dataset.joueur = String(j.index);
    const p = document.createElement('span');
    p.className = 'pastille';
    p.style.background = j.couleur;
    const nom = document.createElement('span');
    nom.className = 'nom';
    nom.textContent = j.nom;
    const n = document.createElement('span');
    n.className = 'n';
    t.append(p, nom, n);
    // Tout est déjà donné : la plus ancienne gorgée change de main.
    t.addEventListener('click', () => { if (choix.length >= nb) choix.shift(); choix.push(j.index); maj(); });
    grille.appendChild(t);
  });
  const r = rangee();
  r.appendChild(valider);
  d.append(titre, grille, r);
  maj();
  return d;
}

// « Bob 2, Chloé 1 »
export function texteDistribution(pour, nomDe) {
  return [...new Set(pour)].map(i => nomDe(i) + ' ' + pour.filter(x => x === i).length).join(', ');
}
