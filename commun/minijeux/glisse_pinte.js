// Glisse-Pinte : lance la pinte vers le haut du comptoir d'un coup de doigt ;
// elle doit s'arrêter dans la zone dorée. 3 lancers, chacun sur 100.
// Tombée au bout du comptoir : 0.
import { aleatoire, creerToile, boucle, point } from './outils.js';
import { decor, entete, etiquette, lampe, ombre, poser } from './dessin.js';
import { pintePleine } from './dessin1.js';

// Demi-largeur du comptoir à la hauteur `u` (0 : devant nous, 1 : au bout).
const demi = (l, h, u) => Math.min(l * 0.42, h * 0.24) * (1 - 0.42 * u);
const Y_BAS = 70, Y_HAUT = 100;
const comptoir = decor('glisse', (ctx, l, h) => {
  ctx.fillStyle = '#23655a'; ctx.fillRect(0, 0, l, h);
  for (let j = 0; j * 46 < h; j++) for (let k = 0; k * 46 < l; k++) if ((j + k) % 2) { ctx.fillStyle = '#2b7668'; ctx.fillRect(k * 46, j * 46, 46, 46); }
  const x = l / 2, y0 = h + 4, y1 = Y_HAUT - 14, a = demi(l, h, -0.13), b = demi(l, h, 1);
  const forme = (m, dy = 0) => { ctx.beginPath(); ctx.moveTo(x - a - m, y0 + dy); ctx.lineTo(x - b - m * 0.6, y1 - m * 0.4 + dy); ctx.lineTo(x + b + m * 0.6, y1 - m * 0.4 + dy); ctx.lineTo(x + a + m, y0 + dy); ctx.closePath(); };
  forme(30, 10); ctx.fillStyle = 'rgba(8,24,20,0.45)'; ctx.fill();
  forme(15); ctx.fillStyle = '#7a3d18'; ctx.fill(); forme(12); ctx.fillStyle = '#e0a324'; ctx.fill(); forme(5); ctx.fillStyle = '#8a4a1e'; ctx.fill();
  forme(0); ctx.fillStyle = '#c27a3e'; ctx.fill();
  ctx.save(); forme(0); ctx.clip(); ctx.strokeStyle = 'rgba(90,40,12,0.28)'; ctx.lineWidth = 2;
  for (let k = -5; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(x + a * k / 5, y0); ctx.lineTo(x + b * k / 5, y1); ctx.stroke(); }
  ctx.restore();
  lampe(ctx, l, h, { x: 0.42, y: 0.4, force: 0.4 });
});

const LANCERS = 3;
const FROTTEMENT = 1.25;   // décélération, en longueurs de comptoir par seconde²

