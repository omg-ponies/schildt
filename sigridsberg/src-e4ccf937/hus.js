// De nio husen, ritade efter bilderna i paket/hus. Lägen, mått, dörrar och färger tas ur objekt.json.
// Varje hus blir en eller flera delar: { duk, x, y, ljus } där (x, y) är delens nedre vänstra hörn i kartpixlar.
import { Bild, T, h2, brus, ton, mix, stenar } from './bas.js';

const VIT = '#e9e6dc', RAM = '#b8c4cc', TEGEL = '#b4472f', MORK = '#2b2026';

// ---- byggdelar ----
function panel(b, x, y, w, h, c, sta) {
  b.r(x, y, w, h, (i, j) => { const k = sta ? i : j, m = k % 4; return ton(c, m === 3 ? -.22 : m === 0 ? .07 : (h2(sta ? k >> 2 : (i / 11) | 0, sta ? (j / 13) | 0 : k >> 2, 4) - .5) * .12); });
}
function sten(b, x, y, w, h, c) {
  b.r(x, y, w, h, (i, j) => { const [d, n] = stenar(i, j, 9, 5.5); return d < .95 ? ton(c, -.45) : ton(c, (n - .5) * .5 + (j < 1 ? .1 : j > h - 2 ? -.2 : 0)); });
}
const puts = (b, x, y, w, h, c) => b.r(x, y, w, h, (i, j) => ton(c, (brus(i / 6, j / 4, 3) - .5) * .2 - (j > h - 3 ? .12 : 0)));
function fonster(b, x, y, w, h, ljus, ram = VIT) {
  b.r(x, y, w, h, ram); b.r(x, y + h, w, 1, ton(ram, -.35));
  b.r(x + 2, y + 2, w - 4, h - 4, (i, j) => i + j < 4 ? '#b7d0d8' : j > h - 8 ? '#5e7986' : '#7f9fae');
  if (w > 8) b.r(x + (w >> 1) - (w & 1 ? 0 : 1), y + 2, w & 1 ? 1 : 2, h - 4, RAM);
  if (h > 9) b.r(x + 2, y + 2 + ((h - 4) / 3 | 0), w - 4, 1, RAM);
  ljus?.push([x + 2, y + 2, w - 4, h - 4]);
}
function dorr(b, x, y, w, h, c, ram = VIT) {
  b.r(x - 1, y - 1, w + 2, h + 1, ram);
  b.r(x, y, w, h, (i, j) => ton(c, i % 4 === 3 ? -.13 : j < 1 ? -.3 : 0)); b.r(x + w - 3, y + (h >> 1), 1, 2, '#2f2a28');
}
function skorsten(b, x, y, w, h, huv = '#35333a') {
  b.r(x, y, w, h, (i, j) => j % 3 === 2 || (i + (j / 3 & 1) * 2) % 5 === 4 ? '#7d2f22' : ton(TEGEL, (h2(i / 5 | 0, j / 3 | 0, 2) - .5) * .3 - (i > w - 3 ? .15 : 0)));
  b.r(x - 1, y, w + 2, 2, ton(TEGEL, -.2)); if (huv) b.r(x, y - 3, w, 3, huv);
}
// takets yta: u = längs takfallet (0 vid nocken), v = längs nocken
const YTOR = {
  tegel: (c, lav = .16) => (u, v) => {
    const a = Math.floor(u / 5), k = Math.floor(v / 4), n = h2(a, k, 17), mu = u - a * 5, mv = v - k * 4;
    const lavad = brus(a / 2.4, k / 2.4, 19) * .45 + h2(a, k, 29) * .75 > .95 - lav * .6; // hela pannor grånar, lite i klungor
    const p = h2(Math.floor(u), Math.floor(v), 5), g = ton(c, (mu >= 4 ? -.34 : 0) + (mv < 1 ? -.27 : mv < 2 ? .15 : 0) + (h2(a, k, 23) - .5) * .34);
    if (lavad && p < .86) return mix(g, '#c6c4ba', .3 + n * .3);
    return p < .3 && brus(u / 6, v / 8, 27) > .74 ? mix(g, '#a89c55', .5) : g; // lite gul
  },
  papp: c => (u, v) => { const a = Math.floor(u / 4), n = h2(a, Math.floor((v + (a & 1) * 3) / 6), 9); return ton(c, (u - a * 4 >= 3 ? -.13 : 0) + (n - .5) * .16 + (brus(u / 8, v / 9, 6) - .5) * .2); },
  plat: c => (u, v) => { const m = Math.floor(v) % 3; return mix(ton(c, m === 0 ? -.25 : m === 1 ? .1 : 0), '#7b4a35', Math.max(0, brus(u / 6, v / 6, 8) - .55) * 1.3); },
  falsad: c => (u, v) => { const m = Math.floor(v) % 11; return m === 0 ? ton(c, -.4) : m === 1 ? ton(c, .16) : Math.floor(u) % 17 === 16 ? ton(c, -.22) : mix(c, '#8a5a45', Math.max(0, brus(u / 5, v / 5, 8) - .5) * .8); },
};
// Nocken tvärs över bilden: sydfallet syns helt, en strimma av nordfallet ovanför.
function takOV(b, x, w, fot, vagg, djup, res, yta, vind, u = 5) {
  const takfot = fot - vagg + 3, nock = fot - djup * T / 2 - vagg - res, bak = Math.min(nock - 3, fot - djup * T - vagg);
  for (let y = bak; y < nock; y++) for (let i = 0; i < w + 2 * u; i++) b.p(x - u + i, y, ton(yta((nock - y) * 1.6, i), -.2));
  for (let y = nock; y < takfot; y++) for (let i = 0; i < w + 2 * u; i++) b.p(x - u + i, y, yta(y - nock, i));
  b.r(x - u, nock, w + 2 * u, 1, ton(yta(0, 2), .22)); b.r(x - u, bak, 2, takfot - bak, vind.sida); b.r(x + w + u - 2, bak, 2, takfot - bak, vind.sida);
  b.r(x - u, takfot, w + 2 * u, 3, vind.fot); b.r(x - u, takfot + 2, w + 2 * u, 1, ton(vind.fot, -.3));
  b.r(x, takfot + 3, w, 3, MORK, 95); // skugga under takfoten
  return { nock, takfot, bak };
}
// Nocken längs bilden: gaveln vänd mot oss, ett fall åt varje håll.
function takNS(b, x, w, fot, vagg, djup, res, yta, vind, u = 5) {
  const cx = x + w / 2, half = w / 2 + u, D = djup * T, fram = a => fot - vagg + 3 - res * (1 - a) + (a > 1 ? 9 : 0);
  for (let i = 0; i < w + 2 * u; i++) {
    const px = x - u + i, a = Math.abs(px + .5 - cx) / half, yf = Math.round(fram(a)), yb = yf - D;
    for (let y = yb; y < yf; y++) b.p(px, y, ton(yta(a * half * 1.15, yf - y), px + .5 < cx ? .04 : -.13));
    b.r(px, yb, 1, 1, ton(yta(1, 1), -.4)); b.r(px, yf, 1, 4, vind); b.r(px, yf + 3, 1, 1, ton(vind, -.35));
    if (a < w / 2 / half) b.r(px, yf + 4, 1, 3, MORK, 90);
  }
  for (let y = fot - vagg + 3 - res - D; y < fot - vagg + 3 - res; y++) b.r(cx - 1, y, 2, 1, ton(yta(0, y), .16));
  return { nock: fot - vagg + 3 - res, gavel: px => Math.round(fram(Math.abs(px + .5 - cx) / half)) + 4 };
}
function gavelvagg(b, x, w, fot, vagg, res, sockel, c, sta, u = 5) { // väggen under ett takNS, målas före taket
  const cx = x + w / 2, half = w / 2 + u, H = vagg + res;
  panel(b, x, fot - H, w, H - sockel, c, sta);
  for (let i = 0; i < w; i++) { const a = Math.abs(x + i + .5 - cx) / half, y = Math.round(fot - vagg + 3 - res * (1 - a)); for (let j = fot - H - 1; j < y; j++) { const k = (j * b.w + x + i) * 4; if (j >= 0) b.d[k + 3] = 0; } }
}
const knutar = (b, x, w, y, h, c = VIT) => { b.r(x, y, 4, h, c); b.r(x + w - 4, y, 4, h, c); b.r(x + 3, y, 1, h, ton(c, -.22)); b.r(x + w - 4, y, 1, h, ton(c, -.22)); };
const dx = (h, id) => (h.dorrar.find(d => d.id === id).ruta[0] - h.x + .5) * T;

