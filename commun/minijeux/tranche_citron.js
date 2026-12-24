// Tranche-Citron : citrons, oranges et pastèques (+2) sautent à l'écran, tranche-les d'un coup
// de doigt. Pas les bouteilles ! (-5 et 1 gorgée, 2 au plus). Score = points.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { bois, bouteille, decor, entete, envol, etiquette, fruit, jus, lampe, moitie, poser, rayon, rond } from './dessin.js';

const FRUITS = [{ nom: 'citron', pts: 1 }, { nom: 'orange', pts: 1 }, { nom: 'pasteque', pts: 2 }, { nom: 'bouteille', pts: -5 }];

// Le fond du bar : mur turquoise, deux étagères de bouteilles dans l'ombre, comptoir en bas.
const bar = decor('tranche', (ctx, l, h) => {
  ctx.fillStyle = '#1f7f86'; ctx.fillRect(0, 0, l, h);
  for (const u of [0.36, 0.66]) {
    const y = h * u, teintes = ['#17666d', '#1a7077', '#145a62'];
    for (let k = 0, x = 6; x < l; k++) {
      const lg = 20 + (k * 7) % 13, ht = 56 + (k * 29) % 34;
      ctx.fillStyle = teintes[k % 3];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - ht * 0.6); ctx.quadraticCurveTo(x, y - ht * 0.75, x + lg * 0.33, y - ht * 0.8); ctx.lineTo(x + lg * 0.33, y - ht); ctx.lineTo(x + lg * 0.67, y - ht); ctx.lineTo(x + lg * 0.67, y - ht * 0.8); ctx.quadraticCurveTo(x + lg, y - ht * 0.75, x + lg, y - ht * 0.6); ctx.lineTo(x + lg, y); ctx.fill();
      x += lg + 9 + (k * 5) % 8;
    }
    ctx.fillStyle = '#12525a'; ctx.fillRect(0, y, l, 11); ctx.fillStyle = '#2b959c'; ctx.fillRect(0, y, l, 4);
  }
  lampe(ctx, l, h, { x: 0.38, y: 0.3, force: 0.4, bords: 'rgba(6,24,30,0.6)' });
  bois(ctx, 0, h - 58, l, 58, { chant: 16 });
});

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const lancers = [];
  for (let t = 0.6; t < duree - 1.2; t += 0.35 + rng() * 0.45) {
    const r = rng();
    const f = r < 0.4 ? FRUITS[0] : r < 0.72 ? FRUITS[1] : r < 0.85 ? FRUITS[2] : FRUITS[3];
    const x = 0.15 + rng() * 0.7;
    let vx = (rng() - 0.5) * 0.35;
    if (Math.abs(x + vx * 1.7 - 0.5) > 0.4) vx = -vx;   // il retombe toujours dans l'écran
    lancers.push({ t, x, vx, vy: 1.15 + rng() * 0.35, f, coupe: false });
  }
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  let points = 0, bouteilles = 0, maintenant = 0, fini = false, trace = [], appui = false;
  let dernier = null, rougeJusqua = 0;
  const eclats = [], morceaux = [], gouttes = [];
  const VIE_LAME = 0.16;
  const G = 1.4;   // gravité, en hauteurs d'écran / s²

  const ou = (o, t) => {
    const u = t - o.t;
    return { x: (o.x + o.vx * u) * toile.l, y: toile.h - (o.vy * u - G * u * u / 2) * toile.h };
  };
  const finir = () => { if (fini) return; fini = true; rapporter(Math.max(0, points), { gorgees: Math.min(2, bouteilles) }); };
  // La lame va de `avant` à `p` : un geste rapide ne saute pas par-dessus un fruit.
  const couper = (p, avant = p) => {
    if (fini) return;
    for (const o of lancers) {
      if (o.coupe || maintenant < o.t) continue;
      const q = ou(o, maintenant), dx = p.x - avant.x, dy = p.y - avant.y, d2 = dx * dx + dy * dy;
      const u = d2 ? Math.max(0, Math.min(1, ((q.x - avant.x) * dx + (q.y - avant.y) * dy) / d2)) : 0;
      if (Math.hypot(q.x - avant.x - dx * u, q.y - avant.y - dy * u) >= 34) continue;
      o.coupe = true;
      points += o.f.pts;
      const bon = o.f.pts > 0;
      if (!bon) { bouteilles++; rougeJusqua = maintenant + 0.35; }
      eclats.push({ x: q.x, y: q.y, txt: (bon ? '+' : '') + o.f.pts, v: 0.8, bon });
      const angle = d2 ? Math.atan2(dy, dx) : -0.5, vy = (-o.vy + G * (maintenant - o.t)) * toile.h;
      // Deux moitiés qui s'écartent, ou des éclats de verre ; et des gouttes.
      if (bon) for (const c of [1, -1]) morceaux.push({ nom: o.f.nom, x: q.x, y: q.y, a: angle + (c < 0 ? Math.PI : 0), va: c * 2.4, vx: o.vx * toile.l - Math.sin(angle) * 110 * c, vy: Math.min(60, vy) + Math.cos(angle) * 110 * c });
      const couleur = bon ? jus(o.f.nom) : null;
      for (let k = 0; k < (bon ? 9 : 16); k++) {
        const a = Math.random() * 6.28, f = 90 + Math.random() * 260;
        gouttes.push({ x: q.x, y: q.y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 90, r: 2 + Math.random() * 4.5, v: 0.6, c: couleur || (k % 2 ? '#4fb873' : '#f0b81e') });
      }
    }
  };
  const bas = (e) => { e.preventDefault(); appui = true; const p = point(canvas, e); trace = [{ ...p, v: VIE_LAME }]; dernier = p; couper(p); };
  const bouge = (e) => { if (!appui || fini) return; const p = point(canvas, e); trace.push({ ...p, v: VIE_LAME }); couper(p, dernier); dernier = p; };
  const haut = () => { appui = false; };
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', haut);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    bar(ctx, l, h);
    const tombe = (p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += G * h * dt; };
    for (const m of morceaux) { tombe(m); m.a += m.va * dt; poser(ctx, moitie(m.nom), m.x, m.y, { angle: m.a }); }
    while (morceaux.length && morceaux[0].y > h + 90) morceaux.shift();
    for (const g of gouttes) { tombe(g); g.v -= dt; if (g.v > 0) rond(ctx, g.x, g.y, g.r * Math.min(1, g.v * 3), g.c); }
    while (gouttes.length && gouttes[0].v <= 0) gouttes.shift();
    for (const o of lancers) {
      if (o.coupe || t < o.t) continue;
      const q = ou(o, t);
      if (q.y > h + 50 && t - o.t > 0.3) continue;
      const im = o.f.pts > 0 ? fruit(o.f.nom) : bouteille();
      rond(ctx, q.x + 6, q.y + 9, o.f.pts > 0 ? rayon(o.f.nom) : 20, 'rgba(6,24,30,0.22)');
      poser(ctx, im, q.x, q.y, { angle: (t - o.t) * (o.vx < 0 ? -2.6 : 2.6) });
    }
    // La lame : large au bout du doigt, effilée derrière.
    for (const p of trace) p.v -= dt;
    trace = trace.filter(p => p.v > 0);
    if (trace.length > 1) {
      ctx.lineCap = 'round';
      for (const [plus, c] of [[6, 'rgba(255,224,138,0.45)'], [0, '#fffdf6']]) for (let k = 1; k < trace.length; k++) {
        ctx.strokeStyle = c; ctx.lineWidth = 7 * k / trace.length + plus * k / trace.length + 0.5;
        ctx.beginPath(); ctx.moveTo(trace[k - 1].x, trace[k - 1].y); ctx.lineTo(trace[k].x, trace[k].y); ctx.stroke();
      }
    }
    for (const e of eclats) { e.y -= 50 * dt; e.v -= dt; if (e.v > 0) envol(ctx, e.txt, e.x, Math.max(80, e.y), e.bon); }
    while (eclats.length && eclats[0].v <= 0) eclats.shift();
    if (t < rougeJusqua) { ctx.fillStyle = 'rgba(255,84,51,' + (rougeJusqua - t) + ')'; ctx.fillRect(0, 0, l, h); }
    entete(ctx, l, 'Tranche-Citron', points + ' point' + (Math.abs(points) > 1 ? 's' : ''), duree - t, duree);
    if (t < 2.2) etiquette(ctx, 'Tranche les fruits', l / 2, h * 0.24, { sous: 'mais pas les bouteilles', opacite: Math.min(1, (2.2 - t) * 3) });
    if (fini) {
      const n = Math.max(0, points), b = Math.min(2, bouteilles);
      etiquette(ctx, n + ' point' + (n > 1 ? 's' : ''), l / 2, h * 0.4, { taille: 52, sous: b ? 'Bouteille cassée : ' + b + ' gorgée' + (b > 1 ? 's' : '') : '' });
    }
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', bas); canvas.removeEventListener('pointermove', bouge); canvas.removeEventListener('pointerup', haut); canvas.removeEventListener('pointercancel', haut); toile.liberer(); finir(); } };
}
