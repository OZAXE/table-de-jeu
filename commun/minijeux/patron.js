// Le Patron : un joueur seul contre tous les autres.
// Les voleurs gardent le doigt appuyé pour siphonner le fût (plus on tient, plus ça coule vite) et lâchent
// dès que le Patron bouge. Le Patron choisit quand se retourner, ou fait semblant.
// Chaque téléphone de voleur juge lui-même s'il est pris, avec le même délai pour lâcher : le wifi n'avantage personne.
// Score d'un voleur = son butin, de 0 à 100 ; celui du Patron = 10 par voleur pris. Le serveur compare le butin
// moyen à l'objectif. Sans nouvelles du Patron (`direct` absent, joueur parti), il se retourne tout seul.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, etiquette, lampe, bois, ombre, poser, envol, IVOIRE, ENCRE, OR, ORANGE } from './dessin.js';
import { tonneau } from './dessin1.js';
import { patron, pion, ecrire, cadre } from './dessin_equipe.js';

const PREP = 2.5, ALERTE = 0.5, REGARD = 1.3, REPOS = 1.4, REPOS_FEINTE = 0.7;
const DEBIT = 1.2, ELAN = 1.8, ELAN_MAX = 2.2, AMENDE = 12, PRIS = 1.5, ENDORMI = 6;

const cave = decor('patron', (ctx, l, h) => {
  ctx.fillStyle = '#7a2f3a'; ctx.fillRect(0, 0, l, h);
  ctx.fillStyle = 'rgba(255,220,170,0.07)'; for (let k = 0; k * 52 < l; k += 2) ctx.fillRect(k * 52, 0, 52, h);
  lampe(ctx, l, h, { x: 0.4, y: 0.24, force: 0.46, bords: 'rgba(28,6,10,0.7)' });
});

