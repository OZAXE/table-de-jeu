// Tir à la corde : deux équipes. « TIREZ ! » : on tape le plus vite possible.
// « TENEZ BON ! » : on garde le doigt appuyé sans taper, sinon on glisse et on perd de la force.
// Score = la force donnée (une par tape) ; le serveur compare la moyenne de chaque équipe.
// Le direct (`direct`) fait bouger la corde avec la force de tout le monde.
import { aleatoire, creerToile, boucle } from './outils.js';
import { decor, entete, etiquette, lampe, ombre, poser, rond, IVOIRE, ENCRE, OR, ORANGE } from './dessin.js';
import { pion, ecrire, cadre } from './dessin_equipe.js';

const PREP = 2.5, GRACE = 0.6, GLISSE = 9;

// L'arrière-cour du bar : herbe, palissade, ligne blanche.
const cour = decor('tir corde', (ctx, l, h) => {
  ctx.fillStyle = '#e8a35a'; ctx.fillRect(0, 0, l, h);
  for (let k = 0; k * 46 < l; k++) { ctx.fillStyle = ['#b56a34', '#c0743c', '#aa6230'][k % 3]; ctx.fillRect(k * 46 + 1.5, h * 0.14, 43, h * 0.24); ctx.beginPath(); ctx.moveTo(k * 46 + 1.5, h * 0.14 + 1); ctx.lineTo(k * 46 + 23, h * 0.14 - 14); ctx.lineTo(k * 46 + 44.5, h * 0.14 + 1); ctx.fill(); }
  ctx.fillStyle = '#5b8f3c'; ctx.fillRect(0, h * 0.36, l, h * 0.64); ctx.fillStyle = '#7fb554'; ctx.fillRect(0, h * 0.36, l, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k * 60 < h; k += 2) ctx.fillRect(0, h * 0.36 + k * 60, l, 60);
  ctx.fillStyle = 'rgba(251,243,226,0.85)'; ctx.fillRect(l / 2 - 3, h * 0.38, 6, h * 0.27);
  lampe(ctx, l, h, { x: 0.4, y: 0.25, force: 0.36, bords: 'rgba(30,14,4,0.55)' });
});

// Les phases, les mêmes pour tous : [début, fin, tirer ?].
export function phases(graine, duree) {
  const rng = aleatoire(graine), liste = [];
  let t = PREP, tirer = true;
  while (t < duree) { const fin = Math.min(duree, t + (tirer ? 2.6 + rng() * 1.8 : 1.6 + rng() * 0.8)); liste.push({ debut: t, fin, tirer }); t = fin; tirer = !tirer; }
  return liste;
}

