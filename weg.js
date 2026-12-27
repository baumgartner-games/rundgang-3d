// Wegsuche im Haus: Raster mit 15 cm, Höhen kommen aus boden(), Türen gelten als Durchgang
const R = .15, NACHBARN = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

// h: boden(x, z, y), eng(x, z, y, radius) = stößt dort etwas an (ohne Türen)
export function wegSuchen(h, von, nach, grenze = 60000) {
  const merk = new Map(), eng = (x, z, y, r) => { const k = `${Math.round(x*100)},${Math.round(z*100)},${Math.round(y*10)},${r}`; let v = merk.get(k); if (v === undefined) merk.set(k, v = h.eng(x, z, y, r)); return v; };
  const schluessel = (i, k, y) => `${i},${k},${Math.round(y*4)}`;
  const start = platzBei(h, von.x, von.z, von.y, 1) || von, ziel = platzBei(h, nach.x, nach.z, nach.y, 1.6); if (!ziel) return null;
  const zi = Math.round(ziel.x/R), zk = Math.round(ziel.z/R), schaetz = (i, k, y) => Math.hypot(i - zi, k - zk)*R + Math.abs(y - ziel.y)*1.3;
  const haufen = [], rein = n => { let i = haufen.push(n) - 1; while (i) { const e = (i - 1) >> 1; if (haufen[e].f <= n.f) break; haufen[i] = haufen[e]; i = e; } haufen[i] = n; };
  const raus = () => { const a = haufen[0], n = haufen.pop(); if (haufen.length) { let i = 0; for (;;) { let c = 2*i + 1; if (c >= haufen.length) break; if (c + 1 < haufen.length && haufen[c+1].f < haufen[c].f) c++; if (haufen[c].f >= n.f) break; haufen[i] = haufen[c]; i = c; } haufen[i] = n; } return a; };
  const beste = new Map(), a = { i:Math.round(start.x/R), k:Math.round(start.z/R), y:start.y, g:0, vor:null }; a.f = schaetz(a.i, a.k, a.y); beste.set(schluessel(a.i, a.k, a.y), 0); rein(a);
  let ende = null, n = 0;
  while (haufen.length && n++ < grenze) {
    const p = raus(); if (p.g > (beste.get(schluessel(p.i, p.k, p.y)) ?? Infinity)) continue;
    if (Math.abs(p.i - zi) <= 1 && Math.abs(p.k - zk) <= 1 && Math.abs(p.y - ziel.y) < .3) { ende = p; break; }
    for (const [di, dk] of NACHBARN) {
      const i = p.i + di, k = p.k + dk, x = i*R, z = k*R, y = h.boden(x, z, p.y); if (y < -1 + 1e-6 || Math.abs(y - p.y) > .4 || eng(x, z, y, .23)) continue;
      if (di && dk && (eng(p.i*R, z, p.y, .23) || eng(x, p.k*R, p.y, .23))) continue;
      const g = p.g + Math.hypot(di, dk)*R*(eng(x, z, y, .36) ? 1.8 : 1) + Math.abs(y - p.y)*.3, s = schluessel(i, k, y); if (g >= (beste.get(s) ?? Infinity)) continue;
      beste.set(s, g); rein({ i, k, y, g, f:g + schaetz(i, k, y), vor:p });
    }
  }
  if (!ende) return null;
  const roh = [{ x:ziel.x, y:ziel.y, z:ziel.z }]; for (let p = ende; p; p = p.vor) roh.push({ x:p.i*R, y:p.y, z:p.k*R }); roh.push({ x:von.x, y:von.y, z:von.z }); roh.reverse();
  const weg = [roh[0]]; let i = 0; // Ecken abkürzen, solange die gerade Linie frei bleibt
  while (i < roh.length - 1) { let j = Math.min(roh.length - 1, i + 60); while (j > i + 1 && !linieFrei(h, eng, roh[i], roh[j])) j--; weg.push(roh[j]); i = j; }
  return weg;
}
function linieFrei(h, eng, a, b) {
  const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l/.07) || 1; let y = a.y;
  for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x)*i/n, z = a.z + (b.z - a.z)*i/n, q = h.boden(x, z, y); if (Math.abs(q - y) > .3 || eng(x, z, q, .28)) return false; y = q; }
  return Math.abs(y - b.y) < .1;
}
// nächster freier Platz um einen Punkt herum
export function platzBei(h, x, z, y, weit) {
  for (let r = 0; r <= weit; r += .1) for (let i = 0, n = r ? Math.ceil(r*30) + 6 : 1; i < n; i++) { const a = i/n*Math.PI*2, X = x + Math.cos(a)*r, Z = z + Math.sin(a)*r, b = h.boden(X, Z, y); if (b > -1 && Math.abs(b - y) < .3 && !h.eng(X, Z, b, .25)) return { x:X, y:b, z:Z }; }
  return null;
}
