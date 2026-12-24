// Bonneteau : une capsule d'or sous un des trois gobelets retournés. Les gobelets
// se mélangent, de plus en plus vite. Touche le bon ! 5 manches.
// Quand deux gobelets s'échangent, l'un passe devant et l'autre derrière : on peut les suivre de l'oeil.
// Score = bonnes réponses × 10 (le mélange est le même pour tout le monde).
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { capsule, decor, entete, etiquette, gobelet, lampe, ombre, poser, rond } from './dessin.js';

const MANCHES = 5;

// Une table de jeu vue d'un peu haut : tapis vert, liseré ivoire, chant de bois épais.
const table = decor('bonneteau', (ctx, l, h) => {
  ctx.fillStyle = '#3a1712'; ctx.fillRect(0, 0, l, h);
  const cx = l / 2, cy = h * 0.52, rx = Math.max(l * 0.62, 300), ry = h * 0.37;
  const ovale = (kx, ky, dy, c) => { ctx.beginPath(); ctx.ellipse(cx, cy + dy, rx + kx, ry + ky, 0, 0, 7); ctx.fillStyle = c; ctx.fill(); };
  ombre(ctx, cx, cy + 46, rx * 1.3, ry * 1.2, 0.7);
  ovale(26, 26, 22, '#4a200c'); ovale(26, 26, 0, '#b8692f'); ovale(17, 17, -2, '#d58a48'); ovale(6, 6, 0, '#6b3214');
  ovale(0, 0, 0, '#2f8a55');
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(251,243,226,0.75)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx - 26, ry - 26, 0, 0, 7); ctx.stroke();
  lampe(ctx, l, h, { x: 0.4, y: 0.4, force: 0.36 });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const manches = Array.from({ length: MANCHES }, (_, m) => ({
    depart: Math.floor(rng() * 3),
    echanges: Array.from({ length: 4 + m * 2 }, () => { const a = Math.floor(rng() * 3); return [a, (a + 1 + Math.floor(rng() * 2)) % 3]; }),
    pas: Math.max(0.22, 0.5 - m * 0.06),
  }));
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let m = 0, etape = 'montre', debut = 0.3, bons = 0, choisi = -1, maintenant = 0, fini = false;
  const trouvees = [];
  // place[k] = position (0..2) du gobelet k ; capsule sous le gobelet `depart`.
  let place = [0, 1, 2], fait = 0;

  const finir = () => { if (fini) return; fini = true; etape = 'fin'; rapporter(bons * 10); };
  const xPos = (p) => toile.l / 2 + (p - 1) * Math.min(120, toile.l * 0.3);
  const yVerres = () => toile.h * 0.5;
  const toucher = (e) => {
    e.preventDefault();
    if (etape !== 'choix') return;
    const p = point(canvas, e);
    const pos = [0, 1, 2].find(q => Math.abs(p.x - xPos(q)) < 50 && Math.abs(p.y - yVerres()) < 80);
    if (pos === undefined) return;
    choisi = place.indexOf(pos);
    trouvees.push(choisi === manches[m].depart);
    if (choisi === manches[m].depart) bons++;
    etape = 'revele'; debut = maintenant;
  };
  canvas.addEventListener('pointerdown', toucher);

  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    const M = manches[Math.min(m, MANCHES - 1)];
    // Positions animées pendant le mélange.
    let anim = place.map(p => xPos(p)), leve = 0;
    const profondeur = [0, 0, 0];   // 1 : passe devant, -1 : passe derrière
    if (etape === 'montre') { leve = Math.min(1, (t - debut) / 0.3) * (t - debut < 1.2 ? 1 : Math.max(0, 1 - (t - debut - 1.2) / 0.3)); if (t - debut > 1.6) { etape = 'melange'; debut = t; } }
    if (etape === 'melange') {
      const k = Math.floor((t - debut) / M.pas);
      // Applique les échanges déjà terminés.
      while (fait < Math.min(k, M.echanges.length)) { const [x, y] = M.echanges[fait]; place = place.map(p => p === x ? y : p === y ? x : p); fait++; }
      anim = place.map(p => xPos(p));
      if (k >= M.echanges.length) etape = 'choix';
      else {
        // Les gobelets en positions a et b s'échangent.
        const u = (t - debut) / M.pas - k, w = u * u * (3 - 2 * u), [a, b] = M.echanges[k];
        place.forEach((p, v) => { if (p === a || p === b) anim[v] = xPos(p) + (xPos(p === a ? b : a) - xPos(p)) * w; profondeur[v] = Math.sin(u * Math.PI) * (p === a ? 1 : -1); });
      }
    }
    if (etape === 'revele') { leve = 1; if (t - debut > 1.3) { m++; if (m >= MANCHES) finir(); else { etape = 'montre'; debut = t; place = [0, 1, 2]; fait = 0; } } }

    table(ctx, l, h);
    entete(ctx, l, 'Bonneteau', 'Manche ' + Math.min(m + 1, MANCHES) + ' / ' + MANCHES, duree - t, duree);
    const y = yVerres(), g = Math.min(96, l * 0.235);
    const montre = etape === 'montre' || etape === 'revele';
    // Du plus loin au plus proche : celui qui passe devant est dessiné en dernier.
    const ordre = [0, 1, 2].sort((a, b) => profondeur[a] - profondeur[b]);
    for (const v of ordre) {
      const dy = montre && (etape === 'montre' || v === choisi || v === M.depart) ? -leve * g * 0.95 : 0;
      const p = profondeur[v], pied = y + g * 0.55 + p * g * 0.42;
      ombre(ctx, anim[v] + 8, pied - 2, g * 0.8, g * 0.27, dy ? 0.32 : 0.6);
      if (montre && v === M.depart) poser(ctx, capsule(), anim[v], pied - g * 0.14, { echelle: g / 96 });
      poser(ctx, gobelet(g), anim[v], pied - g * 0.58 + dy, { echelle: 1 + p * 0.09, angle: etape === 'melange' ? p * 0.05 : 0 });
    }
    // Les manches : une pastille par manche, dorée si elle est trouvée.
    for (let k = 0; k < MANCHES; k++) {
      const px = l / 2 + (k - 2) * 30, py = h * 0.78;
      rond(ctx, px, py + 1.5, 10, 'rgba(18,6,2,0.45)');
      rond(ctx, px, py, 10, '#fbf3e2');
      rond(ctx, px, py, 7.5, k < trouvees.length ? (trouvees[k] ? '#f0b81e' : '#cf3f2c') : '#24563a');
    }
    const yt = Math.max(96, h * 0.2);
    if (fini) etiquette(ctx, bons + ' / ' + MANCHES + ' trouvées', l / 2, yt, { taille: 42 });
    else if (etape === 'montre') etiquette(ctx, 'Regarde bien la capsule', l / 2, yt);
    else if (etape === 'choix') etiquette(ctx, 'Où est la capsule ?', l / 2, yt, { taille: 36, fond: '#f0b81e' });
    else if (etape === 'revele') etiquette(ctx, choisi === M.depart ? 'Bien vu !' : 'Raté !', l / 2, yt, { taille: 40, fond: choisi === M.depart ? '#f0b81e' : '#ff5433' });
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', toucher); toile.liberer(); finir(); } };
}
