// Mémo-Cocktail : le barman montre une recette (une suite d'ingrédients),
// refais-la dans l'ordre. Chaque recette réussie en ajoute un. Une erreur et
// c'est fini. Score = longueur de la plus longue recette réussie.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, decor, entete, etiquette, lampe, ombre, poser } from './dessin.js';
import { cadre, ingredient } from './dessin3.js';

const INGREDIENTS = [
  { nom: 'citron', c: '#ffe95c', repos: '#7d6a1c' }, { nom: 'orange', c: '#ffa63c', repos: '#8a4a16' },
  { nom: 'cerise', c: '#ff5a72', repos: '#7a1c30' }, { nom: 'menthe', c: '#6fe08a', repos: '#1f5e38' },
];
const DEPART = 3, MONTRE = 0.55, PAUSE = 0.18;

const bacs = (l, h) => {
  const c = Math.min(l * 0.42, h * 0.22), x0 = l / 2 - c - 8, y0 = h * 0.42;
  return INGREDIENTS.map((_, k) => ({ x: x0 + (k % 2) * (c + 16), y: y0 + Math.floor(k / 2) * (c + 16), c }));
};

// Le plan de travail du barman : mur framboise, comptoir de bois où sont posés les quatre bacs.
const plan = decor('memo', (ctx, l, h) => {
  ctx.fillStyle = '#a5376a'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(80,14,48,0.28)';
  for (let y = 60, k = 0; y < h; y += 30, k++) for (let x = (k % 2) * 30; x < l + 20; x += 60) { ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 9, y); ctx.fill(); }
  bois(ctx, 0, h * 0.36, l, h * 0.64, { chant: 18 });
  lampe(ctx, l, h, { x: 0.42, y: 0.42, force: 0.34 });
  for (const z of bacs(l, h)) ombre(ctx, z.x + z.c / 2 + 5, z.y + z.c * 0.62, z.c * 0.68, z.c * 0.56, 0.5);
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const suite = Array.from({ length: 40 }, () => Math.floor(rng() * 4));
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let longueur = DEPART, reussi = 0, etape = 'montre', debut = 0.6, saisie = 0, maintenant = 0;
  let fini = false, allume = -1, allumeJusqua = 0, erreur = -1;

  const finir = () => { if (fini) return; fini = true; etape = 'fin'; rapporter(reussi); };
  const zones = () => bacs(toile.l, toile.h);
  const toucher = (e) => {
    e.preventDefault();
    if (etape !== 'saisie') return;
    const p = point(canvas, e);
    const k = zones().findIndex(z => p.x >= z.x && p.x <= z.x + z.c && p.y >= z.y && p.y <= z.y + z.c);
    if (k < 0) return;
    allume = k; allumeJusqua = maintenant + 0.2;
    if (k !== suite[saisie]) { erreur = saisie; finir(); return; }
    saisie++;
    if (saisie >= longueur) {
      reussi = longueur; longueur++; saisie = 0;
      etape = 'bravo'; debut = maintenant;
    }
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    if (etape === 'bravo' && t - debut > 0.7) { etape = 'montre'; debut = t; }
    let montre = -1;
    if (etape === 'montre') {
      const u = t - debut, pas = MONTRE + PAUSE, k = Math.floor(u / pas);
      if (u < 0) montre = -1;
      else if (k >= longueur) { etape = 'saisie'; saisie = 0; }
      else if (u - k * pas < MONTRE) montre = suite[k];
    }
    plan(ctx, l, h);
    zones().forEach((z, k) => {
      const actif = k === montre || (k === allume && t < allumeJusqua), I = INGREDIENTS[k], r = z.c * 0.16, bas = actif ? 3 : 0;
      cadre(ctx, z.x, z.y + 8, z.c, z.c, r); ctx.fillStyle = '#5a2c10'; ctx.fill();
      cadre(ctx, z.x, z.y + bas, z.c, z.c, r); ctx.fillStyle = '#fbf3e2'; ctx.fill();
      cadre(ctx, z.x + 8, z.y + 8 + bas, z.c - 16, z.c - 16, r * 0.8); ctx.fillStyle = actif ? I.c : I.repos; ctx.fill();
      if (actif) { ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      const g = z.c * 0.72;
      poser(ctx, ingredient(I.nom, g), z.x + z.c / 2, z.y + z.c / 2 + bas, { echelle: actif ? 1.12 : 0.88, opacite: actif || etape === 'saisie' ? 1 : 0.72 });
    });
    // La recette : un rond par ingrédient à refaire ; après une erreur, la bonne suite.
    const yt = h * 0.2, y = etape === 'fin' ? Math.max(188, h * 0.31) : h * 0.31, pas = Math.min(38, (l - 30) / longueur);
    for (let k = 0; k < longueur; k++) {
      const x = l / 2 + (k - (longueur - 1) / 2) * pas, r = pas * 0.42, fait = etape === 'fin' || etape === 'bravo' || k < saisie;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = etape === 'fin' && k === erreur ? '#ff5433' : fait && etape !== 'bravo' ? '#fbf3e2' : etape === 'bravo' ? '#f0b81e' : 'rgba(50,8,30,0.6)'; ctx.fill();
      if (etape === 'fin' || (etape === 'saisie' && k < saisie)) poser(ctx, ingredient(INGREDIENTS[suite[k]].nom, 34), x, y, { echelle: pas * 0.72 / 34 });
    }
    if (etape === 'montre') etiquette(ctx, 'Regarde la recette', l / 2, yt);
    else if (etape === 'saisie') etiquette(ctx, 'À toi : ' + saisie + ' / ' + longueur, l / 2, yt, { taille: 36, fond: '#f0b81e' });
    else if (etape === 'bravo') etiquette(ctx, 'Bravo !', l / 2, yt, { taille: 40, fond: '#f0b81e', sous: 'Un ingrédient de plus' });
    else etiquette(ctx, reussi ? 'Recette de ' + reussi : 'Aucune recette', l / 2, Math.max(yt, 118), { taille: 44, fond: erreur >= 0 ? '#ff5433' : '#f0b81e', sous: erreur >= 0 ? 'Raté ! Il fallait :' : 'Temps écoulé' });
    entete(ctx, l, 'Mémo-Cocktail', reussi ? 'Recette de ' + reussi : '', duree - t, duree);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
