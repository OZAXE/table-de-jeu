// Le Barman bavard : on joue à deux ou trois, en se parlant.
// En haut, la recette de mon voisin (il ne la voit pas) ; en bas, mes bouteilles.
// Je lui décris les siennes à voix haute, on me décrit les miennes. 5 cocktails de 3 bouteilles.
// Score = 10 par bonne bouteille, plus les secondes restantes quand les 15 sont servies.
// Le direct (`direct`) sert à suivre où en est le voisin ; sans lui, on tourne les pages à la main.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, etiquette, lampe, bois, ombre, poser, rond, IVOIRE, ENCRE, OR, ORANGE } from './dessin.js';
import { FORMES, TEINTES, SIGNES, flacon, ecrire, cadre } from './dessin_equipe.js';

const COCKTAILS = 5, DOSES = 3, TOUT = COCKTAILS * DOSES, BLOQUE = 2, AIDE = 12;

const bar = decor('barman bavard', (ctx, l, h) => {
  ctx.fillStyle = '#1f5f63'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k * 44 < l; k += 2) ctx.fillRect(k * 44, 0, 44, h);
  lampe(ctx, l, h, { x: 0.4, y: 0.3, force: 0.4 });
});

// L'étagère et les cocktails d'un joueur : la même chose sur tous les téléphones.
export function service(graine, joueur) {
  const rng = aleatoire(graine + (joueur + 1) * 7919);
  const toutes = [];
  for (const forme of FORMES) for (const teinte of Object.keys(TEINTES)) for (const signe of SIGNES) toutes.push({ forme, teinte, signe });
  const etagere = Array.from({ length: 9 }, () => toutes.splice(Math.floor(rng() * toutes.length), 1)[0]);
  const recette = [];
  while (recette.length < TOUT) { const b = Math.floor(rng() * 9); if (b !== recette[recette.length - 1]) recette.push(b); }
  return { etagere, recette };
}

