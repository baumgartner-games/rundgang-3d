// VR für die Brille: Sitzung, Controller, Wurfbogen zum Springen, Trigger und Griff zum Bedienen
// Alles in Metern. "rig" trägt Kamera und Controller, die Brille bewegt sich darin frei.
import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const GUT = 0x5ee0a0, SCHLECHT = 0xff6b6b, GREIFBAR = 0xe2b27a; // Farben
const KREIS = .36, WURF = 6.6, SCHWERE = 9.81, SCHRITT = .022, PUNKTE = 130, REICHWEITE = 3.6, DREHUNG = Math.PI/6;
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

export async function vrMoeglich() { try { return !!(await navigator.xr?.isSessionSupported('immersive-vr')); } catch { return false; } }

export function vrBauen(h) { // h: szene, renderer, kamera, rig, pos, tueren, kol, OG, boden, stoesst, bedienbar(), zielVon(treffer), text(ziel), tun(ziel), stelle(d), sonde(), ende(), melde(s)
  const { szene, renderer, kamera, rig, pos, OG } = h, xr = renderer.xr;
  xr.enabled = true; xr.setReferenceSpaceType('local-floor'); xr.setFoveation(1);
  const kopf = new THREE.Vector3(), kopfQ = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0), zAchse = new THREE.Vector3(0, 0, 1);
  let neu = true, gedreht = false, blende = 0, takt = 0;
  const grund = (farbe, deck, mehr) => new THREE.MeshBasicMaterial({ color:farbe, transparent:true, opacity:deck, depthWrite:false, toneMapped:false, side:THREE.DoubleSide, ...mehr });

  // ---------- Controller: echte Quest Modelle im Griffraum, Zeigestrahl im Zielraum
  const fabrik = new XRControllerModelFactory(new GLTFLoader(), () => { modelleLicht = null; }).setPath(new URL('controllers', document.baseURI).href); let modelleLicht = null;
  const haende = [0, 1].map(i => {
    const ziel = xr.getController(i), griff = xr.getControllerGrip(i), modell = fabrik.createControllerModel(griff); griff.add(modell); rig.add(ziel, griff);
    const strahl = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0022, 1, 8, 1, true).translate(0, .5, 0).rotateX(-Math.PI/2), grund(0xffffff, .35)); strahl.renderOrder = 15; ziel.add(strahl);
    const punkt = new THREE.Mesh(new THREE.SphereGeometry(.009, 14, 10), grund(GREIFBAR, .95, { depthTest:false })); punkt.renderOrder = 21; punkt.visible = false; szene.add(punkt);
    const H = { i, ziel, griff, modell, strahl, punkt, quelle:null, seite:null, wahl:null, abstand:0, treffer:new THREE.Vector3(), zug:null };
    ziel.addEventListener('connected', e => { H.quelle = e.data; H.seite = e.data.handedness; });
    ziel.addEventListener('disconnected', () => { H.quelle = H.seite = H.wahl = H.zug = null; punkt.visible = false; });
    ziel.addEventListener('selectstart', () => { if (H.springt) return; suchen(H); if (H.wahl) { h.tun(H.wahl); ruettel(H, .6, 40); } });
    ziel.addEventListener('squeezestart', () => greifen(H)); ziel.addEventListener('squeezeend', () => loslassen(H));
    return H;
  });
  const ruettel = (H, s, ms) => { try { H.quelle?.gamepad?.hapticActuators?.[0]?.pulse?.(s, ms); } catch {} };
  function zeigt(H, von, richtung) { von.setFromMatrixPosition(H.ziel.matrixWorld); richtung.set(0, 0, -1).applyQuaternion(H.ziel.getWorldQuaternion(q1)).normalize(); }

  // ---------- Schild am Ziel: sagt, was Trigger und Griff hier tun
  const tafel = document.createElement('canvas'); tafel.width = 768; tafel.height = 112; const tx = new THREE.CanvasTexture(tafel); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter;
  const schild = new THREE.Sprite(new THREE.SpriteMaterial({ map:tx, transparent:true, depthTest:false, toneMapped:false })); schild.renderOrder = 22; schild.visible = false; szene.add(schild); let schildText = '';
  function schildSetzen(t) {
    if (t === schildText) return; schildText = t; const g = tafel.getContext('2d'); g.clearRect(0, 0, 768, 112); g.font = '600 46px Figtree,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.min(752, g.measureText(t).width + 64); g.fillStyle = 'rgba(24,26,28,.86)'; g.beginPath(); g.roundRect(384 - w/2, 8, w, 96, 26); g.fill(); g.fillStyle = '#f6f3ee'; g.fillText(t, 384, 58, 700); tx.needsUpdate = true;
  }

  // ---------- Treffer
  const sucher = new THREE.Raycaster();
  function quader(a, d, len, b, k0 = 0) { // Strecke gegen Quader [x0,x1,y0,y1,z0,z1], liefert Abstand oder unendlich, merkt die Achse
    let t0 = k0, t1 = len, ax = -1; const o = [a.x, a.y, a.z], r = [d.x, d.y, d.z];
    for (let i = 0; i < 3; i++) { const lo = b[2*i], hi = b[2*i+1]; if (Math.abs(r[i]) < 1e-7) { if (o[i] < lo || o[i] > hi) return Infinity; continue; } let p = (lo - o[i])/r[i], q = (hi - o[i])/r[i]; if (p > q) [p, q] = [q, p]; if (p > t0) { t0 = p; ax = i; } if (q < t1) t1 = q; if (t0 > t1) return Infinity; }
    if (ax < 0) return Infinity; quader.achse = ax; return t0; // Start im Quader zählt nicht, sonst sperrt ein Möbelstück die eigene Hand
  }
  function suchen(H) {
    zeigt(H, v1, v2); v1.addScaledVector(v2, -.06); sucher.set(v1, v2); sucher.near = 0; sucher.far = REICHWEITE;
    const f = sucher.intersectObjects(h.bedienbar(), false)[0]; let z = f ? h.zielVon(f) : null;
    if (z) { let wand = Infinity; for (const b of h.kol()) { const t = quader(v1, v2, f.distance, b); if (t < wand) wand = t; } if (f.distance - wand > (z.moebel ? .7 : .16)) z = null; }
    const gleich = (a, b) => a === b || a?.sw && b?.sw && a.sw === b.sw; if (z && !gleich(z, H.wahl)) { ruettel(H, .18, 12); H.seit = performance.now(); }
    H.wahl = z; if (z) { H.abstand = f.distance - .06; H.treffer.copy(f.point); }
  }

  // ---------- Greifen: Tür, Schublade oder Klappe folgt der Hand, kurzer Griff schaltet um
  const achsen = { x:(p) => Math.atan2(p.z, p.y), y:(p) => Math.atan2(p.x, p.z), z:(p) => Math.atan2(p.y, p.x) };
  function greifen(H) {
    if (H.springt) return; suchen(H); const z = H.wahl; if (!z) return; ruettel(H, .5, 30); if (z.sw || z.luke) return h.tun(z);
    zeigt(H, v1, v2); H.zug = { d:z, weit:H.abstand, p0:v1.clone().addScaledVector(v2, H.abstand), ist0:z.ist, zeit:performance.now(), bewegt:false, angel:(z.ks ? z.ks[0] : z.k).getWorldPosition(new THREE.Vector3()), letzt:0, summe:0 };
  }
  function ziehen(H) {
    const g = H.zug, d = g.d; zeigt(H, v1, v2); v1.addScaledVector(v2, g.weit); let ist;
    if (d.weg) { v3.set(...d.weg); ist = g.ist0 + v2.subVectors(v1, g.p0).dot(v3)/v3.lengthSq(); }
    else { const w = achsen[d.achse]; let a = w(v2.subVectors(v1, g.angel)) - w(v3.subVectors(g.p0, g.angel)); a = Math.atan2(Math.sin(a - g.letzt), Math.cos(a - g.letzt)) + g.letzt; g.letzt = a; ist = g.ist0 + a/(d.w || 1); }
    if (!g.bewegt && Math.abs(ist - g.ist0) < .05) return; g.bewegt = true; const vor = d.ist; d.ist = d.auf = klemm(ist, 0, 1); if ((vor > 0 && d.ist === 0) || (vor < 1 && d.ist === 1)) ruettel(H, .4, 20); h.stelle(d);
  }
  function loslassen(H) { const g = H.zug; H.zug = null; if (!g) return; if (!g.bewegt) { if (performance.now() - g.zeit < 700) h.tun(g.d); } else if (g.d.auf < .06) g.d.auf = 0; }

  // ---------- Springen: Wurfbogen wie bei einem Ball
  const bogenG = new THREE.BufferGeometry(), bp = new Float32Array(PUNKTE*6), bl = new Float32Array(PUNKTE*2), idx = [];
  for (let i = 0; i < PUNKTE - 1; i++) idx.push(2*i, 2*i+1, 2*i+2, 2*i+1, 2*i+3, 2*i+2);
  bogenG.setAttribute('position', new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage)); bogenG.setAttribute('l', new THREE.BufferAttribute(bl, 1).setUsage(THREE.DynamicDrawUsage)); bogenG.setIndex(idx);
  const bogenM = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{ f:{ value:new THREE.Color(GUT) }, t:{ value:0 } },
    vertexShader:'attribute float l;varying float s;void main(){s=l;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float s;uniform vec3 f;uniform float t;void main(){float k=smoothstep(.0,.12,fract(s*5.-t*2.2))*smoothstep(1.,.88,fract(s*5.-t*2.2));gl_FragColor=vec4(f,(.38+.6*k)*smoothstep(.03,.2,s));\n#include <colorspace_fragment>\n}' });
  const bogen = new THREE.Mesh(bogenG, bogenM); bogen.frustumCulled = false; bogen.renderOrder = 17; bogen.visible = false; szene.add(bogen);
  const marke = new THREE.Group(), mM = [grund(GUT, .18), grund(GUT, .92), grund(GUT, .8)]; marke.visible = false; szene.add(marke);
  marke.add(new THREE.Mesh(new THREE.CircleGeometry(KREIS - .05, 40), mM[0]), new THREE.Mesh(new THREE.RingGeometry(KREIS - .05, KREIS, 48), mM[1])); const kegel = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 14).rotateX(-Math.PI/2).translate(0, 0, .22), mM[2]); marke.add(kegel); for (const m of marke.children) m.renderOrder = 16;
  let platz = null; const bahn = Array.from({ length:PUNKTE }, () => new THREE.Vector3()), n0 = new THREE.Vector3();
  const imTreppenloch = (x, z) => x < 2.205 && x > 0 && z > 4.27 && z < 6.595, imHaus = (x, z) => x > -.1 && x < 7.2 && z > -.42 && z < 10.65;
  function freierPlatz(x, z, y) { // knapp neben Möbeln oder Wänden rückt der Kreis bis 35 cm weiter
    for (const r of [0, .12, .24, .35]) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i*Math.PI/6, X = x + Math.cos(a)*r, Z = z + Math.sin(a)*r, b = h.boden(X, Z, y); if (Math.abs(b - y) < .05 && !h.stoesst(X, Z, b)) return new THREE.Vector3(X, b, Z); } return null;
  }
  function zielen(H, t) {
    zeigt(H, v1, v2); const nah = h.kol().concat(h.tueren.filter(d => !d.ohne && d.auf < .5).map(d => d.box)); v3.copy(v2).multiplyScalar(WURF); bahn[0].copy(v1); let n = 1, ende = null; platz = null; n0.copy(oben);
    for (; n < PUNKTE && !ende; n++) {
      const a = bahn[n-1], b = bahn[n].copy(a).addScaledVector(v3, SCHRITT); b.y -= .5*SCHWERE*SCHRITT*SCHRITT; v3.y -= SCHWERE*SCHRITT;
      const d = v2.subVectors(b, a), len = d.length(); d.divideScalar(len); let best = Infinity, ax = 0; for (const k of nah) { const s = quader(a, d, len, k); if (s < best) { best = s; ax = quader.achse; } }
      const drin = imHaus(b.x, b.z) && !imTreppenloch(b.x, b.z); if (a.y < OG - .3 && b.y >= OG - .3 && drin) { best = Math.min(best, len*(OG - .3 - a.y)/(b.y - a.y)); ax = 1; } // Decke
      if (a.y < h.DECKE && b.y >= h.DECKE && imHaus(b.x, b.z)) { best = Math.min(best, len*(h.DECKE - a.y)/(b.y - a.y)); ax = 1; } // unter dem Dachboden
      if (best <= len) { b.copy(a).addScaledVector(d, best); n0.set(0, 0, 0).setComponent(ax, -Math.sign(d.getComponent(ax)) || 1); ende = 'wand'; break; }
      const y = Math.max(h.boden(b.x, b.z, a.y - .45), (s => s > a.y && s - a.y < .2 && imTreppenloch(b.x, b.z) ? s : -9)(h.boden(b.x, b.z, a.y - .25)));
      if (y > -1 && b.y <= y) { if (a.y > y) b.lerpVectors(a, b, klemm((a.y - y)/(a.y - b.y), 0, 1)); b.y = y; platz = freierPlatz(b.x, b.z, y); ende = 'boden'; break; }
    }
    n = Math.min(n, PUNKTE - 1); if (platz) bahn[n].copy(platz); const f = platz ? GUT : SCHLECHT; bogenM.uniforms.f.value.setHex(f); bogenM.uniforms.t.value = t/1000 % 100; for (const m of mM) m.color.setHex(f);
    let weit = 0; for (let i = 0; i <= n; i++) { // Band, das immer zum Kopf zeigt
      const p = bahn[i]; if (i) weit += p.distanceTo(bahn[i-1]); v1.subVectors(bahn[Math.min(n, i+1)], bahn[Math.max(0, i-1)]); v2.subVectors(p, kopf); v1.cross(v2).normalize().multiplyScalar(.006 + .0012*v2.length());
      bp.set([p.x+v1.x, p.y+v1.y, p.z+v1.z, p.x-v1.x, p.y-v1.y, p.z-v1.z], 6*i); bl[2*i] = bl[2*i+1] = weit;
    }
    bogenG.setDrawRange(0, n*6); bogenG.attributes.position.needsUpdate = bogenG.attributes.l.needsUpdate = true; bogen.visible = true;
    marke.visible = !!ende; marke.position.copy(bahn[n]).addScaledVector(n0, .022); marke.quaternion.setFromUnitVectors(zAchse, n0); marke.scale.setScalar(platz ? 1 : .6); kegel.visible = !!platz; if (platz) kegel.position.z = .03*Math.sin(t/220);
  }
  // Blende: kurz dunkel beim Springen, das ist angenehmer für den Magen
  const dunkel = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color:0, transparent:true, opacity:0, side:THREE.BackSide, depthTest:false, depthWrite:false, toneMapped:false })); dunkel.renderOrder = 99; dunkel.visible = false; dunkel.frustumCulled = false; szene.add(dunkel);

  // ---------- Körper
  function kopfLesen(frame) { const p = frame?.getViewerPose(xr.getReferenceSpace()); if (!p) return false; const a = p.transform.position, o = p.transform.orientation; rig.updateMatrixWorld(); kopf.set(a.x, a.y, a.z).applyMatrix4(rig.matrixWorld); kopfQ.set(o.x, o.y, o.z, o.w).premultiply(rig.quaternion); return true; }
  const gier = () => { v1.set(0, 0, -1).applyQuaternion(kopfQ); return Math.atan2(-v1.x, -v1.z); };
  function stellen(x, y, z) { rig.position.x += x - kopf.x; rig.position.z += z - kopf.z; rig.position.y = pos.y = y; kopf.x = x; kopf.z = z; pos.x = x; pos.z = z; rig.updateMatrixWorld(true); }
  function drehen(w) { v1.subVectors(rig.position, kopf).applyAxisAngle(oben, w); rig.position.x = kopf.x + v1.x; rig.position.z = kopf.z + v1.z; rig.rotation.y += w; rig.updateMatrixWorld(true); }
  let sprungHand = null;
  function schritt(t, dt, frame) {
    if (!kopfLesen(frame)) return false;
    if (neu) { neu = false; const g = pos.gier, x = pos.x, y = pos.y, z = pos.z; drehen(g - gier()); stellen(x, y, z); kopfLesen(frame); blende = 1; }
    pos.x = kopf.x; pos.z = kopf.z; const b = h.boden(pos.x, pos.z, pos.y); if (b > -1 && Math.abs(b - pos.y) < .45) pos.y = b; // Treppe zu Fuß trägt, über dem Geländer fällt man nicht
    rig.position.y += (pos.y - rig.position.y)*(1 - Math.exp(-dt*12)); rig.updateMatrixWorld(true); pos.gier = gier(); pos.nick = 0;
    for (const H of haende) {
      const g = H.quelle?.gamepad, x = g ? (g.axes.length >= 4 ? g.axes[2] : g.axes[0]) || 0 : 0, y = g ? (g.axes.length >= 4 ? g.axes[3] : g.axes[1]) || 0 : 0, tief = !!g?.buttons[3]?.pressed;
      if (H.seite === 'left') {
        const weit = Math.hypot(x, y); if (!H.springt && !H.zug && (tief || weit > .6)) { H.springt = true; ruettel(H, .3, 20); }
        else if (H.springt && !tief && weit < .3) { H.springt = false; if (platz) { stellen(platz.x, platz.y, platz.z); blende = 1; ruettel(H, .7, 45); } platz = null; bogen.visible = marke.visible = false; }
        if (H.springt) zielen(H, t);
      } else if (H.seite === 'right') { if (Math.abs(x) < .35) gedreht = false; else if (!gedreht && Math.abs(x) > .7) { gedreht = true; drehen(-Math.sign(x)*DREHUNG); } }
      if (H.zug) ziehen(H); else if (H.springt) H.wahl = null; else if (H.quelle && (takt + H.i*3) % 6 === 0) suchen(H);
      const an = !!(H.wahl || H.zug), len = H.zug ? H.zug.weit : H.wahl ? H.abstand : .45; H.strahl.visible = !!H.quelle && !H.springt; H.strahl.scale.z = Math.max(.02, len); H.strahl.material.color.setHex(an ? GREIFBAR : 0xffffff); H.strahl.material.opacity = an ? .8 : .22;
      H.punkt.visible = an; if (an) { zeigt(H, v1, v2); H.punkt.position.copy(v1).addScaledVector(v2, len); }
    }
    takt++; const s = haende.filter(H => H.wahl && !H.zug).sort((a, b) => (b.seit || 0) - (a.seit || 0))[0]; schild.visible = !!s; if (s) { schildSetzen(h.text(s.wahl)); const w = s.punkt.position.distanceTo(kopf); schild.position.copy(s.punkt.position); schild.position.y += .05 + w*.035; schild.scale.set(w*.6 + .1, (w*.6 + .1)*112/768, 1); }
    const licht = h.sonde(); if (licht && licht !== modelleLicht) { modelleLicht = licht; for (const H of haende) { H.modell.envMap = null; H.modell.setEnvironmentMap(licht); } }
    blende = Math.max(0, blende - dt*5.5); dunkel.visible = blende > 0; dunkel.material.opacity = Math.min(1, blende*1.3); dunkel.position.copy(kopf); return true;
  }
  xr.addEventListener('sessionend', () => {
    neu = true; for (const H of haende) { H.zug = H.wahl = null; H.springt = false; H.punkt.visible = false; } schild.visible = bogen.visible = marke.visible = dunkel.visible = false;
    rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.updateMatrixWorld(true); kamera.scale.setScalar(1); h.ende();
  });
  async function starten() {
    if (xr.isPresenting) return xr.getSession().end();
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures:['local-floor','bounded-floor','layers'] }); neu = true; await xr.setSession(s); try { await s.updateTargetFrameRate?.(72); } catch {}
  }
  return { starten, schritt, versetzen:(x, y, z) => { stellen(x, y, z); blende = 1; }, kopf, haende, get platz() { return platz; } };
}