export function jouer({ hote, graine, duree, rapporter }) {
  const rng = aleatoire(graine);
  const zones = Array.from({ length: LANCERS }, () => 0.55 + rng() * 0.3);   // centre, en fraction du comptoir
  const LARGEUR_ZONE = 0.09;
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const notes = [];
  let lancer = 0, pos = 0, vitesse = 0, etape = 'pret', debutEtape = 0, maintenant = 0, fini = false;
  let tenue = null, ratee = false;   // { y0, t0, suivi: [{y, t}] }

  const finir = () => {
    if (fini) return;
    fini = true;
    while (notes.length < LANCERS) notes.push(0);
    rapporter(notes.reduce((a, b) => a + b, 0));
  };
  const noter = (tombe) => {
    const c = zones[lancer];
    const n = tombe ? 0 : Math.max(0, Math.round(100 - Math.max(0, Math.abs(pos - c) - LARGEUR_ZONE / 2) / 0.22 * 100));
    notes.push(n);
    lancer++;
    etape = lancer >= LANCERS ? 'fin' : 'note';
    debutEtape = maintenant;
    if (etape === 'fin') finir();
  };
  // Géométrie du comptoir : du bas (départ) vers le haut.
  const geo = () => {
    const { l, h } = toile;
    const yBas = h - Y_BAS, yHaut = Y_HAUT;
    return { l, h, yBas, yHaut, longueur: yBas - yHaut, x: l / 2 };
  };
  const bas = (e) => {
    e.preventDefault();
    if (etape !== 'pret') return;
    const p = point(canvas, e);
    tenue = { suivi: [{ y: p.y, t: performance.now() }] };
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  };
  const bouge = (e) => {
    if (!tenue) return;
    const p = point(canvas, e);
    tenue.suivi.push({ y: p.y, t: performance.now() });
    if (tenue.suivi.length > 12) tenue.suivi.shift();
  };
  const haut = (e) => {
    if (!tenue) return;
    const p = point(canvas, e);
    tenue.suivi.push({ y: p.y, t: performance.now() });
    const fin = tenue.suivi[tenue.suivi.length - 1];
    const debut = tenue.suivi.find(s => fin.t - s.t <= 120) || tenue.suivi[0];
    const dt = Math.max(16, fin.t - debut.t) / 1000;
    const v = (debut.y - fin.y) / dt;   // px/s vers le haut
    tenue = null;
    const { longueur } = geo();
    vitesse = Math.min(3.2, Math.max(0, v / longueur));   // en longueurs/s
    ratee = vitesse <= 0.15;
    if (!ratee) { etape = 'glisse'; pos = 0; }
  };
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointermove', bouge);
  canvas.addEventListener('pointerup', haut);
  canvas.addEventListener('pointercancel', haut);

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    if (etape === 'glisse') {
      pos += vitesse * dt;
      vitesse -= FROTTEMENT * dt;
      if (pos > 1.02) noter(true);
      else if (vitesse <= 0) { vitesse = 0; noter(false); }
    }
    if (etape === 'note' && t - debutEtape >= 1.3) { etape = 'pret'; pos = 0; }
    if (t >= duree) finir();

    const { l, h, yBas, longueur, x } = geo();
    comptoir(ctx, l, h);
    // La zone dorée : une plaque de laiton incrustée dans le bois.
    const z = zones[Math.min(etape === 'note' || etape === 'fin' ? lancer - 1 : lancer, LANCERS - 1)];
    const za = z - LARGEUR_ZONE / 2, zb = z + LARGEUR_ZONE / 2, ya = yBas - za * longueur, yb = yBas - zb * longueur;
    const plaque = (m) => { ctx.beginPath(); ctx.moveTo(x - demi(l, h, za) + 10 - m, ya + m); ctx.lineTo(x - demi(l, h, zb) + 10 - m, yb - m); ctx.lineTo(x + demi(l, h, zb) - 10 + m, yb - m); ctx.lineTo(x + demi(l, h, za) - 10 + m, ya + m); ctx.closePath(); };
    plaque(3); ctx.fillStyle = '#7a4806'; ctx.fill(); plaque(0);
    const g = ctx.createLinearGradient(x - 120, yb, x + 120, ya); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#f0b81e'); g.addColorStop(1, '#c98810'); ctx.fillStyle = g; ctx.fill();
    // La pinte : son pied marque sa position ; au bout, elle bascule dans le vide.
    const u = Math.min(1.02, pos), yp = yBas - u * longueur, taille = (1 - Math.min(1, u) * 0.38) * Math.min(1, h / 700);
    const vide = pos > 1.02 ? Math.min(1, (t - debutEtape) * 2.4) : 0;
    if (etape === 'glisse' && vitesse > 0.1) {
      ctx.fillStyle = 'rgba(255,240,200,0.3)'; const long = Math.min(pos, vitesse * 0.22) * longueur;
      ctx.beginPath(); ctx.moveTo(x - 22 * taille, yp); ctx.lineTo(x + 22 * taille, yp); ctx.lineTo(x, yp + long); ctx.closePath(); ctx.fill();
    }
    if (!vide) ombre(ctx, x + 8 * taille, yp + 1, 48 * taille, 14 * taille, 0.6);
    if (vide < 1) poser(ctx, pintePleine(70), x, yp - 50 * taille - vide * 30, { echelle: taille * (1 - vide * 0.6), angle: vide * 1.6, opacite: 1 - vide });
    entete(ctx, l, 'Glisse-Pinte', 'Lancer ' + Math.min(notes.length + (etape === 'note' ? 0 : 1), LANCERS) + ' / ' + LANCERS, duree - t, duree);
    if (etape === 'pret') etiquette(ctx, ratee ? 'Plus fort !' : 'Lance la pinte vers le haut', l / 2, h * 0.68, { sous: 'elle doit s’arrêter sur la plaque dorée' });
    else if (etape === 'note' || etape === 'fin') {
      const n = notes[notes.length - 1] || 0, total = notes.reduce((a, b) => a + b, 0);
      etiquette(ctx, vide ? 'Tombée : 0' : n + ' / 100', l / 2, h * 0.68, { taille: 46, fond: n >= 70 ? '#f0b81e' : undefined, sous: fini ? 'Total : ' + total + ' / 300' : '' });
    }
  });
  return { arreter() {
    arreterBoucle();
    canvas.removeEventListener('pointerdown', bas);
    canvas.removeEventListener('pointermove', bouge);
    canvas.removeEventListener('pointerup', haut);
    canvas.removeEventListener('pointercancel', haut);
    toile.liberer(); finir();
  } };
}
