import { Bild, T, klam } from './bas.js';
import { V, lasVarld, fri, harInne, satFordon } from './varld.js';
import * as S from './saker.js';
import { L, ladda, spara, tid, flik } from './lage.js';
import { hud } from './hud.js';
import { Ute } from './ute.js';
import { ljud } from './ljud.js';
import { text } from './text.js';
import { SANGEN, vidDorren } from './gemensamt.js';

class Borjan extends Phaser.Scene {
  constructor() { super('borjan'); }
  preload() {
    this.load.tilemapTiledJSON('karta', 'paket/karta/karta.tmj'); this.load.json('tabell', 'paket/karta/karta.json'); this.load.json('objekt', 'paket/objekt.json');
    this.load.on('loaderror', f => fel('Kunde inte läsa ' + f.key));
  }
  create() { // planlösningarna står uppräknade i objekt.json, så de hämtas i en andra omgång
    for (const h of this.cache.json.get('objekt').hus) for (const p of h.planlosningar) this.load.json(`inne-${h.id}_${p.vaning}`, 'paket/' + p.fil);
    this.load.once('complete', () => this.bygg()); this.load.start();
  }
  async bygg() {
    const o = this.cache.json.get('objekt'); lasVarld(this.make.tilemap({ key: 'karta' }), this.cache.json.get('tabell'), o); const t = (n, c) => this.textures.addCanvas(n, c);
    const g = t('gubbe', S.gubbe()); for (let i = 0; i < 12; i++) g.add(i, 0, i % 4 * 16, (i >> 2) * 24, 16, 24);
    for (const n of ['gubbe', 'gubbe-bad', 'gubbe-sim']) { const q = n === 'gubbe' ? g : t(n, S.gubbe(n.slice(6))); if (n !== 'gubbe') for (let i = 0; i < 12; i++) q.add(i, 0, i % 4 * 16, (i >> 2) * 24, 16, 24); q.add(12, 0, 0, 72, 16, 24); }
    t('skugga', S.skugga(12, 6)); t('jord0', S.jord(false)); t('jord1', S.jord(true)); t('stubbe', S.stubbe()); t('rok', S.rok()); t('ram', S.ram()); t('ring', new Bild(16, 10).oval(7.5, 4.5, 7.5, 4.5, (u, v) => u * u + v * v > .55 ? '#fff6d0' : null).duk());
    for (const s in S.GRODOR) for (let i = 0; i < 4; i++) t(`groda-${s}-${i}`, S.groda(s, i)); for (const n of ['spade', 'kanna', 'yxa', 'ved', ...Object.keys(S.GRODOR), ...Object.keys(S.GRODOR).map(s => 'fro-' + s), ...Object.keys(S.FISKAR)]) t('ik-' + n, S.ikon(n));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); t('glod', c);
    const inne = V.objekt.hus.some(harInne); if (inne) this.scene.add('inne', (await import('./inne.js')).Inne); // webbversionen saknar både planlösningarna och inne.js
    const fanns = ladda(); satFordon(L.fordon, L.kor === 'K01' ? ['K01', 'K02'] : L.kor); hud.start(); document.getElementById('laddar').remove();
    hud.var = () => { const u = this.scene.get('ute'), i = inne && this.scene.isActive('inne') && this.scene.get('inne'); if (i) return [null, V.objekt.hus.find(h => h.id === i.d.hus).dorrar[0].ruta]; return u?.g && (!u.g.last || u.kor) ? [u, [u.g.tx, u.g.ty]] : null; };
    flik.stanna = () => { hud.stang(); hud.ruta([text('Spelet är öppet i en annan flik', 2)], [['Spela här', () => location.reload()]]); hud.fast = true; ljud.slut(); this.game.loop.sleep(); }; if (flik.last) flik.stanna();
    document.addEventListener('visibilitychange', () => !document.hidden && flik.last && location.reload()); // kommer man tillbaka till en gammal flik hämtar den det senaste
    addEventListener('pagehide', spara); document.addEventListener('visibilitychange', () => document.hidden && spara()); setInterval(spara, 5000);
    const p = L.plats; if (fanns && p?.ute && fri(...p.ute.ruta)) this.scene.start('ute', p.ute); else if (fanns && inne) this.scene.start('inne', p?.inne || SANGEN); else if (fanns) this.scene.start('ute', vidDorren()); else { L.tips['hus-B01'] = 1; this.scene.start('ute', vidDorren()); hud.rop('Sigridsberg', 4200); hud.rop(matchMedia('(pointer: coarse)').matches ? 'Tryck dit du vill gå, eller håll fingret nere' : 'Gå med pilarna eller tryck dit du vill. Mellanslag använder det du håller i', 6500); }
  }
}
function fel(s) { const e = document.getElementById('laddar'); if (e) e.textContent = s; }
if (!window.Phaser) fel('Spelmotorn Phaser gick inte att hämta. Den laddas från nätet, så det behövs en uppkoppling.');
else {
  fel('Laddar gården');
  const spel = new Phaser.Game({ type: Phaser.AUTO, parent: 'spel', backgroundColor: '#24333a', pixelArt: true, roundPixels: true, scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' }, scene: [Borjan, Ute], banner: false, audio: { noAudio: true }, input: { activePointers: 2 } });
  window.spel = { game: spel, L, V, tid, hud, ljud, ute: () => spel.scene.getScene('ute'), inne: () => spel.scene.getScene('inne') }; // för provning
}