export function jouer({ hote, graine, duree, groupe, direct, rapporter }) {
  const g = groupe || { moi: 1, noms: ['le Patron', 'toi'], couleurs: ['#e2483a', '#2f7fe0'], equipes: [[0], [1]], objectif: 42 };
  const chef = g.equipes[0][0], voleurs = g.equipes[1], jeSuisChef = g.moi === chef;
  const objectif = g.objectif || 42;
  const fin = Math.max(PREP + 1, duree - 1);
  const rng = aleatoire(graine);
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const infos = {}, doigts = new Set(), vols = [];
  let maintenant = 0, fini = false;
  // Le Patron : le numéro de son dernier mouvement, quand il a commencé (à ma montre), et si c'est une feinte.
  let mouvement = 0, debut = -99, feinte = false;
  let attente = 2 + rng() * 2, entendu = 0;   // entendu : dernières nouvelles du Patron
  // Moi, voleur.
  let butin = 0, tenu = 0, bloque = 0, pris = 0;

  const bouger = (faux) => { mouvement++; debut = maintenant; feinte = faux; if (direct) direct.envoyer({ n: mouvement, f: faux ? 1 : 0 }, true); };
  if (direct) direct.sur((i, o) => {
    if (!o) return;
    if (i === chef && !jeSuisChef && Number.isFinite(o.n)) {
      if (o.n <= mouvement) return;
      // Un premier message très en retard (page rechargée) ne doit pas surprendre : il part de maintenant.
      entendu = maintenant; mouvement = o.n; feinte = !!o.f; debut = maintenant;
    } else if (voleurs.includes(i) && Number.isFinite(o.b)) {
      const avant = infos[i];
      infos[i] = { b: Math.max(0, Math.min(100, o.b)), p: o.p || 0, t: !!o.t };
      if (avant && infos[i].p > avant.p) infos[i].vu = maintenant; else if (avant) infos[i].vu = avant.vu;
    }
  });
  const pose = () => {
    const u = maintenant - debut;
    if (u < 0) return 'dos';
    if (u < ALERTE) return 'profil';
    if (!feinte && u < ALERTE + REGARD) return 'face';
    return 'dos';
  };
  const pret = () => maintenant >= PREP && maintenant < fin && maintenant - debut > (feinte ? ALERTE + REPOS_FEINTE : ALERTE + REGARD + REPOS);
  const captures = () => voleurs.reduce((s, i) => s + ((infos[i] || {}).p || 0), 0);
  const finir = () => {
    if (fini) return; fini = true;
    if (!jeSuisChef && direct) direct.envoyer({ b: Math.round(butin), p: pris, t: 0 }, true);
    rapporter(jeSuisChef ? Math.min(100, captures() * 10) : Math.round(butin));
  };
  const boutons = () => { const { l, h } = toile, bh = Math.min(96, h * 0.15), y = h - bh - 18, m = Math.min(l, 620), x = (l - m) / 2; return { y, h: bh, vrai: { x: x + 12, l: m * 0.56 - 16 }, faux: { x: x + m * 0.56 + 4, l: m * 0.44 - 16 } }; };
  const appuyer = (e) => {
    e.preventDefault();
    if (fini) return;
    if (!jeSuisChef) { doigts.add(e.pointerId); return; }
    const p = point(canvas, e), b = boutons();
    if (!pret() || p.y < b.y - 8) return;
    if (p.x >= b.vrai.x && p.x <= b.vrai.x + b.vrai.l) bouger(false);
    else if (p.x >= b.faux.x && p.x <= b.faux.x + b.faux.l) bouger(true);
  };
  const lever = (e) => { doigts.delete(e.pointerId); };
  canvas.addEventListener('pointerdown', appuyer);
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, lever);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= fin) finir();
    // Le Patron s'endort : il se retourne tout seul. Plus de nouvelles de lui : chaque voleur le fait vivre chez lui.
    if (!fini && pret()) {
      const calme = t - Math.max(PREP, debut + ALERTE + (feinte ? 0 : REGARD));
      if (jeSuisChef) { if (calme > ENDORMI) bouger(false); }
      else if ((!direct || t - entendu > ENDORMI + 5) && calme > REPOS + attente) { attente = rng() * 2.4; debut = t; feinte = rng() < 0.3; }
    }
    const etat = pose(), tient = doigts.size > 0;
    if (!jeSuisChef && !fini && t >= PREP) {
      if (tient && t >= bloque) {
        if (etat === 'face') {
          const perdu = Math.min(butin, AMENDE);
          butin -= perdu; pris++; tenu = 0; bloque = debut + ALERTE + REGARD + PRIS; doigts.clear();
          vols.push({ texte: 'PRIS !', bon: false, t });
          if (direct) direct.envoyer({ b: Math.round(butin), p: pris, t: 0 }, true);
        } else { tenu = Math.min(ELAN_MAX, tenu + dt); butin = Math.min(100, butin + (DEBIT + ELAN * tenu) * dt); }
      } else tenu = 0;
      if (direct && !fini) direct.envoyer({ b: Math.round(butin), p: pris, t: tient && t >= bloque ? 1 : 0 });
    }

    // --- Le décor : le Patron derrière son comptoir, le fût à côté.
    cave(ctx, l, h);
    const yc = h * 0.47, hp = Math.min(h * 0.36, l * 0.62), xp = l * 0.42;
    if (etat === 'face') { const c = ctx.createLinearGradient(0, yc - hp * 0.6, 0, h); c.addColorStop(0, 'rgba(255,226,120,0.6)'); c.addColorStop(1, 'rgba(255,120,60,0.12)'); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(xp - 14, yc - hp * 0.68); ctx.lineTo(xp + 14, yc - hp * 0.68); ctx.lineTo(l * 1.25, h); ctx.lineTo(-l * 0.25, h); ctx.fill(); }
    poser(ctx, patron(etat, hp), xp + (etat === 'profil' ? Math.sin(t * 50) * 1.5 : 0), yc - hp * 0.46);
    const lt = Math.min(l * 0.24, hp * 0.52), xt = Math.min(l * 0.82, xp + hp * 0.85);
    poser(ctx, tonneau(lt), xt, yc - lt * 0.58);
    ombre(ctx, l / 2, yc + 34, l * 0.6, 16, 0.5);
    bois(ctx, 0, yc, l, 30, { chant: 9 });

    // --- Le butin de l'équipe : une jauge, avec le trait de l'objectif.
    const connus = voleurs.map(i => i === g.moi ? butin : (infos[i] || {}).b).filter(v => v !== undefined);
    const moyen = connus.length ? connus.reduce((a, b) => a + b, 0) / connus.length : 0;
    const yj = yc + 48, lj = Math.min(l - 28, 560), xj = (l - lj) / 2, u = Math.min(1, moyen / objectif);
    cadre(ctx, xj, yj, lj, 30, 8); ctx.fillStyle = '#2c1216'; ctx.fill();
    if (u > 0.03) { cadre(ctx, xj + 3, yj + 3, (lj - 6) * u, 24, 6); ctx.fillStyle = u >= 1 ? ORANGE : OR; ctx.fill(); }
    ecrire(ctx, u >= 1 ? 'FÛT VIDÉ : LES VOLEURS MÈNENT' : 'FÛT SIPHONNÉ À ' + Math.round(u * 100) + ' %', l / 2, yj + 16, 21, u > 0.55 ? ENCRE : IVOIRE, { place: lj - 20 });

    // --- Les voleurs, cachés sous le comptoir.
    const b = boutons(), y0 = yj + 38, bas = jeSuisChef ? b.y - 8 : h - Math.min(110, h * 0.17), place = bas - y0;
    const rangs = voleurs.length > 4 && l < 560 ? 2 : 1, parRang = Math.ceil(voleurs.length / rangs), ech = Math.max(0.42, Math.min(1, (place / rangs - 24) / 84));
    voleurs.forEach((i, k) => {
      const r = Math.floor(k / parRang), nb = r === rangs - 1 ? voleurs.length - parRang * r : parRang;
      const x = l / 2 + (k % parRang - (nb - 1) / 2) * Math.min(110, l / nb), y = y0 + place / rangs * (r + 0.5) - 8;
      const info = i === g.moi ? { b: butin, t: tient && t >= bloque, vu: bloque > t ? t : -9 } : infos[i] || {};
      const puni = t - (info.vu === undefined ? -9 : info.vu) < 1.4;
      ombre(ctx, x + 4, y + 34 * ech, 30 * ech, 8 * ech, 0.5);
      poser(ctx, pion(g.couleurs[i] || '#2f7fe0', 26, puni ? 'pris' : 'content'), x + (puni ? Math.sin(t * 40) * 3 : 0), y + (info.t ? Math.sin(t * 22) * 1.5 : 0), { echelle: ech });
      if (info.t && !puni) { ctx.strokeStyle = OR; ctx.lineWidth = 4 * ech; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 14 * ech, y - 2); ctx.quadraticCurveTo(x + 40 * ech, y - 26 * ech, x + 30 * ech, y - 46 * ech); ctx.stroke(); }
      ecrire(ctx, (i === g.moi ? 'TOI' : g.noms[i] || '') + (info.b === undefined ? '' : ' · ' + Math.round(info.b)), x, y + 34 * ech + 12, 19, puni ? '#ff8a70' : IVOIRE, { place: Math.min(106, l / nb - 6) });
    });

    // --- En bas : mes boutons, ou ma consigne.
    if (jeSuisChef) {
      const ok = pret() && !fini;
      for (const [z, texte, sous, fond] of [[b.vrai, 'ME RETOURNER', 'Je les attrape', ORANGE], [b.faux, 'FAIRE SEMBLANT', 'Je leur fais peur', OR]]) {
        cadre(ctx, z.x, b.y + 5, z.l, b.h, 12); ctx.fillStyle = 'rgba(18,6,2,0.55)'; ctx.fill();
        cadre(ctx, z.x, b.y + (ok ? 0 : 4), z.l, b.h, 12); ctx.fillStyle = ok ? fond : '#8d7468'; ctx.fill();
        ecrire(ctx, texte, z.x + z.l / 2, b.y + b.h * 0.4, 30, ENCRE, { place: z.l - 16 }); ecrire(ctx, sous, z.x + z.l / 2, b.y + b.h * 0.74, 19, ENCRE, { place: z.l - 16 });
      }
    } else if (!fini && t >= PREP) {
      const y = h - Math.min(56, h * 0.09);
      if (t < bloque) etiquette(ctx, 'Pris ! Attends un peu', l / 2, y, { taille: 32, fond: ORANGE });
      else if (etat !== 'dos') etiquette(ctx, 'LÂCHE !', l / 2, y, { taille: 44, fond: ORANGE });
      else etiquette(ctx, tient ? 'Ça coule...' : 'Garde le doigt appuyé', l / 2, y, { taille: 32, fond: tient ? OR : IVOIRE });
    }
    for (const v of vols) if (t - v.t < 1.1) envol(ctx, v.texte, l / 2, yj + 90 - (t - v.t) * 40, v.bon);
    const yh = Math.max(84, h * 0.13);
    if (fini) etiquette(ctx, moyen >= objectif ? 'Les voleurs l’emportent !' : 'Le Patron a sauvé son fût !', l / 2, yh, { taille: 34 });
    else if (t < PREP) etiquette(ctx, jeSuisChef ? 'Tu es le Patron !' : (g.noms[chef] || 'L’autre') + ' est le Patron', l / 2, yh, { taille: 36, sous: jeSuisChef ? 'Protège ton fût' : 'Siphonne son fût sans te faire voir' });
    entete(ctx, l, 'Le Patron', jeSuisChef ? captures() + ' pris' : 'Butin ' + Math.round(butin), fin - t, fin);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', appuyer); for (const n of ['pointerup', 'pointercancel']) window.removeEventListener(n, lever); toile.liberer(); finir(); } };
}