export function jouer({ hote, graine, duree, groupe, direct, rapporter }) {
  const g = groupe || { moi: 0, noms: ['toi'], equipes: null, ensemble: [0] };
  const ronde = (g.equipes && g.equipes.find(e => e.includes(g.moi))) || g.ensemble || [g.moi];
  const place = Math.max(0, ronde.indexOf(g.moi));
  const eleve = ronde[(place + 1) % ronde.length], guide = ronde[(place + ronde.length - 1) % ronde.length];
  const mien = service(graine, g.moi), sien = service(graine, eleve);
  const nom = i => String(g.noms[i] || 'ton voisin').toUpperCase();

  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let servies = 0, score = 0, maintenant = 0, bloque = 0, erreur = -1, bravo = -9, depuis = 0, fini = false, complet = false;
  let page = 0, chez = null;            // chez : bouteilles servies par mon voisin (null : pas de nouvelles)
  const dire = (vite) => { if (direct) direct.envoyer({ k: servies }, vite); };
  if (direct) direct.sur((i, o) => {
    if (i !== eleve || !o || !Number.isFinite(o.k)) return;
    chez = Math.max(0, Math.min(TOUT, o.k)); page = Math.min(COCKTAILS - 1, Math.floor(chez / DOSES));
  });
  dire();

  const finir = () => { if (fini) return; fini = true; rapporter(score); };
  // Où tout se place : l'un sous l'autre, ou côte à côte sur un écran large.
  const plan = () => {
    const { l, h } = toile, haut = 60, large = l > h * 1.15;
    const f = large ? { x: 14, y: haut + 8, l: l / 2 - 22, h: h - haut - 24 } : { x: 12, y: haut, l: l - 24, h: Math.round((h - haut) * 0.4) };
    const e = large ? { x: l / 2 + 8, y: haut + 8, l: l / 2 - 22, h: h - haut - 24 } : { x: 12, y: f.y + f.h + 10, l: l - 24, h: h - f.y - f.h - 18 };
    const tete = Math.min(76, e.h * 0.2);
    return { f, e, tete, cl: e.l / 3, ch: (e.h - tete) / 3 };
  };
  const toucher = (ev) => {
    ev.preventDefault();
    if (fini) return;
    const p = point(canvas, ev), { f, e, tete, cl, ch } = plan();
    if (p.x >= f.x && p.x <= f.x + f.l && p.y >= f.y && p.y <= f.y + f.h) {   // tourner la page de la recette
      page = Math.max(0, Math.min(COCKTAILS - 1, page + (p.x > f.x + f.l / 2 ? 1 : -1)));
      return;
    }
    if (complet || maintenant < bloque || p.x < e.x || p.x > e.x + e.l || p.y < e.y + tete || p.y > e.y + e.h) return;
    const b = Math.min(2, Math.floor((p.x - e.x) / cl)) + 3 * Math.min(2, Math.floor((p.y - e.y - tete) / ch));
    if (b !== mien.recette[servies]) { erreur = b; bloque = maintenant + BLOQUE; return; }
    servies++; score = servies * 10; depuis = maintenant;
    if (servies % DOSES === 0) bravo = maintenant;
    if (servies === TOUT) { complet = true; score += Math.max(0, Math.floor(duree - maintenant)); }
    dire(true);
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    // Même servi, je reste : mon voisin a encore besoin de sa recette.
    if (t >= duree || (complet && (ronde.length < 2 || chez === TOUT))) finir();
    bar(ctx, l, h);
    const { f, e, tete, cl, ch } = plan();

    // --- La recette de mon voisin, sur une fiche ivoire.
    ctx.save(); ctx.shadowColor = 'rgba(12,5,2,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    cadre(ctx, f.x, f.y, f.l, f.h, 10); ctx.fillStyle = IVOIRE; ctx.fill(); ctx.restore();
    ctx.fillStyle = ORANGE; cadre(ctx, f.x, f.y, f.l, 38, 10); ctx.fill(); ctx.fillRect(f.x, f.y + 20, f.l, 18);
    ecrire(ctx, 'DIS À ' + nom(eleve), f.x + 14, f.y + 20, 27, IVOIRE, { cote: 'left', place: f.l - 130 });
    ecrire(ctx, 'COCKTAIL ' + (page + 1) + ' / ' + COCKTAILS, f.x + f.l - 12, f.y + 20, 21, IVOIRE, { cote: 'right' });
    if (chez === TOUT) ecrire(ctx, 'TOUT EST SERVI !', f.x + f.l / 2, f.y + 38 + (f.h - 38) / 2, 36, ENCRE, { place: f.l - 30 });
    else {
      const bh = Math.min(f.h - 78, f.l * 0.36), yb = f.y + 42 + (f.h - 66) / 2, pas = (f.l - 56) / 3;
      const encours = chez === null || Math.floor(chez / DOSES) !== page ? -1 : chez % DOSES;
      for (let k = 0; k < DOSES; k++) {
        const x = f.x + 28 + pas * (k + 0.5), faite = encours > k || (chez !== null && page < Math.floor(chez / DOSES));
        if (k === encours) { cadre(ctx, x - pas / 2 + 3, yb - bh / 2 - 6, pas - 6, bh + 34, 10); ctx.fillStyle = 'rgba(240,184,30,0.45)'; ctx.fill(); }
        poser(ctx, flacon(sien.etagere[sien.recette[page * DOSES + k]], bh), x, yb, { opacite: faite ? 0.25 : 1 });
        ecrire(ctx, faite ? 'SERVIE' : String(k + 1), x, yb + bh / 2 + 14, 20, ENCRE);
      }
      ctx.fillStyle = 'rgba(27,22,19,0.4)';
      for (const s of [-1, 1]) if (page + s >= 0 && page + s < COCKTAILS) { const x = s < 0 ? f.x + 10 : f.x + f.l - 10; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x - s * 11, yb - 12); ctx.lineTo(x - s * 11, yb + 12); ctx.closePath(); ctx.fill(); }
    }

    // --- Mes bouteilles, sur l'étagère.
    ecrire(ctx, 'ÉCOUTE ' + nom(guide), e.x + 4, e.y + tete * 0.34, Math.min(27, tete * 0.46), IVOIRE, { cote: 'left', place: e.l * 0.6 });
    ecrire(ctx, complet ? 'TOUT EST SERVI' : 'TON COCKTAIL ' + (Math.floor(servies / DOSES) + 1) + ' / ' + COCKTAILS, e.x + 4, e.y + tete * 0.76, Math.min(20, tete * 0.34), '#ffc894', { cote: 'left' });
    for (let k = 0; k < DOSES; k++) {   // les doses déjà versées
      const x = e.x + e.l - 18 - (DOSES - 1 - k) * 32, y = e.y + tete * 0.5, plein = complet || servies % DOSES > k;
      rond(ctx, x, y + 2, 13, 'rgba(18,6,2,0.45)'); rond(ctx, x, y, 13, IVOIRE);
      const b = complet ? servies - DOSES + k : servies - servies % DOSES + k;
      rond(ctx, x, y, 9.5, plein ? TEINTES[mien.etagere[mien.recette[b]].teinte][1] : '#17464a');
    }
    const bh = Math.min(ch * 0.84, cl * 1.15), aide = !complet && t - depuis > AIDE;
    for (let j = 0; j < 3; j++) bois(ctx, e.x, e.y + tete + (j + 1) * ch - 13, e.l, 12, { chant: 5 });
    mien.etagere.forEach((b, k) => {
      const x = e.x + (k % 3 + 0.5) * cl, bas = e.y + tete + (Math.floor(k / 3) + 1) * ch - 13;
      const faux = k === erreur && t < bloque, d = faux ? Math.sin(t * 60) * 5 * Math.max(0, bloque - t - 1.4) : 0;
      if (aide && k === mien.recette[servies]) { ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6); rond(ctx, x, bas - bh / 2, Math.min(cl, ch) * 0.5, OR); ctx.restore(); }
      ombre(ctx, x + 4, bas - 1, bh * 0.32, 5, 0.6);
      poser(ctx, flacon(b, bh), x + d, bas - bh * 0.49, { opacite: t < bloque && !faux ? 0.45 : 1 });
    });
    const xm = e.x + e.l / 2, ym = e.y + tete + (e.h - tete) / 2;
    if (fini) etiquette(ctx, servies + ' bouteille' + (servies > 1 ? 's' : '') + ' sur ' + TOUT, l / 2, h / 2, { taille: 40 });
    else if (complet) etiquette(ctx, 'Tout est servi !', xm, ym, { taille: 36, fond: OR, sous: ronde.length > 1 ? 'Continue de guider ' + (g.noms[eleve] || 'ton voisin') : '' });
    else if (t < bloque) etiquette(ctx, 'Mauvaise bouteille !', xm, ym, { taille: 34, fond: ORANGE });
    else if (t - bravo < 0.9) etiquette(ctx, 'Cocktail servi !', xm, ym, { taille: 36, fond: OR });
    entete(ctx, l, 'Le Barman bavard', servies + ' / ' + TOUT, duree - t, duree);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
