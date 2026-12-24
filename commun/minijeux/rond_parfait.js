// Le Rond Parfait : dessine d'un seul trait le rond d'un sous-bock, le plus
// parfait possible. 3 essais, chacun noté sur 100. Score = total.
// Après chaque essai, le vrai rond s'affiche par-dessus : on voit où on a dévié.
import { creerToile, boucle, point } from './outils.js';
import { decor, entete, ENCRE, etiquette, IVOIRE, lampe, ombre, OR, ORANGE, poser, rond } from './dessin.js';
import { sousBock } from './dessin2.js';

const ESSAIS = 3, MONTRE = 1.4, POINTS = 120, TITRE = '"League Gothic", "Arial Narrow", Impact, sans-serif';

const longueur = pts => pts.reduce((s, p, k) => k ? s + Math.hypot(p.x - pts[k - 1].x, p.y - pts[k - 1].y) : 0, 0);
// Le même trait, en points à distance égale : la vitesse du doigt ne compte plus dans la note.
function repartir(pts) {
  const pas = longueur(pts) / POINTS, r = [pts[0]];
  let reste = pas;
  for (let k = 1; k < pts.length; k++) {
    let a = pts[k - 1];
    const b = pts[k];
    let d = Math.hypot(b.x - a.x, b.y - a.y);
    while (d >= reste && d > 0) { a = { x: a.x + (b.x - a.x) * reste / d, y: a.y + (b.y - a.y) * reste / d }; r.push(a); d -= reste; reste = pas; }
    reste -= d;
  }
  return r;
}
// { note, cx, cy, r } : la note sur 100 et le rond idéal, au plus près du trait.
function noter(brut) {
  const pts = repartir(brut);
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const rs = pts.map(p => Math.hypot(p.x - cx, p.y - cy));
  const r = rs.reduce((a, b) => a + b, 0) / rs.length;
  if (r < 30) return { note: 0, cx, cy, r, petit: true };
  const ecart = Math.sqrt(rs.reduce((s, x) => s + (x - r) ** 2, 0) / rs.length) / r;
  // Le tour doit être complet : on additionne les angles parcourus.
  let tour = 0;
  for (let i = 1; i < pts.length; i++) {
    let d = Math.atan2(pts[i].y - cy, pts[i].x - cx) - Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    tour += d;
  }
  const complet = Math.min(1, Math.abs(tour) / (2 * Math.PI));
  const a = brut[0], b = brut[brut.length - 1], fermeture = Math.hypot(a.x - b.x, a.y - b.y) / r;
  return { note: Math.max(0, Math.round(100 * (1 - ecart * 2.5) * complet ** 3 - Math.max(0, fermeture - 0.25) * 25)), cx, cy, r, complet };
}
const avis = n => n.petit ? 'Trop petit, vois plus grand' : n.complet < 0.93 ? 'Le tour n\'est pas fini' : n.note >= 95 ? 'Presque au compas !' : n.note >= 85 ? 'Très joli' : n.note >= 65 ? 'Un peu ovale' : 'Ça tangue';

// Une nappe à carreaux rouges et un set de table en papier.
const nappe = decor('rond', (ctx, l, h) => {
  ctx.fillStyle = '#f3e4cd'; ctx.fillRect(0, 0, l, h);
  const c = 34;
  ctx.fillStyle = 'rgba(200,44,40,0.62)';
  for (let x = (l / 2) % (c * 2) - c * 2; x < l; x += c * 2) ctx.fillRect(x, 0, c, h);
  for (let y = 0; y < h; y += c * 2) ctx.fillRect(0, y, l, c);
  const lg = Math.min(l - 28, 620), y0 = 68, ht = h - 136 - y0, x0 = (l - lg) / 2;
  ombre(ctx, l / 2 + 5, y0 + ht / 2 + 10, lg * 0.66, ht * 0.62, 0.55);
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(x0, y0, lg, ht);
  ctx.strokeStyle = 'rgba(47,111,176,0.5)'; ctx.lineWidth = 2.5; ctx.strokeRect(x0 + 10, y0 + 10, lg - 20, ht - 20);
  lampe(ctx, l, h, { x: 0.38, y: 0.3, force: 0.2, bords: 'rgba(70,16,8,0.5)' });
});

export function jouer({ hote, duree, rapporter }) {
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const notes = [];   // { note, cx, cy, r }
  let trait = null, dernierTrait = null, maintenant = 0, fini = false, montre = -10;

  const total = () => notes.reduce((s, n) => s + n.note, 0);
  const finir = () => { if (fini) return; fini = true; rapporter(total()); };
  const bas = (e) => { e.preventDefault(); if (fini || trait || maintenant - montre < MONTRE) return; trait = [point(canvas, e)]; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); };
  const bouge = (e) => { if (trait) trait.push(point(canvas, e)); };
  const haut = () => {
    if (!trait) return;
    const fait = trait; trait = null;
    if (fini || longueur(fait) < 40) return;   // un simple contact ne mange pas un essai
    notes.push(noter(fait));
    dernierTrait = fait; montre = maintenant;
    if (notes.length >= ESSAIS) finir();
  };
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', haut);

  const tracer = (pts, couleur, ep) => {
    ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  };
  const arreterBoucle = boucle((t) => {
    maintenant = t;
    const { l, h } = toile;
    if (t >= duree) finir();
    nappe(ctx, l, h);
    const depuis = t - montre, revoit = !trait && depuis < MONTRE;
    const dessin = trait || (revoit || fini ? dernierTrait : null);
    if (dessin && dessin.length > 1) { tracer(dessin, 'rgba(20,40,90,0.18)', 13); tracer(dessin, '#1f3f8a', 7); }
    if (dessin && !trait) {
      // Le rond idéal se dessine par-dessus.
      const n = notes[notes.length - 1];
      ctx.strokeStyle = ORANGE; ctx.lineWidth = 3.5; ctx.setLineDash([9, 8]); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.arc(n.cx, n.cy, n.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, depuis / 0.45)); ctx.stroke(); ctx.setLineDash([]);
    }
    // Un sous-bock par essai, avec sa note.
    for (let k = 0; k < ESSAIS; k++) {
      const x = l / 2 + (k - 1) * Math.min(116, l * 0.3), y = h - 66, n = notes[k];
      poser(ctx, sousBock(46, n ? '#2f6fb0' : '#c9b48c'), x, y);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = n ? ENCRE : '#b09a72'; ctx.font = '400 40px ' + TITRE;
      ctx.fillText(n ? n.note : k + 1, x, y + 2);
    }
    entete(ctx, l, 'Le Rond Parfait', 'Essai ' + Math.min(notes.length + 1, ESSAIS) + ' / ' + ESSAIS, duree - t, duree);
    const yt = Math.max(112, h * 0.17), n = notes[notes.length - 1];
    if (fini && (depuis >= MONTRE || !n)) etiquette(ctx, total() + ' / 300', l / 2, yt, { taille: 52, fond: OR });
    else if (revoit) etiquette(ctx, n.note + ' / 100', l / 2, yt, { taille: 46, fond: n.note >= 85 ? OR : IVOIRE, sous: avis(n) });
    else if (!trait) { etiquette(ctx, 'Dessine un rond', l / 2, yt, { sous: 'd\'un seul trait, bien fermé' }); rond(ctx, l / 2, h * 0.46, 5, 'rgba(47,111,176,0.35)'); }
  });
  return { arreter() { arreterBoucle(); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n, k) => canvas.removeEventListener(n, [bas, bouge, haut, haut][k])); toile.liberer(); finir(); } };
}