function del(w, h, over, ritning, under = 4) { // duk med luft runt om; ritar i egna koordinater där (M, fot) är nedre vänstra hörnet
  const M = 14, b = new Bild(w + 2 * M, h + over + under), ljus = []; ritning(b, M, h + over, ljus);
  return { duk: b.duk(), dx: -M, dy: under, ljus, h: b.h };
}
const lagg = (d, x, y) => ({ duk: d.duk, x: x + d.dx, y: y + d.dy, djup: y, ljus: d.ljus, h: d.h });

// ---- husen ----
const RIT = {
  B01(h) { // Huvudhuset: mörkt tegeltak, inglasad hall mitt fram
    const f = h.farger, w = 9 * T, X = h.x * T, Y = (h.y + 7) * T, tak = YTOR.tegel(f.tak, .22), vind = { sida: '#4a4541', fot: VIT };
    const stomme = del(w, 7 * T, 62, (b, x, fot, L) => {
      panel(b, x, fot - 42, w, 36, f.vagg); sten(b, x, fot - 7, w, 7, f.sockel); knutar(b, x, w, fot - 42, 35);
      fonster(b, x + 36, fot - 32, 19, 21, L); fonster(b, x + 116, fot - 32, 19, 21, L);
      b.r(x - 3, fot - 26, 4, 9, '#dcdcd6'); // elskåpet på vänstra knuten
      const t = takOV(b, x, w, fot, 42, 7, 36, tak, vind, 9); skorsten(b, x + 55, t.bak - 5, 12, t.nock - t.bak + 13);
    });
    const hall = del(3 * T, 2 * T, 46, (b, x, fot, L) => {
      const W = 3 * T; gavelvagg(b, x, W, fot, 31, 15, 4, f.vagg, false, 4); sten(b, x, fot - 4, W, 4, f.sockel); knutar(b, x, W, fot - 31, 27);
      const c = dx(h, 'D6') - 4 * T; fonster(b, x + 4, fot - 27, 12, 13, L); fonster(b, x + W - 16, fot - 27, 12, 13, L);
      dorr(b, x + c - 6, fot - 27, 12, 23, f.dorr); b.r(x + c - 11, fot - 3, 22, 3, '#a79c8c'); b.r(x + c - 11, fot - 1, 22, 1, '#6d645a');
      b.r(x + c - 12, fot - 34, 24, 5, '#8d8f8c'); for (let i = 0; i < 11; i++) b.r(x + c - 11 + i * 2, fot - 33 + (i & 1), 1, 2 + (i % 3 === 0), '#2f3133'); // skylten SIGRIDSBERG
      takNS(b, x, W, fot, 31, 2, 15, tak, VIT, 4); b.r(x + W / 2 - 1, fot - 43 - 2 * T, 2, 2 * T, '#c43f2c'); b.r(x + c - 1, fot - 37, 3, 2, '#f4f1e4');
    });
    return [lagg(stomme, X, Y), lagg(hall, X + 4 * T, (h.y + 9) * T)];
  },
  B02(h) { // Källarstugan: gavel mot söder, verandan under taket till höger
    const f = h.farger, w = 5 * T, X = h.x * T, tak = YTOR.tegel(f.tak, .2);
    const stuga = del(w, 7 * T, 56, (b, x, fot, L) => {
      gavelvagg(b, x, w, fot, 38, 22, 9, f.vagg); sten(b, x, fot - 9, w, 9, f.sockel); knutar(b, x, w, fot - 38, 29);
      fonster(b, x + w / 2 - 10, fot - 33, 20, 21, L);
      for (let j = -6; j <= 6; j++) for (let i = -6 + Math.abs(j); i <= 6 - Math.abs(j); i++) b.p(x + w / 2 + i, fot - 44 + j, Math.abs(i) + Math.abs(j) > 4 ? VIT : i === 0 || j === 0 ? RAM : '#7f9fae');
      const t = takNS(b, x, w, fot, 38, 7, 22, tak, VIT); skorsten(b, x + w / 2 - 6, t.nock - 40, 12, 22, null);
    });
    const veranda = del(2 * T, 5 * T, 34, (b, x, fot, L) => {
      const W = 2 * T; b.r(x, fot - 30, W, 24, '#8f8a80'); panel(b, x, fot - 30, W, 20, ton(f.vagg, -.25)); dorr(b, x + 7, fot - 28, 11, 19, f.dorr);
      b.r(x, fot - 10, W, 6, (i, j) => j % 3 === 2 ? '#7a4c28' : '#a8703f'); puts(b, x, fot - 4, W, 4, f.sockel);
      const d = dx(h, 'VERANDA-TRAPPA') - 5 * T; b.r(x + d - 7, fot - 5, 14, 2, '#cfcac0'); b.r(x + d - 7, fot - 3, 14, 3, '#9d988e');
      b.r(x + W - 3, fot - 30, 3, 26, VIT); b.r(x, fot - 30, 2, 24, ton(VIT, -.15));
      for (let i = -1; i < W + 5; i++) for (let y = 0; y < 5 * T; y++) b.p(x + i, fot - 31 - y + (i * .13 | 0), ton(tak(i + 34, y), -.13));
      for (let i = -1; i < W + 5; i++) b.r(x + i, fot - 31 + (i * .13 | 0), 1, 3, VIT);
    });
    return [lagg(veranda, X + 5 * T, (h.y + 5) * T), lagg(stuga, X, (h.y + 7) * T)];
  },
  B03(h) { // Hus 1: högt, skärmtak över dörren, takkupa mot norr
    const f = h.farger, w = 7 * T, vind = { sida: ton(f.tak, -.3), fot: VIT };
    return [lagg(del(w, 5 * T, 72, (b, x, fot, L) => {
      const vagg = 50, c = dx(h, 'D1'); b.r(x + 38, fot - 5 * T - vagg - 12, 26, 26, (i, j) => j > 22 ? '#8f8f8c' : mix('#8d8a86', '#7a5040', Math.max(0, brus(i / 5, j / 4, 2) - .4)));
      panel(b, x, fot - vagg, w, vagg - 7, ton(f.vagg, -.1)); sten(b, x, fot - 8, w, 8, f.sockel); knutar(b, x, w, fot - vagg, vagg - 8);
      fonster(b, x + 44, fot - 32, 15, 20, L); dorr(b, x + c - 6, fot - 28, 12, 21, f.dorr);
      const t = takOV(b, x, w, fot, vagg, 5, 28, YTOR.tegel(f.tak, .2), vind, 7); skorsten(b, x + w - 19, t.bak - 8, 9, t.nock - t.bak + 20, null);
      b.r(x + c - 13, fot - 7, 26, 4, (i, j) => j === 3 ? '#7a4c28' : '#b98a58'); b.r(x + c - 14, fot - 32, 2, 32, '#5b382b'); b.r(x + c + 12, fot - 32, 2, 32, '#5b382b');
      b.r(x + c - 17, fot - 44, 34, 11, (i, j) => YTOR.tegel(f.tak, .2)(j + 1, i)); b.r(x + c - 17, fot - 33, 34, 3, VIT); b.r(x + c - 17, fot - 31, 34, 1, ton(VIT, -.3));
      for (let j = 0; j < 14; j++) { const v = 23 + (j * .45 | 0), hb = 54 - (j > 8 ? (j - 8) * 1.6 | 0 : 0); b.r(x + v, fot - 3 + j, hb - v, 1, i => j > 11 ? '#9d9484' : ton('#dcd5c6', (brus((v + i) / 5, j / 3, 7) - .5) * .16)); } // den ljusa hällen till vänster om dörren
    }, 14), h.x * T, (h.y + 5) * T)];
  },
  B04(h) { // Snickarboden: hög gavel, lucka i gavelspetsen, dörr till vedboden
    const f = h.farger, w = 5 * T;
    return [lagg(del(w, 7 * T, 66, (b, x, fot) => {
      const c = dx(h, 'D-S1'); gavelvagg(b, x, w, fot, 46, 24, 3, f.vagg); sten(b, x, fot - 3, w, 3, f.sockel); knutar(b, x, w, fot - 46, 43, f.snickeri);
      dorr(b, x + c - 6, fot - 25, 12, 22, f.dorr, ton(f.dorr, -.3)); b.r(x - 6, fot - 20, 6, 17, '#5a382c'); b.r(x - 7, fot - 21, 8, 2, '#6f4838');
      takNS(b, x, w, fot, 46, 7, 24, YTOR.papp(mix(f.tak, '#8a5546', .32)), f.snickeri); dorr(b, x + w / 2 - 6, fot - 59, 12, 17, '#a59488', ton(f.dorr, -.3)); b.r(x + w / 2 - 2, fot - 63, 4, 3, f.snickeri);
      b.oval(x - 2, fot - 27, 3, 1.5, '#f1efe6');
    }), h.x * T, (h.y + 7) * T)];
  },
  B05(h) { // Carporten: plåttak på stolpar, grön presenning på gaveln
    const f = h.farger, w = 4 * T, st = ton(f.vagg, -.1);
    return [lagg(del(w, 5 * T, 48, (b, x, fot) => {
      gavelvagg(b, x, w, fot, 34, 14, 34, f.vagg, true); b.r(x, fot - 34, w, 34, null);
      b.r(x + 1, fot - 32, w - 2, 19, (i, j) => (j < 5 && (i < 6 - j || i > w - 8 + j)) ? null : ton(f.presenning, (brus(i / 7, j / 6, 4) - .5) * .2 - (j > 16 ? .15 : 0)));
      b.r(x, fot - 34, 3, 34, st); b.r(x + w - 3, fot - 34, 3, 34, st); b.r(x, fot - 13, w, 2, st);
      takNS(b, x, w, fot, 34, 5, 14, YTOR.plat(mix(f.tak, '#76503f', .5)), f.snickeri);
    }), h.x * T, (h.y + 5) * T)];
  },
  B06(h) { // Ladan: stående panel över putsad källarvåning
    const f = h.farger, w = 6 * T;
    return [lagg(del(w, 8 * T, 82, (b, x, fot, L) => {
      const c = dx(h, 'D-K2'); gavelvagg(b, x, w, fot, 58, 30, 19, f.vagg, true); puts(b, x, fot - 20, w, 20, f.sockel); b.r(x - 1, fot - 22, w + 2, 2, ton(f.vagg, -.2));
      b.r(x + c - 8, fot - 19, 16, 2, '#6a4a34'); b.r(x + c - 7, fot - 17, 14, 17, i => i % 4 === 3 ? '#38241c' : '#4a3125'); fonster(b, x + 52, fot - 17, 14, 11, L, '#6a4a34');
      takNS(b, x, w, fot, 58, 8, 30, YTOR.tegel(mix(f.tak, '#cf5a3e', .3), .26), f.snickeri); b.r(x + w / 2 - 11, fot - 76, 8, 8, '#1f1b1e');
    }), h.x * T, (h.y + 8) * T)];
  },
  B07(h) { // Dassboden: tre röda dörrar på rad
    const f = h.farger, w = 5 * T, vind = { sida: '#5b5552', fot: VIT };
    return [lagg(del(w, 3 * T, 52, (b, x, fot, L) => {
      panel(b, x, fot - 38, w, 32, f.vagg); sten(b, x, fot - 6, w, 6, f.sockel); knutar(b, x, w, fot - 38, 32);
      for (const [id, m] of [['D-S1', 5], ['D-S2', -5], ['D-S3', -6]]) { const c = dx(h, id) + m; dorr(b, x + c - 5, fot - 28, 10, 23, f.dorr, ton(f.dorr, -.35)); }
      fonster(b, x + 68, fot - 30, 8, 12, L); takOV(b, x, w, fot, 38, 3, 16, YTOR.falsad(mix(f.tak, '#5c5d63', .4)), vind);
    }), h.x * T, (h.y + 3) * T)];
  },
  B08(h) { // Stora sjöboden: långt tak, slät vägg mot söder, dörren på vänstra gaveln
    const f = h.farger, w = 4 * T, vind = { sida: ton(f.tak, -.3), fot: f.snickeri };
    return [lagg(del(w, 5 * T, 54, (b, x, fot) => {
      panel(b, x, fot - 33, w, 33, f.vagg); knutar(b, x, w, fot - 33, 33, f.snickeri);
      const t = takOV(b, x, w, fot, 33, 5, 22, YTOR.tegel(mix(f.tak, '#cf5a3e', .4), .3), vind, 7); b.r(x - 11, t.bak + 5, 4, 2, '#a59d90'); b.r(x + w + 7, t.bak + 5, 4, 2, '#a59d90');
    }), h.x * T, (h.y + 5) * T)];
  },
  B09(h) { // Bastun: vit dörr i grå karm, hög stensockel, skorsten med kruka
    const f = h.farger, w = 4 * T, vind = { sida: ton(f.tak, -.3), fot: '#6d7577' };
    return [lagg(del(w, 3 * T, 60, (b, x, fot) => {
      const c = dx(h, 'D1'); panel(b, x, fot - 38, w, 30, f.vagg); sten(b, x, fot - 9, w, 9, f.sockel);
      dorr(b, x + c - 6, fot - 32, 12, 23, f.dorr, f.snickeri); b.r(x + c - 8, fot - 33, 2, 25, f.snickeri); b.r(x + c + 6, fot - 33, 2, 25, f.snickeri); b.r(x + c - 7, fot - 5, 14, 5, '#a59f96');
      const t = takOV(b, x, w, fot, 38, 3, 16, YTOR.tegel(mix(f.tak, '#cf5a3e', .4), .24), vind, 11); skorsten(b, x + 21, t.nock - 8, 8, 14, null); b.r(x + 23, t.nock - 16, 4, 8, i => ton(TEGEL, i > 2 ? -.15 : .1)); b.r(x + 22, t.nock - 17, 6, 2, TEGEL);
    }), h.x * T, (h.y + 3) * T)];
  },
};
export const ritaHus = h => RIT[h.id](h);