export function jouer({ hote, graine, duree, groupe, direct, deja = 0, rapporter }) {
  const g = groupe || { moi: 0, noms: ['toi'], couleurs: ['#2f7fe0'], equipes: [[0], []] };
  const camps = g.equipes || [[g.moi], []];
  const nous = camps.find(c => c.includes(g.moi)) || camps[0], eux = camps.find(c => c !== nous) || [];
  const fin = Math.max(PREP + 1, duree - 1);
  const suite = phases(graine, fin);
  const toile = creerToile(hote);
  const { canvas, ctx } = toile;
  const forces = {}, doigts = new Set();
  let force = 0, maintenant = 0, fini = false, choc = 0, corde = 0, glisse = false;
  if (direct) direct.sur((i, o) => { if (i !== g.moi && o && Number.isFinite(o.n)) forces[i] = Math.max(0, o.n); });

  const phase = () => suite.find(p => maintenant >= p.debut && maintenant < p.fin);
  const finir = () => { if (fini) return; fini = true; if (direct) direct.envoyer({ n: Math.round(force) }, true); rapporter(Math.round(force)); };
  const appuyer = (e) => {
    e.preventDefault();
    doigts.add(e.pointerId);
    const p = phase();
    if (fini || !p) return;
    if (p.tirer) { force++; choc = 1; }
  };
  const lever = (e) => { doigts.delete(e.pointerId); };
  canvas.addEventListener('pointerdown', appuyer);
  // Sur la fenêtre : un doigt levé hors de la toile compte aussi.
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, lever);

  const moyenne = (camp) => { const v = camp.map(i => i === g.moi ? force : forces[i]).filter(x => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const dessinerCamp = (camp, cote, x0, y, l, recul) => {
    const pas = Math.min(50, (l / 2 - 52) / Math.max(1, camp.length)), ech = Math.min(1, Math.max(0.62, pas / 44));
    camp.forEach((i, k) => {
      const x = x0 + cote * (46 + k * pas), yp = y + (k % 2) * 12;
      ombre(ctx, x + 4, yp + 40 * ech, 26 * ech, 8, 0.5);
      poser(ctx, pion(g.couleurs[i] || '#2f7fe0', 26), x, yp + (recul ? Math.sin(maintenant * 18 + k) * 1.5 : 0), { echelle: ech, angle: cote * (recul ? 0.22 : 0.1) });
      if (i === g.moi) { ctx.beginPath(); ctx.moveTo(x, yp - 40 * ech); ctx.lineTo(x - 8, yp - 54 * ech); ctx.lineTo(x + 8, yp - 54 * ech); ctx.closePath(); ctx.fillStyle = OR; ctx.fill(); }
    });
  };

  const arreterBoucle = boucle((t, dt) => {
    maintenant = t;
    const { l, h } = toile, p = phase();
    if (t >= fin) finir();
    choc = Math.max(0, choc - dt * 9);
    glisse = !!p && !p.tirer && !fini && t > p.debut + GRACE && doigts.size === 0;
    if (glisse) force = Math.max(0, force - GLISSE * dt);
    if (direct && !fini) direct.envoyer({ n: Math.round(force) });
    const a = moyenne(nous), b = moyenne(eux);
    const cible = b === null ? 0 : Math.max(-1, Math.min(1, ((b || 0) - (a || 0)) / 28));
    corde += (cible - corde) * Math.min(1, dt * 4);

    cour(ctx, l, h);
    const y = h * 0.5, x = l / 2 + corde * l * 0.16, tire = !!p && p.tirer;
    // La corde, son ombre, ses torons, le foulard au milieu.
    ctx.lineCap = 'round';
    for (const [dy, ep, c] of [[30, 10, 'rgba(18,6,2,0.3)'], [2, 13, '#7a4a1c'], [0, 11, '#d9a860']]) { ctx.strokeStyle = c; ctx.lineWidth = ep; ctx.beginPath(); ctx.moveTo(-20, y + 10 + dy); ctx.lineTo(l + 20, y + 10 + dy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(110,62,20,0.6)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let k = -2; k * 13 < l + 40; k++) { const u = k * 13 + ((corde * l * 0.16) % 13); ctx.moveTo(u, y + 15); ctx.lineTo(u + 7, y + 5); } ctx.stroke();
    dessinerCamp(nous, -1, x, y - 4, l, tire); dessinerCamp(eux, 1, x, y - 4, l, tire);
    ctx.fillStyle = '#d8392c'; ctx.fillRect(x - 7, y + 1, 14, 18); ctx.beginPath(); ctx.moveTo(x - 6, y + 18); ctx.lineTo(x - 11, y + 48); ctx.lineTo(x, y + 40); ctx.lineTo(x + 11, y + 48); ctx.lineTo(x + 6, y + 18); ctx.fill();
    // Les deux camps, et leur force moyenne en direct.
    const yc = Math.max(82, h * 0.13), lc = l / 2 - 18;
    [[nous, a, 10, 'TON ÉQUIPE', OR, ENCRE], [eux, b, l / 2 + 8, 'EN FACE', '#2c2422', IVOIRE]].forEach(([camp, m, xc, titre, fond, encre]) => {
      cadre(ctx, xc, yc - 26, lc, 52, 8); ctx.fillStyle = fond; ctx.fill();
      ecrire(ctx, titre + (m === null ? '' : ' : ' + Math.round(m)), xc + lc / 2, yc - 10, 24, encre, { place: lc - 14 });
      ecrire(ctx, camp.map(i => g.noms[i] || '').join(', '), xc + lc / 2, yc + 13, 17, encre, { place: lc - 14 });
    });
    // La zone où taper.
    const yz = h * 0.82, rz = Math.min(h * 0.12, l * 0.2) * (1 + choc * 0.08), presse = doigts.size > 0;
    ombre(ctx, l / 2 + 5, yz + rz * 0.75, rz * 1.15, rz * 0.4, 0.55);
    rond(ctx, l / 2, yz + (presse ? 2 : 7), rz, tire ? '#8a5206' : '#6e1210'); rond(ctx, l / 2, yz, rz, !p ? '#8d8478' : tire ? OR : ORANGE);
    ecrire(ctx, !p ? '...' : tire ? 'TAPE' : presse ? 'BIEN' : 'APPUIE', l / 2, yz + 2, rz * 0.62, ENCRE, { place: rz * 1.7 });
    const ye = h * 0.27;
    if (fini) etiquette(ctx, b === null || a === null ? 'Force : ' + Math.round(force) : a > b ? 'Vous tirez plus fort !' : a < b ? 'Ils tirent plus fort !' : 'Égalité !', l / 2, ye, { taille: Math.min(38, h * 0.055), sous: 'Ta force : ' + Math.round(force) });
    else if (!p) etiquette(ctx, 'Prêts ? ' + Math.max(1, Math.ceil(PREP - t)), l / 2, ye, { taille: 44 });
    else if (tire) etiquette(ctx, 'TIREZ !', l / 2, ye, { taille: 54 + choc * 5, fond: OR });
    else etiquette(ctx, 'TENEZ BON !', l / 2, ye, { taille: Math.min(50, h * 0.066), fond: ORANGE, sous: h < 640 ? '' : glisse ? 'Tu glisses : garde le doigt appuyé' : 'Doigt appuyé, sans bouger' });
    entete(ctx, l, 'Tir à la corde', 'Force ' + Math.round(force), fin - t, fin);
  });
  return { arreter() { arreterBoucle(); canvas.removeEventListener('pointerdown', appuyer); for (const n of ['pointerup', 'pointercancel']) window.removeEventListener(n, lever); toile.liberer(); finir(); } };
}
