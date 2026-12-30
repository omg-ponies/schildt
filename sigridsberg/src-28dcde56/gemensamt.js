import { L, nyDag, spara, plats } from './lage.js';
import { V, harInne } from './varld.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';
export const zoomen = () => Math.max(2, Math.round(Math.min(innerWidth / 190, innerHeight / 260)));
export function zooma(sc) { sc.cameras.main.setZoom(zoomen()); if (!sc.lyss) { sc.lyss = true; sc.scale.on('resize', () => { if (sc.scene.isActive()) { sc.cameras.main.setZoom(zoomen()); sc.omstorlek?.(); sc.bytGrannar?.(); } }); } }
export const SANGEN = { hus: 'B01', vaning: 'O', ruta: [4, 7], rikt: 'ner' };
export const hemma = () => V.objekt.hus.find(h => h.id === 'B01');
export const vidDorren = () => { const d = hemma().dorrar[0]; return { ruta: d.utanfor, rikt: d.vetter }; };
export function somna(sc, slocknade, sang = SANGEN) { // ny dag, spara, vakna vid sängen man lade sig i. Den som somnar där hen står vaknar i Huvudhuset
  const c = sc.cameras.main; c.fadeOut(slocknade ? 900 : 600, 16, 18, 34);
  c.once('camerafadeoutcomplete', () => {
    const inne = harInne(hemma()); plats.hamta = () => inne ? { inne: sang } : { ute: vidDorren() }; nyDag(); const ok = spara(); hud.balk(); hud.klocka(); if (!inne) sc.kom(vidDorren()); else if (sc.scene.key === 'ute') { sc.scene.sleep(); sc.scene.run('inne', sang); } else sc.scene.restart(sang);
    ljud.fx('morgon'); hud.rop((slocknade ? 'Du somnade ute. ' : '') + `Dag ${L.dag}. ` + (ok ? 'Sparat' : 'Kunde inte spara i den här webbläsaren'), 3200, 'dag');
  });
}
