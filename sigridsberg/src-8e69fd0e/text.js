// Egna små bokstäver, fem rader höga plus två rader för prickar och ringar.
const B = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '1000111011101011000110001', N: '10011101101110011001', O: '010101101101010', P: '110101110100100', Q: '010101101011001', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '.': '00001', ',': '0000000110', ':': '01010', '!': '11101', '?': '110001010000010', '-': '000000111000000', '/': '001001010100100', '(': '0110101001', ')': '1001010110', '+': '000010111010000', ' ': '0000000000', '%': '101001010100101', '’': '11000',
};
const PRICK = { 'Å': ['A', '010', '000'], 'Ä': ['A', '101', '000'], 'Ö': ['O', '101', '000'], 'É': ['E', '011', '000'] };
export function text(s, px = 2, farg = '#4a2c1d') {
  s = String(s).toUpperCase(); const g = [];
  let w = 0; for (const t of s) { const p = PRICK[t], m = B[p ? p[0] : t] ?? B['?'], b = m.length / 5; g.push([m, b, p, w]); w += b + 1; }
  const c = document.createElement('canvas'); c.width = Math.max(1, w - 1); c.height = 7; c.className = 't'; c.style.width = c.width * px + 'px'; c.style.height = 7 * px + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', s);
  const x = c.getContext('2d'); x.fillStyle = farg;
  for (const [m, b, p, o] of g) { for (let i = 0; i < m.length; i++) if (m[i] === '1') x.fillRect(o + i % b, 2 + (i / b | 0), 1, 1); if (p) for (let i = 0; i < 3; i++) if (p[1][i] === '1') x.fillRect(o + i, 0, 1, 1); }
  return c;
}
// Bryter långa meningar så att de får plats på en telefon.
export function rader(s, px, farg, bredd = Math.min(innerWidth - 60, 620)) {
  const d = document.createElement('div'); d.style.cssText = 'display:grid;gap:' + px * 2 + 'px;justify-items:center';
  let r = ''; const max = bredd / px / 4.05; for (const o of s.split(' ')) { if (r && (r + ' ' + o).length > max) { d.append(text(r, px, farg)); r = o; } else r = r ? r + ' ' + o : o; } d.append(text(r, px, farg)); return d;
}
